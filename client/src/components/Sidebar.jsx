import { IoSparkles } from "react-icons/io5";
import { HiPlus, HiTrash } from "react-icons/hi";
import { BsChatLeftTextFill } from "react-icons/bs";

function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
}) {
  return (
    <div className="h-full flex flex-col bg-surface-950 border-r border-surface-800/50">
      {/* Logo area */}
      <div className="p-4 pb-3">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-md shadow-brand-500/20">
            <IoSparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold gradient-text">DocuBot</h1>
            <p className="text-[10px] text-surface-500 font-medium tracking-wider uppercase">
              AI Document Assistant
            </p>
          </div>
        </div>

        {/* New session button */}
        <button
          id="new-session-btn"
          onClick={onCreateSession}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-surface-700/50 hover:border-brand-500/40 hover:bg-brand-500/10 text-surface-300 hover:text-brand-300 transition-all group"
        >
          <HiPlus
            size={16}
            className="group-hover:rotate-90 transition-transform duration-300"
          />
          <span className="text-sm font-medium">New Session</span>
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-4">
        <p className="text-[10px] font-semibold text-surface-500 uppercase tracking-wider px-2 mb-2">
          Sessions
        </p>

        {sessions.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <BsChatLeftTextFill
              size={24}
              className="text-surface-700 mx-auto mb-2"
            />
            <p className="text-xs text-surface-600">No sessions yet</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                  session.id === activeSessionId
                    ? "bg-brand-500/15 border border-brand-500/20 text-brand-200"
                    : "hover:bg-surface-800/50 text-surface-400 hover:text-surface-200 border border-transparent"
                }`}
                onClick={() => onSelectSession(session.id)}
              >
                <BsChatLeftTextFill
                  size={13}
                  className={
                    session.id === activeSessionId
                      ? "text-brand-400"
                      : "text-surface-600"
                  }
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {session.name}
                  </p>
                  <p className="text-[10px] text-surface-600 mt-0.5">
                    {session.documents?.length || 0} document
                    {(session.documents?.length || 0) !== 1 ? "s" : ""}
                  </p>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-surface-600 hover:text-red-400 transition-all"
                  title="Delete session"
                >
                  <HiTrash size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-surface-800/50">
        <div className="flex items-center gap-2 px-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-soft" />
          <span className="text-[11px] text-surface-500">
            Powered by Ollama
          </span>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
