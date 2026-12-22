import {
  UploadCloud,
  Sparkles,
  FileSearch,
  GitCompareArrows,
  ListChecks,
  BookMarked,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { cleanFilename, truncate } from '../utils/format.js';

const SUGGESTED_PROMPTS = [
  {
    icon: BookMarked,
    title: 'Executive summary',
    prompt: 'Summarize the key points, main topics, and overall purpose of the selected documents.',
  },
  {
    icon: ListChecks,
    title: 'Extract key details',
    prompt: 'List the most important skills, metrics, dates, or requirements mentioned in these documents.',
  },
  {
    icon: GitCompareArrows,
    title: 'Compare & contrast',
    prompt: 'Highlight similarities, overlaps, and key differences across the selected documents.',
  },
  {
    icon: FileSearch,
    title: 'Deep-dive Q&A',
    prompt: 'What are the most notable strengths, findings, or conclusions supported by the text?',
  },
];

export function EmptyState({
  documents,
  selectedDocuments,
  onSelectPrompt,
  onOpenUpload,
  onQuickSelectDoc,
  onSelectAllDocs,
  apiStatus,
}) {
  const totalPages = selectedDocuments.reduce(
    (sum, d) => sum + (d.indexed_pages || 0),
    0
  );
  const totalChunks = selectedDocuments.reduce(
    (sum, d) => sum + (d.chunk_count || 0),
    0
  );

  // Case 1: Backend empty — no PDFs uploaded yet
  if (documents.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        <div className="animate-fade-up w-full max-w-xl text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Document Intelligence Workspace
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Upload your PDFs to extract text, index semantic chunks, and ask grounded questions with exact page-level citations.
          </p>

          {apiStatus === 'offline' && (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                FastAPI server not detected at <code className="font-mono">127.0.0.1:8000</code>. Start it to upload and query PDFs.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenUpload}
            className="group mx-auto mt-7 flex w-full max-w-md flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-6 py-10 transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:scale-105">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              Upload your first PDF document
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Drag &amp; drop anywhere on the window or click to browse · Max 10 MB
            </p>
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Documents exist, none selected yet
  if (selectedDocuments.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        <div className="animate-fade-up w-full max-w-xl text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Select documents to query
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Choose one or more PDFs from the sidebar — or pick one below — to launch a grounded RAG conversation.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {documents.slice(0, 5).map((doc) => (
              <button
                type="button"
                key={doc.document_id}
                onClick={() => onQuickSelectDoc(doc.document_id)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-sm transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                {truncate(cleanFilename(doc.filename), 28)}
              </button>
            ))}
            {documents.length > 1 && (
              <button
                type="button"
                onClick={onSelectAllDocs}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition hover:bg-[var(--accent-hover)]"
              >
                Select all ({documents.length})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Ready to chat with selected documents
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8">
      <div className="animate-fade-up w-full max-w-2xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--accent)]">
            <Sparkles className="h-3 w-3" />
            Querying {selectedDocuments.length}{' '}
            {selectedDocuments.length === 1 ? 'document' : 'documents'} ·{' '}
            {totalPages} {totalPages === 1 ? 'page' : 'pages'} · {totalChunks}{' '}
            chunks
          </span>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            What would you like to discover?
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[var(--text-secondary)]">
            Ask follow-up questions freely — queries are rewritten with conversation context and backed by similarity-ranked citations.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTED_PROMPTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.title}
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex flex-col items-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--accent)]/45 hover:bg-[var(--bg-surface)] hover:shadow-md"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:bg-[var(--accent)] group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-3 text-[13px] font-semibold text-[var(--text-primary)]">
                  {item.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  {item.prompt}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
