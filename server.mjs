import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 8080);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const sharedStrips = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function readBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function wrapPcm16AsWav(pcmBuffer, sampleRate = 24000, channels = 1) {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function stripDataUrlPrefix(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl || '');
  if (match) return { mimeType: match[1], data: match[2] };
  return { mimeType: 'image/jpeg', data: dataUrl || '' };
}

async function callGemini(model, body) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      GEMINI_API_KEY
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
  }
  return json;
}

async function handleGeminiReview(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 200, { reaction: null, source: 'fallback' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const prompt = `You are ${payload.customerName} (${payload.customerTitle}) at a Singapore kopitiam Mala Xiang Guo stall (${payload.location}).
You just ate the Mala bowl cooked for you. Stars: ${payload.stars}/5. Spice: ${payload.spice}. Wok: ${payload.wokQuality}. Scale trick caught: ${payload.trickCaught ? 'YES' : 'No'}. Notes: ${(payload.notes || []).join('; ')}.
Reply in 100% authentic, expressive Singlish (use lah, sia, leh, lor, hor, shiok, steady, walao naturally). Max 20 words, 1 punchy sentence, no hashtags.`;

    const data = await callGemini('gemini-3.5-flash-lite', {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 70, temperature: 0.9 },
    });
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    sendJson(res, 200, { reaction: text, source: 'gemini' });
  } catch {
    sendJson(res, 200, { reaction: null, source: 'fallback' });
  }
}

