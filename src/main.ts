import { sfx } from './audio';
import { PasarMalamClawGame, PlushieDef } from './clawMachine';
import { HandGestureController } from './handControl';
import {
  BASE_INFO,
  DRINK_INFO,
  generateCustomerOrder,
  INGREDIENT_MAP,
  INGREDIENTS,
  LOCATIONS,
  SPICE_INFO,
  UPGRADES,
} from './data';
import { getIngredientSpriteUrl, KopitiamSceneRenderer } from './pixelArt';
import {
  BaseType,
  BasketState,
  CustomerOrder,
  DrinkType,
  KopitiamTable,
  ReceiptResult,
  SpiceLevel,
  StationTab,
} from './types';

class KopitiamMalaGame {
  private root: HTMLElement;
  private sceneRenderer!: KopitiamSceneRenderer;

  // Persistent Progression State
  private day = 1;
  private cash = 24.0;
  private rating = 4.5;
  private currentLocationIdx = 0;
  private unlockedLocations = new Set<string>(['bedok']);
  private upgrades: Record<string, number> = {
    turbo_wok: 0,
    drink_kaki: 0,
    tray_uncle: 0,
    bib_gourmand: 0,
  };

  // Shift State
  private ordersPerDay = 5;
  private ordersServedToday = 0;
  private dayEarned = 0;
  private currentOrder: CustomerOrder | null = null;
  private activeTab: StationTab = 'chiller';
  private basket: BasketState = this.freshBasket();

  // PoV Drag-and-Drop State
  private dragIngredientId: string | null = null;
  private dragGhostEl: HTMLElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private isDraggingOverBowl = false;

  // Wok Minigame State
  private isWokCooking = false;
  private wokProgress = 0; // 0 to 100
  private wokDir = 1;

  // Kopitiam Tables
  private tables: KopitiamTable[] = [
    { id: 0, status: 'empty', timer: 0 },
    { id: 1, status: 'eating', timer: 18, dinerAppearance: { skin: '#f1c27d', hair: '#1c1c1c', hairStyle: 'buzz', shirt: '#3e5c38', accent: '#273c24' }, isSpicySweating: true },
    { id: 2, status: 'empty', timer: 0 },
    { id: 3, status: 'dirty', timer: 0 },
  ];

  // Modals
  private showIntroModal = true;
  private lastReceipt: ReceiptResult | null = null;
  private showShopModal = false;
  private dayEndMode = false;
  private activeActivity: 'mala' | 'photobooth' | 'claw' = 'mala';
  private clawGame!: PasarMalamClawGame;
  private wonPlushies: PlushieDef[] = [];
  private chatOpen = false;
  private chatHistory: { role: 'user' | 'model'; text: string; links?: { title: string; uri: string }[] }[] = [
    {
      role: 'model',
      text: 'Supper Kaki here! Ask me for real Singapore Mala spots, late-night supper, or photobooths near you!',
    },
  ];
  private chatLoading = false;
  private custVoiceOn = true;
  private voiceRecording = false;
  private cultureLoading = false;
  private cultureCard: { explanation?: string; slang?: { term: string; meaning: string }[] } | null = null;
  private handControl!: HandGestureController;

  private lastFrameTime = performance.now();

  constructor(root: HTMLElement) {
    this.root = root;
    this.handControl = new HandGestureController({
      onWokWave: () => {
        if (this.activeTab === 'wok' && this.currentOrder) {
          if (!this.isWokCooking) this.startWokIgnite();
          else this.finishWokAndServe();
        }
      },
      onThumbsUp: () => {
        if (this.activeActivity === 'claw') {
          this.clawGame.dropClaw();
          return;
        }
        if (this.showIntroModal) {
          document.getElementById('btn-start-game')?.click();
        } else if (this.lastReceipt) {
          this.dismissReceipt();
        } else if (this.activeTab === 'wok' && this.currentOrder) {
          if (!this.isWokCooking) this.startWokIgnite();
          else this.finishWokAndServe();
        }
      },
      onHandMove: (normX) => {
        if (this.activeActivity === 'claw' && this.clawGame) {
          this.clawGame.steerNormalized(normX);
        }
      },
      onHeadTilt: (dir) => {
        const order: StationTab[] = ['chiller', 'scale', 'wok'];
        const idx = order.indexOf(this.activeTab);
        const nextIdx = dir === 'next' ? Math.min(2, idx + 1) : Math.max(0, idx - 1);
        if (nextIdx !== idx) this.switchTab(order[nextIdx]);
      },
      onStatusChange: (active, label) => {
        const btn = document.getElementById('btn-hand-mode');
        if (btn) {
          btn.textContent = label;
          btn.classList.toggle('success', active);
        }
      },
    });
    this.buildShell();
    this.bindKeyboard();
    requestAnimationFrame((t) => this.loop(t));
  }

