import {
  X,
  FileText,
  Layers,
  Hash,
  Sparkles,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import {
  cleanFilename,
  formatSimilarityPercent,
  getSimilarityTone,
} from '../utils/format.js';

export function SourcesPanel({
  isOpen,
  onClose,
  message,
  highlightedSourceIndex,
  onSelectSource,
  onOpenCitation,
}) {
  if (!isOpen) return null;

  const sources = message?.sources || [];
  const avgSimilarity = sources.length
    ? sources.reduce((sum, s) => sum + (s.similarity || 0), 0) / sources.length
    : 0;
  const uniqueFiles = new Set(sources.map((s) => s.filename)).size;
  const uniquePages = new Set(
    sources.map((s) => `${s.filename}::${s.page_number}`)
  ).size;

  return (
    <>
      {/* Backdrop on mobile/tablet */}
      <div
        className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden"
        onClick={onClose}
      />

      <aside className="fixed inset-y-0 right-0 z-40 flex w-[320px] shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xl lg:static lg:z-auto lg:w-[332px]">
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Sources &amp; Evidence
            </h2>
            {sources.length > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                {sources.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            aria-label="Close sources panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!sources.length ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                No citations selected
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Ask a question or click any citation badge under an assistant response to inspect matching document chunks and similarity scores.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary metrics */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-2.5 text-center">
                  <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {formatSimilarityPercent(avgSimilarity)}%
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                    Avg match
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-2.5 text-center">
                  <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {uniqueFiles}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                    {uniqueFiles === 1 ? 'File' : 'Files'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-2.5 text-center">
                  <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {uniquePages}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                    {uniquePages === 1 ? 'Page' : 'Pages'}
                  </p>
                </div>
              </div>

              {message?.questionPreview && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 px-3 py-2.5">
                  <p className="text-[10.5px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    Evidence for prompt
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {message.questionPreview}
                  </p>
                </div>
              )}

              {/* Source cards */}
              <div className="space-y-2.5">
                {sources.map((source, idx) => {
                  const pct = formatSimilarityPercent(source.similarity);
                  const tone = getSimilarityTone(source.similarity);
                  const isHighlighted = highlightedSourceIndex === idx;

                  return (
                    <div
                      key={`${source.filename}-${source.page_number}-${source.chunk_index}-${idx}`}
                      onClick={() => onSelectSource(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSource(idx);
                        }
                      }}
                      className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
                        isHighlighted
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent-ring)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--bg-surface-muted)] font-mono text-[10.5px] font-semibold text-[var(--text-secondary)]">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p
                              className="truncate text-[12.5px] font-medium text-[var(--text-primary)]"
                              title={source.filename}
                            >
                              {cleanFilename(source.filename)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium ${tone.badge}`}
                        >
                          {pct}%
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3 text-[11.5px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          Page {source.page_number}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Hash className="h-3 w-3" />
                          Chunk {source.chunk_index}
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1 text-[11px]">
                          <Layers className="h-3 w-3" />
                          {tone.label}
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <p className="font-mono text-[10.5px] text-[var(--text-muted)]">
                          Similarity: {Number(source.similarity).toFixed(4)}
                        </p>
                        {onOpenCitation && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCitation(source, idx);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open p.{source.page_number}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
