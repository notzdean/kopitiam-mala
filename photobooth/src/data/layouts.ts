import { StripLayoutId, StripLayoutSpec } from '../types/photobooth';

export const STRIP_LAYOUTS: Record<StripLayoutId, StripLayoutSpec> = {
  '4cut-vertical': {
    id: '4cut-vertical',
    name: 'Life4Cuts Strip',
    subtitle: '1×4 Classic Booth',
    shotCount: 4,
    cols: 1,
    rows: 4,
    canvasWidth: 600,
    canvasHeight: 1760,
    slotWidth: 504,
    slotHeight: 356,
    paddingX: 48,
    headerHeight: 112,
    gapX: 0,
    gapY: 24,
    footerHeight: 152,
  },
  '3cut-vertical': {
    id: '3cut-vertical',
    name: '3-Cut Retro',
    subtitle: '1×3 Neoprint Strip',
    shotCount: 3,
    cols: 1,
    rows: 3,
    canvasWidth: 600,
    canvasHeight: 1450,
    slotWidth: 504,
    slotHeight: 378,
    paddingX: 48,
    headerHeight: 112,
    gapX: 0,
    gapY: 26,
    footerHeight: 152,
  },
  '2x2-grid': {
    id: '2x2-grid',
    name: '0.5x Quad Grid',
    subtitle: '2×2 IG Story Card',
    shotCount: 4,
    cols: 2,
    rows: 2,
    canvasWidth: 1080,
    canvasHeight: 1020,
    slotWidth: 468,
    slotHeight: 352,
    paddingX: 52,
    headerHeight: 124,
    gapX: 40,
    gapY: 36,
    footerHeight: 156,
  },
};

export const LAYOUT_LIST: StripLayoutSpec[] = [
  STRIP_LAYOUTS['4cut-vertical'],
  STRIP_LAYOUTS['3cut-vertical'],
  STRIP_LAYOUTS['2x2-grid'],
];

export function getSlotRect(layout: StripLayoutSpec, index: number) {
  const col = index % layout.cols;
  const row = Math.floor(index / layout.cols);
  const x = layout.paddingX + col * (layout.slotWidth + layout.gapX);
  const y = layout.headerHeight + row * (layout.slotHeight + layout.gapY);
  return { x, y, width: layout.slotWidth, height: layout.slotHeight };
}
