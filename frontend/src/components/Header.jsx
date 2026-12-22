import { useState, useRef, useEffect } from 'react';
import {
  PanelLeft,
  SlidersHorizontal,
  BookOpen,
  Sun,
  Moon,
  X,
  FileText,
  Sparkles,
} from 'lucide-react';
import { cleanFilename, truncate } from '../utils/format.js';

export function Header({
  isSidebarOpen,
  onToggleSidebar,
  selectedDocuments,
  onRemoveSelectedDoc,
  topK,
  onChangeTopK,
  isSourcesOpen,
  onToggleSources,
  sourcesCount,
  theme,
  onToggleTheme,
  scopeMismatchNotice,
}) {
  const [showTopKMenu, setShowTopKMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!showTopKMenu) return;
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowTopKMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showTopKMenu]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-3 backdrop-blur-xl md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          aria-label={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {/* Active document scope chips */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
          {selectedDocuments.length === 0 ? (
            <span className="truncate text-[13px] font-medium text-[var(--text-muted)]">
              No documents selected
            </span>
          ) : (
            <>
              {selectedDocuments.slice(0, 3).map((doc) => (
                <span
                  key={doc.document_id}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/80 px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-primary)]"
                  title={doc.filename}
                >
                  <FileText className="h-3 w-3 text-[var(--accent)]" />
                  <span>{truncate(cleanFilename(doc.filename), 22)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveSelectedDoc(doc.document_id)}
                    className="rounded text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                    aria-label={`Remove ${doc.filename} from scope`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {selectedDocuments.length > 3 && (
                <span className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  +{selectedDocuments.length - 3} more
                </span>
              )}
              {scopeMismatchNotice && (
                <span className="hidden shrink-0 items-center gap-1 rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] xl:inline-flex">
                  <Sparkles className="h-3 w-3" />
                  New thread on next send
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Retrieval top_k control */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowTopKMenu((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            title="Adjust retrieval depth (top_k)"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Top K</span>
            <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
              {topK}
            </span>
          </button>

          {showTopKMenu && (
            <div className="animate-fade-up absolute top-10 right-0 z-50 w-64 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] p-4 shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Retrieval Depth (top_k)
                </span>
                <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                  {topK}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Number of most similar document chunks retrieved per question (1–10). Higher values provide broader context.
              </p>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={topK}
                onChange={(e) => onChangeTopK(Number(e.target.value))}
                className="rag-slider mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>1 (Focused)</span>
                <span>10 (Broad)</span>
              </div>
            </div>
          )}
        </div>

        {/* Sources drawer toggle */}
        <button
          type="button"
          onClick={onToggleSources}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
            isSourcesOpen
              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
          }`}
          title="Toggle sources panel"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sources</span>
          {sourcesCount > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-white">
              {sourcesCount}
            </span>
          )}
        </button>

        {/* Theme switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
