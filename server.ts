import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Active free-tier compatible Gemini models (per @google/genai model catalog)
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type ErrorCode =
  | 'MISSING_API_KEY'
  | 'RATE_LIMIT'
  | 'SERVICE_OVERLOADED'
  | 'AUTH_ERROR'
  | 'MODEL_NOT_FOUND'
  | 'BAD_REQUEST'
  | 'UPSTREAM_ERROR';

interface ApiErrorPayload {
  code: ErrorCode;
  message: string;
  status: number;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    if ('status' in err && typeof (err as { status?: unknown }).status === 'number') {
      return (err as { status: number }).status;
    }
    if ('code' in err && typeof (err as { code?: unknown }).code === 'number') {
      return (err as { code: number }).code;
    }
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const match = /"code"\s*:\s*(\d{3})/.exec(msg);
  return match ? Number(match[1]) : undefined;
}

function extractCleanUpstreamMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  try {
    const start = raw.indexOf('{');
    if (start !== -1) {
      const parsed = JSON.parse(raw.slice(start));
      const inner = parsed?.error?.message;
      if (typeof inner === 'string' && inner.trim()) {
        return inner.trim().slice(0, 260);
      }
    }
  } catch {
    // Fall back to sanitized raw string
  }
  return raw.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]').slice(0, 220);
}

function classifyError(err: unknown): ApiErrorPayload {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const lower = raw.toLowerCase();
  const statusMatch = extractStatus(err);
  const cleanDetail = extractCleanUpstreamMessage(err);

  if (
    statusMatch === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      code: 'RATE_LIMIT',
      status: 429,
      message:
        'Free-tier Gemini API rate limit or quota reached (429). Please wait 30–60 seconds before retrying, or attach a billing-enabled API key in Settings > Secrets.',
    };
  }

  if (
    statusMatch === 503 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return {
      code: 'SERVICE_OVERLOADED',
      status: 503,
      message:
        'Gemini models are temporarily experiencing high demand (503). Automatic retries were attempted—please try again in a few seconds.',
    };
  }

  if (
    statusMatch === 401 ||
    statusMatch === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthenticated')
  ) {
    return {
      code: 'AUTH_ERROR',
      status: 403,
      message:
        'Gemini API authentication failed (403). Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (statusMatch === 404 || lower.includes('not_found') || lower.includes('no longer available')) {
    return {
      code: 'MODEL_NOT_FOUND',
      status: 404,
      message: `Requested Gemini model was not found (404): ${cleanDetail}`,
    };
  }

  if (statusMatch === 400 || lower.includes('invalid_argument')) {
    return {
      code: 'BAD_REQUEST',
      status: 400,
      message: `Invalid request (400): ${cleanDetail || 'Please shorten or adjust your input and try again.'}`,
    };
  }

  return {
    code: 'UPSTREAM_ERROR',
    status: 502,
    message: cleanDetail
      ? `Gemini API error (${statusMatch ?? 502}): ${cleanDetail}`
      : 'Unexpected Gemini API error. Please try again shortly.',
  };
}

function isRetryableError(err: unknown): boolean {
  const status = extractStatus(err);
  if (status === 429 || status === 503 || status === 500 || status === 502 || status === 504) {
    return true;
  }
  const lower = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted') ||
    lower.includes('fetch failed') ||
    lower.includes('econnreset')
  );
}

