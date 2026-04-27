import { useRef, useEffect, useState, useCallback } from "react";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";
import UploadZone from "./UploadZone";
import { streamChat } from "../utils/api";
import { IoSparkles } from "react-icons/io5";

function ChatInterface({ sessionId, messages, setMessages, onUploadMore }) {
  const messagesEndRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(
    (question) => {
      // Add user message
      const userMsg = { role: "user", content: question };
      const updatedMessages = [...messages, userMsg];
      setMessages(updatedMessages);

      // Add placeholder for AI response
      const aiMsg = { role: "assistant", content: "", sources: [] };
      setMessages([...updatedMessages, aiMsg]);

      setIsStreaming(true);

      // Build history (last 10 messages for context window)
      const history = updatedMessages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const controller = streamChat(
        sessionId,
        question,
        history,
        // onChunk
        (token, sources) => {
          if (sources) {
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                sources,
              };
              return copy;
            });
          } else if (token) {
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                content: copy[copy.length - 1].content + token,
              };
              return copy;
            });
          }
        },
        // onDone
        () => {
          setIsStreaming(false);
          abortRef.current = null;
        },
        // onError
        (error) => {
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = {
              ...copy[copy.length - 1],
              content:
                copy[copy.length - 1].content ||
                `⚠️ Error: ${error}`,
            };
            return copy;
          });
          setIsStreaming(false);
          abortRef.current = null;
        }
      );

      abortRef.current = controller;
    },
    [sessionId, messages, setMessages]
  );

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
          {messages.length === 0 ? (
            /* Empty chat state */
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500/20 to-brand-700/20 border border-brand-500/20 flex items-center justify-center mb-4">
                <IoSparkles size={24} className="text-brand-400" />
              </div>
              <h3 className="text-lg font-semibold text-surface-200 mb-1">
                Ready to chat
              </h3>
              <p className="text-sm text-surface-400 max-w-sm">
                Ask any question about your uploaded documents. I'll find
                the most relevant sections and give you a precise answer.
              </p>

              {/* Suggestion chips */}
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {[
                  "Summarize this document",
                  "What are the key points?",
                  "Explain the main findings",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => handleSend(suggestion)}
                    className="px-3 py-1.5 text-xs bg-surface-800/50 border border-surface-700/30 text-surface-400 rounded-lg hover:text-brand-300 hover:border-brand-500/30 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <MessageBubble
                key={idx}
                message={msg}
                isStreaming={
                  isStreaming && idx === messages.length - 1 && msg.role === "assistant"
                }
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Chat input */}
      <ChatInput
        onSend={handleSend}
        isStreaming={isStreaming}
        onStop={handleStop}
      />
    </div>
  );
}

export default ChatInterface;
