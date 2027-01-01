import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  VET_NOT_PALETTE,
  clamp01,
  drawVetNotBrandLockup,
  getCanvasFont,
  lerp,
  smootherstep01,
} from './brandPalette.ts';
import {
  CharacterAnimation,
  CharacterExpression,
} from '../characters/characterRegistry.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import { VetNotProject, VetNotSceneSpec } from './projectCatalog.ts';
import type { MasterTimeline } from './sceneRenderer.ts';
import { SubtitleSettings } from './subtitleEngine.ts';
import { toTurkishUpper } from './turkishTextNormalizer.ts';
import {
  drawRoomPropBack,
  drawRoomPropFront,
  drawVectorIcon,
  VetNotVectorIcon,
} from './visualStyleEngine.ts';

const INK = VET_NOT_PALETTE.ink;

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

interface StripedRoomTheme {
  wallBase: string;
  stripeColor: string;
  rugOuter: string;
  rugInner: string;
  rugStitch: string;
  hasWindow: boolean;
  hasSofa: boolean;
  sofaColor?: string;
  hasPlant: boolean;
  hasClinicCabinet: boolean;
  isNight?: boolean;
}

const ROOM_THEMES: Omit<StripedRoomTheme, 'hasClinicCabinet' | 'isNight'>[] = [
  {
    wallBase: '#E3F5F2',
    stripeColor: '#D6EEE9',
    rugOuter: '#67B7B0',
    rugInner: '#38958E',
    rugStitch: '#FFF8E6',
    hasWindow: true,
    hasSofa: false,
    hasPlant: true,
  },
  {
    wallBase: '#ECEAF6',
    stripeColor: '#E1DEF0',
    rugOuter: '#F5B78E',
    rugInner: '#E99B69',
    rugStitch: '#FFF8E6',
    hasWindow: false,
    hasSofa: false,
    hasPlant: true,
  },
  {
    wallBase: '#FFF6E0',
    stripeColor: '#FDECC6',
    rugOuter: '#67B7B0',
    rugInner: '#38958E',
    rugStitch: '#FFFFFF',
    hasWindow: true,
    hasSofa: false,
    hasPlant: true,
  },
  {
    wallBase: '#FDEFE2',
    stripeColor: '#FADEC4',
    rugOuter: '#FBBF24',
    rugInner: '#E5A00D',
    rugStitch: '#FFF8E6',
    hasWindow: true,
    hasSofa: false,
    hasPlant: false,
  },
  {
    wallBase: '#E3F0FB',
    stripeColor: '#D2E6F7',
    rugOuter: '#67B7B0',
    rugInner: '#38958E',
    rugStitch: '#FFF8E6',
    hasWindow: true,
    hasSofa: false,
    hasPlant: true,
  },
  {
    wallBase: '#F0ECF9',
    stripeColor: '#E4DEF4',
    rugOuter: '#93C5FD',
    rugInner: '#60A5FA',
    rugStitch: '#FFFFFF',
    hasWindow: false,
    hasSofa: true,
    sofaColor: '#FCD34D',
    hasPlant: true,
  },
  {
    wallBase: '#FFF5DD',
    stripeColor: '#FDE8BA',
    rugOuter: '#67B7B0',
    rugInner: '#38958E',
    rugStitch: '#FFF8E6',
    hasWindow: false,
    hasSofa: true,
    sofaColor: '#5B9BD5',
    hasPlant: false,
  },
];

function drawStripedReferenceRoom(
  ctx: CanvasRenderingContext2D,
  theme: StripedRoomTheme,
  timeSec: number,
  hasWindowMesh = false
): void {
  const floorTopY = 1292;
  const baseboardH = 54;
  const wallBottomY = floorTopY - baseboardH;

  // 1. Wall base + subtle vertical wallpaper stripes
  ctx.fillStyle = theme.isNight ? '#1E2D47' : theme.wallBase;
  ctx.fillRect(0, 0, CANVAS_WIDTH, wallBottomY);

  ctx.fillStyle = theme.isNight ? '#243554' : theme.stripeColor;
  const stripeW = 90;
  for (let x = 0; x < CANVAS_WIDTH; x += stripeW * 2) {
    ctx.fillRect(x, 0, stripeW, wallBottomY);
  }

  const vig = ctx.createLinearGradient(0, 0, 0, wallBottomY);
  vig.addColorStop(0, theme.isNight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.26)');
  vig.addColorStop(0.6, 'rgba(255,255,255,0)');
  vig.addColorStop(1, 'rgba(11, 47, 58, 0.06)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_WIDTH, wallBottomY);

  if (theme.isNight) {
    // Subtle crescent moon & twinkling stars
    ctx.save();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(210, 680, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E2D47';
    ctx.beginPath();
    ctx.arc(230, 666, 36, 0, Math.PI * 2);
    ctx.fill();
    for (const [sx, sy] of [
      [130, 620],
      [310, 600],
      [880, 630],
      [940, 740],
    ]) {
      const a = 0.45 + 0.45 * Math.sin(timeSec * 2.5 + sx);
      ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional window (drifting clouds or night sky)
  if (theme.hasWindow) {
    const wx = 660;
    const wy = 635;
    const ww = 310;
    const wh = 315;
    ctx.save();
    ctx.fillStyle = theme.isNight ? '#0F172A' : '#E0F2FE';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 20);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wx + 6, wy + 6, ww - 12, wh - 12, 14);
    ctx.clip();

    if (theme.isNight) {
      ctx.fillStyle = '#0F1E3A';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(wx + ww - 72, wy + 72, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const skyGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
      skyGrad.addColorStop(0, '#BAE6FD');
      skyGrad.addColorStop(1, '#F0F9FF');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(wx, wy, ww, wh);

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(wx + ww - 68, wy + 68, 34, 0, Math.PI * 2);
      ctx.fill();

      const drift = (timeSec * 14) % (ww + 160);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      const drawCloud = (cx: number, cy: number, s: number) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
        ctx.arc(cx + 24 * s, cy - 10 * s, 28 * s, 0, Math.PI * 2);
        ctx.arc(cx + 52 * s, cy, 22 * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(wx - 60 + drift, wy + 120, 0.9);
      drawCloud(wx + 120 + ((drift * 0.6) % 240), wy + 205, 0.72);
    }

    if (hasWindowMesh) {
      ctx.strokeStyle = 'rgba(11, 47, 58, 0.35)';
      ctx.lineWidth = 2.5;
      for (let gx = wx + 22; gx < wx + ww; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, wy);
        ctx.lineTo(gx, wy + wh);
        ctx.stroke();
      }
      for (let gy = wy + 22; gy < wy + wh; gy += 26) {
        ctx.beginPath();
        ctx.moveTo(wx, gy);
        ctx.lineTo(wx + ww, gy);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Window mullions
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy + 6);
    ctx.lineTo(wx + ww / 2, wy + wh - 6);
    ctx.moveTo(wx + 6, wy + wh / 2);
    ctx.lineTo(wx + ww - 6, wy + wh / 2);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeRect(wx + ww / 2 - 7, wy + 6, 14, wh - 12);
    ctx.strokeRect(wx + 6, wy + wh / 2 - 7, ww - 12, 14);
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 20);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(wx - 18, wy + wh - 12, ww + 36, 26, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Optional clean sofa behind characters
  if (theme.hasSofa) {
    const sx = 80;
    const sy = wallBottomY - 210;
    const sw = 920;
    const sh = 270;
    ctx.save();
    ctx.fillStyle = theme.sofaColor ?? '#F5B041';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 36);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + 56, sy + 148);
    ctx.lineTo(sx + sw - 56, sy + 148);
    ctx.moveTo(sx + sw / 2, sy + 20);
    ctx.lineTo(sx + sw / 2, sy + 148);
    ctx.stroke();
    for (const ax of [sx - 18, sx + sw - 56]) {
      ctx.fillStyle = theme.sofaColor ?? '#F5B041';
      ctx.beginPath();
      ctx.roundRect(ax, sy + 88, 74, 185, 28);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Optional Vet Not clinic wall cabinet & counter
  if (theme.hasClinicCabinet) {
    ctx.save();
    const cx = 755;
    const cy = 670;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 240, 210, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DCFCE7';
    ctx.fillRect(cx + 18, cy + 18, 204, 174);
    ctx.strokeStyle = '#99D8CF';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 18, cy + 18, 204, 174);
    drawVectorIcon(ctx, 'medicalCross', cx + 120, cy + 105, 86, VET_NOT_PALETTE.red);

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(670, wallBottomY - 125, 360, 175, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(676, wallBottomY - 118, 348, 24);
    ctx.restore();
  }

  // 2. Crisp white baseboard
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.fillRect(-6, wallBottomY, CANVAS_WIDTH + 12, baseboardH);
  ctx.strokeRect(-6, wallBottomY, CANVAS_WIDTH + 12, baseboardH);

  // 3. Warm wooden floor planks
  ctx.fillStyle = VET_NOT_PALETTE.woodLight;
  ctx.fillRect(0, floorTopY, CANVAS_WIDTH, CANVAS_HEIGHT - floorTopY);

  const plankH = 112;
  for (let row = 0; row < 7; row++) {
    const py = floorTopY + row * plankH;
    ctx.fillStyle = row % 2 === 0 ? '#F2D3A2' : '#EBC68E';
    ctx.fillRect(0, py, CANVAS_WIDTH, plankH);
    ctx.strokeStyle = '#D1A061';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(CANVAS_WIDTH, py);
    ctx.stroke();
    const offset = row % 2 === 0 ? 180 : 420;
    for (let sx = offset; sx < CANVAS_WIDTH; sx += 460) {
      ctx.beginPath();
      ctx.moveTo(sx, py);
      ctx.lineTo(sx, py + plankH);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, floorTopY);
  ctx.lineTo(CANVAS_WIDTH, floorTopY);
  ctx.stroke();

  // 4. Optional Potted Plant
  if (theme.hasPlant) {
    ctx.save();
    ctx.translate(120, floorTopY - 6);
    const sway = Math.sin(timeSec * 1.9) * 0.04;
    const leaves = [
      { ang: -0.75, len: 112, w: 32, col: '#22C55E' },
      { ang: -0.3, len: 142, w: 36, col: '#16A34A' },
      { ang: 0.16, len: 150, w: 36, col: '#4ADE80' },
      { ang: 0.62, len: 118, w: 32, col: '#22C55E' },
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(0, -108);
      ctx.rotate(lf.ang + sway);
      ctx.fillStyle = lf.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, -lf.len / 2, lf.w * 0.58, lf.len * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = VET_NOT_PALETTE.potTerracotta;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-54, -100);
    ctx.lineTo(54, -100);
    ctx.lineTo(40, 0);
    ctx.lineTo(-40, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E68A55';
    ctx.beginPath();
    ctx.roundRect(-62, -124, 124, 30, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. Dashed-stitch oval rug
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 1445);
  ctx.fillStyle = 'rgba(11, 47, 58, 0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 465, 138, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.rugOuter;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 456, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.rugInner;
  ctx.beginPath();
  ctx.ellipse(0, 0, 355, 96, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = theme.rugStitch;
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 18]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 405, 114, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawCompactBrandBadge(
  ctx: CanvasRenderingContext2D,
  variant: 'light' | 'dark' = 'light'
): void {
  drawVetNotBrandLockup(ctx, 36, 30, 0.96, variant);
}

function drawDogNoseIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const s = size / 80;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-18, 26, -34, 4, -34, -12);
  ctx.bezierCurveTo(-34, -26, -18, -28, 0, -28);
  ctx.bezierCurveTo(18, -28, 34, -26, 34, -12);
  ctx.bezierCurveTo(34, 4, 18, 26, 0, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-14, -4, 6.5, 10, 0.35, 0, Math.PI * 2);
  ctx.ellipse(14, -4, 6.5, 10, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-12, -16, 9, 4.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopReferenceSubtitles(
  ctx: CanvasRenderingContext2D,
  words: { text: string; start: number; end: number }[],
  timeSec: number,
  isWarningSentence: boolean,
  subtitleSettings?: SubtitleSettings
): void {
  if (!words.length) return;
  const maxPerPage = 2;
  let activeGlobalIdx = words.findIndex((w) => timeSec >= w.start && timeSec <= w.end);
  if (activeGlobalIdx < 0) {
    activeGlobalIdx = words.findIndex((w) => timeSec < w.start);
    if (activeGlobalIdx < 0) activeGlobalIdx = words.length - 1;
    else activeGlobalIdx = Math.max(0, activeGlobalIdx - 1);
  }
  const pageIdx = Math.floor(activeGlobalIdx / maxPerPage);
  const pageWords = words.slice(pageIdx * maxPerPage, pageIdx * maxPerPage + maxPerPage);
  if (!pageWords.length) return;

  const fontFam = subtitleSettings?.fontFamily ?? 'rounded';
  const fontScale = Math.min(1.15, Math.max(0.75, (subtitleSettings?.fontScalePct ?? 100) / 100));
  const fontSize = Math.round(58 * fontScale);

  ctx.save();
  ctx.font = getCanvasFont(900, fontSize, fontFam);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const gap = 46;
  const displays = pageWords.map((w) => {
    const label = toTurkishUpper(w.text);
    const width = ctx.measureText(label).width;
    const isActive = timeSec >= w.start && timeSec <= w.end + 0.04;
    return { raw: w, label, width, isActive };
  });
  const totalW = displays.reduce((sum, d) => sum + d.width, 0) + gap * (displays.length - 1);
  const maxRowW = CANVAS_WIDTH - 116;
  const fitScale = totalW * 1.05 > maxRowW ? maxRowW / (totalW * 1.05) : 1;

  ctx.translate(CANVAS_WIDTH / 2, 198);
  ctx.scale(fitScale, fitScale);

  let cursorX = -totalW / 2;
  for (const item of displays) {
    const activePop = item.isActive ? 1.08 : 1.0;
    const cx = cursorX + item.width / 2;

    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(activePop, activePop);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 17;
    ctx.strokeText(item.label, 0, 7);
    ctx.fillText(item.label, 0, 7);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.strokeText(item.label, 0, 0);

    if (item.isActive) {
      ctx.fillStyle = isWarningSentence ? '#FF6B6B' : VET_NOT_PALETTE.goldBright;
    } else {
      ctx.fillStyle = '#FFFFFF';
    }
    ctx.fillText(item.label, 0, 0);
    ctx.restore();

    cursorX += item.width + gap;
  }

  ctx.restore();
}

function drawDotStepper(
  ctx: CanvasRenderingContext2D,
  total: number,
  activeStep: number
): void {
  const safeTotal = Math.max(2, Math.min(9, total));
  const spacing = safeTotal > 6 ? 48 : 56;
  const totalW = (safeTotal - 1) * spacing;
  const startX = CANVAS_WIDTH / 2 - totalW / 2;
  const cy = 294;

  ctx.save();
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.24)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(startX, cy);
  ctx.lineTo(startX + totalW, cy);
  ctx.stroke();

  for (let i = 1; i <= safeTotal; i++) {
    const x = startX + (i - 1) * spacing;
    if (i === activeStep) {
      ctx.fillStyle = VET_NOT_PALETTE.goldBright;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 26, 'rounded');
      ctx.fillText(String(i), x, cy + 2);
    } else if (i < activeStep) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(x, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(11, 47, 58, 0.34)';
      ctx.beginPath();
      ctx.arc(x, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function draw3DPillBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  fill: string,
  textColor: string,
  x: number,
  y: number,
  popElapsed: number,
  fontSize = 42
): void {
  const pop = easeOutBack(Math.min(1, Math.max(0.01, popElapsed) / 0.24));
  if (pop <= 0.01) return;

  ctx.save();
  const label = toTurkishUpper(text);
  const maxPillW = 960;
  let resolvedFontSize = fontSize;
  ctx.font = getCanvasFont(900, resolvedFontSize, 'rounded');
  let textW = ctx.measureText(label).width;
  while (textW + 96 > maxPillW && resolvedFontSize > 26) {
    resolvedFontSize -= 2;
    ctx.font = getCanvasFont(900, resolvedFontSize, 'rounded');
    textW = ctx.measureText(label).width;
  }
  const pillW = Math.min(maxPillW, Math.max(360, textW + 96));
  const pillH = resolvedFontSize + 44;

  ctx.translate(x, y);
  ctx.scale(pop, pop);

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2 + 12, pillW, pillH, pillH / 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-pillW / 2 + 8, -pillH / 2 + 6, pillW - 16, pillH * 0.38, pillH / 3);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(-pillW / 2, -pillH / 2, pillW, pillH * 0.45);
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (textColor === '#FFFFFF') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText(label, 0, 3);
  }
  ctx.fillStyle = textColor;
  ctx.fillText(label, 0, 3);

  ctx.restore();
}

function drawPointerCallout(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  labelX: number,
  labelY: number,
  label: string,
  popElapsed: number
): void {
  const pop = easeOutBack(Math.min(1, Math.max(0, popElapsed) / 0.22));
  if (pop <= 0.01) return;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(labelX, labelY);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(labelX, labelY);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.font = getCanvasFont(900, 26, 'rounded');
  const txt = toTurkishUpper(label);
  const w = ctx.measureText(txt).width + 44;
  const h = 48;

  ctx.translate(labelX, labelY);
  ctx.scale(pop, pop);

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2 + 5, w, h, 24);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, 0, 2);
  ctx.restore();
}

function drawStickerCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tiltRad: number,
  popElapsed: number,
  drawContent: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  const pop = easeOutBack(Math.min(1, Math.max(0.01, popElapsed) / 0.25));
  if (pop <= 0.01) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(pop, pop);

  ctx.fillStyle = 'rgba(11, 47, 58, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 12, w, h, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 28);
  ctx.fill();
  ctx.stroke();

  drawContent(ctx, w, h);
  ctx.restore();
}

function drawScentWaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  color: string = VET_NOT_PALETTE.tealMid
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const phase = (timeSec * 1.4 + i * 0.33) % 1;
    const dx = lerp(-68, 22, phase);
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 28 + i * 24);
    ctx.bezierCurveTo(
      x + dx + 14,
      y - 40 + i * 24,
      x + dx + 24,
      y - 16 + i * 24,
      x + dx + 38,
      y - 28 + i * 24
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverviewGrid(
  ctx: CanvasRenderingContext2D,
  localTime: number,
  timeSec: number,
  cards: { title: string; sub: string; bg: string; icon: VetNotVectorIcon; iconCol: string; delay: number }[]
): void {
  ctx.fillStyle = '#0F535C';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#13626C';
  for (let x = 0; x < CANVAS_WIDTH; x += 120) {
    ctx.fillRect(x, 0, 60, CANVAS_HEIGHT);
  }

  const cardW = 420;
  const cardH = 445;
  const gapX = 48;
  const gapY = 48;
  const startX = (CANVAS_WIDTH - (cardW * 2 + gapX)) / 2;
  const startY = 485;

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = startX + col * (cardW + gapX) + cardW / 2;
    const cy = startY + row * (cardH + gapY) + cardH / 2;
    const pop = easeOutBack(Math.min(1, Math.max(0, (localTime - c.delay) / 0.28)));
    if (pop <= 0.01) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2 + 12, cardW, cardH, 32);
    ctx.fill();

    ctx.fillStyle = c.bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 32);
    ctx.fill();
    ctx.stroke();

    const bob = Math.sin(timeSec * 4 + idx) * 6;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -56 + bob, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (c.icon === 'nose') {
      drawDogNoseIcon(ctx, 0, -56 + bob, 88, c.iconCol);
    } else {
      drawVectorIcon(ctx, c.icon, 0, -56 + bob, 88, c.iconCol, timeSec);
    }

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 22, 86, cardW - 44, 62, 18);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = getCanvasFont(900, 32, 'rounded');
    ctx.fillText(c.title, 0, 118, cardW - 60);

    ctx.fillStyle = INK;
    ctx.font = getCanvasFont(800, 24, 'rounded');
    ctx.fillText(c.sub, 0, 182, cardW - 40);

    ctx.restore();
  });
}

