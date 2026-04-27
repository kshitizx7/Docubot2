import { useState, useEffect, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import UploadZone from "./components/UploadZone";
import ChatInterface from "./components/ChatInterface";
import DocumentList from "./components/DocumentList";
import { getSessions, createSession, deleteSession } from "./utils/api";
import { HiOutlineMenuAlt2 } from "react-icons/hi";
import { IoSparkles } from "react-icons/io5";

function App() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await getSessions();
      setSessions(data);
      if (data.length > 0 && !activeSessionId) {
        setActiveSessionId(data[0].id);
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async () => {
    try {
      const session = await createSession();
      setSessions((prev) => [session, ...prev]);
      setActiveSessionId(session.id);
      setMessages((prev) => ({ ...prev, [session.id]: [] }));
    } catch (err) {
      console.error("Failed to create session:", err);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setMessages((prev) => {
        const copy = { ...prev };
        delete copy[sessionId];
        return copy;
      });
      if (activeSessionId === sessionId) {
        const remaining = sessions.filter((s) => s.id !== sessionId);
        setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  };

  const handleDocumentUploaded = useCallback(
    (docInfo) => {
      // Refresh session to show new document
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, documents: [...(s.documents || []), docInfo] }
            : s
        )
      );
    },
    [activeSessionId]
  );

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const sessionMessages = messages[activeSessionId] || [];

  const setSessionMessages = useCallback(
    (updater) => {
      setMessages((prev) => ({
        ...prev,
        [activeSessionId]:
          typeof updater === "function"
            ? updater(prev[activeSessionId] || [])
            : updater,
      }));
    },
    [activeSessionId]
  );

  return (
    <div className="flex h-screen bg-surface-900">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-72" : "w-0"
        } transition-all duration-300 overflow-hidden flex-shrink-0`}
      >
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={setActiveSessionId}
          onCreateSession={handleCreateSession}
          onDeleteSession={handleDeleteSession}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 flex items-center px-4 gap-3 border-b border-surface-800/50 bg-surface-900/80 backdrop-blur-sm flex-shrink-0">
          <button
            id="toggle-sidebar-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
          >
            <HiOutlineMenuAlt2 size={20} />
          </button>

          <div className="flex items-center gap-2">
            <IoSparkles className="text-brand-400" size={20} />
            <h1 className="text-lg font-semibold text-surface-100">
              DocuBot
            </h1>
          </div>

          {activeSession && (
            <div className="ml-4 flex items-center gap-2">
              <span className="text-sm text-surface-500">|</span>
              <span className="text-sm text-surface-400 truncate max-w-xs">
                {activeSession.name}
              </span>
              {activeSession.documents?.length > 0 && (
                <span className="text-xs bg-brand-500/20 text-brand-300 px-2 py-0.5 rounded-full">
                  {activeSession.documents.length} doc
                  {activeSession.documents.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          )}
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-hidden">
          {!activeSession ? (
            /* No session selected */
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mb-6 shadow-lg shadow-brand-500/20">
                <IoSparkles size={36} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-surface-100 mb-2">
                Welcome to DocuBot
              </h2>
              <p className="text-surface-400 mb-6 max-w-md">
                Your AI-powered document assistant. Upload PDFs and ask
                questions — all powered by local AI with Ollama.
              </p>
              <button
                id="create-first-session-btn"
                onClick={handleCreateSession}
                className="px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl font-medium transition-all hover:shadow-lg hover:shadow-brand-500/25 active:scale-95"
              >
                Start a New Session
              </button>
            </div>
          ) : (
            /* Active session */
            <div className="h-full flex flex-col">
              {/* Document list bar */}
              <DocumentList
                sessionId={activeSessionId}
                documents={activeSession.documents || []}
              />

              {/* Upload zone or Chat */}
              {!activeSession.documents ||
              activeSession.documents.length === 0 ? (
                <div className="flex-1 flex items-center justify-center p-8">
                  <UploadZone
                    sessionId={activeSessionId}
                    onDocumentUploaded={handleDocumentUploaded}
                  />
                </div>
              ) : (
                <ChatInterface
                  sessionId={activeSessionId}
                  messages={sessionMessages}
                  setMessages={setSessionMessages}
                  onUploadMore={handleDocumentUploaded}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
