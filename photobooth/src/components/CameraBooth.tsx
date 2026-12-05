import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  FlipHorizontal,
  ImagePlus,
  RefreshCw,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  ArrowRight,
  SwitchCamera,
  Hand,
  Mic,
  MicOff,
  Smile,
  Wand2,
} from 'lucide-react';
import { FaceLandmarker, FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { FILTER_PRESETS } from '../data/filters';
import { getStickerImageUrl } from '../data/stickers';
import { CapturedShot, CameraAdjustments, FilterPreset, StickerDefinition, StripLayoutSpec } from '../types/photobooth';
import { buildEffectiveCssFilter } from '../utils/canvasRenderer';
import { generateDemoShots } from '../utils/demoPoses';
import { recordMicClip, stickerfyFromImageDataUrl, VoiceStudioRequest, VoiceStudioResult } from '../utils/stickerfyClient';
import { playCountdownBeep, playShutterSound } from '../utils/soundEffects';

interface CameraBoothProps {
  layout: StripLayoutSpec;
  selectedFilter: FilterPreset;
  onSelectFilter: (f: FilterPreset) => void;
  adjustments: CameraAdjustments;
  onResetAdjustments: () => void;
  shots: (CapturedShot | undefined)[];
  onUpdateShots: (shots: (CapturedShot | undefined)[]) => void;
  showDateStamp: boolean;
  onToggleDateStamp: () => void;
  lens05xVignette: boolean;
  onToggleLens05x: () => void;
  customStickers: StickerDefinition[];
  onAddScannedSticker: (sticker: StickerDefinition) => void;
  onVoiceStudioCommand: (
    req: Omit<VoiceStudioRequest, 'currentFilter' | 'currentFrame' | 'currentBrightness'>
  ) => Promise<VoiceStudioResult>;
  onProceedToStudio: () => void;
}

export const CameraBooth: React.FC<CameraBoothProps> = ({
  layout,
  selectedFilter,
  onSelectFilter,
  adjustments,
  onResetAdjustments,
  shots,
  onUpdateShots,
  showDateStamp,
  onToggleDateStamp,
  lens05xVignette,
  onToggleLens05x,
  customStickers,
  onAddScannedSticker,
  onVoiceStudioCommand,
  onProceedToStudio,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const itemFileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [timerSeconds, setTimerSeconds] = useState<3 | 5 | 10>(3);
  const [soundOn, setSoundOn] = useState(true);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeTargetSlot, setActiveTargetSlot] = useState<number | null>(null);
  const [isAutoShooting, setIsAutoShooting] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [uploadSlotIndex, setUploadSlotIndex] = useState<number | null>(null);

  // Hands-free Auto-Capture: V-Sign + Air-Swipe (HandLandmarker), Smile (FaceLandmarker), "Cheers!" (Voice)
  const [vSignEnabled, setVSignEnabled] = useState(true);
  const [smileEnabled, setSmileEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceStickerMode, setVoiceStickerMode] = useState(false);
  const [voiceAgentBusy, setVoiceAgentBusy] = useState(false);
  const voiceAgentBusyRef = useRef(false);
  voiceAgentBusyRef.current = voiceAgentBusy;
  const voiceCooldownUntilRef = useRef(0);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceCommandInput, setVoiceCommandInput] = useState('');
  const [voiceAgentStatus, setVoiceAgentStatus] = useState<{ transcript?: string; reply?: string } | null>(null);
  const [itemScanEnabled, setItemScanEnabled] = useState(true);
  const [scanProgress, setScanProgress] = useState(0);
  const [stickerBusy, setStickerBusy] = useState(false);
  const stickerBusyRef = useRef(false);
  stickerBusyRef.current = stickerBusy;
  const lastStickerScanAtRef = useRef(0);
  const [triggerBanner, setTriggerBanner] = useState<string | null>(null);
  const [handModelReady, setHandModelReady] = useState(false);
  const lastSnapAtRef = useRef<number>(0);
  const isShootingRef = useRef(false);
  isShootingRef.current = isAutoShooting;
  const selectedFilterRef = useRef(selectedFilter);
  selectedFilterRef.current = selectedFilter;

  const shotsRef = useRef(shots);
  shotsRef.current = shots;

  const startCamera = useCallback(async (facing: 'user' | 'environment') => {
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraReady(false);
      setCameraError('Camera API unavailable in this browser. Use Demo Poses or Upload Photos!');
      return;
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch {
      setCameraReady(false);
      setCameraError(
        'No webcam detected or camera permission declined — try Demo Poses or upload photos below!'
      );
    }
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode, startCamera]);

  const grabVideoFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 720;
    const ctx = canvas.getContext('2d')!;

    const vRatio = video.videoWidth / video.videoHeight;
    const targetRatio = canvas.width / canvas.height;
    let sx = 0;
    let sy = 0;
    let sw = video.videoWidth;
    let sh = video.videoHeight;

    if (vRatio > targetRatio) {
      sw = video.videoHeight * targetRatio;
      sx = (video.videoWidth - sw) / 2;
    } else {
      sh = video.videoWidth / targetRatio;
      sy = (video.videoHeight - sh) / 2;
    }

    ctx.save();
    if (mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    return canvas.toDataURL('image/jpeg', 0.92);
  }, [mirrored]);

  const processStickerfyDataUrl = useCallback(
    async (rawDataUrl: string) => {
      if (stickerBusyRef.current) return;
      stickerBusyRef.current = true;
      setStickerBusy(true);
      setScanProgress(0);
      lastStickerScanAtRef.current = Date.now();
      if (soundOn) playShutterSound();
      setFlashActive(true);
      setTimeout(() => setFlashActive(false), 320);
      setTriggerBanner('🍌 Nano Banana sticker-fying item...');

      try {
        const sticker = await stickerfyFromImageDataUrl(rawDataUrl);
        onAddScannedSticker(sticker);
        setTriggerBanner(`✨ Sticker "${sticker.name}" added to frame!`);
        setTimeout(() => setTriggerBanner(null), 2600);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not sticker-fy item';
        setTriggerBanner(`⚠️ ${msg}`);
        setTimeout(() => setTriggerBanner(null), 2400);
      } finally {
        stickerBusyRef.current = false;
        setStickerBusy(false);
      }
    },
    [onAddScannedSticker, soundOn]
  );

  const handleManualScanItem = useCallback(() => {
    const raw = grabVideoFrame();
    if (!raw) return;
    void processStickerfyDataUrl(raw);
  }, [grabVideoFrame, processStickerfyDataUrl]);

  const handleItemFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 720;
        c.height = Math.max(400, Math.round((img.height / img.width) * 720));
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        void processStickerfyDataUrl(c.toDataURL('image/jpeg', 0.9));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Auto Item Hold-Up Scanner: detects when a physical object is brought close to camera center & held steady!
  useEffect(() => {
    if (!itemScanEnabled || !cameraReady) {
      setScanProgress(0);
      return;
    }

    const roiCanvas = document.createElement('canvas');
    roiCanvas.width = 48;
    roiCanvas.height = 48;
    const roiCtx = roiCanvas.getContext('2d', { willReadFrequently: true })!;

    let baseline: Uint8ClampedArray | null = null;
    let prev: Uint8ClampedArray | null = null;
    let steadyCount = 0;

    const timer = setInterval(() => {
      const video = videoRef.current;
      if (
        !video ||
        video.readyState < 2 ||
        isShootingRef.current ||
        stickerBusyRef.current ||
        Date.now() - lastStickerScanAtRef.current < 10000
      ) {
        steadyCount = 0;
        setScanProgress(0);
        return;
      }

      // Sample center 36% crop where users hold items up to the lens
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const cropSize = Math.min(vw, vh) * 0.36;
      const sx = (vw - cropSize) / 2;
      const sy = (vh - cropSize) / 2;
      roiCtx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, 48, 48);
      const cur = roiCtx.getImageData(0, 0, 48, 48).data;

      if (!baseline) {
        baseline = new Uint8ClampedArray(cur);
        prev = new Uint8ClampedArray(cur);
        return;
      }

      let baseDiff = 0;
      let moveDiff = 0;
      const totalPx = 48 * 48;
      for (let i = 0; i < cur.length; i += 4) {
        baseDiff +=
          (Math.abs(cur[i] - baseline[i]) +
            Math.abs(cur[i + 1] - baseline[i + 1]) +
            Math.abs(cur[i + 2] - baseline[i + 2])) /
          3;
        if (prev) {
          moveDiff +=
            (Math.abs(cur[i] - prev[i]) +
              Math.abs(cur[i + 1] - prev[i + 1]) +
              Math.abs(cur[i + 2] - prev[i + 2])) /
            3;
        }
      }
      baseDiff /= totalPx;
      moveDiff /= totalPx;

      // Update slow baseline when idle so lighting drift doesn't trigger false scans
      if (baseDiff < 18) {
        for (let i = 0; i < baseline.length; i += 4) {
          baseline[i] = Math.round(baseline[i] * 0.85 + cur[i] * 0.15);
          baseline[i + 1] = Math.round(baseline[i + 1] * 0.85 + cur[i + 1] * 0.15);
          baseline[i + 2] = Math.round(baseline[i + 2] * 0.85 + cur[i + 2] * 0.15);
        }
        steadyCount = 0;
        setScanProgress(0);
      } else if (baseDiff > 24 && moveDiff < 15) {
        // Object held in front of lens & held steady!
        steadyCount++;
        const pct = Math.min(100, steadyCount * 25);
        setScanProgress(pct);
        if (steadyCount >= 4) {
          steadyCount = 0;
          baseline = null;
          setScanProgress(0);
          const raw = grabVideoFrame();
          if (raw) void processStickerfyDataUrl(raw);
        }
      } else {
        steadyCount = Math.max(0, steadyCount - 1);
        setScanProgress(Math.min(100, steadyCount * 25));
      }

      prev = new Uint8ClampedArray(cur);
    }, 300);

    return () => clearInterval(timer);
  }, [itemScanEnabled, cameraReady, grabVideoFrame, processStickerfyDataUrl]);

  const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

  const captureSingleSlotWithCountdown = useCallback(
    async (slotIndex: number): Promise<boolean> => {
      setActiveTargetSlot(slotIndex);

      // Count down to 1
      for (let sec: number = timerSeconds; sec >= 1; sec--) {
        setCountdown(sec);
        if (soundOn) playCountdownBeep(sec === 1);
        if (sec > 1) {
          await sleep(1000);
        } else {
          // During final second, grab 3 pre-shutter burst frames for Live Strip GIF!
          const burst: string[] = [];
          await sleep(340);
          const f1 = grabVideoFrame();
          if (f1) burst.push(f1);
          await sleep(220);
          const f2 = grabVideoFrame();
          if (f2) burst.push(f2);
          await sleep(220);
          const f3 = grabVideoFrame();
          if (f3) burst.push(f3);
          await sleep(220);

          const primary = grabVideoFrame();
          setCountdown(null);
          if (!primary) return false;

          if (soundOn) playShutterSound();
          setFlashActive(true);
          setTimeout(() => setFlashActive(false), 380);

          burst.push(primary);
          const next = [...shotsRef.current];
          next[slotIndex] = {
            id: `shot-${Date.now()}-${slotIndex}`,
            primaryDataUrl: primary,
            burstDataUrls: burst,
            timestamp: Date.now(),
          };
          onUpdateShots(next);
          return true;
        }
      }
      return false;
    },
    [grabVideoFrame, onUpdateShots, soundOn, timerSeconds]
  );

  const triggerHandsFreeSnap = useCallback(
    async (reasonLabel: string) => {
      const now = Date.now();
      if (isShootingRef.current || now - lastSnapAtRef.current < 2600) return;
      lastSnapAtRef.current = now;

      let targetSlot = shotsRef.current.findIndex((s) => !s);
      if (targetSlot < 0) targetSlot = 0;

      setTriggerBanner(reasonLabel);
      setIsAutoShooting(true);
      setActiveTargetSlot(targetSlot);

      // Quick 1-second burst snap so the pose is captured cleanly!
      if (soundOn) playCountdownBeep(true);
      await sleep(350);
      const burst: string[] = [];
      for (let i = 0; i < 3; i++) {
        const bf = grabVideoFrame();
        if (bf) burst.push(bf);
        await sleep(160);
      }
      const primary = grabVideoFrame();
      if (primary) {
        if (soundOn) playShutterSound();
        setFlashActive(true);
        setTimeout(() => setFlashActive(false), 380);
        burst.push(primary);
        const next = [...shotsRef.current];
        next[targetSlot] = {
          id: `shot-${Date.now()}-${targetSlot}`,
          primaryDataUrl: primary,
          burstDataUrls: burst,
          timestamp: Date.now(),
        };
        onUpdateShots(next);
      }

      setActiveTargetSlot(null);
      setIsAutoShooting(false);
      setTimeout(() => setTriggerBanner(null), 1600);
    },
    [grabVideoFrame, onUpdateShots, soundOn]
  );

  // V-Sign + Air-Swipe Filter (HandLandmarker) & Big Smile Auto-Snap (FaceLandmarker)
  useEffect(() => {
    if ((!vSignEnabled && !smileEnabled) || !cameraReady) return;
    let cancelled = false;
    let landmarker: HandLandmarker | null = null;
    let faceLandmarker: FaceLandmarker | null = null;
    let rafId = 0;
    let vHoldCount = 0;
    let smileHoldCount = 0;
    let lastCheck = 0;
    let prevPalmX: number | null = null;
    let lastSwipeAt = 0;

    const isVSign = (lm: { x: number; y: number }[]) => {
      if (!lm || lm.length < 21) return false;
      const indexUp = lm[8].y < lm[6].y - 0.03;
      const middleUp = lm[12].y < lm[10].y - 0.03;
      const ringCurled = lm[16].y > lm[14].y - 0.01;
      const pinkyCurled = lm[20].y > lm[18].y - 0.01;
      const spread = Math.hypot(lm[8].x - lm[12].x, lm[8].y - lm[12].y) > 0.055;
      return indexUp && middleUp && ringCurled && pinkyCurled && spread;
    };

    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'
        );
        if (cancelled) return;
        if (vSignEnabled) {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });
        }
        if (smileEnabled && !cancelled) {
          faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
              delegate: 'GPU',
            },
            outputFaceBlendshapes: true,
            runningMode: 'VIDEO',
            numFaces: 1,
          });
        }
        if (cancelled) {
          landmarker?.close();
          faceLandmarker?.close();
          return;
        }
        setHandModelReady(true);

        const loop = (now: number) => {
          if (cancelled) return;
          rafId = requestAnimationFrame(loop);
          if (now - lastCheck < 120 || isShootingRef.current) return;
          lastCheck = now;
          const video = videoRef.current;
          if (!video || video.readyState < 2) return;

          if (landmarker) {
            const res = landmarker.detectForVideo(video, now);
            const firstHand = res.landmarks?.[0];
            if (firstHand) {
              // Air-Swipe Filter Cycle
              const palmX = 1 - firstHand[9].x;
              if (prevPalmX !== null && Math.abs(palmX - prevPalmX) > 0.15 && now - lastSwipeAt > 1200) {
                lastSwipeAt = now;
                const dir = palmX > prevPalmX ? 1 : -1;
                const curIdx = FILTER_PRESETS.findIndex((f) => f.id === selectedFilterRef.current.id);
                const nextIdx = (curIdx + dir + FILTER_PRESETS.length) % FILTER_PRESETS.length;
                const nextFilter = FILTER_PRESETS[nextIdx];
                onSelectFilter(nextFilter);
                setTriggerBanner(`👋 ${nextFilter.name.toUpperCase()}`);
                setTimeout(() => setTriggerBanner(null), 1100);
              }
              prevPalmX = palmX;

              const detected = res.landmarks?.some((hand) => isVSign(hand)) ?? false;
              if (detected) {
                vHoldCount++;
                if (vHoldCount >= 2) {
                  vHoldCount = 0;
                  triggerHandsFreeSnap('✌️ V-SIGN! SNAPPING!');
                  return;
                }
              } else {
                vHoldCount = 0;
              }
            } else {
              prevPalmX = null;
              vHoldCount = 0;
            }
          }

          if (faceLandmarker) {
            const fRes = faceLandmarker.detectForVideo(video, now);
            const cats = fRes.faceBlendshapes?.[0]?.categories;
            if (cats) {
              const sL = cats.find((c) => c.categoryName === 'mouthSmileLeft')?.score ?? 0;
              const sR = cats.find((c) => c.categoryName === 'mouthSmileRight')?.score ?? 0;
              if ((sL + sR) / 2 > 0.52) {
                smileHoldCount++;
                if (smileHoldCount >= 3) {
                  smileHoldCount = 0;
                  triggerHandsFreeSnap('😁 BIG SMILE! SNAPPING!');
                }
              } else {
                smileHoldCount = 0;
              }
            }
          }
        };
        rafId = requestAnimationFrame(loop);
      } catch {
        setHandModelReady(false);
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      setHandModelReady(false);
      landmarker?.close();
      faceLandmarker?.close();
    };
  }, [vSignEnabled, smileEnabled, cameraReady, triggerHandsFreeSnap, onSelectFilter]);

  // "Cheers!" Voice Auto-Capture via Web Speech API
  useEffect(() => {
    if (!voiceEnabled) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setTriggerBanner('🎙️ Voice recognition not supported in this browser');
      setVoiceEnabled(false);
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-SG';
    let stopped = false;

    rec.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = (event.results[i][0]?.transcript || '').toLowerCase();
        if (/\b(cheers|cheer|shiok|cheese|huat|mala)\b/.test(transcript)) {
          triggerHandsFreeSnap('🗣️ "CHEERS!" SNAPPING!');
          break;
        }
      }
    };

    rec.onend = () => {
      if (!stopped) {
        try {
          rec.start();
        } catch {
          // ignore restart error
        }
      }
    };

    try {
      rec.start();
    } catch {
      setVoiceEnabled(false);
    }

    return () => {
      stopped = true;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  }, [voiceEnabled, triggerHandsFreeSnap]);

  const executeVoiceStudio = useCallback(
    async (req: Omit<VoiceStudioRequest, 'currentFilter' | 'currentFrame' | 'currentBrightness'>) => {
      if (voiceAgentBusyRef.current) return;
      voiceAgentBusyRef.current = true;
      setVoiceAgentBusy(true);
      setTriggerBanner('🎙️ Gemini Voice Agent working...');
      try {
        const res = await onVoiceStudioCommand(req);
        voiceCooldownUntilRef.current = Date.now() + (res.replyAudioDataUrl ? 2600 : 800);
        setVoiceAgentStatus({ transcript: res.transcript, reply: res.agentReply });
        if (res.generatedSticker) {
          setTriggerBanner(`🪄 Added "${res.generatedSticker.name}" sticker!`);
        } else if (res.agentReply) {
          setTriggerBanner(`🎙️ ${res.agentReply}`);
        } else {
          setTriggerBanner('✨ Booth updated!');
        }
        setTimeout(() => setTriggerBanner(null), 2600);
        if (res.takePhoto) {
          triggerHandsFreeSnap('🎙️ VOICE SNAP!');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Voice agent error';
        setTriggerBanner(`⚠️ ${msg}`);
        setTimeout(() => setTriggerBanner(null), 2400);
      } finally {
        voiceAgentBusyRef.current = false;
        setVoiceAgentBusy(false);
      }
    },
    [onVoiceStudioCommand, triggerHandsFreeSnap]
  );

  // Real-Time Hands-Free "Voice Sticker Mode" using WebAudio RMS VAD + MediaRecorder + Gemini Audio
  useEffect(() => {
    if (!voiceStickerMode) {
      setMicLevel(0);
      return;
    }
    let cancelled = false;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let rafTimer = 0;
    let activeRec: MediaRecorder | null = null;
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;
    let maxTimer: ReturnType<typeof setTimeout> | null = null;
    let speaking = false;

    const startVadLoop = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        audioCtx = new AudioContext();
        const src = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';

        const finishUtterance = () => {
          if (!speaking) return;
          speaking = false;
          if (silenceTimer) clearTimeout(silenceTimer);
          if (maxTimer) clearTimeout(maxTimer);
          silenceTimer = null;
          maxTimer = null;
          if (activeRec && activeRec.state !== 'inactive') {
            activeRec.stop();
          }
        };

        const beginUtterance = () => {
          if (!stream || speaking || voiceAgentBusyRef.current) return;
          speaking = true;
          const chunks: BlobPart[] = [];
          const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
          activeRec = rec;
          rec.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunks.push(ev.data);
          };
          rec.onstop = () => {
            if (cancelled || chunks.length === 0) return;
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            if (blob.size < 1800) return;
            const reader = new FileReader();
            reader.onloadend = () => {
              const audioBase64 = String(reader.result || '');
              if (audioBase64) void executeVoiceStudio({ audioBase64 });
            };
            reader.readAsDataURL(blob);
          };
          rec.start();
          maxTimer = setTimeout(finishUtterance, 4500);
        };

        const tick = () => {
          if (cancelled) return;
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const rms = Math.sqrt(sum / buf.length);
          setMicLevel(Math.min(1, rms * 10));

          const now = Date.now();
          if (!voiceAgentBusyRef.current && now > voiceCooldownUntilRef.current) {
            if (rms > 0.032) {
              if (!speaking) {
                beginUtterance();
              }
              if (silenceTimer) {
                clearTimeout(silenceTimer);
                silenceTimer = null;
              }
            } else if (speaking && !silenceTimer) {
              silenceTimer = setTimeout(finishUtterance, 900);
            }
          }
          rafTimer = window.setTimeout(tick, 90);
        };
        tick();
      } catch {
        setTriggerBanner('🎙️ Allow microphone to use live Voice Sticker Mode');
        setVoiceStickerMode(false);
        setTimeout(() => setTriggerBanner(null), 2600);
      }
    };

    void startVadLoop();

    return () => {
      cancelled = true;
      if (rafTimer) clearTimeout(rafTimer);
      if (silenceTimer) clearTimeout(silenceTimer);
      if (maxTimer) clearTimeout(maxTimer);
      try {
        if (activeRec && activeRec.state !== 'inactive') activeRec.stop();
      } catch {
        // ignore
      }
      audioCtx?.close().catch(() => {});
      stream?.getTracks().forEach((t) => t.stop());
      setMicLevel(0);
    };
  }, [voiceStickerMode, executeVoiceStudio]);

  const handleTapSpeakCommand = async () => {
    if (voiceAgentBusy) return;
    setTriggerBanner('🎤 Listening for 3s... Say "brighter", "darker", "sticker of otter"!');
    try {
      const audioBase64 = await recordMicClip(3000);
      await executeVoiceStudio({ audioBase64 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Mic capture failed';
      setTriggerBanner(`⚠️ ${msg}`);
      setTimeout(() => setTriggerBanner(null), 2400);
    }
  };

  const handleTextVoiceCommand = async (rawText?: string) => {
    const cmd = (rawText ?? voiceCommandInput).trim();
    if (!cmd || voiceAgentBusy) return;
    if (!rawText) setVoiceCommandInput('');
    await executeVoiceStudio({ commandText: cmd });
  };

  const handleStartAutoBooth = async () => {
    if (isAutoShooting || !cameraReady) return;
    setIsAutoShooting(true);

    // Find empty slots; if all slots are already full, reshoot all from 0!
    const emptyIndices: number[] = [];
    for (let i = 0; i < layout.shotCount; i++) {
      if (!shotsRef.current[i]) emptyIndices.push(i);
    }
    const indicesToShoot =
      emptyIndices.length > 0
        ? emptyIndices
        : Array.from({ length: layout.shotCount }, (_, idx) => idx);

    if (emptyIndices.length === 0) {
      onUpdateShots(Array(layout.shotCount).fill(undefined));
      await sleep(200);
    }

    for (let idx = 0; idx < indicesToShoot.length; idx++) {
      const slot = indicesToShoot[idx];
      const ok = await captureSingleSlotWithCountdown(slot);
      if (!ok) break;
      if (idx < indicesToShoot.length - 1) {
        await sleep(650);
      }
    }

    setActiveTargetSlot(null);
    setIsAutoShooting(false);
  };

  const handleRetakeSingleSlot = async (slotIndex: number) => {
    if (isAutoShooting) return;
    if (!cameraReady) {
      setUploadSlotIndex(slotIndex);
      fileInputRef.current?.click();
      return;
    }
    setIsAutoShooting(true);
    await captureSingleSlotWithCountdown(slotIndex);
    setActiveTargetSlot(null);
    setIsAutoShooting(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file, offset) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Create subtle zoom burst frames so uploaded photos also animate in Live Strip GIF!
        const img = new Image();
        img.onload = () => {
          const burst: string[] = [];
          [1.0, 1.03, 1.06, 1.02].forEach((zoom) => {
            const c = document.createElement('canvas');
            c.width = 960;
            c.height = 720;
            const cctx = c.getContext('2d')!;
            const ratio = Math.max(c.width / img.width, c.height / img.height) * zoom;
            const dw = img.width * ratio;
            const dh = img.height * ratio;
            cctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
            burst.push(c.toDataURL('image/jpeg', 0.9));
          });

          const next = [...shotsRef.current];
          let targetIdx =
            uploadSlotIndex !== null
              ? uploadSlotIndex + offset
              : next.findIndex((s) => !s);
          if (targetIdx < 0 || targetIdx >= layout.shotCount) {
            targetIdx = offset % layout.shotCount;
          }
          next[targetIdx] = {
            id: `upload-${Date.now()}-${targetIdx}`,
            primaryDataUrl: burst[0],
            burstDataUrls: burst,
            timestamp: Date.now(),
          };
          onUpdateShots(next);
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    });

    setUploadSlotIndex(null);
    e.target.value = '';
  };

  const handleLoadDemoPoses = async () => {
    const demo = await generateDemoShots(layout.shotCount);
    onUpdateShots(demo);
  };

  const filledCount = shots.slice(0, layout.shotCount).filter(Boolean).length;
  const allFilled = filledCount === layout.shotCount;

  const todayStamp = (() => {
    const d = new Date();
    return `'${String(d.getFullYear()).slice(-2)} ${String(d.getMonth() + 1).padStart(2, '0')} ${String(
      d.getDate()
    ).padStart(2, '0')}`;
  })();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT / MAIN CAMERA BOOTH STAGE */}
      <div className="lg:col-span-8 bg-[#102124]/88 border border-amber-200/20 rounded-3xl p-4 sm:p-6 shadow-2xl backdrop-blur-xl">
        {/* Top Booth Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff3b7f]/20 border border-[#ff3b7f]/40 text-[#ff7aa8] text-xs font-mono-code font-bold">
              <span className="w-2 h-2 rounded-full bg-[#ff3b7f] animate-pulse" />
              BOOTH #01 • {layout.name.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={onToggleLens05x}
              className={`px-3 py-1 rounded-full text-xs font-mono-code font-bold transition cursor-pointer border ${
                lens05xVignette
                  ? 'bg-[#00f5d4]/20 border-[#00f5d4] text-[#00f5d4]'
                  : 'bg-white/5 border-white/15 text-white/60 hover:text-white'
              }`}
            >
              0.5x WIDE {lens05xVignette ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onToggleDateStamp}
              className={`px-3 py-1 rounded-full text-xs font-mono-code font-bold transition cursor-pointer border ${
                showDateStamp
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-white/5 border-white/15 text-white/60 hover:text-white'
              }`}
            >
              CCD DATE {showDateStamp ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Timer pills */}
            <div className="flex items-center bg-black/40 border border-white/10 rounded-full p-0.5">
              <Timer className="w-3.5 h-3.5 text-white/50 ml-2.5 mr-1" />
              {([3, 5, 10] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={isAutoShooting}
                  onClick={() => setTimerSeconds(t)}
                  className={`px-2.5 py-1 rounded-full text-xs font-mono-code font-bold transition cursor-pointer ${
                    timerSeconds === t
                      ? 'bg-[#ff3b7f] text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMirrored((m) => !m)}
              title="Mirror Camera"
              className={`p-2 rounded-full border transition cursor-pointer ${
                mirrored
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'bg-white/5 border-white/10 text-white/60'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setFacingMode((f) => (f === 'user' ? 'environment' : 'user'))}
              title="Switch Front/Rear Camera"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white transition cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setVSignEnabled((v) => !v)}
              title="Auto-snap with V-Sign & Air-Swipe Filters"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                vSignEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-white/60'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              ✌️+👋 {vSignEnabled ? (handModelReady ? 'ON' : '...') : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setSmileEnabled((s) => !s)}
              title="Auto-snap when smiling wide"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                smileEnabled
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-white/5 border-white/10 text-white/60'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              😁 {smileEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              title='Auto-snap when saying "Cheers!"'
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                voiceEnabled
                  ? 'bg-pink-500/25 border-pink-400/60 text-pink-200 animate-pulse'
                  : 'bg-white/5 border-white/10 text-white/60'
              }`}
            >
              {voiceEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              Cheers! {voiceEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              id="btn-voice-sticker-mode"
              onClick={() => setVoiceStickerMode((v) => !v)}
              title='Real-time Voice Command Agent: say "brighter", "darker", or "sticker of otter"!'
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                voiceStickerMode
                  ? 'bg-cyan-500/25 border-cyan-300/70 text-cyan-200 animate-pulse'
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              🎙️ Voice Sticker {voiceStickerMode ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setItemScanEnabled((s) => !s)}
              title="Auto sticker-fy physical items held up to the camera!"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                itemScanEnabled
                  ? 'bg-yellow-400/20 border-yellow-300/60 text-yellow-200'
                  : 'bg-white/5 border-white/10 text-white/60'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              🪄 Auto Item {itemScanEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              title="Toggle Booth Beeps"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white transition cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* VIEWFINDER */}
        <div className="relative aspect-4/3 w-full rounded-2xl overflow-hidden bg-[#091214] border-2 border-amber-200/30 shadow-[0_0_30px_rgba(251,191,36,0.12)]">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            style={{
              filter: buildEffectiveCssFilter(selectedFilter, adjustments),
              transform: mirrored ? 'scaleX(-1)' : 'none',
            }}
            className={`w-full h-full object-cover transition-all duration-200 ${
              cameraReady ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* 0.5x Lens Vignette Overlay */}
          {lens05xVignette && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.52) 100%)',
              }}
            />
          )}

          {/* Color Tint Preview Overlay */}
          {selectedFilter.tintColor && (
            <div
              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              style={{
                backgroundColor: selectedFilter.tintColor,
                opacity: (selectedFilter.tintAlpha ?? 0.08) * 2,
              }}
            />
          )}

          {/* Digicam Viewfinder Crosshair & Corner Brackets */}
          <div className="pointer-events-none absolute inset-4 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="w-6 h-6 border-t-2 border-l-2 border-white/60 rounded-tl-sm" />
              <div className="px-2.5 py-0.5 rounded bg-black/55 text-[11px] font-mono-code text-emerald-400 border border-white/10 flex items-center gap-2">
                <span>
                  {selectedFilter.name.toUpperCase()} • {filledCount}/{layout.shotCount} CUTS
                </span>
                {Math.abs(adjustments.brightness - 1) > 0.02 && (
                  <span className="text-amber-300 font-bold" id="badge-booth-brightness">
                    • {adjustments.brightness >= 1 ? '☀️' : '🌙'} {Math.round(adjustments.brightness * 100)}%
                  </span>
                )}
              </div>
              <div className="w-6 h-6 border-t-2 border-r-2 border-white/60 rounded-tr-sm" />
            </div>

            <div className="flex justify-between items-end">
              <div className="w-6 h-6 border-b-2 border-l-2 border-white/60 rounded-bl-sm" />
              {showDateStamp && (
                <span className="font-mono-code font-bold text-sm sm:text-base text-amber-400 drop-shadow-[0_0_8px_rgba(255,115,0,0.9)] mr-3">
                  {todayStamp}
                </span>
              )}
              <div className="w-6 h-6 border-b-2 border-r-2 border-white/60 rounded-br-sm" />
            </div>
          </div>

          {/* Hands-Free Trigger Banner */}
          {triggerBanner && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-emerald-500 text-black font-extrabold text-sm shadow-lg z-20 animate-bounce">
              {triggerBanner}
            </div>
          )}

          {/* Auto Item Sticker-fy Reticle (subtle center guide while cam is live) */}
          {cameraReady && itemScanEnabled && countdown === null && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className={`w-44 h-44 rounded-3xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-end p-2.5 ${
                  scanProgress > 0
                    ? 'border-yellow-300 bg-yellow-400/10 shadow-[0_0_24px_rgba(250,204,21,0.35)] scale-105'
                    : 'border-white/25 bg-transparent'
                }`}
              >
                {scanProgress > 0 ? (
                  <div className="w-full space-y-1">
                    <div className="text-[10px] font-mono-code font-bold text-center text-yellow-200">
                      🍌 HOLD STEADY {scanProgress}%
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-yellow-300 to-[#ff3b7f] transition-all duration-200"
                        style={{ width: `${scanProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-black/45 text-[9px] font-mono-code text-white/75">
                    🪄 HOLD ITEM HERE
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Scanned Item Stickers Appearing Live Right Inside Booth Frame Corners */}
          {customStickers.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              {customStickers.slice(0, 4).map((stk, i) => {
                const cornerClasses = [
                  'top-10 left-4 -rotate-6',
                  'top-10 right-4 rotate-6',
                  'bottom-10 left-4 rotate-6',
                  'bottom-10 right-4 -rotate-6',
                ];
                return (
                  <div
                    key={stk.id}
                    className={`absolute ${cornerClasses[i % 4]} flex flex-col items-center`}
                  >
                    <img
                      src={getStickerImageUrl(stk)}
                      alt={stk.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                    />
                    <span className="mt-0.5 px-2 py-0.5 rounded-full bg-black/70 border border-yellow-300/50 text-[10px] font-mono-code font-bold text-yellow-200">
                      🪄 {stk.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Camera Unavailable / Permission Fallback Overlay */}
          {!cameraReady && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#13262a] via-[#0e1b1e] to-[#261419]">
              <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center mb-4">
                <Camera className="w-8 h-8 text-amber-300" />
              </div>
              <h3 className="font-display text-xl font-extrabold text-white mb-4">
                📸 Camera Ready?
              </h3>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleLoadDemoPoses}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ff3b7f] to-[#ff7b54] text-white font-bold text-sm shadow-lg shadow-[#ff3b7f]/30 hover:scale-105 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Load SG Demo Poses
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUploadSlotIndex(null);
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  Upload Photos
                </button>
                <button
                  type="button"
                  onClick={() => itemFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-yellow-400/25 to-amber-500/25 hover:from-yellow-400/35 hover:to-amber-500/35 border border-yellow-300/60 text-yellow-200 font-bold text-sm transition cursor-pointer"
                >
                  <Wand2 className="w-4 h-4" />
                  🪄 Sticker-fy Prop
                </button>
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white/80 text-sm transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry Cam
                </button>
              </div>
            </div>
          )}

          {/* Giant Countdown Number Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 backdrop-blur-[1px]">
              <span className="px-3 py-1 rounded-full bg-[#ff3b7f] text-white font-mono-code font-bold text-xs mb-2 shadow-lg">
                POSE FOR CUT #0{(activeTargetSlot ?? 0) + 1}!
              </span>
              <div className="font-display text-8xl sm:text-9xl font-extrabold text-white drop-shadow-[0_6px_30px_rgba(255,59,127,0.85)] animate-bounce">
                {countdown}
              </div>
            </div>
          )}

          {/* White Shutter Flash */}
          {flashActive && (
            <div className="pointer-events-none absolute inset-0 bg-white animate-shutter-flash" />
          )}
        </div>

        {/* REAL-TIME VOICE STICKER & BOOTH AGENT BAR */}
        <div className="mt-4 p-3 rounded-2xl bg-gradient-to-r from-[#0e2229] via-[#131d2c] to-[#231428] border border-cyan-400/30 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[11px] font-mono-code font-bold text-cyan-200">
                🎙️ VOICE STICKER AGENT
              </span>
              {voiceStickerMode && (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-mono-code">
                  <span
                    className="inline-block w-2 h-2 rounded-full bg-emerald-400 transition-transform"
                    style={{ transform: `scale(${1 + micLevel * 1.1})` }}
                  />
                  Live Mic Active
                </span>
              )}
              {Math.abs(adjustments.brightness - 1) > 0.02 && (
                <button
                  type="button"
                  onClick={onResetAdjustments}
                  title="Click to reset brightness/contrast"
                  className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-mono-code font-bold text-amber-200 cursor-pointer"
                >
                  ☀️ {Math.round(adjustments.brightness * 100)}% • Reset ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="btn-voice-sticker-tap"
                disabled={voiceAgentBusy}
                onClick={handleTapSpeakCommand}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400 text-[#051923] font-bold text-xs shadow hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                <Mic className="w-3.5 h-3.5" />
                {voiceAgentBusy ? 'Thinking...' : 'Speak (3s)'}
              </button>
              <button
                type="button"
                onClick={() => setVoiceStickerMode((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  voiceStickerMode
                    ? 'bg-emerald-400/25 border-emerald-300 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-white/70 hover:text-white'
                }`}
              >
                {voiceStickerMode ? 'Hands-Free: ON' : 'Hands-Free: OFF'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              className="flex-1 min-w-[200px] flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                void handleTextVoiceCommand();
              }}
            >
              <input
                id="input-voice-studio"
                type="text"
                value={voiceCommandInput}
                onChange={(e) => setVoiceCommandInput(e.target.value)}
                placeholder='Say or type: "make it brighter", "darker", "sticker of otter"...'
                className="flex-1 bg-black/45 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                id="btn-voice-studio-send"
                disabled={voiceAgentBusy || !voiceCommandInput.trim()}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white transition cursor-pointer disabled:opacity-40"
              >
                Run
              </button>
            </form>

            <div className="flex flex-wrap gap-1">
              {[
                { label: '☀️ Brighter', cmd: 'make it brighter' },
                { label: '🌙 Darker', cmd: 'make it darker' },
                { label: '🦦 Sticker: Otter', cmd: 'add a cute sticker of otter' },
                { label: '↺ Reset', cmd: 'reset lighting' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={voiceAgentBusy}
                  onClick={() => void handleTextVoiceCommand(chip.cmd)}
                  className="px-2 py-1 rounded-lg bg-white/8 hover:bg-white/16 border border-white/12 text-[11px] font-semibold text-white/85 cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {voiceAgentStatus && (
            <div
              id="voice-agent-status"
              className="text-[11px] font-mono-code text-cyan-100/90 bg-black/35 rounded-xl px-2.5 py-1.5 border border-cyan-400/20 flex flex-wrap gap-2 justify-between"
            >
              <span>🗣️ "{voiceAgentStatus.transcript || 'command'}"</span>
              <span className="text-amber-300 font-bold">⚡ {voiceAgentStatus.reply}</span>
            </div>
          )}
        </div>

        {/* FILTER CAROUSEL BAR */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono-code uppercase tracking-wider text-amber-300/80">
              🎞️ SG Film
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {FILTER_PRESETS.map((preset) => {
              const active = preset.id === selectedFilter.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectFilter(preset)}
                  className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-[#ff3b7f]/25 to-[#7c3aed]/25 border-[#ff3b7f] text-white shadow-md shadow-[#ff3b7f]/20'
                      : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">{preset.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* MAIN SHUTTER ACTION ROW */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemoPoses}
              disabled={isAutoShooting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-xs font-semibold text-amber-300 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Try Demo Poses
            </button>

            <button
              type="button"
              disabled={isAutoShooting}
              onClick={() => {
                setUploadSlotIndex(null);
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-xs font-semibold text-white/85 transition cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Upload Photos
            </button>

            <button
              type="button"
              disabled={isAutoShooting || stickerBusy}
              onClick={() =>
                cameraReady ? handleManualScanItem() : itemFileInputRef.current?.click()
              }
              title="Turn any real object or photo into a die-cut booth sticker via Nano Banana!"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-yellow-400/20 to-amber-500/20 hover:from-yellow-400/30 hover:to-amber-500/30 border border-yellow-300/50 text-xs font-bold text-yellow-200 transition cursor-pointer disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {stickerBusy
                ? 'Sticker-fying...'
                : cameraReady
                ? '🪄 Sticker-fy Item Now'
                : '🪄 Sticker-fy Prop Photo'}
            </button>

            <input
              id="input-stickerfy-item"
              ref={itemFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleItemFileUpload}
              className="hidden"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-3">
            {cameraReady && (
              <button
                type="button"
                disabled={isAutoShooting}
                onClick={handleStartAutoBooth}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#ff3b7f] via-[#ff5e62] to-[#ff9966] text-white font-display font-extrabold text-sm sm:text-base shadow-xl shadow-[#ff3b7f]/35 hover:scale-[1.03] active:scale-95 transition cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-5 h-5" />
                {isAutoShooting
                  ? 'SNAP IN PROGRESS...'
                  : allFilled
                  ? `RESHOOT ALL ${layout.shotCount} CUTS`
                  : `START ${layout.shotCount}-CUT BOOTH`}
              </button>
            )}

            {filledCount > 0 && (
              <button
                type="button"
                disabled={isAutoShooting}
                onClick={onProceedToStudio}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#00f5d4] hover:bg-[#2efae0] text-[#081c24] font-display font-extrabold text-sm shadow-lg shadow-[#00f5d4]/25 transition cursor-pointer"
              >
                Decorate Strip
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT: SHOT TRAY & RETAKE DECK */}
      <div className="lg:col-span-4 bg-[#102124]/88 border border-amber-200/20 rounded-3xl p-5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display font-extrabold text-base text-amber-50">
              Cuts ({filledCount}/{layout.shotCount})
            </h2>
            <p className="text-xs text-amber-100/55">Tap cut to retake</p>
          </div>
          {filledCount > 0 && (
            <button
              type="button"
              disabled={isAutoShooting}
              onClick={() => onUpdateShots(Array(layout.shotCount).fill(undefined))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-2 gap-3">
          {Array.from({ length: layout.shotCount }).map((_, idx) => {
            const shot = shots[idx];
            const isShootingThis = activeTargetSlot === idx;
            return (
              <div
                key={idx}
                className={`group relative aspect-4/3 rounded-2xl overflow-hidden border transition ${
                  isShootingThis
                    ? 'border-[#ff3b7f] ring-2 ring-[#ff3b7f]/50'
                    : shot
                    ? 'border-white/20'
                    : 'border-dashed border-white/20 bg-white/[0.03]'
                }`}
              >
                {shot ? (
                  <>
                    <img
                      src={shot.primaryDataUrl}
                      alt={`Cut ${idx + 1}`}
                      style={{ filter: buildEffectiveCssFilter(selectedFilter, adjustments) }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={isAutoShooting}
                        onClick={() => handleRetakeSingleSlot(idx)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ff3b7f] text-white text-[11px] font-bold cursor-pointer"
                      >
                        {cameraReady ? 'Retake' : 'Replace'}
                      </button>
                      <button
                        type="button"
                        disabled={isAutoShooting}
                        onClick={() => {
                          setUploadSlotIndex(idx);
                          fileInputRef.current?.click();
                        }}
                        className="p-1.5 rounded-lg bg-white/20 text-white hover:bg-white/30 cursor-pointer"
                        title="Upload image for this cut"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isAutoShooting}
                    onClick={() => handleRetakeSingleSlot(idx)}
                    className="w-full h-full flex flex-col items-center justify-center gap-1 text-white/45 hover:text-white/80 hover:bg-white/5 transition cursor-pointer"
                  >
                    <Camera className="w-5 h-5" />
                    <span className="font-mono-code text-[11px] font-bold">SNAP #0{idx + 1}</span>
                  </button>
                )}

                <span className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 text-[10px] font-mono-code font-bold text-white/90">
                  #0{idx + 1}
                </span>
              </div>
            );
          })}
        </div>

        {/* Helpful SG Booth Tip Card */}
        <div className="mt-4 p-3.5 rounded-2xl bg-gradient-to-br from-[#ff3b7f]/12 via-purple-500/10 to-[#00f5d4]/12 border border-white/10">
          <div className="text-xs font-bold text-white mb-1">💡 Shiok Booth Pro-Tip</div>
          <p className="text-xs text-white/65 leading-relaxed">
            Every countdown captures a <strong className="text-white">4-frame live burst</strong>{' '}
            automatically — so when you finish decorating with Kopi & Singlish stickers, you can
            export both a crisp <strong className="text-[#00f5d4]">Life4Cuts PNG</strong> and a
            moving <strong className="text-[#ff7aa8]">Boomerang GIF</strong>!
          </p>

          {allFilled && (
            <button
              type="button"
              onClick={onProceedToStudio}
              className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00f5d4] to-[#38bdf8] text-[#061826] font-display font-extrabold text-sm shadow-lg hover:brightness-110 transition cursor-pointer flex items-center justify-center gap-2"
            >
              All Cuts Ready — Add SG Frame & Stickers!
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
