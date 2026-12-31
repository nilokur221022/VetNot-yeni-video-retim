import {
  VET_NOT_PALETTE,
  WIDESCREEN_HEIGHT,
  WIDESCREEN_WIDTH,
  getCanvasFont,
  lerp,
  smootherstep01,
} from './brandPalette.ts';
import { HazardPropType, VetNotProject, VetNotSceneSpec } from './projectCatalog.ts';
import {
  CardTypographyOptions,
  VetNotVectorIcon,
  drawFloatingHearts,
  drawPaperBackdrop,
  drawSpeechBubble,
  drawVectorIcon,
} from './visualStyleEngine.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import {
  CharacterAnimation,
  CharacterExpression,
} from '../characters/characterRegistry.ts';
import {
  toTurkishLower,
  toTurkishTitleCase,
  toTurkishUpper,
} from './turkishTextNormalizer.ts';

function formatLabel(text: string, caseMode?: 'natural' | 'upper' | 'title' | 'lower'): string {
  switch (caseMode) {
    case 'upper':
      return toTurkishUpper(text);
    case 'lower':
      return toTurkishLower(text);
    case 'title':
      return toTurkishTitleCase(text);
    default:
      return text;
  }
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * 16:9 Widescreen Home / Clinic Room Environment (Left focal zone + wide cohesive floor)
 */
export function drawWidescreenRoomEnvironment(
  ctx: CanvasRenderingContext2D,
  options: {
    isClinic?: boolean;
    isNight?: boolean;
  }
): void {
  const W = WIDESCREEN_WIDTH;
  const H = WIDESCREEN_HEIGHT;
  const floorY = 825;
  const isClinic = Boolean(options.isClinic);
  const isNight = Boolean(options.isNight);

  ctx.save();

  if (isClinic) {
    ctx.fillStyle = VET_NOT_PALETTE.clinicWall;
    ctx.fillRect(0, 0, W, floorY);

    ctx.strokeStyle = 'rgba(15, 118, 110, 0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }
    for (let y = 0; y <= floorY; y += 96) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    ctx.fillStyle = VET_NOT_PALETTE.clinicFloor;
    ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();

    // Left-background medical cabinet in widescreen clinic
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(96, 515, 250, 310, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(118, 540, 96, 156);
    ctx.strokeRect(118, 540, 96, 156);
    ctx.fillRect(228, 540, 96, 156);
    ctx.strokeRect(228, 540, 96, 156);

    ctx.fillStyle = VET_NOT_PALETTE.gold;
    ctx.fillRect(136, 646, 22, 44);
    ctx.strokeRect(136, 646, 22, 44);
    ctx.fillStyle = VET_NOT_PALETTE.tealMid;
    ctx.fillRect(170, 634, 24, 56);
    ctx.strokeRect(170, 634, 24, 56);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(256, 642, 24, 48);
    ctx.strokeRect(256, 642, 24, 48);
  } else {
    // Arched window cleanly centered behind left character zone
    const winX = 112;
    const winY = 200;
    const winW = 265;
    const winH = 325;
    const archR = winW / 2;

    ctx.fillStyle = 'rgba(11, 47, 58, 0.12)';
    ctx.beginPath();
    ctx.roundRect(winX + 8, winY + 10, winW, winH + 14, [archR, archR, 12, 12]);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, [archR, archR, 12, 12]);
    ctx.fill();
    ctx.stroke();

    const inset = 15;
    const gx = winX + inset;
    const gy = winY + inset;
    const gw = winW - inset * 2;
    const gh = winH - inset * 2;
    const gArchR = gw / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, [gArchR, gArchR, 8, 8]);
    ctx.clip();

    const skyGrad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
    skyGrad.addColorStop(0, isNight ? '#091E2A' : '#60A5FA');
    skyGrad.addColorStop(0.55, isNight ? '#123A4A' : '#BAE6FD');
    skyGrad.addColorStop(1, isNight ? '#1A4356' : '#E0F2FE');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(gx, gy, gw, gh);

    if (!isNight) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const [cx, cy, cr] of [
        [gx + 58, gy + 102, 22],
        [gx + 82, gy + 94, 28],
        [gx + 108, gy + 103, 21],
        [gx + 162, gy + 190, 20],
        [gx + 186, gy + 184, 24],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(gx + 22, gy + gh);
      ctx.lineTo(gx + 96, gy);
      ctx.lineTo(gx + 138, gy);
      ctx.lineTo(gx + 64, gy + gh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, [gArchR, gArchR, 8, 8]);
    ctx.stroke();

    const midWinX = winX + winW / 2;
    const crossY = winY + winH * 0.54;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.fillRect(midWinX - 5.5, gy, 11, gh);
    ctx.strokeRect(midWinX - 5.5, gy, 11, gh);
    ctx.fillRect(gx, crossY - 5.5, gw, 11);
    ctx.strokeRect(gx, crossY - 5.5, gw, 11);
    ctx.fillRect(midWinX - 4, crossY - 4, 8, 8);

    // Windowsill
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(winX - 18, winY + winH - 10, winW + 36, 24, 9);
    ctx.fill();
    ctx.stroke();

    // Baseboard & Wooden Floor across entire 1920px stage
    ctx.fillStyle = '#F3DFC1';
    ctx.fillRect(0, floorY - 22, W, 22);
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, floorY - 22);
    ctx.lineTo(W, floorY - 22);
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();

    ctx.fillStyle = VET_NOT_PALETTE.woodLight;
    ctx.fillRect(0, floorY, W, H - floorY);

    const plankH = 64;
    for (let row = 0; row < 5; row++) {
      const py = floorY + row * plankH;
      if (row % 2 === 1) {
        ctx.fillStyle = 'rgba(212, 168, 106, 0.24)';
        ctx.fillRect(0, py, W, plankH);
      }
      ctx.strokeStyle = 'rgba(180, 120, 60, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      const offset = (row * 220) % 380;
      for (let jx = offset; jx < W; jx += 380) {
        ctx.moveTo(jx, py);
        ctx.lineTo(jx, py + plankH);
      }
      ctx.stroke();
    }
  }

  // Teal double-ring oval rug under left stage characters
  ctx.fillStyle = VET_NOT_PALETTE.rugOuter;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(495, 868, 395, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.rugInner;
  ctx.beginPath();
  ctx.ellipse(495, 868, 295, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta potted plant on far left (home scenes only)
  if (!isClinic) {
    const px = 110;
    const py = 842;
    ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 50, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(px, py - 84);
    ctx.lineTo(px, py - 185);
    ctx.stroke();

    for (const lf of [
      { dx: -32, dy: -146, rot: -0.55 },
      { dx: 32, dy: -146, rot: 0.55 },
      { dx: -38, dy: -114, rot: -0.75 },
      { dx: 38, dy: -114, rot: 0.75 },
      { dx: 0, dy: -188, rot: 0 },
    ]) {
      ctx.save();
      ctx.translate(px + lf.dx, py + lf.dy);
      ctx.rotate(lf.rot);
      ctx.fillStyle = VET_NOT_PALETTE.leafGreen;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = VET_NOT_PALETTE.potTerracotta;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px - 38, py - 82);
    ctx.lineTo(px + 38, py - 82);
    ctx.lineTo(px + 28, py);
    ctx.lineTo(px - 28, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(px - 44, py - 96, 88, 20, 8);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Top 16:9 Bar: VET NOT logo left, Gold Category Pill center, Step Slot Pill right
 */
export function drawWidescreenTopBar(
  ctx: CanvasRenderingContext2D,
  categoryLabel: string,
  typography?: CardTypographyOptions,
  animTime = 0,
  progressSlot?: { current: number; total: number }
): void {
  const fontFam = typography?.fontFamily ?? 'sans';
  const scale = (typography?.fontScalePct ?? 100) / 100;
  const formattedLabel = formatLabel(categoryLabel, typography?.caseMode);

  ctx.save();
  // Left paw + VET NOT wordmark
  ctx.fillStyle = VET_NOT_PALETTE.teal;
  const px = 72;
  const py = 54;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.ellipse(0, 8, 15, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy, rot, rx, ry] of [
    [-16, -6, -0.52, 5.2, 7.2],
    [-6, -15, -0.18, 5.4, 7.8],
    [6, -15, 0.18, 5.4, 7.8],
    [16, -5, 0.52, 5.2, 7.2],
  ]) {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const textX = 108;
  const textY = 52;
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(700, 36 * Math.min(1.15, Math.max(0.85, scale)), 'sans');
  ctx.fillText('VET NOT', textX, textY);
  const logoW = ctx.measureText('VET NOT').width;

  ctx.strokeStyle = VET_NOT_PALETTE.teal;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(textX - 2, textY + 23);
  ctx.quadraticCurveTo(textX + logoW * 0.5, textY + 15, textX + logoW + 2, textY + 23);
  ctx.stroke();

  // Center Gold Category Pill
  ctx.font = getCanvasFont(800, 23 * Math.min(1.15, Math.max(0.85, scale)), fontFam);
  const labelW = ctx.measureText(formattedLabel).width;
  const pillW = Math.max(300, Math.min(720, labelW + 76));
  const pillH = 50;
  const pillX = (WIDESCREEN_WIDTH - pillW) / 2;
  const pillY = 29;

  ctx.save();
  if (animTime > 0) {
    const labelScale = 1 + Math.sin(animTime * 4.0) * 0.012;
    ctx.translate(WIDESCREEN_WIDTH / 2, pillY + pillH / 2);
    ctx.scale(labelScale, labelScale);
    ctx.translate(-WIDESCREEN_WIDTH / 2, -(pillY + pillH / 2));
  }

  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 25);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(formattedLabel, WIDESCREEN_WIDTH / 2, pillY + pillH / 2 + 1, pillW - 36);
  ctx.restore();

  // Optional Right-Aligned Compact 4-Hazard Progress Tracker
  if (progressSlot && progressSlot.total > 0) {
    const boxSize = 42;
    const gap = 10;
    const panelW = progressSlot.total * boxSize + (progressSlot.total - 1) * gap + 152;
    const panelH = 56;
    const startX = WIDESCREEN_WIDTH - 60 - panelW;
    const rowY = 26;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(startX, rowY, panelW, panelH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = getCanvasFont(900, 18, fontFam);
    ctx.fillText(
      progressSlot.current === 0
        ? `${progressSlot.total} TEHLİKE`
        : `${progressSlot.current}/${progressSlot.total} TEHLİKE`,
      startX + 16,
      rowY + panelH / 2 + 1
    );

    const slotsOriginX = startX + 136;
    for (let i = 1; i <= progressSlot.total; i++) {
      const sx = slotsOriginX + (i - 1) * (boxSize + gap);
      const sy = rowY + (panelH - boxSize) / 2;
      const isCompleted = i < progressSlot.current;
      const isActive = i === progressSlot.current;

      if (isCompleted) {
        ctx.fillStyle = VET_NOT_PALETTE.tealMid;
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(sx, sy, boxSize, boxSize, 11);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx + 11, sy + 22);
        ctx.lineTo(sx + 18, sy + 29);
        ctx.lineTo(sx + 31, sy + 14);
        ctx.stroke();
      } else if (isActive) {
        ctx.fillStyle = VET_NOT_PALETTE.red;
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(sx, sy, boxSize, boxSize, 11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = getCanvasFont(900, 20, fontFam);
        ctx.fillText(String(i), sx + boxSize / 2, sy + boxSize / 2 + 1);
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(sx, sy, boxSize, boxSize, 11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'center';
        ctx.font = getCanvasFont(800, 18, fontFam);
        ctx.fillText(String(i), sx + boxSize / 2, sy + boxSize / 2 + 1);
      }
    }
  }

  ctx.restore();
}

/**
 * Custom Vet Not Flat-Vector Toxic Food & Emergency Props for Left Stage
 */
export function drawWidescreenHazardProp(
  ctx: CanvasRenderingContext2D,
  prop: HazardPropType,
  animTime: number
): void {
  const px = 760;
  const py = 842;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft floor shadow
  ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse(px, py + 8, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const pulse = 1 + Math.sin(animTime * 4.5) * 0.035;

  switch (prop) {
    case 'chocolate': {
      // Torn red/cream chocolate wrapper + broken dark chocolate chunks + warning badge
      ctx.save();
      ctx.translate(px, py - 24);
      // Wrapper sheet
      ctx.fillStyle = '#FCA5A5';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-64, -18, 128, 50, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.redDeep;
      ctx.fillRect(-62, -16, 52, 46);
      ctx.strokeRect(-62, -16, 52, 46);

      // Dark chocolate bar sticking out
      ctx.fillStyle = '#5C3317';
      ctx.beginPath();
      ctx.roundRect(-14, -26, 70, 52, 8);
      ctx.fill();
      ctx.stroke();

      // Chocolate grid squares
      ctx.strokeStyle = '#3B1E08';
      ctx.lineWidth = 3;
      ctx.strokeRect(-4, -16, 22, 16);
      ctx.strokeRect(24, -16, 22, 16);
      ctx.strokeRect(-4, 4, 22, 16);
      ctx.strokeRect(24, 4, 22, 16);

      // Floating warning icon above
      ctx.translate(0, -68);
      ctx.scale(pulse, pulse);
      drawVectorIcon(ctx, 'warning', 0, 0, 44, VET_NOT_PALETTE.red, animTime);
      ctx.restore();
      break;
    }

    case 'grapes': {
      // Ceramic plate + purple grape cluster + scattered dark raisins
      ctx.save();
      ctx.translate(px, py - 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 8, 78, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Green vine stem
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.quadraticCurveTo(10, -72, 26, -68);
      ctx.stroke();

      // Purple grapes
      const berries = [
        [-22, -32], [0, -34], [22, -32],
        [-14, -14], [8, -14], [26, -10],
        [-4, 4], [14, 6],
      ];
      for (const [gx, gy] of berries) {
        ctx.fillStyle = '#7C3AED';
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(gx, gy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(gx - 4, gy - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scattered raisins on front edge
      for (const [rx, ry] of [[-42, 6], [-28, 12], [44, 10]]) {
        ctx.fillStyle = '#3B0764';
        ctx.beginPath();
        ctx.ellipse(rx, ry, 7, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.translate(0, -96);
      ctx.scale(pulse, pulse);
      drawVectorIcon(ctx, 'ban', 0, 0, 42, VET_NOT_PALETTE.redDeep, animTime);
      ctx.restore();
      break;
    }

    case 'onionGarlic': {
      // Purple onion + cream garlic bulb + spice powder jar
      ctx.save();
      ctx.translate(px, py - 14);
      // Purple Onion
      ctx.fillStyle = '#C026D3';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-28, -14, 30, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E879F9';
      ctx.beginPath();
      ctx.ellipse(-28, -14, 16, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Garlic bulb
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.ellipse(24, -10, 24, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(24, -34);
      ctx.lineTo(24, 14);
      ctx.stroke();

      // Spice shaker ("TOZ")
      ctx.fillStyle = '#FED7AA';
      ctx.beginPath();
      ctx.roundRect(50, -56, 38, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(50, -68, 38, 14, 5);
      ctx.fill();
      ctx.stroke();

      ctx.translate(0, -98);
      ctx.scale(pulse, pulse);
      drawVectorIcon(ctx, 'warning', 0, 0, 42, VET_NOT_PALETTE.red, animTime);
      ctx.restore();
      break;
    }

    case 'xylitol': {
      // Sugar-free gum pack + peanut butter jar + alert badge
      ctx.save();
      ctx.translate(px, py - 14);
      // Gum blister pack
      ctx.fillStyle = '#67E8F9';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-66, -42, 64, 48, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (const bx of [-52, -34, -16]) {
        ctx.beginPath();
        ctx.roundRect(bx, -30, 12, 24, 5);
        ctx.fill();
        ctx.stroke();
      }

      // Peanut butter jar
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(8, -68, 56, 74, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.redDeep;
      ctx.beginPath();
      ctx.roundRect(12, -82, 48, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFBEB';
      ctx.fillRect(14, -44, 44, 28);
      ctx.strokeRect(14, -44, 44, 28);

      ctx.translate(0, -108);
      ctx.scale(pulse, pulse);
      drawVectorIcon(ctx, 'lightning', 0, 0, 42, VET_NOT_PALETTE.redDeep, animTime);
      ctx.restore();
      break;
    }

    case 'phoneChecklist': {
      // Smartphone displaying VET CALL + clipboard
      ctx.save();
      ctx.translate(px, py - 52);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(-42, -74, 84, 134, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ECFDF5';
      ctx.beginPath();
      ctx.roundRect(-34, -62, 68, 106, 10);
      ctx.fill();

      drawVectorIcon(ctx, 'medicalCross', 0, -24, 34, VET_NOT_PALETTE.redDeep, animTime);

      ctx.fillStyle = VET_NOT_PALETTE.teal;
      ctx.beginPath();
      ctx.roundRect(-26, 8, 52, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 13, 'sans');
      ctx.fillText('VET ARA', 0, 21);
      ctx.restore();
      break;
    }

    case 'allFourSummary': {
      // 4 mini hazard tokens arranged neatly beside dog
      const tokens: Array<{ label: string; bg: string; dx: number; dy: number }> = [
        { label: 'ÇİKOLATA', bg: '#78350F', dx: -44, dy: -66 },
        { label: 'ÜZÜM', bg: '#7C3AED', dx: 44, dy: -66 },
        { label: 'SOĞAN', bg: '#C026D3', dx: -44, dy: -18 },
        { label: 'KSİLİTOL', bg: '#0891B2', dx: 44, dy: -18 },
      ];
      for (const tok of tokens) {
        ctx.fillStyle = tok.bg;
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(px + tok.dx - 40, py + tok.dy - 18, 80, 36, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = getCanvasFont(800, 12, 'sans');
        ctx.fillText(tok.label, px + tok.dx, py + tok.dy + 1);
      }
      break;
    }
  }

  ctx.restore();
}

interface WideBoxSpec {
  title: string;
  subtitle?: string;
  badgeText?: string;
  statusTag?: string;
  icon?: VetNotVectorIcon;
  iconColor?: string;
  tintTop?: string;
  tintBot?: string;
  borderColor?: string;
  highlight?: boolean;
  highlightColor?: string;
}

function drawWidescreenPanelShell(
  ctx: CanvasRenderingContext2D,
  options: {
    pillText: string;
    pillColor: string;
    headline: string;
    subtitle?: string;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): {
  x: number;
  y: number;
  w: number;
  h: number;
  contentTop: number;
  fontFam: 'sans' | 'rounded' | 'editorial' | 'condensed' | 'mono';
  scale: number;
} {
  const x = 935;
  const y = 114;
  const w = 925;
  const h = 684;
  const styleMode = options.cardBackground ?? options.typography?.cardBackground ?? 'paper';
  const fontFam = options.typography?.fontFamily ?? 'sans';
  const scale = Math.min(1.16, Math.max(0.84, (options.typography?.fontScalePct ?? 100) / 100));
  const caseMode = options.typography?.caseMode;

  ctx.save();
  // Drop shadow
  ctx.fillStyle = styleMode === 'outlined' ? 'rgba(11, 47, 58, 0.24)' : 'rgba(11, 47, 58, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 10, w, h, 28);
  ctx.fill();

  const panelGrad = ctx.createLinearGradient(x, y, x, y + h);
  if (styleMode === 'soft') {
    panelGrad.addColorStop(0, 'rgba(255, 252, 242, 0.97)');
    panelGrad.addColorStop(1, 'rgba(255, 248, 232, 0.94)');
  } else {
    panelGrad.addColorStop(0, '#FFFFFF');
    panelGrad.addColorStop(1, '#F8FAFC');
  }
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = styleMode === 'soft' ? 'rgba(11, 47, 58, 0.28)' : VET_NOT_PALETTE.ink;
  ctx.lineWidth = styleMode === 'outlined' ? 5.5 : styleMode === 'soft' ? 2.5 : 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();
  ctx.stroke();

  // Subtle top bar tint inside card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 25);
  ctx.clip();
  ctx.fillStyle = options.pillColor;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(x, y, w, 14);
  ctx.restore();

  // Header Pill inside panel
  const pillDisplay = formatLabel(options.pillText, caseMode);
  ctx.font = getCanvasFont(800, 22 * scale, fontFam);
  const pillW = Math.min(w - 80, Math.max(320, ctx.measureText(pillDisplay).width + 78));
  const pillH = 48;
  const pillX = x + (w - pillW) / 2;
  const pillY = y + 24;

  ctx.fillStyle = options.pillColor;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillDisplay, x + w / 2, pillY + pillH / 2 + 1, pillW - 32);

  // Headline
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.font = getCanvasFont(900, 38 * scale, fontFam);
  ctx.fillText(formatLabel(options.headline, caseMode), x + w / 2, pillY + pillH + 46, w - 72);

  let contentTop = pillY + pillH + 86;
  if (options.subtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = getCanvasFont(700, 21 * scale, fontFam);
    ctx.fillText(formatLabel(options.subtitle, caseMode), x + w / 2, pillY + pillH + 84, w - 80);
    contentTop = pillY + pillH + 114;
  }

  ctx.restore();
  return { x, y, w, h, contentTop, fontFam, scale };
}

function drawWrappedWideText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): void {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
    }
  }
  if (current) lines.push(current);

  const clamped = lines.slice(0, maxLines);
  if (lines.length > maxLines && clamped.length > 0) {
    const overflow = lines.slice(maxLines - 1).join(' ');
    clamped[maxLines - 1] = overflow;
  }

  const totalH = (clamped.length - 1) * lineHeight;
  const startY = topY - totalH / 2;
  clamped.forEach((line, i) => {
    ctx.fillText(line, centerX, startY + i * lineHeight, maxWidth);
  });
}

function drawWideBoxGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  boxes: WideBoxSpec[],
  cols: number,
  animTime: number,
  fontFam: 'sans' | 'rounded' | 'editorial' | 'condensed' | 'mono',
  scale: number,
  caseMode?: 'natural' | 'upper' | 'title' | 'lower'
): void {
  const rows = Math.ceil(boxes.length / cols);
  const gap = 18;
  const boxW = (w - gap * (cols - 1)) / cols;
  const boxH = (h - gap * (rows - 1)) / rows;

  boxes.forEach((box, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const bx = x + col * (boxW + gap);
    const by = y + row * (boxH + gap);
    const midX = bx + boxW / 2;
    const midY = by + boxH / 2;
    const hiColor = box.highlightColor ?? VET_NOT_PALETTE.tealMid;
    const boxScale = box.highlight && animTime > 0 ? 1 + Math.sin(animTime * 4.5) * 0.014 : 1;

    ctx.save();
    ctx.translate(midX, midY);
    ctx.scale(boxScale, boxScale);
    ctx.translate(-midX, -midY);

    if (box.highlight) {
      ctx.save();
      ctx.strokeStyle = hiColor;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(bx - 2, by - 2, boxW + 4, boxH + 4, 20);
      ctx.stroke();
      ctx.restore();
    }

    const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
    grad.addColorStop(0, box.tintTop ?? (box.highlight ? '#FFFFFF' : '#F8FAFC'));
    grad.addColorStop(1, box.tintBot ?? box.tintTop ?? '#F1F5F9');
    ctx.fillStyle = grad;
    ctx.strokeStyle = box.highlight ? hiColor : (box.borderColor ?? '#CBD5E1');
    ctx.lineWidth = box.highlight ? 4.2 : 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 18);
    ctx.fill();
    ctx.stroke();

    if (box.statusTag) {
      const tagColor = box.iconColor ?? hiColor;
      const tagText = formatLabel(box.statusTag, caseMode);
      ctx.font = getCanvasFont(800, 15 * scale, fontFam);
      const tagW = Math.min(boxW - 24, ctx.measureText(tagText).width + 24);
      ctx.fillStyle = tagColor;
      ctx.beginPath();
      ctx.roundRect(bx + 14, by + 14, tagW, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, bx + 14 + tagW / 2, by + 28);
    }

    if (box.badgeText) {
      ctx.fillStyle = box.highlight ? hiColor : '#64748B';
      ctx.beginPath();
      ctx.arc(bx + boxW - 28, by + 28, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 18, fontFam);
      ctx.fillText(box.badgeText, bx + boxW - 28, by + 29);
    }

    const compactRow = boxH < 150;
    if (box.icon) {
      const iconY = compactRow ? by + 36 : by + boxH * 0.31;
      drawVectorIcon(
        ctx,
        box.icon,
        midX,
        iconY,
        compactRow ? 34 : 50,
        box.iconColor ?? hiColor,
        box.highlight ? animTime : 0
      );
    }

    const titleY = box.icon
      ? (compactRow ? by + boxH * 0.62 : by + boxH * 0.59)
      : (box.subtitle ? by + boxH * 0.42 : midY);

    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = getCanvasFont(900, (cols === 2 && rows === 2 ? 23 : 26) * scale, fontFam);
    ctx.fillText(formatLabel(box.title, caseMode), midX, titleY, boxW - 40);

    if (box.subtitle) {
      ctx.fillStyle = '#334155';
      const subFontSize = (cols === 2 && rows === 2 ? 18 : 20) * scale;
      ctx.font = getCanvasFont(600, subFontSize, fontFam);
      const subOffsetY = compactRow ? 30 : 42;
      drawWrappedWideText(
        ctx,
        box.subtitle,
        midX,
        titleY + subOffsetY,
        boxW - 48,
        Math.round(subFontSize * 1.28),
        2
      );
    }

    ctx.restore();
  });
}

function drawWidescreenRightPanel(
  ctx: CanvasRenderingContext2D,
  scene: VetNotSceneSpec,
  localTime: number,
  sceneDuration: number,
  clampedTime: number,
  typography: CardTypographyOptions
): void {
  const p = Math.max(0, Math.min(1, localTime / Math.max(0.5, sceneDuration)));
  const cardBackground = typography.cardBackground ?? 'paper';
  const caseMode = typography.caseMode;

  switch (scene.preset) {
    case 'toxicHook': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'ACİL DURUM · İLK 5 DAKİKA',
        pillColor: VET_NOT_PALETTE.redDeep,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        shell.contentTop + 10,
        shell.w - 72,
        shell.y + shell.h - shell.contentTop - 44,
        [
          {
            title: 'YANLIŞ TEPKİLER',
            subtitle: 'Panik yapmak · Geçer diye beklemek · Evde kusturmak',
            statusTag: 'KAÇININ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.redDeep,
            tintTop: '#FFF1F2',
            tintBot: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p < 0.5,
            highlightColor: VET_NOT_PALETTE.redDeep,
          },
          {
            title: 'DOĞRU İLK 5 DAKİKA',
            subtitle: 'Uzaklaştır · Bilgiyi topla · Hemen veterineri ara',
            statusTag: 'UYGULAYIN',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintTop: '#ECFDF5',
            tintBot: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.5,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );
      break;
    }

    case 'toxicOverview': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'EN SIK KARŞILAŞILAN 4 TEHLİKE',
        pillColor: VET_NOT_PALETTE.ink,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      const step = Math.min(3, Math.floor(p * 4));
      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        shell.contentTop + 6,
        shell.w - 72,
        shell.y + shell.h - shell.contentTop - 88,
        [
          {
            badgeText: '1',
            title: 'ÇİKOLATA',
            subtitle: 'Teobromin zehirlenmesi',
            icon: 'warning',
            iconColor: '#B45309',
            tintTop: '#FFFBEB',
            tintBot: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: step === 0,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            badgeText: '2',
            title: 'ÜZÜM & KURU ÜZÜM',
            subtitle: 'Böbrek hasarı riski',
            icon: 'ban',
            iconColor: '#7C3AED',
            tintTop: '#F5F3FF',
            tintBot: '#EDE9FE',
            borderColor: '#C4B5FD',
            highlight: step === 1,
            highlightColor: '#7C3AED',
          },
          {
            badgeText: '3',
            title: 'SOĞAN & SARIMSAK',
            subtitle: 'Kırmızı kan hücresi hasarı',
            icon: 'clock',
            iconColor: '#C026D3',
            tintTop: '#FDF4FF',
            tintBot: '#FAE8FF',
            borderColor: '#F0ABFC',
            highlight: step === 2,
            highlightColor: '#C026D3',
          },
          {
            badgeText: '4',
            title: 'KSİLİTOL',
            subtitle: 'Hızlı kan şekeri düşüşü',
            icon: 'lightning',
            iconColor: VET_NOT_PALETTE.teal,
            tintTop: '#ECFEFF',
            tintBot: '#CFFAFE',
            borderColor: '#67E8F9',
            highlight: step === 3,
            highlightColor: VET_NOT_PALETTE.teal,
          },
        ],
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );

      // Footer strip
      const fy = shell.y + shell.h - 62;
      ctx.save();
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = VET_NOT_PALETTE.tealMid;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(shell.x + 36, fy, shell.w - 72, 42, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(800, 19 * shell.scale, shell.fontFam);
      ctx.fillText('VİDEO SONUNDA KAYDEDİLEBİLİR ACİL KONTROL LİSTESİ VAR', shell.x + shell.w / 2, fy + 22);
      ctx.restore();
      break;
    }

    case 'toxicChocolate':
    case 'toxicGrapes':
    case 'toxicOnionGarlic':
    case 'toxicXylitol': {
      const detailMap: Record<string, {
        pill: string;
        pillCol: string;
        meterLabel: string;
        meterVal: number;
        meterText: string;
        boxes: WideBoxSpec[];
      }> = {
        toxicChocolate: {
          pill: '1. TEHLİKE · ÇİKOLATA & TEOBROMİN',
          pillCol: '#B45309',
          meterLabel: 'KAKAO ORANINA GÖRE RİSK SEVİYESİ',
          meterVal: p < 0.5 ? 0.58 : 0.96,
          meterText: p < 0.5 ? 'SÜTLÜ: RİSKLİ' : 'BİTTER & KAKAO TOZU: ÇOK YÜKSEK',
          boxes: [
            {
              title: 'TEOBROMİN TOKSİSİTESİ',
              subtitle: 'Köpekler insan kadar hızlı parçalayamaz',
              statusTag: 'MEKANİZMA',
              icon: 'warning',
              iconColor: '#B45309',
              tintTop: '#FFFBEB',
              tintBot: '#FEF3C7',
              highlight: p < 0.5,
              highlightColor: VET_NOT_PALETTE.gold,
            },
            {
              title: 'BİTTER & KAKAO TOZU',
              subtitle: 'Kakao oranı arttıkça risk katlanır',
              statusTag: 'EN RİSKLİ',
              icon: 'ban',
              iconColor: VET_NOT_PALETTE.redDeep,
              tintTop: '#FFF1F2',
              tintBot: '#FFE4E6',
              highlight: p >= 0.5,
              highlightColor: VET_NOT_PALETTE.redDeep,
            },
          ],
        },
        toxicGrapes: {
          pill: '2. TEHLİKE · ÜZÜM & KURU ÜZÜM',
          pillCol: '#7C3AED',
          meterLabel: 'GÜVENLİ EŞİK DURUMU',
          meterVal: 0.95,
          meterText: 'GÜVENLİ MİKTAR YOK!',
          boxes: [
            {
              title: 'KÖPEKTEN KÖPEĞE DEĞİŞİR',
              subtitle: '"Bir tane önemsiz" diyemeyiz',
              statusTag: 'ZOR YANI',
              icon: 'warning',
              iconColor: '#7C3AED',
              tintTop: '#F5F3FF',
              tintBot: '#EDE9FE',
              highlight: p < 0.55,
              highlightColor: '#7C3AED',
            },
            {
              title: 'BÖBREK HASARI RİSKİ',
              subtitle: 'Taze üzüm ve kuru üzüm ikisi de tehlikeli',
              statusTag: 'RİSK',
              icon: 'medicalCross',
              iconColor: VET_NOT_PALETTE.redDeep,
              tintTop: '#FFF1F2',
              tintBot: '#FFE4E6',
              highlight: p >= 0.55,
              highlightColor: VET_NOT_PALETTE.redDeep,
            },
          ],
        },
        toxicOnionGarlic: {
          pill: '3. TEHLİKE · SOĞAN & SARIMSAK',
          pillCol: '#C026D3',
          meterLabel: 'TÜKETİM FORMU RİSKİ',
          meterVal: 0.92,
          meterText: 'ÇİĞ · PİŞMİŞ · TOZ HEPSİ RİSKLİ',
          boxes: [
            {
              title: 'HER FORMU TEHLİKELİ',
              subtitle: 'Çiğ, pişmiş, yemek suyu veya toz hali',
              statusTag: 'DİKKAT',
              icon: 'ban',
              iconColor: '#C026D3',
              tintTop: '#FDF4FF',
              tintBot: '#FAE8FF',
              highlight: p < 0.52,
              highlightColor: '#C026D3',
            },
            {
              title: 'KIRMIZI KAN HÜCRELERİ',
              subtitle: 'Hasar verip kansızlığa yol açabilir',
              statusTag: 'ETKİSİ',
              icon: 'droplet',
              iconColor: VET_NOT_PALETTE.redDeep,
              tintTop: '#FFF1F2',
              tintBot: '#FFE4E6',
              highlight: p >= 0.52,
              highlightColor: VET_NOT_PALETTE.redDeep,
            },
          ],
        },
        toxicXylitol: {
          pill: '4. TEHLİKE · GİZLİ KSİLİTOL',
          pillCol: '#0891B2',
          meterLabel: 'KAN ŞEKERİ DÜŞÜŞ HIZI',
          meterVal: 0.98,
          meterText: 'ÇOK HIZLI ETKİ EDER!',
          boxes: [
            {
              title: 'NERELERDE BULUNUR?',
              subtitle: 'Şekersiz sakız · Ağız bakımı · Bazı fıstık ezmeleri',
              statusTag: 'ETİKET OKU',
              icon: 'eye',
              iconColor: '#0891B2',
              tintTop: '#ECFEFF',
              tintBot: '#CFFAFE',
              highlight: p < 0.55,
              highlightColor: '#0891B2',
            },
            {
              title: 'KAN ŞEKERİ DÜŞÜŞÜ',
              subtitle: 'Hızlı hipoglisemi & karaciğer riski',
              statusTag: 'ACİL',
              icon: 'lightning',
              iconColor: VET_NOT_PALETTE.redDeep,
              tintTop: '#FFF1F2',
              tintBot: '#FFE4E6',
              highlight: p >= 0.55,
              highlightColor: VET_NOT_PALETTE.redDeep,
            },
          ],
        },
      };

      const cfg = detailMap[scene.preset];
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: cfg.pill,
        pillColor: cfg.pillCol,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      // Risk Meter Strip
      const mx = shell.x + 36;
      const mw = shell.w - 72;
      const my = shell.contentTop + 4;
      ctx.save();
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, 64, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(800, 17 * shell.scale, shell.fontFam);
      ctx.fillText(cfg.meterLabel, mx + 18, my + 22);

      ctx.textAlign = 'right';
      ctx.fillStyle = VET_NOT_PALETTE.redDeep;
      ctx.fillText(cfg.meterText, mx + mw - 18, my + 22);

      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(mx + 18, my + 38, mw - 36, 14, 7);
      ctx.fill();

      const fillW = Math.max(24, (mw - 36) * cfg.meterVal * smootherstep01(Math.min(1, localTime * 1.4)));
      ctx.fillStyle = VET_NOT_PALETTE.red;
      ctx.beginPath();
      ctx.roundRect(mx + 18, my + 38, fillW, 14, 7);
      ctx.fill();
      ctx.restore();

      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        my + 84,
        shell.w - 72,
        shell.y + shell.h - (my + 84) - 36,
        cfg.boxes,
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );
      break;
    }

    case 'toxicChocolateAction':
    case 'toxicGrapesAction':
    case 'toxicOnionGarlicAction':
    case 'toxicXylitolAction': {
      const actionMap: Record<string, {
        pill: string;
        symptoms: string[];
        actionTitle: string;
        actionDetail: string;
      }> = {
        toxicChocolateAction: {
          pill: '1. TEHLİKE · BELİRTİLER & İLK ADIM',
          symptoms: [
            'Kusma ve ishal',
            'Huzursuzluk · Hızlı kalp atışı',
            'Ağır durumda titreme ve nöbet',
          ],
          actionTitle: 'NE YAPMALISINIZ?',
          actionDetail: 'Tür ve miktarı not edin, ambalajı saklayın, hemen veterineri arayın!',
        },
        toxicGrapesAction: {
          pill: '2. TEHLİKE · ŞÜPHEDE BİLE ARAYIN',
          symptoms: [
            'Kusma',
            'Belirgin halsizlik',
            'İştahsızlık ve durgunluk',
          ],
          actionTitle: 'BELİRTİ BEKLEMEYİN!',
          actionDetail: 'Hiç belirti görmeseniz bile yediğinden şüpheleniyorsanız arayın.',
        },
        toxicOnionGarlicAction: {
          pill: '3. TEHLİKE · GECİKMELİ BELİRTİLER',
          symptoms: [
            'Halsizlik (günler sonra çıkabilir)',
            'Soluk diş eti',
            'Koyu renkli idrar',
          ],
          actionTitle: 'BİR ŞEY OLMADI DEMEYİN!',
          actionDetail: 'Belirtiler günler sonra çıkabilir; yine de hemen veterinere haber verin.',
        },
        toxicXylitolAction: {
          pill: '4. TEHLİKE · ACİL ULAŞIM',
          symptoms: [
            'Ani halsizlik',
            'Kusma',
            'Titreme ve nöbet riski',
          ],
          actionTitle: 'ETİKETTE KSİLİTOL VARSA',
          actionDetail: 'Fark ettiğiniz an vakit kaybetmeden acil olarak veterinere ulaşın!',
        },
      };

      const cfg = actionMap[scene.preset];
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: cfg.pill,
        pillColor: VET_NOT_PALETTE.redDeep,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      const gx = shell.x + 36;
      const gw = shell.w - 72;
      const topY = shell.contentTop + 12;
      const boxH = shell.y + shell.h - topY - 36;
      const colW = (gw - 22) / 2;

      // Left column: Symptoms card
      ctx.save();
      ctx.fillStyle = '#FFF1F2';
      ctx.strokeStyle = p < 0.5 ? VET_NOT_PALETTE.redDeep : '#FDA4AF';
      ctx.lineWidth = p < 0.5 ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(gx, topY, colW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.redDeep;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 22 * shell.scale, shell.fontFam);
      ctx.fillText('OLASI BELİRTİLER', gx + 24, topY + 38);

      cfg.symptoms.forEach((sym, i) => {
        const sy = topY + 86 + i * 74;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#FECDD3';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(gx + 20, sy, colW - 40, 56, 14);
        ctx.fill();
        ctx.stroke();

        drawVectorIcon(ctx, 'warning', gx + 48, sy + 28, 24, VET_NOT_PALETTE.redDeep);
        ctx.fillStyle = VET_NOT_PALETTE.ink;
        ctx.textAlign = 'left';
        ctx.font = getCanvasFont(700, 19 * shell.scale, shell.fontFam);
        ctx.fillText(sym, gx + 76, sy + 29, colW - 108);
      });
      ctx.restore();

      // Right column: Action card
      const rx = gx + colW + 22;
      ctx.save();
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = p >= 0.5 ? VET_NOT_PALETTE.tealMid : '#5EEAD4';
      ctx.lineWidth = p >= 0.5 ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(rx, topY, colW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      drawVectorIcon(ctx, 'medicalCross', rx + colW / 2, topY + 76, 62, VET_NOT_PALETTE.teal, clampedTime);

      ctx.fillStyle = VET_NOT_PALETTE.teal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 24 * shell.scale, shell.fontFam);
      ctx.fillText(cfg.actionTitle, rx + colW / 2, topY + 148, colW - 36);

      // Wrap actionDetail into 2 clean lines
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.font = getCanvasFont(700, 21 * shell.scale, shell.fontFam);
      const words = cfg.actionDetail.split(' ');
      const mid = Math.ceil(words.length / 2);
      ctx.fillText(words.slice(0, mid).join(' '), rx + colW / 2, topY + 198, colW - 40);
      ctx.fillText(words.slice(mid).join(' '), rx + colW / 2, topY + 232, colW - 40);

      // Bottom amber badge
      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(rx + 28, topY + boxH - 72, colW - 56, 48, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.font = getCanvasFont(900, 19 * shell.scale, shell.fontFam);
      ctx.fillText('GEÇER DİYE BEKLEMEYİN!', rx + colW / 2, topY + boxH - 47);
      ctx.restore();
      break;
    }

    case 'toxicFirst5Steps12': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'KAYDET · İLK 5 DAKİKA PLANI (1-2)',
        pillColor: VET_NOT_PALETTE.teal,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      const gx = shell.x + 36;
      const gw = shell.w - 72;
      const topY = shell.contentTop + 8;
      const boxH = shell.y + shell.h - topY - 36;
      const leftW = 350;
      const rightW = gw - leftW - 22;

      // Left Card: Step 1
      ctx.save();
      ctx.fillStyle = p < 0.48 ? '#ECFDF5' : '#F8FAFC';
      ctx.strokeStyle = p < 0.48 ? VET_NOT_PALETTE.tealMid : '#CBD5E1';
      ctx.lineWidth = p < 0.48 ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(gx, topY, leftW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.teal;
      ctx.beginPath();
      ctx.roundRect(gx + 24, topY + 22, 110, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 18, shell.fontFam);
      ctx.fillText('1. ADIM', gx + 79, topY + 40);

      drawVectorIcon(ctx, 'check', gx + leftW / 2, topY + 124, 58, VET_NOT_PALETTE.tealMid, clampedTime);

      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.font = getCanvasFont(900, 27 * shell.scale, shell.fontFam);
      ctx.fillText('SAKİN OLUN', gx + leftW / 2, topY + 196);
      ctx.fillStyle = '#334155';
      ctx.font = getCanvasFont(600, 20 * shell.scale, shell.fontFam);
      ctx.fillText('Köpeği uzaklaştırın ve', gx + leftW / 2, topY + 240, leftW - 36);
      ctx.fillText('kalanları hemen kaldırın.', gx + leftW / 2, topY + 272, leftW - 36);
      ctx.restore();

      // Right Card: Step 2 (5 Call Checklist Questions)
      const rx = gx + leftW + 22;
      ctx.save();
      ctx.fillStyle = p >= 0.44 ? '#FFFBEB' : '#F8FAFC';
      ctx.strokeStyle = p >= 0.44 ? VET_NOT_PALETTE.gold : '#CBD5E1';
      ctx.lineWidth = p >= 0.44 ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(rx, topY, rightW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(rx + 22, topY + 18, 128, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 17, shell.fontFam);
      ctx.fillText('2. ADIM · ARA', rx + 86, topY + 36);

      ctx.textAlign = 'left';
      ctx.font = getCanvasFont(900, 21 * shell.scale, shell.fontFam);
      ctx.fillText('TELEFONDA VERİLECEK 5 BİLGİ', rx + 168, topY + 36, rightW - 186);

      const questions = [
        '1. Ne yedi?',
        '2. Ne kadar yedi?',
        '3. Ne zaman yedi?',
        '4. Köpeğiniz kaç kilo?',
        '5. Şu an belirti var mı?',
      ];
      questions.forEach((q, qi) => {
        const qy = topY + 70 + qi * 54;
        const activeQ = p >= 0.56 + qi * 0.08 && p < 0.56 + (qi + 1) * 0.08;
        ctx.fillStyle = activeQ ? '#FEF3C7' : '#FFFFFF';
        ctx.strokeStyle = activeQ ? VET_NOT_PALETTE.gold : '#E2E8F0';
        ctx.lineWidth = activeQ ? 3 : 2;
        ctx.beginPath();
        ctx.roundRect(rx + 20, qy, rightW - 40, 44, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = VET_NOT_PALETTE.ink;
        ctx.font = getCanvasFont(800, 20 * shell.scale, shell.fontFam);
        ctx.fillText(q, rx + 38, qy + 23, rightW - 72);
      });
      ctx.restore();
      break;
    }

    case 'toxicFirst5Steps34': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'KAYDET · İLK 5 DAKİKA PLANI (3-4)',
        pillColor: VET_NOT_PALETTE.redDeep,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        shell.contentTop + 10,
        shell.w - 72,
        shell.y + shell.h - shell.contentTop - 44,
        [
          {
            badgeText: '3',
            title: 'AMBALAJ / FOTOĞRAF',
            subtitle: 'Ürün etiketini yanınıza alın',
            statusTag: '3. ADIM',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintTop: '#ECFDF5',
            tintBot: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p < 0.45,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            badgeText: '4',
            title: 'KUSTURMAYA ÇALIŞMA!',
            subtitle: 'Tuzlu su gibi ev yöntemleri ciddi zarar verir',
            statusTag: 'YASAK · 4. ADIM',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.redDeep,
            tintTop: '#FFF1F2',
            tintBot: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p >= 0.45,
            highlightColor: VET_NOT_PALETTE.redDeep,
          },
        ],
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );
      break;
    }

    case 'toxicSummaryClinical': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'ÖZET · BU 4 YİYECEĞE DİKKAT!',
        pillColor: VET_NOT_PALETTE.redDeep,
        headline: scene.cardTitle,
        subtitle: scene.cardSubtitle,
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        shell.contentTop + 8,
        shell.w - 72,
        shell.y + shell.h - shell.contentTop - 118,
        [
          {
            title: '1. ÇİKOLATA',
            icon: 'warning',
            iconColor: '#B45309',
            tintTop: '#FFFBEB',
            tintBot: '#FEF3C7',
            highlight: p < 0.2,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: '2. ÜZÜM',
            icon: 'ban',
            iconColor: '#7C3AED',
            tintTop: '#F5F3FF',
            tintBot: '#EDE9FE',
            highlight: p >= 0.2 && p < 0.4,
            highlightColor: '#7C3AED',
          },
          {
            title: '3. SOĞAN & SARIMSAK',
            icon: 'clock',
            iconColor: '#C026D3',
            tintTop: '#FDF4FF',
            tintBot: '#FAE8FF',
            highlight: p >= 0.4 && p < 0.6,
            highlightColor: '#C026D3',
          },
          {
            title: '4. KSİLİTOL',
            icon: 'lightning',
            iconColor: '#0891B2',
            tintTop: '#ECFEFF',
            tintBot: '#CFFAFE',
            highlight: p >= 0.6,
            highlightColor: '#0891B2',
          },
        ],
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );

      // Clinical disclaimer bar inside card bottom
      const dy = shell.y + shell.h - 86;
      ctx.save();
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = VET_NOT_PALETTE.teal;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(shell.x + 36, dy, shell.w - 72, 56, 16);
      ctx.fill();
      ctx.stroke();

      drawVectorIcon(ctx, 'medicalCross', shell.x + 76, dy + 28, 30, VET_NOT_PALETTE.redDeep);
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(800, 19 * shell.scale, shell.fontFam);
      ctx.fillText(
        'Genel bilgilendirme amaçlıdır; veteriner muayenesinin yerini tutmaz.',
        shell.x + 112,
        dy + 29,
        shell.w - 170
      );
      ctx.restore();
      break;
    }

    case 'toxicCommentCta': {
      const shell = drawWidescreenPanelShell(ctx, {
        pillText: 'YORUMLARDA BULUŞALIM!',
        pillColor: VET_NOT_PALETTE.teal,
        headline: scene.cardTitle,
        subtitle: scene.ctaQuestion ?? 'Kediler için de aynı rehberi hazırlayalım mı?',
        animTime: clampedTime,
        cardBackground,
        typography,
      });

      drawWideBoxGrid(
        ctx,
        shell.x + 36,
        shell.contentTop + 10,
        shell.w - 72,
        shell.y + shell.h - shell.contentTop - 116,
        [
          {
            badgeText: '1',
            title: 'EN TEHLİKELİ NE YEDİ?',
            subtitle: 'Yaşadığınız deneyimi yorumlara yazın',
            icon: 'warning',
            iconColor: VET_NOT_PALETTE.gold,
            tintTop: '#FFFBEB',
            tintBot: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.5,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            badgeText: '2',
            title: 'KEDİLER İÇİN DE ANLAT!',
            subtitle: 'Devam videosu istiyorsanız yazın',
            icon: 'heart',
            iconColor: '#FB7185',
            tintTop: '#ECFDF5',
            tintBot: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.5,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
        2,
        clampedTime,
        shell.fontFam,
        shell.scale,
        caseMode
      );

      const pulse = 1 + Math.sin(clampedTime * 4.5) * 0.02;
      const by = shell.y + shell.h - 84;
      ctx.save();
      ctx.translate(shell.x + shell.w / 2, by + 28);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-(shell.w - 140) / 2, -26, shell.w - 140, 52, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 22 * shell.scale, shell.fontFam);
      ctx.fillText('CEVABINIZI YORUMLARDA BEKLİYORUM!', 0, 1);
      ctx.restore();
      break;
    }
  }
}

interface SentenceActionOverride {
  petAnim: CharacterAnimation;
  petExpr: CharacterExpression;
  humanAnim: CharacterAnimation;
  humanExpr: CharacterExpression;
  petOffsetX: number;
  speechBubble?: string;
}

function resolveWidescreenSentenceAction(
  scene: VetNotSceneSpec,
  sentenceText: string,
  clampedTime: number
): SentenceActionOverride {
  const s = toTurkishLower(sentenceText);
  const isClinic = Boolean(scene.isClinicalClosing);

  let petAnim: CharacterAnimation = scene.animation;
  let petExpr: CharacterExpression = scene.expression;
  let humanAnim: CharacterAnimation = isClinic ? 'explainClinic' : scene.animation;
  let humanExpr: CharacterExpression =
    scene.animation === 'stopGesture'
      ? 'concerned'
      : isClinic
        ? 'calm'
        : 'loving';
  let petOffsetX = 0;
  let speechBubble = scene.speechBubble;

  // Dog symptom & action cues from spoken script
  if (s.includes('yuttu') || s.includes('yediğini')) {
    petAnim = 'sniff';
    petExpr = 'curious';
  } else if (s.includes('titreme') || s.includes('nöbet') || s.includes('kalp atışı')) {
    petAnim = 'tremble';
    petExpr = 'discomfort';
  } else if (
    s.includes('kusma') ||
    s.includes('halsizlik') ||
    s.includes('ishal') ||
    s.includes('iştahsızlık') ||
    s.includes('soluk')
  ) {
    petAnim = 'crouchHide';
    petExpr = 'discomfort';
  } else if (s.includes('uzaklaştırın') || s.includes('kaldırın')) {
    petAnim = 'walk';
    petExpr = 'curious';
    petOffsetX = -52 - Math.sin(clampedTime * 3) * 10;
  } else if (s.includes('sakin olun')) {
    petAnim = 'idle';
    petExpr = 'calm';
  } else if (s.includes('ne yedi') || s.includes('kaç kilo') || s.includes('belirti var mı')) {
    petAnim = 'headTilt';
    petExpr = 'curious';
  } else if (s.includes('yorum') || s.includes('kediler için')) {
    petAnim = 'idle';
    petExpr = 'happy';
  }

  // Human action cues from spoken script (skipped in clinical closing where Dr. Can explains)
  if (!isClinic) {
    if (
      s === 'iki.' ||
      s.startsWith('iki ') ||
      s.includes('telefon elinizde') ||
      s.includes('veterineri aramadan') ||
      s.includes('veterineri arayın') ||
      s.includes('kliniğinizi arayın') ||
      s.includes('haber verin') ||
      s.includes('veterinere ulaşın') ||
      s.includes('şunları söyleyin') ||
      s.includes('ne yedi') ||
      s.includes('ne kadar') ||
      s.includes('ne zaman') ||
      s.includes('kaç kilo') ||
      s.includes('belirti var mı')
    ) {
      humanAnim = 'phoneCall';
      humanExpr = 'concerned';
      if (s.includes('telefon elinizde')) {
        speechBubble = 'TELEFON ELİNİZDE!';
      } else if (s.includes('arayın') || s.includes('haber verin') || s.includes('ulaşın')) {
        speechBubble = 'HEMEN ARA!';
      }
    } else if (s === 'üç.' || s.startsWith('üç ') || s.includes('fotoğrafını') || s.includes('ambalajı saklayın')) {
      humanAnim = 'takePhoto';
      humanExpr = 'concerned';
      if (s.includes('fotoğraf') || s === 'üç.') {
        speechBubble = 'FOTOĞRAFINI ÇEK!';
      }
    } else if (
      s === 'dört.' ||
      s.startsWith('dört ') ||
      s.includes('kusturmaya çalışmayın') ||
      s.includes('zarar verebilir') ||
      s.includes('geçer diye beklemeyin') ||
      s.includes('rahatlamayın') ||
      s.includes('yanlışları yapmamanız')
    ) {
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
      if (s.includes('kusturmaya') || s.includes('tuzlu su') || s === 'dört.') {
        speechBubble = 'KUSTURMAYA ÇALIŞMA!';
      }
    } else if (s.includes('göstereceğim') || s.includes('anlatacağım') || s.includes('kontrol listesi')) {
      humanAnim = 'pointPanel';
      humanExpr = 'calm';
    } else if (s === 'bir.' || s.startsWith('bir ') || s.includes('sakin olun') || s.includes('uzaklaştırın')) {
      humanAnim = 'petting';
      humanExpr = 'calm';
      speechBubble = 'SAKİN OL & UZAKLAŞTIR';
    } else if (s.includes('yuttu')) {
      humanAnim = 'stopGesture';
      humanExpr = 'concerned';
      speechBubble = 'EYVAH! ÇİKOLATA!';
    } else if (s.includes('yorumlara yazın') || s.includes('bekliyorum')) {
      humanAnim = 'waveHello';
      humanExpr = 'loving';
    }
  } else if (s.includes('veterineri arayın')) {
    humanAnim = 'pointPanel';
    humanExpr = 'calm';
  }

  return {
    petAnim,
    petExpr,
    humanAnim,
    humanExpr,
    petOffsetX,
    speechBubble,
  };
}

export function renderWidescreenVetNotFrame(
  ctx: CanvasRenderingContext2D,
  project: VetNotProject,
  scene: VetNotSceneSpec | undefined,
  isFirstScene: boolean,
  localTime: number,
  sceneDur: number,
  clampedTime: number,
  cardTypography: CardTypographyOptions,
  fontFamily: 'sans' | 'rounded' | 'editorial' | 'condensed' | 'mono',
  activeSentenceText = '',
  sentenceElapsed = localTime
): void {
  const isNight = Boolean(scene?.isNight);
  const isClinic = Boolean(scene?.isClinicalClosing);

  // 1. Paper Backdrop + Wide Room / Clinic
  drawPaperBackdrop(
    ctx,
    project.mood,
    isNight,
    isClinic ? undefined : scene?.wallTint,
    WIDESCREEN_WIDTH,
    WIDESCREEN_HEIGHT
  );
  drawWidescreenRoomEnvironment(ctx, { isClinic, isNight });

  // 2. Top Logo, Gold Category Badge, and 4-Step Progress Tracker
  drawWidescreenTopBar(
    ctx,
    scene?.categoryBadge ?? 'VET NOT',
    cardTypography,
    clampedTime,
    scene?.progressSlot
  );

  // 3. Left Stage Characters + Toxic Food Props (synchronized to spoken actions!)
  if (scene) {
    const enterT = isFirstScene ? 1 : Math.min(1, localTime / 0.25);
    const slide = (1 - enterT) * 14;
    const hasPartner = Boolean(scene.secondaryCharacter);
    const actionCue = resolveWidescreenSentenceAction(scene, activeSentenceText, clampedTime);

    const humanX = hasPartner ? 292 - slide : 280;
    const petX = (hasPartner ? 525 + slide : 465 + slide) + actionCue.petOffsetX;
    const petY = 842;

    if (scene.hazardProp) {
      drawWidescreenHazardProp(ctx, scene.hazardProp, clampedTime);
    }

    const petAnchors = drawVetNotCharacter(ctx, {
      id: scene.primaryCharacter,
      x: petX,
      y: petY,
      scale: scene.primaryCharacter === 'VETNOT_DOG_01' ? 1.56 : 1.72,
      angle: scene.characterAngle,
      expression: actionCue.petExpr,
      animation: actionCue.petAnim,
      timeSec: clampedTime,
    });

    if (scene.secondaryCharacter) {
      const shouldPet = actionCue.humanAnim === 'petting';
      drawVetNotCharacter(ctx, {
        id: scene.secondaryCharacter,
        x: humanX,
        y: 852,
        scale: isClinic ? 1.2 : 1.22,
        angle: isClinic ? 'front' : 'frontThreeQuarter',
        expression: actionCue.humanExpr,
        animation: actionCue.humanAnim,
        timeSec: clampedTime,
        ikTarget: shouldPet && petAnchors ? petAnchors.headAnchor : null,
      });
    }

    if (actionCue.speechBubble) {
      const popScale = easeOutBack(Math.min(1, (isFirstScene && sentenceElapsed === localTime ? 1 : sentenceElapsed + 0.12) / 0.24));
      const bobY = Math.sin(clampedTime * 3.4) * 5;
      const bx = hasPartner ? 545 : 495;
      const by = 435 + bobY;
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(popScale, popScale);
      drawSpeechBubble(
        ctx,
        actionCue.speechBubble,
        0,
        0,
        actionCue.speechBubble === '?',
        fontFamily
      );
      ctx.restore();
    }

    if (scene.showHearts) {
      drawFloatingHearts(ctx, (humanX + petX) / 2, 565, clampedTime);
    }

    // 4. Right Widescreen Infographic / Checklist Panel
    drawWidescreenRightPanel(ctx, scene, localTime, sceneDur, clampedTime, cardTypography);
  }
}