function drawDoctorPhonePop(
  ctx: CanvasRenderingContext2D,
  popElapsed: number,
  timeSec: number
): void {
  const slide = easeOutBack(Math.min(1, Math.max(0, popElapsed) / 0.3));
  const x = lerp(CANVAS_WIDTH + 180, 885, slide);
  const y = 760;
  const tilt = -0.14 + Math.sin(timeSec * 14) * 0.03;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-78, -135, 156, 270, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.roundRect(-62, -110, 124, 210, 16);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -14, 42, 0, Math.PI * 2);
  ctx.fill();
  drawVectorIcon(ctx, 'medicalCross', 0, -14, 52, VET_NOT_PALETTE.red);

  ctx.strokeStyle = VET_NOT_PALETTE.red;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const pulse = (timeSec * 2.5) % 1;
  ctx.globalAlpha = 1 - pulse;
  ctx.beginPath();
  ctx.arc(-90, -40, 22 + pulse * 30, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  ctx.restore();
}

/**
 * Bespoke approved 12-beat choreography for the dogDisease video (v4.0 reference production format)
 */
function renderApprovedDogDisease(
  ctx: CanvasRenderingContext2D,
  timeline: MasterTimeline,
  t: number,
  subtitleSettings: SubtitleSettings
): void {
  const sIdxRaw = timeline.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : timeline.sentences.length - 1;
  const activeSentence = timeline.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;

  const isWarning = sIdx === 1 || sIdx === 10 || sIdx === 11;
  const activeDotStep =
    sIdx <= 2 ? 0 : sIdx <= 4 ? 1 : sIdx === 5 ? 2 : sIdx === 6 ? 3 : sIdx <= 9 ? 4 : 5;

  if (sIdx === 2) {
    drawOverviewGrid(ctx, localT, t, [
      { title: '1. KOKU', sub: '300 MİLYON ALICI', bg: '#DCFCE7', icon: 'nose', iconCol: VET_NOT_PALETTE.teal, delay: 0.0 },
      { title: 'MOLEKÜLLER', sub: 'NEFES · TER · İDRAR', bg: '#FEF3C7', icon: 'droplet', iconCol: '#D97706', delay: 0.2 },
      { title: '2. GÖZLEM', sub: 'SES · DURUŞ · RUTİN', bg: '#E0F2FE', icon: 'eye', iconCol: '#0284C7', delay: 0.4 },
      { title: 'UYARI', sub: 'TANI TESTİ DEĞİL!', bg: '#FFE4E6', icon: 'medicalCross', iconCol: VET_NOT_PALETTE.red, delay: 0.6 },
    ]);
  } else {
    const themeIdx = sIdx === 0 ? 0 : sIdx === 1 ? 1 : sIdx <= 4 ? 2 : sIdx === 5 ? 3 : sIdx === 6 ? 4 : sIdx <= 8 ? 5 : 6;
    const isClinic = sIdx >= 10;
    const roomTheme: StripedRoomTheme = isClinic
      ? {
          wallBase: '#E1F5F0',
          stripeColor: '#D1ECE6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: false,
          hasSofa: false,
          hasClinicCabinet: true,
        }
      : { ...ROOM_THEMES[themeIdx], hasClinicCabinet: false };

    drawStripedReferenceRoom(ctx, roomTheme, t);

    const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    const humanId = isClinic ? 'VETNOT_VET_FEMALE_01' : 'VETNOT_OWNER_MALE_01';
    const humanX = sIdx === 0 || sIdx === 9 ? 360 : isClinic ? 345 : 355;
    const petX = sIdx === 0 || sIdx === 9 ? 635 : isClinic ? 690 : 680;
    const petY = 1425;
    const humanY = 1445;

    let petAnim: CharacterAnimation = 'idle';
    let petExpr: CharacterExpression = 'happy';
    let humanAnim: CharacterAnimation = 'idle';
    let humanExpr: CharacterExpression = 'loving';

    if (sIdx === 0) {
      petExpr = 'loving';
      humanAnim = 'petting';
    } else if (sIdx === 1) {
      petAnim = 'headTilt';
      petExpr = 'curious';
      humanAnim = localT < 0.7 ? 'thinkingChin' : 'stopGesture';
      humanExpr = 'concerned';
    } else if (sIdx === 3 || sIdx === 4) {
      petAnim = 'sniff';
      petExpr = 'curious';
      humanAnim = 'pointPanel';
      humanExpr = 'explaining';
    } else if (sIdx === 5) {
      petAnim = 'sniff';
      petExpr = 'alert';
      humanAnim = 'pointPanel';
      humanExpr = 'explaining';
    } else if (sIdx === 6) {
      humanAnim = localT > 2.6 ? 'thumbsUp' : 'pointPanel';
      humanExpr = 'happy';
    } else if (sIdx === 7) {
      petAnim = 'headTilt';
      petExpr = 'curious';
      humanAnim = 'pointPanel';
      humanExpr = 'explaining';
    } else if (sIdx === 8) {
      petAnim = 'headTilt';
      petExpr = 'curious';
      humanAnim = 'explainClinic';
      humanExpr = 'explaining';
    } else if (sIdx === 9) {
      petExpr = 'loving';
      humanAnim = 'petting';
    } else if (sIdx === 10) {
      petExpr = 'curious';
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
    } else if (sIdx === 11) {
      humanAnim = 'waveHello';
      humanExpr = 'happy';
    }

    const petAnchors = drawVetNotCharacter(ctx, {
      id: 'VETNOT_DOG_01',
      x: petX,
      y: petY,
      scale: 1.88,
      angle: 'frontThreeQuarter',
      expression: petExpr,
      animation: petAnim,
      timeSec: t,
    });

    drawVetNotCharacter(ctx, {
      id: humanId,
      x: humanX,
      y: humanY,
      scale: isClinic ? 1.56 : 1.58,
      angle: isClinic ? 'front' : 'frontThreeQuarter',
      expression: humanExpr,
      animation: humanAnim,
      timeSec: t,
      ikTarget: humanAnim === 'petting' && petAnchors ? petAnchors.headAnchor : null,
    });

    if (sIdx === 0) {
      ctx.save();
      ctx.translate(860, 1435);
      ctx.fillStyle = VET_NOT_PALETTE.goldBright;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-14, 0, 16, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();

      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.7 + hi * 0.35) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(hp * Math.PI);
        drawVectorIcon(ctx, 'heart', 555 + hi * 42, 1080 - hp * 95, 36 + hi * 5, '#FB7185');
        ctx.restore();
      }
      if (localT > 1.4) {
        draw3DPillBadge(ctx, 'HEP YANINIZDA!', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT - 1.4);
      }
    }

    if (sIdx === 1) {
      draw3DPillBadge(ctx, 'ALTINCI HİS DEĞİL!', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawStickerCard(ctx, 730, 770, 204, 204, 0.07, localT + 0.05, (c) => {
        c.fillStyle = '#FEF3C7';
        c.beginPath();
        c.roundRect(-84, -84, 168, 168, 22);
        c.fill();
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 126, 'rounded');
        c.fillText('?', 0, 8);
        c.strokeStyle = VET_NOT_PALETTE.red;
        c.lineWidth = 14;
        c.beginPath();
        c.arc(0, 0, 72, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(-50, -50);
        c.lineTo(50, 50);
        c.stroke();
      });
    }

    if (sIdx === 3) {
      draw3DPillBadge(ctx, '1. NEDEN: KOKU', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT);
      drawScentWaves(ctx, 885, 1300, t, VET_NOT_PALETTE.teal);
    }

    if (sIdx === 4) {
      draw3DPillBadge(ctx, '300 MİLYON ALICI!', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawScentWaves(ctx, 880, 1300, t, VET_NOT_PALETTE.tealMid);

      drawStickerCard(ctx, 540, 665, 760, 240, -0.015, localT, (c, w, h) => {
        const iw = w - 34;
        const ih = h - 34;
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
        c.fill();
        const bp = smootherstep01(Math.min(1, localT / 1.1));
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 28, 'rounded');
        c.fillText('İNSAN: ~5 MİLYON', -iw / 2 + 34, -52);
        c.fillStyle = '#CBD5E1';
        c.beginPath();
        c.roundRect(-iw / 2 + 34, -24, iw - 68, 28, 14);
        c.fill();
        c.fillStyle = '#64748B';
        c.beginPath();
        c.roundRect(-iw / 2 + 34, -24, Math.max(26, (iw - 68) * 0.05 * bp), 28, 14);
        c.fill();
        c.fillStyle = VET_NOT_PALETTE.teal;
        c.fillText('KÖPEK: ~300 MİLYON (60x)', -iw / 2 + 34, 34);
        c.fillStyle = '#CBD5E1';
        c.beginPath();
        c.roundRect(-iw / 2 + 34, 60, iw - 68, 32, 16);
        c.fill();
        c.fillStyle = VET_NOT_PALETTE.tealMid;
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.beginPath();
        c.roundRect(-iw / 2 + 34, 60, Math.max(36, (iw - 68) * bp), 32, 16);
        c.fill();
        c.stroke();
      });

      drawPointerCallout(ctx, 916, 1308, 865, 1020, 'BURUN SENSÖRÜ', localT - 0.3);
    }

    if (sIdx === 5) {
      draw3DPillBadge(ctx, 'UÇUCU MOLEKÜLLER', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawScentWaves(ctx, 645, 1135, t, '#D97706');
      const tags = [
        { label: 'NEFES', x: 255, y: 690, delay: 0.4, icon: 'nose' as const, col: '#0F766E' },
        { label: 'TER', x: 540, y: 645, delay: 1.1, icon: 'droplet' as const, col: '#0284C7' },
        { label: 'İDRAR', x: 825, y: 690, delay: 1.8, icon: 'warning' as const, col: '#D97706' },
      ];
      for (const tg of tags) {
        if (localT >= tg.delay) {
          drawStickerCard(ctx, tg.x, tg.y + Math.sin(t * 3 + tg.x) * 8, 210, 144, (tg.x - 540) * 0.0002, localT - tg.delay, (c) => {
            if (tg.icon === 'nose') drawDogNoseIcon(c, 0, -20, 50, tg.col);
            else drawVectorIcon(c, tg.icon, 0, -20, 48, tg.col);
            c.fillStyle = INK;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = getCanvasFont(900, 26, 'rounded');
            c.fillText(tg.label, 0, 38);
          });
        }
      }
      if (localT > 1.2) {
        drawPointerCallout(ctx, 916, 1308, 865, 1020, 'KOKU İPUCU', localT - 1.2);
      }
    }

    if (sIdx === 6) {
      draw3DPillBadge(ctx, 'EĞİTİMLİ KÖPEKLER', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT);
      drawStickerCard(ctx, 540, 665, 760, 232, 0.015, localT, (c, w, h) => {
        const iw = w - 34;
        const ih = h - 34;
        c.fillStyle = '#F0F9FF';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
        c.fill();
        for (const si of [
          { x: -175, label: 'DÜŞÜK KAN ŞEKERİ', icon: 'droplet' as const, col: VET_NOT_PALETTE.red, bg: '#FFF1F2' },
          { x: 175, label: 'HASTALIK KOKUSU', icon: 'brain' as const, col: VET_NOT_PALETTE.teal, bg: '#ECFDF5' },
        ]) {
          c.fillStyle = si.bg;
          c.strokeStyle = INK;
          c.lineWidth = 4.5;
          c.beginPath();
          c.roundRect(si.x - 160, -72, 320, 144, 22);
          c.fill();
          c.stroke();
          drawVectorIcon(c, si.icon, si.x, -18, 56, si.col);
          c.fillStyle = INK;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = getCanvasFont(900, 22, 'rounded');
          c.fillText(si.label, si.x, 42);
        }
      });
    }

    if (sIdx === 7) {
      draw3DPillBadge(ctx, '2. NEDEN: GÖZLEM', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT);
      drawStickerCard(ctx, 540, 685, 226, 178, -0.04, localT, (c) => {
        c.fillStyle = '#E0F2FE';
        c.beginPath();
        c.roundRect(-95, -71, 190, 142, 20);
        c.fill();
        drawVectorIcon(c, 'eye', 0, -4, 92, '#0284C7', t);
      });
    }

    if (sIdx === 8) {
      draw3DPillBadge(ctx, 'SES · DURUŞ · RUTİN', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawPointerCallout(ctx, 326, 972, 205, 700, 'SES TONU', localT);
      if (localT > 1.1) drawPointerCallout(ctx, 412, 1068, 565, 650, 'DURUŞ', localT - 1.1);
      if (localT > 2.2) drawPointerCallout(ctx, 735, 1140, 865, 795, 'RUTİN', localT - 2.2);
    }

    if (sIdx === 9) {
      draw3DPillBadge(ctx, 'KOKU + DAVRANIŞ', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawStickerCard(ctx, 540, 680, 580, 240, -0.025, localT, (c, w, h) => {
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 80, 18);
        c.fill();
        drawDogNoseIcon(c, -135, -18, 68, VET_NOT_PALETTE.teal);
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 54, 'rounded');
        c.fillText('+', 0, -18);
        drawVectorIcon(c, 'eye', 135, -18, 68, '#0284C7');
        c.font = getCanvasFont(900, 30, 'rounded');
        c.fillText('İPUÇLARINI BİRLEŞTİRİR', 0, h / 2 - 36);
      });
      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.65 + hi * 0.34) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(hp * Math.PI);
        drawVectorIcon(ctx, 'heart', 515 + hi * 46, 1085 - hp * 90, 34 + hi * 4, '#FB7185');
        ctx.restore();
      }
    }

    if (sIdx === 10) {
      draw3DPillBadge(ctx, 'TANI TESTİ DEĞİLDİR!', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
    }

    if (sIdx === 11) {
      draw3DPillBadge(ctx, 'DOKTORA BAŞVURUN!', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawDoctorPhonePop(ctx, localT, t);
    }

    ctx.restore();
  }

  drawCompactBrandBadge(ctx, sIdx === 2 ? 'dark' : 'light');
  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning, subtitleSettings);
  }
  if (activeDotStep > 0) {
    drawDotStepper(ctx, 5, activeDotStep);
  }
}

