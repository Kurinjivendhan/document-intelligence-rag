import { useEffect, useRef } from 'react';
import { ArrowUp, Loader2, SlidersHorizontal, FileStack } from 'lucide-react';

export function Composer({
  value,
  onChange,
  onSubmit,
  disabled,
  isGenerating,
  selectedCount,
  topK,
  onOpenUpload,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!disabled && value.trim()) {
        onSubmit();
      }
    }
  };

  const canSend = !disabled && !isGenerating && value.trim().length > 0;

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-4 pt-3 pb-4 backdrop-blur-md md:px-6">
      <div className="mx-auto max-w-3xl">
        <div
          className={`relative rounded-2xl border bg-[var(--bg-surface)] shadow-lg shadow-black/5 transition dark:shadow-black/30 ${
            disabled
              ? 'border-[var(--border-subtle)] opacity-85'
              : 'border-[var(--border-strong)] focus-within:border-[var(--accent)] focus-within:ring-4 focus-within:ring-[var(--accent-ring)]'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled || isGenerating}
            placeholder={
              selectedCount > 0
                ? `Ask anything across ${selectedCount} selected ${selectedCount === 1 ? 'document' : 'documents'}…`
                : 'Select one or more PDF documents in the sidebar to start chatting…'
            }
            className="block max-h-44 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[14.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:cursor-not-allowed"
          />

          <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-surface-muted)] px-2 py-1 font-medium text-[var(--text-secondary)]">
                <FileStack className="h-3 w-3 text-[var(--accent)]" />
                {selectedCount} {selectedCount === 1 ? 'doc' : 'docs'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-surface-muted)] px-2 py-1">
                <SlidersHorizontal className="h-3 w-3" />
                Top {topK} chunks
              </span>
              {selectedCount === 0 && (
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="rounded-md px-2 py-1 text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                >
                  + Upload PDF
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSend}
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                canSend
                  ? 'bg-[var(--accent)] text-white shadow-sm shadow-indigo-500/30 hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
              } disabled:cursor-not-allowed`}
              aria-label="Send question"
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
          Press <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1 font-mono text-[10px]">Enter</kbd> to send ·{' '}
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1 font-mono text-[10px]">Shift</kbd>+
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1 font-mono text-[10px]">Enter</kbd> for newline · Answers are grounded in retrieved PDF context.
        </p>
      </div>
    </div>
  );
}
