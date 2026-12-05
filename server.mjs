import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 8080);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e5) req.destroy();
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function handleGeminiReview(req, res) {
  if (!GEMINI_API_KEY) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ reaction: null, source: 'fallback' }));
    return;
  }

  try {
    const raw = await readBody(req);
    const payload = JSON.parse(raw || '{}');
    const prompt = `You are ${payload.customerName} (${payload.customerTitle}) at a Singapore kopitiam Mala Xiang Guo stall (${payload.location}).
You just ate the Mala bowl the hawker cooked for you.
Stars: ${payload.stars}/5.
Spice: ${payload.spice}.
Wok quality: ${payload.wokQuality}.
Scale trick caught: ${payload.trickCaught ? 'YES, caught hawker splashing water on scale!' : 'No'}.
Notes: ${(payload.notes || []).join('; ')}.
Write a 1-sentence, punchy, authentic Singlish reaction (max 22 words). No hashtags.`;

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 60, temperature: 0.9 },
        }),
      }
    );

    if (!apiRes.ok) {
      throw new Error(`Gemini HTTP ${apiRes.status}`);
    }

    const data = await apiRes.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ reaction: text, source: 'gemini' }));
  } catch (err) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ reaction: null, source: 'fallback' }));
  }
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && urlPath === '/api/review') {
    await handleGeminiReview(req, res);
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, geminiConfigured: Boolean(GEMINI_API_KEY) }));
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Permissions-Policy': 'camera=(self), microphone=(self)',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Heng Heng Mala server running on port ${PORT} (Gemini: ${Boolean(GEMINI_API_KEY)})`);
});