/**
 * Bespoke v4.0 reference choreography for the catTailLanguage video (10 beats synced to Zuhal 37.49s MP3)
 */
function renderCatTailLanguage(
  ctx: CanvasRenderingContext2D,
  timeline: MasterTimeline,
  t: number,
  subtitleSettings: SubtitleSettings
): void {
  const sIdxRaw = timeline.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : timeline.sentences.length - 1;
  const activeSentence = timeline.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;

  const isWarning = sIdx === 4 || sIdx === 5 || sIdx === 7;
  const activeDotStep =
    sIdx <= 1 ? 0 : sIdx === 2 ? 1 : sIdx === 3 ? 2 : sIdx === 4 ? 3 : sIdx <= 6 ? 4 : 5;

  if (sIdx === 1) {
    drawOverviewGrid(ctx, localT, t, [
      { title: '1. DİK', sub: 'GÜVEN & SELAM', bg: '#DCFCE7', icon: 'heart', iconCol: VET_NOT_PALETTE.teal, delay: 0.0 },
      { title: '2. SORU İŞARETİ', sub: 'MERAK & OYUN', bg: '#FEF3C7', icon: 'paw', iconCol: '#D97706', delay: 0.2 },
      { title: '3. SALLAMA', sub: 'UYARI & ALAN', bg: '#E0F2FE', icon: 'tailFlick', iconCol: '#0284C7', delay: 0.4 },
      { title: '4. KABARIK', sub: 'KORKU & SAVUNMA', bg: '#FFE4E6', icon: 'warning', iconCol: VET_NOT_PALETTE.red, delay: 0.6 },
    ]);
  } else {
    const themeIdx =
      sIdx === 0 ? 0 : sIdx === 2 ? 2 : sIdx === 3 ? 3 : sIdx === 4 ? 4 : sIdx === 5 ? 1 : sIdx === 6 ? 5 : 6;
    const isClinic = sIdx >= 7;
    const roomTheme: StripedRoomTheme = isClinic
      ? {
          wallBase: '#E1F5F0',
          stripeColor: '#D1ECE6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: false,
          hasSofa: false,
          hasClinicCabinet: true,
        }
      : { ...ROOM_THEMES[themeIdx], hasClinicCabinet: false };

    drawStripedReferenceRoom(ctx, roomTheme, t);

    const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    // Owner (Elif) stays consistent across beats 0-6; male vet (Dr. Can) appears ONLY in final clinic scenes (7-9)
    const humanId = isClinic ? 'VETNOT_VET_FEMALE_01' : 'VETNOT_OWNER_FEMALE_01';
    const humanX = isClinic ? 345 : 350;
    const petX = 640;
    const petY = 1425;
    const humanY = 1445;

    let humanAnim: CharacterAnimation = 'pointPanel';
    let humanExpr: CharacterExpression = 'explaining';
    let petExpr: CharacterExpression = 'curious';
    let tailPose: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low' = 'upright';
    let showHearts = false;

    if (sIdx === 0) {
      humanAnim = localT < 1.8 ? 'thinkingChin' : 'pointPanel';
      humanExpr = 'curious';
      petExpr = 'curious';
      tailPose = 'swish';
    } else if (sIdx === 2) {
      humanAnim = 'thumbsUp';
      humanExpr = 'happy';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    } else if (sIdx === 3) {
      humanAnim = 'pointPanel';
      humanExpr = 'happy';
      petExpr = 'curious';
      tailPose = 'question';
    } else if (sIdx === 4) {
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
      petExpr = 'discomfort';
      tailPose = 'swish';
    } else if (sIdx === 5) {
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
      petExpr = 'alert';
      tailPose = 'puffed';
    } else if (sIdx === 6) {
      humanAnim = 'petting';
      humanExpr = 'loving';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    } else if (sIdx === 7) {
      humanAnim = localT < 2.2 ? 'explainClinic' : 'pointPanel';
      humanExpr = 'concerned';
      petExpr = 'discomfort';
      tailPose = 'low';
    } else {
      humanAnim = 'waveHello';
      humanExpr = 'happy';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    }

    const petAnchors = drawVetNotCharacter(ctx, {
      id: 'VETNOT_CAT_01',
      x: petX,
      y: petY,
      scale: 1.92,
      angle: 'sideLeft',
      expression: petExpr,
      animation: 'sit',
      tailPose,
      timeSec: t,
    });

    drawVetNotCharacter(ctx, {
      id: humanId,
      x: humanX,
      y: humanY,
      scale: isClinic ? 1.56 : 1.58,
      angle: isClinic ? 'front' : 'frontThreeQuarter',
      expression: humanExpr,
      animation: humanAnim,
      timeSec: t,
      ikTarget: humanAnim === 'petting' && petAnchors ? petAnchors.headAnchor : null,
    });

    if (showHearts) {
      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.65 + hi * 0.34) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(hp * Math.PI);
        drawVectorIcon(ctx, 'heart', 495 + hi * 38, 1085 - hp * 90, 32 + hi * 4, '#FB7185');
        ctx.restore();
      }
    }

    // Scene-specific 3D pill badges, sticker cards, and exact tail-anchor pointer callouts (facing=-1 -> right side)
    if (sIdx === 0) {
      draw3DPillBadge(ctx, 'KUYRUĞU NE DİYOR?', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, 1, 42);
      drawStickerCard(ctx, 845, 960, 128, 128, 0.09, 1, (c) => {
        c.fillStyle = '#FEF3C7';
        c.beginPath();
        c.roundRect(-48, -48, 96, 96, 18);
        c.fill();
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 74, 'rounded');
        c.fillText('?', 0, 5);
      });
    } else if (sIdx === 2) {
      draw3DPillBadge(ctx, '1. DİK KUYRUK', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 42);
      drawPointerCallout(ctx, 786, 1135, 825, 860, 'GÜVEN & SELAM', localT - 0.1);
    } else if (sIdx === 3) {
      draw3DPillBadge(ctx, '2. SORU İŞARETİ', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT, 42);
      drawPointerCallout(ctx, 825, 1102, 845, 850, 'OYUNA HAZIR', localT - 0.1);
    } else if (sIdx === 4) {
      draw3DPillBadge(ctx, '3. HIZLI SALLAMA', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 42);
      drawPointerCallout(ctx, 866, 1235, 850, 910, 'ALAN İSTİYOR!', localT - 0.1);
    } else if (sIdx === 5) {
      draw3DPillBadge(ctx, '4. KABARIK KUYRUK', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 42);
      drawPointerCallout(ctx, 816, 1142, 810, 860, 'KORKU & SAVUNMA', localT - 0.1);
    } else if (sIdx === 6) {
      draw3DPillBadge(ctx, 'GÜN İÇİNDE NORMALDİR', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 665, 780, 138, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'check', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
        c.fillStyle = INK;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 25, 'rounded');
        c.fillText('Kuyruk şekilleri duyguya göre', -iw / 2 + 116, -16);
        c.fillText('sık sık değişebilir.', -iw / 2 + 116, 18);
      });
    } else if (sIdx === 7) {
      draw3DPillBadge(ctx, 'NE ZAMAN VETERİNER?', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 415, 670, 680, 160, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FFF1F2';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'medicalCross', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.red, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 25, 'rounded');
        c.fillText('Sürekli düşük, hareketsiz kuyruk', -iw / 2 + 116, -18);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Dokununca acı tepkisi varsa hekime danışın', -iw / 2 + 116, 20);
      });
      drawPointerCallout(ctx, 868, 1396, 805, 1085, 'DÜŞÜK & HAREKETSİZ', localT - 0.2);
      drawDoctorPhonePop(ctx, localT, t);
    } else {
      draw3DPillBadge(ctx, 'SİZİN KEDİNİZ HANGİSİ?', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 675, 780, 220, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 34;
        const ih = h - 34;
        c.fillStyle = '#F8FAFC';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
        c.fill();
        ['DİK & MERAKLI', 'SALLAYAN'].forEach((opt, i) => {
          const ox = i === 0 ? -180 : 180;
          const bg = i === 0 ? '#FEF3C7' : '#CCFBF1';
          c.fillStyle = bg;
          c.strokeStyle = INK;
          c.lineWidth = 4.5;
          c.beginPath();
          c.roundRect(ox - 165, -70, 330, 140, 22);
          c.fill();
          c.stroke();
          c.fillStyle = i === 0 ? VET_NOT_PALETTE.goldBright : VET_NOT_PALETTE.teal;
          c.beginPath();
          c.arc(ox, -24, 24, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = i === 0 ? INK : '#FFFFFF';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = getCanvasFont(900, 26, 'rounded');
          c.fillText(String(i + 1), ox, -22);
          c.fillStyle = INK;
          c.font = getCanvasFont(900, 24, 'rounded');
          c.fillText(opt, ox, 36);
        });
      });
    }

    ctx.restore();
  }

  drawCompactBrandBadge(ctx, sIdx === 1 ? 'dark' : 'light');
  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning, subtitleSettings);
  }
  if (activeDotStep > 0) {
    drawDotStepper(ctx, 5, activeDotStep);
  }
}

