
const express = require("express");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    // Check API key
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Chatbot API key is not configured.",
      });
    }

    // Validate user message
    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message (maximum 1000 characters).",
      });
    }

    // Keep only the latest 10 valid conversation messages
    const validHistory = Array.isArray(history)
      ? history
          .filter(
            (item) =>
              ["user", "model"].includes(item.role) &&
              typeof item.text === "string" &&
              item.text.trim()
          )
          .slice(-10)
          .map((item) => ({
            role: item.role,
            parts: [{ text: item.text.slice(0, 1000) }],
          }))
      : [];

    // Load the official Gemini SDK
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
     model: "gemini-3.5-flash-lite",
      contents: [
        ...validHistory,
        {
          role: "user",
          parts: [{ text: message.trim() }],
        },
      ],
      config: {
        systemInstruction:
          "You are CampusEvents AI, a friendly and helpful chatbot for a College Event Management System. Help students and administrators understand how to use the website, including event discovery, registration, cancellation, QR attendance, feedback, announcements, reminders, dashboards, and reports. Give clear, beginner-friendly answers. You may answer general questions too. Never claim to have accessed or changed a user's account, registration, attendance, or college records. Do not ask for passwords, API keys, or other confidential information. If you do not know something about this particular college website, say so honestly.",
      },
    });

    return res.status(200).json({
      success: true,
      reply: response.text || "Sorry, I could not generate a response.",
    });
  } catch (error) {
    console.error("Chatbot Error:", error);

    return res.status(500).json({
      success: false,
      message: "The chatbot is temporarily unavailable. Please try again.",
    });
  }
});

module.exports = router;