  private switchActivity(act: 'mala' | 'photobooth' | 'claw'): void {
    if (act === 'photobooth' && this.handControl.isActive()) {
      this.handControl.stop();
    }
    this.activeActivity = act;
    document.querySelectorAll('.activity-tab').forEach((b) => {
      b.classList.toggle('active', (b as HTMLElement).dataset.activity === act);
    });
    document.getElementById('mala-activity')!.style.display = act === 'mala' ? 'block' : 'none';
    document.getElementById('photobooth-activity')!.style.display = act === 'photobooth' ? 'block' : 'none';
    document.getElementById('claw-activity')!.style.display = act === 'claw' ? 'flex' : 'none';
    sfx.setActivityTrack(act);
    if (act === 'claw') this.updateClawHud();
  }
  private freshBasket(): BasketState {
    return {
      scoops: {},
      weighed: false,
      waterTrickLevel: 0,
      trickCaught: false,
      selectedBase: 'dry',
      selectedSpice: 'zhongla',
      modifiers: {
        lessOil: false,
        noCoriander: false,
        extraPeanut: false,
      },
      selectedDrink: 'none',
      wokCooked: false,
      wokQuality: 'raw',
      wokScore: 0,
    };
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <nav class="activity-switcher">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="activity-brand">🇸🇬 SG GEN-Z HANGOUT</span>
          <span style="font-size:10px;padding:3px 9px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.4);color:#7dd3fc;font-weight:700;">⚡ Gemini 4 • 🎙️ Audio + Lyria 3</span>
        </div>
        <div class="activity-tabs">
          <button class="activity-tab active" data-activity="mala">🍜 1. Heng Heng Mala</button>
          <button class="activity-tab" data-activity="photobooth">📸 2. SHIOK!CUTS Photobooth</button>
          <button class="activity-tab" data-activity="claw">🕹️ 3. Pasar Malam Claw</button>
        </div>
      </nav>

      <div id="mala-activity">
      <header class="hud-bar">
        <div class="brand-title">
          <span>🔥 兴兴麻辣香锅</span>
          <span id="hud-location" style="font-size:10px;color:#ffe082;"></span>
        </div>
        <div class="hud-stats">
          <div class="stat-pill" id="hud-day">DAY 1</div>
          <div class="stat-pill" id="hud-cash">💵 $24.00</div>
          <div class="stat-pill" id="hud-rating">⭐ 4.5</div>
          <div class="stat-pill" id="hud-shift">🍜 0 / 5</div>
        </div>
        <div class="hud-controls">
          <button class="pixel-btn" id="btn-voice-order" title="Speak your customer's Mala order in Singlish (Gemini Audio)">🎙️ Voice Order</button>
          <button class="pixel-btn success" id="btn-cust-voice" title="Toggle Gemini 3.8 TTS customer speech">🗣️ Voice: ON</button>
          <button class="pixel-btn" id="btn-hand-mode" title="Control with hand gestures via webcam">🖐️ Hand Mode</button>
          <button class="pixel-btn" id="btn-bgm" title="Gemini Lyria 3 Singapore soundtrack">🎵 Lyria BGM</button>
          <button class="pixel-btn" id="btn-lyria-remix" title="Compose fresh track live with Lyria 3">✨ Remix</button>
          <button class="pixel-btn" id="btn-sfx">🔊 SFX</button>
          <button class="pixel-btn gold" id="btn-shop">🏪 STALL SHOP</button>
        </div>
      </header>

      <section class="scene-wrapper">
        <canvas id="kopitiam-canvas"></canvas>
        <div class="scene-hint-overlay">
          <span class="scene-badge">Click tables: 🧻 Chope • 🧹 Clear</span>
        </div>
        <aside class="customer-speech-card" id="order-panel"></aside>
      </section>

      <main class="main-grid-full">
        <section class="workbench-column">
          <nav class="station-tabs">
            <button class="station-tab active" data-tab="chiller">🧊 1. CHILLER [1]</button>
            <button class="station-tab" data-tab="scale">⚖️ 2. WEIGH SCALE [2]</button>
            <button class="station-tab" data-tab="wok">🔥 3. WOK & SERVE [3]</button>
          </nav>
          <div class="station-body" id="station-panel"></div>
        </section>
      </main>

      <div id="modal-layer"></div>
      </div>

      <div id="photobooth-activity" style="display:none;">
        <iframe
          id="photobooth-frame"
          title="SHIOK!CUTS Photobooth"
          src="/photobooth/"
          allow="camera *; microphone *; clipboard-write"
          class="photobooth-iframe"
        ></iframe>
      </div>

      <section id="claw-activity" class="claw-stage" style="display:none;">
        <div class="claw-header-bar">
          <div>
            <span style="font-size:15px;font-weight:800;color:#fde047;">🕹️ PASAR MALAM CLAW • 夜市抓娃娃</span>
            <span id="claw-status" style="margin-left:10px;font-size:12px;color:#86efac;">Point/Steer + Pinch or Drop!</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="stat-pill" id="claw-wallet">💵 $24.00</span>
            <button class="pixel-btn" id="btn-claw-hand">🖐️ Hand Mode</button>
          </div>
        </div>
        <div class="claw-canvas-wrap">
          <canvas id="claw-canvas"></canvas>
        </div>
        <div class="claw-controls-bar">
          <button class="pixel-btn" id="btn-claw-left">⬅ LEFT</button>
          <button class="pixel-btn gold" id="btn-claw-drop" style="padding:10px 22px;font-size:13px;">⬇️ DROP CLAW ($2.00)</button>
          <button class="pixel-btn" id="btn-claw-right">RIGHT ➡</button>
        </div>
        <div class="claw-shelf" id="claw-shelf">
          <span style="font-size:11px;color:#cbd5e1;">🏆 SG Plushies Won: None yet — grab one!</span>
        </div>
      </section>

      <button class="kaki-fab" id="btn-kaki-fab">💬 🇸🇬 Supper Kaki AI</button>
      <aside class="kaki-drawer" id="kaki-drawer" style="display:none;"></aside>
    `;

    const canvas = document.getElementById('kopitiam-canvas') as HTMLCanvasElement;
    this.sceneRenderer = new KopitiamSceneRenderer(canvas);

    canvas.addEventListener('click', (e) => {
      const tableId = this.sceneRenderer.getClickedTableId(e.clientX, e.clientY);
      if (tableId !== null) {
        this.handleTableClick(tableId);
      }
    });

    document.getElementById('btn-hand-mode')!.addEventListener('click', () => {
      this.handControl.toggle();
    });

    const clawCanvas = document.getElementById('claw-canvas') as HTMLCanvasElement;
    this.clawGame = new PasarMalamClawGame(clawCanvas, {
      onWin: (plushie) => {
        this.cash = Number((this.cash + plushie.reward).toFixed(2));
        this.wonPlushies.push(plushie);
        this.updateHud();
        this.updateClawHud();
      },
      onSpendPlay: () => {
        if (this.cash < 2) return false;
        this.cash = Number((this.cash - 2).toFixed(2));
        this.updateHud();
        this.updateClawHud();
        return true;
      },
      onStatus: (msg) => {
        const el = document.getElementById('claw-status');
        if (el) el.textContent = msg;
      },
    });
    clawCanvas.addEventListener('mousemove', (e) => {
      const r = clawCanvas.getBoundingClientRect();
      this.clawGame.steerNormalized((e.clientX - r.left) / r.width);
    });
    clawCanvas.addEventListener('click', () => this.clawGame.dropClaw());
    document.getElementById('btn-claw-left')!.addEventListener('click', () => this.clawGame.moveBy(-48));
    document.getElementById('btn-claw-right')!.addEventListener('click', () => this.clawGame.moveBy(48));
    document.getElementById('btn-claw-drop')!.addEventListener('click', () => this.clawGame.dropClaw());
    document.getElementById('btn-claw-hand')!.addEventListener('click', async () => {
      const active = await this.handControl.toggle();
      const b = document.getElementById('btn-claw-hand');
      if (b) b.textContent = active ? '🖐️ Hand Mode ON' : '🖐️ Hand Mode';
    });

    document.getElementById('btn-voice-order')!.addEventListener('click', () => {
      void this.captureVoiceCommand('order');
    });

    document.getElementById('btn-cust-voice')!.addEventListener('click', (e) => {
      this.custVoiceOn = !this.custVoiceOn;
      if (!this.custVoiceOn) sfx.stopVoice();
      const el = e.currentTarget as HTMLButtonElement;
      el.textContent = this.custVoiceOn ? '🗣️ Voice: ON' : '🗣️ Voice: OFF';
      el.classList.toggle('success', this.custVoiceOn);
    });

    document.getElementById('btn-bgm')!.addEventListener('click', (e) => {
      const playing = sfx.toggleBgm();
      (e.currentTarget as HTMLButtonElement).textContent = playing ? '🎵 Lyria: ON' : '🎵 Lyria BGM';
      (e.currentTarget as HTMLButtonElement).classList.toggle('success', playing);
    });

    document.getElementById('btn-lyria-remix')!.addEventListener('click', async (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      btn.disabled = true;
      btn.textContent = '🎵 Composing...';
      const ok = await sfx.remixLyriaTrack(this.activeActivity);
      btn.disabled = false;
      btn.textContent = ok ? '✨ Remixed!' : '✨ Remix';
      const bgmBtn = document.getElementById('btn-bgm');
      if (ok && bgmBtn) {
        bgmBtn.textContent = '🎵 Lyria: ON';
        bgmBtn.classList.add('success');
      }
      setTimeout(() => {
        btn.textContent = '✨ Remix';
      }, 2500);
    });

    document.getElementById('btn-sfx')!.addEventListener('click', (e) => {
      const muted = sfx.toggleMute();
      (e.currentTarget as HTMLButtonElement).textContent = muted ? '🔇 MUTED' : '🔊 SFX';
    });

    document.getElementById('btn-shop')!.addEventListener('click', () => {
      this.dayEndMode = false;
      this.showShopModal = true;
      this.renderModal();
    });

    document.getElementById('btn-kaki-fab')!.addEventListener('click', () => {
      this.chatOpen = !this.chatOpen;
      this.renderKakiChat();
    });

    document.querySelectorAll('.activity-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = (btn as HTMLElement).dataset.activity as 'mala' | 'photobooth' | 'claw';
        this.switchActivity(act);
      });
    });

    document.querySelectorAll('.station-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).dataset.tab as StationTab;
        this.switchTab(tab);
      });
    });

    this.updateHud();
    this.renderOrderPanel();
    this.renderStationPanel();
    this.renderModal();
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.showIntroModal || this.showShopModal) return;
      if (this.lastReceipt) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.dismissReceipt();
        }
        return;
      }
      if (e.key === '1') this.switchTab('chiller');
      else if (e.key === '2') this.switchTab('scale');
      else if (e.key === '3') this.switchTab('wok');
      else if (e.key === ' ' && this.activeTab === 'wok') {
        e.preventDefault();
        if (!this.isWokCooking) {
          this.startWokIgnite();
        } else {
          this.finishWokAndServe();
        }
      }
    });
  }

  private switchTab(tab: StationTab): void {
    if (this.isWokCooking && tab !== 'wok') return;
    this.activeTab = tab;
    if (tab === 'scale' && !this.basket.weighed && this.getTotalScoops() > 0) {
      this.basket.weighed = true;
      sfx.playScaleBeep();
    }
    document.querySelectorAll('.station-tab').forEach((b) => {
      b.classList.toggle('active', (b as HTMLElement).dataset.tab === tab);
    });
    this.renderStationPanel();
  }

  private spawnNextCustomer(): void {
    this.currentOrder = generateCustomerOrder(this.day, this.upgrades.bib_gourmand);
    this.cultureCard = null;
    this.cultureLoading = false;
    this.basket = this.freshBasket();
    this.isWokCooking = false;
    this.wokProgress = 0;

    // Pre-mark a kopitiam table as needing tissue chope if requested!
    if (this.currentOrder.needsChope) {
      let target = this.tables.find((t) => t.status === 'empty');
      if (!target) {
        target = this.tables[0];
        target.status = 'empty';
      }
      target.status = 'need_chope';
    }

    this.switchTab('chiller');
    this.updateHud();
    this.renderOrderPanel();
    this.renderStationPanel();
    if (this.custVoiceOn && this.currentOrder) {
      void this.speakText(this.currentOrder.dialogue, this.currentOrder.archetype);
    }
  }

  private handleTableClick(tableId: number): void {
    const t = this.tables[tableId];
    if (!t) return;

    if (t.status === 'need_chope') {
      t.status = 'choped';
      sfx.playTissueSlap();
      if (this.currentOrder && this.currentOrder.needsChope) {
        this.currentOrder.chopeFulfilled = true;
      }
      this.sceneRenderer.addPopup(35 + tableId * 48, 72, '🧻 CHOPED!', '#69f0ae');
      this.renderOrderPanel();
    } else if (t.status === 'empty' && this.currentOrder?.needsChope && !this.currentOrder.chopeFulfilled) {
      t.status = 'choped';
      this.currentOrder.chopeFulfilled = true;
      this.tables.forEach((tb) => {
        if (tb.status === 'need_chope') tb.status = 'empty';
      });
      sfx.playTissueSlap();
      this.sceneRenderer.addPopup(35 + tableId * 48, 72, '🧻 CHOPED!', '#69f0ae');
      this.renderOrderPanel();
    } else if (t.status === 'dirty') {
      t.status = 'empty';
      this.cash += 0.8;
      this.dayEarned += 0.8;
      sfx.playScoop(4);
      this.sceneRenderer.addPopup(35 + tableId * 48, 72, '+$0.80 CLEAR!', '#ffd54f');
      this.updateHud();
    }
  }

  private chopeAnyTableQuick(): void {
    const target =
      this.tables.find((t) => t.status === 'need_chope') ||
      this.tables.find((t) => t.status === 'empty') ||
      this.tables[0];
    target.status = 'need_chope';
    this.handleTableClick(target.id);
  }

  private getTotalScoops(): number {
    return Object.values(this.basket.scoops).reduce((a, b) => a + b, 0);
  }

  private calculatePricing(): {
    grams: number;
    ingredientSubtotal: number;
    baseSurcharge: number;
    trickDelta: number;
    drinkPrice: number;
    customerBill: number;
  } {
    let grams = 0;
    let ingredientSubtotal = 0;
    for (const [id, count] of Object.entries(this.basket.scoops)) {
      if (count <= 0) continue;
      const def = INGREDIENT_MAP[id];
      const g = def.gramsPerScoop * count;
      grams += g;
      ingredientSubtotal += (g * def.pricePer100g) / 100;
    }

    const baseSurcharge = grams > 0 ? BASE_INFO[this.basket.selectedBase].surcharge : 0;
    let trickDelta = 0;
    if (grams > 0) {
      if (this.basket.waterTrickLevel === 1) {
        grams += 85;
        trickDelta = 2.4;
      } else if (this.basket.waterTrickLevel === -1) {
        grams = Math.max(40, grams - 30);
        trickDelta = -0.6;
      }
    }

    const drinkPrice = DRINK_INFO[this.basket.selectedDrink].price;
    const customerBill = Math.max(0, ingredientSubtotal + baseSurcharge + trickDelta + drinkPrice);

    return {
      grams,
      ingredientSubtotal,
      baseSurcharge,
      trickDelta,
      drinkPrice,
      customerBill,
    };
  }

  private addScoop(id: string, delta: number): void {
    if (!this.currentOrder) return;
    const cur = this.basket.scoops[id] || 0;
    const next = Math.max(0, Math.min(4, cur + delta));
    if (next === cur) return;

    if (next === 0) delete this.basket.scoops[id];
    else this.basket.scoops[id] = next;

    // Changing ingredients requires re-checking scale!
    this.basket.weighed = false;
    this.basket.trickCaught = false;

    if (delta > 0) {
      sfx.playScoop(next);
      const isWanted = Boolean(this.currentOrder.wantedIngredients[id]);
      this.sceneRenderer.triggerDropSplash(INGREDIENT_MAP[id]?.color || '#80deea', isWanted);
    } else {
      sfx.playRemove();
    }

    this.renderOrderPanel();
    this.renderStationPanel();
  }

  private selectWaterTrick(level: number): void {
    if (!this.currentOrder || this.getTotalScoops() === 0) return;
    this.basket.weighed = true;
    this.basket.waterTrickLevel = level;
    this.basket.trickCaught = false;

    if (level === 1) {
      sfx.playSneakyWater();
      // Roll immediately if eagle-eye customer spots your thumb/water!
      if (Math.random() < this.currentOrder.eagleEye) {
        this.basket.trickCaught = true;
        sfx.playAngryAuntie();
        this.sceneRenderer.addPopup(265, 52, 'OI! HEAVY SCALE?!', '#ff1744');
      } else {
        this.sceneRenderer.addPopup(296, 52, '🤫 SNEAK +$2.40!', '#ffd54f');
      }
    } else if (level === -1) {
      sfx.playScaleBeep();
      this.sceneRenderer.addPopup(296, 52, '💧 DRAINED CLEAN!', '#69f0ae');
    } else {
      sfx.playScaleBeep();
    }

    this.renderStationPanel();
  }

  private getSweetSpotRange(): [number, number] {
    // Turbo wok upgrade widens the SHIOK WOK HEI sweet spot!
    const bonus = this.upgrades.turbo_wok * 5;
    return [Math.max(38, 55 - bonus), Math.min(88, 80 + Math.floor(bonus / 2))];
  }

  private startWokIgnite(): void {
    if (!this.currentOrder || this.getTotalScoops() === 0) return;
    if (!this.basket.weighed) {
      // Auto-weigh honestly if player skipped tab 2
      this.basket.weighed = true;
    }
    this.isWokCooking = true;
    this.wokProgress = 5;
    this.wokDir = 1;
    sfx.playWokSizzle(0.75);
    this.renderStationPanel();
  }

  private finishWokAndServe(): void {
    if (!this.isWokCooking || !this.currentOrder) return;
    this.isWokCooking = false;
    sfx.playWokSizzle(0.35);
    this.sceneRenderer.triggerWokTossBurst(this.getBasketIds());

    const [sweetMin, sweetMax] = this.getSweetSpotRange();
    const p = this.wokProgress;
    if (p >= sweetMin && p <= sweetMax) {
      this.basket.wokQuality = 'shiok';
      this.sceneRenderer.addPopup(305, 38, '🔥 SHIOK WOK HEI!!', '#69f0ae');
    } else if (p > sweetMax) {
      this.basket.wokQuality = 'burnt';
      this.sceneRenderer.addPopup(305, 38, '💀 CHAO TA BURNT!', '#ff5252');
    } else if (p >= 32) {
      this.basket.wokQuality = 'ok';
      this.sceneRenderer.addPopup(305, 38, '🥢 COOKED OK!', '#ffd54f');
    } else {
      this.basket.wokQuality = 'raw';
      this.sceneRenderer.addPopup(305, 38, '🥶 UNDERCOOKED!', '#80d8ff');
    }
    this.basket.wokCooked = true;
    this.evaluateAndServeOrder();
  }

  private evaluateAndServeOrder(): void {
    const order = this.currentOrder;
    if (!order) return;

    const loc = LOCATIONS[this.currentLocationIdx];
    const pricing = this.calculatePricing();
    const notes: string[] = [];
    let scorePoints = 100;
    let tip = 0;
    let penalty = 0;

    // 1. Check Ingredients Accuracy
    let missingCount = 0;
    let extraCount = 0;
    for (const [id, wanted] of Object.entries(order.wantedIngredients)) {
      const got = this.basket.scoops[id] || 0;
      if (got < wanted) missingCount += wanted - got;
      else if (got > wanted) extraCount += got - wanted;
    }
    for (const [id, got] of Object.entries(this.basket.scoops)) {
      if (!order.wantedIngredients[id] && got > 0) {
        extraCount += got;
      }
    }

    if (missingCount === 0 && extraCount === 0) {
      notes.push('✅ Swee lah! Exact chiller picks!');
      tip += 1.2;
    } else {
      if (missingCount > 0) {
        notes.push(`❌ Alamak, forgot ${missingCount} scoop(s) leh`);
        scorePoints -= missingCount * 18;
      }
      if (extraCount > 0) {
        notes.push(`⚠️ Eh, added ${extraCount} extra scoop(s) lor`);
        scorePoints -= extraCount * 12;
      }
    }

    // 2. Check Base & Spice Level
    if (this.basket.selectedBase === order.wantedBase) {
      notes.push(`✅ Correct ${BASE_INFO[order.wantedBase].name}`);
    } else {
      notes.push(`❌ Wrong Base (${BASE_INFO[this.basket.selectedBase].name})`);
      scorePoints -= 25;
    }

    if (this.basket.selectedSpice === order.wantedSpice) {
      notes.push(`✅ Exact Spice (${SPICE_INFO[order.wantedSpice].name})`);
    } else {
      notes.push(`🌶️ Wrong Spice! Wanted ${SPICE_INFO[order.wantedSpice].name}`);
      scorePoints -= 22;
    }

    // 3. Check Auntie / Gym Bro Modifiers
    const mWanted = order.modifiers;
    const mGot = this.basket.modifiers;
    if (
      mWanted.lessOil === mGot.lessOil &&
      mWanted.noCoriander === mGot.noCoriander &&
      mWanted.extraPeanut === mGot.extraPeanut
    ) {
      if (mWanted.lessOil || mWanted.noCoriander || mWanted.extraPeanut) {
        notes.push('✅ Nailed special Auntie/custom request!');
        tip += 1.0;
      }
    } else {
      notes.push('⚠️ Missed special oil/coriander/peanut instruction');
      scorePoints -= 15;
    }

    // 4. Scale Trickery & Budget Check!
    let trickBonus = 0;
    if (this.basket.waterTrickLevel === 1) {
      if (this.basket.trickCaught) {
        notes.push('🤬 CAUGHT adding chiller water on scale! (-$3.50 refund)');
        penalty += 3.5;
        scorePoints -= 38;
      } else {
        notes.push('🤫 Cheeky heavy scale worked! (+$2.40)');
        trickBonus = 2.4;
      }
    } else if (this.basket.waterTrickLevel === -1) {
      if (order.eagleEye >= 0.7) {
        notes.push('👵 Eagle-Eye customer impressed you drained water! (+$2.20 tip)');
        tip += 2.2;
      } else {
        notes.push('💧 Drained chiller water (-$0.60 honest weight)');
      }
    }

    if (pricing.customerBill > order.budgetCap + 1.5 && !this.basket.trickCaught) {
      notes.push(`💸 "Uncle why $${pricing.customerBill.toFixed(2)}?! Over my $${order.budgetCap.toFixed(2)} budget!"`);
      scorePoints -= 16;
    }

    // 5. Wok Hei Stir-Fry Quality
    if (this.basket.wokQuality === 'shiok') {
      notes.push('🔥 SHIOK WOK HEI! Smoky fragrant perfection (+$1.80 tip)');
      tip += 1.8;
    } else if (this.basket.wokQuality === 'burnt') {
      notes.push('💀 Dried chilies burnt chao ta!');
      scorePoints -= 26;
    } else if (this.basket.wokQuality === 'raw') {
      notes.push('🥶 Maggi & meat still half raw!');
      scorePoints -= 28;
    }

    // 6. Drink Stall Combo & Tissue Chope Side-Quest
    let drinkBonus = 0;
    if (order.wantedDrink !== 'none') {
      if (this.basket.selectedDrink === order.wantedDrink) {
        drinkBonus = this.upgrades.drink_kaki * 1.0;
        tip += 0.8 + drinkBonus;
        notes.push(`🧋 Ice-cold ${DRINK_INFO[order.wantedDrink].name} combo!`);
      } else {
        notes.push(`🥵 Forgot their ${DRINK_INFO[order.wantedDrink].name}!`);
        scorePoints -= 14;
      }
    } else if (this.basket.selectedDrink !== 'none' && this.basket.selectedSpice === 'dala') {
      tip += 1.0;
      notes.push('🧊 Life-saving iced drink upsell for Da La!');
    }

    if (order.needsChope) {
      if (order.chopeFulfilled) {
        tip += 1.5;
        notes.push('🧻 Choped kopitiam seat with tissue packet! (+$1.50)');
      } else {
        scorePoints -= 14;
        notes.push('🪑 No seat choped—had to eat standing up!');
      }
    }

    // Apply Location & Famous Sticker Tip Multipliers
    const famousMult = 1 + this.upgrades.bib_gourmand * 0.25;
    tip = Number((tip * loc.tipMultiplier * famousMult).toFixed(2));
    if (scorePoints < 55) tip = 0;

    const stars = Math.max(1, Math.min(5, Math.round(scorePoints / 20)));
    const foodEarned = pricing.ingredientSubtotal + pricing.baseSurcharge + (this.basket.waterTrickLevel === -1 ? -0.6 : 0);
    const totalEarned = Math.max(0, Number((foodEarned + pricing.drinkPrice + trickBonus + tip - penalty).toFixed(2)));

    this.cash = Number((this.cash + totalEarned).toFixed(2));
    this.dayEarned = Number((this.dayEarned + totalEarned).toFixed(2));
    this.rating = Number(Math.max(1.0, Math.min(5.0, this.rating * 0.82 + stars * 0.18)).toFixed(1));
    this.ordersServedToday++;

    // Seat diner at a choped or empty table!
    const seat =
      this.tables.find((t) => t.status === 'choped') ||
      this.tables.find((t) => t.status === 'empty');
    if (seat) {
      seat.status = 'eating';
      seat.timer = 16;
      seat.dinerAppearance = order.appearance;
      seat.isSpicySweating = this.basket.selectedSpice === 'dala';
    }

    if (stars >= 4) sfx.playCashRegister();
    else if (stars <= 2) sfx.playAngryAuntie();
    else sfx.playScaleBeep();

    this.sceneRenderer.addPopup(275, 65, `+$${totalEarned.toFixed(2)}`, '#ffd54f');

    let reaction = 'Steady lah boss, shiok Mala! Confirm plus chop come back again!';
    if (this.basket.trickCaught) {
      reaction = 'OI UNCLE! You splash chiller water on scale right?! Walao eh, report you on Stomp ah!';
    } else if (stars === 5) {
      reaction =
        order.archetype === 'food_critic'
          ? 'WAH 5/5 STARS SIA!! Best Wok Hei Mala in Singapore—confirm viral on TikTok tonight!'
          : 'POWER LAH BOSS!! Wok Hei solid, spice shiok until shiok, confirm jio whole kampung come!';
    } else if (stars <= 2) {
      reaction = 'Walao eh uncle, cook until all haywire sia... next time I go Chinatown eat better lor.';
    }

    this.lastReceipt = {
      customerName: order.name,
      customerTitle: order.title,
      subtotal: Number(foodEarned.toFixed(2)),
      drinkPrice: pricing.drinkPrice,
      trickBonus,
      tip,
      penalty,
      totalEarned,
      stars,
      reaction,
      notes,
    };

    this.currentOrder = null;
    this.updateHud();
    this.renderOrderPanel();
    this.renderModal();

    // Fetch dynamic Singlish reaction from Gemini backend when configured
    this.fetchGeminiReaction({
      customerName: order.name,
      customerTitle: order.title,
      location: loc.name,
      stars,
      spice: SPICE_INFO[this.basket.selectedSpice].name,
      wokQuality: this.basket.wokQuality,
      trickCaught: this.basket.trickCaught,
      notes,
    });
  }

  private async fetchGeminiReaction(payload: {
    customerName: string;
    customerTitle: string;
    location: string;
    stars: number;
    spice: string;
    wokQuality: string;
    trickCaught: boolean;
    notes: string[];
  }): Promise<void> {
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.reaction && this.lastReceipt && this.lastReceipt.customerName === payload.customerName) {
        this.lastReceipt.reaction = data.reaction;
        const quoteEl = document.getElementById('receipt-reaction-text');
        if (quoteEl) quoteEl.textContent = `"${data.reaction}"`;
        if (this.custVoiceOn) {
          void this.speakText(data.reaction, 'supper_kaki');
        }
      }
    } catch {
      // Offline / dev mode fallback already shown
    }
  }

  private dismissReceipt(): void {
    this.lastReceipt = null;
    if (this.ordersServedToday >= this.ordersPerDay) {
      // End of Day Shift -> Pay Stall Rent & Open Night Upgrade Shop!
      const rent = LOCATIONS[this.currentLocationIdx].rentPerDay;
      this.cash = Number(Math.max(0, this.cash - rent).toFixed(2));
      this.dayEndMode = true;
      this.showShopModal = true;
      this.updateHud();
      this.renderModal();
    } else {
      this.renderModal();
      this.spawnNextCustomer();
    }
  }

  private startNextDay(): void {
    this.day++;
    this.ordersServedToday = 0;
    this.dayEarned = 0;
    this.ordersPerDay = Math.min(8, 5 + Math.floor(this.day / 2));
    this.showShopModal = false;
    this.dayEndMode = false;
    this.renderModal();
    this.spawnNextCustomer();
  }

  private updateHud(): void {
    const loc = LOCATIONS[this.currentLocationIdx];
    document.getElementById('hud-location')!.textContent = `📍 ${loc.name}`;
    document.getElementById('hud-day')!.textContent = `DAY ${this.day}`;
    document.getElementById('hud-cash')!.textContent = `💵 $${this.cash.toFixed(2)}`;
    document.getElementById('hud-rating')!.textContent = `⭐ ${this.rating.toFixed(1)}`;
    document.getElementById('hud-shift')!.textContent = `🍜 ${this.ordersServedToday} / ${this.ordersPerDay}`;
  }

  private renderOrderPanel(): void {
    const panel = document.getElementById('order-panel')!;
    const order = this.currentOrder;
    if (!order) {
      panel.innerHTML = `
        <div style="text-align:center;padding:30px 10px;color:#5d4037;">
          <div style="font-size:28px;">🍜</div>
          <div style="font-size:11px;margin-top:8px;">Preparing wok & wiping counter...</div>
        </div>
      `;
      return;
    }

    const patPct = Math.max(0, Math.min(100, (order.patience / order.maxPatience) * 100));
    const patColor = patPct > 50 ? '#2e7d32' : patPct > 25 ? '#f57f17' : '#d50000';

    const wantedChips = Object.entries(order.wantedIngredients)
      .map(([id, count]) => {
        const def = INGREDIENT_MAP[id];
        const got = this.basket.scoops[id] || 0;
        const cls = got === count ? 'matched' : got > count ? 'over' : '';
        return `
          <span class="wanted-chip ${cls}">
            <img src="${getIngredientSpriteUrl(id)}" alt="${def.name}" />
            <span>${def.name} x${count} (${got}/${count})</span>
          </span>
        `;
      })
      .join('');

    const baseDone = this.basket.selectedBase === order.wantedBase ? 'done' : '';
    const spiceDone = this.basket.selectedSpice === order.wantedSpice ? 'done' : '';

    const modTags: string[] = [];
    if (order.modifiers.lessOil) {
      modTags.push(`<span class="chit-tag ${this.basket.modifiers.lessOil ? 'done' : ''}">💧 Less Oil/Salt</span>`);
    }
    if (order.modifiers.noCoriander) {
      modTags.push(`<span class="chit-tag ${this.basket.modifiers.noCoriander ? 'done' : ''}">🚫 NO Coriander!</span>`);
    }
    if (order.modifiers.extraPeanut) {
      modTags.push(`<span class="chit-tag ${this.basket.modifiers.extraPeanut ? 'done' : ''}">🥜 Extra Peanut</span>`);
    }
    if (order.wantedDrink !== 'none') {
      modTags.push(
        `<span class="chit-tag ${this.basket.selectedDrink === order.wantedDrink ? 'done' : ''}">🧋 +${DRINK_INFO[order.wantedDrink].name}</span>`
      );
    }

    panel.innerHTML = `
      <div class="customer-header">
        <div>
          <div class="customer-name">${order.name}</div>
          <div class="customer-role">${order.title} • Max ~$${order.budgetCap.toFixed(2)} ${order.eagleEye >= 0.7 ? '• 👀 Watching' : '• 📱 Distracted'}</div>
        </div>
        <div class="patience-wrap">
          <span>PATIENCE</span>
          <div class="patience-bar">
            <div class="patience-fill" id="patience-fill-bar" style="width:${patPct}%;background:${patColor};"></div>
          </div>
        </div>
      </div>

      <div class="speech-bubble">"${order.dialogue}"</div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="pixel-btn" id="btn-hear-cust" style="font-size:11px;padding:4px 9px;">🔊 Hear Customer</button>
        <button class="pixel-btn" id="btn-decode-culture" style="font-size:11px;padding:4px 9px;" ${
          this.cultureLoading ? 'disabled' : ''
        }>${this.cultureLoading ? '⚡ Decoding...' : '⚡ Decode Slang (Gemini 4)'}</button>
      </div>

      ${
        this.cultureCard
          ? `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:7px 9px;font-size:11px;color:#0f172a;line-height:1.35;">
              <div style="font-weight:700;color:#1d4ed8;margin-bottom:3px;">🇸🇬 SG Culture Note (Gemini 4)</div>
              <div>${this.cultureCard.explanation || ''}</div>
              ${
                this.cultureCard.slang && this.cultureCard.slang.length > 0
                  ? `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;">${this.cultureCard.slang
                      .map(
                        (s) =>
                          `<span style="background:#e0f2fe;padding:2px 6px;border-radius:6px;font-size:10px;"><strong>${s.term}:</strong> ${s.meaning}</span>`
                      )
                      .join('')}</div>`
                  : ''
              }
            </div>`
          : ''
      }

