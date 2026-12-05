import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import {
  loadImageCached,
  renderFilteredPhotoToSlot,
  renderStripToCanvas,
  RenderStripOptions,
} from './canvasRenderer';

/**
 * Generates an animated Live-Booth Strip GIF (ping-pong boomerang across burst frames)
 * OR a rapid Cut-by-Cut IG Story Boomerang GIF!
 */
export async function generatePhotoboothGif(
  mode: 'live-strip' | 'cut-boomerang',
  opts: RenderStripOptions
): Promise<Blob> {
  const gif = GIFEncoder();

  if (mode === 'live-strip') {
    // Scale strip down slightly for fast, crisp social-ready GIF (~420px wide for vertical, ~640px for 2x2)
    const targetWidth = opts.layout.cols === 2 ? 640 : 420;
    const scale = targetWidth / opts.layout.canvasWidth;
    const targetHeight = Math.round(opts.layout.canvasHeight * scale);

    const fullCanvas = document.createElement('canvas');
    const scaledCanvas = document.createElement('canvas');
    scaledCanvas.width = targetWidth;
    scaledCanvas.height = targetHeight;
    const sctx = scaledCanvas.getContext('2d', { willReadFrequently: true })!;

    // Boomerang ping-pong sequence: 0 -> 1 -> 2 -> 3 -> 2 -> 1
    const sequence = [0, 1, 2, 3, 2, 1];
    for (const burstIdx of sequence) {
      await renderStripToCanvas(fullCanvas, { ...opts, burstIndex: burstIdx });
      sctx.clearRect(0, 0, targetWidth, targetHeight);
      sctx.drawImage(fullCanvas, 0, 0, targetWidth, targetHeight);

      const { data } = sctx.getImageData(0, 0, targetWidth, targetHeight);
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);
      gif.writeFrame(index, targetWidth, targetHeight, {
        palette,
        delay: 140,
      });
    }
  } else {
    // Cut-by-Cut Boomerang GIF (cycles forward & backward through captured cuts!)
    const validShots = opts.shots.filter((s): s is NonNullable<typeof s> => Boolean(s));
    const width = 540;
    const height = 405;
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = width;
    frameCanvas.height = height;
    const ctx = frameCanvas.getContext('2d', { willReadFrequently: true })!;

    // Build boomerang order of shots (e.g. 0, 1, 2, 3, 2, 1)
    const forward = validShots.map((_, idx) => idx);
    const backward = validShots.length > 2 ? validShots.slice(1, -1).map((_, idx) => validShots.length - 2 - idx) : [];
    const order = [...forward, ...backward];

    for (const shotIdx of order) {
      const shot = validShots[shotIdx];
      // Include 2 sub-frames from burst for extra liveliness
      const subUrls =
        shot.burstDataUrls.length >= 2
          ? [shot.burstDataUrls[1], shot.primaryDataUrl]
          : [shot.primaryDataUrl];

      for (const url of subUrls) {
        ctx.fillStyle = opts.frame.bgColor;
        ctx.fillRect(0, 0, width, height);

        const img = await loadImageCached(url);
        renderFilteredPhotoToSlot(
          ctx,
          img,
          14,
          14,
          width - 28,
          height - 56,
          opts.filter,
          opts.showDateStamp,
          opts.lens05xVignette,
          14,
          opts.adjustments
        );

        // Mini frame badge at bottom
        ctx.fillStyle = opts.frame.textColor;
        ctx.textAlign = 'center';
        ctx.font = '800 15px "Syne", "Arial Black", sans-serif';
        ctx.fillText(
          `${(opts.caption.trim() || opts.frame.defaultCaption).toUpperCase()} • SHIOK!CUTS`,
          width / 2,
          height - 16,
          width - 32
        );

        const { data } = ctx.getImageData(0, 0, width, height);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, width, height, {
          palette,
          delay: 150,
        });
      }
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  return new Blob([bytes], { type: 'image/gif' });
}