async function handleTts(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const text = (payload.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'text required' });

    const data = await callGemini('gemini-2.5-flash-preview-tts', {
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: payload.voiceName || 'Puck' },
          },
        },
      },
    });
    const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part) throw new Error('No audio returned');
    const wavBuf = wrapPcm16AsWav(Buffer.from(part.inlineData.data, 'base64'), 24000, 1);
    sendJson(res, 200, { audioDataUrl: `data:audio/wav;base64,${wavBuf.toString('base64')}` });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleVisionRoast(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.imageBase64);
    const data = await callGemini('gemini-3.5-flash-lite', {
      contents: [
        {
          parts: [
            { inlineData: { mimeType, data: b64 } },
            {
              text: 'You are a hilarious Singaporean Gen-Z bestie looking at this SHIOK!CUTS photobooth strip. Comment on the actual poses, V-signs, expressions, and frame vibe in 2 short, funny Singlish sentences (max 35 words).',
            },
          ],
        },
      ],
      generationConfig: { maxOutputTokens: 90, temperature: 0.9 },
    });
    const roast = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'Confirm main character energy sia!';
    sendJson(res, 200, { roast });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleNanoRemix(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.imageBase64);
    const stylePrompts = {
      neon_bugis:
        'Restyle this photo into a vibrant cyberpunk Neon Bugis Street Singapore night market poster with glowing neon signs and retro 2000s film grain while keeping the exact people and poses.',
      kopitiam_retro:
        'Restyle this photo as a warm, nostalgic 1990s Singapore kopitiam editorial polaroid with warm tungsten lighting and subtle film grain while keeping the exact people and poses.',
      y2k_cyber:
        'Restyle this photo with glossy Y2K Harajuku/Singapore Pasar Malam holographic stickers, sparkles, and digicam flash aesthetic while keeping the exact people and poses.',
    };
    const prompt = stylePrompts[payload.style] || stylePrompts.neon_bugis;

    const data = await callGemini('gemini-3-pro-image', {
      contents: [
        {
          parts: [{ inlineData: { mimeType, data: b64 } }, { text: prompt }],
        },
      ],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    });

    const imgPart = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!imgPart) throw new Error('No image generated');
    const outMime = imgPart.inlineData.mimeType || 'image/png';
    sendJson(res, 200, { imageDataUrl: `data:${outMime};base64,${imgPart.inlineData.data}` });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleStickerfy(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.imageBase64);
    if (!b64) return sendJson(res, 400, { error: 'Missing image' });

    const prompt =
      'Look at the physical object/prop held up in the foreground center of this camera photo (ignore any background room, fingers, or person). In your short TEXT reply, output ONLY a catchy 1-3 word sticker label (for example "Kopi Cup" or "Plushie" or "Shades"). In your IMAGE output, isolate ONLY that single held object and restyle it into an adorable glossy die-cut vinyl photobooth sticker with a clean thick white vinyl sticker outline border, vibrant studio shine, centered cleanly in the middle of a completely flat solid uniform pure chroma-green #00FF00 background with zero drop shadow and NO text inside the image.';

    const data = await callGemini('gemini-3-pro-image', {
      contents: [
        {
          parts: [{ inlineData: { mimeType, data: b64 } }, { text: prompt }],
        },
      ],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    });

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p) => p.inlineData?.data);
    if (!imgPart) throw new Error('No sticker image generated');
    const outMime = imgPart.inlineData.mimeType || 'image/png';
    let label = parts
      .map((p) => p.text)
      .filter(Boolean)
      .join(' ')
      .replace(/["`*#\n\r]/g, ' ')
      .trim();

    if (!label || label.length > 28) {
      try {
        const lblRes = await callGemini('gemini-3.5-flash-lite', {
          contents: [
            {
              parts: [
                { inlineData: { mimeType: outMime, data: imgPart.inlineData.data } },
                { text: 'Name the single item in this sticker in 1 to 3 short title-case words (e.g., "Kaya Toast", "Kopi Cup", "Shades"). Reply with ONLY the name.' },
              ],
            },
          ],
          generationConfig: { maxOutputTokens: 16, temperature: 0.2 },
        });
        const detected = lblRes?.candidates?.[0]?.content?.parts?.[0]?.text
          ?.replace(/["`*#\n\r]/g, ' ')
          .trim();
        if (detected && detected.length <= 28) label = detected;
      } catch {
        // fallback below
      }
    }
    if (!label || label.length > 28) label = 'Scanned Prop';

    sendJson(res, 200, {
      imageDataUrl: `data:${outMime};base64,${imgPart.inlineData.data}`,
      label,
    });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleKakiChat(req, res) {
  if (!GEMINI_API_KEY) {
    return sendJson(res, 200, {
      reply: 'Add GEMINI_API_KEY on Cloud Run to unlock live Google Search & Maps Singapore food recommendations!',
      links: [],
    });
  }
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const contents = (payload.history || []).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    const baseBody = {
      systemInstruction: {
        parts: [
          {
            text: 'You are "Supper Kaki", a friendly Singaporean local guide inside the Heng Heng Mala + SHIOK!CUTS app. Recommend real Singapore Mala spots, kopitiams, and photobooth hangouts concisely in warm Singlish (max 60 words).',
          },
        ],
      },
      contents,
    };

    let data;
    try {
      data = await callGemini('gemini-3.5-flash-lite', {
        ...baseBody,
        tools: [{ googleSearch: {} }, { googleMaps: {} }],
      });
    } catch {
      data = await callGemini('gemini-3.5-flash-lite', {
        ...baseBody,
        tools: [{ googleSearch: {} }],
      });
    }

    const cand = data?.candidates?.[0];
    const reply = cand?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n') || 'Shiok lah!';
    const chunks = cand?.groundingMetadata?.groundingChunks || [];
    const links = chunks
      .map((c) => {
        const src = c.web || c.maps;
        return src?.uri ? { title: src.title || 'Google Place', uri: src.uri } : null;
      })
      .filter(Boolean)
      .slice(0, 4);

    sendJson(res, 200, { reply, links });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && urlPath === '/api/review') return handleGeminiReview(req, res);
  if (req.method === 'POST' && urlPath === '/api/tts') return handleTts(req, res);
  if (req.method === 'POST' && urlPath === '/api/vision-roast') return handleVisionRoast(req, res);
  if (req.method === 'POST' && urlPath === '/api/nano-remix') return handleNanoRemix(req, res);
  if (req.method === 'POST' && urlPath === '/api/stickerfy') return handleStickerfy(req, res);
  if (req.method === 'POST' && urlPath === '/api/kaki-chat') return handleKakiChat(req, res);
  if (req.method === 'POST' && urlPath === '/api/share-strip') {
    try {
      const payload = JSON.parse((await readBody(req)) || '{}');
      const { data: b64 } = stripDataUrlPrefix(payload.imageBase64);
      if (!b64) return sendJson(res, 400, { error: 'Missing image' });
      const id = Math.random().toString(36).slice(2, 10);
      if (sharedStrips.size >= 50) {
        const oldestKey = sharedStrips.keys().next().value;
        if (oldestKey) sharedStrips.delete(oldestKey);
      }
      sharedStrips.set(id, Buffer.from(b64, 'base64'));
      return sendJson(res, 200, { id, downloadPath: `/s/${id}` });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }
  if (req.method === 'GET' && urlPath.startsWith('/s/')) {
    const id = urlPath.slice(3).replace(/[^a-z0-9]/gi, '');
    const buf = sharedStrips.get(id);
    if (!buf) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Strip expired or not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'image/png',
      'Content-Disposition': 'inline; filename="shiok-cuts-strip.png"',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(buf);
    return;
  }
  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, { ok: true, geminiConfigured: Boolean(GEMINI_API_KEY) });
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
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
  console.log(`SG Gen-Z Hangout server running on port ${PORT} (Gemini: ${Boolean(GEMINI_API_KEY)})`);
});
