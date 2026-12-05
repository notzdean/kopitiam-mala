import { FaceLandmarker, FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export interface HandControlCallbacks {
  onWokWave: () => void;
  onThumbsUp: () => void;
  onHeadTilt: (dir: 'prev' | 'next') => void;
  onHandMove?: (normX: number) => void;
  onStatusChange: (active: boolean, label: string) => void;
}

export class HandGestureController {
  private callbacks: HandControlCallbacks;
  private active = false;
  private stream: MediaStream | null = null;
  private landmarker: HandLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private rafId = 0;

  private containerEl: HTMLElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;
  private cursorEl: HTMLElement | null = null;

  // Smoothed cursor state
  private curX = window.innerWidth * 0.5;
  private curY = window.innerHeight * 0.5;
  private isPinching = false;
  private pinchDownTarget: HTMLElement | null = null;
  private pinchStartX = 0;
  private pinchStartY = 0;

  // Gesture cooldowns
  private lastXForWave = 0.5;
  private waveEnergy = 0;
  private lastWaveTrigger = 0;
  private thumbsUpFrames = 0;
  private lastThumbsTrigger = 0;
  private prevTwoHandY = 0.5;
  private lastFaceCheck = 0;
  private lastTiltTrigger = 0;
  private prevNoseY = 0.5;
  private lastNodTrigger = 0;

  constructor(callbacks: HandControlCallbacks) {
    this.callbacks = callbacks;
  }

  public isActive(): boolean {
    return this.active;
  }

  public async toggle(): Promise<boolean> {
    if (this.active) {
      this.stop();
      return false;
    }
    await this.start();
    return this.active;
  }

  public async start(): Promise<void> {
    if (this.active) return;
    this.callbacks.onStatusChange(false, 'Loading Hand AI...');

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false,
      });

      this.mountOverlay();
      if (this.videoEl) {
        this.videoEl.srcObject = this.stream;
        await this.videoEl.play();
      }

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'
      );
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });

      this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
      });

      this.active = true;
      this.callbacks.onStatusChange(true, '🖐️ Hand Mode ON');
      this.loop();
    } catch {
      this.stop();
      this.callbacks.onStatusChange(false, 'Camera needed for Hand Mode');
    }
  }

  public stop(): void {
    this.active = false;
    cancelAnimationFrame(this.rafId);
    if (this.isPinching) {
      this.dispatchPointer('pointerup', this.curX, this.curY);
      this.isPinching = false;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.landmarker?.close();
    this.landmarker = null;
    this.faceLandmarker?.close();
    this.faceLandmarker = null;
    this.containerEl?.remove();
    this.containerEl = null;
    this.cursorEl?.remove();
    this.cursorEl = null;
    this.callbacks.onStatusChange(false, '🖐️ Hand Mode');
  }

  private mountOverlay(): void {
    const box = document.createElement('div');
    box.className = 'hand-hud-box';
    box.innerHTML = `
      <div class="hand-hud-title">🖐️ Pinch • 💪 2-Hand Flip • 🙂 Tilt/Nod</div>
      <div class="hand-hud-view">
        <video playsinline muted autoplay></video>
        <canvas width="180" height="135"></canvas>
      </div>
      <div class="hand-hud-gesture" id="hand-gesture-label">Show hand to camera</div>
    `;
    document.body.appendChild(box);
    this.containerEl = box;
    this.videoEl = box.querySelector('video');
    this.previewCanvas = box.querySelector('canvas');

    const cursor = document.createElement('div');
    cursor.className = 'hand-virtual-cursor';
    cursor.innerHTML = `<span>☝️</span>`;
    document.body.appendChild(cursor);
    this.cursorEl = cursor;
  }

  private loop = (): void => {
    if (!this.active) return;
    this.rafId = requestAnimationFrame(this.loop);

    const video = this.videoEl;
    const canvas = this.previewCanvas;
    if (!video || !canvas || video.readyState < 2 || !this.landmarker) return;

    const now = performance.now();
    const res = this.landmarker.detectForVideo(video, now);
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const hand = res.landmarks?.[0];
    const hand2 = res.landmarks?.[1];
    const labelEl = document.getElementById('hand-gesture-label');

    // Head Tilt Station Switch & Nod Confirm via FaceLandmarker (every 120ms)
    if (this.faceLandmarker && now - this.lastFaceCheck > 120) {
      this.lastFaceCheck = now;
      const faceRes = this.faceLandmarker.detectForVideo(video, now);
      const face = faceRes.faceLandmarks?.[0];
      if (face && face.length > 263) {
        const leftEye = face[33];
        const rightEye = face[263];
        const roll = rightEye.y - leftEye.y;
        if (roll > 0.045 && now - this.lastTiltTrigger > 1400) {
          this.lastTiltTrigger = now;
          if (labelEl) labelEl.textContent = '🙂 TILT ➔ NEXT';
          this.callbacks.onHeadTilt('next');
        } else if (roll < -0.045 && now - this.lastTiltTrigger > 1400) {
          this.lastTiltTrigger = now;
          if (labelEl) labelEl.textContent = '🙂 TILT ⬅ PREV';
          this.callbacks.onHeadTilt('prev');
        }

        const noseY = face[1].y;
        if (noseY - this.prevNoseY > 0.038 && now - this.lastNodTrigger > 1800) {
          this.lastNodTrigger = now;
          if (labelEl) labelEl.textContent = '🙂 NOD CONFIRM!';
          this.callbacks.onThumbsUp();
        }
        this.prevNoseY = noseY;
      }
    }

    // Two-Handed Wok Flip Detection
    if (hand && hand2) {
      const avgY = (hand[0].y + hand2[0].y) / 2;
      if (this.prevTwoHandY - avgY > 0.055 && now - this.lastWaveTrigger > 700) {
        this.lastWaveTrigger = now;
        this.prevTwoHandY = avgY;
        if (labelEl) labelEl.textContent = '💪 2-HAND WOK FLIP!';
        this.callbacks.onWokWave();
      } else {
        this.prevTwoHandY = avgY;
      }
    }

    if (!hand || hand.length < 21) {
      if (this.isPinching) {
        this.dispatchPointer('pointerup', this.curX, this.curY);
        this.isPinching = false;
      }
      if (labelEl) labelEl.textContent = 'Show hand to camera';
      if (this.cursorEl) this.cursorEl.style.opacity = '0.25';
      return;
    }

    if (this.cursorEl) this.cursorEl.style.opacity = '1';

    // Draw mirrored green skeleton on mini preview
    ctx.fillStyle = '#4ade80';
    for (const lm of hand) {
      const px = (1 - lm.x) * canvas.width;
      const py = lm.y * canvas.height;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth index fingertip mapping (mirrored X)
    const indexTip = hand[8];
    const thumbTip = hand[4];
    const targetX = Math.max(8, Math.min(window.innerWidth - 8, (1 - indexTip.x) * window.innerWidth));
    const targetY = Math.max(8, Math.min(window.innerHeight - 8, indexTip.y * window.innerHeight));
    this.curX += (targetX - this.curX) * 0.42;
    this.curY += (targetY - this.curY) * 0.42;
    this.callbacks.onHandMove?.(1 - indexTip.x);

    if (this.cursorEl) {
      this.cursorEl.style.left = `${this.curX}px`;
      this.cursorEl.style.top = `${this.curY}px`;
    }

    // 1. Pinch Detection (Thumb tip <-> Index tip)
    const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
    const pinchedNow = pinchDist < 0.06;

    if (pinchedNow && !this.isPinching) {
      this.isPinching = true;
      this.pinchStartX = this.curX;
      this.pinchStartY = this.curY;
      this.cursorEl?.classList.add('pinched');
      if (this.cursorEl) this.cursorEl.innerHTML = `<span>🤏</span>`;
      this.dispatchPointer('pointerdown', this.curX, this.curY);
    } else if (pinchedNow && this.isPinching) {
      this.dispatchPointer('pointermove', this.curX, this.curY);
    } else if (!pinchedNow && this.isPinching) {
      this.isPinching = false;
      this.cursorEl?.classList.remove('pinched');
      if (this.cursorEl) this.cursorEl.innerHTML = `<span>☝️</span>`;
      this.dispatchPointer('pointerup', this.curX, this.curY);
    } else {
      this.dispatchPointer('pointermove', this.curX, this.curY);
    }

    // 2. Wok Wave Detection (rapid horizontal motion)
    const dx = Math.abs((1 - hand[9].x) - this.lastXForWave);
    this.lastXForWave = 1 - hand[9].x;
    this.waveEnergy = this.waveEnergy * 0.8 + dx * 2.2;
    if (this.waveEnergy > 0.14 && now - this.lastWaveTrigger > 650) {
      this.lastWaveTrigger = now;
      if (labelEl) labelEl.textContent = '👋 WOK TOSS!';
      this.callbacks.onWokWave();
      return;
    }

    // 3. Thumbs Up Detection (Thumb tip clearly above MCP & other fingers curled)
    const thumbUp = thumbTip.y < hand[3].y - 0.04 && thumbTip.y < hand[5].y - 0.05;
    const othersCurled = hand[8].y > hand[6].y && hand[12].y > hand[10].y && hand[16].y > hand[14].y;
    if (thumbUp && othersCurled && !pinchedNow) {
      this.thumbsUpFrames++;
      if (this.thumbsUpFrames >= 6 && now - this.lastThumbsTrigger > 2200) {
        this.thumbsUpFrames = 0;
        this.lastThumbsTrigger = now;
        if (labelEl) labelEl.textContent = '👍 CONFIRMED!';
        this.callbacks.onThumbsUp();
        return;
      }
    } else {
      this.thumbsUpFrames = 0;
    }

    if (labelEl) {
      labelEl.textContent = this.isPinching ? '🤏 Pinching / Dragging' : '☝️ Pointing';
    }
  };

  private dispatchPointer(type: 'pointerdown' | 'pointermove' | 'pointerup', x: number, y: number): void {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    if (type === 'pointerdown') {
      this.pinchDownTarget = el;
    }

    const evt = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: this.isPinching ? 1 : 0,
      pointerId: 99,
      pointerType: 'mouse',
    });

    if (type === 'pointermove' || type === 'pointerup') {
      window.dispatchEvent(evt);
    }
    if (el) {
      el.dispatchEvent(evt);
      // Trigger click on quick pinch-release over buttons
      if (
        type === 'pointerup' &&
        Math.hypot(x - this.pinchStartX, y - this.pinchStartY) < 18 &&
        this.pinchDownTarget
      ) {
        const clickable = this.pinchDownTarget.closest('button, .tray-card, .trick-card, .choice-btn, .drink-btn, .bowl-sprite-chip') as HTMLElement | null;
        if (clickable && !clickable.classList.contains('tray-card')) {
          clickable.click();
        }
      }
    }
    if (type === 'pointerup') {
      this.pinchDownTarget = null;
    }
  }
}
