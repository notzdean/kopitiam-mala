export type StripLayoutId = '4cut-vertical' | '3cut-vertical' | '2x2-grid';

export interface StripLayoutSpec {
  id: StripLayoutId;
  name: string;
  subtitle: string;
  shotCount: number;
  cols: number;
  rows: number;
  canvasWidth: number;
  canvasHeight: number;
  slotWidth: number;
  slotHeight: number;
  paddingX: number;
  headerHeight: number;
  gapX: number;
  gapY: number;
  footerHeight: number;
}

export type FrameCategory = 'heartland' | 'kopitiam' | 'commuter' | 'y2k-pasar';

export interface FrameTheme {
  id: string;
  name: string;
  category: FrameCategory;
  badge: string;
  description: string;
  bgColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  defaultCaption: string;
  previewGradient: string;
}

export interface FilterPreset {
  id: string;
  name: string;
  sgVibe: string;
  cssFilter: string;
  tintColor?: string;
  tintAlpha?: number;
  grainAmount?: number;
  vignette?: number;
  halation?: boolean;
}

export interface StickerDefinition {
  id: string;
  name: string;
  category: 'custom' | 'makan' | 'icons' | 'singlish';
  svg?: string;
  imageDataUrl?: string;
}

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  /** Normalized 0..1 relative to strip canvas width */
  x: number;
  /** Normalized 0..1 relative to strip canvas height */
  y: number;
  /** Scale multiplier (1.0 = base sticker size) */
  scale: number;
  /** Rotation in degrees */
  rotation: number;
}

export interface CapturedShot {
  id: string;
  /** Main high-res data URL captured at shutter 0 */
  primaryDataUrl: string;
  /** Burst frames (3-5 data URLs leading up to shutter) for Live Strip GIF boomerang */
  burstDataUrls: string[];
  timestamp: number;
}

export interface CameraAdjustments {
  brightness: number; // default 1.0 (0.5 .. 1.7)
  contrast: number;   // default 1.0 (0.7 .. 1.5)
  warmth: number;     // default 0 (-0.4 .. +0.4)
}
