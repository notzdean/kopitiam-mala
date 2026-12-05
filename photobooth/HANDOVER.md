# SHIOK!CUTS — Session Handover

**Project:** `SHIOK!CUTS` — Singapore Gen-Z Photobooth Web App  
**Workspace Path:** `C:\Users\Tran Nguyen Ngoc Nhu\.gemini\antigravity\scratch\shiok-cuts`  
**Target Deployment:** Google Cloud Run (`asia-southeast1`, port `8080`)

---

## 1. Tech Stack & Dependencies

- **Frontend:** React 19, TypeScript (`~5.7.2`), Vite (`^6.2.0`), Tailwind CSS v4 (`@tailwindcss/vite` `^4.0.9`)
- **Icons & Media:** `lucide-react` (`^0.475.0`), `gifenc` (`^1.0.3` for client-side GIF quantization & encoding)
- **Production Server & Container:** Zero-dependency Node.js HTTP static server (`server.mjs`) with gzip compression, `Permissions-Policy: camera=(self)`, `/healthz` endpoint, and multi-stage `node:22-alpine` `Dockerfile`.

---

## 2. Architecture & File Map

| File | Responsibility |
| :--- | :--- |
| [index.html](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/index.html) | App shell + Google Fonts (`Plus Jakarta Sans`, `Syne`, `JetBrains Mono`, `Silkscreen`, `Instrument Serif`) |
| [src/index.css](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/index.css) | Tailwind v4 import, Y2K/neon dark background, shutter flash & marquee animations |
| [src/types/photobooth.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/types/photobooth.ts) | Core TypeScript types (`StripLayoutSpec`, `FrameTheme`, `FilterPreset`, `StickerDefinition`, `PlacedSticker`, `CapturedShot`) |
| [src/types/gifenc.d.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/types/gifenc.d.ts) | TypeScript module declarations for `gifenc` |
| [src/App.tsx](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/App.tsx) | Top-level state (`stage`: `'booth' \| 'studio'`, `layoutId`, `selectedFilter`, `selectedFrame`, `shots`, `placedStickers`, `caption`, toggles) |
| [src/components/CameraBooth.tsx](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/components/CameraBooth.tsx) | Live WebRTC camera (`getUserMedia`), `3s/5s/10s` countdown, 4-frame pre-shutter burst capture, mirror/facing-mode toggles, single-slot retake, file upload, and Demo Poses trigger |
| [src/components/StripStudio.tsx](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/components/StripStudio.tsx) | Interactive strip preview, pointer-drag/resize/rotate stickers, Sticker Bomb, SG frame & caption editor, live GIF motion preview, PNG download, Web Share/clipboard copy, and dual GIF export |
| [src/data/layouts.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/data/layouts.ts) | `4cut-vertical` (`600×1760`), `3cut-vertical` (`600×1450`), `2x2-grid` (`1080×1020`) + `getSlotRect()` |
| [src/data/filters.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/data/filters.ts) | 8 Y2K/Digicam/SG film presets (*0.5x Crisp*, *Digicam '04*, *Kopi Gold*, *Pasar Neon*, *HDB Kodak*, *Cyber Pink*, *ECP Breeze*, *MRT Noir*) |
| [src/data/frames.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/data/frames.ts) | 8 frames across 4 SG categories (`heartland`, `kopitiam`, `commuter`, `y2k-pasar`) |
| [src/data/stickers.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/data/stickers.ts) | 16 custom inline SVG stickers (`makan`, `icons`, `singlish`) + `stickerToDataUrl()` |
| [src/utils/canvasRenderer.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/utils/canvasRenderer.ts) | Procedural canvas rendering for SG frame artwork, filters, grain, halation, vignette, CCD date stamp, and stickers (`renderStripToCanvas`) |
| [src/utils/gifExporter.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/utils/gifExporter.ts) | `generatePhotoboothGif()` supporting `'live-strip'` (ping-pong burst on full strip) and `'cut-boomerang'` (4:3 cut-by-cut loop) |
| [src/utils/demoPoses.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/utils/demoPoses.ts) | Procedural 4-frame animated demo shots (`generateDemoShots`) for testing without a webcam |
| [src/utils/soundEffects.ts](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/src/utils/soundEffects.ts) | Web Audio API synthesized countdown beeps and shutter sound |
| [server.mjs](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/server.mjs) | Cloud Run production static server (`PORT=8080`, `/healthz`, SPA fallback) |
| [Dockerfile](file:///C:/Users/Tran%20Nguyen%20Ngoc%20Nhu/.gemini/antigravity/scratch/shiok-cuts/Dockerfile) | Multi-stage `node:22-alpine` build & runtime image |

---

## 3. Verification Status

- **Passed:** `npm run build` (`tsc -b && vite build`) succeeded with exit code `0`, generating `dist/`.
- **Passed:** `node --check server.mjs` succeeded with exit code `0`.
- **Not Yet Verified:**
  - Live browser visual & camera testing (`npm run dev` / `npm start`)
  - Live HTTP probe against `server.mjs` (a sandboxed background `Start-Process` test failed with connection refused)
  - Docker container build (`docker build`) and Cloud Run deployment (`gcloud run deploy`)

---

## 4. Suggested Next Steps for Continuation

1. **Set Active Workspace:** Open `C:\Users\Tran Nguyen Ngoc Nhu\.gemini\antigravity\scratch\shiok-cuts` as the active workspace in Antigravity.
2. **Run & Inspect Locally:** Start `npm run dev` (outside sandbox if opening in your local browser) to test camera permissions, 0.5x vignette, sticker drag/rotate, and PNG/GIF exports.
3. **Ideas for Next Features:**
   - **QR Code / Ephemeral Link Sharing:** Upload finished strip PNG/GIF to a Cloud Storage bucket (or add a backend endpoint in `server.mjs`) and generate a scannable QR code for mobile download.
   - **Custom Text / Speech Bubble & User Sticker Upload:** Allow users to type custom Singlish speech bubbles or upload PNG stickers.
   - **Undo / Redo & Layer Ordering:** Add undo/redo history and bring-to-front/send-to-back for stickers in `StripStudio.tsx`.
   - **Deploy to Cloud Run:**
     ```bash
     gcloud run deploy shiok-cuts --source . --region asia-southeast1 --allow-unauthenticated --port 8080
     ```

---

## 5. Starter Prompt for Your Next Session

> Continue working on `SHIOK!CUTS` in `C:\Users\Tran Nguyen Ngoc Nhu\.gemini\antigravity\scratch\shiok-cuts`. Read `HANDOVER.md` first for the full architecture and current status. Next, I want to: [describe your next feature or Cloud Run deployment step].
