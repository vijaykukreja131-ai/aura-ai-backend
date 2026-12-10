
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use(
  "/api/chat",
  rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    message: {
      error: "Too many requests. Please try again later."
    }
  })
);

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-4-hydrogen";

app.get("/", (req, res) => {
  res.json({
    app: "AURA AI",
    status: "Backend is running"
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({
        error: "AI API key is not configured."
      });
    }

    const message = req.body.message;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 10000
    ) {
      return res.status(400).json({
        error: "Please enter a valid message."
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY
        },
        body: JSON.stringify({
          model: MODEL,
          input:
            "You are AURA AI, a helpful and intelligent assistant. " +
            "Understand Hindi and English. Reply naturally in the " +
            "language used by the user. Be concise, respectful, " +
            "truthful and safety-conscious.\n\nUser: " +
            message.trim()
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return res.status(502).json({
        error: "AI service could not process your request."
      });
    }

    res.json({
      app: "AURA AI",
      reply: data.output_text || "No response received."
    });

  } catch (error) {
    console.error("Server error:", error.message);

    res.status(500).json({
      error: "Something went wrong. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`AURA AI running on port ${PORT}`);
});
