import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { api, openCitation } from './api/client.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { makeId, sameIdSet, truncate } from './utils/format.js';
import { Sidebar } from './components/Sidebar.jsx';
import { Header } from './components/Header.jsx';
import { EmptyState } from './components/EmptyState.jsx';
import { MessageList } from './components/MessageList.jsx';
import { Composer } from './components/Composer.jsx';
import { SourcesPanel } from './components/SourcesPanel.jsx';
import { UploadModal } from './components/UploadModal.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function App() {
  const [theme, setTheme] = useLocalStorage('doclens_theme', 'dark');
  const [topK, setTopK] = useLocalStorage('doclens_top_k', 3);
  const [conversations, setConversations] = useLocalStorage(
    'doclens_conversations',
    []
  );
  const [activeConversationId, setActiveConversationId] = useLocalStorage(
    'doclens_active_conversation',
    null
  );
  const [selectedDocIds, setSelectedDocIds] = useLocalStorage(
    'doclens_selected_docs',
    []
  );

  const [documents, setDocuments] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [apiStatus, setApiStatus] = useState('checking');
  const [isUploading, setIsUploading] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState(null);

  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');

  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [isSourcesOpen, setIsSourcesOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isWindowDragging, setIsWindowDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const [activeSourceMessageId, setActiveSourceMessageId] = useState(null);
  const [highlightedSourceIndex, setHighlightedSourceIndex] = useState(null);
  const [toasts, setToasts] = useState([]);


  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ type = 'info', title, message, duration = 4200 }) => {
      const id = makeId();
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  const checkHealth = useCallback(async () => {
    try {
      await api.getHealth();
      setApiStatus('online');
      return true;
    } catch {
      setApiStatus('offline');
      return false;
    }
  }, []);

  const fetchDocuments = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setIsLoadingDocs(true);
      try {
        const data = await api.listDocuments();
        const docs = Array.isArray(data?.documents) ? data.documents : [];
        setDocuments(docs);
        setApiStatus('online');

        const validIds = new Set(docs.map((d) => d.document_id));
        setSelectedDocIds((prev) => {
          const kept = prev.filter((id) => validIds.has(id));
          if (kept.length > 0) return kept;
          return docs.length > 0 ? [docs[0].document_id] : [];
        });
      } catch (err) {
        setApiStatus('offline');
        if (!silent) {
          pushToast({
            type: 'error',
            title: 'Could not load documents',
            message: err.message,
          });
        }
      } finally {
        if (!silent) setIsLoadingDocs(false);
      }
    },
    [pushToast, setSelectedDocIds]
  );


  useEffect(() => {
    checkHealth();
    fetchDocuments();
  }, [checkHealth, fetchDocuments]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (isUploadOpen && !isUploading) setIsUploadOpen(false);
        else if (isSourcesOpen && window.innerWidth < 1024)
          setIsSourcesOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isUploadOpen, isUploading, isSourcesOpen]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const selectedDocuments = useMemo(() => {
    const idSet = new Set(selectedDocIds);
    return documents.filter((d) => idSet.has(d.document_id));
  }, [documents, selectedDocIds]);

  const messages = activeConversation?.messages || [];

  const activeSourceMessage = useMemo(() => {
    if (!messages.length) return null;
    if (activeSourceMessageId) {
      const found = messages.find((m) => m.id === activeSourceMessageId);
      if (found) return found;
    }
    return [...messages].reverse().find((m) => m.role === 'assistant') || null;
  }, [messages, activeSourceMessageId]);

  const scopeMismatchNotice =
    Boolean(activeConversation?.backendConversationId) &&
    selectedDocIds.length > 0 &&
    !sameIdSet(activeConversation.documentIds, selectedDocIds);

  const handleToggleDoc = (docId) => {
    setChatError('');
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSelectAllDocs = () => {
    setChatError('');
    setSelectedDocIds(documents.map((d) => d.document_id));
  };

  const handleClearSelectedDocs = () => {
    setSelectedDocIds([]);
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setActiveSourceMessageId(null);
    setHighlightedSourceIndex(null);
    setChatError('');
    setLastFailedQuestion('');
    setPrompt('');
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const handleSelectConversation = (convId) => {
    const target = conversations.find((c) => c.id === convId);
    if (!target) return;

    setActiveConversationId(convId);
    setChatError('');
    setLastFailedQuestion('');

    const validIds = new Set(documents.map((d) => d.document_id));
    const available = target.documentIds.filter((id) => validIds.has(id));
    if (available.length > 0) {
      setSelectedDocIds(available);
    }

    const lastAssistant = [...target.messages]
      .reverse()
      .find((m) => m.role === 'assistant');
    setActiveSourceMessageId(lastAssistant?.id || null);
    setHighlightedSourceIndex(null);

    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const handleDeleteConversation = (convId) => {
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    if (activeConversationId === convId) {
      setActiveConversationId(null);
      setActiveSourceMessageId(null);
      setHighlightedSourceIndex(null);
    }
  };

  const handleUpload = useCallback(
    async (file) => {
      if (!file) return;
      const isPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        const msg = 'Only PDF files (.pdf) are supported.';
        pushToast({ type: 'error', title: 'Invalid file', message: msg });
        throw new Error(msg);
      }
      if (file.size === 0) {
        const msg = 'The selected PDF file is empty.';
        pushToast({ type: 'error', title: 'Invalid file', message: msg });
        throw new Error(msg);
      }
      if (file.size > MAX_FILE_SIZE) {
        const msg = 'PDF exceeds the 10 MB maximum file size.';
        pushToast({ type: 'error', title: 'File too large', message: msg });
        throw new Error(msg);
      }

      setIsUploading(true);
      try {
        const result = await api.uploadDocument(file);
        await fetchDocuments({ silent: true });

        if (result?.document_id) {
          setSelectedDocIds((prev) =>
            prev.includes(result.document_id)
              ? prev
              : [result.document_id, ...prev]
          );
        }

        pushToast({
          type: 'success',
          title: 'Document indexed',
          message: `${result.filename} (${result.total_pages} pages, ${result.total_chunks} chunks)`,
        });
        return result;
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Upload failed',
          message: err.message,
        });
        throw err;
      } finally {
        setIsUploading(false);
      }
    },
    [fetchDocuments, pushToast, setSelectedDocIds]
  );

  const handleDeleteDoc = async (docId) => {
    setDeletingDocId(docId);
    try {
      const res = await api.deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.document_id !== docId));
      setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
      pushToast({
        type: 'success',
        title: 'Document removed',
        message: res?.filename
          ? `${res.filename} was deleted from your knowledge base.`
          : 'Document deleted successfully.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Deletion failed',
        message: err.message,
      });
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleSendQuestion = async (overrideQuestion) => {
    const text = (
      typeof overrideQuestion === 'string' ? overrideQuestion : prompt
    ).trim();
    if (!text || isGenerating) return;

    if (selectedDocIds.length === 0) {
      pushToast({
        type: 'info',
        title: 'Select a document',
        message: 'Choose at least one PDF from the sidebar before asking a question.',
      });
      return;
    }

    setChatError('');
    setLastFailedQuestion('');
    setPrompt('');

    const sortedSelected = [...new Set(selectedDocIds)].sort();
    const canContinueExisting =
      activeConversation &&
      activeConversation.backendConversationId &&
      sameIdSet(activeConversation.documentIds, sortedSelected);

    const now = new Date().toISOString();
    const userMsg = {
      id: makeId(),
      role: 'user',
      content: text,
      createdAt: now,
    };

    let targetLocalId;
    let backendConvId = null;

    if (canContinueExisting) {
      targetLocalId = activeConversation.id;
      backendConvId = activeConversation.backendConversationId;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetLocalId
            ? { ...c, messages: [...c.messages, userMsg], updatedAt: now }
            : c
        )
      );
    } else {
      targetLocalId = makeId();
      const newConv = {
        id: targetLocalId,
        backendConversationId: null,
        title: truncate(text, 44),
        documentIds: sortedSelected,
        messages: [userMsg],
        updatedAt: now,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(targetLocalId);
      setActiveSourceMessageId(null);
      setHighlightedSourceIndex(null);
    }

    setIsGenerating(true);

    try {
      const response = await api.askQuestion({
        question: text,
        documentIds: sortedSelected,
        conversationId: backendConvId,
        topK,
      });

      setApiStatus('online');

      const assistantMsg = {
        id: makeId(),
        role: 'assistant',
        content: response.answer,
        sources: Array.isArray(response.sources) ? response.sources : [],
        questionPreview: text,
        createdAt: new Date().toISOString(),
      };

      setConversations((prev) => {
        const updated = prev.map((c) =>
          c.id === targetLocalId
            ? {
              ...c,
              backendConversationId: response.conversation_id,
              documentIds: response.document_ids?.length
                ? [...response.document_ids].sort()
                : sortedSelected,
              messages: [...c.messages, assistantMsg],
              updatedAt: assistantMsg.createdAt,
            }
            : c
        );

        const target = updated.find((c) => c.id === targetLocalId);
        return target
          ? [target, ...updated.filter((c) => c.id !== targetLocalId)]
          : updated;
      });

      setActiveSourceMessageId(assistantMsg.id);
      setHighlightedSourceIndex(null);


      if (assistantMsg.sources.length > 0 && window.innerWidth >= 1280) {
        setIsSourcesOpen(true);
      }
    } catch (err) {
      if (err.status === 0) setApiStatus('offline');
      setChatError(err.message || 'Unable to generate an answer.');
      setLastFailedQuestion(text);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRetryLast = () => {
    if (!lastFailedQuestion) return;
    handleSendQuestion(lastFailedQuestion);
  };

  const resolveSourceDocumentId = useCallback(
    (source) => {
      if (source?.document_id) return source.document_id;
      if (!source?.filename) return null;

      // Fallback when backend SourceReference does not yet include document_id:
      // prefer a matching filename inside the active conversation's document scope.
      const convDocIds = new Set(activeConversation?.documentIds || []);
      const inConversation = documents.find(
        (doc) =>
          convDocIds.has(doc.document_id) && doc.filename === source.filename
      );
      if (inConversation) return inConversation.document_id;

      if (activeConversation?.documentIds?.length === 1) {
        const onlyId = activeConversation.documentIds[0];
        if (documents.some((doc) => doc.document_id === onlyId)) {
          return onlyId;
        }
      }

      const globalMatch = documents.find(
        (doc) => doc.filename === source.filename
      );
      return globalMatch?.document_id || null;
    },
    [activeConversation, documents]
  );

  const handleOpenCitation = useCallback(
    (source, messageId = null, sourceIndex = null) => {
      if (messageId) {
        setActiveSourceMessageId(messageId);
        setHighlightedSourceIndex(sourceIndex);
      }

      const documentId = resolveSourceDocumentId(source);
      if (!documentId) {
        pushToast({
          type: 'error',
          title: 'PDF unavailable',
          message: `Could not locate the source file for "${source?.filename || 'this citation'}".`,
        });
        return;
      }

      openCitation(documentId, source.page_number);
    },
    [resolveSourceDocumentId, pushToast]
  );

  const handleInspectSource = (messageId, sourceIndex) => {
    setActiveSourceMessageId(messageId);
    setHighlightedSourceIndex(sourceIndex);
    setIsSourcesOpen(true);
  };

  const handleInspectAllSources = (messageId) => {
    setActiveSourceMessageId(messageId);
    setHighlightedSourceIndex(null);
    setIsSourcesOpen(true);
  };


  const handleDragEnter = (e) => {
    e.preventDefault();
    if (!e.dataTransfer?.types?.includes('Files')) return;
    dragDepthRef.current += 1;
    setIsWindowDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsWindowDragging(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleWindowDrop = (e) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsWindowDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleUpload(file).catch(() => { });
    }
  };

  return (
    <div
      className="app-ambient relative flex h-full w-full overflow-hidden text-[var(--text-primary)]"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleWindowDrop}
    >
      {/* Left Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        documents={documents}
        selectedDocIds={selectedDocIds}
        onToggleDoc={handleToggleDoc}
        onSelectAllDocs={handleSelectAllDocs}
        onClearSelectedDocs={handleClearSelectedDocs}
        onDeleteDoc={handleDeleteDoc}
        deletingDocId={deletingDocId}
        onOpenUpload={() => setIsUploadOpen(true)}
        onRefreshDocs={() => fetchDocuments()}
        isLoadingDocs={isLoadingDocs}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        apiStatus={apiStatus}
      />

      {/* Center Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          selectedDocuments={selectedDocuments}
          onRemoveSelectedDoc={handleToggleDoc}
          topK={topK}
          onChangeTopK={setTopK}
          isSourcesOpen={isSourcesOpen}
          onToggleSources={() => setIsSourcesOpen((prev) => !prev)}
          sourcesCount={activeSourceMessage?.sources?.length || 0}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          scopeMismatchNotice={scopeMismatchNotice}
        />

        {messages.length === 0 ? (
          <EmptyState
            documents={documents}
            selectedDocuments={selectedDocuments}
            onSelectPrompt={(suggested) => handleSendQuestion(suggested)}
            onOpenUpload={() => setIsUploadOpen(true)}
            onQuickSelectDoc={handleToggleDoc}
            onSelectAllDocs={handleSelectAllDocs}
            apiStatus={apiStatus}
          />
        ) : (
          <MessageList
            messages={messages}
            isGenerating={isGenerating}
            error={chatError}
            onDismissError={() => {
              setChatError('');
              setLastFailedQuestion('');
            }}
            onRetryLast={lastFailedQuestion ? handleRetryLast : null}
            activeSourceMessageId={activeSourceMessage?.id}
            highlightedSourceIndex={highlightedSourceIndex}
            onInspectSource={handleInspectSource}
            onInspectAllSources={handleInspectAllSources}
            onOpenCitation={handleOpenCitation}
          />
        )}

        <Composer
          value={prompt}
          onChange={setPrompt}
          onSubmit={() => handleSendQuestion()}
          disabled={selectedDocIds.length === 0}
          isGenerating={isGenerating}
          selectedCount={selectedDocuments.length}
          topK={topK}
          onOpenUpload={() => setIsUploadOpen(true)}
        />
      </div>

      {/* Right Sources Inspector */}
      <SourcesPanel
        isOpen={isSourcesOpen}
        onClose={() => setIsSourcesOpen(false)}
        message={activeSourceMessage}
        highlightedSourceIndex={highlightedSourceIndex}
        onSelectSource={(idx) => setHighlightedSourceIndex(idx)}
        onOpenCitation={(source, idx) =>
          handleOpenCitation(source, activeSourceMessage?.id, idx)
        }
      />

      {/* Upload Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={handleUpload}
        isUploading={isUploading}
      />

      {/* Global drag-and-drop overlay */}
      {isWindowDragging && (
        <div className="animate-fade-in pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-6 backdrop-blur-sm">
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-indigo-400 bg-slate-950/75 px-12 py-10 text-center shadow-2xl">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
              <UploadCloud className="h-8 w-8" />
            </div>
            <p className="mt-4 text-lg font-semibold text-white">
              Drop PDF to upload &amp; index
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Maximum 10 MB · Instantly added to your knowledge base
            </p>
          </div>
        </div>
      )}

      {/* Toasts */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
