const API_BASE = "/api";

/**
 * Fetch all sessions
 */
export async function getSessions() {
  const res = await fetch(`${API_BASE}/sessions`);
  if (!res.ok) throw new Error("Failed to fetch sessions");
  const data = await res.json();
  return data.sessions;
}

/**
 * Create a new session
 */
export async function createSession(name) {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error("Failed to create session");
  const data = await res.json();
  return data.session;
}

/**
 * Delete a session
 */
export async function deleteSession(sessionId) {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete session");
  return true;
}

/**
 * Get documents for a session
 */
export async function getSessionDocuments(sessionId) {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/documents`);
  if (!res.ok) throw new Error("Failed to fetch documents");
  const data = await res.json();
  return data.documents;
}

/**
 * Upload a PDF document to a session
 */
export async function uploadDocument(sessionId, file, onProgress) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("session_id", sessionId);

  const xhr = new XMLHttpRequest();

  return new Promise((resolve, reject) => {
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error || "Upload failed"));
        } catch {
          reject(new Error("Upload failed"));
        }
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.open("POST", `${API_BASE}/upload`);
    xhr.send(formData);
  });
}

/**
 * Stream a chat response using fetch + ReadableStream
 * Returns an AbortController for cancellation
 */
export function streamChat(sessionId, question, chatHistory, onChunk, onDone, onError) {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          question,
          chat_history: chatHistory,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        onError(err.error || "Chat request failed");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE lines
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "token") {
                onChunk(data.content);
              } else if (data.type === "sources") {
                onChunk(null, data.content);
              } else if (data.type === "error") {
                onError(data.content);
              } else if (data.type === "done") {
                onDone();
              }
            } catch (e) {
              // Skip malformed lines
            }
          }
        }
      }

      onDone();
    } catch (err) {
      if (err.name !== "AbortError") {
        onError(err.message || "Chat request failed");
      }
    }
  })();

  return controller;
}
