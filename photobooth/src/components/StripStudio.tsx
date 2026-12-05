import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Download,
  Film,
  Palette,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Share2,
  Shuffle,
  Sliders,
  Sparkles,
  Sticker,
  Trash2,
  ZoomIn,
  ZoomOut,
  QrCode,
} from 'lucide-react';
import QRCode from 'qrcode';
import { FILTER_PRESETS } from '../data/filters';
import { FRAME_CATEGORIES, FRAME_THEMES } from '../data/frames';
import { getStickerImageUrl, STICKERS } from '../data/stickers';
import {
  CameraAdjustments,
  CapturedShot,
  FilterPreset,
  FrameCategory,
  FrameTheme,
  PlacedSticker,
  StickerDefinition,
  StripLayoutSpec,
} from '../types/photobooth';
import { renderStripToCanvas } from '../utils/canvasRenderer';
import { generatePhotoboothGif } from '../utils/gifExporter';
import { recordMicClip, VoiceStudioRequest, VoiceStudioResult } from '../utils/stickerfyClient';

interface StripStudioProps {
  layout: StripLayoutSpec;
  shots: (CapturedShot | undefined)[];
  selectedFrame: FrameTheme;
  onSelectFrame: (frame: FrameTheme) => void;
  selectedFilter: FilterPreset;
  onSelectFilter: (filter: FilterPreset) => void;
  adjustments: CameraAdjustments;
  onResetAdjustments: () => void;
  placedStickers: PlacedSticker[];
  customStickers?: StickerDefinition[];
  onUpdateStickers: (stickers: PlacedSticker[]) => void;
  onVoiceStudioCommand: (
    req: Omit<VoiceStudioRequest, 'currentFilter' | 'currentFrame' | 'currentBrightness'>
  ) => Promise<VoiceStudioResult>;
  caption: string;
  onChangeCaption: (c: string) => void;
  showDateStamp: boolean;
  onToggleDateStamp: () => void;
  showSgTimestamp: boolean;
  onToggleSgTimestamp: () => void;
  lens05xVignette: boolean;
  onToggleLens05x: () => void;
  onBackToCamera: () => void;
}

const SINGLISH_CAPTION_CHIPS = [
  'STEADY POM PI PI ★',
  'KOPI FIRST TALK LATER',
  'CHOPED MY BESTIES',
  'LEPAK @ VOID DECK',
  'PASAR MALAM SQUAD',
  'SWEE LAH NO CAP',
];

