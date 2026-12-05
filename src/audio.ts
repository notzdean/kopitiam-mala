// Modern Hawker WebAudio SFX + Gemini Lyria 3 & Gemini 3.8 TTS Engine

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public bgmPlaying = false;
  private bgmAudio: HTMLAudioElement | null = null;
  private activeVibe: 'mala' | 'photobooth' | 'claw' = 'mala';
  private customTrackUrls: Record<string, string> = {};
  private activeVoice: HTMLAudioElement | null = null;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBgmTrack();
      this.stopVoice();
    } else if (this.bgmPlaying) {
      this.startBgmLoop();
    }
    return this.muted;
  }

  public toggleBgm(): boolean {
    this.bgmPlaying = !this.bgmPlaying;
    if (this.bgmPlaying && !this.muted) {
      this.startBgmLoop();
    } else {
      this.stopBgmTrack();
    }
    return this.bgmPlaying;
  }

  public setActivityTrack(vibe: 'mala' | 'photobooth' | 'claw'): void {
    const prev = this.activeVibe;
    this.activeVibe = vibe;
    if (this.bgmPlaying && !this.muted && prev !== vibe) {
      this.startBgmLoop();
    }
  }

  public async remixLyriaTrack(vibe: 'mala' | 'photobooth' | 'claw' = this.activeVibe): Promise<boolean> {
    try {
      const res = await fetch('/api/lyria-bgm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vibe }),
      });
      const data = await res.json();
      if (!data?.audioDataUrl) return false;
      this.customTrackUrls[vibe] = data.audioDataUrl;
      this.activeVibe = vibe;
      this.bgmPlaying = true;
      if (!this.muted) this.startBgmLoop();
      return true;
    } catch {
      return false;
    }
  }

  public playVoiceDataUrl(dataUrl: string): void {
    if (this.muted || !dataUrl) return;
    this.stopVoice();
    const audio = new Audio(dataUrl);
    audio.volume = 0.92;
    this.activeVoice = audio;
    audio.play().catch(() => {});
  }

  public stopVoice(): void {
    if (this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice = null;
    }
  }

  private getTrackSrc(): string {
    if (this.customTrackUrls[this.activeVibe]) return this.customTrackUrls[this.activeVibe];
    return this.activeVibe === 'mala'
      ? '/art/audio/kopitiam-chill.mp3'
      : '/art/audio/pasar-malam-neon.mp3';
  }

  private startBgmLoop(): void {
    this.stopBgmTrack();
    const src = this.getTrackSrc();
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.28;
    this.bgmAudio = audio;
    audio.play().catch(() => {});
  }

  private stopBgmTrack(): void {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
  }

  public playScoop(pitchStep = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 340 + pitchStep * 35;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.6, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playRemove(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playScaleBeep(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.setValueAtTime(1318.5, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSneakyWater(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [280, 350, 440].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.3, now + i * 0.05 + 0.06);
      gain.gain.setValueAtTime(0.1, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.08);
    });
  }

  public playWokSizzle(duration = 0.55): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);

    // Metallic wok spatula clang!
    const clang = ctx.createOscillator();
    const cGain = ctx.createGain();
    clang.type = 'square';
    clang.frequency.setValueAtTime(920, now + 0.04);
    clang.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    cGain.gain.setValueAtTime(0.08, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    clang.connect(cGain);
    cGain.connect(ctx.destination);
    clang.start(now + 0.04);
    clang.stop(now + 0.16);
  }

  public playCashRegister(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  public playAngryAuntie(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 185, 145].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.1, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.15);
    });
  }

  public playTissueSlap(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const sfx = new SoundEngine();
