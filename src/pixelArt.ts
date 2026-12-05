import {
  BaseType,
  CustomerAppearance,
  CustomerOrder,
  DrinkType,
  KopitiamTable,
  LocationDef,
  SpiceLevel,
  StationTab,
} from './types';

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface TossedFood {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
}

const iconCache: Record<string, string> = {};
const imgElementCache: Record<string, HTMLImageElement> = {};

function createHDCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

export function getIngredientImage(id: string): HTMLImageElement | null {
  const url = getIngredientSpriteUrl(id);
  if (!imgElementCache[id]) {
    const img = new Image();
    img.src = url;
    imgElementCache[id] = img;
  }
  const cached = imgElementCache[id];
  return cached.complete ? cached : null;
}

export function getIngredientSpriteUrl(id: string): string {
  if (iconCache[id]) return iconCache[id];
  const [c, ctx] = createHDCanvas(96, 96);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;

  switch (id) {
    case 'lotus_root': {
      const grad = ctx.createRadialGradient(42, 40, 6, 48, 48, 34);
      grad.addColorStop(0, '#fff4e6');
      grad.addColorStop(0.75, '#e8d0b3');
      grad.addColorStop(1, '#b8946e');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(48, 48, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#8d6e63';
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.arc(48, 48, 4.5, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const hx = 48 + Math.cos(ang) * 16;
        const hy = 48 + Math.sin(ang) * 16;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 5, 4, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'enoki': {
      ctx.fillStyle = '#e6d7b9';
      ctx.beginPath();
      ctx.ellipse(48, 72, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -3; i <= 3; i++) {
        const sx = 48 + i * 6;
        const capY = 24 + Math.abs(i) * 3;
        ctx.strokeStyle = '#fffaf0';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(48 + i * 3, 72);
        ctx.quadraticCurveTo(sx + i * 1.5, 48, sx, capY);
        ctx.stroke();

        const capGrad = ctx.createRadialGradient(sx - 1, capY - 1, 1, sx, capY, 7);
        capGrad.addColorStop(0, '#ffffff');
        capGrad.addColorStop(1, '#e6cf9e');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.arc(sx, capY, 6, Math.PI, 0);
        ctx.lineTo(sx + 6, capY + 2);
        ctx.lineTo(sx - 6, capY + 2);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'kangkong': {
      const leaves = [
        { x: 34, y: 36, r: -0.4 },
        { x: 52, y: 28, r: 0.15 },
        { x: 64, y: 42, r: 0.5 },
      ];
      for (const l of leaves) {
        ctx.strokeStyle = '#8bc34a';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(48, 78);
        ctx.quadraticCurveTo(l.x, 58, l.x, l.y);
        ctx.stroke();

        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.r);
        const lg = ctx.createLinearGradient(0, -18, 0, 12);
        lg.addColorStop(0, '#66bb6a');
        lg.addColorStop(1, '#1b5e20');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(14, -2, 8, 12);
        ctx.quadraticCurveTo(0, 6, -8, 12);
        ctx.quadraticCurveTo(-14, -2, 0, -20);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'potato': {
      for (const [cx, cy, rot] of [
        [38, 52, -0.25],
        [56, 44, 0.2],
      ]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        const pg = ctx.createLinearGradient(-20, -20, 20, 20);
        pg.addColorStop(0, '#fff1a8');
        pg.addColorStop(0.6, '#ffd54f');
        pg.addColorStop(1, '#d49a1a');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b77900';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(183, 121, 0, 0.35)';
        for (let y = -8; y <= 8; y += 5) {
          ctx.beginPath();
          ctx.moveTo(-14, y);
          ctx.lineTo(14, y);
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }

    case 'maggi': {
      const mg = ctx.createLinearGradient(18, 22, 78, 76);
      mg.addColorStop(0, '#ffd875');
      mg.addColorStop(1, '#d68910');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.roundRect(18, 22, 60, 52, 12);
      ctx.fill();
      ctx.strokeStyle = '#9c640c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 3;
      for (let row = 30; row <= 66; row += 9) {
        ctx.beginPath();
        ctx.moveTo(23, row);
        for (let x = 23; x <= 73; x += 10) {
          ctx.quadraticCurveTo(x + 2.5, row - 5, x + 5, row);
          ctx.quadraticCurveTo(x + 7.5, row + 5, x + 10, row);
        }
        ctx.stroke();
      }
      break;
    }

    case 'beancurd': {
      for (const [bx, by, rot] of [
        [44, 58, -0.1],
        [52, 38, 0.14],
      ]) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        const fg = ctx.createLinearGradient(-28, -10, 28, 12);
        fg.addColorStop(0, '#f8c471');
        fg.addColorStop(0.5, '#e67e22');
        fg.addColorStop(1, '#a04000');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.roundRect(-28, -11, 56, 22, 10);
        ctx.fill();
        ctx.strokeStyle = '#78281f';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'luncheon': {
      for (const [lx, ly, rot] of [
        [40, 52, -0.18],
        [55, 44, 0.14],
      ]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        const sg = ctx.createLinearGradient(-20, -20, 20, 20);
        sg.addColorStop(0, '#ff9eb5');
        sg.addColorStop(0.65, '#f06292');
        sg.addColorStop(1, '#c2185b');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(-20, -20, 40, 40, 8);
        ctx.fill();
        ctx.strokeStyle = '#880e4f';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(255, 228, 235, 0.6)';
        ctx.beginPath();
        ctx.arc(-8, -6, 3, 0, Math.PI * 2);
        ctx.arc(8, 7, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'pork_belly': {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(42 + i * 14, 48 - i * 4);
        ctx.rotate(-0.3 + i * 0.4);
        ctx.fillStyle = '#e53935';
        ctx.beginPath();
        ctx.roundRect(-24, -13, 48, 26, 12);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(-20, -5, 40, 4);
        ctx.fillRect(-20, 4, 40, 4);
        ctx.strokeStyle = '#8e0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-24, -13, 48, 26, 12);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'cheese_tofu': {
      const tg = ctx.createLinearGradient(22, 22, 74, 74);
      tg.addColorStop(0, '#ffe0b2');
      tg.addColorStop(0.5, '#ffb74d');
      tg.addColorStop(1, '#e65100');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.roundRect(22, 22, 52, 52, 12);
      ctx.fill();
      ctx.strokeStyle = '#bf360c';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      const cg = ctx.createRadialGradient(48, 48, 4, 48, 48, 18);
      cg.addColorStop(0, '#fff59d');
      cg.addColorStop(0.6, '#ffd600');
      cg.addColorStop(1, '#ff8f00');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(48, 48, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(54, 64, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tw_sausage': {
      for (const [sx, sy, rot] of [
        [44, 58, -0.15],
        [52, 36, 0.15],
      ]) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        const wg = ctx.createLinearGradient(0, -13, 0, 13);
        wg.addColorStop(0, '#ff6b5b');
        wg.addColorStop(0.45, '#c0392b');
        wg.addColorStop(1, '#641e16');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.roundRect(-28, -12, 56, 24, 12);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-6, -5, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'fish_roe_ball': {
      const fg = ctx.createRadialGradient(38, 38, 6, 48, 48, 32);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.7, '#fff3e0');
      fg.addColorStop(1, '#d7ccc8');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(48, 48, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#ff6d00';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(48, 48, 26, -0.4, 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(48, 48, 26, 2.7, 3.5);
      ctx.stroke();
      ctx.fillStyle = '#ff9100';
      for (const [rx, ry] of [
        [44, 24],
        [50, 22],
        [55, 25],
        [48, 28],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'prawn': {
      const pg = ctx.createLinearGradient(24, 24, 72, 72);
      pg.addColorStop(0, '#ffab91');
      pg.addColorStop(0.5, '#ff7043');
      pg.addColorStop(1, '#d84315');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(48, 50, 26, -Math.PI * 0.85, Math.PI * 0.65);
      ctx.arc(45, 50, 12, Math.PI * 0.65, -Math.PI * 0.85, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#bf360c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(34, 34, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'teh_peng':
    case 'limau_peng': {
      const isTeh = id === 'teh_peng';
      ctx.strokeStyle = '#e53935';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(48, 24, 14, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = isTeh ? '#2e7d32' : '#fdd835';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(58, 34);
      ctx.lineTo(66, 8);
      ctx.stroke();
      const dg = ctx.createLinearGradient(28, 30, 68, 86);
      dg.addColorStop(0, isTeh ? '#c68b59' : '#e6ee9c');
      dg.addColorStop(1, isTeh ? '#8d5524' : '#9e9d24');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.roundRect(26, 28, 44, 56, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(33, 35, 11, 11);
      ctx.fillRect(49, 41, 10, 10);
      break;
    }

    case 'broccoli': {
      ctx.fillStyle = '#8bc34a';
      ctx.beginPath();
      ctx.roundRect(41, 48, 14, 30, 5);
      ctx.fill();
      for (const [bx, by, br] of [
        [34, 40, 16],
        [58, 38, 17],
        [48, 28, 18],
      ]) {
        const bg = ctx.createRadialGradient(bx - 4, by - 4, 3, bx, by, br);
        bg.addColorStop(0, '#66bb6a');
        bg.addColorStop(1, '#1b5e20');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'black_fungus': {
      for (const [fx, fy, r] of [
        [40, 52, -0.3],
        [56, 44, 0.25],
      ]) {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(r);
        const fg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 22);
        fg.addColorStop(0, '#5d4037');
        fg.addColorStop(0.7, '#271c19');
        fg.addColorStop(1, '#120d0c');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-4, -4, 10, Math.PI, Math.PI * 1.8);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'tang_hoon': {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const y = 28 + i * 13;
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.bezierCurveTo(36, y - 10, 60, y + 10, 76, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const y = 26 + i * 13;
        ctx.beginPath();
        ctx.moveTo(22, y);
        ctx.bezierCurveTo(36, y - 10, 60, y + 10, 74, y);
        ctx.stroke();
      }
      break;
    }

    case 'sweet_corn': {
      const cg = ctx.createLinearGradient(24, 24, 72, 72);
      cg.addColorStop(0, '#fef08a');
      cg.addColorStop(0.5, '#facc15');
      cg.addColorStop(1, '#ca8a04');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.roundRect(24, 26, 48, 44, 14);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#fde047';
      for (let r = 34; r <= 62; r += 10) {
        for (let col = 32; col <= 64; col += 10) {
          ctx.beginPath();
          ctx.arc(col, r, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'beef_slice': {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(44 + i * 10, 48 - i * 4);
        ctx.rotate(-0.2 + i * 0.45);
        const bg = ctx.createLinearGradient(-24, -14, 24, 14);
        bg.addColorStop(0, '#ef4444');
        bg.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(-24, -13, 48, 26, 10);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#fee2e2';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.quadraticCurveTo(0, 6, 18, -4);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'quail_egg': {
      for (const [qx, qy] of [
        [36, 52],
        [58, 44],
      ]) {
        const eg = ctx.createRadialGradient(qx - 5, qy - 6, 3, qx, qy, 20);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.8, '#fef3c7');
        eg.addColorStop(1, '#d6d3d1');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.ellipse(qx, qy, 16, 20, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'squid_ring': {
      for (const [sx, sy] of [
        [40, 52],
        [56, 42],
      ]) {
        const sg = ctx.createRadialGradient(sx - 4, sy - 4, 4, sx, sy, 20);
        sg.addColorStop(0, '#fff7ed');
        sg.addColorStop(1, '#fdba74');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'crabstick': {
      for (const [cx, cy, r] of [
        [42, 54, -0.2],
        [54, 40, 0.2],
      ]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(-26, -10, 52, 20, 6);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(-26, -10, 52, 7, [6, 6, 0, 0]);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
  }

  ctx.restore();
  const url = c.toDataURL();
  iconCache[id] = url;
  return url;
}

export class KopitiamSceneRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public readonly width = 960;
  public readonly height = 340;
  private popups: FloatingPopup[] = [];
  private particles: Particle[] = [];
  private tossedFoods: TossedFood[] = [];
  private tick = 0;

  private counterShake = 0;
  private bowlBounce = 0;
  private happyBurstTimer = 0;
  private ghibliBg: HTMLImageElement;

  private tableCoords = [
    { id: 0, x: 65, y: 204 },
    { id: 1, x: 175, y: 218 },
    { id: 2, x: 285, y: 204 },
    { id: 3, x: 380, y: 218 },
  ];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ghibliBg = new Image();
    this.ghibliBg.src = '/ghibli-kopitiam-bg.png';
  }

  public addPopup(x: number, y: number, text: string, color = '#ffeb3b'): void {
    const sx = x <= 400 ? (x / 400) * this.width : x;
    const sy = y <= 148 ? (y / 148) * this.height : y;
    this.popups.push({ x: sx, y: sy, text, color, life: 0, maxLife: 68 });
  }

  public triggerDropSplash(color = '#80deea', isMatched = false): void {
    this.bowlBounce = 14;
    if (isMatched) {
      this.happyBurstTimer = 45;
    }
    for (let i = 0; i < 20; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 2.5 + Math.random() * 5.2;
      this.particles.push({
        x: 495 + (Math.random() - 0.5) * 70,
        y: 266,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.6,
        color: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? color : 'rgba(255,255,255,0.9)',
        size: 3.5 + Math.random() * 4,
        life: 0,
        maxLife: 30,
        gravity: 0.24,
      });
    }
  }

  public triggerWokTossBurst(ingredientIds: string[]): void {
    this.counterShake = 11;
    const ids = ingredientIds.length > 0 ? ingredientIds : ['prawn', 'lotus_root', 'luncheon', 'kangkong'];
    for (let i = 0; i < 12; i++) {
      this.tossedFoods.push({
        id: ids[i % ids.length],
        x: 495 + (Math.random() - 0.5) * 80,
        y: 255,
        vx: (Math.random() - 0.5) * 4.8,
        vy: -5.5 - Math.random() * 4.8,
        size: 28 + (i % 3) * 4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.24,
      });
    }
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: 495 + (Math.random() - 0.5) * 84,
        y: 270,
        vx: (Math.random() - 0.5) * 4.2,
        vy: -3.5 - Math.random() * 5.2,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f97316' : '#ef4444',
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 24,
        gravity: -0.05,
      });
    }
  }

  public isPointOverCounterBowl(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return false;
    }
    const pxX = ((clientX - rect.left) / rect.width) * this.width;
    const pxY = ((clientY - rect.top) / rect.height) * this.height;
    return pxX >= 370 && pxX <= 620 && pxY >= 190 && pxY <= 340;
  }

  public getClickedTableId(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const pxX = ((clientX - rect.left) / rect.width) * this.width;
    const pxY = ((clientY - rect.top) / rect.height) * this.height;
    for (const t of this.tableCoords) {
      if (pxX >= t.x - 45 && pxX <= t.x + 55 && pxY >= t.y - 45 && pxY <= t.y + 45) {
        return t.id;
      }
    }
    return null;
  }

  public render(state: {
    location: LocationDef;
    tables: KopitiamTable[];
    currentOrder: CustomerOrder | null;
    queueCount: number;
    activeTab: StationTab;
    isWokActive: boolean;
    wokHeat: number;
    selectedBase: BaseType;
    selectedSpice: SpiceLevel;
    selectedDrink: DrinkType;
    famousLevel: number;
    scoopIds: string[];
    trickCaught: boolean;
    isDraggingOverBowl?: boolean;
  }): void {
    this.tick++;
    const ctx = this.ctx;

    const shakeX = this.counterShake > 0 ? Math.round((Math.random() - 0.5) * 5) : 0;
    const shakeY = this.counterShake > 0 ? Math.round((Math.random() - 0.5) * 3) : 0;
    if (this.counterShake > 0) this.counterShake--;
    if (this.bowlBounce > 0) this.bowlBounce--;
    if (this.happyBurstTimer > 0) this.happyBurstTimer--;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Hand-Painted Studio Ghibli Kopitiam Background (with warm twilight fallback)
    if (this.ghibliBg.complete && this.ghibliBg.naturalWidth > 0) {
      ctx.drawImage(this.ghibliBg, 0, 0, this.width, 255);
      // Gentle warm twilight atmospheric glaze
      const glaze = ctx.createLinearGradient(0, 0, 0, 255);
      glaze.addColorStop(0, 'rgba(30, 20, 45, 0.16)');
      glaze.addColorStop(1, 'rgba(255, 224, 178, 0.08)');
      ctx.fillStyle = glaze;
      ctx.fillRect(0, 0, this.width, 255);
    } else {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 178);
      skyGrad.addColorStop(0, '#1d2440');
      skyGrad.addColorStop(0.55, '#594a6e');
      skyGrad.addColorStop(0.85, '#c47b78');
      skyGrad.addColorStop(1, '#f4b584');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, this.width, 255);
    }

    // Floating warm Ghibli firefly motes & drifting petals
    for (let s = 0; s < 16; s++) {
      const sx = (s * 67 + this.tick * 0.35) % this.width;
      const sy = 40 + ((s * 31) % 180) + Math.sin(this.tick * 0.05 + s) * 8;
      const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(this.tick * 0.04 + s));
      ctx.fillStyle = `rgba(255, 236, 179, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s % 3 === 0 ? 2.5 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let p = 0; p < 8; p++) {
      const pxPos = (p * 130 + this.tick * 0.75) % (this.width + 40) - 20;
      const pyPos = ((p * 47 + this.tick * 0.45) % 230);
      const rot = this.tick * 0.04 + p;
      ctx.save();
      ctx.translate(pxPos, pyPos);
      ctx.rotate(rot);
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255, 205, 210, 0.72)' : 'rgba(253, 230, 138, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Swaying Ghibli Paper Lanterns along top eaves
    for (const lx of [75, 220, 380, 530]) {
      const sway = Math.sin(this.tick * 0.045 + lx * 0.02) * 3.5;
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + sway, 30);
      ctx.stroke();

      const halo = ctx.createRadialGradient(lx + sway, 40, 3, lx + sway, 40, 46);
      halo.addColorStop(0, 'rgba(255, 213, 128, 0.55)');
      halo.addColorStop(1, 'rgba(255, 167, 38, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx + sway, 40, 46, 0, Math.PI * 2);
      ctx.fill();

      const lg = ctx.createRadialGradient(lx + sway - 3, 37, 2, lx + sway, 40, 14);
      lg.addColorStop(0, '#fff3e0');
      lg.addColorStop(0.55, '#ff8a65');
      lg.addColorStop(1, '#d84315');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(lx + sway, 40, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 4 Cozy Kopitiam Tables (overlaying painted hall)
    for (const tc of this.tableCoords) {
      this.drawTable(ctx, tc.x, tc.y, state.tables[tc.id]);
    }

    // 5. Warm Hand-Painted Signboard & Cute Ghibli PoV Customer
    const signGrad = ctx.createLinearGradient(610, 32, 950, 74);
    signGrad.addColorStop(0, '#9e2a2b');
    signGrad.addColorStop(0.5, '#c94c38');
    signGrad.addColorStop(1, '#9e2a2b');
    ctx.fillStyle = signGrad;
    ctx.beginPath();
    ctx.roundRect(610, 34, 340, 42, 12);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillText('兴兴麻辣香锅 • HENG HENG', 636, 61);

    if (state.famousLevel > 0) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(926, 55, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText('★', 920, 59);
    }

    for (let q = Math.min(3, state.queueCount) - 1; q >= 0; q--) {
      const qx = 412 - q * 34;
      const qy = 148 + (q % 2) * 8;
      ctx.fillStyle = 'rgba(30, 27, 46, 0.45)';
      ctx.beginPath();
      ctx.arc(qx, qy - 16, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(qx - 16, qy, 32, 52, 14);
      ctx.fill();
    }

    if (state.currentOrder) {
      this.drawPovCustomer(ctx, 495, 112, state.currentOrder, state.trickCaught);
    }

    // 6. FOREGROUND WARM WOOD PoV COUNTER & LIVE BOWL / WOK
    ctx.fillStyle = 'rgba(255, 245, 230, 0.14)';
    ctx.fillRect(360, 182, 275, 64);
    ctx.fillStyle = 'rgba(255, 248, 235, 0.5)';
    ctx.fillRect(360, 242, 275, 4);

    const counterGrad = ctx.createLinearGradient(0, 246, 0, 340);
    counterGrad.addColorStop(0, '#b08968');
    counterGrad.addColorStop(0.18, '#8c6244');
    counterGrad.addColorStop(1, '#583823');
    ctx.fillStyle = counterGrad;
    ctx.fillRect(0, 246, this.width, 94);
    ctx.fillStyle = 'rgba(255, 237, 213, 0.4)';
    ctx.fillRect(0, 246, this.width, 3);

    // Cute Sleeping/Purring Kopitiam Calico Cat next to your counter bowl!
    this.drawKopitiamCat(ctx, 348, 242);

    // Soft Cool Mist over Chiller
    if (state.activeTab === 'chiller') {
      for (let m = 0; m < 7; m++) {
        const mx = 40 + ((m * 70 + this.tick * 1.1) % 310);
        const my = 278 + Math.sin(this.tick * 0.07 + m) * 7;
        ctx.fillStyle = 'rgba(236, 254, 255, 0.25)';
        ctx.beginPath();
        ctx.ellipse(mx, my, 32, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (state.activeTab !== 'wok' && !state.isWokActive) {
      const pulse = 0.55 + 0.45 * Math.sin(this.tick * 0.15);
      ctx.save();
      ctx.strokeStyle = state.isDraggingOverBowl
        ? 'rgba(250, 204, 21, 0.95)'
        : `rgba(253, 224, 71, ${(0.28 * pulse).toFixed(2)})`;
      ctx.lineWidth = state.isDraggingOverBowl ? 4 : 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(495, 286, 86, 40, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (state.activeTab === 'wok' || state.isWokActive) {
      this.drawPovWok(ctx, 495, 288, state.isWokActive, state.selectedBase, state.selectedSpice, state.scoopIds);
    } else {
      this.drawPovRedBasket(
        ctx,
        495,
        284 - Math.floor(this.bowlBounce * 0.8),
        state.scoopIds,
        state.selectedBase,
        state.selectedSpice
      );
    }

    // 7. Tossed Ingredient Sprites, Particles & Popups
    for (let i = this.tossedFoods.length - 1; i >= 0; i--) {
      const f = this.tossedFoods[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.34;
      f.rot += f.vrot;
      const img = getIngredientImage(f.id);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      if (img) {
        ctx.drawImage(img, -f.size / 2, -f.size / 2, f.size, f.size);
      }
      ctx.restore();
      if (f.y > 305) this.tossedFoods.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life++;
      p.y -= 0.85;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(p.text, p.x + 2, p.y + 2);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
      if (p.life >= p.maxLife) this.popups.splice(i, 1);
    }

    ctx.restore();
  }

  private drawKopitiamCat(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const breathe = Math.sin(this.tick * 0.08) * 1.2;
    const tailWag = Math.sin(this.tick * 0.12) * 6;
    ctx.save();
    // Swishing tail
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 6);
    ctx.quadraticCurveTo(x - 24, y - 4 + tailWag, x - 20, y - 10 + tailWag);
    ctx.stroke();

    // Chubby body & head
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(x, y + 4 + breathe * 0.5, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 10, y - 4 + breathe, 10, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 11 + breathe);
    ctx.lineTo(x + 6, y - 19 + breathe);
    ctx.lineTo(x + 10, y - 12 + breathe);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 12 + breathe);
    ctx.lineTo(x + 16, y - 19 + breathe);
    ctx.lineTo(x + 18, y - 10 + breathe);
    ctx.fill();

    // Closed happy eyes, floating Zzz/heart, & blush
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + 7, y - 4 + breathe, 2.5, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 14, y - 4 + breathe, 2.5, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 138, 128, 0.78)';
    ctx.beginPath();
    ctx.arc(x + 5, y - 1 + breathe, 2.4, 0, Math.PI * 2);
    ctx.arc(x + 16, y - 1 + breathe, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (this.happyBurstTimer > 0) {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText('♥', x + 20, y - 16 - (45 - this.happyBurstTimer) * 0.3);
    } else if (this.tick % 90 < 55) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillText('z', x + 20, y - 14 - (this.tick % 90) * 0.15);
    }
    ctx.restore();
  }

  private drawPovRedBasket(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scoopIds: string[],
    base: BaseType,
    spice: SpiceLevel
  ): void {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34, 72, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    const brothGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy - 8, 66);
    if (base === 'collagen') {
      brothGrad.addColorStop(0, '#fffbeb');
      brothGrad.addColorStop(0.75, '#fde68a');
      brothGrad.addColorStop(1, '#d97706');
    } else if (base === 'tomato') {
      brothGrad.addColorStop(0, '#fb7185');
      brothGrad.addColorStop(0.75, '#e11d48');
      brothGrad.addColorStop(1, '#881337');
    } else if (base === 'mala_soup') {
      brothGrad.addColorStop(0, '#ef4444');
      brothGrad.addColorStop(0.7, '#991b1b');
      brothGrad.addColorStop(1, '#450a0a');
    } else {
      brothGrad.addColorStop(0, spice === 'dala' ? '#dc2626' : '#ea580c');
      brothGrad.addColorStop(0.75, '#7f1d1d');
      brothGrad.addColorStop(1, '#450a0a');
    }
    ctx.fillStyle = brothGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 66, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Actual HD Shaded Food Images piled inside basket!
    const count = Math.min(12, scoopIds.length);
    for (let i = 0; i < count; i++) {
      const img = getIngredientImage(scoopIds[i]);
      if (!img) continue;
      const ix = cx - 40 + ((i * 22) % 80);
      const iy = cy - 15 - Math.floor(i / 4) * 8;
      ctx.drawImage(img, ix - 15, iy - 15, 30, 30);
    }

    const bg = ctx.createLinearGradient(cx, cy - 6, cx, cy + 34);
    bg.addColorStop(0, '#ef4444');
    bg.addColorStop(1, '#b91c1c');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx - 66, cy - 8);
    ctx.lineTo(cx + 66, cy - 8);
    ctx.lineTo(cx + 52, cy + 32);
    ctx.lineTo(cx - 52, cy + 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (scoopIds.length === 0) {
      ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText('DROP HERE 🥣', cx - 42, cy + 16);
    }
  }

  private drawPovWok(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    isWokActive: boolean,
    base: BaseType,
    spice: SpiceLevel,
    scoopIds: string[]
  ): void {
    if (isWokActive) {
      for (let fx = cx - 54; fx <= cx + 54; fx += 13) {
        const fH = 22 + Math.sin(this.tick * 0.45 + fx) * 9;
        const fg = ctx.createRadialGradient(fx, cy + 20, 2, fx, cy + 16, fH);
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.5, '#f97316');
        fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, cy + 16, fH, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.tick % 4 === 0) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 75,
          y: cy - 16,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -1.9 - Math.random() * 1.6,
          color: 'rgba(255,255,255,0.45)',
          size: 10 + Math.random() * 7,
          life: 0,
          maxLife: 28,
          gravity: -0.02,
        });
      }
      if (this.tick % 9 === 0) {
        const ids = scoopIds.length > 0 ? scoopIds : ['prawn', 'lotus_root', 'luncheon'];
        this.tossedFoods.push({
          id: ids[this.tick % ids.length],
          x: cx + (Math.random() - 0.5) * 58,
          y: cy - 8,
          vx: (Math.random() - 0.5) * 3.4,
          vy: -4.8 - Math.random() * 3.2,
          size: 24,
          rot: Math.random() * Math.PI,
          vrot: 0.18,
        });
      }
    }

    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(cx + 62, cy - 8, 42, 10, 5);
    ctx.fill();

    const wg = ctx.createLinearGradient(cx, cy - 12, cx, cy + 30);
    wg.addColorStop(0, '#334155');
    wg.addColorStop(1, '#0f172a');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 72, 26, 0, 0, Math.PI);
    ctx.fill();

    const sauceGrad = ctx.createRadialGradient(cx - 12, cy - 6, 4, cx, cy - 2, 68);
    if (base === 'collagen') {
      sauceGrad.addColorStop(0, '#fffbeb');
      sauceGrad.addColorStop(0.7, '#fde68a');
      sauceGrad.addColorStop(1, '#d97706');
    } else if (base === 'tomato') {
      sauceGrad.addColorStop(0, '#fb7185');
      sauceGrad.addColorStop(0.7, '#e11d48');
      sauceGrad.addColorStop(1, '#9f1239');
    } else if (spice === 'dala') {
      sauceGrad.addColorStop(0, '#ef4444');
      sauceGrad.addColorStop(0.6, '#991b1b');
      sauceGrad.addColorStop(1, '#450a0a');
    } else if (spice === 'zhongla') {
      sauceGrad.addColorStop(0, '#fb923c');
      sauceGrad.addColorStop(0.7, '#c2410c');
      sauceGrad.addColorStop(1, '#7c2d12');
    } else {
      sauceGrad.addColorStop(0, '#fcd34d');
      sauceGrad.addColorStop(0.7, '#ea580c');
      sauceGrad.addColorStop(1, '#9a3412');
    }
    ctx.fillStyle = sauceGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 66, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Realistic simmering oil rings & dried chili / peppercorn specks!
    const oilColor = base === 'collagen' ? 'rgba(255,255,255,0.5)' : 'rgba(253, 186, 116, 0.55)';
    for (let o = 0; o < 5; o++) {
      const ox = cx - 36 + ((o * 19 + Math.floor(this.tick * 0.2)) % 72);
      const oy = cy - 4 + Math.sin(this.tick * 0.08 + o) * 4;
      ctx.strokeStyle = oilColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 3 + (o % 3), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawTable(ctx: CanvasRenderingContext2D, x: number, y: number, table: KopitiamTable): void {
    const stoolColor = table.id % 2 === 0 ? '#dc2626' : '#eab308';
    ctx.fillStyle = stoolColor;
    ctx.beginPath();
    ctx.roundRect(x - 36, y + 6, 18, 18, 4);
    ctx.roundRect(x + 36, y + 6, 18, 18, 4);
    ctx.fill();

    if (table.status === 'eating' && table.dinerAppearance) {
      const ap = table.dinerAppearance;
      ctx.fillStyle = ap.shirt;
      ctx.beginPath();
      ctx.roundRect(x - 36, y - 14, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = ap.skin;
      ctx.beginPath();
      ctx.arc(x - 25, y - 24, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ap.hair;
      ctx.beginPath();
      ctx.arc(x - 25, y - 28, 10, Math.PI, 0);
      ctx.fill();
      if (table.isSpicySweating && this.tick % 20 < 10) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(x - 12, y - 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 6, y + 10, 8, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 4, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (table.status === 'eating') {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(x + 10, y + 2, 10, 0, Math.PI);
      ctx.fill();
      // Rising Ghibli bowl steam wisps
      for (let st = 0; st < 2; st++) {
        const syOff = ((this.tick * 0.5 + st * 12) % 22);
        const sxOff = Math.sin(this.tick * 0.08 + st * 2) * 3;
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 - syOff / 42).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + 10 + sxOff, y - 4 - syOff, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (table.status === 'choped') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, y - 4, 22, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 4, y - 2, 10, 6);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText('CHOPED', x - 12, y - 12);
    } else if (table.status === 'need_chope') {
      if (this.tick % 28 < 18) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(x - 24, y - 34, 68, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText('🧻 CHOPE!', x - 18, y - 19);
      }
    } else if (table.status === 'dirty') {
      ctx.fillStyle = '#78716c';
      ctx.fillRect(x - 4, y - 2, 26, 6);
      if (this.tick % 30 < 20) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(x - 20, y - 32, 60, 20, 6);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText('🧹 CLEAR', x - 14, y - 18);
      }
    }
  }

  private drawPovCustomer(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    order: CustomerOrder,
    trickCaught: boolean
  ): void {
    const ap: CustomerAppearance = order.appearance;
    const patRatio = order.patience / order.maxPatience;
    const bob = Math.sin(this.tick * (patRatio < 0.35 ? 0.25 : 0.1)) * 3;
    const blink = this.tick % 84 < 4;

    ctx.save();
    ctx.translate(0, bob);
    ctx.shadowColor = 'rgba(20, 12, 10, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    // Shoulders & Torso
    ctx.fillStyle = ap.shirt;
    ctx.beginPath();
    ctx.roundRect(x - 28, y + 48, 86, 84, 24);
    ctx.fill();

    if (ap.accessory === 'lanyard') {
      ctx.strokeStyle = ap.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 48);
      ctx.lineTo(x + 15, y + 92);
      ctx.lineTo(x + 34, y + 48);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 6, y + 90, 18, 22);
    } else if (ap.accessory === 'gold_chain') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x + 15, y + 54, 18, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (ap.accessory === 'camera') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x - 2, y + 76, 34, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x + 15, y + 87, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neck & Head with soft skin shading
    const skinGrad = ctx.createRadialGradient(x + 10, y + 12, 4, x + 15, y + 18, 30);
    skinGrad.addColorStop(0, ap.skin);
    skinGrad.addColorStop(1, '#c68b59');
    ctx.fillStyle = ap.skin;
    ctx.fillRect(x + 5, y + 36, 20, 16);
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(x + 15, y + 18, 26, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = ap.hair;
    if (ap.hairStyle === 'perm') {
      for (let a = 0; a <= 6; a++) {
        ctx.beginPath();
        ctx.arc(x - 8 + a * 7.5, y - 4 + (a % 2) * 3, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ap.hairStyle === 'long' || ap.hairStyle === 'bob') {
      ctx.beginPath();
      ctx.arc(x + 15, y + 10, 29, Math.PI, 0);
      ctx.fill();
      const len = ap.hairStyle === 'long' ? 52 : 34;
      ctx.fillRect(x - 14, y + 10, 9, len);
      ctx.fillRect(x + 35, y + 10, 9, len);
    } else {
      ctx.beginPath();
      ctx.arc(x + 15, y + 10, 26, Math.PI * 1.05, -0.05);
      ctx.fill();
    }

    // Cute Ghibli Anime Eyes with Sparkling Catchlights!
    if (!blink) {
      for (const ex of [x + 4, x + 26]) {
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.ellipse(ex, y + 18, 4.2, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.3, y + 16, 1.8, 0, Math.PI * 2);
        ctx.arc(ex + 1.5, y + 20, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#374151';
      ctx.beginPath();
      ctx.arc(x + 4, y + 19, 4, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 26, y + 19, 4, Math.PI, 0);
      ctx.stroke();
    }

    // Rosy Ghibli Cheek Blush
    ctx.fillStyle = 'rgba(255, 138, 128, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x - 2, y + 24, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 32, y + 24, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    ctx.strokeStyle = trickCaught || patRatio < 0.35 ? '#b91c1c' : '#7c2d12';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (trickCaught || patRatio < 0.35) {
      ctx.arc(x + 15, y + 36, 7, Math.PI * 1.15, -0.15);
    } else {
      ctx.arc(x + 15, y + 29, 7, 0.2, Math.PI - 0.2);
    }
    ctx.stroke();

    // Distracted Phone vs Eagle-Eye Indicator
    if (order.eagleEye < 0.4) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x + 42, y + 66, 14, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 44, y + 69, 10, 15);
    } else if (order.eagleEye >= 0.7) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
      ctx.beginPath();
      ctx.roundRect(x + 42, y + 2, 26, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText('👀', x + 46, y + 16);
    }

    // Cute Floating Emotion Sparkles / Hearts when happy!
    if (this.happyBurstTimer > 0) {
      const lift = (45 - this.happyBurstTimer) * 0.5;
      ctx.fillStyle = '#f472b6';
      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.fillText('♥ ✨', x - 18, y - 10 - lift);
    } else if (patRatio > 0.65 && this.tick % 120 < 75) {
      const floatY = Math.sin(this.tick * 0.08) * 3;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.fillText('♪', x - 18, y - 6 + floatY);
    }

    ctx.restore();
  }
}
