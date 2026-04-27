const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const uploadRoutes = require("./routes/upload");
const chatRoutes = require("./routes/chat");
const sessionRoutes = require("./routes/sessions");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api", uploadRoutes);
app.use("/api", chatRoutes);
app.use("/api", sessionRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "docubot-gateway" });
});

app.listen(PORT, () => {
  console.log(`\\n  🤖 DocuBot server running on http://localhost:${PORT}\\n`);
});
