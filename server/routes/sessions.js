const express = require("express");
const axios = require("axios");

const router = express.Router();

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

// List all sessions
router.get("/sessions", async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/api/sessions`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch sessions" });
  }
});

// Create a new session
router.post("/sessions", async (req, res) => {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/api/sessions`, req.body);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: "Failed to create session" });
  }
});

// Delete a session
router.delete("/sessions/:id", async (req, res) => {
  try {
    const response = await axios.delete(
      `${AI_SERVICE_URL}/api/sessions/${req.params.id}`
    );
    res.json(response.data);
  } catch (error) {
    const status = error.response?.status || 500;
    res.status(status).json({ error: "Failed to delete session" });
  }
});

// List documents in a session
router.get("/sessions/:id/documents", async (req, res) => {
  try {
    const response = await axios.get(
      `${AI_SERVICE_URL}/api/sessions/${req.params.id}/documents`
    );
    res.json(response.data);
  } catch (error) {
    const status = error.response?.status || 500;
    res.status(status).json({ error: "Failed to fetch documents" });
  }
});

module.exports = router;