function shouldTryFallbackModel(err: unknown): boolean {
  const status = extractStatus(err);
  if (status === 503 || status === 404) return true;
  const lower = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logGeminiError(endpoint: string, model: string, attempt: number, err: unknown) {
  console.error('[Gemini API]', {
    endpoint,
    model,
    attempt,
    status: extractStatus(err) ?? 'unknown',
    detail: extractCleanUpstreamMessage(err),
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  endpoint: string,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const modelPlan = [
    { model: PRIMARY_MODEL, retries: 2 },
    { model: FALLBACK_MODEL, retries: 1 },
  ];

  let lastErr: unknown;

  for (let mIdx = 0; mIdx < modelPlan.length; mIdx++) {
    const { model, retries } = modelPlan[mIdx];

    for (let attempt = 1; attempt <= retries + 1; attempt++) {
      try {
        const response = await ai.models.generateContent(buildRequest(model));
        return { response, model };
      } catch (err) {
        lastErr = err;
        logGeminiError(endpoint, model, attempt, err);

        // On 503 high demand for primary model, retry once quickly then move to fallback model
        if (attempt <= retries && isRetryableError(err)) {
          const baseDelay = extractStatus(err) === 429 ? 1100 : 550;
          const jitter = Math.floor(Math.random() * 250);
          await sleep(baseDelay * attempt + jitter);
          continue;
        }
        break;
      }
    }

    if (mIdx === 0 && shouldTryFallbackModel(lastErr)) {
      console.warn(`[Gemini API] ${endpoint}: falling back from ${PRIMARY_MODEL} to ${FALLBACK_MODEL}`);
      continue;
    }
    break;
  }

  throw lastErr;
}

async function streamWithRetry(
  ai: GoogleGenAI,
  endpoint: string,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContentStream']>[0],
  onChunk: (text: string) => void
): Promise<{ model: string }> {
  const modelPlan = [
    { model: PRIMARY_MODEL, retries: 1 },
    { model: FALLBACK_MODEL, retries: 1 },
  ];

  let lastErr: unknown;

  for (let mIdx = 0; mIdx < modelPlan.length; mIdx++) {
    const { model, retries } = modelPlan[mIdx];

    for (let attempt = 1; attempt <= retries + 1; attempt++) {
      let emittedAnyChunk = false;
      try {
        const stream = await ai.models.generateContentStream(buildRequest(model));
        for await (const chunk of stream) {
          const text = chunk.text;
          if (text) {
            emittedAnyChunk = true;
            onChunk(text);
          }
        }
        return { model };
      } catch (err) {
        lastErr = err;
        logGeminiError(endpoint, model, attempt, err);

        // Never retry or switch models mid-stream after chunks were already sent to the client
        if (emittedAnyChunk) {
          throw err;
        }

        if (attempt <= retries && isRetryableError(err)) {
          const baseDelay = extractStatus(err) === 429 ? 1100 : 500;
          const jitter = Math.floor(Math.random() * 250);
          await sleep(baseDelay * attempt + jitter);
          continue;
        }
        break;
      }
    }

    if (mIdx === 0 && shouldTryFallbackModel(lastErr)) {
      console.warn(`[Gemini API] ${endpoint}: falling back from ${PRIMARY_MODEL} to ${FALLBACK_MODEL}`);
      continue;
    }
    break;
  }

  throw lastErr;
}

function sendMissingKey(res: Response) {
  res.status(503).json({
    error: {
      code: 'MISSING_API_KEY',
      message:
        'Gemini API key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets to activate AI tools.',
    },
  });
}

function initSse(res: Response) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
}

function writeSseEvent(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      primaryModel: PRIMARY_MODEL,
      fallbackModel: FALLBACK_MODEL,
      configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // 1. AI Chat Assistant (Streaming SSE)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const uiLanguage = clampString(req.body?.uiLanguage, 60) || 'English';

    const sanitized = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as { role?: unknown }).role === 'user' || (m as { role?: unknown }).role === 'model') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-20)
      .map((m: { role: 'user' | 'model'; text: string }) => ({
        role: m.role,
        parts: [{ text: m.text.trim().slice(0, 6000) }],
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please enter a message to start the conversation.' },
      });
    }

    initSse(res);
    try {
      const { model } = await streamWithRetry(
        ai,
        '/api/ai/chat',
        (m) => ({
          model: m,
          contents: sanitized,
          config: {
            systemInstruction: `You are SUPER AI, a clear, accurate, multilingual assistant serving users worldwide. The user's interface language is ${uiLanguage}. Reply in the same language the user writes in; if ambiguous, reply in ${uiLanguage}. Structure answers cleanly with short paragraphs, bullet points, or code blocks when useful. Be honest if something is uncertain.`,
          },
        }),
        (text) => writeSseEvent(res, { text })
      );
      writeSseEvent(res, { done: true, model });
      res.end();
    } catch (err) {
      const info = classifyError(err);
      writeSseEvent(res, { error: { code: info.code, message: info.message } });
      res.end();
    }
  });

  // 2. Multilingual Translator (Structured JSON)
  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const text = clampString(req.body?.text, 8000);
    const sourceLang = clampString(req.body?.sourceLang, 60) || 'Auto-detect';
    const targetLang = clampString(req.body?.targetLang, 60) || 'English';
    const tone = clampString(req.body?.tone, 40) || 'Natural';
    const includeTransliteration = Boolean(req.body?.includeTransliteration);

    if (!text) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please enter text to translate.' },
      });
    }

    try {
      const { response } = await generateWithRetry(ai, '/api/ai/translate', (model) => ({
        model,
        contents: `Translate the following text.\nSource language: ${sourceLang}\nTarget language: ${targetLang}\nTone/Style: ${tone}\nInclude phonetic transliteration (romanization) if applicable: ${includeTransliteration ? 'Yes' : 'No'}\n\nText:\n${text}`,
        config: {
          systemInstruction:
            'You are an expert global translator fluent in English, Hindi, Urdu, Arabic, Spanish, French, German, Portuguese, Japanese, Chinese, and other major world languages. Preserve meaning, nuance, formatting, and natural idiom.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: {
                type: Type.STRING,
                description: 'The accurate translation in the target language.',
              },
              detectedLanguage: {
                type: Type.STRING,
                description: 'The detected or confirmed source language name.',
              },
              transliteration: {
                type: Type.STRING,
                description:
                  'Phonetic pronunciation / romanization for non-Latin scripts if requested, otherwise empty string.',
              },
              notes: {
                type: Type.STRING,
                description: 'Brief optional nuance or cultural usage note in the target language (max 1 sentence, or empty string).',
              },
            },
            required: ['translatedText', 'detectedLanguage', 'transliteration', 'notes'],
          },
        },
      }));

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      res.status(info.status).json({ error: { code: info.code, message: info.message } });
    }
  });

  // 3. AI Content Writer (Streaming SSE)
  app.post('/api/ai/write', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const contentType = clampString(req.body?.contentType, 80) || 'Blog Post';
    const topic = clampString(req.body?.topic, 3000);
    const tone = clampString(req.body?.tone, 60) || 'Professional';
    const length = clampString(req.body?.length, 40) || 'Medium';
    const audience = clampString(req.body?.audience, 200) || 'General readers';
    const language = clampString(req.body?.language, 60) || 'English';

    if (!topic) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please provide a topic or brief for the writer.' },
      });
    }

    initSse(res);
    try {
      const { model } = await streamWithRetry(
        ai,
        '/api/ai/write',
        (m) => ({
          model: m,
          contents: `Write a ${length.toLowerCase()}-length ${contentType} in ${language}.\nTopic / Brief: ${topic}\nTone: ${tone}\nTarget Audience: ${audience}`,
          config: {
            systemInstruction: `You are a senior multilingual editorial copywriter. Produce polished, original, ready-to-publish ${contentType} content strictly in ${language}. Use clear headings, crisp phrasing, and strong structure appropriate for the chosen format. Avoid filler intros like "Sure, here is your post".`,
          },
        }),
        (text) => writeSseEvent(res, { text })
      );
      writeSseEvent(res, { done: true, model });
      res.end();
    } catch (err) {
      const info = classifyError(err);
      writeSseEvent(res, { error: { code: info.code, message: info.message } });
      res.end();
    }
  });

  // 4. AI Study Assistant (Flashcards JSON or Streaming SSE Explanation/Solver/Notes)
  app.post('/api/ai/study', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const mode = clampString(req.body?.mode, 30) || 'explain';
    const topic = clampString(req.body?.topic, 5000);
    const level = clampString(req.body?.level, 50) || 'High School';
    const subject = clampString(req.body?.subject, 80) || 'General';
    const language = clampString(req.body?.language, 60) || 'English';

    if (!topic) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please enter a topic, question, or study material.' },
      });
    }

    if (mode === 'flashcards') {
      try {
        const { response } = await generateWithRetry(ai, '/api/ai/study#flashcards', (model) => ({
          model,
          contents: `Create 6 high-yield study flashcards in ${language} about: ${topic}\nSubject: ${subject}\nDifficulty Level: ${level}`,
          config: {
            systemInstruction: `You are an expert tutor. Create clear, memorable, factually accurate study flashcards in ${language} tailored to the ${level} level.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Short deck title in the target language.' },
                cards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      answer: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: ['question', 'answer', 'hint'],
                  },
                },
              },
              required: ['title', 'cards'],
            },
          },
        }));
        const parsed = JSON.parse((response.text ?? '{}').trim());
        return res.json(parsed);
      } catch (err) {
        const info = classifyError(err);
        return res.status(info.status).json({ error: { code: info.code, message: info.message } });
      }
    }

    const modeInstructions: Record<string, string> = {
      explain:
        'Explain the concept clearly from first principles, use an everyday analogy, highlight key terms, and end with 2 quick self-check questions.',
      solve:
        'Solve the problem step by step. Show each reasoning step clearly, explain why each step works, and verify the final answer at the end.',
      notes:
        'Create structured, exam-ready study notes with section headings, concise definitions, key formulas/facts, and a quick recap list.',
    };

    initSse(res);
    try {
      const { model } = await streamWithRetry(
        ai,
        `/api/ai/study#${mode}`,
        (m) => ({
          model: m,
          contents: `Subject: ${subject}\nLevel: ${level}\nLanguage: ${language}\n\nRequest:\n${topic}`,
          config: {
            systemInstruction: `You are a patient, world-class multilingual study tutor. Respond strictly in ${language}. ${modeInstructions[mode] ?? modeInstructions.explain}`,
          },
        }),
        (text) => writeSseEvent(res, { text })
      );
      writeSseEvent(res, { done: true, model });
      res.end();
    } catch (err) {
      const info = classifyError(err);
      writeSseEvent(res, { error: { code: info.code, message: info.message } });
      res.end();
    }
  });

  // 5. YouTube SEO Assistant (Structured JSON)
  app.post('/api/ai/youtube-seo', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const topic = clampString(req.body?.topic, 2000);
    const channelNiche = clampString(req.body?.channelNiche, 120) || 'General';
    const targetAudience = clampString(req.body?.targetAudience, 200) || 'Global viewers';
    const language = clampString(req.body?.language, 60) || 'English';

    if (!topic) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please enter your video topic or working title.' },
      });
    }

    try {
      const { response } = await generateWithRetry(ai, '/api/ai/youtube-seo', (model) => ({
        model,
        contents: `Generate a complete YouTube SEO kit in ${language}.\nVideo Topic: ${topic}\nChannel Niche: ${channelNiche}\nTarget Audience: ${targetAudience}`,
        config: {
          systemInstruction: `You are a YouTube growth & SEO strategist. Generate click-worthy yet honest titles (under 65 characters), a structured keyword-rich video description with timestamp placeholders and CTA, 15 high-intent tags, 5 hashtags, and 4 punchy thumbnail text ideas—all strictly in ${language}.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    angle: { type: Type.STRING, description: 'Short strategy label like Search-Focused, Curiosity, How-To.' },
                  },
                  required: ['title', 'angle'],
                },
              },
              description: { type: Type.STRING },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              thumbnailHooks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['titles', 'description', 'tags', 'hashtags', 'thumbnailHooks'],
          },
        },
      }));

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      res.status(info.status).json({ error: { code: info.code, message: info.message } });
    }
  });

  // 6. Text Summarizer (Structured JSON)
  app.post('/api/ai/summarize', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) return sendMissingKey(res);

    const text = clampString(req.body?.text, 20000);
    const format = clampString(req.body?.format, 40) || 'bullets';
    const length = clampString(req.body?.length, 40) || 'medium';
    const language = clampString(req.body?.language, 60) || 'English';

    if (!text || text.length < 20) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Please paste at least a short paragraph to summarize.' },
      });
    }

    try {
      const { response } = await generateWithRetry(ai, '/api/ai/summarize', (model) => ({
        model,
        contents: `Summarize the following text in ${language}.\nPreferred style: ${format}\nLength: ${length}\n\nSource text:\n${text}`,
        config: {
          systemInstruction: `You are a precision summarization specialist. Distill the source material faithfully without inventing facts. Write strictly in ${language}.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Main concise summary paragraph(s).',
              },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 6 crisp key takeaway bullets.',
              },
              actionItems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Optional actionable next steps if present in the text, otherwise empty array.',
              },
            },
            required: ['summary', 'keyPoints', 'actionItems'],
          },
        },
      }));

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      res.status(info.status).json({ error: { code: info.code, message: info.message } });
    }
  });

  // Fallback for unknown API routes
  app.all('/api/*splat', (_req: Request, res: Response) => {
    res.status(404).json({ error: { code: 'BAD_REQUEST', message: 'API endpoint not found.' } });
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*splat', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SUPER AI APP server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
