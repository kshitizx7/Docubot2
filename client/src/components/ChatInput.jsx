import { useState, useRef } from "react";
import { HiPaperAirplane } from "react-icons/hi";
import { HiStop } from "react-icons/hi2";

function ChatInput({ onSend, isStreaming, onStop }) {
  const [input, setInput] = useState("");
  const textareaRef = useRef(null);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setInput("");

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    // Auto-resize
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
    }
  };

  return (
    <div className="p-4 border-t border-surface-800/50 bg-surface-900/80 backdrop-blur-sm">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-end gap-2 glass rounded-2xl p-2">
          <textarea
            ref={textareaRef}
            id="chat-input"
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your documents..."
            rows={1}
            className="flex-1 bg-transparent text-sm text-surface-200 placeholder-surface-500 resize-none outline-none px-3 py-2 max-h-40 custom-scrollbar"
          />

          {isStreaming ? (
            <button
              id="stop-generating-btn"
              onClick={onStop}
              className="flex-shrink-0 p-2.5 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
              title="Stop generating"
            >
              <HiStop size={18} />
            </button>
          ) : (
            <button
              id="send-message-btn"
              onClick={handleSubmit}
              disabled={!input.trim()}
              className="flex-shrink-0 p-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 disabled:active:scale-100"
              title="Send message"
            >
              <HiPaperAirplane size={18} />
            </button>
          )}
        </div>

        <p className="text-[10px] text-surface-600 text-center mt-2">
          Responses are grounded in your uploaded documents • Powered by Ollama
        </p>
      </div>
    </div>
  );
}

export default ChatInput;