      ${
        order.needsChope && !order.chopeFulfilled
          ? `<button class="pixel-btn danger chope-alert-btn" id="btn-quick-chope">🧻 CHOPE SEAT (+$1.50)</button>`
          : order.needsChope && order.chopeFulfilled
          ? `<div style="font-size:11px;color:#1b5e20;background:#c8e6c9;padding:4px 8px;border-radius:6px;">✅ Seat Choped</div>`
          : ''
      }

      <div class="wanted-list">${wantedChips}</div>

      <div class="chit-tags">
        <span class="chit-tag ${baseDone}">🍲 ${BASE_INFO[order.wantedBase].name}</span>
        <span class="chit-tag ${spiceDone}">${SPICE_INFO[order.wantedSpice].chilies} ${SPICE_INFO[order.wantedSpice].name}</span>
        ${modTags.join('')}
      </div>
    `;

    const quickChope = document.getElementById('btn-quick-chope');
    if (quickChope) {
      quickChope.addEventListener('click', () => this.chopeAnyTableQuick());
    }
    document.getElementById('btn-hear-cust')?.addEventListener('click', () => {
      if (this.currentOrder) void this.speakText(this.currentOrder.dialogue, this.currentOrder.archetype);
    });
    document.getElementById('btn-decode-culture')?.addEventListener('click', () => {
      void this.decodeOrderCulture();
    });
  }

  private async speakText(text: string, archetype = 'supper_kaki'): Promise<void> {
    if (sfx.muted || !text) return;
    const voiceName = archetype === 'auntie' || archetype === 'cbd_ol' ? 'Aoede' : 'Puck';
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName }),
      });
      const data = await res.json();
      if (data?.audioDataUrl) sfx.playVoiceDataUrl(data.audioDataUrl);
    } catch {
      // ignore offline TTS error
    }
  }

  private async decodeOrderCulture(): Promise<void> {
    if (!this.currentOrder || this.cultureLoading) return;
    this.cultureLoading = true;
    this.renderOrderPanel();
    try {
      const dishes = Object.keys(this.currentOrder.wantedIngredients).map((id) => INGREDIENT_MAP[id]?.name || id);
      const res = await fetch('/api/culture-decode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerTitle: this.currentOrder.title,
          dialogue: this.currentOrder.dialogue,
          dishes,
        }),
      });
      const data = await res.json();
      if (data?.explanation) {
        this.cultureCard = data;
      }
    } catch {
      this.cultureCard = { explanation: 'Authentic Singapore kopitiam Singlish!' };
    } finally {
      this.cultureLoading = false;
      this.renderOrderPanel();
    }
  }

  private async captureVoiceCommand(target: 'order' | 'kaki'): Promise<void> {
    if (this.voiceRecording || !navigator.mediaDevices?.getUserMedia) return;
    const orderBtn = document.getElementById('btn-voice-order') as HTMLButtonElement | null;
    const kakiMicBtn = document.getElementById('btn-kaki-voice') as HTMLButtonElement | null;
    this.voiceRecording = true;
    if (orderBtn) orderBtn.textContent = '🔴 Listening 4s...';
    if (kakiMicBtn) kakiMicBtn.textContent = '🔴 4s';

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.start();
      await new Promise((r) => setTimeout(r, 4200));
      await new Promise<void>((resolve) => {
        rec.onstop = () => resolve();
        rec.stop();
      });
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const audioBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });

      if (target === 'order') {
        if (orderBtn) orderBtn.textContent = '⚡ Parsing Audio...';
        const res = await fetch('/api/voice-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64 }),
        });
        const data = await res.json();
        if (Array.isArray(data.ingredientIds)) {
          for (const id of data.ingredientIds) {
            if (INGREDIENT_MAP[id]) this.addScoop(id, 1);
          }
        }
        if (data.base && BASE_INFO[data.base as BaseType]) this.basket.selectedBase = data.base;
        if (data.spice && SPICE_INFO[data.spice as SpiceLevel]) this.basket.selectedSpice = data.spice;
        if (data.drink && DRINK_INFO[data.drink as DrinkType]) this.basket.selectedDrink = data.drink;
        this.renderOrderPanel();
        this.renderStationPanel();
        this.sceneRenderer.addPopup(270, 55, `🎙️ ${data.transcript || 'Voice Order Added!'}`, '#4ade80');
        if (data.replyAudioDataUrl) sfx.playVoiceDataUrl(data.replyAudioDataUrl);
      } else {
        this.chatLoading = true;
        this.renderKakiChat();
        const res = await fetch('/api/audio-ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64 }),
        });
        const data = await res.json();
        if (data.transcript) this.chatHistory.push({ role: 'user', text: `🎤 "${data.transcript}"` });
        this.chatHistory.push({ role: 'model', text: data.reply || 'Shiok lah!' });
        this.chatLoading = false;
        this.renderKakiChat();
        if (data.replyAudioDataUrl) sfx.playVoiceDataUrl(data.replyAudioDataUrl);
      }
    } catch {
      this.sceneRenderer.addPopup(260, 55, '🎤 Allow mic permission for Voice Audio!', '#fca5a5');
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
      this.voiceRecording = false;
      if (orderBtn) orderBtn.textContent = '🎙️ Voice Order';
      if (kakiMicBtn) kakiMicBtn.textContent = '🎤';
    }
  }

  private renderStationPanel(): void {
    const container = document.getElementById('station-panel')!;
    if (!this.currentOrder) {
      container.innerHTML = `<div style="padding:24px;text-align:center;color:#90a4ae;">Waiting for customer at counter...</div>`;
      return;
    }

    if (this.activeTab === 'chiller') {
      this.renderChillerTab(container);
    } else if (this.activeTab === 'scale') {
      this.renderScaleTab(container);
    } else {
      this.renderWokTab(container);
    }
  }

  private getBasketIds(): string[] {
    const ids: string[] = [];
    for (const [id, count] of Object.entries(this.basket.scoops)) {
      for (let i = 0; i < count; i++) ids.push(id);
    }
    return ids;
  }

  private clearDragGhost(): void {
    if (this.dragGhostEl) {
      this.dragGhostEl.remove();
      this.dragGhostEl = null;
    }
    this.dragIngredientId = null;
    this.dragMoved = false;
    this.isDraggingOverBowl = false;
  }

  private renderChillerTab(container: HTMLElement): void {
    const cardsHtml = INGREDIENTS.map((ing) => {
      const count = this.basket.scoops[ing.id] || 0;
      return `
        <button class="tray-card tier-${ing.tier}" data-ing="${ing.id}" title="Drag up into counter bowl or click +1 | Right-click -1">
          ${count > 0 ? `<span class="scoop-badge">x${count}</span>` : ''}
          <img src="${getIngredientSpriteUrl(ing.id)}" alt="${ing.name}" />
          <div class="tray-name">${ing.zh}<br/>${ing.name}</div>
          <div class="tray-price">$${ing.pricePer100g.toFixed(2)}</div>
        </button>
      `;
    }).join('');

    const basketEntries = Object.entries(this.basket.scoops).filter(([, c]) => c > 0);
    const totalScoops = this.getTotalScoops();

    const basketChips =
      basketEntries.length === 0
        ? `<span style="font-size:11px;color:#fcd34d;">👆 Drag food with steel tongs up into the counter bowl (or click)</span>`
        : basketEntries
            .map(([id, count]) => {
              const def = INGREDIENT_MAP[id];
              return `
                <span class="bowl-sprite-chip" data-remove="${id}" title="Click to remove 1">
                  <img src="${getIngredientSpriteUrl(id)}" alt="${def.name}" />
                  <span>${def.name} x${count} ✕</span>
                </span>
              `;
            })
            .join('');

    container.innerHTML = `
      <div class="chiller-case">
        <div class="tier-header">
          <span>🥬 $1.80 • 🥩 $2.80 • 🦐 $3.80 / 100g</span>
          <span>Right-click tray = -1</span>
        </div>
        <div class="chiller-grid">${cardsHtml}</div>
      </div>

