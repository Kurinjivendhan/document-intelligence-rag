import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  FileText,
  AlertCircle,
  RotateCcw,
  BookOpen,
  ExternalLink,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark.jsx';
import { MarkdownRenderer } from './MarkdownRenderer.jsx';
import {
  cleanFilename,
  formatSimilarityPercent,
  formatTime,
  truncate,
} from '../utils/format.js';

const LOADING_STAGES = [
  'Rewriting question with conversation context…',
  'Searching vector store for top matching chunks…',
  'Synthesizing grounded answer…',
];

function LoadingIndicator() {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStageIndex(1), 1600);
    const t2 = setTimeout(() => setStageIndex(2), 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="animate-fade-up flex items-start gap-3">
      <div className="mt-0.5 shrink-0">
        <BrandMark size={28} />
      </div>
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {LOADING_STAGES[stageIndex]}
          </span>
        </div>
      </div>
    </div>
  );
}

function AssistantMessage({
  message,
  isActiveSourceMessage,
  highlightedSourceIndex,
  onInspectSource,
  onInspectAllSources,
  onOpenCitation,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="animate-fade-up flex items-start gap-3">
      <div className="mt-0.5 shrink-0">
        <BrandMark size={28} />
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 shadow-sm">
          <MarkdownRenderer content={message.content} />

          {/* Action footer */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              {message.createdAt && <span>{formatTime(message.createdAt)}</span>}
              {message.sources?.length > 0 && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => onInspectAllSources(message.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium transition ${
                      isActiveSourceMessage
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <BookOpen className="h-3 w-3" />
                    {message.sources.length}{' '}
                    {message.sources.length === 1 ? 'citation' : 'citations'}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inline source citation chips */}
        {message.sources?.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {message.sources.map((src, idx) => {
              const pct = formatSimilarityPercent(src.similarity);
              const isHighlighted =
                isActiveSourceMessage && highlightedSourceIndex === idx;

              return (
                <button
                  type="button"
                  key={`${message.id}-src-${idx}`}
                  onClick={() =>
                    onOpenCitation
                      ? onOpenCitation(src, message.id, idx)
                      : onInspectSource(message.id, idx)
                  }
                  className={`group/chip inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] transition ${
                    isHighlighted
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:border-[var(--accent)]/60 hover:bg-[var(--accent-soft)]/50 hover:text-[var(--text-primary)]'
                  }`}
                  title={`Open ${src.filename} at page ${src.page_number} (Chunk ${src.chunk_index}, ${pct}% match)`}
                >
                  <span className="font-mono text-[10px] font-semibold opacity-70">
                    [{idx + 1}]
                  </span>
                  <FileText className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                  <span className="max-w-[140px] truncate">
                    {truncate(cleanFilename(src.filename), 22)}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    p.{src.page_number}
                  </span>
                  <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    {pct}%
                  </span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-50 transition group-hover/chip:opacity-100" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function MessageList({
  messages,
  isGenerating,
  error,
  onDismissError,
  onRetryLast,
  activeSourceMessageId,
  highlightedSourceIndex,
  onInspectSource,
  onInspectAllSources,
  onOpenCitation,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating, error]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 md:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div
                key={msg.id}
                className="animate-fade-up flex flex-col items-end gap-1"
              >
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--accent)] px-4 py-3 text-[14.5px] leading-relaxed text-white shadow-sm shadow-indigo-500/20">
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                </div>
                {msg.createdAt && (
                  <span className="pr-1 text-[10.5px] text-[var(--text-muted)]">
                    {formatTime(msg.createdAt)}
                  </span>
                )}
              </div>
            );
          }

          return (
            <AssistantMessage
              key={msg.id}
              message={msg}
              isActiveSourceMessage={msg.id === activeSourceMessageId}
              highlightedSourceIndex={highlightedSourceIndex}
              onInspectSource={onInspectSource}
              onInspectAllSources={onInspectAllSources}
              onOpenCitation={onOpenCitation}
            />
          );
        })}

        {isGenerating && <LoadingIndicator />}

        {error && (
          <div className="animate-fade-up flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3.5 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">Request failed</p>
              <p className="mt-0.5 text-xs leading-relaxed opacity-90">{error}</p>
              {onRetryLast && (
                <button
                  type="button"
                  onClick={onRetryLast}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-rose-600"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry question
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="rounded-md p-1 text-rose-500/80 transition hover:bg-rose-500/15 hover:text-rose-500"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div ref={bottomRef} className="h-2" />
      </div>
    </div>
  );
}
