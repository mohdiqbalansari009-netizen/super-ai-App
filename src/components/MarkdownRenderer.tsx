import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[0.86em] text-blue-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="my-3 rounded-xl border border-white/10 bg-[#060911] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.06] text-xs text-slate-400">
        <span className="font-mono">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs sm:text-sm font-mono text-slate-200 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const blocks = content.split(/```(\w*)\n([\s\S]*?)```/g);
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < blocks.length; i += 3) {
    const prose = blocks[i];
    if (prose) {
      const lines = prose.split('\n');
      let listBuffer: { type: 'ul' | 'ol'; items: string[] } | null = null;

      const flushList = (idxKey: string) => {
        if (!listBuffer) return;
        const Tag = listBuffer.type;
        elements.push(
          <Tag
            key={`list-${idxKey}`}
            className={`my-2.5 space-y-1.5 ps-5 text-slate-200 ${
              listBuffer.type === 'ul' ? 'list-disc' : 'list-decimal'
            }`}
          >
            {listBuffer.items.map((item, j) => (
              <li key={j} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </Tag>
        );
        listBuffer = null;
      };

      lines.forEach((rawLine, lineIdx) => {
        const line = rawLine.trimEnd();
        const trimmed = line.trim();
        const keyBase = `${i}-${lineIdx}`;

        if (!trimmed) {
          flushList(keyBase);
          return;
        }

        const ulMatch = /^[-*•]\s+(.*)$/.exec(trimmed);
        if (ulMatch) {
          if (listBuffer && listBuffer.type !== 'ul') flushList(keyBase);
          if (!listBuffer) listBuffer = { type: 'ul', items: [] };
          listBuffer.items.push(ulMatch[1]);
          return;
        }

        const olMatch = /^\d+\.\s+(.*)$/.exec(trimmed);
        if (olMatch) {
          if (listBuffer && listBuffer.type !== 'ol') flushList(keyBase);
          if (!listBuffer) listBuffer = { type: 'ol', items: [] };
          listBuffer.items.push(olMatch[1]);
          return;
        }

        flushList(keyBase);

        if (trimmed.startsWith('### ')) {
          elements.push(
            <h4 key={keyBase} className="font-display text-base font-semibold text-white mt-4 mb-1.5">
              {renderInline(trimmed.slice(4))}
            </h4>
          );
        } else if (trimmed.startsWith('## ')) {
          elements.push(
            <h3 key={keyBase} className="font-display text-lg font-semibold text-white mt-5 mb-2">
              {renderInline(trimmed.slice(3))}
            </h3>
          );
        } else if (trimmed.startsWith('# ')) {
          elements.push(
            <h2 key={keyBase} className="font-display text-xl font-bold text-white mt-5 mb-2">
              {renderInline(trimmed.slice(2))}
            </h2>
          );
        } else {
          elements.push(
            <p key={keyBase} className="my-2 leading-relaxed text-slate-200">
              {renderInline(trimmed)}
            </p>
          );
        }
      });

      flushList(`end-${i}`);
    }

    if (i + 2 < blocks.length) {
      elements.push(
        <CodeBlock key={`code-${i}`} language={blocks[i + 1]} code={blocks[i + 2].replace(/\n$/, '')} />
      );
    }
  }

  return <div className="text-[15px] leading-relaxed break-words">{elements}</div>;
};
