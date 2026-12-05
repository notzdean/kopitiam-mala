import { sfx } from './audio';

export interface PlushieDef {
  id: string;
  name: string;
  emoji: string;
  reward: number;
  color: string;
  accent: string;
}

export const SG_PLUSHIES: PlushieDef[] = [
  { id: 'merlion', name: 'Merlion Plush', emoji: '🦁', reward: 6.0, color: '#f8fafc', accent: '#38bdf8' },
  { id: 'otter', name: 'Marina Otter', emoji: '🦦', reward: 5.5, color: '#a16207', accent: '#fde68a' },
  { id: 'crab', name: 'Chili Crab', emoji: '🦀', reward: 7.0, color: '#ef4444', accent: '#fca5a5' },
  { id: 'kopi', name: 'Kopi Cup', emoji: '☕', reward: 4.5, color: '#fef3c7', accent: '#78350f' },
  { id: 'kachang', name: 'Ice Kachang', emoji: '🍧', reward: 5.0, color: '#f472b6', accent: '#a7f3d0' },
  { id: 'onglai', name: 'Ong Lai', emoji: '🍍', reward: 8.0, color: '#facc15', accent: '#22c55e' },
  { id: 'kaya', name: 'Kaya Toast', emoji: '🥪', reward: 4.5, color: '#d97706', accent: '#fef08a' },
  { id: 'tissue', name: 'Chope Tissue', emoji: '🧻', reward: 4.0, color: '#ffffff', accent: '#ef4444' },
];

interface CabinetPlushie {
  def: PlushieDef;
  x: number;
  y: number;
  rot: number;
  grabbed: boolean;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

export class PasarMalamClawGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public readonly width = 800;
  public readonly height = 400;

  private clawX = 400;
  private targetClawX = 400;
  private clawY = 76;
  private clawOpen = 1; // 1 = wide open, 0 = closed
  private state: 'idle' | 'dropping' | 'closing' | 'lifting' | 'returning' | 'celebrating' = 'idle';
  private caughtPlushie: CabinetPlushie | null = null;
  private plushies: CabinetPlushie[] = [];
  private sparkles: Sparkle[] = [];
  private tick = 0;
  private nightMarketBg: HTMLImageElement;
  private plushieImages: Record<string, HTMLImageElement> = {};