      <div class="compact-basket-bar">
        <div class="bowl-items-pile" style="justify-content:flex-start;flex:1;">${basketChips}</div>
        <button class="pixel-btn primary" id="btn-to-scale" style="padding:8px 14px;white-space:nowrap;" ${
          basketEntries.length === 0 ? 'disabled' : ''
        }>
          ⚖️ WEIGH BOWL (${totalScoops}) ➔
        </button>
      </div>
    `;

    container.querySelectorAll('.tray-card').forEach((card) => {
      const id = (card as HTMLElement).dataset.ing!;
      card.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.addScoop(id, -1);
      });

      card.addEventListener('pointerdown', (e) => {
        const pe = e as PointerEvent;
        if (pe.button !== 0) return;
        pe.preventDefault();
        this.clearDragGhost();
        this.dragIngredientId = id;
        this.dragStartX = pe.clientX;
        this.dragStartY = pe.clientY;
        this.dragMoved = false;

        const onMove = (me: PointerEvent) => {
          if (!this.dragIngredientId) return;
          const dist = Math.hypot(me.clientX - this.dragStartX, me.clientY - this.dragStartY);
          if (dist > 6 && !this.dragMoved) {
            this.dragMoved = true;
            const ghost = document.createElement('div');
            ghost.className = 'drag-ghost';
            ghost.innerHTML = `
              <svg class="steel-tongs-svg" viewBox="0 0 64 46" width="54" height="38">
                <defs>
                  <linearGradient id="tongSteel" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f8fafc"/>
                    <stop offset="50%" stop-color="#94a3b8"/>
                    <stop offset="100%" stop-color="#475569"/>
                  </linearGradient>
                </defs>
                <path d="M58 6 C38 8 24 18 10 26" stroke="url(#tongSteel)" stroke-width="5" stroke-linecap="round" fill="none"/>
                <path d="M58 6 C42 22 28 32 14 38" stroke="url(#tongSteel)" stroke-width="5" stroke-linecap="round" fill="none"/>
                <circle cx="57" cy="6" r="3.5" fill="#e2e8f0" stroke="#334155" stroke-width="1.5"/>
              </svg>
              <img src="${getIngredientSpriteUrl(this.dragIngredientId)}" alt="" />
            `;
            document.body.appendChild(ghost);
            this.dragGhostEl = ghost;
          }
          if (this.dragMoved && this.dragGhostEl) {
            this.dragGhostEl.style.left = `${me.clientX}px`;
            this.dragGhostEl.style.top = `${me.clientY}px`;
            this.isDraggingOverBowl = this.sceneRenderer.isPointOverCounterBowl(me.clientX, me.clientY);
          }
        };

        const onUp = (ue: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          const droppedId = this.dragIngredientId;
          const moved = this.dragMoved;
          const overBowl = this.sceneRenderer.isPointOverCounterBowl(ue.clientX, ue.clientY);
          this.clearDragGhost();
          if (!droppedId) return;

          if (!moved || overBowl) {
            this.addScoop(droppedId, 1);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    container.querySelectorAll('.bowl-sprite-chip').forEach((pill) => {
      pill.addEventListener('click', () => {
        const id = (pill as HTMLElement).dataset.remove!;
        this.addScoop(id, -1);
      });
    });

    document.getElementById('btn-to-scale')!.addEventListener('click', () => {
      this.switchTab('scale');
    });
  }

  private renderScaleTab(container: HTMLElement): void {
    const order = this.currentOrder!;
    const pricing = this.calculatePricing();
    const catchPct = Math.round(order.eagleEye * 100);
    const overBudget = pricing.customerBill > order.budgetCap + 1.5;

    container.innerHTML = `
      <div class="scale-unit">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;">
          <span><strong>SG DIGITAL HAWKER SCALE</strong> (Model HX-888)</span>
          <span>Customer Budget Hint: <strong>~$${order.budgetCap.toFixed(2)}</strong></span>
        </div>

