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
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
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

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => p.text && !p.thought)
    .map((p) => p.text)
    .join('\n')
    .trim();
}

function parseJsonLoose(raw) {
  const cleaned = (raw || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const match = /\{[\s\S]*\}/.exec(cleaned);
  const candidate = (match ? match[0] : cleaned || '{}').replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(candidate);
}

async function callGemini4Json(parts, temperature = 0.4) {
  for (const model of ['gemini-4-hydrogen', 'gemini-4-neon']) {
    try {
      const data = await callGemini(model, {
        contents: [{ parts }],
        generationConfig: {
          maxOutputTokens: 2048,
          temperature,
          responseMimeType: 'application/json',
        },
      });
      const raw = extractGeminiText(data);
      if (!raw) continue;
      const parsed = parseJsonLoose(raw);
      if (parsed && Object.keys(parsed).length > 0) {
        return { parsed, model };
      }
    } catch {
      // retry next Gemini 4 tier
    }
  }
  throw new Error('Gemini 4 returned empty JSON');
}

async function handleGeminiReview(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 200, { reaction: null, source: 'fallback' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const prompt = `You are ${payload.customerName} (${payload.customerTitle}) at a Singapore kopitiam Mala Xiang Guo stall (${payload.location}).
You just ate the Mala bowl cooked for you. Stars: ${payload.stars}/5. Spice: ${payload.spice}. Wok: ${payload.wokQuality}. Scale trick caught: ${payload.trickCaught ? 'YES' : 'No'}. Notes: ${(payload.notes || []).join('; ')}.
Reply in 100% authentic, expressive Singlish (use lah, sia, leh, lor, hor, shiok, steady, walao naturally). Max 20 words, 1 punchy sentence, no hashtags.`;

    const data = await callGemini('gemini-4-hydrogen', {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 600, temperature: 0.9 },
    });
    const text = extractGeminiText(data) || null;
    sendJson(res, 200, { reaction: text, source: 'gemini-4' });
  } catch {
    sendJson(res, 200, { reaction: null, source: 'fallback' });
  }
}

