const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = 'AIzaSyAq9WKURTB-u6wd1XX8kGCJTscwgdZFEn4';

app.post('/chat', async (req, res) => {
  try {
    const messages = req.body.messages;
    const system = req.body.system;

    const geminiMessages = messages.map(function(m) {
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      };
    });

    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + GEMINI_API_KEY;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: geminiMessages
      })
    });

    const data = await response.json();
    console.log('Gemini raw:', JSON.stringify(data).slice(0, 300));

    let text = 'No response received.';
    if (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
      text = data.candidates[0].content.parts[0].text;
    }

    res.json({ content: [{ type: 'text', text: text }] });

  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, function() {
  console.log('Server running on http://localhost:3000');
});
