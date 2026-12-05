import { CapturedShot } from '../types/photobooth';

const DEMO_SCENES = [
  {
    bg1: '#ff6b9d',
    bg2: '#ffc75f',
    title: '0.5x PEACE SIGN ✌️',
    sub: 'Orchard Central Rooftop',
    accent: '#ffffff',
    poseType: 0,
  },
  {
    bg1: '#00c9a7',
    bg2: '#0081cf',
    title: 'KOPI CHEERS ☕',
    sub: 'Tiong Bahru Kopitiam',
    accent: '#fef08a',
    poseType: 1,
  },
  {
    bg1: '#845ec2',
    bg2: '#ff5e78',
    title: 'PASAR MALAM SQUAD ✨',
    sub: 'Bugis Junction Booth #03',
    accent: '#00f5d4',
    poseType: 2,
  },
  {
    bg1: '#f97316',
    bg2: '#ec4899',
    title: 'CHEEKY OTTER POSE 🦦',
    sub: 'Marina Barrage Sunset',
    accent: '#fde047',
    poseType: 3,
  },
];

function renderDemoFrame(sceneIndex: number, burstStep: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 540;
  const ctx = canvas.getContext('2d')!;
  const scene = DEMO_SCENES[sceneIndex % DEMO_SCENES.length];

  // Vibrant Y2K studio backdrop
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, scene.bg1);
  grad.addColorStop(1, scene.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle fisheye studio ring lines (0.5x wide lens vibe)
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let r = 120; r <= 420; r += 90) {
    ctx.beginPath();
    ctx.arc(360, 270, r + burstStep * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  const bounceY = Math.sin((burstStep / 4) * Math.PI * 2) * 12;
  const tilt = (burstStep - 1.5) * 0.04;

  // Draw two stylized Gen-Z friends posing in the booth!
  const drawCharacter = (
    cx: number,
    cy: number,
    hairColor: string,
    shirtColor: string,
    glasses: boolean,
    wink: boolean
  ) => {
    ctx.save();
    ctx.translate(cx, cy + bounceY);
    ctx.rotate(tilt);

    // Shoulders / Y2K tee
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-86, 62, 172, 140, 48);
    ctx.fill();
    ctx.stroke();

    // Hair back
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(0, -10, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = '#ffdfc4';
    ctx.beginPath();
    ctx.arc(0, 4, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bangs
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(0, -14, 62, Math.PI * 1.08, Math.PI * 1.92);
    ctx.fill();

    // Eyes or Y2K tinted sunglasses
    if (glasses) {
      ctx.fillStyle = 'rgba(255, 42, 133, 0.78)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-48, -12, 40, 24, 8);
      ctx.roundRect(8, -12, 40, 24, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-22, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      if (wink && burstStep % 2 === 0) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(30, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(22, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Blush
    ctx.fillStyle = 'rgba(255, 90, 140, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-34, 16, 11, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(34, 16, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 16, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Peace sign hand!
    const handX = cx < 360 ? -78 : 78;
    ctx.save();
    ctx.translate(handX, 18 - burstStep * 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-14, -22);
    ctx.moveTo(6, 12);
    ctx.lineTo(14, -22);
    ctx.stroke();
    ctx.strokeStyle = '#ffdfc4';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#ffdfc4';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 16, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  drawCharacter(245, 295, '#1e1b4b', '#fef08a', scene.poseType % 2 === 0, true);
  drawCharacter(475, 305, '#581c87', '#38bdf8', scene.poseType === 2, false);

  // Floating Y2K sparkles that animate across burst frames
  ctx.fillStyle = scene.accent;
  const starPositions = [
    [95, 95],
    [625, 105],
    [360, 88],
    [110, 430],
    [620, 420],
  ];
  starPositions.forEach(([sx, sy], idx) => {
    const scale = 0.8 + 0.35 * Math.sin(burstStep + idx);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(5, -5);
    ctx.lineTo(18, 0);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 18);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Top-left 0.5x badge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.beginPath();
  ctx.roundRect(24, 22, 235, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`DEMO • ${scene.title}`, 40, 45);

  return canvas.toDataURL('image/jpeg', 0.9);
}

export function generateDemoShots(count: number): CapturedShot[] {
  const shots: CapturedShot[] = [];
  for (let i = 0; i < count; i++) {
    const burstDataUrls = [0, 1, 2, 3].map((step) => renderDemoFrame(i, step));
    shots.push({
      id: `demo-${Date.now()}-${i}`,
      primaryDataUrl: burstDataUrls[2],
      burstDataUrls,
      timestamp: Date.now() + i * 1000,
    });
  }
  return shots;
}
