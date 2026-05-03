const chat = document.getElementById('chat');
const input = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');

const API_URL = 'http://localhost:3000/chat';

const SYSTEM = `You are a clear, friendly, and nonpartisan election educator. You explain how elections work in the United States — including voter registration, primaries, general elections, ballot counting, the Electoral College, and result certification. You are factual and neutral: never favor any party or candidate. Use simple language. When helpful, use short bullet points or numbered steps. Keep responses concise (under 180 words unless a timeline is requested). If asked to show a timeline, format it clearly with phases and timeframes. Always encourage civic participation.`;

const history = [];

/* ---------- DOM helpers ---------- */

function addMsg(role, html, isHtml = false) {
  const div = document.createElement('div');
  div.className = 'msg ' + (role === 'user' ? 'user' : 'bot');

  const av = document.createElement('div');
  av.className = 'avatar ' + (role === 'user' ? 'user' : 'bot');
  av.textContent = role === 'user' ? 'You' : 'E';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  if (isHtml) bubble.innerHTML = html;
  else bubble.textContent = html;

  div.appendChild(av);
  div.appendChild(bubble);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return bubble;
}

function showTyping() {
  const div = document.createElement('div');
  div.className = 'msg bot';
  div.id = 'typing-indicator';

  const av = document.createElement('div');
  av.className = 'avatar bot';
  av.textContent = 'E';

  const t = document.createElement('div');
  t.className = 'typing';
  t.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';

  div.appendChild(av);
  div.appendChild(t);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById('typing-indicator');
  if (t) t.remove();
}

/* ---------- Markdown → HTML ---------- */

function formatResponse(text) {
  let html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');

  const lines = html.split('\n');
  let out = '';
  let inList = false;
  let listType = '';

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      if (inList) { out += `</${listType}>`; inList = false; }
      out += '<br>';
      continue;
    }

    const numMatch    = line.match(/^(\d+)\.\s+(.*)/);
    const bulletMatch = line.match(/^[-•]\s+(.*)/);

    if (numMatch) {
      if (!inList || listType !== 'ol') {
        if (inList) out += `</${listType}>`;
        out += '<ol>'; inList = true; listType = 'ol';
      }
      out += `<li>${numMatch[2]}</li>`;
    } else if (bulletMatch) {
      if (!inList || listType !== 'ul') {
        if (inList) out += `</${listType}>`;
        out += '<ul>'; inList = true; listType = 'ul';
      }
      out += `<li>${bulletMatch[1]}</li>`;
    } else {
      if (inList) { out += `</${listType}>`; inList = false; }
      out += `<p>${line}</p>`;
    }
  }

  if (inList) out += `</${listType}>`;
  return out;
}

/* ---------- API ---------- */

async function ask(question) {
  input.value = question;
  await sendMsg();
}

async function sendMsg() {
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  sendBtn.disabled = true;

  addMsg('user', text);
  history.push({ role: 'user', content: text });
  showTyping();

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: SYSTEM,
        messages: history
      })
    });

    const data = await res.json();
    const reply =
      data.content?.find(b => b.type === 'text')?.text ||
      'Sorry, I could not get a response. Please try again.';

    history.push({ role: 'assistant', content: reply });
    removeTyping();
    addMsg('bot', formatResponse(reply), true);
    chat.scrollTop = chat.scrollHeight;

  } catch (e) {
    removeTyping();
    addMsg('bot', 'Something went wrong. Please make sure the server is running.');
  }

  sendBtn.disabled = false;
  input.focus();
}