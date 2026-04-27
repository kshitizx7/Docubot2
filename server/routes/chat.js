const express = require("express");
const axios = require("axios");

const router = express.Router();

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

router.post("/chat", async (req, res) => {
  try {
    const { session_id, question, chat_history } = req.body;

    if (!session_id || !question) {
      return res
        .status(400)
        .json({ error: "session_id and question are required" });
    }

    // Set SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    // Proxy streaming response from Python AI service
    const response = await axios.post(
      `${AI_SERVICE_URL}/api/chat`,
      { session_id, question, chat_history: chat_history || [] },
      {
        responseType: "stream",
        timeout: 120000, // 2 min timeout
      }
    );

    // Pipe the SSE stream through
    response.data.on("data", (chunk) => {
      res.write(chunk);
    });

    response.data.on("end", () => {
      res.end();
    });

    response.data.on("error", (err) => {
      console.error("Stream error:", err.message);
      res.write(
        `data: ${JSON.stringify({ type: "error", content: "Stream interrupted" })}\n\n`
      );
      res.end();
    });

    // Handle client disconnect
    req.on("close", () => {
      response.data.destroy();
    });
  } catch (error) {
    const message =
      error.response?.data?.detail || error.message || "Chat request failed";

    // If headers already sent, send as SSE
    if (res.headersSent) {
      res.write(
        `data: ${JSON.stringify({ type: "error", content: message })}\n\n`
      );
      res.end();
    } else {
      res.status(500).json({ error: message });
    }
  }
});

module.exports = router;
