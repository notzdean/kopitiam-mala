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
  return cached.complete && cached.naturalWidth > 0 ? cached : null;
}

export function getIngredientSpriteUrl(id: string): string {
  return `/art/ingredients/${id}.webp`;
}

export function _legacyCanvasIngredientFallback(id: string): string {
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
  private locationBgs: Record<string, HTMLImageElement> = {};
  private customerImgs: Record<string, HTMLImageElement> = {};
  private bowlImg: HTMLImageElement;
  private wokImg: HTMLImageElement;
  private tissueImg: HTMLImageElement;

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
    this.bowlImg = new Image();
    this.bowlImg.src = '/art/props/bowl.webp';
    this.wokImg = new Image();
    this.wokImg.src = '/art/props/wok.webp';
    this.tissueImg = new Image();
    this.tissueImg.src = '/art/props/chope_tissue.webp';
    for (const loc of ['bedok', 'chinatown', 'laupasat']) {
      const img = new Image();
      img.src = `/art/locations/${loc}.webp`;
      this.locationBgs[loc] = img;
    }
    for (const arch of ['nsf', 'auntie', 'cbd_ol', 'supper_kaki', 'gym_bro', 'food_critic']) {
      const img = new Image();
      img.src = `/art/customers/${arch}.webp`;
      this.customerImgs[arch] = img;
    }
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

    // 1. 4K DSLR Location Photography Backdrop (with soft vignette depth)
    const activeLocBg = this.locationBgs[state.location.id];
    const bgToDraw =
      activeLocBg && activeLocBg.complete && activeLocBg.naturalWidth > 0 ? activeLocBg : this.ghibliBg;
    if (bgToDraw.complete && bgToDraw.naturalWidth > 0) {
      ctx.drawImage(bgToDraw, 0, 0, this.width, 255);
      const glaze = ctx.createLinearGradient(0, 0, 0, 255);
      glaze.addColorStop(0, 'rgba(10, 12, 18, 0.24)');
      glaze.addColorStop(0.75, 'rgba(10, 12, 18, 0.08)');
      glaze.addColorStop(1, 'rgba(12, 10, 10, 0.42)');
      ctx.fillStyle = glaze;
      ctx.fillRect(0, 0, this.width, 255);
    } else {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 255);
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, this.width, 255);
    }

    // 2. Interactive Hawker Table Chope / Dining Pins
    for (const tc of this.tableCoords) {
      this.drawTable(ctx, tc.x, tc.y, state.tables[tc.id]);
    }

    // 3. Sleek Hawker Stall Signboard & Photorealistic PoV Customer
    const signGrad = ctx.createLinearGradient(610, 32, 950, 74);
    signGrad.addColorStop(0, 'rgba(127, 29, 29, 0.92)');
    signGrad.addColorStop(0.5, 'rgba(185, 28, 28, 0.92)');
    signGrad.addColorStop(1, 'rgba(127, 29, 29, 0.92)');
    ctx.fillStyle = signGrad;
    ctx.beginPath();
    ctx.roundRect(610, 34, 340, 42, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 17px Inter, sans-serif';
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

    if (state.currentOrder) {
      this.drawPovCustomer(ctx, 495, 102, state.currentOrder, state.trickCaught);
    }

    // 4. FOREGROUND STAINLESS-STEEL & WALNUT HAWKER COUNTER
    const counterGrad = ctx.createLinearGradient(0, 244, 0, 340);
    counterGrad.addColorStop(0, '#57534e');
    counterGrad.addColorStop(0.06, '#3f3b37');
    counterGrad.addColorStop(0.45, '#292524');
    counterGrad.addColorStop(1, '#141210');
    ctx.fillStyle = counterGrad;
    ctx.fillRect(0, 244, this.width, 96);
    // Stainless steel front lip specular highlight
    const lipGrad = ctx.createLinearGradient(0, 243, this.width, 247);
    lipGrad.addColorStop(0, 'rgba(226, 232, 240, 0.15)');
    lipGrad.addColorStop(0.5, 'rgba(248, 250, 252, 0.55)');
    lipGrad.addColorStop(1, 'rgba(226, 232, 240, 0.15)');
    ctx.fillStyle = lipGrad;
    ctx.fillRect(0, 243, this.width, 4);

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

  private drawPovRedBasket(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scoopIds: string[],
    base: BaseType,
    spice: SpiceLevel
  ): void {
    // Ground contact shadow on counter
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 36, 76, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Photorealistic Melamine Bowl Base
    if (this.bowlImg.complete && this.bowlImg.naturalWidth > 0) {
      ctx.drawImage(this.bowlImg, cx - 80, cy - 34, 160, 88);
    } else {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 68, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Simmering Sauce/Broth Surface + Macro-Photographed Ingredients Inside
    const brothGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy - 8, 56);
    if (base === 'collagen') {
      brothGrad.addColorStop(0, 'rgba(255, 251, 235, 0.85)');
      brothGrad.addColorStop(1, 'rgba(217, 119, 6, 0.72)');
    } else if (base === 'tomato') {
      brothGrad.addColorStop(0, 'rgba(251, 113, 133, 0.85)');
      brothGrad.addColorStop(1, 'rgba(136, 19, 55, 0.75)');
    } else if (base === 'mala_soup') {
      brothGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
      brothGrad.addColorStop(1, 'rgba(69, 10, 10, 0.8)');
    } else {
      brothGrad.addColorStop(0, spice === 'dala' ? 'rgba(220, 38, 38, 0.78)' : 'rgba(234, 88, 12, 0.72)');
      brothGrad.addColorStop(1, 'rgba(69, 10, 10, 0.75)');
    }
    if (scoopIds.length > 0) {
      ctx.fillStyle = brothGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 10, 56, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const count = Math.min(12, scoopIds.length);
    for (let i = 0; i < count; i++) {
      const img = getIngredientImage(scoopIds[i]);
      if (!img) continue;
      const ix = cx - 36 + ((i * 21) % 72);
      const iy = cy - 14 - Math.floor(i / 4) * 7;
      ctx.drawImage(img, ix - 15, iy - 15, 30, 30);
    }

    if (scoopIds.length === 0) {
      ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
      ctx.font = '700 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DROP ITEMS IN BOWL', cx, cy + 4);
      ctx.textAlign = 'left';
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
      for (let fx = cx - 54; fx <= cx + 54; fx += 14) {
        const fH = 24 + Math.sin(this.tick * 0.45 + fx) * 10;
        const fg = ctx.createRadialGradient(fx, cy + 20, 2, fx, cy + 16, fH);
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.85)');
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
          size: 26,
          rot: Math.random() * Math.PI,
          vrot: 0.18,
        });
      }
    }

    if (this.wokImg.complete && this.wokImg.naturalWidth > 0) {
      ctx.drawImage(this.wokImg, cx - 96, cy - 42, 200, 102);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 72, 26, 0, 0, Math.PI);
      ctx.fill();
    }

    const sauceGrad = ctx.createRadialGradient(cx - 12, cy - 8, 4, cx, cy - 6, 54);
    if (base === 'collagen') {
      sauceGrad.addColorStop(0, 'rgba(255, 251, 235, 0.85)');
      sauceGrad.addColorStop(1, 'rgba(217, 119, 6, 0.65)');
    } else if (base === 'tomato') {
      sauceGrad.addColorStop(0, 'rgba(251, 113, 133, 0.85)');
      sauceGrad.addColorStop(1, 'rgba(159, 18, 57, 0.7)');
    } else if (spice === 'dala') {
      sauceGrad.addColorStop(0, 'rgba(239, 68, 68, 0.88)');
      sauceGrad.addColorStop(1, 'rgba(69, 10, 10, 0.82)');
    } else {
      sauceGrad.addColorStop(0, 'rgba(251, 146, 60, 0.85)');
      sauceGrad.addColorStop(1, 'rgba(124, 45, 18, 0.78)');
    }
    ctx.fillStyle = sauceGrad;
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 6, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTable(ctx: CanvasRenderingContext2D, x: number, y: number, table: KopitiamTable): void {
    // Sleek minimal glassmorphic Table Reservation Chip over realistic photo background (zero cartoon stick figures)
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.strokeStyle =
      table.status === 'need_chope'
        ? '#ef4444'
        : table.status === 'choped'
        ? '#4ade80'
        : table.status === 'dirty'
        ? '#facc15'
        : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x - 38, y - 10, 76, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    if (table.status === 'choped') {
      if (this.tissueImg.complete && this.tissueImg.naturalWidth > 0) {
        ctx.drawImage(this.tissueImg, x - 34, y - 6, 20, 20);
        ctx.fillStyle = '#4ade80';
        ctx.fillText('CHOPED', x + 9, y + 8);
      } else {
        ctx.fillStyle = '#4ade80';
        ctx.fillText('✓ CHOPED', x, y + 8);
      }
    } else if (table.status === 'need_chope') {
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`🧻 CHOPE T${table.id + 1}`, x, y + 8);
    } else if (table.status === 'eating') {
      ctx.fillStyle = '#93c5fd';
      ctx.fillText(`🍲 T${table.id + 1} BUSY`, x, y + 8);
    } else if (table.status === 'dirty') {
      ctx.fillStyle = '#fde047';
      ctx.fillText(`🧹 CLEAR T${table.id + 1}`, x, y + 8);
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`T${table.id + 1} OPEN`, x, y + 8);
    }
    ctx.restore();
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
    const bob = Math.sin(this.tick * (patRatio < 0.35 ? 0.25 : 0.1)) * 2.2;

    ctx.save();
    ctx.translate(0, bob);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;

    const custImg = this.customerImgs[order.archetype];
    if (custImg && custImg.complete && custImg.naturalWidth > 0) {
      ctx.drawImage(custImg, x - 56, y - 6, 146, 146);
    } else {
      ctx.fillStyle = ap.shirt;
      ctx.beginPath();
      ctx.roundRect(x - 28, y + 48, 86, 84, 24);
      ctx.fill();
    }

    // Subtle Glass Alert Indicator Badge
    if (order.eagleEye >= 0.7 || trickCaught) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
      ctx.beginPath();
      ctx.roundRect(x + 48, y + 8, 56, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.fillText('WATCHING', x + 52, y + 23);
    }
    ctx.restore();
  }
}
