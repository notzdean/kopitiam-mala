import { getSlotRect } from '../data/layouts';
import { getStickerImageUrl, STICKERS } from '../data/stickers';
import {
  CameraAdjustments,
  CapturedShot,
  FilterPreset,
  FrameTheme,
  PlacedSticker,
  StickerDefinition,
  StripLayoutSpec,
} from '../types/photobooth';

export function buildEffectiveCssFilter(
  filter: FilterPreset,
  adjustments?: CameraAdjustments
): string {
  const parts: string[] = [];
  if (filter.cssFilter && filter.cssFilter !== 'none') {
    parts.push(filter.cssFilter);
  }
  if (adjustments) {
    if (Math.abs(adjustments.brightness - 1) > 0.01) {
      parts.push(`brightness(${adjustments.brightness.toFixed(2)})`);
    }
    if (Math.abs(adjustments.contrast - 1) > 0.01) {
      parts.push(`contrast(${adjustments.contrast.toFixed(2)})`);
    }
    if (adjustments.warmth > 0.02) {
      parts.push(`sepia(${Math.min(0.5, adjustments.warmth).toFixed(2)}) saturate(${(1 + adjustments.warmth * 0.4).toFixed(2)})`);
    } else if (adjustments.warmth < -0.02) {
      parts.push(`hue-rotate(${Math.round(adjustments.warmth * 35)}deg)`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImageCached(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const slotRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > slotRatio) {
    sw = img.naturalHeight * slotRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / slotRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// Procedural noise pattern cached once for crisp film grain
let grainCanvas: HTMLCanvasElement | null = null;
function getGrainCanvas(): HTMLCanvasElement {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = 160;
  grainCanvas.height = 160;
  const gctx = grainCanvas.getContext('2d')!;
  const imgData = gctx.createImageData(160, 160);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = Math.random() * 255;
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  gctx.putImageData(imgData, 0, 0);
  return grainCanvas;
}

export function renderFilteredPhotoToSlot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  filter: FilterPreset,
  showDateStamp: boolean,
  lens05xVignette: boolean,
  radius = 12,
  adjustments?: CameraAdjustments
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  // Base filtered photo (combines SG film preset + real-time voice adjustments)
  ctx.save();
  ctx.filter = buildEffectiveCssFilter(filter, adjustments);
  drawImageCover(ctx, img, x, y, w, h);
  ctx.restore();

  // Optional warm/neon halation bloom
  if (filter.halation) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.16;
    ctx.filter = 'blur(8px) saturate(1.6)';
    drawImageCover(ctx, img, x - 4, y - 4, w + 8, h + 8);
    ctx.restore();
  }

  // Color tint wash
  if (filter.tintColor && filter.tintAlpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = filter.tintAlpha * 2.2;
    ctx.fillStyle = filter.tintColor;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Vignette (stronger if 0.5x wide lens toggle is active)
  const vigStrength = (filter.vignette ?? 0.1) + (lens05xVignette ? 0.24 : 0);
  if (vigStrength > 0) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const outerR = Math.hypot(w, h) * 0.56;
    const vGrad = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR);
    vGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vGrad.addColorStop(1, `rgba(0,0,0,${Math.min(0.68, vigStrength)})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(x, y, w, h);
  }

  // Film grain
  if (filter.grainAmount) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = filter.grainAmount;
    const pattern = ctx.createPattern(getGrainCanvas(), 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  // Retro orange Digicam CCD date stamp
  if (showDateStamp) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const stampText = `'${yy} ${mm} ${dd}`;
    ctx.save();
    ctx.font = `700 ${Math.round(h * 0.058)}px "JetBrains Mono", "Courier New", monospace`;
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(255, 69, 0, 0.85)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ff922b';
    ctx.fillText(stampText, x + w - 16, y + h - 14);
    ctx.restore();
  }

  ctx.restore();
}

function drawFrameArtwork(
  ctx: CanvasRenderingContext2D,
  layout: StripLayoutSpec,
  frame: FrameTheme,
  caption: string,
  showSgTimestamp: boolean
) {
  const W = layout.canvasWidth;
  const H = layout.canvasHeight;

  // Base fill
  ctx.fillStyle = frame.bgColor;
  ctx.fillRect(0, 0, W, H);

  const dateStr = new Date()
    .toLocaleDateString('en-SG', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();

  switch (frame.id) {
    case 'void-deck-chess': {
      // Mosaic tile border along left & right edges
      const tile = 18;
      for (let y = 0; y < H; y += tile) {
        const isOdd = Math.floor(y / tile) % 2 === 0;
        ctx.fillStyle = isOdd ? '#d95338' : '#ffffff';
        ctx.fillRect(8, y, tile, tile - 2);
        ctx.fillStyle = isOdd ? '#ffffff' : '#d95338';
        ctx.fillRect(W - 8 - tile, y, tile, tile - 2);
      }
      // Subtle terrazzo speckles
      ctx.fillStyle = 'rgba(217, 83, 56, 0.12)';
      for (let i = 0; i < 90; i++) {
        const rx = ((i * 137) % (W - 80)) + 40;
        const ry = ((i * 293) % (H - 40)) + 20;
        ctx.fillRect(rx, ry, 5, 5);
      }
      // Iconic HDB Blue Block Number Plate at top
      const plateW = Math.min(340, W - 96);
      const plateX = (W - plateW) / 2;
      ctx.fillStyle = '#1d5ba8';
      ctx.beginPath();
      ctx.roundRect(plateX, 24, plateW, 64, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 30px "Syne", "Arial Black", sans-serif';
      ctx.fillText('BLK 888', W / 2, 60);
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText('HEARTLAND VOID DECK • SINGAPORE', W / 2, 79);

      // Good Morning Towel red double stripe in footer
      const footY = H - layout.footerHeight + 22;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(layout.paddingX, footY);
      ctx.lineTo(W - layout.paddingX, footY);
      ctx.moveTo(layout.paddingX, H - 24);
      ctx.lineTo(W - layout.paddingX, H - 24);
      ctx.stroke();
      break;
    }

    case 'mama-shop': {
      // Yellow & red provision shop awning stripes at very top
      const stripeW = 36;
      for (let x = 0; x < W; x += stripeW) {
        ctx.fillStyle = Math.floor(x / stripeW) % 2 === 0 ? '#ffd124' : '#ff4b4b';
        ctx.beginPath();
        ctx.roundRect(x, -8, stripeW, 38, 12);
        ctx.fill();
      }
      // Yellow inner border
      ctx.strokeStyle = '#ffd124';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 44, W - 40, H - 64);

      ctx.fillStyle = '#ffd124';
      ctx.textAlign = 'center';
      ctx.font = '800 26px "Syne", "Arial Black", sans-serif';
      ctx.fillText('★ MAMA SHOP #01-12 ★', W / 2, 84);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText('SWEETS • COUNTRY ERASERS • TIKAM TIKAM', W / 2, 103);
      break;
    }

    case 'kopi-floral': {
      // Classic green porcelain double rim
      ctx.strokeStyle = '#146c43';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      // Hand-painted red kopitiam floral blossoms in 4 corners & header
      const drawHibiscus = (cx: number, cy: number, r: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        // Green leaves
        ctx.fillStyle = '#15803d';
        for (let a = 0; a < 3; a++) {
          ctx.save();
          ctx.rotate((a * Math.PI * 2) / 3 + 0.4);
          ctx.beginPath();
          ctx.ellipse(r * 1.1, 0, r * 0.65, r * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // 5 red petals
        ctx.fillStyle = '#d62828';
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(r * 0.55, 0, r * 0.55, r * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawHibiscus(68, 62, 22);
      drawHibiscus(W - 68, 62, 22);
      drawHibiscus(68, H - 68, 20);
      drawHibiscus(W - 68, H - 68, 20);

      ctx.fillStyle = '#14532d';
      ctx.textAlign = 'center';
      ctx.font = '800 25px "Syne", "Arial Black", sans-serif';
      ctx.fillText('NANYANG KOPITIAM', W / 2, 62);
      ctx.fillStyle = '#d62828';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText('KOPI O GAO SIU DAI • SINCE 1965', W / 2, 84);
      break;
    }

    case 'hawker-chope': {
      // Checkerboard hawker tablecloth strip top & bottom
      const sq = 20;
      for (let x = 0; x < W; x += sq) {
        ctx.fillStyle = Math.floor(x / sq) % 2 === 0 ? '#ffffff' : '#facc15';
        ctx.fillRect(x, 0, sq, 18);
        ctx.fillRect(x, H - 18, sq, 18);
      }
      // Yellow round hawker table number plate
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 155, 32, 310, 56, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = '900 22px "Syne", "Arial Black", sans-serif';
      ctx.fillText('TABLE #88 • CHOPED!', W / 2, 68);
      break;
    }

    case 'mrt-transit': {
      // Sleek LTA dark station sign header with green & red line pills
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, W, 98);
      ctx.fillStyle = '#facc15';
      // Mind the platform gap hazard bar
      for (let x = 0; x < W; x += 32) {
        ctx.fillStyle = Math.floor(x / 32) % 2 === 0 ? '#facc15' : '#111827';
        ctx.fillRect(x, 94, 32, 8);
      }

      // Line pills: NS22 (Red), EW12 (Green), DT14 (Blue)
      const pills = [
        { code: 'NS22', color: '#d42e12', x: W / 2 - 140 },
        { code: 'EW12', color: '#009645', x: W / 2 - 36 },
        { code: 'DT14', color: '#005ec4', x: W / 2 + 68 },
      ];
      pills.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(p.x, 22, 72, 30, 15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = '800 15px "JetBrains Mono", monospace';
        ctx.fillText(p.code, p.x + 36, 42);
      });

      ctx.fillStyle = '#f9fafb';
      ctx.textAlign = 'center';
      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('SHIOK!CUTS INTERCHANGE • DOORS ARE CLOSING', W / 2, 78);
      break;
    }

    case 'erp-gantry': {
      // Perforated SBS bus ticket punch holes on left/right borders
      ctx.fillStyle = '#e2e8f0';
      for (let y = 130; y < H - 130; y += 56) {
        ctx.beginPath();
        ctx.arc(18, y, 7, 0, Math.PI * 2);
        ctx.arc(W - 18, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // ERP LED Gantry Screen
      const ledW = Math.min(440, W - 80);
      ctx.fillStyle = '#020617';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect((W - ledW) / 2, 24, ledW, 66, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffb703';
      ctx.textAlign = 'center';
      ctx.font = '800 26px "JetBrains Mono", "Courier New", monospace';
      ctx.fillText('ERP  $2.00  ACTIVE', W / 2, 60);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText('IU DETECTED • CTE TOWARDS ORCHARD', W / 2, 80);
      break;
    }

    case 'pasar-malam': {
      // Glowing double neon tubes
      ctx.save();
      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 22;
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(18, 18, W - 36, H - 36, 24);
      ctx.stroke();

      ctx.shadowColor = '#00f5d4';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(28, 28, W - 56, H - 56, 18);
      ctx.stroke();

      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#fff1f2';
      ctx.textAlign = 'center';
      ctx.font = '800 26px "Syne", "Arial Black", sans-serif';
      ctx.fillText('★ PASAR MALAM ★', W / 2, 64);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#00f5d4';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText('RAMLY SPECIAL • TAIWAN SAUSAGE • UNCLE RINGO', W / 2, 86);
      ctx.restore();
      break;
    }

    case 'bugis-y2k':
    default: {
      // Y2K pastel pixel dot matrix
      ctx.fillStyle = 'rgba(255, 59, 154, 0.16)';
      for (let x = 24; x < W; x += 28) {
        for (let y = 24; y < H; y += 28) {
          ctx.beginPath();
          ctx.arc(x, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Y2K OS window chrome border
      ctx.strokeStyle = '#ff3b9a';
      ctx.lineWidth = 5;
      ctx.strokeRect(16, 16, W - 32, H - 32);

      const grad = ctx.createLinearGradient(16, 16, W - 16, 76);
      grad.addColorStop(0, '#ff3b9a');
      grad.addColorStop(0.5, '#a855f7');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fillRect(19, 19, W - 38, 62);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = '800 20px "Syne", "Plus Jakarta Sans", sans-serif';
      ctx.fillText('★ STUDIO NEOPRINT SG', 38, 57);

      // Window buttons
      ['_', '□', '×'].forEach((sym, i) => {
        const bx = W - 126 + i * 32;
        ctx.fillStyle = '#fce7f3';
        ctx.fillRect(bx, 36, 24, 24);
        ctx.strokeStyle = '#4a044e';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, 36, 24, 24);
        ctx.fillStyle = '#4a044e';
        ctx.textAlign = 'center';
        ctx.font = '800 15px monospace';
        ctx.fillText(sym, bx + 12, 53);
      });
      break;
    }
  }

  // Footer caption + SHIOK!CUTS SG watermark
  const footerTop = H - layout.footerHeight;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = frame.textColor;
  ctx.font = '800 22px "Syne", "Plus Jakarta Sans", sans-serif';
  const displayCaption = (caption.trim() || frame.defaultCaption).toUpperCase();
  ctx.fillText(displayCaption, W / 2, footerTop + 58, W - 96);

  if (showSgTimestamp) {
    ctx.globalAlpha = 0.82;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(`SHIOK!CUTS BOOTH • ${dateStr} • SG +65`, W / 2, footerTop + 92);
  }

  // Mini barcode aesthetic in bottom center
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = frame.textColor;
  const barWidths = [3, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 4, 2, 1, 3];
  let bx = W / 2 - 48;
  barWidths.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(bx, footerTop + 106, bw * 2, 16);
    }
    bx += bw * 2 + 2;
  });
  ctx.restore();
}

export interface RenderStripOptions {
  layout: StripLayoutSpec;
  frame: FrameTheme;
  filter: FilterPreset;
  shots: (CapturedShot | undefined)[];
  placedStickers: PlacedSticker[];
  customStickers?: StickerDefinition[];
  caption: string;
  showDateStamp: boolean;
  showSgTimestamp: boolean;
  lens05xVignette: boolean;
  adjustments?: CameraAdjustments;
  /** Optional burst frame index (0..3) when rendering animated Live Strip GIF */
  burstIndex?: number;
}

export async function renderStripToCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderStripOptions
): Promise<void> {
  const {
    layout,
    frame,
    filter,
    shots,
    placedStickers,
    customStickers = [],
    caption,
    showDateStamp,
    showSgTimestamp,
    lens05xVignette,
    adjustments,
    burstIndex,
  } = opts;

  if (canvas.width !== layout.canvasWidth || canvas.height !== layout.canvasHeight) {
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Draw procedural Singapore frame background & typography
  drawFrameArtwork(ctx, layout, frame, caption, showSgTimestamp);

  // 2. Draw each photo cut
  for (let i = 0; i < layout.shotCount; i++) {
    const rect = getSlotRect(layout, i);
    const shot = shots[i];

    // Subtle photo frame shadow / border
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y + 4, rect.width, rect.height, 12);
    ctx.fill();
    ctx.restore();

    if (shot) {
      let srcUrl = shot.primaryDataUrl;
      if (typeof burstIndex === 'number' && shot.burstDataUrls.length > 0) {
        srcUrl = shot.burstDataUrls[burstIndex % shot.burstDataUrls.length];
      }
      try {
        const img = await loadImageCached(srcUrl);
        renderFilteredPhotoToSlot(
          ctx,
          img,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          filter,
          showDateStamp,
          lens05xVignette,
          12,
          adjustments
        );
      } catch {
        // Fallback placeholder if image still loading
      }
    } else {
      // Empty slot placeholder
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'center';
      ctx.font = '700 22px "Syne", sans-serif';
      ctx.fillText(`CUT #0${i + 1}`, rect.x + rect.width / 2, rect.y + rect.height / 2 + 8);
      ctx.restore();
    }

    // Crisp inner photo frame border
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 12);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Draw placed Singlish, local & scanned Nano Banana stickers
  const allStickers = [...customStickers, ...STICKERS];
  const baseStickerPx = layout.cols === 2 ? 150 : 124;
  for (const placed of placedStickers) {
    const def = allStickers.find((s) => s.id === placed.stickerId);
    if (!def) continue;
    try {
      const img = await loadImageCached(getStickerImageUrl(def));
      const size = baseStickerPx * placed.scale;
      const cx = placed.x * layout.canvasWidth;
      const cy = placed.y * layout.canvasHeight;
      // Subtle sticker wiggle in GIF mode!
      const gifWiggle =
        typeof burstIndex === 'number' ? Math.sin(burstIndex * Math.PI * 0.5) * 3.5 : 0;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((placed.rotation + gifWiggle) * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    } catch {
      // Ignore failed sticker load
    }
  }
}
