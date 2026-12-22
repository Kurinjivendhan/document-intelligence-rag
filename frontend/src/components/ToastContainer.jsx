import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ICON_MAP = {
  success: {
    Icon: CheckCircle2,
    classes: 'text-emerald-500 dark:text-emerald-400',
    border: 'border-emerald-500/25',
  },
  error: {
    Icon: AlertCircle,
    classes: 'text-rose-500 dark:text-rose-400',
    border: 'border-rose-500/25',
  },
  info: {
    Icon: Info,
    classes: 'text-indigo-500 dark:text-indigo-400',
    border: 'border-indigo-500/25',
  },
};

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const meta = ICON_MAP[toast.type] || ICON_MAP.info;
        const Icon = meta.Icon;

        return (
          <div
            key={toast.id}
            className={`animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl border ${meta.border} bg-[var(--bg-surface-elevated)]/95 px-3.5 py-3 shadow-xl shadow-black/15 backdrop-blur-md`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.classes}`} />
            <div className="min-w-0 flex-1">
              {toast.title && (
                <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {toast.title}
                </p>
              )}
              <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-0.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
