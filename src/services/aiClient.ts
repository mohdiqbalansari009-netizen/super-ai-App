export interface ApiErrorInfo {
  code:
    | 'MISSING_API_KEY'
    | 'RATE_LIMIT'
    | 'SERVICE_OVERLOADED'
    | 'AUTH_ERROR'
    | 'MODEL_NOT_FOUND'
    | 'BAD_REQUEST'
    | 'UPSTREAM_ERROR'
    | 'OFFLINE'
    | 'NETWORK_ERROR';
  message: string;
}

export class AiServiceError extends Error {
  code: ApiErrorInfo['code'];

  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.name = 'AiServiceError';
    this.code = info.code;
  }
}

function checkOnline() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new AiServiceError({
      code: 'OFFLINE',
      message: 'You appear to be offline. Please reconnect to the internet to run AI requests.',
    });
  }
}

export async function postAiJson<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  signal?: AbortSignal
): Promise<T> {
  checkOnline();

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new AiServiceError({
      code: 'NETWORK_ERROR',
      message: 'Network error while reaching the AI server. Please check your connection and try again.',
    });
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errObj = data?.error;
    throw new AiServiceError({
      code: errObj?.code ?? (response.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR'),
      message: errObj?.message ?? 'The AI request failed. Please try again.',
    });
  }

  return data as T;
}

export async function streamAiText(
  endpoint: string,
  payload: Record<string, unknown>,
  onChunk: (chunkText: string) => void,
  signal?: AbortSignal
): Promise<string> {
  checkOnline();

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new AiServiceError({
      code: 'NETWORK_ERROR',
      message: 'Network error while connecting to the AI stream. Please check your connection and try again.',
    });
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const errObj = data?.error;
    throw new AiServiceError({
      code: errObj?.code ?? (response.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR'),
      message: errObj?.message ?? 'Unable to complete the AI request. Please try again.',
    });
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new AiServiceError({
      code: 'UPSTREAM_ERROR',
      message: 'Streaming response body was unavailable.',
    });
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const rawEvent of events) {
      const line = rawEvent
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;

      const jsonStr = line.slice(6).trim();
      if (!jsonStr) continue;

      let parsed: { text?: string; done?: boolean; error?: ApiErrorInfo };
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new AiServiceError(parsed.error);
      }
      if (parsed.text) {
        fullText += parsed.text;
        onChunk(parsed.text);
      }
    }
  }

  return fullText;
}
