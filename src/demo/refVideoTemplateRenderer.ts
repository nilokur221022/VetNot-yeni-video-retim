import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  VET_NOT_PALETTE,
  clamp01,
  getCanvasFont,
  lerp,
  smootherstep01,
} from '../engine/brandPalette.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import { INITIAL_VETNOT_PROJECTS } from '../engine/projectCatalog.ts';
import { buildMasterTimeline, MasterTimeline } from '../engine/sceneRenderer.ts';
import { toTurkishUpper } from '../engine/turkishTextNormalizer.ts';
import { drawVectorIcon } from '../engine/visualStyleEngine.ts';

const INK = VET_NOT_PALETTE.ink;

export const REF_TEMPLATE_PROJECT_ID = 'dogDisease';
export const REF_TEMPLATE_DURATION_SEC = 39.08;

let cachedTimeline: MasterTimeline | null = null;
function getTimeline(): MasterTimeline {
  if (!cachedTimeline) {
    const project = INITIAL_VETNOT_PROJECTS.find((p) => p.id === REF_TEMPLATE_PROJECT_ID)!;
    cachedTimeline = buildMasterTimeline(project);
  }
  return cachedTimeline;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Pastel vertical-striped room backdrop (signature of reference videos) + crisp baseboard + wood planks
 */
function drawStripedRoom(
  ctx: CanvasRenderingContext2D,
  options: {
    wallBase: string;
    stripeColor: string;
    rugOuter: string;
    rugInner: string;
    rugStitch: string;
    floorTopY?: number;
    hasWindow?: boolean;
    windowClouds?: boolean;
    hasClinicCabinet?: boolean;
    hasSofa?: boolean;
    sofaColor?: string;
    hasPlant?: boolean;
    timeSec: number;
  }
): void {
  const floorTopY = options.floorTopY ?? 1292;
  const baseboardH = 54;
  const wallBottomY = floorTopY - baseboardH;

  // 1. Wall base + subtle vertical wallpaper stripes
  ctx.fillStyle = options.wallBase;
  ctx.fillRect(0, 0, CANVAS_WIDTH, wallBottomY);

  ctx.fillStyle = options.stripeColor;
  const stripeW = 90;
  for (let x = 0; x < CANVAS_WIDTH; x += stripeW * 2) {
    ctx.fillRect(x, 0, stripeW, wallBottomY);
  }

  // Soft vertical vignette for depth
  const vig = ctx.createLinearGradient(0, 0, 0, wallBottomY);
  vig.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  vig.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
  vig.addColorStop(1, 'rgba(11, 47, 58, 0.06)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_WIDTH, wallBottomY);

  // Optional window (right/center-right)
  if (options.hasWindow) {
    const wx = 660;
    const wy = 635;
    const ww = 310;
    const wh = 315;
    ctx.save();
    ctx.fillStyle = '#E0F2FE';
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

    const skyGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    skyGrad.addColorStop(0, '#BAE6FD');
    skyGrad.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(wx, wy, ww, wh);

    // Sun glow
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(wx + ww - 68, wy + 68, 34, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting clouds
    const drift = (options.timeSec * 14) % (ww + 160);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const drawCloud = (cx: number, cy: number, s: number) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
      ctx.arc(cx + 24 * s, cy - 10 * s, 28 * s, 0, Math.PI * 2);
      ctx.arc(cx + 52 * s, cy, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(wx - 60 + drift, wy + 120, 0.9);
    drawCloud(wx + 120 + (drift * 0.6) % 240, wy + 205, 0.72);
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

    // Window sill
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(wx - 18, wy + wh - 12, ww + 36, 26, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Optional clean sofa behind characters (like ref video 0:34 & 0:50)
  if (options.hasSofa) {
    const sx = 80;
    const sy = wallBottomY - 210;
    const sw = 920;
    const sh = 270;
    ctx.save();
    ctx.fillStyle = options.sofaColor ?? '#F5B041';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 36);
    ctx.fill();
    ctx.stroke();
    // Seat cushion line
    ctx.beginPath();
    ctx.moveTo(sx + 56, sy + 148);
    ctx.lineTo(sx + sw - 56, sy + 148);
    ctx.moveTo(sx + sw / 2, sy + 20);
    ctx.lineTo(sx + sw / 2, sy + 148);
    ctx.stroke();
    // Armrests
    for (const ax of [sx - 18, sx + sw - 56]) {
      ctx.fillStyle = options.sofaColor ?? '#F5B041';
      ctx.beginPath();
      ctx.roundRect(ax, sy + 88, 74, 185, 28);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Optional Vet Not clinic wall cabinet & clean monitor
  if (options.hasClinicCabinet) {
    ctx.save();
    // Red cross cabinet left-top background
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

    // Subtle clinic counter table behind dog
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
    // Staggered vertical plank seams
    const offset = row % 2 === 0 ? 180 : 420;
    for (let sx = offset; sx < CANVAS_WIDTH; sx += 460) {
      ctx.beginPath();
      ctx.moveTo(sx, py);
      ctx.lineTo(sx, py + plankH);
      ctx.stroke();
    }
  }

  // Top edge ink border between baseboard and floor
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, floorTopY);
  ctx.lineTo(CANVAS_WIDTH, floorTopY);
  ctx.stroke();

  // 4. Optional Potted Plant (clean left corner, matching ref video)
  if (options.hasPlant) {
    ctx.save();
    ctx.translate(120, floorTopY - 6);
    const sway = Math.sin(options.timeSec * 1.9) * 0.04;
    // Leaves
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
    // Pot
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

  // 5. Dashed-stitch oval rug (signature prop from reference video!)
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 1445);
  ctx.fillStyle = 'rgba(11, 47, 58, 0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 465, 138, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = options.rugOuter;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 456, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = options.rugInner;
  ctx.beginPath();
  ctx.ellipse(0, 0, 355, 96, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dashed stitching ring
  ctx.strokeStyle = options.rugStitch;
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 18]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 405, 114, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Compact corner Vet Not brand badge (keeps the reference's airy upper stage uncluttered!)
 */
function drawCompactBrandBadge(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(42, 42);
  ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(0, 0, 186, 56, 28);
  ctx.fill();
  ctx.stroke();

  // Teal paw icon
  drawVectorIcon(ctx, 'paw', 32, 28, 28, VET_NOT_PALETTE.teal);

  ctx.fillStyle = INK;
  ctx.font = getCanvasFont(900, 26, 'rounded');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('VET NOT', 56, 30);
  ctx.restore();
}

function drawDogNoseIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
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

  // Nostrils
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-14, -4, 6.5, 10, 0.35, 0, Math.PI * 2);
  ctx.ellipse(14, -4, 6.5, 10, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Gloss shine
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-12, -16, 9, 4.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Reference-style top chunky word-by-word karaoke subtitles (placed cleanly at y=198!)
 */
function drawTopReferenceSubtitles(
  ctx: CanvasRenderingContext2D,
  words: { text: string; start: number; end: number }[],
  timeSec: number,
  isWarningSentence: boolean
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

  const fontSize = 58;
  ctx.save();
  ctx.font = getCanvasFont(900, fontSize, 'rounded');
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const gap = 36;
  const displays = pageWords.map((w) => ({
    raw: w,
    label: toTurkishUpper(w.text),
    width: ctx.measureText(toTurkishUpper(w.text)).width,
  }));
  const totalW = displays.reduce((sum, d) => sum + d.width, 0) + gap * (displays.length - 1);
  const maxRowW = CANVAS_WIDTH - 104;
  const fitScale = totalW > maxRowW ? maxRowW / totalW : 1;

  ctx.translate(CANVAS_WIDTH / 2, 198);
  ctx.scale(fitScale, fitScale);

  let cursorX = -totalW / 2;
  for (const item of displays) {
    const isActive = timeSec >= item.raw.start && timeSec <= item.raw.end + 0.04;
    const activePop = isActive ? 1.08 : 1.0;
    const cx = cursorX + item.width / 2;

    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(activePop, activePop);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    // Solid bottom offset shadow (comic depth)
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 17;
    ctx.strokeText(item.label, 0, 7);
    ctx.fillText(item.label, 0, 7);

    // Crisp thick dark outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.strokeText(item.label, 0, 0);

    // Bright fill
    if (isActive) {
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

/**
 * Minimalist Dot-Number Progress Stepper (exact match to reference video y=300!)
 */
function drawDotStepper(
  ctx: CanvasRenderingContext2D,
  total: number,
  activeStep: number
): void {
  const spacing = 54;
  const totalW = (total - 1) * spacing;
  const startX = CANVAS_WIDTH / 2 - totalW / 2;
  const cy = 294;

  ctx.save();
  // Thin connector track
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(startX, cy);
  ctx.lineTo(startX + totalW, cy);
  ctx.stroke();

  for (let i = 1; i <= total; i++) {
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
      ctx.fillStyle = 'rgba(11, 47, 58, 0.35)';
      ctx.beginPath();
      ctx.arc(x, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Iconic 3D-Extruded Comic Sticker Pill Badge (exact style from reference videos!)
 */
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
  const pop = easeOutBack(Math.min(1, popElapsed / 0.24));
  if (pop <= 0.01) return;

  ctx.save();
  ctx.font = getCanvasFont(900, fontSize, 'rounded');
  const label = toTurkishUpper(text);
  const textW = ctx.measureText(label).width;
  const pillW = Math.min(920, Math.max(360, textW + 96));
  const pillH = fontSize + 44;

  ctx.translate(x, y);
  ctx.scale(pop, pop);

  // Solid 3D bottom extrusion
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2 + 12, pillW, pillH, pillH / 2);
  ctx.fill();

  // Main pill body
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();

  // Crisp glossy inner top highlight strip
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-pillW / 2 + 8, -pillH / 2 + 6, pillW - 16, pillH * 0.38, pillH / 3);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(-pillW / 2, -pillH / 2, pillW, pillH * 0.45);
  ctx.restore();

  // Outer outline
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
  ctx.stroke();

  // Label text with dark stroke if white
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (textColor === '#FFFFFF') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText(label, 0, 3, pillW - 44);
  }
  ctx.fillStyle = textColor;
  ctx.fillText(label, 0, 3, pillW - 44);

  ctx.restore();
}

/**
 * Crisp Pointer Leader Line + Floating White Sticker Label (reference video callout)
 */
function drawPointerCallout(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  labelX: number,
  labelY: number,
  label: string,
  popElapsed: number
): void {
  const pop = easeOutBack(Math.min(1, popElapsed / 0.22));
  if (pop <= 0.01) return;

  ctx.save();
  // Line shadow / dark border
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

  // Dot at anchor
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Label pill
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

/**
 * Thick-White-Bordered Sticker Card (reference video visual card pop-in!)
 */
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
  const pop = easeOutBack(Math.min(1, popElapsed / 0.25));
  if (pop <= 0.01) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(pop, pop);

  // Drop shadow
  ctx.fillStyle = 'rgba(11, 47, 58, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 12, w, h, 28);
  ctx.fill();

  // White sticker border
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

/**
 * Animated Scent Waves drifting between owner and dog nose
 */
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
    const alpha = Math.sin(phase * Math.PI) * 0.85;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 28 + i * 24);
    ctx.bezierCurveTo(x + dx + 14, y - 40 + i * 24, x + dx + 24, y - 16 + i * 24, x + dx + 38, y - 28 + i * 24);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Signature Grid Overview Shot (exact homage to reference video 0:08–0:10!)
 */
function drawOverviewGrid(
  ctx: CanvasRenderingContext2D,
  localTime: number,
  timeSec: number
): void {
  // Deep Vet Not teal striped backdrop
  ctx.fillStyle = '#0F535C';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#13626C';
  for (let x = 0; x < CANVAS_WIDTH; x += 120) {
    ctx.fillRect(x, 0, 60, CANVAS_HEIGHT);
  }

  const cards = [
    {
      title: '1. KOKU',
      sub: '300 MİLYON ALICI',
      bg: '#DCFCE7',
      icon: 'nose' as const,
      iconCol: VET_NOT_PALETTE.teal,
      delay: 0.0,
    },
    {
      title: 'MOLEKÜLLER',
      sub: 'NEFES · TER · İDRAR',
      bg: '#FEF3C7',
      icon: 'droplet' as const,
      iconCol: '#D97706',
      delay: 0.2,
    },
    {
      title: '2. GÖZLEM',
      sub: 'SES · DURUŞ · RUTİN',
      bg: '#E0F2FE',
      icon: 'eye' as const,
      iconCol: '#0284C7',
      delay: 0.4,
    },
    {
      title: 'UYARI',
      sub: 'TANI TESTİ DEĞİL!',
      bg: '#FFE4E6',
      icon: 'medicalCross' as const,
      iconCol: VET_NOT_PALETTE.red,
      delay: 0.6,
    },
  ];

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

    // 3D base shadow
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2 + 12, cardW, cardH, 32);
    ctx.fill();

    // Card frame
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 32);
    ctx.fill();
    ctx.stroke();

    // Animated icon circle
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

    // Bottom dark title strip
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 22, 86, cardW - 44, 62, 18);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = getCanvasFont(900, 32, 'rounded');
    ctx.fillText(c.title, 0, 118);

    ctx.fillStyle = INK;
    ctx.font = getCanvasFont(800, 24, 'rounded');
    ctx.fillText(c.sub, 0, 182);

    ctx.restore();
  });
}

/**
 * Floating phone alert badge popping from the right edge (homage to ref video 0:49 "Call your vet!")
 */
function drawDoctorPhonePop(
  ctx: CanvasRenderingContext2D,
  popElapsed: number,
  timeSec: number
): void {
  const slide = easeOutBack(Math.min(1, popElapsed / 0.3));
  const x = lerp(CANVAS_WIDTH + 180, 885, slide);
  const y = 760;
  const tilt = -0.14 + Math.sin(timeSec * 14) * 0.03;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Phone body
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-78, -135, 156, 270, 28);
  ctx.fill();
  ctx.stroke();

  // Glowing green call screen
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.roundRect(-62, -110, 124, 210, 16);
  ctx.fill();

  // White circle + red medical cross
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -14, 42, 0, Math.PI * 2);
  ctx.fill();
  drawVectorIcon(ctx, 'medicalCross', 0, -14, 52, VET_NOT_PALETTE.red);

  // Small pulse arcs around phone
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

export function renderRefVideoTemplateFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number
): void {
  const tl = getTimeline();
  const t = Math.max(0, Math.min(REF_TEMPLATE_DURATION_SEC, timeSec));

  // Find active sentence beat
  const sIdxRaw = tl.sentences.findIndex((s) => t >= s.start && t <= s.end);
  const sIdx = sIdxRaw >= 0 ? sIdxRaw : tl.sentences.length - 1;
  const activeSentence = tl.sentences[sIdx];
  const localT = activeSentence ? Math.max(0, t - activeSentence.start) : 0;

  // Determine exact beat colors, stepper, pill, props & character states
  const isWarning = sIdx === 1 || sIdx === 10 || sIdx === 11;
  const activeDotStep =
    sIdx <= 2 ? 0 : sIdx <= 4 ? 1 : sIdx === 5 ? 2 : sIdx === 6 ? 3 : sIdx <= 9 ? 4 : 5;

  // Subtle loop crossfade/blur bridge in final 0.25s matching reference video seamless loop
  ctx.save();

  if (sIdx === 2) {
    // Beat 2: Signature 2x2 Overview Grid shot!
    drawOverviewGrid(ctx, localT, t);
  } else {
    // Room palette alternates cleanly per beat while keeping Vet Not identity!
    const roomConfig = (() => {
      if (sIdx === 0)
        return {
          wallBase: '#E3F5F2',
          stripeColor: '#D6EEE9',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFF8E6',
          hasPlant: true,
          hasWindow: true,
          hasSofa: false,
          hasClinicCabinet: false,
        };
      if (sIdx === 1)
        return {
          wallBase: '#ECEAF6',
          stripeColor: '#E1DEF0',
          rugOuter: '#F5B78E',
          rugInner: '#E99B69',
          rugStitch: '#FFF8E6',
          hasPlant: true,
          hasWindow: false,
          hasSofa: false,
          hasClinicCabinet: false,
        };
      if (sIdx === 3 || sIdx === 4)
        return {
          wallBase: '#FFF6E0',
          stripeColor: '#FDECC6',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: true,
          hasSofa: false,
          hasClinicCabinet: false,
        };
      if (sIdx === 5)
        return {
          wallBase: '#FDEFE2',
          stripeColor: '#FADEC4',
          rugOuter: '#FBBF24',
          rugInner: '#E5A00D',
          rugStitch: '#FFF8E6',
          hasPlant: false,
          hasWindow: true,
          hasSofa: false,
          hasClinicCabinet: false,
        };
      if (sIdx === 6)
        return {
          wallBase: '#E3F0FB',
          stripeColor: '#D2E6F7',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFF8E6',
          hasPlant: true,
          hasWindow: true,
          hasSofa: false,
          hasClinicCabinet: false,
        };
      if (sIdx === 7 || sIdx === 8)
        return {
          wallBase: '#F0ECF9',
          stripeColor: '#E4DEF4',
          rugOuter: '#93C5FD',
          rugInner: '#60A5FA',
          rugStitch: '#FFFFFF',
          hasPlant: true,
          hasWindow: false,
          hasSofa: true,
          sofaColor: '#FCD34D',
          hasClinicCabinet: false,
        };
      if (sIdx === 9)
        return {
          wallBase: '#FFF5DD',
          stripeColor: '#FDE8BA',
          rugOuter: '#67B7B0',
          rugInner: '#38958E',
          rugStitch: '#FFF8E6',
          hasPlant: false,
          hasWindow: false,
          hasSofa: true,
          sofaColor: '#5B9BD5',
          hasClinicCabinet: false,
        };
      // Final clinic beats (sIdx 10 & 11): Dr. Can ONLY appears here!
      return {
        wallBase: '#E1F5F0',
        stripeColor: '#D1ECE6',
        rugOuter: '#67B7B0',
        rugInner: '#38958E',
        rugStitch: '#FFFFFF',
        hasPlant: true,
        hasWindow: false,
        hasSofa: false,
        hasClinicCabinet: true,
      };
    })();

    drawStripedRoom(ctx, { ...roomConfig, timeSec: t });

    // Subtle micro zoom punch on cut entrances (reference video dynamism)
    const cutZoom = sIdx === 0 ? 1 : lerp(1.03, 1, smootherstep01(Math.min(1, localT / 0.25)));
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 1280);
    ctx.scale(cutZoom, cutZoom);
    ctx.translate(-CANVAS_WIDTH / 2, -1280);

    // Character positions: consistent Emre + Pati throughout beats 0..9, Dr. Can ONLY in final scene (10..11)!
    const isClinic = sIdx >= 10;
    const humanId = isClinic ? 'VETNOT_VET_FEMALE_01' : 'VETNOT_OWNER_MALE_01';

    let humanX = isClinic ? 345 : 355;
    let petX = isClinic ? 690 : 680;
    const petY = 1425;
    const humanY = 1445;

    let petAnim: Parameters<typeof drawVetNotCharacter>[1]['animation'] = 'idle';
    let petExpr: Parameters<typeof drawVetNotCharacter>[1]['expression'] = 'happy';
    let humanAnim: Parameters<typeof drawVetNotCharacter>[1]['animation'] = 'idle';
    let humanExpr: Parameters<typeof drawVetNotCharacter>[1]['expression'] = 'loving';

    if (sIdx === 0) {
      petX = 635;
      humanX = 360;
      petAnim = 'idle';
      petExpr = 'loving';
      humanAnim = 'petting';
      humanExpr = 'loving';
    } else if (sIdx === 1) {
      petAnim = 'headTilt';
      petExpr = 'curious';
      humanAnim = localT < 0.7 ? 'thinkingChin' : 'stopGesture';
      humanExpr = 'concerned';
    } else if (sIdx === 3) {
      petAnim = 'sniff';
      petExpr = 'curious';
      humanAnim = 'pointPanel';
      humanExpr = 'explaining';
    } else if (sIdx === 4) {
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
      petAnim = 'idle';
      petExpr = 'happy';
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
      petX = 635;
      humanX = 360;
      petAnim = 'idle';
      petExpr = 'loving';
      humanAnim = 'petting';
      humanExpr = 'loving';
    } else if (sIdx === 10) {
      petAnim = 'idle';
      petExpr = 'curious';
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
    } else if (sIdx === 11) {
      petAnim = 'idle';
      petExpr = 'happy';
      humanAnim = 'waveHello';
      humanExpr = 'happy';
    }

    const petAnchors = drawVetNotCharacter(ctx, {
      id: 'VETNOT_DOG_01',
      x: petX,
      y: petY,
      scale: 1.88,
      angle: sIdx === 0 || sIdx === 9 ? 'frontThreeQuarter' : 'frontThreeQuarter',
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

    // Beat-specific animated sticker cards, pointer callouts & ambient VFX (exact reference style!)
    if (sIdx === 0) {
      // Tennis ball prop + floating hearts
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
        const hp = ((t * 0.7 + hi * 0.35) % 1);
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
      // Giant `?` sticker badge with clear translucent red prohibition ring + slash so `?` reads clearly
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

      // Thick-bordered sticker card comparing 5M vs 300M (positioned cleanly above Emre!)
      drawStickerCard(ctx, 540, 665, 760, 240, -0.015, localT, (c, w, h) => {
        const innerW = w - 34;
        const innerH = h - 34;
        c.fillStyle = '#ECFDF5';
        c.beginPath();
        c.roundRect(-innerW / 2, -innerH / 2, innerW, innerH, 20);
        c.fill();

        const barProgress = smootherstep01(Math.min(1, localT / 1.1));
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        // Human bar
        c.fillStyle = INK;
        c.font = getCanvasFont(900, 28, 'rounded');
        c.fillText('İNSAN: ~5 MİLYON', -innerW / 2 + 34, -52);
        c.fillStyle = '#CBD5E1';
        c.beginPath();
        c.roundRect(-innerW / 2 + 34, -24, innerW - 68, 28, 14);
        c.fill();
        c.fillStyle = '#64748B';
        c.beginPath();
        c.roundRect(-innerW / 2 + 34, -24, Math.max(26, (innerW - 68) * 0.05 * barProgress), 28, 14);
        c.fill();

        // Dog bar
        c.fillStyle = VET_NOT_PALETTE.teal;
        c.fillText('KÖPEK: ~300 MİLYON (60x)', -innerW / 2 + 34, 34);
        c.fillStyle = '#CBD5E1';
        c.beginPath();
        c.roundRect(-innerW / 2 + 34, 60, innerW - 68, 32, 16);
        c.fill();
        c.fillStyle = VET_NOT_PALETTE.tealMid;
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.beginPath();
        c.roundRect(-innerW / 2 + 34, 60, Math.max(36, (innerW - 68) * barProgress), 32, 16);
        c.fill();
        c.stroke();
      });

      // Exact dog nose world anchor in sniff pose!
      drawPointerCallout(ctx, 916, 1308, 865, 1020, 'BURUN SENSÖRÜ', localT - 0.3);
    }

    if (sIdx === 5) {
      draw3DPillBadge(ctx, 'UÇUCU MOLEKÜLLER', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      drawScentWaves(ctx, 645, 1135, t, '#D97706');

      // 3 crisp floating molecule sticker pills popping sequentially above Emre
      const tags = [
        { label: 'NEFES', x: 255, y: 690, delay: 0.4, icon: 'nose' as const, col: '#0F766E' },
        { label: 'TER', x: 540, y: 645, delay: 1.1, icon: 'droplet' as const, col: '#0284C7' },
        { label: 'İDRAR', x: 825, y: 690, delay: 1.8, icon: 'warning' as const, col: '#D97706' },
      ];
      for (const tg of tags) {
        if (localT >= tg.delay) {
          drawStickerCard(ctx, tg.x, tg.y + Math.sin(t * 3 + tg.x) * 8, 210, 144, (tg.x - 540) * 0.0002, localT - tg.delay, (c) => {
            if (tg.icon === 'nose') {
              drawDogNoseIcon(c, 0, -20, 50, tg.col);
            } else {
              drawVectorIcon(c, tg.icon, 0, -20, 48, tg.col);
            }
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

        const subItems = [
          { x: -175, label: 'DÜŞÜK KAN ŞEKERİ', icon: 'droplet' as const, col: VET_NOT_PALETTE.red, bg: '#FFF1F2' },
          { x: 175, label: 'HASTALIK KOKUSU', icon: 'brain' as const, col: VET_NOT_PALETTE.teal, bg: '#ECFDF5' },
        ];
        for (const si of subItems) {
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
      // Clean non-overlapping pointer callouts framing Emre & Pati without crossing faces!
      drawPointerCallout(ctx, 326, 972, 205, 700, 'SES TONU', localT);
      if (localT > 1.1) {
        drawPointerCallout(ctx, 412, 1068, 565, 650, 'DURUŞ', localT - 1.1);
      }
      if (localT > 2.2) {
        drawPointerCallout(ctx, 735, 1140, 865, 795, 'RUTİN', localT - 2.2);
      }
    }

    if (sIdx === 9) {
      draw3DPillBadge(ctx, 'KOKU + DAVRANIŞ', VET_NOT_PALETTE.teal, '#FFFFFF', CANVAS_WIDTH / 2, 425, localT);
      // Polaroid-style summary sticker card cleanly above Emre & Pati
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
        const hp = ((t * 0.65 + hi * 0.34) % 1);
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

  // Persistent overlays (exact reference order: compact logo, top subtitles, dot progress stepper)
  drawCompactBrandBadge(ctx);

  if (activeSentence) {
    drawTopReferenceSubtitles(ctx, activeSentence.words, t, isWarning);
  }

  if (activeDotStep > 0) {
    drawDotStepper(ctx, 5, activeDotStep);
  }

  // Subtle fade-in from final 0.25s for clean looping feel
  if (t > REF_TEMPLATE_DURATION_SEC - 0.25) {
    const f = clamp01((t - (REF_TEMPLATE_DURATION_SEC - 0.25)) / 0.25);
    ctx.fillStyle = `rgba(227, 245, 242, ${f * 0.6})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  ctx.restore();
}