async function synthesizeTtsDataUrl(text, voiceName = 'Puck') {
  const data = await callGemini('gemini-3.8-flash-tts', {
    contents: [{ parts: [{ text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('No audio returned');
  const mime = (part.inlineData.mimeType || 'audio/wav').toLowerCase();
  if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3') || mime.includes('ogg')) {
    return `data:${mime};base64,${part.inlineData.data}`;
  }
  const wavBuf = wrapPcm16AsWav(Buffer.from(part.inlineData.data, 'base64'), 24000, 1);
  return `data:audio/wav;base64,${wavBuf.toString('base64')}`;
}

async function handleTts(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const text = (payload.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'text required' });
    const audioDataUrl = await synthesizeTtsDataUrl(text, payload.voiceName || 'Puck');
    sendJson(res, 200, { audioDataUrl, model: 'gemini-3.8-flash-tts' });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleVisionRoast(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.imageBase64);
    const data = await callGemini('gemini-4-hydrogen', {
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
      generationConfig: { maxOutputTokens: 600, temperature: 0.9 },
    });
    const roast = extractGeminiText(data) || 'Confirm main character energy sia!';
    sendJson(res, 200, { roast, model: 'gemini-4-hydrogen' });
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
        const lblRes = await callGemini('gemini-4-hydrogen', {
          contents: [
            {
              parts: [
                { inlineData: { mimeType: outMime, data: imgPart.inlineData.data } },
                { text: 'Name the single item in this sticker in 1 to 3 short title-case words (e.g., "Kaya Toast", "Kopi Cup", "Shades"). Reply with ONLY the name.' },
              ],
            },
          ],
          generationConfig: { maxOutputTokens: 400, temperature: 0.2 },
        });
        const detected = extractGeminiText(lblRes)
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
      data = await callGemini('gemini-4-hydrogen', {
        ...baseBody,
        tools: [{ googleSearch: {} }, { googleMaps: {} }],
      });
    } catch {
      data = await callGemini('gemini-4-hydrogen', {
        ...baseBody,
        tools: [{ googleSearch: {} }],
      });
    }

    const cand = data?.candidates?.[0];
    const reply = extractGeminiText(data) || 'Shiok lah!';
    const chunks = cand?.groundingMetadata?.groundingChunks || [];
    const links = chunks
      .map((c) => {
        const src = c.web || c.maps;
        return src?.uri ? { title: src.title || 'Google Place', uri: src.uri } : null;
      })
      .filter(Boolean)
      .slice(0, 4);

    sendJson(res, 200, { reply, links, model: 'gemini-4-hydrogen' });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleCultureDecode(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const prompt = `You are a Singaporean cultural curator inside a 3-in-1 Singapore app (Kopitiam Mala, SHIOK!CUTS, Pasar Malam).
Analyze this customer line and order context:
Customer: ${payload.customerTitle || 'Hawker Regular'}
Dialogue: "${payload.dialogue || ''}"
Order: ${(payload.dishes || []).join(', ')}

Return ONLY raw JSON (no markdown fences) matching:
{"explanation":"1 warm punchy sentence about the Singapore hawker culture shown here","slang":[{"term":"word","meaning":"concise meaning"}]}`;

    const { parsed, model } = await callGemini4Json([{ text: prompt }], 0.4);
    sendJson(res, 200, { ...parsed, model });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleVoiceOrder(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.audioBase64);
    if (!b64) return sendJson(res, 400, { error: 'Missing audio' });

    const prompt = `Listen carefully to the user's spoken Singapore kopitiam Mala order (could be English or Singlish).
Valid ingredient IDs: lotus_root, enoki, kangkong, potato, maggi, beancurd, broccoli, black_fungus, tang_hoon, sweet_corn, luncheon, pork_belly, cheese_tofu, tw_sausage, beef_slice, quail_egg, fish_roe_ball, prawn, squid_ring, crabstick.
Valid bases: dry, mala_soup, tomato, collagen (null if unmentioned).
Valid spices: bula, xiaola, zhongla, dala (null if unmentioned).
Valid drinks: teh_peng, limau_peng, none (null if unmentioned).
Return ONLY raw JSON:
{"transcript":"exact heard words","ingredientIds":["id1"],"base":null,"spice":null,"drink":null,"uncleReply":"Warm 10-word Singlish confirmation"}`;

    const { parsed, model } = await callGemini4Json(
      [
        { inlineData: { mimeType: mimeType || 'audio/webm', data: b64 } },
        { text: prompt },
      ],
      0.2
    );

    let replyAudioDataUrl = null;
    if (parsed.uncleReply) {
      try {
        const tts = await callGemini('gemini-3.8-flash-tts', {
          contents: [{ parts: [{ text: parsed.uncleReply }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
          },
        });
        const tp = tts?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        if (tp) {
          const tm = (tp.inlineData.mimeType || 'audio/wav').toLowerCase();
          replyAudioDataUrl = `data:${tm};base64,${tp.inlineData.data}`;
        }
      } catch {
        // non-fatal TTS failure
      }
    }
    sendJson(res, 200, { ...parsed, replyAudioDataUrl, model });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleAudioAsk(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.audioBase64);
    if (!b64) return sendJson(res, 400, { error: 'Missing audio' });

    const { parsed, model } = await callGemini4Json(
      [
        { inlineData: { mimeType: mimeType || 'audio/webm', data: b64 } },
        {
          text: 'Listen to this Singapore user voice message to Supper Kaki AI. Return ONLY JSON: {"transcript":"what user asked","reply":"helpful warm Singlish answer under 45 words recommending real SG Mala, kopi or photobooth spots"}.',
        },
      ],
      0.6
    );

    let replyAudioDataUrl = null;
    if (parsed.reply) {
      try {
        const tts = await callGemini('gemini-3.8-flash-tts', {
          contents: [{ parts: [{ text: parsed.reply }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } },
          },
        });
        const tp = tts?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        if (tp) {
          replyAudioDataUrl = `data:${tp.inlineData.mimeType || 'audio/wav'};base64,${tp.inlineData.data}`;
        }
      } catch {
        // non-fatal
      }
    }
    sendJson(res, 200, { ...parsed, replyAudioDataUrl, model: `${model}+gemini-3.8-flash-tts` });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleVoiceStudio(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const { mimeType, data: b64 } = stripDataUrlPrefix(payload.audioBase64);
    const commandText = (payload.commandText || '').trim();
    if (!b64 && !commandText) {
      return sendJson(res, 400, { error: 'Missing audioBase64 or commandText' });
    }

    const prompt = `You are the live AI Voice Command Agent for SHIOK!CUTS, a Singapore photobooth web app.
Listen to the user's spoken request (or read their command) and convert it into immediate real-time photobooth actions.
Current state: filter="${payload.currentFilter || 'digicam-2004'}", frame="${payload.currentFrame || 'void-deck-chess'}", brightness=${Number(payload.currentBrightness ?? 1).toFixed(2)}.

Valid filterId values (only set if user asks to change filter/vibe/mood/B&W/retro/neon):
clean-05x, digicam-2004, kopitiam-warm, pasar-neon, void-deck-film, y2k-cyberpink, east-coast-cool, changi-mono

Valid frameId values (only set if user asks to change frame/border/layout theme):
void-deck-chess, mama-shop, kopi-floral, hawker-chope, mrt-transit, erp-gantry, pasar-malam, bugis-y2k

Rules:
- If user says "brighter", "too dark", "more light": set brightnessDelta positive (typically +0.18, or +0.3 for "much brighter").
- If user says "darker", "too bright", "dimmer", "moody": set brightnessDelta negative (typically -0.18, or -0.3 for "much darker").
- If user asks for contrast ("punchier", "more contrast" -> +0.15; "softer" -> -0.12).
- If user asks for warmth ("warmer", "golden" -> +0.15; "cooler", "bluer" -> -0.15).
- If user asks for ANY sticker or prop (e.g., "sticker of otter", "add an otter", "put chili crab sticker", "cute cat", "sunglasses", "merlion"):
  set stickerPrompt to a vivid visual description of ONLY that sticker object/character (e.g., "cute smiling Singapore smooth-coated otter waving"),
  and stickerLabel to a 1-3 word title-case label (e.g., "Otter").
- If user specifies corner/center ("top left", "top right", "bottom left", "bottom right", "center"): set stickerPosition; else null.
- If user asks to take/snap a photo ("snap", "cheers", "take photo", "cheese"): set takePhoto true.
- If user asks to clear/remove stickers: set clearStickers true.
- If user asks to reset lighting/filter: set resetAdjustments true.

Return ONLY raw JSON:
{
  "transcript": "exact heard or input command",
  "brightnessDelta": 0,
  "contrastDelta": 0,
  "warmthDelta": 0,
  "filterId": null,
  "frameId": null,
  "stickerPrompt": null,
  "stickerLabel": null,
  "stickerPosition": null,
  "takePhoto": false,
  "clearStickers": false,
  "resetAdjustments": false,
  "agentReply": "Catchy Singlish confirmation under 14 words"
}`;

    const parts = b64
      ? [{ inlineData: { mimeType: mimeType || 'audio/webm', data: b64 } }, { text: prompt }]
      : [{ text: `User voice/text command: "${commandText}"\n\n${prompt}` }];

    const { parsed, model } = await callGemini4Json(parts, 0.25);

    let stickerImageDataUrl = null;
    if (parsed.stickerPrompt && typeof parsed.stickerPrompt === 'string' && parsed.stickerPrompt.trim()) {
      try {
        const stickerGen = await callGemini('gemini-3-pro-image', {
          contents: [
            {
              parts: [
                {
                  text: `Generate a single adorable glossy die-cut vinyl photobooth sticker of: "${parsed.stickerPrompt.trim()}". Give it a clean thick white vinyl sticker outline border around ONLY that single character/object, vibrant studio shine, centered cleanly in the middle of a completely flat solid uniform pure chroma-green #00FF00 background with zero drop shadow and NO text inside the image.`,
                },
              ],
            },
          ],
          generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
        });
        const imgPart = stickerGen?.candidates?.[0]?.content?.parts?.find((p) =>
          p.inlineData?.mimeType?.startsWith('image/')
        );
        if (imgPart?.inlineData?.data) {
          stickerImageDataUrl = `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
        }
      } catch {
        // non-fatal if image generation hiccups
      }
    }

    let replyAudioDataUrl = null;
    if (payload.speakReply !== false && parsed.agentReply) {
      try {
        replyAudioDataUrl = await synthesizeTtsDataUrl(parsed.agentReply, 'Aoede');
      } catch {
        // non-fatal TTS error
      }
    }

    sendJson(res, 200, {
      ...parsed,
      stickerImageDataUrl,
      replyAudioDataUrl,
      model,
    });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
}

async function handleLyriaBgm(req, res) {
  if (!GEMINI_API_KEY) return sendJson(res, 400, { error: 'GEMINI_API_KEY not configured' });
  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const vibePrompts = {
      mala: 'Cozy warm Singapore kopitiam acoustic lo-fi groove with nylon guitar, electric piano, and gentle street food percussion, instrumental no vocals',
      photobooth: 'Vibrant Y2K Bugis Street neon synth-pop groove with bright bells, bouncy bass, and upbeat photo booth energy, instrumental no vocals',
      claw: 'Playful sparkling Pasar Malam arcade marimba and electronic chord groove, cheerful night market energy, instrumental no vocals',
    };
    const prompt = vibePrompts[payload.vibe] || vibePrompts.mala;
    const data = await callGemini('lyria-3-clip-preview', {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['AUDIO'] },
    });
    const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part) throw new Error('No Lyria audio returned');
    const mime = part.inlineData.mimeType || 'audio/mpeg';
    sendJson(res, 200, {
      audioDataUrl: `data:${mime};base64,${part.inlineData.data}`,
      model: 'lyria-3-clip-preview',
    });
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
  if (req.method === 'POST' && urlPath === '/api/culture-decode') return handleCultureDecode(req, res);
  if (req.method === 'POST' && urlPath === '/api/voice-order') return handleVoiceOrder(req, res);
  if (req.method === 'POST' && urlPath === '/api/audio-ask') return handleAudioAsk(req, res);
  if (req.method === 'POST' && urlPath === '/api/voice-studio') return handleVoiceStudio(req, res);
  if (req.method === 'POST' && urlPath === '/api/lyria-bgm') return handleLyriaBgm(req, res);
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
