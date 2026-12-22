import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  FileText,
  Trash2,
  Check,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  X,
  UploadCloud,
} from 'lucide-react';
import { BrandMark } from './BrandMark.jsx';
import {
  cleanFilename,
  formatRelativeDate,
  truncate,
} from '../utils/format.js';

export function Sidebar({
  isOpen,
  onCloseMobile,
  documents,
  selectedDocIds,
  onToggleDoc,
  onSelectAllDocs,
  onClearSelectedDocs,
  onDeleteDoc,
  deletingDocId,
  onOpenUpload,
  onRefreshDocs,
  isLoadingDocs,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  apiStatus,
}) {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => doc.filename.toLowerCase().includes(q));
  }, [documents, search]);

  const validDocIdSet = useMemo(
    () => new Set(documents.map((d) => d.document_id)),
    [documents]
  );

  const allSelected =
    documents.length > 0 && selectedDocIds.length === documents.length;

  const statusMeta = {
    online: {
      label: 'API connected',
      dot: 'bg-emerald-500',
    },
    offline: {
      label: 'API offline',
      dot: 'bg-rose-500',
    },
    checking: {
      label: 'Checking API…',
      dot: 'bg-amber-400 animate-pulse',
    },
  }[apiStatus] || { label: 'API status', dot: 'bg-slate-400' };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[288px] shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xl transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <div className="leading-tight">
              <p className="text-[13.5px] font-semibold tracking-tight text-[var(--text-primary)]">
                DocLens
              </p>
              <p className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary actions */}
        <div className="grid grid-cols-2 gap-2 p-3">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition hover:bg-[var(--accent-hover)]"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Upload PDF
          </button>
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)]/60 px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </button>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Knowledge Base / Documents */}
          <div className="flex min-h-0 flex-1 flex-col px-3 pt-1">
            <div className="mb-2 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Knowledge Base
                </span>
                <span className="rounded-full bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                  {documents.length}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {documents.length > 0 && (
                  <button
                    type="button"
                    onClick={allSelected ? onClearSelectedDocs : onSelectAllDocs}
                    className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                  >
                    {allSelected ? 'Clear' : 'All'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRefreshDocs}
                  disabled={isLoadingDocs}
                  className="rounded-md p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  title="Refresh documents"
                  aria-label="Refresh documents"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isLoadingDocs ? 'animate-spin' : ''}`}
                  />
                </button>
              </div>
            </div>

            {documents.length > 3 && (
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter PDFs…"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 py-1.5 pr-2.5 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            )}

            <div className="flex-1 space-y-1 overflow-y-auto pr-0.5 pb-2">
              {isLoadingDocs && documents.length === 0 ? (
                <div className="space-y-2 py-1">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-14 animate-pulse rounded-xl bg-[var(--bg-surface-muted)]/80"
                    />
                  ))}
                </div>
              ) : documents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-muted)]/40 px-3 py-5 text-center">
                  <FileText className="mx-auto h-5 w-5 text-[var(--text-muted)]" />
                  <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
                    No documents indexed
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Upload a PDF to begin querying.
                  </p>
                </div>
              ) : filteredDocs.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                  No PDFs match &ldquo;{search}&rdquo;
                </p>
              ) : (
                filteredDocs.map((doc) => {
                  const isSelected = selectedDocIds.includes(doc.document_id);
                  const isConfirming = confirmDeleteId === doc.document_id;
                  const isDeleting = deletingDocId === doc.document_id;

                  return (
                    <div
                      key={doc.document_id}
                      className={`group relative rounded-xl border transition ${
                        isSelected
                          ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)]'
                          : 'border-transparent bg-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleDoc(doc.document_id)}
                        className="flex w-full items-start gap-2.5 px-2.5 py-2.5 text-left"
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent group-hover:border-[var(--accent)]/60'
                          }`}
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>

                        <div className="min-w-0 flex-1 pr-5">
                          <p
                            className="truncate text-[12.5px] font-medium text-[var(--text-primary)]"
                            title={doc.filename}
                          >
                            {cleanFilename(doc.filename)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                            <span>{doc.indexed_pages}p</span>
                            <span>·</span>
                            <span>{doc.chunk_count} chunks</span>
                            {doc.created_at && (
                              <>
                                <span>·</span>
                                <span className="truncate">
                                  {formatRelativeDate(doc.created_at)}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </button>

                      {/* Delete trigger / inline confirm */}
                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(doc.document_id);
                          }}
                          disabled={isDeleting}
                          className="absolute top-2.5 right-2 rounded-md p-1 text-[var(--text-muted)] opacity-0 transition hover:bg-rose-500/15 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100"
                          title="Delete document"
                          aria-label={`Delete ${doc.filename}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-2 border-t border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-[11px] rounded-b-xl">
                          <span className="text-rose-600 dark:text-rose-400 font-medium">
                            Delete PDF?
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => {
                                onDeleteDoc(doc.document_id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-rose-500 px-2 py-0.5 font-medium text-white hover:bg-rose-600 disabled:opacity-50"
                            >
                              {isDeleting ? '…' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent Conversations */}
          {conversations.length > 0 && (
            <div className="flex max-h-[38%] flex-col border-t border-[var(--border-subtle)] px-3 pt-3 pb-2">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent Chats
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {conversations.length}
                </span>
              </div>

              <div className="flex-1 space-y-0.5 overflow-y-auto pr-0.5">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const missingDocs = conv.documentIds.some(
                    (id) => !validDocIdSet.has(id)
                  );

                  return (
                    <div
                      key={conv.id}
                      className={`group relative flex items-center rounded-lg transition ${
                        isActive
                          ? 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]/55'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectConversation(conv.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 pr-7 text-left"
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium">
                            {truncate(conv.title || 'New conversation', 32)}
                          </p>
                          <p className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                            <span>
                              {conv.documentIds.length}{' '}
                              {conv.documentIds.length === 1 ? 'doc' : 'docs'}
                            </span>
                            <span>·</span>
                            <span>{formatRelativeDate(conv.updatedAt)}</span>
                            {missingDocs && (
                              <AlertTriangle
                                className="ml-0.5 h-3 w-3 text-amber-500"
                                title="One or more documents were removed"
                              />
                            )}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv.id)}
                        className="absolute right-1.5 rounded p-1 text-[var(--text-muted)] opacity-0 transition hover:bg-rose-500/15 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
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