        <div class="led-screen">
          <div class="led-cell">
            <span class="led-label">WEIGHT (g)</span>
            <span class="led-value">${pricing.grams}g</span>
          </div>
          <div class="led-cell">
            <span class="led-label">BASE + ADDON</span>
            <span class="led-value">$${(pricing.baseSurcharge + pricing.drinkPrice).toFixed(2)}</span>
          </div>
          <div class="led-cell">
            <span class="led-label">TOTAL SGD</span>
            <span class="led-value ${overBudget ? '' : 'green'}">$${pricing.customerBill.toFixed(2)}</span>
          </div>
        </div>

        <div style="font-size:10px;color:#37474f;">
          Choose how you weigh the Red Plastic Basket:
        </div>

        <div class="scale-tricks-grid">
          <button class="trick-card ${this.basket.waterTrickLevel === 0 ? 'selected' : ''}" data-trick="0">
            <div class="trick-title">✅ Honest Weigh</div>
            <div class="trick-desc">0% risk</div>
          </button>

          <button class="trick-card ${this.basket.waterTrickLevel === -1 ? 'selected' : ''}" data-trick="-1">
            <div class="trick-title">💧 Drain Water (-$0.60)</div>
            <div class="trick-desc">+$2.20 tip from Aunties</div>
          </button>

