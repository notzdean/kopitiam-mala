# SHIOK!CUTS 🇸🇬📸 — Singapore Gen-Z Photobooth

A Life4Cuts / 0.5x inspired self-photobooth web application built with **local Singapore nostalgia, Kopitiam culture, MRT commuter aesthetics, and Pasar Malam Y2K vibes** — ready for one-command deployment to **Google Cloud Run**.

## ✨ Features

- **3 Gen-Z Strip Formats**:
  - **Life4Cuts Strip (1×4)** classic vertical booth strip
  - **3-Cut Retro (1×3)** Far East Plaza / Bugis Neoprint strip
  - **0.5x Quad Grid (2×2)** IG Story card
- **Live Camera + Burst Motion + Fallbacks**:
  - Live WebRTC viewfinder (`getUserMedia`) with `3s / 5s / 10s` countdown, shutter flash, booth audio beeps, mirror toggle, and front/rear camera switch
  - Automatic **4-frame pre-shutter burst** capture per cut for real moving photobooth strips
  - **Instant SG Demo Poses** (test without a webcam!) & **Photo Upload** per slot
- **8 Y2K / Digicam / SG Film Filters**:
  - *0.5x Crisp*, *Digicam '04*, *Kopi Gold*, *Pasar Neon*, *HDB Kodak*, *Cyber Pink*, *ECP Breeze*, and *MRT Noir*, plus toggles for **Orange CCD Date Stamp** and **0.5x Wide Edge Vignette**
- **4 Singapore Frame Collections (8 Custom Frames)**:
  - **Heartland Nostalgia**: *Void Deck Mosaic (`BLK 888`)* & *Mama Shop ’99 (`#01-12`)*
  - **Kopitiam & Hawker Core**: *Nanyang Kopi Cup* & *Tissue Chope `#88`*
  - **SG Commuter / Urban**: *MRT System Line (`NS22 • EW12 • DT14`)* & *ERP `$2.00` Gantry*
  - **SG Y2K Cyber / Pasar Malam**: *Pasar Malam Neon* & *Bugis Neoprint ’03 (`NEOPRINT_SG.EXE`)*
- **16 Draggable Singlish & Local Stickers**:
  - *Kopi Peng Dabao*, *Milo Dinosaur*, *Curry Puff*, *Iced Gem Biscuit*, *Kaya Butter Toast*, *Tissue Chope!*, *ERP `$4.00`*, *Void Deck Oyen Cat*, *Marina Otter*, *Good Morning Towel*, *EZ-Link `$0.12`*, *SHIOK AH!*, *ALAMAK!*, *SWEE LAH ★*, *STEADY POM PI PI*, and *WALAO.EXE*
- **PNG + Dual Boomerang GIF Export**:
  - High-resolution print-ready **PNG**
  - **Animated Live-Strip GIF** (full Singapore frame with moving burst cuts)
  - **Cut-by-Cut Boomerang GIF** (rapid loop cycling through your cuts)

---

## 🚀 Run Locally

```bash
npm install
npm run dev
```

To test the exact Cloud Run production server locally on port `8080`:

```bash
npm run build
npm start
```

---

## ☁️ Deploy to Google Cloud Run (`asia-southeast1` Singapore)

Cloud Run automatically provisions `https://` TLS certificates, which browsers require for WebRTC camera access (`getUserMedia`).

```bash
gcloud run deploy shiok-cuts \
  --source . \
  --region asia-southeast1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080
```