/**
 * Bespoke v4.0/v14 reference choreography for the catKneading video (10 beats synced to Zuhal 35.004s MP3),
 * matching the exact approved catTailLanguage & dogDisease production template.
 */
function renderCatKneadingV4(
  ctx: CanvasRenderingContext2D,
  project: VetNotProject,
  timeline: MasterTimeline,
  t: number,
  subtitleSettings: SubtitleSettings
): void {
  const sIdxRaw = timeline.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : timeline.sentences.length - 1;
  const activeSentence = timeline.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;

  // Sub-beat split inside sentence 3 (8.22s–16.95s):
  // A: 8.22–12.46s ("yavruyken annelerinden süt emerken yaptıkları bu hareketi")
  // B: 12.46–16.95s ("büyüdüklerinde de kendilerini huzurlu ve güvende hissettiklerinde sürdürebilir")
  const isReason2 = sIdx === 3 && t >= 12.464;
  const isClinic = sIdx >= 5;
  const isWarning = sIdx === 1 || sIdx === 5 || sIdx === 6;

  const activeDotStep =
    sIdx <= 2 ? 0 : sIdx === 3 ? (isReason2 ? 2 : 1) : sIdx === 4 ? 3 : sIdx <= 6 ? 4 : 5;

  if (sIdx === 2) {
    drawOverviewGrid(ctx, localT, t, [
      { title: '1. BEBEKLİK', sub: 'SÜT REFLEKSİ', bg: '#DCFCE7', icon: 'droplet', iconCol: VET_NOT_PALETTE.teal, delay: 0.0 },
      { title: '2. HUZUR', sub: 'GÜVEN & RAHATLIK', bg: '#FEF3C7', icon: 'heart', iconCol: '#D97706', delay: 0.2 },
      { title: '3. KOKU', sub: 'BENİM ALANIM', bg: '#E0F2FE', icon: 'paw', iconCol: '#0284C7', delay: 0.4 },
      { title: '4. UYARI', sub: 'ANİDEN ARTARSA', bg: '#FFE4E6', icon: 'warning', iconCol: VET_NOT_PALETTE.red, delay: 0.6 },
    ]);
  } else {
    const themeIdx =
      sIdx === 0
        ? 0
        : sIdx === 1
          ? 1
          : sIdx === 3
            ? isReason2
              ? 5
              : 2
            : sIdx === 4
              ? 3
              : 6;

    const roomTheme: StripedRoomTheme = isClinic
      ? {
          wallBase: '#E1F5F0',
          stripeColor: '#D1ECE6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: false,
          hasSofa: false,
          hasClinicCabinet: true,
        }
      : { ...ROOM_THEMES[themeIdx], hasClinicCabinet: false };

    drawStripedReferenceRoom(ctx, roomTheme, t);

    const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    // K4 (solid coral sweater) across home scenes; K3 female vet ONLY in clinic & closing!
    const humanId = isClinic ? 'VETNOT_VET_FEMALE_01' : 'VETNOT_OWNER_FEMALE_01';
    const humanX = isClinic ? 345 : 350;
    const petX = 640;
    const petY = 1425;
    const humanY = 1445;

    let humanAnim: CharacterAnimation = 'pointPanel';
    let humanExpr: CharacterExpression = 'explaining';
    let petAnim: CharacterAnimation = 'sit';
    let petExpr: CharacterExpression = 'happy';
    let tailPose: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low' = 'upright';
    let showHearts = false;

    if (sIdx === 0) {
      humanAnim = localT < 1.8 ? 'thinkingChin' : 'pointPanel';
      humanExpr = 'curious';
      petAnim = 'kneadBlanket';
      petExpr = 'curious';
      tailPose = 'question';
    } else if (sIdx === 1) {
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
      petAnim = 'kneadBlanket';
      petExpr = 'curious';
      tailPose = 'swish';
    } else if (sIdx === 3 && !isReason2) {
      humanAnim = 'pointPanel';
      humanExpr = 'happy';
      petAnim = 'liePurr';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    } else if (isReason2) {
      humanAnim = 'petting';
      humanExpr = 'loving';
      petAnim = 'kneadLap';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    } else if (sIdx === 4) {
      humanAnim = 'pointPanel';
      humanExpr = 'explaining';
      petAnim = 'pawScentCheck';
      petExpr = 'happy';
      tailPose = 'upright';
    } else if (sIdx === 5 || sIdx === 6) {
      humanAnim = localT < 2.2 ? 'explainClinic' : 'pointPanel';
      humanExpr = 'concerned';
      petExpr = 'discomfort';
      tailPose = 'low';
    } else {
      humanAnim = 'waveHello';
      humanExpr = 'happy';
      petAnim = 'kneadBlanket';
      petExpr = 'happy';
      tailPose = 'upright';
      showHearts = true;
    }

    // Soft expanding mint scent rings beneath Mırmır's front paws during SEBEP 3 (sIdx === 4)
    if (sIdx === 4) {
      for (let i = 0; i < 3; i++) {
        const wp = (t * 0.95 + i * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - wp) * 0.85;
        ctx.strokeStyle = i % 2 === 0 ? '#0F766E' : '#34D399';
        ctx.lineWidth = 6 - wp * 3.5;
        ctx.beginPath();
        ctx.ellipse(petX - 18, petY - 8, 52 + wp * 135, 18 + wp * 44, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    const petAnchors = drawVetNotCharacter(ctx, {
      id: 'VETNOT_CAT_01',
      x: petX,
      y: petY,
      scale: 1.92,
      angle: 'sideLeft',
      expression: petExpr,
      animation: petAnim,
      tailPose,
      timeSec: t,
    });

    drawVetNotCharacter(ctx, {
      id: humanId,
      x: humanX,
      y: humanY,
      scale: isClinic ? 1.56 : 1.58,
      angle: isClinic ? 'front' : 'frontThreeQuarter',
      expression: humanExpr,
      animation: humanAnim,
      vetGender: isClinic ? 'female' : undefined,
      timeSec: t,
      ikTarget: humanAnim === 'petting' && petAnchors ? petAnchors.headAnchor : null,
    });

    if (showHearts) {
      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.65 + hi * 0.34) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(hp * Math.PI);
        drawVectorIcon(ctx, 'heart', 495 + hi * 38, 1085 - hp * 90, 32 + hi * 4, '#FB7185');
        ctx.restore();
      }
    }

    // Scene-specific 3D pill badges, sticker cards, and pointer callouts (exact v4.0/v14 styling)
    if (sIdx === 0) {
      draw3DPillBadge(ctx, 'HAMUR YOĞURUYOR?', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, 1, 42);
      drawStickerCard(ctx, 845, 960, 128, 128, 0.09, 1, (c) => {
        c.fillStyle = '#FEF3C7';
        c.beginPath();
        c.roundRect(-48, -48, 96, 96, 18);
        c.fill();
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 74, 'rounded');
        c.fillText('?', 0, 5);
      });
    } else if (sIdx === 1) {
      draw3DPillBadge(ctx, 'ŞIMARIKLIK DEĞİL!', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 42);
      drawStickerCard(ctx, 540, 665, 760, 148, -0.014, localT - 0.06, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FFF1F2';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'ban', -iw / 2 + 64, 0, 58, VET_NOT_PALETTE.red, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Oyun ya da şımarıklık değil', -iw / 2 + 116, -16);
        c.fillStyle = '#475569';
        c.font = getCanvasFont(700, 21, 'rounded');
        c.fillText('Kökü yavruluk dönemine dayanan güçlü bir içgüdü', -iw / 2 + 116, 18);
      });
    } else if (sIdx === 3 && !isReason2) {
      draw3DPillBadge(ctx, '1. BEBEKLİK REFLEKSİ', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 665, 760, 148, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'droplet', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Yavruyken süt akışı için', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 21, 'rounded');
        c.fillText('anne karnını yoğurma hareketinin devamıdır', -iw / 2 + 116, 18);
      });
      drawPointerCallout(ctx, 640, 1348, 800, 960, 'BEBEKLİK REFLEKSİ', localT - 0.1);
    } else if (isReason2) {
      const subT = Math.max(0, t - 12.464);
      draw3DPillBadge(ctx, '2. HUZUR & GÜVEN', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, subT, 42);
      drawStickerCard(ctx, 540, 665, 760, 148, 0.012, subT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FEFCE8';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'check', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Yetişkinken huzur ve güven', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 21, 'rounded');
        c.fillText('hissettiğinde bu alışkanlığı sürdürebilir', -iw / 2 + 116, 18);
      });
      drawPointerCallout(ctx, 650, 1338, 810, 965, 'RAHAT & GÜVENDE', subT - 0.1);
    } else if (sIdx === 4) {
      draw3DPillBadge(ctx, '3. KOKU İŞARETİ', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 42);
      drawStickerCard(ctx, 540, 665, 770, 148, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#EFF6FF';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'paw', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Patilerindeki koku bezleriyle', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 21, 'rounded');
        c.fillText('kendi izini ve güven mesajını bırakır', -iw / 2 + 116, 18);
      });
      drawPointerCallout(ctx, 618, 1396, 815, 1020, 'KOKU BEZLERİ', localT - 0.1);
    } else if (sIdx === 5 || sIdx === 6) {
      draw3DPillBadge(ctx, 'NE ZAMAN VETERİNER?', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 415, 670, 680, 160, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FFF1F2';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'medicalCross', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.red, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 25, 'rounded');
        c.fillText('Aniden aşırıya kaçıyorsa', -iw / 2 + 116, -18);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Tüy yolma veya huzursuzlukta hekime danışın', -iw / 2 + 116, 20);
      });
      drawPointerCallout(ctx, 848, 1378, 805, 1085, 'HEKİME DANIŞIN', localT - 0.2);
      drawDoctorPhonePop(ctx, localT, t);
    } else {
      const isClosingB = project.closingVariant !== 'A';
      if (isClosingB) {
        draw3DPillBadge(ctx, 'SİZİN KEDİNİZ HANGİSİ?', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
        drawStickerCard(ctx, 540, 675, 780, 220, -0.012, localT - 0.08, (c, w, h) => {
          const iw = w - 34;
          const ih = h - 34;
          c.fillStyle = '#F8FAFC';
          c.beginPath();
          c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
          c.fill();
          ['BATTANİYE', 'KUCAK / SİZ'].forEach((opt, i) => {
            const ox = i === 0 ? -180 : 180;
            const bg = i === 0 ? '#FEF3C7' : '#CCFBF1';
            c.fillStyle = bg;
            c.strokeStyle = INK;
            c.lineWidth = 4.5;
            c.beginPath();
            c.roundRect(ox - 165, -70, 330, 140, 22);
            c.fill();
            c.stroke();
            c.fillStyle = i === 0 ? VET_NOT_PALETTE.goldBright : VET_NOT_PALETTE.teal;
            c.beginPath();
            c.arc(ox, -24, 24, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.fillStyle = i === 0 ? INK : '#FFFFFF';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = getCanvasFont(900, 26, 'rounded');
            c.fillText(String(i + 1), ox, -22);
            c.fillStyle = INK;
            c.font = getCanvasFont(900, 26, 'rounded');
            c.fillText(opt, ox, 36);
          });
        });
      } else {
        draw3DPillBadge(ctx, 'YARIN: KUYRUK TİTREMESİ', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT, 38);
        drawStickerCard(ctx, 540, 665, 760, 152, -0.012, localT - 0.08, (c, w, h) => {
          const iw = w - 30;
          const ih = h - 30;
          c.fillStyle = '#ECFDF5';
          c.beginPath();
          c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
          c.fill();
          drawVectorIcon(c, 'paw', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          c.fillStyle = INK;
          c.font = getCanvasFont(900, 28, 'rounded');
          c.fillText('Kedi Davranışı #2', -iw / 2 + 116, -16);
          c.fillStyle = '#334155';
          c.font = getCanvasFont(700, 22, 'rounded');
          c.fillText('Kaçırmamak için abone olun!', -iw / 2 + 116, 20);
        });
      }
    }

    ctx.restore();
  }

  drawCompactBrandBadge(ctx, sIdx === 2 ? 'dark' : 'light');
  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning, subtitleSettings);
  }
  if (activeDotStep > 0) {
    drawDotStepper(ctx, 5, activeDotStep);
  }
}