          <button class="trick-card ${this.basket.waterTrickLevel === 1 ? 'selected' : ''}" data-trick="1">
            <div class="trick-title">🤫 Heavy Scale (+$2.40)</div>
            <div class="trick-desc">Catch risk: <strong>${catchPct}%</strong></div>
          </button>
        </div>

        ${
          this.basket.trickCaught
            ? `<div style="background:#b71c1c;color:#fff;padding:7px;font-size:10px;">🤬 ALAMAK! ${order.name} spotted your heavy thumb on the scale! (-$3.50 refund penalty)</div>`
            : ''
        }

        <div style="display:flex;justify-content:space-between;gap:8px;">
          <button class="pixel-btn" id="btn-back-chiller">⬅ ADJUST CHILLER</button>
          <button class="pixel-btn primary" id="btn-to-wok" ${this.getTotalScoops() === 0 ? 'disabled' : ''}>
            🔥 LOCK PRICE & STIR-FRY WOK ➔
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll('.trick-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number((btn as HTMLElement).dataset.trick);
        this.selectWaterTrick(lvl);
      });
    });

    document.getElementById('btn-back-chiller')!.addEventListener('click', () => this.switchTab('chiller'));
    document.getElementById('btn-to-wok')!.addEventListener('click', () => this.switchTab('wok'));
  }

  private renderWokTab(container: HTMLElement): void {
    const [sweetMin, sweetMax] = this.getSweetSpotRange();

    const baseButtons = (Object.keys(BASE_INFO) as BaseType[])
      .map((b) => {
        const info = BASE_INFO[b];
        return `<button class="choice-btn ${this.basket.selectedBase === b ? 'active' : ''}" data-base="${b}">
          ${info.zh}<br/>${info.name}
        </button>`;
      })
      .join('');

    const spiceButtons = (Object.keys(SPICE_INFO) as SpiceLevel[])
      .map((s) => {
        const info = SPICE_INFO[s];
        return `<button class="choice-btn ${this.basket.selectedSpice === s ? 'active' : ''}" data-spice="${s}">
          ${info.chilies} ${info.name}
        </button>`;
      })
      .join('');

    const drinkButtons: { id: DrinkType; label: string; icon?: string }[] = [
      { id: 'none', label: 'No Drink ($0)' },
      { id: 'teh_peng', label: 'Teh Peng (+$2.20)', icon: getIngredientSpriteUrl('teh_peng') },
      { id: 'limau_peng', label: 'Limau Peng (+$2.00)', icon: getIngredientSpriteUrl('limau_peng') },
    ];

    container.innerHTML = `
      <div class="wok-options-row">
        <div class="option-group">
          <div class="group-label">1. WOK / SOUP BASE</div>
          <div class="choice-grid">${baseButtons}</div>
        </div>
        <div class="option-group">
          <div class="group-label">2. SPICE LEVEL (辣度)</div>
          <div class="choice-grid">${spiceButtons}</div>
        </div>
      </div>

      <div class="wok-options-row">
        <div class="option-group">
          <div class="group-label">3. SPECIAL REQUEST TOGGLES</div>
          <div class="mods-bar">
            <button class="choice-btn ${this.basket.modifiers.lessOil ? 'active' : ''}" id="mod-oil">💧 Less Oil/Salt</button>
            <button class="choice-btn ${this.basket.modifiers.noCoriander ? 'active' : ''}" id="mod-coriander">🚫 No Coriander</button>
            <button class="choice-btn ${this.basket.modifiers.extraPeanut ? 'active' : ''}" id="mod-peanut">🥜 Extra Peanut</button>
          </div>
        </div>

        <div class="option-group">
          <div class="group-label">4. UNCLE MUTHU DRINK COMBO</div>
          <div class="drink-cards">
            ${drinkButtons
              .map(
                (d) => `
              <button class="drink-btn ${this.basket.selectedDrink === d.id ? 'active' : ''}" data-drink="${d.id}">
                ${d.icon ? `<img src="${d.icon}" alt="" />` : ''}
                <span>${d.label}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="wok-minigame">
        <div style="display:flex;justify-content:space-between;font-size:10px;">
          <span>🔥 <strong>WOK HEI STIR-FRY METER</strong> (Stop needle in GREEN zone!)</span>
          <span style="color:#69f0ae;">Sweet Spot: ${sweetMin}% - ${sweetMax}%</span>
        </div>

        <div class="wok-meter-track" style="background:linear-gradient(90deg, #455a64 0%, #455a64 32%, #ffb300 32%, #fb8c00 ${sweetMin}%, #00e676 ${sweetMin}%, #00c853 ${sweetMax}%, #d50000 ${sweetMax}%, #3e0000 100%);">
          <div class="wok-needle" id="wok-needle" style="left:${this.wokProgress}%;"></div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:4px;">
          <span style="font-size:9px;color:#b0bec5;">Shortcut: Press <strong>[SPACE]</strong> to Ignite & Toss!</span>
          ${
            !this.isWokCooking
              ? `<button class="pixel-btn primary" id="btn-wok-action" ${this.getTotalScoops() === 0 ? 'disabled' : ''}>
                  🔥 IGNITE WOK BURNER! [SPACE]
                </button>`
              : `<button class="pixel-btn success" id="btn-wok-action">
                  🥢 TOSS & SERVE MALA BOWL! [SPACE]
                </button>`
          }
        </div>
      </div>
    `;

    container.querySelectorAll('[data-base]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.isWokCooking) return;
        const chosenBase = (btn as HTMLElement).dataset.base as BaseType;
        this.basket.selectedBase = chosenBase;
        if (chosenBase === 'tomato' || chosenBase === 'collagen') {
          this.basket.selectedSpice = 'bula';
        } else if (this.basket.selectedSpice === 'bula') {
          this.basket.selectedSpice = 'xiaola';
        }
        sfx.playScoop(2);
        this.renderOrderPanel();
        this.renderStationPanel();
      });
    });

    container.querySelectorAll('[data-spice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.isWokCooking) return;
        this.basket.selectedSpice = (btn as HTMLElement).dataset.spice as SpiceLevel;
        sfx.playScoop(3);
        this.renderOrderPanel();
        this.renderStationPanel();
      });
    });

    document.getElementById('mod-oil')!.addEventListener('click', () => {
      this.basket.modifiers.lessOil = !this.basket.modifiers.lessOil;
      sfx.playScoop(1);
      this.renderOrderPanel();
      this.renderStationPanel();
    });

    document.getElementById('mod-coriander')!.addEventListener('click', () => {
      this.basket.modifiers.noCoriander = !this.basket.modifiers.noCoriander;
      sfx.playScoop(1);
      this.renderOrderPanel();
      this.renderStationPanel();
    });

    document.getElementById('mod-peanut')!.addEventListener('click', () => {
      this.basket.modifiers.extraPeanut = !this.basket.modifiers.extraPeanut;
      sfx.playScoop(1);
      this.renderOrderPanel();
      this.renderStationPanel();
    });

    container.querySelectorAll('[data-drink]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.basket.selectedDrink = (btn as HTMLElement).dataset.drink as DrinkType;
        sfx.playScoop(5);
        this.renderOrderPanel();
        this.renderStationPanel();
      });
    });

    document.getElementById('btn-wok-action')!.addEventListener('click', () => {
      if (!this.isWokCooking) this.startWokIgnite();
      else this.finishWokAndServe();
    });
  }

  private renderModal(): void {
    const layer = document.getElementById('modal-layer')!;

    if (this.showIntroModal) {
      layer.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:440px;text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#ffd54f;">🌶️ 兴兴麻辣香锅 • HENG HENG MALA</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:11px;color:#e2e8f0;background:#181318;padding:12px;border-radius:10px;">
              <div>🧊<br/><strong>Drag</strong> to Bowl</div>
              <div>⚖️<br/><strong>Weigh</strong> & Trick</div>
              <div>🔥<br/><strong>Fry</strong> Wok Hei</div>
            </div>
            <button class="pixel-btn gold" id="btn-start-game" style="font-size:14px;padding:11px;">
              🔥 OPEN STALL (DAY 1)
            </button>
          </div>
        </div>
      `;

      document.getElementById('btn-start-game')!.addEventListener('click', () => {
        this.showIntroModal = false;
        sfx.playCashRegister();
        this.renderModal();
        this.spawnNextCustomer();
      });
      return;
    }

    if (this.lastReceipt) {
      const r = this.lastReceipt;
      layer.innerHTML = `
        <div class="modal-backdrop">
          <div class="thermal-receipt">
            <div class="receipt-header">
              <div style="font-size:24px;font-weight:bold;">兴兴麻辣香锅 HENG HENG</div>
              <div>${LOCATIONS[this.currentLocationIdx].name}</div>
              <div>Customer: ${r.customerName}</div>
              <div style="color:#d84315;font-size:24px;">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div>
            </div>

            <div class="receipt-row"><span>Mala Bowl & Base:</span><span>$${r.subtotal.toFixed(2)}</span></div>
            ${r.drinkPrice > 0 ? `<div class="receipt-row"><span>Drink Stall Add-on:</span><span>$${r.drinkPrice.toFixed(2)}</span></div>` : ''}
            ${r.trickBonus > 0 ? `<div class="receipt-row" style="color:#1b5e20;"><span>Sneaky Scale Water:</span><span>+$${r.trickBonus.toFixed(2)}</span></div>` : ''}
            ${r.tip > 0 ? `<div class="receipt-row" style="color:#1b5e20;"><span>Shiok Tip & Bonus:</span><span>+$${r.tip.toFixed(2)}</span></div>` : ''}
            ${r.penalty > 0 ? `<div class="receipt-row" style="color:#b71c1c;"><span>Auntie Scolding Refund:</span><span>-$${r.penalty.toFixed(2)}</span></div>` : ''}

            <div class="receipt-notes">
              ${r.notes.map((n) => `<div>• ${n}</div>`).join('')}
            </div>

            <div id="receipt-reaction-text" style="background:#fff3cd;border:1px solid #bcaaa4;padding:8px;margin-bottom:10px;font-style:italic;border-radius:8px;">
              "${r.reaction}"
            </div>

            <div class="receipt-row" style="font-size:26px;font-weight:bold;">
              <span>NET EARNED:</span>
              <span>$${r.totalEarned.toFixed(2)}</span>
            </div>

            <button class="pixel-btn primary" id="btn-next-order" style="width:100%;margin-top:10px;padding:9px;">
              ${this.ordersServedToday >= this.ordersPerDay ? '🌙 CLOSE SHUTTER & NIGHT SHOP [ENTER]' : '🍜 NEXT CUSTOMER IN QUEUE [ENTER]'}
            </button>
            ${
              r.stars >= 5
                ? `<button class="pixel-btn gold" id="btn-celebrate-photobooth" style="width:100%;margin-top:6px;padding:8px;">
                    📸 5★ SHIOK! Celebrate in SHIOK!CUTS Photobooth!
                  </button>`
                : ''
            }
          </div>
        </div>
      `;

      document.getElementById('btn-celebrate-photobooth')?.addEventListener('click', () => {
        this.dismissReceipt();
        this.switchActivity('photobooth');
      });

      document.getElementById('btn-next-order')!.addEventListener('click', () => this.dismissReceipt());
      return;
    }

    if (this.showShopModal) {
      const rent = LOCATIONS[this.currentLocationIdx].rentPerDay;
      const upgradesHtml = UPGRADES.map((u) => {
        const lvl = this.upgrades[u.id] || 0;
        const cost = u.cost + lvl * 18;
        const maxed = lvl >= u.maxLevel;
        return `
          <div class="upgrade-item">
            <div>
              <div style="font-size:11px;color:#ffd54f;">${u.icon} ${u.name} (Lv ${lvl}/${u.maxLevel})</div>
              <div style="font-size:9px;color:#cfd8dc;margin-top:3px;">${u.desc}</div>
            </div>
            <button class="pixel-btn ${maxed ? '' : 'gold'}" data-buy-upg="${u.id}" ${
          maxed || this.cash < cost ? 'disabled' : ''
        }>
              ${maxed ? 'MAXED' : `BUY $${cost}`}
            </button>
          </div>
        `;
      }).join('');

      const locationsHtml = LOCATIONS.map((loc, idx) => {
        const unlocked = this.unlockedLocations.has(loc.id);
        const active = this.currentLocationIdx === idx;
        return `
          <div class="upgrade-item">
            <div>
              <div style="font-size:11px;color:#80deea;">📍 ${loc.name} (${loc.zh})</div>
              <div style="font-size:9px;color:#cfd8dc;margin-top:3px;">${loc.desc} • Tips x${loc.tipMultiplier} • Rent $${loc.rentPerDay}/day</div>
            </div>
            ${
              active
                ? `<button class="pixel-btn success" disabled>CURRENT STALL</button>`
                : unlocked
                ? `<button class="pixel-btn primary" data-move-loc="${idx}">MOVE HERE</button>`
                : `<button class="pixel-btn gold" data-unlock-loc="${idx}" ${this.cash < loc.unlockCost ? 'disabled' : ''}>UNLOCK $${loc.unlockCost}</button>`
            }
          </div>
        `;
      }).join('');

      layer.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:13px;color:#ffd54f;">
                ${this.dayEndMode ? `🌙 DAY ${this.day} COMPLETE! (Earned $${this.dayEarned.toFixed(2)} | Rent -$${rent})` : '🏪 KOPITIAM STALL UPGRADES & LOCATIONS'}
              </div>
              <div style="font-size:12px;color:#69f0ae;">💵 $${this.cash.toFixed(2)}</div>
            </div>

            <div style="font-size:10px;color:#ffe082;">🔧 STALL EQUIPMENT & KAKI DEALS</div>
            ${upgradesHtml}

            <div style="font-size:10px;color:#ffe082;margin-top:4px;">🗺️ SINGAPORE HAWKER EXPANSION</div>
            ${locationsHtml}

            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
              ${
                this.dayEndMode
                  ? `<button class="pixel-btn gold" id="btn-dayend-photobooth" style="padding:9px 14px;">📸 Celebrate in SHIOK!CUTS</button>
                     <button class="pixel-btn success" id="btn-next-day" style="padding:9px 16px;">☀️ START DAY ${this.day + 1} SHIFT ➔</button>`
                  : `<button class="pixel-btn" id="btn-close-shop">BACK TO COUNTER</button>`
              }
            </div>
          </div>
        </div>
      `;

      layer.querySelectorAll('[data-buy-upg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.buyUpg!;
          const def = UPGRADES.find((u) => u.id === id)!;
          const lvl = this.upgrades[id] || 0;
          const cost = def.cost + lvl * 18;
          if (this.cash >= cost && lvl < def.maxLevel) {
            this.cash = Number((this.cash - cost).toFixed(2));
            this.upgrades[id] = lvl + 1;
            sfx.playCashRegister();
            this.updateHud();
            this.renderModal();
          }
        });
      });

      layer.querySelectorAll('[data-unlock-loc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number((btn as HTMLElement).dataset.unlockLoc);
          const loc = LOCATIONS[idx];
          if (this.cash >= loc.unlockCost) {
            this.cash = Number((this.cash - loc.unlockCost).toFixed(2));
            this.unlockedLocations.add(loc.id);
            this.currentLocationIdx = idx;
            sfx.playCashRegister();
            this.updateHud();
            this.renderModal();
          }
        });
      });

      layer.querySelectorAll('[data-move-loc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number((btn as HTMLElement).dataset.moveLoc);
          this.currentLocationIdx = idx;
          sfx.playScaleBeep();
          this.updateHud();
          this.renderModal();
        });
      });

      const nextDayBtn = document.getElementById('btn-next-day');
      if (nextDayBtn) nextDayBtn.addEventListener('click', () => this.startNextDay());

      const dayEndPhotoBtn = document.getElementById('btn-dayend-photobooth');
      if (dayEndPhotoBtn) {
        dayEndPhotoBtn.addEventListener('click', () => {
          this.startNextDay();
          this.switchActivity('photobooth');
        });
      }

      const closeShopBtn = document.getElementById('btn-close-shop');
      if (closeShopBtn) {
        closeShopBtn.addEventListener('click', () => {
          this.showShopModal = false;
          this.renderModal();
        });
      }
      return;
    }

    layer.innerHTML = '';
  }

  private renderKakiChat(): void {
    const drawer = document.getElementById('kaki-drawer')!;
    if (!this.chatOpen) {
      drawer.style.display = 'none';
      return;
    }
    drawer.style.display = 'flex';

    const msgsHtml = this.chatHistory
      .map((m) => {
        const linksHtml =
          m.links && m.links.length > 0
            ? `<div class="kaki-links">${m.links
                .map((l) => `<a href="${l.uri}" target="_blank" rel="noopener">📍 ${l.title}</a>`)
                .join('')}</div>`
            : '';
        return `<div class="kaki-msg ${m.role}"><div>${m.text}</div>${linksHtml}</div>`;
      })
      .join('');

    drawer.innerHTML = `
      <div class="kaki-header">
        <span>🇸🇬 Supper Kaki (Gemini 4 + Audio)</span>
        <button class="pixel-btn" id="btn-kaki-close" style="padding:2px 8px;">✕</button>
      </div>
      <div class="kaki-messages" id="kaki-messages">
        ${msgsHtml}
        ${this.chatLoading ? `<div class="kaki-msg model">Gemini 4 checking Google Maps...</div>` : ''}
      </div>
      <div class="kaki-quick">
        <button class="pixel-btn" data-kaki-q="Best late-night Mala near Bedok or Bugis?">🌶️ Best Mala SG</button>
        <button class="pixel-btn" data-kaki-q="Trending Korean photobooths in Singapore?">📸 SG Photobooths</button>
      </div>
      <form class="kaki-form" id="kaki-form">
        <input type="text" id="kaki-input" placeholder="Ask text or press 🎤 Voice..." ${
          this.chatLoading ? 'disabled' : ''
        } />
        <button class="pixel-btn" id="btn-kaki-voice" type="button" title="Ask Supper Kaki by speaking (Gemini Audio)">🎤</button>
        <button class="pixel-btn primary" type="submit" ${this.chatLoading ? 'disabled' : ''}>Ask</button>
      </form>
    `;

    const msgBox = document.getElementById('kaki-messages')!;
    msgBox.scrollTop = msgBox.scrollHeight;

    document.getElementById('btn-kaki-close')!.addEventListener('click', () => {
      this.chatOpen = false;
      this.renderKakiChat();
    });

    document.getElementById('btn-kaki-voice')!.addEventListener('click', () => {
      void this.captureVoiceCommand('kaki');
    });

    drawer.querySelectorAll('[data-kaki-q]').forEach((b) => {
      b.addEventListener('click', () => {
        this.sendKakiMessage((b as HTMLElement).dataset.kakiQ!);
      });
    });

    document.getElementById('kaki-form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('kaki-input') as HTMLInputElement;
      const val = input.value.trim();
      if (val) this.sendKakiMessage(val);
    });
  }

  private async sendKakiMessage(text: string): Promise<void> {
    if (this.chatLoading) return;
    this.chatHistory.push({ role: 'user', text });
    this.chatLoading = true;
    this.renderKakiChat();

    try {
      const res = await fetch('/api/kaki-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: this.chatHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      this.chatHistory.push({
        role: 'model',
        text: data.reply || data.error || 'Alamak, line busy!',
        links: data.links || [],
      });
    } catch {
      this.chatHistory.push({ role: 'model', text: 'Network error — try again!' });
    } finally {
      this.chatLoading = false;
      this.renderKakiChat();
    }
  }

  private updateClawHud(): void {
    const w = document.getElementById('claw-wallet');
    if (w) w.textContent = `💵 $${this.cash.toFixed(2)}`;
    const shelf = document.getElementById('claw-shelf');
    if (shelf) {
      shelf.innerHTML =
        this.wonPlushies.length === 0
          ? `<span style="font-size:11px;color:#cbd5e1;">🏆 SG Plushies Won: Grab Merlion, Otter, Chili Crab & Kopi!</span>`
          : `<span style="font-size:11px;color:#fde047;font-weight:700;">🏆 Won (${this.wonPlushies.length}):</span>` +
            this.wonPlushies
              .map(
                (p) =>
                  `<span class="stat-pill" style="display:inline-flex;align-items:center;gap:5px;"><img src="/art/plushies/${p.id}.webp" alt="${p.name}" style="width:20px;height:20px;object-fit:contain;" /> ${p.name}</span>`
              )
              .join('');
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.1, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.activeActivity === 'claw') {
      this.clawGame.updateAndRender(dt);
    }

    const paused =
      this.activeActivity !== 'mala' ||
      this.showIntroModal ||
      this.showShopModal ||
      Boolean(this.lastReceipt);

    if (!paused) {
      // 1. Update Customer Patience
      if (this.currentOrder) {
        this.currentOrder.patience = Math.max(0, this.currentOrder.patience - dt * 1.45);
        const bar = document.getElementById('patience-fill-bar');
        if (bar) {
          const pct = (this.currentOrder.patience / this.currentOrder.maxPatience) * 100;
          bar.style.width = `${pct}%`;
          bar.style.background = pct > 50 ? '#2e7d32' : pct > 25 ? '#f57f17' : '#d50000';
        }
        if (this.currentOrder.patience <= 0) {
          // Customer walks away angry!
          sfx.playAngryAuntie();
          this.rating = Number(Math.max(1.0, this.rating - 0.3).toFixed(1));
          this.ordersServedToday++;
          this.lastReceipt = {
            customerName: this.currentOrder.name,
            customerTitle: this.currentOrder.title,
            subtotal: 0,
            drinkPrice: 0,
            trickBonus: 0,
            tip: 0,
            penalty: 0,
            totalEarned: 0,
            stars: 1,
            reaction: 'WALAO UNCLE! Wait until neck long-long! Going next stall buy Ban Mian!',
            notes: ['⏰ Customer ran out of patience and walked away!'],
          };
          this.currentOrder = null;
          this.isWokCooking = false;
          this.updateHud();
          this.renderModal();
        }
      }

      // 2. Update Wok Stir-Fry Needle
      if (this.isWokCooking) {
        const speed = 78 + this.upgrades.turbo_wok * 12;
        this.wokProgress += this.wokDir * speed * dt;
        if (this.wokProgress >= 98) {
          this.wokProgress = 98;
          this.wokDir = -1;
        } else if (this.wokProgress <= 4) {
          this.wokProgress = 4;
          this.wokDir = 1;
        }
        const needle = document.getElementById('wok-needle');
        if (needle) needle.style.left = `${this.wokProgress}%`;
      }

      // 3. Update Kopitiam Tables & Auto Table-Cleaner Uncle Upgrade
      const cleanerLevel = this.upgrades.tray_uncle || 0;
      for (const t of this.tables) {
        if (t.status === 'eating') {
          t.timer -= dt;
          if (t.timer <= 0) {
            t.status = 'dirty';
            t.timer = cleanerLevel > 0 ? Math.max(2.5, 7 - cleanerLevel * 2.5) : 999;
          }
        } else if (t.status === 'dirty' && cleanerLevel > 0) {
          t.timer -= dt;
          if (t.timer <= 0) {
            t.status = 'empty';
            this.cash = Number((this.cash + 0.5).toFixed(2));
            this.sceneRenderer.addPopup(35 + t.id * 48, 72, '🧹 UNCLE +$0.50', '#80deea');
            this.updateHud();
          }
        }
      }
    }

    // Render Live Pixel PoV Kopitiam Scene
    this.sceneRenderer.render({
      location: LOCATIONS[this.currentLocationIdx],
      tables: this.tables,
      currentOrder: this.currentOrder,
      queueCount: Math.max(0, this.ordersPerDay - this.ordersServedToday - 1),
      activeTab: this.activeTab,
      isWokActive: this.isWokCooking,
      wokHeat: this.wokProgress,
      selectedBase: this.basket.selectedBase,
      selectedSpice: this.basket.selectedSpice,
      selectedDrink: this.basket.selectedDrink,
      famousLevel: this.upgrades.bib_gourmand || 0,
      scoopIds: this.getBasketIds(),
      trickCaught: this.basket.trickCaught,
      isDraggingOverBowl: this.isDraggingOverBowl,
    });

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = document.getElementById('app');
  if (app) {
    new KopitiamMalaGame(app);
  }
});
