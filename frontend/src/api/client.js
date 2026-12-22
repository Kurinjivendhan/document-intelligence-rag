// In development, requests go through Vite's proxy (/api -> http://127.0.0.1:8000)
// to avoid CORS issues without modifying the backend.
// For production builds on a separate origin, set VITE_API_BASE_URL.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function parseErrorDetail(response) {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') {
      return data.detail;
    }
    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((item) => item?.msg || JSON.stringify(item))
        .join('; ');
    }
    if (typeof data?.message === 'string') {
      return data.message;
    }
  } catch {
    // Fallback to status text below
  }
  return response.statusText || `Request failed (${response.status})`;
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new ApiError(
      'Unable to reach the FastAPI backend. Ensure it is running on http://127.0.0.1:8000.',
      0
    );
  }

  if (!response.ok) {
    const detail = await parseErrorDetail(response);
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getDocumentFileUrl(documentId, pageNumber) {
  const base = `${API_BASE}/documents/${encodeURIComponent(documentId)}/file`;
  const parsedPage = Number(pageNumber);
  if (Number.isInteger(parsedPage) && parsedPage >= 1) {
    return `${base}#page=${parsedPage}`;
  }
  return base;
}

export function openCitation(documentId, pageNumber) {
  if (!documentId) return false;
  const url = getDocumentFileUrl(documentId, pageNumber);
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export const api = {
  getHealth: () => request('/health'),

  listDocuments: () => request('/documents/'),

  uploadDocument: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  },

  deleteDocument: (documentId) =>
    request(`/documents/${encodeURIComponent(documentId)}`, {
      method: 'DELETE',
    }),

  askQuestion: ({ question, documentIds, conversationId, topK = 3 }) => {
    if (!question?.trim()) {
      throw new ApiError('Please enter a question.');
    }

    if (!documentIds?.length) {
      throw new ApiError('Please select at least one document.');
    }

    const body = {
      question: question.trim(),
      document_ids: documentIds,
      top_k: topK,
    };

    if (conversationId) {
      body.conversation_id = conversationId;
    }

    return request('/chat/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  },
};
