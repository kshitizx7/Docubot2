import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { IoSparkles } from "react-icons/io5";
import { HiUser } from "react-icons/hi";
import { HiDocumentText } from "react-icons/hi";

function MessageBubble({ message, isStreaming }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-3 animate-slide-up ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 mt-0.5">
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center ${
            isUser
              ? "bg-surface-700"
              : "bg-gradient-to-br from-brand-500 to-brand-700 shadow-md shadow-brand-500/20"
          }`}
        >
          {isUser ? (
            <HiUser size={16} className="text-surface-300" />
          ) : (
            <IoSparkles size={14} className="text-white" />
          )}
        </div>
      </div>

      <div
        className={`flex-1 min-w-0 ${isUser ? "flex justify-end" : ""}`}
      >
        {/* Message */}
        <div
          className={`rounded-2xl px-4 py-3 max-w-[85%] ${
            isUser
              ? "bg-brand-600 text-white rounded-tr-md"
              : "bg-surface-800/60 border border-surface-700/50 text-surface-200 rounded-tl-md"
          }`}
        >
          {isUser ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {message.content}
            </p>
          ) : (
            <div className="message-content text-sm">
              {message.content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.content}
                </ReactMarkdown>
              ) : isStreaming ? (
                <div className="flex items-center gap-1.5 py-1">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Sources */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 max-w-[85%]">
            {message.sources.map((source, idx) => (
              <div
                key={idx}
                className="flex items-center gap-1 px-2 py-1 bg-surface-800/40 border border-surface-700/30 rounded-lg text-xs text-surface-400 hover:text-surface-300 hover:border-surface-600/50 transition-colors cursor-default"
                title={source.snippet}
              >
                <HiDocumentText size={12} className="text-brand-400" />
                <span className="truncate max-w-[120px]">
                  {source.filename}
                </span>
                <span className="text-surface-600">p.{source.page}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
