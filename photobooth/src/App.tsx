import React, { useState } from 'react';
import { Camera, Grid2x2, Layers, Sparkles } from 'lucide-react';
import { CameraBooth } from './components/CameraBooth';
import { StripStudio } from './components/StripStudio';
import { FILTER_PRESETS } from './data/filters';
import { FRAME_THEMES } from './data/frames';
import { LAYOUT_LIST, STRIP_LAYOUTS } from './data/layouts';
import {
  CapturedShot,
  FilterPreset,
  FrameTheme,
  PlacedSticker,
  StickerDefinition,
  StripLayoutId,
} from './types/photobooth';

export function App() {
  const [stage, setStage] = useState<'booth' | 'studio'>('booth');
  const [layoutId, setLayoutId] = useState<StripLayoutId>('4cut-vertical');
  const [selectedFilter, setSelectedFilter] = useState<FilterPreset>(FILTER_PRESETS[1]); // Digicam '04 default!
  const [selectedFrame, setSelectedFrame] = useState<FrameTheme>(FRAME_THEMES[0]); // Void Deck Mosaic default!

  const [shots, setShots] = useState<(CapturedShot | undefined)[]>([
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
  const [placedStickers, setPlacedStickers] = useState<PlacedSticker[]>([]);
  const [customStickers, setCustomStickers] = useState<StickerDefinition[]>([]);
  const [caption, setCaption] = useState<string>('');

  const [showDateStamp, setShowDateStamp] = useState<boolean>(true);
  const [showSgTimestamp, setShowSgTimestamp] = useState<boolean>(true);
  const [lens05xVignette, setLens05xVignette] = useState<boolean>(true);

  const handleAddScannedSticker = (sticker: StickerDefinition) => {
    setCustomStickers((prev) => [sticker, ...prev]);
    const idx = placedStickers.length % 4;
    const cornerSpots = [
      { x: 0.16, y: 0.17, rot: -10 },
      { x: 0.84, y: 0.34, rot: 11 },
      { x: 0.17, y: 0.62, rot: -8 },
      { x: 0.83, y: 0.80, rot: 9 },
    ];
    const spot = cornerSpots[idx];
    setPlacedStickers((prev) => [
      ...prev,
      {
        instanceId: `scan-inst-${Date.now()}`,
        stickerId: sticker.id,
        x: spot.x,
        y: spot.y,
        scale: 1.05,
        rotation: spot.rot,
      },
    ]);
  };

  const layout = STRIP_LAYOUTS[layoutId];

  const handleSelectLayout = (nextId: StripLayoutId) => {
    setLayoutId(nextId);
    const spec = STRIP_LAYOUTS[nextId];
    setShots((prev) => {
      const copy = prev.slice(0, spec.shotCount);
      while (copy.length < spec.shotCount) copy.push(undefined);
      return copy;
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* TOP SINGAPORE PERANAKAN MARQUEE TICKER */}
      <div className="bg-gradient-to-r from-[#9e2a2b] via-[#d97706] to-[#0f766e] text-amber-50 py-1.5 overflow-hidden border-b border-amber-200/25">
        <div className="animate-marquee font-mono-code text-[11px] font-bold tracking-wider uppercase">
          <span className="mx-6">
            🇸🇬 SHIOK!CUTS • ✌️ V-SIGN SNAP • 🗣️ SAY "CHEERS!" • KOPITIAM • VOID DECK • MRT
          </span>
          <span className="mx-6">
            🇸🇬 SHIOK!CUTS • ✌️ V-SIGN SNAP • 🗣️ SAY "CHEERS!" • KOPITIAM • VOID DECK • MRT
          </span>
        </div>
      </div>

      {/* HEADER NAVIGATION & LAYOUT SELECTOR */}
      <header className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ff3b7f] via-[#ff6b4a] to-[#facc15] flex items-center justify-center shadow-lg shadow-[#ff3b7f]/30 rotate-[-4deg]">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white">
                SHIOK<span className="text-[#ff3b7f]">!</span>CUTS
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-red-600/30 border border-red-400/40 font-mono-code text-[10px] font-bold text-amber-300">
                🇸🇬 +65
              </span>
            </div>
          </div>
        </div>

        {/* Strip Format Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#102124]/90 border border-amber-200/20 rounded-2xl p-1 shadow-lg">
            {LAYOUT_LIST.map((item) => {
              const active = item.id === layoutId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectLayout(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#0e0e12] shadow'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {item.cols === 2 ? (
                    <Grid2x2 className="w-3.5 h-3.5" />
                  ) : (
                    <Layers className="w-3.5 h-3.5" />
                  )}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>

          {/* Step Switcher */}
          <div className="flex items-center bg-[#102124]/90 border border-amber-200/20 rounded-2xl p-1 shadow-lg">
            <button
              type="button"
              onClick={() => setStage('booth')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                stage === 'booth'
                  ? 'bg-[#ff3b7f] text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              1. 📸 Snap
            </button>
            <button
              type="button"
              onClick={() => setStage('studio')}
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                stage === 'studio'
                  ? 'bg-[#00f5d4] text-[#051923]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              2. ✨ Studio
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-12 flex-1">
        {stage === 'booth' ? (
          <CameraBooth
            layout={layout}
            selectedFilter={selectedFilter}
            onSelectFilter={setSelectedFilter}
            shots={shots}
            onUpdateShots={setShots}
            showDateStamp={showDateStamp}
            onToggleDateStamp={() => setShowDateStamp((v) => !v)}
            lens05xVignette={lens05xVignette}
            onToggleLens05x={() => setLens05xVignette((v) => !v)}
            customStickers={customStickers}
            onAddScannedSticker={handleAddScannedSticker}
            onProceedToStudio={() => setStage('studio')}
          />
        ) : (
          <StripStudio
            layout={layout}
            shots={shots}
            selectedFrame={selectedFrame}
            onSelectFrame={setSelectedFrame}
            selectedFilter={selectedFilter}
            onSelectFilter={setSelectedFilter}
            placedStickers={placedStickers}
            customStickers={customStickers}
            onUpdateStickers={setPlacedStickers}
            caption={caption}
            onChangeCaption={setCaption}
            showDateStamp={showDateStamp}
            onToggleDateStamp={() => setShowDateStamp((v) => !v)}
            showSgTimestamp={showSgTimestamp}
            onToggleSgTimestamp={() => setShowSgTimestamp((v) => !v)}
            lens05xVignette={lens05xVignette}
            onToggleLens05x={() => setLens05xVignette((v) => !v)}
            onBackToCamera={() => setStage('booth')}
          />
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/10 py-4 text-center text-xs text-white/40 font-mono-code">
        SHIOK!CUTS SINGAPORE • BUILT FOR CLOUD RUN • KOPI PENG POWERED ☕🇸🇬
      </footer>
    </div>
  );
}

export default App;
