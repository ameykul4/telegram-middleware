const express = require('express');

const app = express();
app.use(express.json());

const DIFY_API_KEY = process.env.DIFY_API_KEY;
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;
const DIFY_API_URL = 'https://api.dify.ai/v1/chat-messages';

// Store conversation IDs per user
const conversations = {};

app.post('/webhook', async (req, res) => {
  const message = req.body.message;
  if (!message || !message.text) return res.sendStatus(200);

  const chatId = message.chat.id;
  const userMessage = message.text;
  const userId = `telegram_${chatId}`;

  let replyText = 'Sorry, something went wrong.';

  try {
    const body = {
      inputs: {},
      query: userMessage,
      response_mode: 'blocking',
      user: userId,
    };

    // Keep conversation going if we have a conversation ID
    if (conversations[chatId]) {
      body.conversation_id = conversations[chatId];
    }

    const response = await fetch(DIFY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIFY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    replyText = data.answer;

    // Save conversation ID for memory
    if (data.conversation_id) {
      conversations[chatId] = data.conversation_id;
    }

  } catch (err) {
    console.error('Error:', err);
  }

  // Send reply back to Telegram
  await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: replyText,
    }),
  });

  res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));