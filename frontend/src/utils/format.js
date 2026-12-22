export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function cleanFilename(filename) {
  if (!filename) return 'Untitled.pdf';
  return filename.replace(/\.pdf$/i, '');
}

export function truncate(text, max = 38) {
  if (!text) return '';
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function formatSimilarityPercent(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) return 0;
  const clamped = Math.max(0, Math.min(1, score));
  return Math.round(clamped * 100);
}

export function getSimilarityTone(score) {
  const pct = formatSimilarityPercent(score);
  if (pct >= 75) {
    return {
      label: 'Strong match',
      badge: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      bar: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (pct >= 50) {
    return {
      label: 'Relevant',
      badge: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
      bar: 'bg-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    label: 'Partial match',
    badge: 'bg-slate-500/12 text-slate-600 dark:text-slate-400 border-slate-500/25',
    bar: 'bg-slate-400 dark:bg-slate-500',
    text: 'text-slate-600 dark:text-slate-400',
  };
}

export function sameIdSet(a = [], b = []) {
  if (a.length !== b.length) return false;
  const sortedA = [...new Set(a)].sort();
  const sortedB = [...new Set(b)].sort();
  if (sortedA.length !== sortedB.length) return false;
  return sortedA.every((val, idx) => val === sortedB[idx]);
}

export function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
