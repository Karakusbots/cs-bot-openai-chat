// index-openai.js
const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const OpenAI = require('openai');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

const PORT = process.env.PORT || 3000;
const FIRM_NAME = process.env.FIRM_NAME || 'Kundenservice-Bot';
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Mock DB
const orders = {
  "12345": { order_id: "12345", status: "shipped", shipped_date: "2025-10-10", eta: "2025-10-17", tracking_url: "https://tracking.example/12345" },
  "98765": { order_id: "98765", status: "processing" }
};
const tickets = {};

// Routes
app.post('/webhook/message', async (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'text required' });

  try {
    const systemPrompt = `
      Du bist ein freundlicher Kundenservice-Bot für ${FIRM_NAME}.
      Antworte immer auf Deutsch.
      Wenn der Nutzer nach einer Bestellung fragt, prüfe ob eine Bestellnummer vorkommt.
      Falls ja, antworte mit "ACTION: check_order" und der Nummer.
      Wenn er ein Problem beschreibt, antworte mit "ACTION: open_ticket".
      Wenn er menschliche Hilfe will, antworte mit "ACTION: handoff".
      Sei höflich, kurz und klar.
    `;

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text }
      ]
    });

    const reply = completion.choices[0].message.content || "Entschuldigung, das habe ich nicht verstanden.";
    let action = "none";
    if (/ACTION: check_order/i.test(reply)) action = "check_order";
    else if (/ACTION: open_ticket/i.test(reply)) action = "open_ticket";
    else if (/ACTION: handoff/i.test(reply)) action = "handoff";

    res.json({
      reply_text: reply.replace(/ACTION:.*/i, "").trim(),
      action
    });

  } catch (err) {
    console.error("OpenAI error:", err);
    res.status(500).json({ error: "AI request failed" });
  }
});

app.get('/', (req,res)=>res.send(`${FIRM_NAME} läuft.`));
app.listen(PORT, ()=>console.log(`${FIRM_NAME} läuft auf Port ${PORT}`));
