import { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { formatFileSize } from '../utils/format.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB — matches backend MAX_FILE_SIZE

export function UploadModal({ isOpen, onClose, onUpload, isUploading }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState('');

  if (!isOpen) return null;

  const validateAndSelect = (file) => {
    setValidationError('');
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setValidationError('Only PDF documents (.pdf) are supported.');
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setValidationError('The selected PDF file appears to be empty.');
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setValidationError('File exceeds the 10 MB maximum upload size.');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    validateAndSelect(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile || isUploading) return;
    try {
      await onUpload(selectedFile);
      setSelectedFile(null);
      setValidationError('');
      onClose();
    } catch (err) {
      setValidationError(err.message || 'Upload failed. Please try again.');
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setValidationError('');
    onClose();
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        className="animate-fade-up w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl shadow-black/30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Upload PDF Document
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Text is extracted, split into overlapping chunks, embedded, and indexed for retrieval.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
            aria-label="Close upload dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !isUploading && inputRef.current?.click()}
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-9 text-center transition ${
            isDragging
              ? 'border-indigo-500 bg-indigo-500/10'
              : selectedFile
                ? 'border-emerald-500/45 bg-emerald-500/5'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface-muted)]/60 hover:border-indigo-500/60 hover:bg-indigo-500/5'
          } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              validateAndSelect(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {selectedFile ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <FileText className="h-6 w-6" />
              </div>
              <p className="mt-3 max-w-full truncate text-sm font-medium text-[var(--text-primary)]">
                {selectedFile.name}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {formatFileSize(selectedFile.size)} · Ready to index
              </p>
              {!isUploading && (
                <span className="mt-2.5 text-[11.5px] text-[var(--text-muted)] underline underline-offset-2">
                  Click or drop to replace file
                </span>
              )}
            </>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                Drop your PDF here, or{' '}
                <span className="text-[var(--accent)]">browse</span>
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                PDF files only · Maximum 10 MB
              </p>
            </>
          )}
        </div>

        {validationError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {isUploading && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-indigo-500/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--accent)]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span>Extracting text, chunking, and generating embeddings…</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedFile || isUploading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Indexing…
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Upload &amp; Index
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
