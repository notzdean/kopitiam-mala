import { StickerDefinition } from '../types/photobooth';

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load sticker image'));
    img.src = src;
  });
}

/**
 * Converts a Nano Banana solid-chroma studio output into a transparent die-cut PNG
 * using corner-sampled BFS flood-fill from edges (so green items inside white die-cut outline never hole out).
 */
export async function cutoutStickerToPng(rawDataUrl: string, outSize = 280): Promise<string> {
  const img = await loadImg(rawDataUrl);
  const w = Math.min(512, img.naturalWidth || 512);
  const h = Math.round(((img.naturalHeight || 512) / (img.naturalWidth || 512)) * w);

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample median outer perimeter RGB
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 24))) {
    const t = x * 4;
    const b = ((h - 1) * w + x) * 4;
    rs.push(data[t], data[b]);
    gs.push(data[t + 1], data[b + 1]);
    bs.push(data[t + 2], data[b + 2]);
  }
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const bgR = rs[Math.floor(rs.length / 2)];
  const bgG = gs[Math.floor(gs.length / 2)];
  const bgB = bs[Math.floor(bs.length / 2)];

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const dist = (idx: number) => {
    const o = idx * 4;
    const dr = data[o] - bgR;
    const dg = data[o + 1] - bgG;
    const db = data[o + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const pushIfBg = (idx: number) => {
    if (visited[idx]) return;
    if (dist(idx) < 72) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x);
    pushIfBg((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(y * w);
    pushIfBg(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) pushIfBg(idx - 1);
    if (x < w - 1) pushIfBg(idx + 1);
    if (y > 0) pushIfBg(idx - w);
    if (y < h - 1) pushIfBg(idx + w);
  }

  // Feather perimeter 1px fringe
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      if (visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w]) {
        const d = dist(idx);
        if (d < 98) {
          data[idx * 4 + 3] = Math.round(Math.max(0, Math.min(255, ((d - 60) / 38) * 255)));
        }
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Tight bounding box trim + centered square output
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d')!;
  if (maxX > minX + 10 && maxY > minY + 10) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const scale = (outSize * 0.88) / Math.max(bw, bh);
    const dw = bw * scale;
    const dh = bh * scale;
    octx.drawImage(
      c,
      minX,
      minY,
      bw,
      bh,
      (outSize - dw) / 2,
      (outSize - dh) / 2,
      dw,
      dh
    );
  } else {
    octx.drawImage(c, 0, 0, outSize, outSize);
  }

  return out.toDataURL('image/png');
}

export async function stickerfyFromImageDataUrl(imageBase64: string): Promise<StickerDefinition> {
  const res = await fetch('/api/stickerfy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64 }),
  });
  const data = await res.json();
  if (!res.ok || !data?.imageDataUrl) {
    throw new Error(data?.error || 'Could not sticker-fy item');
  }
  const transparentPng = await cutoutStickerToPng(data.imageDataUrl, 280);
  const label = (data.label || 'Custom Prop').trim();
  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: label,
    category: 'custom',
    imageDataUrl: transparentPng,
  };
}

export interface VoiceStudioRequest {
  audioBase64?: string;
  commandText?: string;
  currentFilter?: string;
  currentFrame?: string;
  currentBrightness?: number;
  speakReply?: boolean;
}

export interface VoiceStudioResult {
  transcript?: string;
  brightnessDelta?: number;
  contrastDelta?: number;
  warmthDelta?: number;
  filterId?: string | null;
  frameId?: string | null;
  stickerPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | null;
  takePhoto?: boolean;
  clearStickers?: boolean;
  resetAdjustments?: boolean;
  agentReply?: string;
  replyAudioDataUrl?: string | null;
  generatedSticker?: StickerDefinition | null;
  model?: string;
}

export async function runVoiceStudioCommand(req: VoiceStudioRequest): Promise<VoiceStudioResult> {
  const res = await fetch('/api/voice-studio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Voice studio command failed');
  }

  let generatedSticker: StickerDefinition | null = null;
  if (data.stickerImageDataUrl) {
    const transparentPng = await cutoutStickerToPng(data.stickerImageDataUrl, 280);
    generatedSticker = {
      id: `voice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: (data.stickerLabel || 'Voice Sticker').trim(),
      category: 'custom',
      imageDataUrl: transparentPng,
    };
  }

  return {
    transcript: data.transcript,
    brightnessDelta: Number(data.brightnessDelta || 0),
    contrastDelta: Number(data.contrastDelta || 0),
    warmthDelta: Number(data.warmthDelta || 0),
    filterId: data.filterId || null,
    frameId: data.frameId || null,
    stickerPosition: data.stickerPosition || null,
    takePhoto: Boolean(data.takePhoto),
    clearStickers: Boolean(data.clearStickers),
    resetAdjustments: Boolean(data.resetAdjustments),
    agentReply: data.agentReply,
    replyAudioDataUrl: data.replyAudioDataUrl || null,
    generatedSticker,
    model: data.model,
  };
}

/** Records a short browser microphone snippet as a base64 audio Data URL for Gemini Audio. */
export async function recordMicClip(durationMs = 3000): Promise<string> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Microphone recording unsupported in this browser');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks: BlobPart[] = [];
  const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
  const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

  return new Promise<string>((resolve, reject) => {
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    rec.onerror = () => {
      stream.getTracks().forEach((t) => t.stop());
      reject(new Error('Mic capture failed'));
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Audio encoding failed'));
      reader.readAsDataURL(blob);
    };
    rec.start();
    setTimeout(() => {
      if (rec.state !== 'inactive') rec.stop();
    }, durationMs);
  });
}