  private onWin: (plushie: PlushieDef) => void;
  private onSpendPlay: () => boolean;
  private onStatus: (msg: string) => void;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onWin: (plushie: PlushieDef) => void;
      onSpendPlay: () => boolean;
      onStatus: (msg: string) => void;
    }
  ) {
    this.canvas = canvas;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.onWin = callbacks.onWin;
    this.onSpendPlay = callbacks.onSpendPlay;
    this.onStatus = callbacks.onStatus;

    this.nightMarketBg = new Image();
    this.nightMarketBg.src = '/art/claw/pasar-malam-bg.webp';
    for (const def of SG_PLUSHIES) {
      const img = new Image();
      img.src = `/art/plushies/${def.id}.webp`;
      this.plushieImages[def.id] = img;
    }

    this.refillPlushies();
  }

  public refillPlushies(): void {
    this.plushies = [];
    for (let i = 0; i < 10; i++) {
      const def = SG_PLUSHIES[i % SG_PLUSHIES.length];
      this.plushies.push({
        def,
        x: 205 + i * 56 + (i % 2) * 8,
        y: 324 + (i % 2) * 18,
        rot: ((i % 3) - 1) * 0.14,
        grabbed: false,
      });
    }
  }

  public steerNormalized(normX: number): void {
    if (this.state !== 'idle') return;
    const clamped = Math.max(0.22, Math.min(0.92, normX));
    this.targetClawX = clamped * this.width;
  }

  public moveBy(dx: number): void {
    if (this.state !== 'idle') return;
    this.targetClawX = Math.max(190, Math.min(735, this.targetClawX + dx));
  }

  public dropClaw(): void {
    if (this.state !== 'idle') return;
    if (!this.onSpendPlay()) {
      this.onStatus('Need $2.00 to play!');
      sfx.playAngryAuntie();
      return;
    }
    sfx.playScoop(2);
    this.state = 'dropping';
    this.clawOpen = 1;
    this.caughtPlushie = null;
    this.onStatus('Dropping claw...');
  }

  public updateAndRender(dt: number): void {
    this.tick++;
    const ctx = this.ctx;

    // Update Claw State Machine
    if (this.state === 'idle') {
      this.clawX += (this.targetClawX - this.clawX) * Math.min(1, dt * 12);
    } else if (this.state === 'dropping') {
      this.clawY += 230 * dt;
      if (this.clawY >= 294) {
        this.clawY = 294;
        this.state = 'closing';
        sfx.playScaleBeep();
      }
    } else if (this.state === 'closing') {
      this.clawOpen = Math.max(0.15, this.clawOpen - dt * 3.5);
      if (this.clawOpen <= 0.16) {
        // Find closest plushie within grab radius
        let best: CabinetPlushie | null = null;
        let bestDist = 44;
        for (const p of this.plushies) {
          const d = Math.hypot(p.x - this.clawX, p.y - (this.clawY + 26));
          if (d < bestDist) {
            bestDist = d;
            best = p;
          }
        }
        if (best) {
          // 85% catch success for fun arcade feel!
          if (Math.random() < 0.88) {
            best.grabbed = true;
            this.caughtPlushie = best;
            this.onStatus(`Grabbed ${best.def.emoji} ${best.def.name}!`);
          } else {
            this.onStatus('Alamak! Slipped away!');
          }
        } else {
          this.onStatus('Nothing there — aim closer!');
        }
        this.state = 'lifting';
      }
    } else if (this.state === 'lifting') {
      this.clawY -= 190 * dt;
      if (this.caughtPlushie) {
        this.caughtPlushie.x = this.clawX;
        this.caughtPlushie.y = this.clawY + 34;
      }
      if (this.clawY <= 78) {
        this.clawY = 78;
        if (this.caughtPlushie) {
          this.state = 'returning';
        } else {
          this.clawOpen = 1;
          this.state = 'idle';
        }
      }
    } else if (this.state === 'returning') {
      this.clawX += (95 - this.clawX) * Math.min(1, dt * 4.5);
      if (this.caughtPlushie) {
        this.caughtPlushie.x = this.clawX;
        this.caughtPlushie.y = this.clawY + 34;
      }
      if (Math.abs(this.clawX - 95) < 6) {
        this.clawX = 95;
        this.clawOpen = 1;
        const won = this.caughtPlushie!;
        this.plushies = this.plushies.filter((p) => p !== won);
        this.caughtPlushie = null;
        sfx.playCashRegister();
        this.spawnCelebration(95, 220, won.def.color);
        this.onWin(won.def);
        this.onStatus(`🎉 WON ${won.def.emoji} ${won.def.name} (+$${won.def.reward.toFixed(2)})!`);
        if (this.plushies.length <= 3) {
          this.refillPlushies();
        }
        this.state = 'idle';
        this.targetClawX = 400;
      }
    }

    // --- DRAW PASAR MALAM CABINET ---
    // Pro-Model Painted Pasar Malam Backdrop
    if (this.nightMarketBg.complete && this.nightMarketBg.naturalWidth > 0) {
      ctx.drawImage(this.nightMarketBg, 0, 0, this.width, this.height);
      ctx.fillStyle = 'rgba(15, 10, 26, 0.32)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, this.height);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(0.55, '#3b1d36');
      bg.addColorStop(1, '#1a121b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Swaying Fairy Lights / Lanterns
    for (let i = 0; i < 11; i++) {
      const lx = 40 + i * 72;
      const ly = 24 + Math.sin(this.tick * 0.05 + i) * 4;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
      glow.addColorStop(0, i % 2 === 0 ? 'rgba(253, 224, 71, 0.7)' : 'rgba(251, 113, 133, 0.65)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fda4af';
      ctx.beginPath();
      ctx.arc(lx, ly, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cabinet Outer Brushed Burgundy Steel & Brass Trim
    const cabGrad = ctx.createLinearGradient(24, 42, 776, 386);
    cabGrad.addColorStop(0, 'rgba(136, 19, 55, 0.92)');
    cabGrad.addColorStop(0.5, 'rgba(153, 27, 27, 0.94)');
    cabGrad.addColorStop(1, 'rgba(88, 12, 24, 0.95)');
    ctx.fillStyle = cabGrad;
    ctx.beginPath();
    ctx.roundRect(24, 42, 752, 344, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner Tempered Glass Display (depth over 4K night market photo)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(44, 62, 712, 304, 12);
    ctx.clip();
    if (this.nightMarketBg.complete && this.nightMarketBg.naturalWidth > 0) {
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.nightMarketBg, 44, 62, 712, 304);
      ctx.globalAlpha = 1;
    }
    const innerGrad = ctx.createLinearGradient(0, 62, 0, 365);
    innerGrad.addColorStop(0, 'rgba(12, 18, 28, 0.56)');
    innerGrad.addColorStop(1, 'rgba(8, 12, 18, 0.82)');
    ctx.fillStyle = innerGrad;
    ctx.fillRect(44, 62, 712, 304);
    ctx.restore();

    // Prize Drop Chute (Left side x=54..150)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(52, 240, 96, 124, 10);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(62, 256, 76, 98, 8);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText('PRIZE', 80, 232);

    // Plushie Bed
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(154, 340, 594, 24);

    // Draw Plushies inside Cabinet
    for (const p of this.plushies) {
      if (p.grabbed) continue;
      this.drawPlushie(ctx, p.x, p.y, p.rot, p.def);
    }

    // Overhead Steel Rail
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(50, 68, 700, 8);

    // Claw Trolley + Cable + Articulated Prongs
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(this.clawX - 20, 62, 40, 18, 6);
    ctx.fill();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.clawX, 78);
    ctx.lineTo(this.clawX, this.clawY);
    ctx.stroke();

    // Draw Caught Plushie in Claw
    if (this.caughtPlushie) {
      this.drawPlushie(ctx, this.caughtPlushie.x, this.caughtPlushie.y, 0, this.caughtPlushie.def);
    }

    // Claw Prongs
    const spread = 10 + this.clawOpen * 18;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.clawX, this.clawY);
    ctx.lineTo(this.clawX - spread, this.clawY + 18);
    ctx.lineTo(this.clawX - spread * 0.55, this.clawY + 34);
    ctx.moveTo(this.clawX, this.clawY);
    ctx.lineTo(this.clawX + spread, this.clawY + 18);
    ctx.lineTo(this.clawX + spread * 0.55, this.clawY + 34);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(this.clawX, this.clawY, 7, 0, Math.PI * 2);
    ctx.fill();

    // Target Aim Laser Line when idle
    if (this.state === 'idle') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.clawX, this.clawY + 28);
      ctx.lineTo(this.clawX, 338);
      ctx.stroke();
      ctx.restore();
    }

    // Glass Reflection Sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.moveTo(60, 64);
    ctx.lineTo(220, 64);
    ctx.lineTo(130, 364);
    ctx.lineTo(50, 364);
    ctx.closePath();
    ctx.fill();

    // Confetti Sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life++;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.15;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
      ctx.fill();
      if (s.life > 36) this.sparkles.splice(i, 1);
    }
  }

  private drawPlushie(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot: number,
    def: PlushieDef
  ): void {
    const img = this.plushieImages[def.id];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Subtle soft velvet floor shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(img, -30, -30, 60, 60);
    } else {
      const g = ctx.createRadialGradient(-6, -8, 4, 0, 0, 26);
      g.addColorStop(0, def.color);
      g.addColorStop(1, def.accent);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '24px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.emoji, 0, 1);
    }

    ctx.restore();
  }

  private spawnCelebration(x: number, y: number, color: string): void {
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4.5;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        color: i % 2 === 0 ? '#fde047' : color,
        life: 0,
      });
    }
  }
}