/**
 * Bespoke v4.1 choreography for V16 (catPreferMen):
 * Mırmır visibly walks RIGHT toward Emre (VETNOT_OWNER_MALE_01) with head facing walking direction.
 */
function renderCatPreferMenV4(
  ctx: CanvasRenderingContext2D,
  timeline: MasterTimeline,
  t: number,
  subtitleSettings: SubtitleSettings
): void {
  const sIdxRaw = timeline.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : timeline.sentences.length - 1;
  const activeSentence = timeline.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;
  const sentDur = activeSentence ? Math.max(0.5, activeSentence.end - activeSentence.start) : 3.2;
  const p = clamp01(localT / sentDur);

  const isClinic = sIdx === 6;
  const isNormalNote = sIdx === 5;
  const isWarning = sIdx === 1 || isClinic;
  const activeDotStep =
    sIdx === 0 ? 0 : sIdx <= 2 ? 1 : sIdx <= 4 ? 2 : isNormalNote ? 2 : isClinic ? 3 : 4;

  const themeIdx =
    sIdx === 0 ? 0 : sIdx === 1 ? 1 : sIdx <= 5 ? 5 : 6;
  const roomTheme: StripedRoomTheme = isClinic
    ? {
        wallBase: '#E1F5F0',
        stripeColor: '#D1ECE6',
        rugOuter: '#67B7B0',
        rugInner: '#38958E',
        rugStitch: '#FFFFFF',
        hasPlant: true,
        hasWindow: false,
        hasSofa: false,
        hasClinicCabinet: true,
      }
    : { ...ROOM_THEMES[themeIdx], hasClinicCabinet: false };

  drawStripedReferenceRoom(ctx, roomTheme, t);

  const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 1280);
  ctx.scale(cutZoom, cutZoom);
  ctx.translate(-CANVAS_WIDTH / 2, -1280);

  if (isClinic) {
    // Clinic warning scene: female vet (K3) + Mırmır uncomfortable
    drawVetNotCharacter(ctx, {
      id: 'VETNOT_CAT_01',
      x: 640,
      y: 1425,
      scale: 1.9,
      angle: 'sideLeft',
      expression: 'discomfort',
      animation: 'sit',
      tailPose: 'low',
      timeSec: t,
    });
    drawVetNotCharacter(ctx, {
      id: 'VETNOT_VET_FEMALE_01',
      x: 345,
      y: 1445,
      scale: 1.56,
      angle: 'front',
      expression: 'concerned',
      animation: localT < 2.2 ? 'explainClinic' : 'pointPanel',
      vetGender: 'female',
      timeSec: t,
    });
  } else {
    // Home scenes: Elif on far left (on hook & closing), Emre calmly on right
    const showElif = sIdx === 0 || sIdx >= 7;
    if (showElif) {
      drawVetNotCharacter(ctx, {
        id: 'VETNOT_OWNER_FEMALE_01',
        x: 185,
        y: 1445,
        scale: 1.48,
        angle: 'frontThreeQuarter',
        expression: sIdx === 0 ? 'curious' : 'happy',
        animation: sIdx === 0 ? 'thinkingChin' : 'waveHello',
        timeSec: t,
      });
    }

    // Mırmır walks RIGHT (sideRight) toward Emre (x=805) in Hook, Myth, and Closing!
    let petX = 565;
    let petAnim: CharacterAnimation = 'sit';
    let petExpr: CharacterExpression = 'happy';
    let petAngle: 'sideRight' | 'frontThreeQuarter' = 'sideRight';
    let tailPose: 'upright' | 'question' | 'swish' | 'low' = 'upright';
    let showHearts = false;
    let maleAnim: CharacterAnimation = 'pointPanel';
    let maleExpr: CharacterExpression = 'happy';

    if (sIdx === 0) {
      const walkProgress = smootherstep01(p);
      petX = lerp(345, 575, walkProgress);
      petAnim = 'walk';
      petExpr = 'curious';
      petAngle = 'sideRight';
      tailPose = 'question';
      maleAnim = 'thinkingChin';
      maleExpr = 'happy';
    } else if (sIdx === 1) {
      const walkProgress = smootherstep01(Math.min(1, p * 1.15));
      petX = lerp(505, 585, walkProgress);
      petAnim = p < 0.7 ? 'walk' : 'sit';
      petExpr = 'happy';
      petAngle = 'sideRight';
      tailPose = 'upright';
      maleAnim = 'pointPanel';
      maleExpr = 'explaining';
    } else if (sIdx === 2) {
      petX = 585;
      petAnim = 'sit';
      petExpr = 'happy';
      petAngle = 'sideRight';
      tailPose = 'upright';
      maleAnim = 'pointPanel';
      maleExpr = 'happy';
    } else if (sIdx === 3 || sIdx === 4 || sIdx === 5) {
      petX = 585;
      petAnim = sIdx === 4 ? 'liePurr' : 'sit';
      petExpr = 'happy';
      petAngle = 'sideRight';
      tailPose = 'upright';
      showHearts = true;
      maleAnim = sIdx === 5 ? 'pointPanel' : 'petting';
      maleExpr = 'happy';
    } else {
      const walkLoop = smootherstep01(Math.min(1, p * 1.1));
      petX = lerp(360, 580, walkLoop);
      petAnim = p < 0.8 ? 'walk' : 'sit';
      petExpr = 'happy';
      petAngle = 'sideRight';
      tailPose = 'upright';
      showHearts = true;
      maleAnim = 'waveHello';
      maleExpr = 'happy';
    }

    const maleX = showElif ? 825 : 790;
    const petAnchors = drawVetNotCharacter(ctx, {
      id: 'VETNOT_CAT_01',
      x: petX,
      y: 1425,
      scale: 1.88,
      angle: petAngle,
      expression: petExpr,
      animation: petAnim,
      tailPose,
      timeSec: t,
    });

    drawVetNotCharacter(ctx, {
      id: 'VETNOT_OWNER_MALE_01',
      x: maleX,
      y: 1445,
      scale: 1.56,
      angle: 'sideLeft',
      expression: maleExpr,
      animation: maleAnim,
      timeSec: t,
      ikTarget: maleAnim === 'petting' && petAnchors ? petAnchors.headAnchor : null,
    });

    // Subtle direction arrow toward Emre during hook walking
    if (sIdx === 0) {
      drawPointerCallout(ctx, petX + 95, 1300, 545, 815, 'SAKİN KİŞİYE DOĞRU', localT - 0.12);
    }

    if (showHearts) {
      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.65 + hi * 0.34) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(hp * Math.PI);
        drawVectorIcon(ctx, 'heart', petX + 55 + hi * 34, 1110 - hp * 85, 30 + hi * 4, '#FB7185');
        ctx.restore();
      }
    }
  }

  // Scene-specific 3D badges & sticker cards (approved v4.1 styling)
  if (sIdx === 0) {
    draw3DPillBadge(ctx, 'NEDEN HEP ERKEKLERE?', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, 1, 40);
  } else if (sIdx === 1 || sIdx === 2) {
    draw3DPillBadge(ctx, 'CİNSİYET DEĞİL · SAKİNLİK', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 38);
    drawStickerCard(ctx, 540, 665, 760, 148, -0.012, localT - 0.06, (c, w, h) => {
      const iw = w - 30;
      const ih = h - 30;
      c.fillStyle = sIdx === 1 ? '#FFF1F2' : '#ECFDF5';
      c.beginPath();
      c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
      c.fill();
      drawVectorIcon(
        c,
        sIdx === 1 ? 'ban' : 'check',
        -iw / 2 + 64,
        0,
        56,
        sIdx === 1 ? VET_NOT_PALETTE.red : VET_NOT_PALETTE.teal,
        t
      );
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = INK;
      c.font = getCanvasFont(900, 26, 'rounded');
      c.fillText(
        sIdx === 1 ? 'Cinsiyet seçimi değil' : 'Sakin ve mesafeli duruş',
        -iw / 2 + 116,
        -16
      );
      c.fillStyle = '#334155';
      c.font = getCanvasFont(700, 21, 'rounded');
      c.fillText(
        sIdx === 1 ? 'Kedi sakin enerjiye daha rahat yaklaşır' : 'Kedi kendini daha rahat ve güvende hisseder',
        -iw / 2 + 116,
        18
      );
    });
  } else if (sIdx === 3 || sIdx === 4) {
    draw3DPillBadge(ctx, 'KİŞİSEL ALAN = GÜVEN', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT, 40);
    drawStickerCard(ctx, 540, 665, 770, 148, 0.01, localT - 0.08, (c, w, h) => {
      const iw = w - 30;
      const ih = h - 30;
      c.fillStyle = '#EFF6FF';
      c.beginPath();
      c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
      c.fill();
      drawVectorIcon(c, 'heart', -iw / 2 + 64, 0, 54, '#FB7185', t);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = INK;
      c.font = getCanvasFont(900, 26, 'rounded');
      c.fillText('Yavaş hareket & yumuşak ses', -iw / 2 + 116, -16);
      c.fillStyle = '#334155';
      c.font = getCanvasFont(700, 21, 'rounded');
      c.fillText('Uzun göz teması kurmamak güven verir', -iw / 2 + 116, 18);
    });
  } else if (isNormalNote) {
    draw3DPillBadge(ctx, 'GENELDE NORMALDİR', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
    drawStickerCard(ctx, 540, 665, 760, 148, -0.01, localT - 0.08, (c, w, h) => {
      const iw = w - 30;
      const ih = h - 30;
      c.fillStyle = '#ECFDF5';
      c.beginPath();
      c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
      c.fill();
      drawVectorIcon(c, 'check', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = INK;
      c.font = getCanvasFont(900, 26, 'rounded');
      c.fillText('Tek kişiye yakınlık normal', -iw / 2 + 116, -16);
      c.fillStyle = '#334155';
      c.font = getCanvasFont(700, 21, 'rounded');
      c.fillText('Kendini güvende hissettiği kişiyle bağ kurar', -iw / 2 + 116, 18);
    });
  } else if (isClinic) {
    draw3DPillBadge(ctx, 'NE ZAMAN VETERİNER?', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
    drawStickerCard(ctx, 415, 670, 680, 160, -0.012, localT - 0.08, (c, w, h) => {
      const iw = w - 30;
      const ih = h - 30;
      c.fillStyle = '#FFF1F2';
      c.beginPath();
      c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
      c.fill();
      drawVectorIcon(c, 'medicalCross', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.red, t);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = INK;
      c.font = getCanvasFont(900, 25, 'rounded');
      c.fillText('Sürekli korku veya tıslama', -iw / 2 + 116, -18);
      c.fillStyle = '#334155';
      c.font = getCanvasFont(700, 20, 'rounded');
      c.fillText('Sürekli saklanıyorsa hekime danışın', -iw / 2 + 116, 20);
    });
    drawDoctorPhonePop(ctx, localT, t);
  } else {
    draw3DPillBadge(ctx, 'EN ÇOK KİME GİDİYOR?', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
    drawStickerCard(ctx, 540, 675, 780, 220, -0.012, localT - 0.08, (c, w, h) => {
      const iw = w - 34;
      const ih = h - 34;
      c.fillStyle = '#F8FAFC';
      c.beginPath();
      c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
      c.fill();
      ['ERKEK', 'KADIN'].forEach((opt, i) => {
        const ox = i === 0 ? -180 : 180;
        const bg = i === 0 ? '#FEF3C7' : '#CCFBF1';
        c.fillStyle = bg;
        c.strokeStyle = INK;
        c.lineWidth = 4.5;
        c.beginPath();
        c.roundRect(ox - 165, -70, 330, 140, 22);
        c.fill();
        c.stroke();
        c.fillStyle = i === 0 ? VET_NOT_PALETTE.goldBright : VET_NOT_PALETTE.teal;
        c.beginPath();
        c.arc(ox, -24, 24, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = i === 0 ? INK : '#FFFFFF';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText(String(i + 1), ox, -22);
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 28, 'rounded');
        c.fillText(opt, ox, 36);
      });
    });
  }

  ctx.restore();
  drawCompactBrandBadge(ctx);
  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning, subtitleSettings);
  }
  if (activeDotStep > 0) {
    drawDotStepper(ctx, 4, activeDotStep);
  }
}

/**
 * Bespoke bowl prop for V17 (catMilkLactose): milk or sparkling fresh water, with optional red ban ring.
 */
function drawMilkOrWaterBowl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'milk' | 'water',
  t: number,
  banned = false
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 82, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic bowl rim + body
  ctx.fillStyle = kind === 'milk' ? '#FDE68A' : '#99F6E4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-72, -6);
  ctx.lineTo(-56, 30);
  ctx.quadraticCurveTo(0, 42, 56, 30);
  ctx.lineTo(72, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner stripe
  ctx.fillStyle = kind === 'milk' ? '#F59E0B' : '#0F766E';
  ctx.fillRect(-52, 8, 104, 10);

  // Liquid ellipse
  ctx.fillStyle = kind === 'milk' ? '#FFFDF7' : '#38BDF8';
  ctx.beginPath();
  ctx.ellipse(0, -6, 68, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle highlight / ripple
  if (kind === 'water') {
    const r = 22 + Math.sin(t * 4) * 5;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, r, r * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-18, -8, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rising aroma wisps
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const wx = i * 24;
      const lift = ((t * 28 + (i + 1) * 14) % 36);
      ctx.globalAlpha = 1 - lift / 36;
      ctx.beginPath();
      ctx.moveTo(wx, -26 - lift * 0.6);
      ctx.quadraticCurveTo(wx + 8 * Math.sin(t * 4 + i), -42 - lift * 0.6, wx, -58 - lift * 0.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Optional red ban ring over milk bowl
  if (banned) {
    const pulse = 1 + Math.sin(t * 6) * 0.04;
    ctx.save();
    ctx.translate(0, -24);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = VET_NOT_PALETTE.red;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-39, -39);
    ctx.lineTo(39, 39);
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'water') {
    const bob = Math.sin(t * 4) * 4;
    ctx.save();
    ctx.translate(58, -42 + bob);
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-2, 7);
    ctx.lineTo(9, -6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Cute kitten milk-formula bottle / tin prop for V17 (catMilkLactose) kitten exception beat.
 */
function drawKittenFormulaProp(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const bob = Math.sin(t * 2.5) * 3;
  ctx.save();
  ctx.translate(x, y + bob);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 56 - bob, 56, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Formula tin body
  ctx.fillStyle = '#FFF8E6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-42, -32, 84, 84, 14);
  ctx.fill();
  ctx.stroke();

  // Lid
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.roundRect(-46, -48, 92, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Label stripe
  ctx.fillStyle = '#CCFBF1';
  ctx.fillRect(-38, -8, 76, 40);
  ctx.fillStyle = '#0B2F3A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 15, 'rounded');
  ctx.fillText('YAVRU', 0, 4);
  ctx.fillText('SÜT TOZU', 0, 21);

  ctx.restore();
}

/**
 * Bespoke v4.2 choreography for V17 (catMilkLactose):
 * "Kedilere İnek Sütü Verilir mi? Asıl Sorun Laktoz!"
 */
function renderCatMilkLactoseV4(
  ctx: CanvasRenderingContext2D,
  timeline: MasterTimeline,
  t: number,
  subtitleSettings: SubtitleSettings
): void {
  const sIdxRaw = timeline.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : timeline.sentences.length - 1;
  const activeSentence = timeline.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;
  const sentDur = activeSentence ? Math.max(0.5, activeSentence.end - activeSentence.start) : 3.0;
  const p = clamp01(localT / sentDur);

  const isClinic = sIdx === 6 || sIdx === 7;
  const isWarning = sIdx === 1 || sIdx === 2 || sIdx === 3 || isClinic;
  const activeDotStep =
    sIdx === 0
      ? 0
      : sIdx === 1
        ? 0
        : sIdx <= 3
          ? 1
          : sIdx === 4
            ? 2
            : sIdx === 5
              ? 3
              : isClinic
                ? 4
                : 5;

  if (sIdx === 1) {
    drawOverviewGrid(ctx, localT, t, [
      { title: '1. LAKTOZ', sub: 'SÜT ŞEKERİ', bg: '#FFE4E6', icon: 'ban', iconCol: VET_NOT_PALETTE.red, delay: 0.0 },
      { title: '2. SİNDİRİM', sub: 'GAZ & İSHAL', bg: '#FEF3C7', icon: 'warning', iconCol: '#D97706', delay: 0.16 },
      { title: '3. DOĞRUSU', sub: 'TAZE SU', bg: '#DCFCE7', icon: 'droplet', iconCol: VET_NOT_PALETTE.teal, delay: 0.32 },
      { title: '4. UYARI', sub: 'VETERİNER', bg: '#E0F2FE', icon: 'medicalCross', iconCol: '#0284C7', delay: 0.48 },
    ]);
  } else {
    const themeIdx =
      sIdx === 0
        ? 0
        : sIdx === 2
          ? 2
          : sIdx === 3
            ? 3
            : sIdx === 4
              ? 5
              : sIdx === 5
                ? 4
                : sIdx >= 8
                  ? 0
                  : 6;

    const roomTheme: StripedRoomTheme = isClinic
      ? {
          wallBase: '#E1F5F0',
          stripeColor: '#D1ECE6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: false,
          hasSofa: false,
          hasClinicCabinet: true,
        }
      : { ...ROOM_THEMES[themeIdx], hasClinicCabinet: false };

    drawStripedReferenceRoom(ctx, roomTheme, t);

    const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    if (isClinic) {
      drawVetNotCharacter(ctx, {
        id: 'VETNOT_CAT_01',
        x: 645,
        y: 1425,
        scale: 1.9,
        angle: 'sideLeft',
        expression: 'discomfort',
        animation: 'sit',
        tailPose: 'low',
        timeSec: t,
      });
      drawVetNotCharacter(ctx, {
        id: 'VETNOT_VET_FEMALE_01',
        x: 345,
        y: 1445,
        scale: 1.56,
        angle: 'front',
        expression: 'concerned',
        animation: sIdx === 6 ? 'stopGesture' : localT < 2.2 ? 'explainClinic' : 'pointPanel',
        vetGender: 'female',
        timeSec: t,
      });
      drawMilkOrWaterBowl(ctx, 505, 1478, 'milk', t, true);
    } else {
      let humanAnim: CharacterAnimation = 'thinkingChin';
      let humanExpr: CharacterExpression = 'curious';
      let petX = 685;
      let petAnim: CharacterAnimation = 'sit';
      let petExpr: CharacterExpression = 'curious';
      let tailPose: 'upright' | 'question' | 'swish' | 'low' = 'question';

      if (sIdx === 0) {
        petX = lerp(745, 650, smootherstep01(p));
        petAnim = 'walk';
        petExpr = 'curious';
        tailPose = 'question';
        humanAnim = 'thinkingChin';
        humanExpr = 'curious';
      } else if (sIdx === 2) {
        petX = 710;
        petAnim = 'sit';
        petExpr = 'curious';
        tailPose = 'question';
        humanAnim = 'stopGesture';
        humanExpr = 'concerned';
      } else if (sIdx === 3) {
        petX = 680;
        petAnim = 'crouchHide';
        petExpr = 'discomfort';
        tailPose = 'low';
        humanAnim = 'thinkingChin';
        humanExpr = 'concerned';
      } else if (sIdx === 4) {
        petX = 710;
        petAnim = 'sit';
        petExpr = 'happy';
        tailPose = 'upright';
        humanAnim = 'pointPanel';
        humanExpr = 'happy';
      } else if (sIdx === 5) {
        petX = 695;
        petAnim = 'liePurr';
        petExpr = 'happy';
        tailPose = 'upright';
        humanAnim = 'waveHello';
        humanExpr = 'happy';
      } else {
        petX = 710;
        petAnim = 'pawPlay';
        petExpr = 'happy';
        tailPose = 'upright';
        humanAnim = 'waveHello';
        humanExpr = 'happy';
      }

      drawVetNotCharacter(ctx, {
        id: 'VETNOT_OWNER_FEMALE_01',
        x: 270,
        y: 1445,
        scale: 1.54,
        angle: 'frontThreeQuarter',
        expression: humanExpr,
        animation: humanAnim,
        timeSec: t,
      });

      drawVetNotCharacter(ctx, {
        id: 'VETNOT_CAT_01',
        x: petX,
        y: 1425,
        scale: 1.88,
        angle: 'sideLeft',
        expression: petExpr,
        animation: petAnim,
        tailPose,
        timeSec: t,
      });

      // Topic-specific floor props synced to narration!
      if (sIdx === 0) {
        drawMilkOrWaterBowl(ctx, 495, 1465, 'milk', t, false);
        drawPointerCallout(ctx, 495, 1425, 505, 835, 'İNEK SÜTÜ KASESİ', localT - 0.1);
      } else if (sIdx === 2) {
        drawMilkOrWaterBowl(ctx, 495, 1465, 'milk', t, true);
      } else if (sIdx === 3) {
        // Subtle wavy discomfort rings around Mırmır's tummy
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
        ctx.lineWidth = 4;
        for (let r = 0; r < 2; r++) {
          const rp = (t * 1.4 + r * 0.5) % 1;
          ctx.globalAlpha = (1 - rp) * 0.7;
          ctx.beginPath();
          ctx.ellipse(petX - 10, 1345, 70 + rp * 52, 42 + rp * 28, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (sIdx === 4) {
        drawMilkOrWaterBowl(ctx, 495, 1465, 'water', t, false);
      } else if (sIdx === 5) {
        drawKittenFormulaProp(ctx, 480, 1435, t);
        for (let hi = 0; hi < 3; hi++) {
          const hp = (t * 0.65 + hi * 0.34) % 1;
          ctx.save();
          ctx.globalAlpha = Math.sin(hp * Math.PI);
          drawVectorIcon(ctx, 'heart', petX - 35 + hi * 38, 1135 - hp * 80, 28 + hi * 4, '#FB7185');
          ctx.restore();
        }
      } else if (sIdx >= 8) {
        drawMilkOrWaterBowl(ctx, 495, 1465, 'milk', t, false);
      }
    }

    // Scene 3D Badges & Sticker Cards
    if (sIdx === 0) {
      draw3DPillBadge(ctx, 'KEDİLERE SÜT VERİLİR Mİ?', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, 1, 38);
    } else if (sIdx === 2) {
      draw3DPillBadge(ctx, 'ASIL SORUN: LAKTOZ', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 665, 760, 148, -0.012, localT - 0.06, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FFF1F2';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'ban', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.red, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Laktozu sindiremezler', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Yetişkin kediler süt şekerini parçalayamaz', -iw / 2 + 116, 18);
      });
    } else if (sIdx === 3) {
      draw3DPillBadge(ctx, 'SİNDİRİM SORUNLARI', '#D97706', '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 665, 760, 148, 0.01, localT - 0.06, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FEF3C7';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'warning', -iw / 2 + 64, 0, 54, '#D97706', t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Gaz, şişkinlik ve ishal', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('İnek sütü midede rahatsızlık yapabilir', -iw / 2 + 116, 18);
      });
    } else if (sIdx === 4) {
      draw3DPillBadge(ctx, 'EN SAĞLIKLI: TAZE SU', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 540, 665, 760, 148, -0.01, localT - 0.06, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'check', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.teal, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 26, 'rounded');
        c.fillText('Her zaman taze su', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Sıvı ihtiyacı için en güvenli seçim', -iw / 2 + 116, 18);
      });
    } else if (sIdx === 5) {
      draw3DPillBadge(ctx, 'YAVRU KEDİ İSTİSNASI', VET_NOT_PALETTE.goldBright, INK, CANVAS_WIDTH / 2, 425, localT, 39);
      drawStickerCard(ctx, 540, 665, 770, 148, 0.01, localT - 0.06, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#EFF6FF';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'heart', -iw / 2 + 64, 0, 54, '#FB7185', t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 25, 'rounded');
        c.fillText('Özel yavru kedi süt tozu', -iw / 2 + 116, -16);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Anne sütü yoksa özel formül kullanın', -iw / 2 + 116, 18);
      });
    } else if (isClinic) {
      draw3DPillBadge(ctx, 'NE ZAMAN VETERİNER?', VET_NOT_PALETTE.red, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 40);
      drawStickerCard(ctx, 415, 670, 680, 160, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 30;
        const ih = h - 30;
        c.fillStyle = '#FFF1F2';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
        c.fill();
        drawVectorIcon(c, 'medicalCross', -iw / 2 + 64, 0, 56, VET_NOT_PALETTE.red, t);
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 25, 'rounded');
        c.fillText('Kusma, ishal veya halsizlik', -iw / 2 + 116, -18);
        c.fillStyle = '#334155';
        c.font = getCanvasFont(700, 20, 'rounded');
        c.fillText('Vakit kaybetmeden hekime danışın', -iw / 2 + 116, 20);
      });
      drawDoctorPhonePop(ctx, localT, t);
    } else {
      draw3DPillBadge(ctx, 'SÜT KOKUSUNA KOŞAR MI?', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT, 38);
      drawStickerCard(ctx, 540, 675, 780, 220, -0.012, localT - 0.08, (c, w, h) => {
        const iw = w - 34;
        const ih = h - 34;
        c.fillStyle = '#F8FAFC';
        c.beginPath();
        c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
        c.fill();
        ['EVET, KOŞAR', 'HAYIR'].forEach((opt, i) => {
          const ox = i === 0 ? -180 : 180;
          const bg = i === 0 ? '#FEF3C7' : '#CCFBF1';
          c.fillStyle = bg;
          c.strokeStyle = INK;
          c.lineWidth = 4.5;
          c.beginPath();
          c.roundRect(ox - 165, -70, 330, 140, 22);
          c.fill();
          c.stroke();
          c.fillStyle = i === 0 ? VET_NOT_PALETTE.goldBright : VET_NOT_PALETTE.teal;
          c.beginPath();
          c.arc(ox, -24, 24, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = i === 0 ? INK : '#FFFFFF';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = getCanvasFont(900, 26, 'rounded');
          c.fillText(String(i + 1), ox, -22);
          c.fillStyle = INK;
          c.font = getCanvasFont(900, 26, 'rounded');
          c.fillText(opt, ox, 36);
        });
      });
    }

    ctx.restore();
  }

  drawCompactBrandBadge(ctx, sIdx === 1 ? 'dark' : 'light');
  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning, subtitleSettings);
  }
  if (activeDotStep > 0) {
    drawDotStepper(ctx, 5, activeDotStep);
  }
}

/**
 * Universal 9:16 Vet Not v4.0 Reference-Style Production Renderer (for ALL projects!)
 */
export function renderReferenceProductionFrame(
  ctx: CanvasRenderingContext2D,
  project: VetNotProject,
  timeline: MasterTimeline,
  timeSec: number,
  subtitleSettings: SubtitleSettings,
  options?: { showSafeZone?: boolean }
): void {
  const clampedTime = Math.max(0, Math.min(timeline.durationSec, timeSec));

  ctx.save();
  if (project.id === 'catMilkLactose') {
    renderCatMilkLactoseV4(ctx, timeline, clampedTime, subtitleSettings);
  } else if (project.id === 'catPreferMen') {
    renderCatPreferMenV4(ctx, timeline, clampedTime, subtitleSettings);
  } else if (project.id === 'catKneading') {
    renderCatKneadingV4(ctx, project, timeline, clampedTime, subtitleSettings);
  } else if (project.id === 'dogDisease') {
    renderApprovedDogDisease(ctx, timeline, clampedTime, subtitleSettings);
  } else if (project.id === 'catTailLanguage') {
    renderCatTailLanguage(ctx, timeline, clampedTime, subtitleSettings);
  } else {
    const sceneIdxRaw = timeline.scenes.findIndex((s) => clampedTime >= s.start && clampedTime <= s.end);
    const sceneIdx = sceneIdxRaw >= 0 ? sceneIdxRaw : Math.max(0, timeline.scenes.length - 1);
    const seg = timeline.scenes[sceneIdx];
    const scene: VetNotSceneSpec | undefined = seg?.scene ?? project.scenes[0];
    const localT = seg ? Math.max(0, clampedTime - seg.start) : 0;
    const sceneDur = seg ? Math.max(0.5, seg.end - seg.start) : 4;
    const p = clamp01(localT / sceneDur);
    const activeSentence =
      timeline.sentences.find((s) => clampedTime >= s.start && clampedTime <= s.end) ??
      timeline.sentences[timeline.sentences.length - 1];
    const spoken = (activeSentence?.text ?? '').toLocaleLowerCase('tr-TR');

    const isClinic = Boolean(scene?.isClinicalClosing);
    const isNight = Boolean(scene?.isNight);
    const isWarning =
      isClinic ||
      scene?.animation === 'stopGesture' ||
      scene?.preset.includes('Myth') ||
      scene?.preset.includes('Hazard') ||
      scene?.preset.includes('Stop') ||
      spoken.includes('zararlı') ||
      spoken.includes('tehlike') ||
      spoken.includes('değil') ||
      spoken.includes('doktor') ||
      spoken.includes('veteriner');

    const baseTheme = ROOM_THEMES[sceneIdx % ROOM_THEMES.length];
    const theme: StripedRoomTheme = isClinic
      ? {
          wallBase: '#E1F5F0',
          stripeColor: '#D1ECE6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasWindow: false,
          hasSofa: false,
          hasPlant: true,
          hasClinicCabinet: true,
          isNight: false,
        }
      : {
          ...baseTheme,
          hasClinicCabinet: false,
          hasPlant:
            baseTheme.hasPlant &&
            scene?.roomProp !== 'ajarDoor' &&
            scene?.roomProp !== 'foodWaterBowls' &&
            scene?.roomProp !== 'adoptionPrepSet',
          isNight,
        };

    drawStripedReferenceRoom(ctx, theme, clampedTime, Boolean(scene?.hasWindowMesh));

    if (scene?.roomProp) {
      drawRoomPropBack(ctx, scene.roomProp, clampedTime);
    }

    const cutZoom = sceneIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    // Character placement + dynamic spoken-sentence actions
    if (scene) {
      const hasPartner = Boolean(scene.secondaryCharacter);
      const isCat = scene.primaryCharacter === 'VETNOT_CAT_01';
      let petX = hasPartner ? 660 : 540;
      let petY = 1425;
      let humanX = isClinic ? 345 : 355;
      const humanY = 1445;

      if (scene.roomProp === 'deskKeyboard') {
        humanX = 300;
        petX = 710;
        petY = 1230;
      } else if (scene.roomProp === 'cardboardBox') {
        petX = 540;
        petY = 1365;
      } else if (scene.roomProp === 'ajarDoor') {
        humanX = 420;
        petX = hasPartner ? 665 : 510;
      }

      let petAnim: CharacterAnimation = scene.animation;
      let petExpr: CharacterExpression = scene.expression;
      let humanAnim: CharacterAnimation = isClinic ? 'explainClinic' : scene.animation;
      let humanExpr: CharacterExpression = isClinic ? 'explaining' : 'loving';

      if (isClinic) {
        if (spoken.includes('yorum') || spoken.includes('yazın') || spoken.includes('?')) {
          humanAnim = 'waveHello';
          humanExpr = 'happy';
          petExpr = 'happy';
        } else if (spoken.includes('arayın') || spoken.includes('danışın') || spoken.includes('başvurun')) {
          humanAnim = 'pointPanel';
          humanExpr = 'explaining';
        }
      } else {
        if (
          isCat &&
          (scene.preset === 'legRubMythCompare' ||
            scene.preset === 'legRubScentMark' ||
            scene.preset === 'legRubGroupScent')
        ) {
          petAnim = 'rubStretch';
          petExpr = 'happy';
        } else if (scene.animation === 'liePurr' && p > 0.55) {
          petAnim = 'curledSleep';
        }

        if (scene.animation === 'stopGesture' || spoken.includes('zararlı') || spoken.includes('kaldırın')) {
          humanAnim = 'stopGesture';
          humanExpr = 'concerned';
        } else if (spoken.includes('telefon') || spoken.includes('arayın')) {
          humanAnim = 'phoneCall';
          humanExpr = 'concerned';
        } else if (spoken.includes('fotoğraf')) {
          humanAnim = 'takePhoto';
          humanExpr = 'concerned';
        } else if (scene.preset === 'ctaCommentClosing' || spoken.includes('yorum') || spoken.includes('yazın')) {
          humanAnim = 'waveHello';
          humanExpr = 'happy';
        } else if (scene.preset === 'adoptFromShelter' || scene.preset === 'starterWand') {
          humanAnim = 'thumbsUp';
          humanExpr = 'happy';
        } else if (scene.animation === 'petting') {
          humanAnim = 'petting';
          humanExpr = 'loving';
        } else if (scene.preset.includes('Myth') || spoken.includes('?')) {
          humanAnim = localT < 1.2 ? 'thinkingChin' : 'pointPanel';
          humanExpr = localT < 1.2 ? 'curious' : 'explaining';
        } else {
          humanAnim = p < 0.5 ? 'pointPanel' : 'thumbsUp';
          humanExpr = 'explaining';
        }
      }

      const petScale = isCat ? 1.92 : 1.84;
      const petAnchors = drawVetNotCharacter(ctx, {
        id: scene.primaryCharacter,
        x: petX,
        y: petY,
        scale: petScale,
        angle: scene.characterAngle,
        expression: petExpr,
        animation: petAnim,
        timeSec: clampedTime,
      });

      if (scene.roomProp) {
        drawRoomPropFront(ctx, scene.roomProp);
      }

      if (scene.secondaryCharacter) {
        drawVetNotCharacter(ctx, {
          id: scene.secondaryCharacter,
          x: humanX,
          y: humanY,
          scale: isClinic ? 1.56 : 1.58,
          angle: isClinic ? 'front' : 'frontThreeQuarter',
          expression: humanExpr,
          animation: humanAnim,
          timeSec: clampedTime,
          ikTarget: humanAnim === 'petting' && petAnchors ? petAnchors.headAnchor : null,
        });
      }

      // 3D Extruded Pill Badge matching Vet Not brand color coding
      const pillFill = isClinic || isWarning
        ? VET_NOT_PALETTE.red
        : scene.preset.includes('Hook')
          ? VET_NOT_PALETTE.goldBright
          : VET_NOT_PALETTE.teal;
      const pillTextCol = pillFill === VET_NOT_PALETTE.goldBright ? INK : '#FFFFFF';
      const pillLabel = scene.cardTitle || scene.categoryBadge;
      draw3DPillBadge(ctx, pillLabel, pillFill, pillTextCol, CANVAS_WIDTH / 2, 425, localT, pillLabel.length > 26 ? 34 : 40);

      // Clean center-upper sticker card for key visual/explanation (no giant blocking boxes!)
      const showClinicPhone =
        isClinic &&
        (spoken.includes('doktor') ||
          spoken.includes('veteriner') ||
          spoken.includes('arayın') ||
          spoken.includes('danışın'));

      if (scene.preset === 'dogEarCanalDiagram') {
        drawStickerCard(ctx, 540, 695, 760, 265, -0.01, localT, (c, w, h) => {
          const iw = w - 34;
          const ih = h - 34;
          c.fillStyle = '#FFF1F2';
          c.beginPath();
          c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
          c.fill();
          // L-shaped dog ear canal
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.strokeStyle = INK;
          c.lineWidth = 44;
          c.beginPath();
          c.moveTo(-220, -68);
          c.lineTo(-220, 46);
          c.lineTo(-80, 46);
          c.stroke();
          c.strokeStyle = '#FFE4E6';
          c.lineWidth = 34;
          c.stroke();
          // Eardrum
          c.fillStyle = VET_NOT_PALETTE.red;
          c.strokeStyle = INK;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(-74, 46, 8, 17, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          // Cotton swab pushing wax
          const push = Math.max(0, Math.sin(clampedTime * 4) * 7);
          c.strokeStyle = '#64748B';
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(-220, -84 + push);
          c.lineTo(-220, -10 + push);
          c.stroke();
          c.fillStyle = '#FFFFFF';
          c.strokeStyle = INK;
          c.lineWidth = 2.5;
          c.beginPath();
          c.ellipse(-220, -6 + push, 9, 13, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = '#D97706';
          c.beginPath();
          c.arc(-205 + push * 0.6, 46, 12, 0, Math.PI * 2);
          c.fill();

          c.textAlign = 'left';
          c.textBaseline = 'middle';
          c.fillStyle = VET_NOT_PALETTE.red;
          c.font = getCanvasFont(900, 30, 'rounded');
          c.fillText('L-ŞEKİLLİ KANAL', -10, -40);
          c.fillStyle = INK;
          c.font = getCanvasFont(700, 24, 'rounded');
          c.fillText('Çubuk kiri dibe iter,', -10, 6);
          c.fillText('kulak zarına zarar verebilir.', -10, 40);
        });
      } else if (scene.preset === 'ctaCommentClosing' && scene.ctaOptions) {
        drawStickerCard(ctx, 540, 675, 780, 220, -0.012, localT, (c, w, h) => {
          const iw = w - 34;
          const ih = h - 34;
          c.fillStyle = '#F8FAFC';
          c.beginPath();
          c.roundRect(-iw / 2, -ih / 2, iw, ih, 20);
          c.fill();
          scene.ctaOptions!.forEach((opt, i) => {
            const ox = i === 0 ? -180 : 180;
            const bg = i === 0 ? '#FEF3C7' : '#CCFBF1';
            c.fillStyle = bg;
            c.strokeStyle = INK;
            c.lineWidth = 4.5;
            c.beginPath();
            c.roundRect(ox - 165, -70, 330, 140, 22);
            c.fill();
            c.stroke();
            c.fillStyle = i === 0 ? VET_NOT_PALETTE.goldBright : VET_NOT_PALETTE.teal;
            c.beginPath();
            c.arc(ox, -24, 24, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.fillStyle = i === 0 ? INK : '#FFFFFF';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = getCanvasFont(900, 26, 'rounded');
            c.fillText(String(i + 1), ox, -22);
            c.fillStyle = INK;
            c.font = getCanvasFont(900, 24, 'rounded');
            c.fillText(toTurkishUpper(opt), ox, 36, 300);
          });
        });
      } else if (scene.cardSubtitle || scene.mechanismDetail) {
        const subText = scene.cardSubtitle ?? scene.mechanismDetail ?? '';
        const detailText = scene.cardSubtitle && scene.mechanismDetail ? scene.mechanismDetail : undefined;
        const cardX = showClinicPhone ? 415 : 540;
        const cardW = showClinicPhone ? 680 : 800;
        const textMaxW = cardW - 180;

        const wrapLines = (text: string, font: string, maxLines: number): string[] => {
          ctx.save();
          ctx.font = font;
          const words = text.split(/\s+/).filter(Boolean);
          const lines: string[] = [];
          let cur = '';
          for (let i = 0; i < words.length; i++) {
            const w = words[i];
            const candidate = cur ? `${cur} ${w}` : w;
            if (ctx.measureText(candidate).width <= textMaxW || !cur) {
              cur = candidate;
            } else {
              lines.push(cur);
              if (lines.length === maxLines - 1) {
                cur = words.slice(i).join(' ');
                break;
              }
              cur = w;
            }
          }
          if (cur) lines.push(cur);
          ctx.restore();
          return lines;
        };

        const titleFont = getCanvasFont(900, 25, 'rounded');
        const detailFont = getCanvasFont(700, 20, 'rounded');
        const titleLines = wrapLines(subText, titleFont, 2);
        const detailLines = detailText ? wrapLines(detailText, detailFont, 2) : [];
        const totalTextH = titleLines.length * 32 + (detailLines.length ? detailLines.length * 26 + 8 : 0);
        const cardH = Math.max(132, totalTextH + 72);

        drawStickerCard(ctx, cardX, 665, cardW, cardH, sceneIdx % 2 === 0 ? -0.012 : 0.012, localT, (c, w, h) => {
          const iw = w - 30;
          const ih = h - 30;
          c.fillStyle = isClinic ? '#FFF1F2' : '#ECFDF5';
          c.beginPath();
          c.roundRect(-iw / 2, -ih / 2, iw, ih, 18);
          c.fill();
          drawVectorIcon(c, scene.icon, -iw / 2 + 64, 0, 56, isClinic ? VET_NOT_PALETTE.red : VET_NOT_PALETTE.teal, clampedTime);
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          let yCursor = -totalTextH / 2 + 16;
          c.fillStyle = INK;
          c.font = titleFont;
          for (const line of titleLines) {
            c.fillText(line, -iw / 2 + 116, yCursor);
            yCursor += 32;
          }
          if (detailLines.length) {
            yCursor += 6;
            c.fillStyle = '#334155';
            c.font = detailFont;
            for (const line of detailLines) {
              c.fillText(line, -iw / 2 + 116, yCursor);
              yCursor += 26;
            }
          }
        });
      }

      if (scene.showHearts) {
        for (let hi = 0; hi < 3; hi++) {
          const hp = (clampedTime * 0.65 + hi * 0.34) % 1;
          ctx.save();
          ctx.globalAlpha = Math.sin(hp * Math.PI);
          drawVectorIcon(ctx, 'heart', (humanX + petX) / 2 + hi * 38, 1085 - hp * 92, 32 + hi * 4, '#FB7185');
          ctx.restore();
        }
      }

      if (scene.speechBubble && scene.speechBubble === '?') {
        drawStickerCard(ctx, petX + 125, petY - 340, 110, 110, 0.1, localT, (c) => {
          c.fillStyle = '#FEF3C7';
          c.beginPath();
          c.roundRect(-42, -42, 84, 84, 16);
          c.fill();
          c.fillStyle = INK;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = getCanvasFont(900, 68, 'rounded');
          c.fillText('?', 0, 4);
        });
      }

      if (showClinicPhone) {
        drawDoctorPhonePop(ctx, localT, clampedTime);
      }
    }

    ctx.restore();

    drawCompactBrandBadge(ctx);
    if (activeSentence) {
      drawTopReferenceSubtitles(ctx, activeSentence.words, clampedTime, isWarning, subtitleSettings);
    }
    if (project.scenes.length > 1) {
      drawDotStepper(ctx, project.scenes.length, sceneIdx + 1);
    }
  }

  // Seamless loop bridge fade in final 0.25s
  if (clampedTime > timeline.durationSec - 0.25) {
    const f = clamp01((clampedTime - (timeline.durationSec - 0.25)) / 0.25);
    ctx.fillStyle = `rgba(227, 245, 242, ${f * 0.6})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  if (options?.showSafeZone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(48, 120, CANVAS_WIDTH - 190, CANVAS_HEIGHT - 440);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}