export const StripStudio: React.FC<StripStudioProps> = ({
  layout,
  shots,
  selectedFrame,
  onSelectFrame,
  selectedFilter,
  onSelectFilter,
  adjustments,
  onResetAdjustments,
  placedStickers,
  customStickers = [],
  onUpdateStickers,
  onVoiceStudioCommand,
  caption,
  onChangeCaption,
  showDateStamp,
  onToggleDateStamp,
  showSgTimestamp,
  onToggleSgTimestamp,
  lens05xVignette,
  onToggleLens05x,
  onBackToCamera,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<'frames' | 'stickers' | 'filters' | 'export'>(
    'frames'
  );
  const [frameCategory, setFrameCategory] = useState<FrameCategory | 'all'>('all');

  // Gemini AI Studio Magic states (Vision Roast + TTS + Nano Banana Remix)
  const [aiRoastText, setAiRoastText] = useState<string | null>(null);
  const [aiRoastLoading, setAiRoastLoading] = useState(false);
  const [aiRemixUrl, setAiRemixUrl] = useState<string | null>(null);
  const [aiRemixLoading, setAiRemixLoading] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrShareLink, setQrShareLink] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [stickerCategory, setStickerCategory] = useState<'all' | 'custom' | 'makan' | 'icons' | 'singlish'>(
    'all'
  );
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);

  const [liveMotionPreview, setLiveMotionPreview] = useState(false);
  const [motionStep, setMotionStep] = useState(0);

  const [isExportingGif, setIsExportingGif] = useState<'live-strip' | 'cut-boomerang' | null>(
    null
  );
  const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);
  const [studioVoiceBusy, setStudioVoiceBusy] = useState(false);
  const [studioVoiceInput, setStudioVoiceInput] = useState('');

  // Drag state
  const dragStateRef = useRef<{
    instanceId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Ping-pong timer when Live Motion Preview is enabled
  useEffect(() => {
    if (!liveMotionPreview) {
      setMotionStep(2);
      return;
    }
    const pingPong = [0, 1, 2, 3, 2, 1];
    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % pingPong.length;
      setMotionStep(pingPong[idx]);
    }, 150);
    return () => clearInterval(timer);
  }, [liveMotionPreview]);

  // Render preview canvas (without baked stickers, since stickers are crisp interactive DOM overlays!)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderStripToCanvas(canvas, {
      layout,
      frame: selectedFrame,
      filter: selectedFilter,
      shots,
      placedStickers: [],
      customStickers,
      caption,
      showDateStamp,
      showSgTimestamp,
      lens05xVignette,
      adjustments,
      burstIndex: liveMotionPreview ? motionStep : undefined,
    });
  }, [
    layout,
    selectedFrame,
    selectedFilter,
    adjustments,
    shots,
    caption,
    showDateStamp,
    showSgTimestamp,
    lens05xVignette,
    liveMotionPreview,
    motionStep,
  ]);

  const addSticker = (stickerId: string) => {
    const jitterX = 0.25 + Math.random() * 0.5;
    const jitterY = 0.22 + Math.random() * 0.56;
    const jitterRot = Math.round((Math.random() - 0.5) * 24);
    const newItem: PlacedSticker = {
      instanceId: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId,
      x: jitterX,
      y: jitterY,
      scale: 1,
      rotation: jitterRot,
    };
    onUpdateStickers([...placedStickers, newItem]);
    setSelectedStickerId(newItem.instanceId);
  };

  const allStickers = [...customStickers, ...STICKERS];

  const handleStickerBomb = () => {
    const shuffled = [...allStickers].sort(() => Math.random() - 0.5).slice(0, 4);
    const spots = [
      { x: 0.14, y: 0.18, rot: -14 },
      { x: 0.86, y: 0.36, rot: 12 },
      { x: 0.15, y: 0.64, rot: 10 },
      { x: 0.85, y: 0.82, rot: -11 },
    ];
    const additions: PlacedSticker[] = shuffled.map((s, idx) => ({
      instanceId: `bomb-${Date.now()}-${idx}`,
      stickerId: s.id,
      x: spots[idx].x,
      y: spots[idx].y,
      scale: 0.95,
      rotation: spots[idx].rot,
    }));
    onUpdateStickers([...placedStickers, ...additions]);
  };

  const updateSelectedSticker = (patch: Partial<PlacedSticker>) => {
    if (!selectedStickerId) return;
    onUpdateStickers(
      placedStickers.map((s) => (s.instanceId === selectedStickerId ? { ...s, ...patch } : s))
    );
  };

  const deleteSelectedSticker = () => {
    if (!selectedStickerId) return;
    onUpdateStickers(placedStickers.filter((s) => s.instanceId !== selectedStickerId));
    setSelectedStickerId(null);
  };

  const handlePointerDownSticker = (e: React.PointerEvent, sticker: PlacedSticker) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedStickerId(sticker.instanceId);
    dragStateRef.current = {
      instanceId: sticker.instanceId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
    };
  };

  const handlePointerMoveSticker = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    const container = stageContainerRef.current;
    if (!drag || !container) return;

    const rect = container.getBoundingClientRect();
    const dx = (e.clientX - drag.startClientX) / rect.width;
    const dy = (e.clientY - drag.startClientY) / rect.height;

    const nx = Math.max(0.04, Math.min(0.96, drag.origX + dx));
    const ny = Math.max(0.04, Math.min(0.96, drag.origY + dy));

    onUpdateStickers(
      placedStickers.map((s) =>
        s.instanceId === drag.instanceId ? { ...s, x: nx, y: ny } : s
      )
    );
  };

  const handlePointerUpSticker = () => {
    dragStateRef.current = null;
  };

  const flashToast = (msg: string) => {
    setExportSuccessMsg(msg);
    setTimeout(() => setExportSuccessMsg(null), 3500);
  };

  const renderCurrentStripJpeg = async (): Promise<string> => {
    const c = document.createElement('canvas');
    await renderStripToCanvas(c, {
      layout,
      frame: selectedFrame,
      filter: selectedFilter,
      shots,
      placedStickers,
      customStickers,
      caption,
      showDateStamp,
      showSgTimestamp,
      lens05xVignette,
      adjustments,
    });
    return c.toDataURL('image/jpeg', 0.85);
  };

  const runStudioVoice = async (
    req: Omit<VoiceStudioRequest, 'currentFilter' | 'currentFrame' | 'currentBrightness'>
  ) => {
    if (studioVoiceBusy) return;
    setStudioVoiceBusy(true);
    try {
      const res = await onVoiceStudioCommand(req);
      flashToast(res.agentReply || '✨ Applied voice command!');
    } catch (err) {
      flashToast(err instanceof Error ? err.message : 'Voice studio failed');
    } finally {
      setStudioVoiceBusy(false);
    }
  };

  const handleStudioSpeak = async () => {
    if (studioVoiceBusy) return;
    flashToast('🎤 Listening 3s... Say "brighter", "darker", "sticker of otter"!');
    try {
      const audioBase64 = await recordMicClip(3000);
      await runStudioVoice({ audioBase64 });
    } catch (err) {
      flashToast(err instanceof Error ? err.message : 'Mic capture failed');
    }
  };

  const handleAiBestieRoast = async () => {
    if (aiRoastLoading) return;
    setAiRoastLoading(true);
    setAiRoastText(null);
    try {
      const imageBase64 = await renderCurrentStripJpeg();
      const res = await fetch('/api/vision-roast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64 }),
      });
      const data = await res.json();
      const roast = data.roast || data.error || 'Confirm main character energy!';
      setAiRoastText(roast);

      // Speak the roast using Gemini TTS
      const ttsRes = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: roast, voiceName: 'Aoede' }),
      });
      const ttsData = await ttsRes.json();
      if (ttsData?.audioDataUrl) {
        new Audio(ttsData.audioDataUrl).play().catch(() => {});
      }
    } catch {
      setAiRoastText('Alamak, AI bestie busy — try again!');
    } finally {
      setAiRoastLoading(false);
    }
  };

  const handleNanoBananaRemix = async (style: 'neon_bugis' | 'kopitiam_retro' | 'y2k_cyber') => {
    if (aiRemixLoading) return;
    setAiRemixLoading(true);
    setAiRemixUrl(null);
    try {
      const firstShot = shots.find((s) => Boolean(s));
      const imageBase64 = firstShot?.primaryDataUrl || (await renderCurrentStripJpeg());
      const res = await fetch('/api/nano-remix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, style }),
      });
      const data = await res.json();
      if (data.imageDataUrl) {
        setAiRemixUrl(data.imageDataUrl);
        flashToast('🍌 Nano Banana Remix ready!');
      } else {
        flashToast(data.error || 'Remix unavailable');
      }
    } catch {
      flashToast('Remix failed — check Gemini API key');
    } finally {
      setAiRemixLoading(false);
    }
  };

  const handleGenerateQrCode = async () => {
    if (qrLoading) return;
    setQrLoading(true);
    try {
      const exportCanvas = document.createElement('canvas');
      await renderStripToCanvas(exportCanvas, {
        layout,
        frame: selectedFrame,
        filter: selectedFilter,
        shots,
        placedStickers,
        customStickers,
        caption,
        showDateStamp,
        showSgTimestamp,
        lens05xVignette,
        adjustments,
      });
      const pngBase64 = exportCanvas.toDataURL('image/png');
      const res = await fetch('/api/share-strip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: pngBase64 }),
      });
      const data = await res.json();
      if (!data.downloadPath) throw new Error(data.error || 'Share failed');
      const fullUrl = `${window.location.origin}${data.downloadPath}`;
      const qrImg = await QRCode.toDataURL(fullUrl, { width: 220, margin: 2 });
      setQrShareLink(fullUrl);
      setQrDataUrl(qrImg);
      flashToast('📱 QR Code ready — scan to save!');
    } catch {
      flashToast('QR generation failed');
    } finally {
      setQrLoading(false);
    }
  };

  const handleDownloadPng = async () => {
    const exportCanvas = document.createElement('canvas');
    await renderStripToCanvas(exportCanvas, {
      layout,
      frame: selectedFrame,
      filter: selectedFilter,
      shots,
      placedStickers,
      customStickers,
      caption,
      showDateStamp,
      showSgTimestamp,
      lens05xVignette,
      adjustments,
    });
    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `shiok-cuts-${selectedFrame.id}-${Date.now()}.png`;
    a.click();
    flashToast('Saved High-Res Strip PNG! Swee lah!');
  };

  const handleDownloadGif = async (mode: 'live-strip' | 'cut-boomerang') => {
    if (isExportingGif) return;
    setIsExportingGif(mode);
    try {
      const blob = await generatePhotoboothGif(mode, {
        layout,
        frame: selectedFrame,
        filter: selectedFilter,
        shots,
        placedStickers,
        customStickers,
        caption,
        showDateStamp,
        showSgTimestamp,
        lens05xVignette,
        adjustments,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        mode === 'live-strip'
          ? `shiok-cuts-live-strip-${Date.now()}.gif`
          : `shiok-cuts-boomerang-${Date.now()}.gif`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      flashToast(
        mode === 'live-strip'
          ? 'Exported Animated Live-Strip GIF!'
          : 'Exported IG Boomerang GIF!'
      );
    } finally {
      setIsExportingGif(null);
    }
  };

  const handleShareOrCopy = async () => {
    const exportCanvas = document.createElement('canvas');
    await renderStripToCanvas(exportCanvas, {
      layout,
      frame: selectedFrame,
      filter: selectedFilter,
      shots,
      placedStickers,
      customStickers,
      caption,
      showDateStamp,
      showSgTimestamp,
      lens05xVignette,
      adjustments,
    });
    exportCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'shiok-cuts-sg.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'SHIOK!CUTS SG Photobooth',
            text: 'Snapped at SHIOK!CUTS Singapore Photobooth!',
            files: [file],
          });
          return;
        } catch {
          // User cancelled share sheet
        }
      }
      if (navigator.clipboard && 'ClipboardItem' in window) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          flashToast('Copied strip image to clipboard!');
          return;
        } catch {
          // Fallback to PNG download
        }
      }
      handleDownloadPng();
    }, 'image/png');
  };

  const filteredFrames =
    frameCategory === 'all'
      ? FRAME_THEMES
      : FRAME_THEMES.filter((f) => f.category === frameCategory);

  const filteredStickers =
    stickerCategory === 'all'
      ? allStickers
      : allStickers.filter((s) => s.category === stickerCategory);

  const activeStickerObj = placedStickers.find((s) => s.instanceId === selectedStickerId);
  const baseStickerPx = layout.cols === 2 ? 150 : 124;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: INTERACTIVE PHOTO STRIP STAGE */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center bg-[#15151e]/90 border border-white/12 rounded-3xl p-4 sm:p-6 shadow-2xl backdrop-blur-xl">
        {/* Stage Top Action Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white/85 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retake Cuts
          </button>

          <button
            type="button"
            onClick={() => setLiveMotionPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono-code font-bold border transition cursor-pointer ${
              liveMotionPreview
                ? 'bg-[#ff3b7f] border-[#ff3b7f] text-white shadow-lg shadow-[#ff3b7f]/30'
                : 'bg-white/8 border-white/15 text-white/75 hover:text-white'
            }`}
          >
            {liveMotionPreview ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {liveMotionPreview ? 'LIVE GIF ON' : 'PREVIEW GIF MOTION'}
          </button>
        </div>

        {/* Selected Sticker Quick Floating Controls */}
        {activeStickerObj && (
          <div className="w-full mb-3 px-3 py-2 rounded-2xl bg-black/55 border border-[#00f5d4]/45 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-code text-[#00f5d4] font-bold">
              STICKER SELECTED (DRAG TO MOVE)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateSelectedSticker({
                    scale: Math.max(0.5, Number((activeStickerObj.scale - 0.15).toFixed(2))),
                  })
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Smaller"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedSticker({
                    scale: Math.min(2.2, Number((activeStickerObj.scale + 0.15).toFixed(2))),
                  })
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Bigger"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedSticker({ rotation: activeStickerObj.rotation - 15 })
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Rotate Left"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedSticker({ rotation: activeStickerObj.rotation + 15 })
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Rotate Right"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={deleteSelectedSticker}
                className="p-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 text-rose-300 cursor-pointer"
                title="Delete Sticker"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* THE STRIP CANVAS + DRAGGABLE STICKER OVERLAY */}
        <div
          ref={stageContainerRef}
          onClick={() => setSelectedStickerId(null)}
          className={`relative select-none touch-none rounded-xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/20 ${
            layout.cols === 2 ? 'w-full max-w-[490px]' : 'w-full max-w-[310px]'
          }`}
        >
          <canvas ref={previewCanvasRef} className="w-full h-auto block" />

          {/* Interactive Placed Stickers */}
          {placedStickers.map((placed) => {
            const def = allStickers.find((s) => s.id === placed.stickerId);
            if (!def) return null;
            const widthPct = ((baseStickerPx * placed.scale) / layout.canvasWidth) * 100;
            const isSelected = placed.instanceId === selectedStickerId;
            const wiggle = liveMotionPreview ? Math.sin(motionStep * Math.PI * 0.5) * 3.5 : 0;

            return (
              <div
                key={placed.instanceId}
                onPointerDown={(e) => handlePointerDownSticker(e, placed)}
                onPointerMove={handlePointerMoveSticker}
                onPointerUp={handlePointerUpSticker}
                style={{
                  left: `${placed.x * 100}%`,
                  top: `${placed.y * 100}%`,
                  width: `${widthPct}%`,
                  transform: `translate(-50%, -50%) rotate(${placed.rotation + wiggle}deg)`,
                }}
                className={`absolute aspect-square cursor-grab active:cursor-grabbing ${
                  isSelected
                    ? 'ring-2 ring-[#00f5d4] ring-offset-2 ring-offset-black/40 rounded-xl'
                    : 'hover:scale-105 transition-transform'
                }`}
              >
                <img
                  src={getStickerImageUrl(def)}
                  alt={def.name}
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)] pointer-events-none"
                />
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-white/45 font-mono-code text-center">
          TIP: TAP STICKERS TO RESIZE/ROTATE • DRAG ANYWHERE ON YOUR STRIP
        </p>
      </div>

      {/* RIGHT: CUSTOMIZATION & EXPORT STUDIO DECK */}
      <div className="lg:col-span-6 xl:col-span-7 bg-[#15151e]/90 border border-white/12 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-xl">
        {/* Compact Voice Sticker Agent Bar */}
        <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-[#0e2229] to-[#231428] border border-cyan-400/30 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={studioVoiceBusy}
            onClick={handleStudioSpeak}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-400 text-[#051923] font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            🎤 {studioVoiceBusy ? 'Working...' : 'Voice Sticker (3s)'}
          </button>
          <form
            className="flex-1 min-w-[180px] flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              const cmd = studioVoiceInput.trim();
              if (!cmd) return;
              setStudioVoiceInput('');
              void runStudioVoice({ commandText: cmd });
            }}
          >
            <input
              type="text"
              value={studioVoiceInput}
              onChange={(e) => setStudioVoiceInput(e.target.value)}
              placeholder='Try: "brighter", "darker", "sticker of otter"...'
              className="flex-1 bg-black/45 border border-white/15 rounded-xl px-2.5 py-1 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={studioVoiceBusy || !studioVoiceInput.trim()}
              className="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
            >
              Apply
            </button>
          </form>
          {Math.abs(adjustments.brightness - 1) > 0.02 && (
            <button
              type="button"
              onClick={onResetAdjustments}
              className="px-2 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-mono-code text-amber-200 cursor-pointer"
            >
              ☀️ {Math.round(adjustments.brightness * 100)}% ✕
            </button>
          )}
        </div>

        {/* Studio Tabs */}
        <div className="grid grid-cols-4 gap-2 p-1.5 rounded-2xl bg-black/40 border border-white/10 mb-5">
          {(
            [
              { id: 'frames', label: 'SG Frames', icon: Palette },
              { id: 'stickers', label: 'Stickers', icon: Sticker },
              { id: 'filters', label: 'Lens/Film', icon: Sliders },
              { id: 'export', label: 'Download', icon: Download },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#ff3b7f] to-[#ff6b4a] text-white shadow-md'
                    : 'text-white/65 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: SINGAPORE FRAMES & CAPTION */}
        {activeTab === 'frames' && (
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {FRAME_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFrameCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
                      frameCategory === cat.id
                        ? 'bg-white text-[#0d0d12] border-white'
                        : 'bg-white/5 border-white/12 text-white/70 hover:text-white'
                    }`}
                  >
                    {cat.emoji} {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[310px] overflow-y-auto pr-1">
                {filteredFrames.map((frame) => {
                  const active = frame.id === selectedFrame.id;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => {
                        onSelectFrame(frame);
                      }}
                      className={`group flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-white/12 border-[#00f5d4] ring-1 ring-[#00f5d4]'
                          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                      }`}
                    >
                      <div
                        className="w-12 h-12 rounded-xl shrink-0 border border-white/25 shadow-inner flex items-center justify-center text-[10px] font-mono-code font-extrabold text-white drop-shadow"
                        style={{ background: frame.previewGradient }}
                      >
                        {frame.badge.slice(0, 5)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-white truncate">
                            {frame.name}
                          </span>
                          {active && <Check className="w-4 h-4 text-[#00f5d4] shrink-0" />}
                        </div>
                        <p className="text-xs text-white/55 line-clamp-1">{frame.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Footer Caption + Quick Singlish Chips */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-mono-code uppercase text-white/70 font-bold">
                  ✍️ Strip Footer Caption
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-white/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSgTimestamp}
                    onChange={onToggleSgTimestamp}
                    className="accent-[#ff3b7f]"
                  />
                  Show SG +65 Date
                </label>
              </div>
              <input
                type="text"
                maxLength={36}
                value={caption}
                onChange={(e) => onChangeCaption(e.target.value)}
                placeholder={selectedFrame.defaultCaption}
                className="w-full px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#ff3b7f]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {SINGLISH_CAPTION_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onChangeCaption(chip)}
                    className="px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/14 border border-white/10 text-[11px] font-mono-code text-white/75 hover:text-white transition cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SINGLISH & LOCAL STICKERS */}
        {activeTab === 'stickers' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${allStickers.length})` },
                    ...(customStickers.length > 0
                      ? [{ id: 'custom' as const, label: `🪄 Scanned (${customStickers.length})` }]
                      : []),
                    { id: 'makan', label: '🧋 Makan & Kopi' },
                    { id: 'icons', label: '🦦 SG Icons' },
                    { id: 'singlish', label: '💬 Singlish' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStickerCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
                      stickerCategory === cat.id
                        ? 'bg-[#00f5d4] text-[#051923] border-[#00f5d4]'
                        : 'bg-white/5 border-white/12 text-white/70 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleStickerBomb}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 text-xs font-bold transition cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Sticker Bomb!
                </button>
                {placedStickers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStickers([]);
                      setSelectedStickerId(null);
                    }}
                    className="px-2.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition cursor-pointer"
                  >
                    Clear ({placedStickers.length})
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {filteredStickers.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => addSticker(stk.id)}
                  className="group flex flex-col items-center p-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.11] border border-white/10 hover:border-[#ff3b7f]/60 transition cursor-pointer"
                >
                  <img
                    src={getStickerImageUrl(stk)}
                    alt={stk.name}
                    className="w-16 h-16 object-contain group-hover:scale-110 transition-transform"
                  />
                  <span className="mt-1.5 text-[11px] font-semibold text-white/80 text-center line-clamp-1">
                    {stk.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FILTERS & DIGICAM LENS TOGGLES */}
        {activeTab === 'filters' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {FILTER_PRESETS.map((preset) => {
                const active = preset.id === selectedFilter.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectFilter(preset)}
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-[#ff3b7f]/25 to-[#7c3aed]/25 border-[#ff3b7f] text-white'
                        : 'bg-white/[0.04] border-white/10 text-white/75 hover:bg-white/[0.09]'
                    }`}
                  >
                    <div className="font-bold text-xs text-white mb-0.5">{preset.name}</div>
                    <div className="text-[10px] text-white/55">{preset.sgVibe}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={onToggleDateStamp}
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition cursor-pointer ${
                  showDateStamp
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-white/[0.04] border-white/10 text-white/70'
                }`}
              >
                <span className="text-xs font-bold">🧡 Retro CCD Date Stamp</span>
                <span className="font-mono-code text-xs font-extrabold">
                  {showDateStamp ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleLens05x}
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition cursor-pointer ${
                  lens05xVignette
                    ? 'bg-[#00f5d4]/15 border-[#00f5d4] text-[#00f5d4]'
                    : 'bg-white/[0.04] border-white/10 text-white/70'
                }`}
              >
                <span className="text-xs font-bold">🔮 0.5x Wide Edge Vignette</span>
                <span className="font-mono-code text-xs font-extrabold">
                  {lens05xVignette ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: EXPORT PNG & ANIMATED BOOMERANG GIF */}
        {activeTab === 'export' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#ff3b7f]/18 via-purple-600/12 to-[#00f5d4]/15 border border-white/15">
              <h3 className="font-display font-extrabold text-lg text-white mb-1">
                Your Shiok Strip is Ready! 🎉
              </h3>
              <p className="text-xs text-white/70">
                Download a print-sharp Life4Cuts PNG strip or export an animated Boomerang GIF for
                IG Stories, Telegram & TikTok.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex items-center justify-center gap-2.5 p-4 rounded-2xl bg-gradient-to-r from-[#ff3b7f] to-[#ff6b4a] text-white font-display font-extrabold text-sm shadow-lg shadow-[#ff3b7f]/25 hover:scale-[1.02] transition cursor-pointer"
              >
                <Download className="w-5 h-5" />
                Download High-Res PNG
              </button>

              <button
                type="button"
                onClick={handleShareOrCopy}
                className="flex items-center justify-center gap-2.5 p-4 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-display font-bold text-sm transition cursor-pointer"
              >
                <Share2 className="w-5 h-5 text-[#00f5d4]" />
                Share / Copy to Clipboard
              </button>

              <button
                type="button"
                disabled={Boolean(isExportingGif)}
                onClick={() => handleDownloadGif('live-strip')}
                className="flex flex-col items-center justify-center gap-1 p-4 rounded-2xl bg-[#00f5d4]/15 hover:bg-[#00f5d4]/25 border border-[#00f5d4]/50 text-[#00f5d4] transition cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-2 font-display font-extrabold text-sm">
                  <Film className="w-4 h-4" />
                  {isExportingGif === 'live-strip'
                    ? 'Encoding Live Strip GIF...'
                    : 'Animated Live-Strip GIF'}
                </div>
                <span className="text-[11px] text-white/65">
                  Full SG frame + moving burst windows
                </span>
              </button>

              <button
                type="button"
                disabled={Boolean(isExportingGif)}
                onClick={() => handleDownloadGif('cut-boomerang')}
                className="flex flex-col items-center justify-center gap-1 p-4 rounded-2xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-300 transition cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-2 font-display font-extrabold text-sm">
                  <Sparkles className="w-4 h-4" />
                  {isExportingGif === 'cut-boomerang'
                    ? 'Encoding Boomerang...'
                    : 'Cut-by-Cut Boomerang GIF'}
                </div>
                <span className="text-[11px] text-white/65">
                  Rapid 4:3 loop cycling all cuts
                </span>
              </button>
            </div>

            {exportSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono-code font-bold text-center">
                ✓ {exportSuccessMsg}
              </div>
            )}

            {/* Gemini AI Vision Roast + TTS + Nano Banana Image Remix */}
            <div className="mt-2 p-4 rounded-2xl bg-gradient-to-br from-[#1f1630] to-[#131826] border border-purple-400/35 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-extrabold text-purple-200">
                  ✨ GEMINI AI STUDIO MAGIC
                </span>
                <button
                  type="button"
                  disabled={aiRoastLoading}
                  onClick={handleAiBestieRoast}
                  className="px-3 py-1.5 rounded-full bg-pink-500/25 hover:bg-pink-500/40 border border-pink-400/50 text-xs font-bold text-pink-100 cursor-pointer disabled:opacity-50"
                >
                  {aiRoastLoading ? '🔍 Analyzing...' : '🔍 Bestie Roast + 🔊 Speak'}
                </button>
              </div>

              {aiRoastText && (
                <div className="p-2.5 rounded-xl bg-black/35 border border-pink-400/30 text-xs text-pink-100 italic">
                  "{aiRoastText}"
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-amber-300">
                  🍌 Nano Banana AI Style Remix:
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={aiRemixLoading}
                    onClick={() => handleNanoBananaRemix('neon_bugis')}
                    className="px-2 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    🌃 Neon Bugis
                  </button>
                  <button
                    type="button"
                    disabled={aiRemixLoading}
                    onClick={() => handleNanoBananaRemix('kopitiam_retro')}
                    className="px-2 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    ☕ Retro Kopitiam
                  </button>
                  <button
                    type="button"
                    disabled={aiRemixLoading}
                    onClick={() => handleNanoBananaRemix('y2k_cyber')}
                    className="px-2 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    💿 Y2K Cyber
                  </button>
                </div>
              </div>

              {aiRemixLoading && (
                <div className="text-xs text-amber-200 animate-pulse">
                  🍌 Nano Banana is restyling your photo...
                </div>
              )}

              {aiRemixUrl && (
                <div className="space-y-2">
                  <img
                    src={aiRemixUrl}
                    alt="Nano Banana Remix"
                    className="w-full max-h-64 object-contain rounded-xl border border-amber-400/40 bg-black/40"
                  />
                  <a
                    href={aiRemixUrl}
                    download={`shiok-cuts-remix-${Date.now()}.png`}
                    className="block text-center py-2 rounded-xl bg-amber-400 text-black font-bold text-xs"
                  >
                    ⬇️ Download AI Remix
                  </a>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 space-y-2">
                <button
                  type="button"
                  disabled={qrLoading}
                  onClick={handleGenerateQrCode}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-xs font-bold text-cyan-200 cursor-pointer disabled:opacity-50"
                >
                  <QrCode className="w-4 h-4" />
                  {qrLoading ? 'Generating QR Code...' : '📱 Get QR Code (Scan to Save on Phone)'}
                </button>
                {qrDataUrl && qrShareLink && (
                  <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white text-black">
                    <img src={qrDataUrl} alt="Scan to download photo strip" className="w-40 h-40" />
                    <a
                      href={qrShareLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-mono-code underline text-blue-700 break-all text-center"
                    >
                      {qrShareLink}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Persistent Quick Download Bar when on Frames/Stickers/Filters tabs */}
        {activeTab !== 'export' && (
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {exportSuccessMsg ? (
                <span className="text-xs font-mono-code text-emerald-300 font-bold">
                  ✓ {exportSuccessMsg}
                </span>
              ) : (
                <span className="text-xs text-white/50">
                  Frame: <strong className="text-white/85">{selectedFrame.name}</strong>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(isExportingGif)}
                onClick={() => handleDownloadGif('live-strip')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/16 border border-white/20 text-xs font-bold text-[#00f5d4] transition cursor-pointer disabled:opacity-50"
              >
                <Film className="w-3.5 h-3.5" />
                {isExportingGif ? 'Encoding GIF...' : 'Export GIF'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ff3b7f] to-[#ff6b4a] text-white text-xs font-display font-extrabold shadow-lg shadow-[#ff3b7f]/25 hover:scale-105 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
