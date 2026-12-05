import { CapturedShot } from '../types/photobooth';

const DEMO_PHOTO_SCENES = [
  {
    src: '/photobooth/art/demo-1.jpg',
    title: '0.5x PEACE SIGN ✌️',
    bg1: '#ff6b9d',
    bg2: '#ffc75f',
  },
  {
    src: '/photobooth/art/demo-2.jpg',
    title: 'KOPI CHEERS ☕',
    bg1: '#00c9a7',
    bg2: '#0081cf',
  },
  {
    src: '/photobooth/art/demo-3.jpg',
    title: 'BUGIS NEON SQUAD ✨',
    bg1: '#845ec2',
    bg2: '#ff5e78',
  },
  {
    src: '/photobooth/art/demo-4.jpg',
    title: 'MARINA SUNSET 🌇',
    bg1: '#f97316',
    bg2: '#ec4899',
  },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function renderProPhotoBurstFrame(
  img: HTMLImageElement | null,
  scene: (typeof DEMO_PHOTO_SCENES)[number],
  burstStep: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 540;
  const ctx = canvas.getContext('2d')!;

  if (img && img.naturalWidth > 0) {
    // Subtle live Boomerang zoom + micro tilt across the 4-frame burst
    const scale = 1.0 + burstStep * 0.018;
    const tilt = (burstStep - 1.5) * 0.008;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, scene.bg1);
    grad.addColorStop(1, scene.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Subtle top-left location badge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.beginPath();
  ctx.roundRect(20, 18, 220, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(scene.title, 34, 39);

  return canvas.toDataURL('image/jpeg', 0.92);
}

export async function generateDemoShots(count: number): Promise<CapturedShot[]> {
  const loaded = await Promise.all(
    Array.from({ length: count }, (_, i) => {
      const scene = DEMO_PHOTO_SCENES[i % DEMO_PHOTO_SCENES.length];
      return loadImage(scene.src)
        .then((img) => ({ img, scene }))
        .catch(() => ({ img: null, scene }));
    })
  );

  return loaded.map(({ img, scene }, i) => {
    const burstDataUrls = [0, 1, 2, 3].map((step) => renderProPhotoBurstFrame(img, scene, step));
    return {
      id: `demo-${Date.now()}-${i}`,
      primaryDataUrl: burstDataUrls[0],
      burstDataUrls,
      timestamp: Date.now() + i * 1000,
    };
  });
}
