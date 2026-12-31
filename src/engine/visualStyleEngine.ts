import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CanvasFontFamily,
  MoodAtmosphere,
  VET_NOT_PALETTE,
  getCanvasFont,
  lerp,
  smootherstep01,
} from './brandPalette.ts';
import {
  toTurkishLower,
  toTurkishTitleCase,
  toTurkishUpper,
} from './turkishTextNormalizer.ts';

export interface CardTypographyOptions {
  fontFamily?: CanvasFontFamily;
  fontScalePct?: number;
  caseMode?: 'natural' | 'upper' | 'title' | 'lower';
  cardBackground?: 'paper' | 'soft' | 'outlined';
}

function formatCardLabel(text: string, caseMode?: 'natural' | 'upper' | 'title' | 'lower'): string {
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

export type VetNotVectorIcon =
  | 'home'
  | 'bone'
  | 'warning'
  | 'medicalCross'
  | 'lightning'
  | 'moon'
  | 'clock'
  | 'heart'
  | 'droplet'
  | 'nose'
  | 'eye'
  | 'milkCarton'
  | 'brain'
  | 'check'
  | 'ban'
  | 'earFlat'
  | 'tailFlick'
  | 'paw';

export type RoomPropType =
  | 'deskKeyboard'
  | 'ajarDoor'
  | 'cardboardBox'
  | 'scratchPost'
  | 'winterCatHouse'
  | 'carrierBag'
  | 'litterBox'
  | 'foodWaterBowls'
  | 'featherWand'
  | 'adoptionPrepSet';

export function drawPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  mood: MoodAtmosphere,
  isNightScene = false,
  wallTint?: string,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (isNightScene) {
    grad.addColorStop(0, '#0B2430');
    grad.addColorStop(0.58, '#123A4A');
    grad.addColorStop(1, '#1B4959');
  } else if (wallTint) {
    grad.addColorStop(0, wallTint);
    grad.addColorStop(0.62, VET_NOT_PALETTE.creamWarm);
    grad.addColorStop(1, '#F8E7C8');
  } else if (mood === 'clinical' || mood === 'alert') {
    grad.addColorStop(0, '#EEF8F6');
    grad.addColorStop(0.65, VET_NOT_PALETTE.cream);
    grad.addColorStop(1, '#E2F2EE');
  } else {
    grad.addColorStop(0, VET_NOT_PALETTE.cream);
    grad.addColorStop(0.65, VET_NOT_PALETTE.creamWarm);
    grad.addColorStop(1, '#F8E7C8');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draws the exact home or clinic room seen in the Vet Not videos:
 * - Warm wooden plank floor, baseboard, arched window, terracotta potted plant, teal double-oval rug
 * - Or clean clinic tiled wall, cyan hospital floor, and glass medical cabinet on closing scenes
 */
export function drawVideoRoomEnvironment(
  ctx: CanvasRenderingContext2D,
  options: {
    isNight?: boolean;
    isClinic?: boolean;
    windowSide?: 'left' | 'right';
    hasRug?: boolean;
    hasPlant?: boolean;
    hasCushion?: boolean;
    hasShelter?: boolean;
    hasWindowMesh?: boolean;
  }
): void {
  const floorY = 1235;
  const isNight = Boolean(options.isNight);
  const isClinic = Boolean(options.isClinic);

  ctx.save();

  if (isClinic) {
    // Mint clinic wall + subtle tile grid
    ctx.fillStyle = VET_NOT_PALETTE.clinicWall;
    ctx.fillRect(0, 0, CANVAS_WIDTH, floorY);

    ctx.strokeStyle = 'rgba(15, 118, 110, 0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= CANVAS_WIDTH; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }
    for (let y = 0; y <= floorY; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Clinic floor
    ctx.fillStyle = VET_NOT_PALETTE.clinicFloor;
    ctx.fillRect(0, floorY, CANVAS_WIDTH, CANVAS_HEIGHT - floorY);
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(CANVAS_WIDTH, floorY);
    ctx.stroke();

    // Right-side clinic cabinet with medicine jars (matching 00:32 in video 1 & 00:28 in video 2)
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(650, 995, 290, 240, 12);
    ctx.fill();
    ctx.stroke();

    // Blue glass upper doors
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(674, 1020, 110, 145);
    ctx.strokeRect(674, 1020, 110, 145);
    ctx.fillRect(796, 1020, 118, 145);
    ctx.strokeRect(796, 1020, 118, 145);

    // Medicine bottles inside cabinet
    ctx.fillStyle = VET_NOT_PALETTE.gold;
    ctx.fillRect(694, 1118, 24, 42);
    ctx.strokeRect(694, 1118, 24, 42);
    ctx.fillStyle = VET_NOT_PALETTE.tealMid;
    ctx.fillRect(732, 1106, 26, 54);
    ctx.strokeRect(732, 1106, 26, 54);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(826, 1115, 24, 45);
    ctx.strokeRect(826, 1115, 24, 45);
  } else {
    // Prominent Arched Window — fixed position across all home scenes, clearly visible below top card
    const winX = options.windowSide === 'left' ? 70 : 700;
    const winY = 595;
    const winW = 290;
    const winH = 340;
    const archR = winW / 2;

    // Soft wall shadow behind window frame & sill
    ctx.fillStyle = 'rgba(11, 47, 58, 0.12)';
    ctx.beginPath();
    ctx.roundRect(winX + 8, winY + 10, winW, winH + 14, [archR, archR, 12, 12]);
    ctx.fill();

    // Outer thick white window casing
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, [archR, archR, 12, 12]);
    ctx.fill();
    ctx.stroke();

    // Inner recessed glass pane
    const inset = 16;
    const gx = winX + inset;
    const gy = winY + inset;
    const gw = winW - inset * 2;
    const gh = winH - inset * 2;
    const gArchR = gw / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, [gArchR, gArchR, 8, 8]);
    ctx.clip();

    if (isNight) {
      const nightGrad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
      nightGrad.addColorStop(0, '#091E2A');
      nightGrad.addColorStop(1, '#1A4356');
      ctx.fillStyle = nightGrad;
      ctx.fillRect(gx, gy, gw, gh);

      // Subtle twinkling stars + crescent moon
      ctx.fillStyle = '#FEF08A';
      for (const [sx, sy, sr] of [
        [gx + 44, gy + 72, 3],
        [gx + 195, gy + 58, 2.5],
        [gx + 215, gy + 130, 3],
        [gx + 55, gy + 215, 2.5],
        [gx + 185, gy + 250, 2.5],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      drawVectorIcon(ctx, 'moon', gx + gw * 0.56, gy + 112, 74, VET_NOT_PALETTE.gold);
    } else {
      const skyGrad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
      skyGrad.addColorStop(0, '#60A5FA');
      skyGrad.addColorStop(0.55, '#BAE6FD');
      skyGrad.addColorStop(1, '#E0F2FE');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(gx, gy, gw, gh);

      // Soft puffy clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const [cx, cy, cr] of [
        [gx + 65, gy + 108, 26],
        [gx + 92, gy + 100, 32],
        [gx + 122, gy + 109, 24],
        [gx + 175, gy + 205, 24],
        [gx + 202, gy + 198, 28],
        [gx + 228, gy + 207, 20],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft diagonal daylight sheen across panes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(gx + 25, gy + gh);
      ctx.lineTo(gx + 108, gy);
      ctx.lineTo(gx + 152, gy);
      ctx.lineTo(gx + 69, gy + gh);
      ctx.closePath();
      ctx.fill();
    }

    if (options.hasWindowMesh) {
      // Protective cat safety net mesh grid inside window pane
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.42)';
      ctx.lineWidth = 2;
      for (let mx = gx + 18; mx < gx + gw; mx += 22) {
        ctx.beginPath();
        ctx.moveTo(mx, gy);
        ctx.lineTo(mx, gy + gh);
        ctx.stroke();
      }
      for (let my = gy + 20; my < gy + gh; my += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, my);
        ctx.lineTo(gx + gw, my);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Glass inner outline
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, [gArchR, gArchR, 8, 8]);
    ctx.stroke();

    // White framed cross mullions outlined in dark ink
    const midWinX = winX + winW / 2;
    const crossY = winY + winH * 0.54;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.fillRect(midWinX - 6, gy, 12, gh);
    ctx.strokeRect(midWinX - 6, gy, 12, gh);
    ctx.fillRect(gx, crossY - 6, gw, 12);
    ctx.strokeRect(gx, crossY - 6, gw, 12);
    // Clean center mullion intersection fill
    ctx.fillRect(midWinX - 4, crossY - 4, 8, 8);

    // Prominent dimensional windowsill
    ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
    ctx.beginPath();
    ctx.roundRect(winX - 18, winY + winH - 2, winW + 36, 28, 9);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(winX - 20, winY + winH - 10, winW + 40, 26, 9);
    ctx.fill();
    ctx.stroke();

    // Baseboard + Wooden plank floor (exact match to both videos!)
    ctx.fillStyle = isNight ? '#123A4A' : '#F3DFC1';
    ctx.fillRect(0, floorY - 22, CANVAS_WIDTH, 22);
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, floorY - 22);
    ctx.lineTo(CANVAS_WIDTH, floorY - 22);
    ctx.moveTo(0, floorY);
    ctx.lineTo(CANVAS_WIDTH, floorY);
    ctx.stroke();

    ctx.fillStyle = isNight ? '#0F2E3B' : VET_NOT_PALETTE.woodLight;
    ctx.fillRect(0, floorY, CANVAS_WIDTH, CANVAS_HEIGHT - floorY);

    // Alternating wood planks & subtle grain seams
    const plankH = 86;
    for (let row = 0; row < 9; row++) {
      const py = floorY + row * plankH;
      if (row % 2 === 1) {
        ctx.fillStyle = isNight ? 'rgba(0,0,0,0.12)' : 'rgba(212, 168, 106, 0.24)';
        ctx.fillRect(0, py, CANVAS_WIDTH, plankH);
      }
      ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.08)' : 'rgba(180, 120, 60, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(CANVAS_WIDTH, py);
      // Vertical plank joints staggered per row
      const offset = (row * 190) % 340;
      for (let jx = offset; jx < CANVAS_WIDTH; jx += 340) {
        ctx.moveTo(jx, py);
        ctx.lineTo(jx, py + plankH);
      }
      ctx.stroke();
    }
  }

  // Teal double-ring oval rug (present in almost every scene of both videos)
  if (options.hasRug !== false) {
    ctx.fillStyle = VET_NOT_PALETTE.rugOuter;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(540, 1300, 445, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = VET_NOT_PALETTE.rugInner;
    ctx.beginPath();
    ctx.ellipse(540, 1300, 340, 48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Terracotta potted plant on the left (video 1 & video 2)
  if (options.hasPlant !== false) {
    const px = 115;
    const py = 1265;
    // Pot shadow
    ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 58, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem + Leaves
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(px, py - 95);
    ctx.lineTo(px, py - 210);
    ctx.stroke();

    const leaves = [
      { dx: -36, dy: -165, rot: -0.55 },
      { dx: 36, dy: -165, rot: 0.55 },
      { dx: -44, dy: -128, rot: -0.75 },
      { dx: 44, dy: -128, rot: 0.75 },
      { dx: 0, dy: -214, rot: 0 },
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(px + lf.dx, py + lf.dy);
      ctx.rotate(lf.rot);
      ctx.fillStyle = VET_NOT_PALETTE.leafGreen;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Pot body + rim
    ctx.fillStyle = VET_NOT_PALETTE.potTerracotta;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(px - 44, py - 95);
    ctx.lineTo(px + 44, py - 95);
    ctx.lineTo(px + 32, py);
    ctx.lineTo(px - 32, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(px - 50, py - 110, 100, 22, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Blue pet cushion / ottoman (video 1 & 2 hook scenes)
  if (options.hasCushion) {
    ctx.fillStyle = VET_NOT_PALETTE.cushionDark;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(450, 1185, 315, 112, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = VET_NOT_PALETTE.cushionBlue;
    ctx.beginPath();
    ctx.roundRect(450, 1185, 315, 76, 30);
    ctx.fill();
    ctx.stroke();
  }

  // Wooden shelter table (video 1 00:27 hiding scene)
  if (options.hasShelter) {
    ctx.fillStyle = '#785032';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    // Table legs
    ctx.fillRect(344, 1020, 24, 272);
    ctx.strokeRect(344, 1020, 24, 272);
    ctx.fillRect(712, 1020, 24, 272);
    ctx.strokeRect(712, 1020, 24, 272);
    // Table top
    ctx.fillStyle = '#8B5E3C';
    ctx.beginPath();
    ctx.roundRect(324, 986, 432, 36, 10);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Top-left paw + VET NOT logo & Top-center gold category pill
 */
export function drawTopBrandBar(
  ctx: CanvasRenderingContext2D,
  categoryLabel: string,
  typography?: CardTypographyOptions,
  animTime = 0
): void {
  const fontFam = typography?.fontFamily ?? 'sans';
  const scale = (typography?.fontScalePct ?? 100) / 100;
  const formattedLabel = formatCardLabel(categoryLabel, typography?.caseMode);

  ctx.save();
  // Solid teal paw icon matching reference logo (no dark outline)
  ctx.fillStyle = VET_NOT_PALETTE.teal;
  const px = 68;
  const py = 56;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.12);
  // Main central pad
  ctx.beginPath();
  ctx.ellipse(0, 8, 15, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Four distinct angled toe pads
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

  // Crisp "VET NOT" wordmark + arched teal underline swash matching reference logo
  const textX = 104;
  const textY = 54;
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(600, 36 * Math.min(1.15, Math.max(0.85, scale)), 'sans');
  ctx.fillText('VET NOT', textX, textY);
  const logoW = ctx.measureText('VET NOT').width;

  ctx.strokeStyle = VET_NOT_PALETTE.teal;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(textX - 2, textY + 23);
  ctx.quadraticCurveTo(textX + logoW * 0.5, textY + 15, textX + logoW + 2, textY + 23);
  ctx.stroke();

  // Top-center gold category pill (with subtle animated shine & pulse)
  ctx.font = getCanvasFont(800, 22 * Math.min(1.15, Math.max(0.85, scale)), fontFam);
  const labelW = ctx.measureText(formattedLabel).width;
  const pillW = Math.max(220, Math.min(CANVAS_WIDTH - 140, labelW + 58));
  const pillH = 50;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  const pillY = 104;

  ctx.save();
  if (animTime > 0) {
    const labelScale = 1 + Math.sin(animTime * 4.0) * 0.014;
    ctx.translate(CANVAS_WIDTH / 2, pillY + pillH / 2);
    ctx.scale(labelScale, labelScale);
    ctx.translate(-CANVAS_WIDTH / 2, -(pillY + pillH / 2));
  }

  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 25);
  ctx.fill();

  if (animTime > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 25);
    ctx.clip();
    const shinePos = ((animTime * 0.45) % 1.8) - 0.4;
    const sx = pillX + shinePos * pillW;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(sx, pillY);
    ctx.lineTo(sx + 40, pillY);
    ctx.lineTo(sx + 16, pillY + pillH);
    ctx.lineTo(sx - 24, pillY + pillH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 25);
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(formattedLabel, CANVAS_WIDTH / 2, pillY + pillH / 2 + 1, pillW - 28);
  ctx.restore();
  ctx.restore();
}

export function drawVectorIcon(
  ctx: CanvasRenderingContext2D,
  icon: VetNotVectorIcon,
  cx: number,
  cy: number,
  size: number,
  accentColor?: string,
  animTime = 0
): void {
  const r = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = Math.max(3, size * 0.075);

  switch (icon) {
    case 'medicalCross': {
      const pulse = animTime > 0 ? 1 + Math.sin(animTime * 4.5) * 0.05 : 1;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.redDeep;
      const w = r * 0.42;
      const arm = r * 0.88;
      ctx.beginPath();
      ctx.moveTo(-w, -arm);
      ctx.lineTo(w, -arm);
      ctx.lineTo(w, -w);
      ctx.lineTo(arm, -w);
      ctx.lineTo(arm, w);
      ctx.lineTo(w, w);
      ctx.lineTo(w, arm);
      ctx.lineTo(-w, arm);
      ctx.lineTo(-w, w);
      ctx.lineTo(-arm, w);
      ctx.lineTo(-arm, -w);
      ctx.lineTo(-w, -w);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'warning': {
      const tilt = animTime > 0 ? Math.sin(animTime * 7) * 0.06 : 0;
      ctx.rotate(tilt);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.92, r * 0.8);
      ctx.lineTo(-r * 0.92, r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.28);
      ctx.lineTo(0, r * 0.25);
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.beginPath();
      ctx.arc(0, r * 0.52, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lightning': {
      const pop = animTime > 0 ? 1 + Math.sin(animTime * 6.5) * 0.07 : 1;
      ctx.scale(pop, pop);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(r * 0.15, -r * 0.95);
      ctx.lineTo(-r * 0.55, r * 0.08);
      ctx.lineTo(r * 0.02, r * 0.08);
      ctx.lineTo(-r * 0.22, r * 0.95);
      ctx.lineTo(r * 0.58, -r * 0.14);
      ctx.lineTo(r * 0.02, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'moon': {
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0.45, Math.PI * 1.75, false);
      ctx.quadraticCurveTo(
        -r * 0.15,
        -r * 0.15,
        Math.cos(0.45) * r * 0.82,
        Math.sin(0.45) * r * 0.82
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'clock': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.48);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.42, r * 0.16);
      ctx.stroke();
      break;
    }
    case 'home': {
      const bob = animTime > 0 ? Math.sin(animTime * 3.5) * 2.5 : 0;
      ctx.translate(0, bob);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.88, -r * 0.05);
      ctx.lineTo(r * 0.65, -r * 0.05);
      ctx.lineTo(r * 0.65, r * 0.82);
      ctx.lineTo(-r * 0.65, r * 0.82);
      ctx.lineTo(-r * 0.65, -r * 0.05);
      ctx.lineTo(-r * 0.88, -r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'heart': {
      const beat = animTime > 0 ? 1 + Math.sin(animTime * 5.5) * 0.08 : 1;
      ctx.scale(beat, beat);
      ctx.fillStyle = accentColor ?? '#FB7185';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.78);
      ctx.bezierCurveTo(-r * 1.1, r * 0.12, -r * 0.9, -r * 0.85, 0, -r * 0.25);
      ctx.bezierCurveTo(r * 0.9, -r * 0.85, r * 1.1, r * 0.12, 0, r * 0.78);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bone': {
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.cream;
      ctx.beginPath();
      ctx.roundRect(-r * 0.58, -r * 0.22, r * 1.16, r * 0.44, 8);
      ctx.fill();
      ctx.stroke();
      for (const [bx, by] of [
        [-r * 0.62, -r * 0.24],
        [-r * 0.62, r * 0.24],
        [r * 0.62, -r * 0.24],
        [r * 0.62, r * 0.24],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'milkCarton': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-r * 0.45, -r * 0.45, r * 0.9, r * 1.25, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.blueSoft;
      ctx.fillRect(-r * 0.42, -r * 0.05, r * 0.84, r * 0.45);
      break;
    }
    case 'ban': {
      const shake = animTime > 0 ? Math.sin(animTime * 6) * 0.05 : 0;
      ctx.rotate(shake);
      ctx.fillStyle = '#FEE2E2';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentColor ?? VET_NOT_PALETTE.redDeep;
      ctx.lineWidth = Math.max(5, size * 0.12);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, -r * 0.46);
      ctx.lineTo(r * 0.46, r * 0.46);
      ctx.moveTo(r * 0.46, -r * 0.46);
      ctx.lineTo(-r * 0.46, r * 0.46);
      ctx.stroke();
      break;
    }
    case 'check': {
      const pop = animTime > 0 ? 1 + Math.sin(animTime * 5) * 0.07 : 1;
      ctx.scale(pop, pop);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.tealMid;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(4, size * 0.12);
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, r * 0.04);
      ctx.lineTo(-r * 0.1, r * 0.34);
      ctx.lineTo(r * 0.42, -r * 0.28);
      ctx.stroke();
      break;
    }
    case 'eye': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, 0);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 0.9, 0);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.9, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.catFur;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'earFlat': {
      const earDrop = 0.14 + (0.5 + 0.5 * Math.sin(animTime * 4.2)) * 0.28;
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.42, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Flattened side triangles animating downward
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * r * 0.4, r * 0.18);
        ctx.rotate(dir * earDrop);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.15);
        ctx.lineTo(dir * r * 0.52, r * 0.06);
        ctx.lineTo(0, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'tailFlick': {
      const sweep = Math.sin(animTime * 11) * 0.62;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, r * 0.72, r * 1.1, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(0, r * 0.72);
      ctx.rotate(sweep);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 1.38);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'nose':
    case 'droplet':
    case 'brain': {
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.tealLight;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.bezierCurveTo(r * 0.75, r * 0.05, r * 0.72, r * 0.85, 0, r * 0.85);
      ctx.bezierCurveTo(-r * 0.72, r * 0.85, -r * 0.75, r * 0.05, 0, -r * 0.85);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'paw': {
      const bounce = animTime > 0 ? 1 + Math.sin(animTime * 5) * 0.06 : 1;
      ctx.scale(bounce, bounce);
      ctx.fillStyle = accentColor ?? VET_NOT_PALETTE.tealMid;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.28, r * 0.44, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const [dx, dy, rot] of [
        [-r * 0.5, -r * 0.14, -0.45],
        [-r * 0.18, -r * 0.44, -0.15],
        [r * 0.18, -r * 0.44, 0.15],
        [r * 0.5, -r * 0.14, 0.45],
      ]) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.16, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}

/**
 * Dark #0B2F3A Hook Card with gold border (Video 1 & 2 00:00)
 */
export function drawVetNotHookCard(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string | undefined,
  _icon: VetNotVectorIcon,
  yTop = 205,
  accent: string = VET_NOT_PALETTE.gold,
  cardBackground: 'paper' | 'soft' | 'outlined' = 'paper',
  typography?: CardTypographyOptions
): void {
  const cardW = 920;
  const cardH = 198;
  const x = (CANVAS_WIDTH - cardW) / 2;
  const fontFam = typography?.fontFamily ?? 'sans';
  const scale = Math.min(1.2, Math.max(0.8, (typography?.fontScalePct ?? 100) / 100));
  const titleText = formatCardLabel(title, typography?.caseMode);
  const subText = subtitle ? formatCardLabel(subtitle, typography?.caseMode ?? 'upper') : undefined;

  ctx.save();
  ctx.fillStyle = cardBackground === 'soft' ? 'rgba(11, 47, 58, 0.14)' : 'rgba(11, 47, 58, 0.24)';
  ctx.beginPath();
  ctx.roundRect(x + 6, yTop + 10, cardW, cardH, 28);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, yTop, x + cardW, yTop + cardH);
  if (cardBackground === 'soft') {
    grad.addColorStop(0, '#124150');
    grad.addColorStop(1, '#1A5363');
  } else {
    grad.addColorStop(0, VET_NOT_PALETTE.ink);
    grad.addColorStop(1, VET_NOT_PALETTE.inkSoft);
  }
  ctx.fillStyle = grad;
  ctx.strokeStyle = accent;
  ctx.lineWidth = cardBackground === 'outlined' ? 7 : cardBackground === 'soft' ? 3 : 4.5;
  ctx.beginPath();
  ctx.roundRect(x, yTop, cardW, cardH, 28);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subText) {
    ctx.fillStyle = accent;
    ctx.font = getCanvasFont(800, 24 * scale, fontFam);
    ctx.fillText(subText, CANVAS_WIDTH / 2, yTop + 56, cardW - 80);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = getCanvasFont(900, 46 * scale, fontFam);
  ctx.fillText(titleText, CANVAS_WIDTH / 2, yTop + (subText ? 124 : cardH / 2), cardW - 80);
  ctx.restore();
}

export interface InfoSubBox {
  title: string;
  subtitle?: string;
  highlight?: boolean;
  highlightColor?: string;
  tintColor?: string;
  tintBottomColor?: string;
  borderColor?: string;
  titleColor?: string;
  iconColor?: string;
  statusTag?: string;
  icon?: VetNotVectorIcon;
  badgeText?: string;
}

/**
 * Draws the two nuzzling cats illustration inside Social Grooming card (matching 00:09 - 00:13 video)
 */
function drawDualGroomCatsIllustration(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
): void {
  const nuzzle = Math.sin(timeSec * 4.5) * 4;
  ctx.save();
  ctx.translate(cx, cy);

  // Left gray tabby cat
  ctx.save();
  ctx.translate(-56 + nuzzle, 8);
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 24, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(-14, -36);
  ctx.lineTo(-4, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -20);
  ctx.lineTo(14, -36);
  ctx.lineTo(22, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -6, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Happy eye
  ctx.beginPath();
  ctx.arc(8, -8, 5, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Right orange tabby cat
  ctx.save();
  ctx.translate(56 - nuzzle, 8);
  ctx.fillStyle = '#FDBA74';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 24, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(-14, -36);
  ctx.lineTo(-4, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -20);
  ctx.lineTo(14, -36);
  ctx.lineTo(22, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -6, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-8, -8, 5, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Floating tiny pink heart between the two cats
  const heartBob = Math.sin(timeSec * 5) * 4;
  drawVectorIcon(ctx, 'heart', 0, -28 + heartBob, 24, '#FB7185');
  ctx.restore();
}

/**
 * White Rounded Video Infographic Card with Colored Top Pill + Sub-boxes (matching video 1 & 2)
 */
export function drawVideoInfoCard(
  ctx: CanvasRenderingContext2D,
  options: {
    pillText: string;
    pillColor: string;
    headline?: string;
    boxes?: InfoSubBox[];
    connectorLabel?: string;
    oscilloscopeTime?: number;
    meterProgress?: number; // 0..1
    meterLabel?: string;
    meterStatusText?: string;
    meterBarColor?: string;
    centerIllustration?: 'heartPulse' | 'groomCats';
    animTime?: number;
    footerAlertText?: string;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  const cardX = 56;
  const cardY = 205;
  const cardW = CANVAS_WIDTH - 112;
  const hasTallDiagram =
    Boolean(options.centerIllustration) ||
    typeof options.meterProgress === 'number' ||
    typeof options.oscilloscopeTime === 'number';
  const cardH = options.footerAlertText
    ? 390
    : hasTallDiagram && (options.headline || (options.boxes && options.boxes.length > 0))
      ? 388
      : options.headline && options.boxes && options.boxes.length > 0
        ? 382
        : 360;
  const styleMode = options.cardBackground ?? options.typography?.cardBackground ?? 'paper';
  const fontFam = options.typography?.fontFamily ?? 'sans';
  const scale = Math.min(1.2, Math.max(0.8, (options.typography?.fontScalePct ?? 100) / 100));
  const caseMode = options.typography?.caseMode;
  const pillDisplay = formatCardLabel(options.pillText, caseMode);
  const tAnim = options.animTime ?? 0;

  ctx.save();
  // Drop shadow
  ctx.fillStyle = styleMode === 'outlined' ? 'rgba(11, 47, 58, 0.22)' : 'rgba(11, 47, 58, 0.12)';
  ctx.beginPath();
  ctx.roundRect(cardX + (styleMode === 'outlined' ? 7 : 4), cardY + (styleMode === 'outlined' ? 10 : 8), cardW, cardH, 26);
  ctx.fill();

  // Main card panel with subtle warm-cream top sheen
  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  if (styleMode === 'soft') {
    panelGrad.addColorStop(0, 'rgba(255, 252, 242, 0.96)');
    panelGrad.addColorStop(1, 'rgba(255, 248, 232, 0.92)');
  } else {
    panelGrad.addColorStop(0, '#FFFFFF');
    panelGrad.addColorStop(1, '#F8FAFC');
  }
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = styleMode === 'soft' ? 'rgba(11, 47, 58, 0.25)' : VET_NOT_PALETTE.ink;
  ctx.lineWidth = styleMode === 'outlined' ? 5.5 : styleMode === 'soft' ? 2.5 : 3.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 26);
  ctx.fill();
  ctx.stroke();

  // Subtle decorative colored accent bar inside top of card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX + 3, cardY + 3, cardW - 6, cardH - 6, 23);
  ctx.clip();
  ctx.fillStyle = options.pillColor;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(cardX, cardY, cardW, 12);
  ctx.restore();

  // Top Header Pill with subtle pulse & sweeping sheen
  const pillW = Math.min(cardW - 80, Math.max(360, pillDisplay.length * 16 + 94));
  const pillH = 54;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  const pillY = cardY + 22;

  ctx.save();
  if (tAnim > 0) {
    const pillScale = 1 + Math.sin(tAnim * 4.2) * 0.016;
    ctx.translate(CANVAS_WIDTH / 2, pillY + pillH / 2);
    ctx.scale(pillScale, pillScale);
    ctx.translate(-CANVAS_WIDTH / 2, -(pillY + pillH / 2));
  }

  ctx.fillStyle = options.pillColor;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 27);
  ctx.fill();

  // Animated shine sweep across pill
  if (tAnim > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 27);
    ctx.clip();
    const shinePos = ((tAnim * 0.55) % 1.6) - 0.3;
    const sx = pillX + shinePos * pillW;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(sx, pillY);
    ctx.lineTo(sx + 46, pillY);
    ctx.lineTo(sx + 18, pillY + pillH);
    ctx.lineTo(sx - 28, pillY + pillH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 27);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(800, 24 * scale, fontFam);
  ctx.fillText(pillDisplay, CANVAS_WIDTH / 2, pillY + pillH / 2 + 1, pillW - 36);
  ctx.restore();

  let contentY = pillY + pillH + 22;

  if (options.headline) {
    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = getCanvasFont(900, 35 * scale, fontFam);
    ctx.fillText(
      formatCardLabel(options.headline, caseMode),
      CANVAS_WIDTH / 2,
      contentY + 18,
      cardW - 80
    );
    contentY += 54;
  }

  // Animated oscilloscope wave (matching 00:18 in video 1)
  if (typeof options.oscilloscopeTime === 'number') {
    const ox = cardX + 34;
    const ow = cardW - 68;
    const oh = 112;
    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.beginPath();
    ctx.roundRect(ox, contentY, ow, oh, 16);
    ctx.fill();

    const t = options.oscilloscopeTime;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, contentY, ow, oh, 16);
    ctx.clip();

    // Teal wave
    ctx.strokeStyle = VET_NOT_PALETTE.tealLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const px = ox + (i / 80) * ow;
      const py = contentY + oh / 2 + Math.sin(i * 0.32 - t * 6) * 28 * Math.sin((i / 80) * Math.PI);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Gold wave
    ctx.strokeStyle = VET_NOT_PALETTE.goldBright;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const px = ox + (i / 80) * ow;
      const py = contentY + oh / 2 + Math.cos(i * 0.24 - t * 4.5) * 20 * Math.sin((i / 80) * Math.PI);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    contentY += oh + 18;
  }

  // Center animated illustration (matching 00:06 - 00:13 social grooming card)
  if (options.centerIllustration) {
    const cx = CANVAS_WIDTH / 2;
    const boxW = cardW - 68;
    const boxH = 114;
    const bx = cardX + 34;
    ctx.fillStyle = '#F0FDFA';
    ctx.strokeStyle = '#99F6E4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, contentY - 6, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    if (options.centerIllustration === 'heartPulse') {
      const pulse = 1 + Math.sin(tAnim * 6) * 0.1;
      drawVectorIcon(ctx, 'heart', cx, contentY + 50, 52 * pulse, '#FB7185', tAnim);
    } else {
      drawDualGroomCatsIllustration(ctx, cx, contentY + 52, tAnim);
    }
    contentY += boxH + 10;
  }

  // Animated threshold meter bar (matching 00:15 - 00:22 in video 2)
  if (typeof options.meterProgress === 'number') {
    const mx = cardX + 34;
    const mw = cardW - 68;
    const barColor =
      options.meterBarColor ??
      (options.meterProgress >= 0.85 ? VET_NOT_PALETTE.red : VET_NOT_PALETTE.tealMid);
    const statusLabel =
      options.meterStatusText ??
      (options.meterProgress >= 0.85
        ? 'EŞİK DOLDU!'
        : `%${Math.round(options.meterProgress * 100)}`);

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = options.meterBarColor === VET_NOT_PALETTE.red ? VET_NOT_PALETTE.red : VET_NOT_PALETTE.slateLight;
    ctx.lineWidth = options.meterBarColor === VET_NOT_PALETTE.red ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(mx, contentY, mw, 60, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.font = getCanvasFont(700, 18, fontFam);
    ctx.fillText(options.meterLabel ?? 'DOKUNMA EŞİĞİ', mx + 16, contentY + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = barColor;
    ctx.fillText(statusLabel, mx + mw - 16, contentY + 20);

    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(mx + 16, contentY + 34, mw - 32, 14, 7);
    ctx.fill();

    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(mx + 16, contentY + 34, Math.max(16, (mw - 32) * options.meterProgress), 14, 7);
    ctx.fill();

    contentY += 76;
  }

  // 2 or 3 colorful, animated sub-boxes inside card
  if (options.boxes && options.boxes.length > 0) {
    const count = options.boxes.length;
    const gap = count === 2 && options.connectorLabel ? 26 : 18;
    const totalW = cardW - 68;
    const boxW = (totalW - gap * (count - 1)) / count;
    const boxH = Math.max(82, cardY + cardH - contentY - 22);
    const isTallBox = boxH >= 132;

    options.boxes.forEach((box, idx) => {
      const bx = cardX + 34 + idx * (boxW + gap);
      const by = contentY;
      const midX = bx + boxW / 2;
      const midY = by + boxH / 2;
      const hiColor = box.highlightColor ?? VET_NOT_PALETTE.tealMid;
      const boxStroke = box.highlight ? hiColor : (box.borderColor ?? '#CBD5E1');
      const boxScale = box.highlight && tAnim > 0 ? 1 + Math.sin(tAnim * 4.5) * 0.016 : 1;

      ctx.save();
      ctx.translate(midX, midY);
      ctx.scale(boxScale, boxScale);
      ctx.translate(-midX, -midY);

      // Soft aura behind active highlighted box
      if (box.highlight) {
        ctx.save();
        ctx.strokeStyle = hiColor;
        ctx.globalAlpha = 0.18 + (tAnim > 0 ? Math.sin(tAnim * 5) * 0.07 : 0);
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(bx - 2, by - 2, boxW + 4, boxH + 4, 18);
        ctx.stroke();
        ctx.restore();
      }

      // Rich tinted fill gradient
      const fillTop = box.tintColor ?? (box.highlight ? '#FFFFFF' : '#F8FAFC');
      const fillBot = box.tintBottomColor ?? fillTop;
      const boxGrad = ctx.createLinearGradient(bx, by, bx, by + boxH);
      boxGrad.addColorStop(0, fillTop);
      boxGrad.addColorStop(1, fillBot);

      ctx.fillStyle = boxGrad;
      ctx.strokeStyle = boxStroke;
      ctx.lineWidth = box.highlight ? 4.2 : 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 16);
      ctx.fill();
      ctx.stroke();

      // Optional top status chip (e.g. YANLIŞ / GERÇEK / ÖNEMLİ) with pulse when active
      if (box.statusTag) {
        const tagColor = box.iconColor ?? hiColor;
        const tagText = formatCardLabel(box.statusTag, caseMode);
        ctx.font = getCanvasFont(800, 14 * scale, fontFam);
        const tagW = Math.min(boxW - 24, ctx.measureText(tagText).width + 22);
        const tagH = 24;
        const tagX = bx + 12;
        const tagY = by + 12;
        const tagScale = box.highlight && tAnim > 0 ? 1 + Math.sin(tAnim * 6) * 0.06 : 1;

        ctx.save();
        ctx.translate(tagX + tagW / 2, tagY + tagH / 2);
        ctx.scale(tagScale, tagScale);
        ctx.fillStyle = tagColor;
        ctx.beginPath();
        ctx.roundRect(-tagW / 2, -tagH / 2, tagW, tagH, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagText, 0, 1, tagW - 10);
        ctx.restore();
      }

      let textY = by + boxH / 2;
      const resolvedIconColor = box.iconColor ?? (box.highlight ? hiColor : undefined);

      if (box.icon) {
        const iconY = isTallBox ? by + 54 : by + 34;
        const iconSize = isTallBox ? 52 : 40;

        // Soft circular glow badge behind icon in tall boxes
        if (isTallBox) {
          ctx.save();
          ctx.fillStyle = resolvedIconColor ?? hiColor;
          ctx.globalAlpha = box.highlight ? 0.16 : 0.1;
          ctx.beginPath();
          ctx.arc(midX, iconY, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        drawVectorIcon(
          ctx,
          box.icon,
          midX,
          iconY,
          iconSize,
          resolvedIconColor,
          tAnim
        );
        textY = isTallBox ? (box.subtitle ? by + 112 : by + 124) : by + 84;
      } else if (box.badgeText) {
        ctx.fillStyle = box.highlight ? hiColor : '#94A3B8';
        ctx.beginPath();
        ctx.arc(midX, by + 28, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = getCanvasFont(800, 18, fontFam);
        ctx.fillText(box.badgeText, midX, by + 29);
        textY = by + 64;
      } else if (box.subtitle) {
        textY = by + boxH * 0.40;
      }

      ctx.fillStyle = box.titleColor ?? VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(
        900,
        (count === 3 ? 21 : isTallBox ? 25 : 23) * scale,
        fontFam
      );
      ctx.fillText(formatCardLabel(box.title, caseMode), midX, textY, boxW - 22);

      if (box.subtitle) {
        ctx.fillStyle = '#334155';
        ctx.font = getCanvasFont(600, (count === 3 ? 16 : 18) * scale, fontFam);
        ctx.fillText(box.subtitle, midX, textY + (isTallBox ? 28 : 24), boxW - 24);
      }

      // Animated twinkling sparkle dots inside highlighted tall boxes
      if (box.highlight && isTallBox && tAnim > 0) {
        const spAlpha = 0.4 + 0.5 * Math.abs(Math.sin(tAnim * 4.5 + idx));
        ctx.save();
        ctx.fillStyle = hiColor;
        ctx.globalAlpha = spAlpha;
        for (const [sx, sy, sr] of [
          [bx + 24, by + 26, 4.5],
          [bx + boxW - 26, by + boxH - 22, 4],
          [bx + 32, by + boxH - 24, 3],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    });

    // Animated central connector badge between 2 comparison boxes (e.g. 'VS' or '→')
    if (count === 2 && options.connectorLabel) {
      const connX = CANVAS_WIDTH / 2;
      const connY = contentY + boxH / 2;
      const connScale = tAnim > 0 ? 1 + Math.sin(tAnim * 5.2) * 0.08 : 1;
      ctx.save();
      ctx.translate(connX, connY);
      ctx.scale(connScale, connScale);
      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 19, fontFam);
      ctx.fillText(options.connectorLabel, 0, 1);
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawWarningPillBanner(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  fontFamily: CanvasFontFamily = 'sans'
): void {
  ctx.save();
  ctx.font = getCanvasFont(800, 23, fontFamily);
  const w = Math.max(360, ctx.measureText(text).width + 92);
  const h = 54;
  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 27);
  ctx.fill();
  ctx.stroke();

  drawVectorIcon(ctx, 'warning', cx - w / 2 + 34, cy, 24, '#FFFFFF');

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx + 14, cy + 1);
  ctx.restore();
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  isCircular = false,
  fontFamily: CanvasFontFamily = 'sans'
): void {
  ctx.save();
  ctx.font = getCanvasFont(800, isCircular ? 30 : 24, fontFamily);
  const w = isCircular ? 66 : Math.max(150, ctx.measureText(text).width + 46);
  const h = isCircular ? 66 : 54;
  const x = cx - w / 2;
  const y = cy - h / 2;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (isCircular) {
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  } else {
    ctx.roundRect(x, y, w, h, 24);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isCircular ? VET_NOT_PALETTE.gold : VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

export function drawFloatingHearts(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  timeSec: number
): void {
  for (let i = 0; i < 3; i++) {
    const phase = (timeSec * 0.7 + i * 0.33) % 1;
    const hy = baseY - phase * 110;
    const hx = x + Math.sin(phase * 6 + i) * 14;
    const alpha = Math.sin(phase * Math.PI);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    drawVectorIcon(ctx, 'heart', hx, hy, 26 - i * 3, '#FB7185');
    ctx.restore();
  }
}

export function drawClinicalClosingBand(
  ctx: CanvasRenderingContext2D,
  bullets: string[] = [
    'Belirtiler sertleşir veya sıklaşırsa',
    'İştahsızlık, halsizlik veya ağrı şüphesi varsa',
  ],
  cardBackground: 'paper' | 'soft' | 'outlined' = 'paper',
  typography?: CardTypographyOptions,
  titleOverride?: string
): void {
  // Top clinical card ("NE ZAMAN VETERİNER?" or custom clinical title)
  const cardX = 110;
  const cardY = 215;
  const cardW = CANVAS_WIDTH - 220;
  const cardH = 225;
  const fontFam = typography?.fontFamily ?? 'sans';
  const scale = Math.min(1.15, Math.max(0.85, (typography?.fontScalePct ?? 100) / 100));

  ctx.save();
  ctx.fillStyle = cardBackground === 'soft' ? 'rgba(255, 250, 238, 0.94)' : '#FFFFFF';
  ctx.strokeStyle = cardBackground === 'soft' ? 'rgba(11, 47, 58, 0.25)' : VET_NOT_PALETTE.ink;
  ctx.lineWidth = cardBackground === 'outlined' ? 5.5 : cardBackground === 'soft' ? 2 : 3.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  // Red medical cross badge on left
  ctx.fillStyle = VET_NOT_PALETTE.redDeep;
  ctx.beginPath();
  ctx.roundRect(cardX + 36, cardY + 46, 92, 92, 18);
  ctx.fill();
  ctx.stroke();
  drawVectorIcon(ctx, 'medicalCross', cardX + 82, cardY + 92, 56, '#FFFFFF');

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 30 * scale, fontFam);
  ctx.fillText(
    formatCardLabel(titleOverride || 'NE ZAMAN VETERİNER?', typography?.caseMode),
    cardX + 154,
    cardY + 58,
    cardW - 180
  );

  ctx.font = getCanvasFont(600, 22 * scale, fontFam);
  ctx.fillStyle = '#334155';
  bullets.slice(0, 2).forEach((b, idx) => {
    ctx.fillText(`• ${b}`, cardX + 154, cardY + 105 + idx * 36, cardW - 180);
  });

  ctx.fillStyle = VET_NOT_PALETTE.teal;
  ctx.font = getCanvasFont(700, 20 * scale, fontFam);
  ctx.fillText('Altta yatan rahatsızlık muayene edilmelidir.', cardX + 154, cardY + 186);

  // Bottom white disclaimer pill (matching video 1 & 2 bottom bar)
  const botW = 790;
  const botH = 68;
  const botX = (CANVAS_WIDTH - botW) / 2;
  const botY = CANVAS_HEIGHT - 168;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(botX, botY, botW, botH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(600, 22 * scale, fontFam);
  ctx.fillText(
    'Genel bilgilendirme amaçlıdır; tıbbi tanı ve tedavi yerine geçmez.',
    CANVAS_WIDTH / 2,
    botY + botH / 2 + 1
  );
  ctx.restore();
}

/**
 * Prototype Small Room Props (back layer rendered behind characters)
 */
export function drawRoomPropBack(
  ctx: CanvasRenderingContext2D,
  prop: RoomPropType,
  animTime = 0
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (prop) {
    case 'deskKeyboard': {
      // Compact warm oak work desk with open laptop & keyboard on right side of rug
      const dx = 455;
      const dy = 1110;
      const dw = 385;

      // Ground shadow
      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(dx + dw / 2, 1296, 195, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Desk legs
      ctx.fillStyle = '#8B5E3C';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      for (const lx of [dx + 22, dx + dw - 44]) {
        ctx.fillRect(lx, dy + 22, 22, 160);
        ctx.strokeRect(lx, dy + 22, 22, 160);
      }

      // Desk top
      ctx.fillStyle = '#C98E5B';
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, 28, 8);
      ctx.fill();
      ctx.stroke();

      // Open Laptop Screen (tilted back on left half of desk) + Keyboard base
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(dx + 34, dy - 102, 180, 102, 10);
      ctx.fill();
      ctx.stroke();

      // Screen glow inside laptop
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.roundRect(dx + 44, dy - 92, 160, 82, 6);
      ctx.fill();
      ctx.fillStyle = '#99F6E4';
      ctx.fillRect(dx + 58, dy - 72, 90, 10);
      ctx.fillRect(dx + 58, dy - 52, 124, 10);
      ctx.fillRect(dx + 58, dy - 32, 62, 10);

      // Keyboard deck extending under cat's paws
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(dx + 24, dy - 14, 212, 14, 4);
      ctx.fill();
      ctx.stroke();

      // Little warm rising heat wisps above laptop
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 3; i++) {
        const wx = dx + 82 + i * 44;
        const wyShift = ((animTime * 28 + i * 16) % 36);
        const alpha = 1 - wyShift / 36;
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.beginPath();
        ctx.moveTo(wx, dy - 110 - wyShift);
        ctx.quadraticCurveTo(wx + 8, dy - 122 - wyShift, wx - 4, dy - 134 - wyShift);
        ctx.stroke();
        ctx.restore();
      }

      // Small teal coffee mug on far right edge of desk
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(dx + 332, dy - 42, 32, 42, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cardboardBox': {
      // Back interior & open back flaps of cardboard box (cat sits inside!)
      const bx = 390;
      const by = 1135;
      const bw = 300;
      const bh = 152;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(bx + bw / 2, by + bh + 6, 165, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark brown box interior
      ctx.fillStyle = '#9C6635';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      // Back top open flap
      ctx.fillStyle = '#E6B17E';
      ctx.beginPath();
      ctx.moveTo(bx + 6, by);
      ctx.lineTo(bx + 26, by - 36);
      ctx.lineTo(bx + bw - 26, by - 36);
      ctx.lineTo(bx + bw - 6, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'scratchPost': {
      // Sisal-rope scratching post on the right side of the rug (below window)
      const px = 770;
      const baseY = 1288;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(px, baseY + 6, 98, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Plush teal base platform
      ctx.fillStyle = VET_NOT_PALETTE.teal;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(px - 88, baseY - 28, 176, 30, 12);
      ctx.fill();
      ctx.stroke();

      // Sisal cylinder post
      ctx.fillStyle = '#E7C697';
      ctx.beginPath();
      ctx.roundRect(px - 24, baseY - 255, 48, 228, 8);
      ctx.fill();
      ctx.stroke();

      // Sisal diagonal rope stripes
      ctx.strokeStyle = '#B8874F';
      ctx.lineWidth = 3;
      for (let ry = baseY - 240; ry < baseY - 38; ry += 18) {
        ctx.beginPath();
        ctx.moveTo(px - 21, ry + 6);
        ctx.lineTo(px + 21, ry - 4);
        ctx.stroke();
      }

      // Top perch cap
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(px - 56, baseY - 280, 112, 26, 10);
      ctx.fill();
      ctx.stroke();

      // Dangling toy pom-pom gently swinging
      const swing = Math.sin(animTime * 4) * 10;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 42, baseY - 254);
      ctx.lineTo(px - 42 + swing, baseY - 196);
      ctx.stroke();
      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.arc(px - 42 + swing, baseY - 186, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'ajarDoor': {
      // Slightly open wooden interior door on the left wall
      const doorX = 185;
      const doorY = 630;
      const doorW = 205;
      const doorH = 585;

      // White door casing
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(doorX - 14, doorY - 14, doorW + 28, doorH + 14, [10, 10, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Dark hallway interior gap on right edge (the ajar crack!)
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(doorX, doorY, doorW, doorH);

      // Subtle warm light beam peeking through the crack
      const glowAlpha = 0.25 + Math.sin(animTime * 3) * 0.06;
      ctx.fillStyle = `rgba(254, 240, 138, ${glowAlpha})`;
      ctx.beginPath();
      ctx.moveTo(doorX + doorW - 44, doorY);
      ctx.lineTo(doorX + doorW, doorY);
      ctx.lineTo(doorX + doorW, doorY + doorH);
      ctx.lineTo(doorX + doorW - 44, doorY + doorH);
      ctx.closePath();
      ctx.fill();

      // Angled wooden door panel swung slightly open
      ctx.fillStyle = '#E5BA85';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(doorX, doorY);
      ctx.lineTo(doorX + doorW - 44, doorY + 18);
      ctx.lineTo(doorX + doorW - 44, doorY + doorH - 6);
      ctx.lineTo(doorX, doorY + doorH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Recessed panel details + brass handle
      ctx.strokeStyle = '#B98348';
      ctx.lineWidth = 3;
      ctx.strokeRect(doorX + 24, doorY + 52, doorW - 92, 200);
      ctx.strokeRect(doorX + 24, doorY + 295, doorW - 92, 225);

      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(doorX + doorW - 62, doorY + doorH * 0.53, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'winterCatHouse': {
      // Insulated cozy winter cat shelter on the right side of the rug
      const hx = 635;
      const baseY = 1292;
      const hw = 250;
      const hh = 152;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(hx + hw / 2, baseY + 6, 145, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Insulated cream foam/cardboard body
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(hx, baseY - hh, hw, hh, 14);
      ctx.fill();
      ctx.stroke();

      // Pitched insulated teal waterproof roof
      ctx.fillStyle = VET_NOT_PALETTE.teal;
      ctx.beginPath();
      ctx.moveTo(hx - 22, baseY - hh + 8);
      ctx.lineTo(hx + hw / 2, baseY - hh - 74);
      ctx.lineTo(hx + hw + 22, baseY - hh + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Frost / waterproof roof edge trim
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hx - 16, baseY - hh + 4);
      ctx.lineTo(hx + hw / 2, baseY - hh - 68);
      ctx.lineTo(hx + hw + 16, baseY - hh + 4);
      ctx.stroke();

      // Cozy dark circular cat doorway + warm golden straw bed peeking at threshold
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(hx + hw / 2 - 48, baseY - 96, 96, 96, [48, 48, 8, 8]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.beginPath();
      ctx.roundRect(hx + hw / 2 - 38, baseY - 18, 76, 14, 6);
      ctx.fill();

      // Warm heart emblem on gable
      drawVectorIcon(ctx, 'heart', hx + hw / 2, baseY - hh - 26, 26, '#FB7185', animTime);
      break;
    }

    case 'carrierBag': {
      // Ventilated rigid pet carrier on right side of rug
      const cx = 740;
      const baseY = 1290;
      const cw = 260;
      const ch = 170;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, 148, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Top carry handle
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(cx - 46, baseY - ch - 26, 92, 34, 14);
      ctx.stroke();
      ctx.strokeStyle = VET_NOT_PALETTE.teal;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Lower cream base shell
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, baseY - ch * 0.48, cw, ch * 0.48, [6, 6, 22, 22]);
      ctx.fill();
      ctx.stroke();

      // Upper teal dome shell
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, baseY - ch, cw, ch * 0.56, [34, 34, 8, 8]);
      ctx.fill();
      ctx.stroke();

      // Center seam band
      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.fillRect(cx - cw / 2 + 4, baseY - ch * 0.52, cw - 8, 14);
      ctx.strokeRect(cx - cw / 2 + 4, baseY - ch * 0.52, cw - 8, 14);

      // Front grilled carrier door (left-facing side)
      const dx = cx - cw / 2 + 24;
      const dy = baseY - ch + 26;
      const dw = 106;
      const dh = 122;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 16);
      ctx.fill();
      ctx.stroke();

      // Metal grid bars inside door
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3.5;
      for (let gx = dx + 22; gx < dx + dw - 10; gx += 20) {
        ctx.beginPath();
        ctx.moveTo(gx, dy + 8);
        ctx.lineTo(gx, dy + dh - 8);
        ctx.stroke();
      }
      for (let gy = dy + 32; gy < dy + dh - 14; gy += 30) {
        ctx.beginPath();
        ctx.moveTo(dx + 8, gy);
        ctx.lineTo(dx + dw - 8, gy);
        ctx.stroke();
      }

      // Side air vent slots on right half
      ctx.fillStyle = '#0F766E';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.roundRect(cx + 24 + i * 22, baseY - ch + 34, 12, 42, 6);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'litterBox': {
      // Clean pastel teal/blue litter tray with sandy litter and scoop on right side
      const lx = 745;
      const baseY = 1292;
      const lw = 250;
      const lh = 96;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(lx, baseY + 6, 145, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner warm sand mound
      ctx.fillStyle = '#FDE68A';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(lx, baseY - lh + 18, lw * 0.44, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle litter granules
      ctx.fillStyle = '#B45309';
      for (const [gx, gy] of [
        [-48, -82], [-18, -86], [22, -80], [52, -84], [-6, -74], [38, -72],
      ]) {
        ctx.beginPath();
        ctx.arc(lx + gx, baseY + gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer high-back tray
      ctx.fillStyle = '#60A5FA';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(lx - lw / 2, baseY - lh);
      ctx.lineTo(lx - lw / 2 + 18, baseY);
      ctx.lineTo(lx + lw / 2 - 18, baseY);
      ctx.lineTo(lx + lw / 2, baseY - lh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White snap-on top rim
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(lx - lw / 2 - 8, baseY - lh - 12, lw + 16, 22, 11);
      ctx.fill();
      ctx.stroke();

      // Hanging teal litter scoop on right rim
      ctx.save();
      ctx.translate(lx + lw / 2 + 14, baseY - lh + 12);
      ctx.rotate(0.18);
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-6, -34, 12, 46, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-18, 8, 36, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'foodWaterBowls': {
      // Spaced-apart food bowl (left) & water bowl (right) showing healthy distance
      const baseY = 1288;
      const foodX = 335;
      const waterX = 770;

      // Dashed spacing guide line between bowls on the rug
      ctx.save();
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(foodX + 90, baseY - 22);
      ctx.lineTo(waterX - 90, baseY - 22);
      ctx.stroke();
      ctx.restore();

      // Left Food Bowl (gold/coral ceramic + kibble)
      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(foodX, baseY + 6, 86, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(foodX, baseY - 40, 56, 18, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(foodX - 72, baseY - 40);
      ctx.lineTo(foodX - 82, baseY);
      ctx.lineTo(foodX + 82, baseY);
      ctx.lineTo(foodX + 72, baseY - 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right Water Bowl (sky blue ceramic + animated water ripple)
      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(waterX, baseY + 6, 86, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7DD3FC';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(waterX - 72, baseY - 40);
      ctx.lineTo(waterX - 82, baseY);
      ctx.lineTo(waterX + 82, baseY);
      ctx.lineTo(waterX + 72, baseY - 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(waterX, baseY - 40, 68, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const dropBob = Math.sin(animTime * 4) * 4;
      drawVectorIcon(ctx, 'droplet', waterX, baseY - 78 + dropBob, 28, '#38BDF8', animTime);
      break;
    }

    case 'featherWand': {
      // Angled wooden cat wand + curved string + colorful swaying feather lure near cat
      const rodStartX = 910;
      const rodStartY = 1210;
      const tipX = 685;
      const tipY = 935 + Math.sin(animTime * 3.8) * 10;

      // Rod handle
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(rodStartX, rodStartY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = '#C98E5B';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Swaying elastic string
      const lureX = 625 + Math.sin(animTime * 4.8) * 26;
      const lureY = 1105 + Math.cos(animTime * 4.2) * 14;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(tipX - 48, tipY + 85, lureX, lureY);
      ctx.stroke();

      // Colorful 3-feather lure at string end
      ctx.save();
      ctx.translate(lureX, lureY);
      ctx.rotate(Math.sin(animTime * 5) * 0.25);
      for (const [ang, col] of [
        [-0.45, '#FB7185'],
        [0, VET_NOT_PALETTE.gold],
        [0.45, '#38BDF8'],
      ] as Array<[number, string]>) {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 26, 9, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Small brass bell connector
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'adoptionPrepSet': {
      // Left litter box + right carrier bag framed together beside cat
      const baseY = 1290;
      const lx = 310;
      const lw = 190;
      const lh = 78;

      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(lx, baseY + 6, 110, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FDE68A';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(lx, baseY - lh + 14, lw * 0.42, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#60A5FA';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx - lw / 2, baseY - lh);
      ctx.lineTo(lx - lw / 2 + 14, baseY);
      ctx.lineTo(lx + lw / 2 - 14, baseY);
      ctx.lineTo(lx + lw / 2, baseY - lh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(lx - lw / 2 - 6, baseY - lh - 10, lw + 12, 18, 9);
      ctx.fill();
      ctx.stroke();

      // Right carrier bag
      const cx = 775;
      const cw = 220;
      const ch = 148;
      ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, 126, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.roundRect(cx - 38, baseY - ch - 22, 76, 28, 12);
      ctx.stroke();
      ctx.strokeStyle = VET_NOT_PALETTE.teal;
      ctx.lineWidth = 4.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, baseY - ch * 0.48, cw, ch * 0.48, [6, 6, 18, 18]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, baseY - ch, cw, ch * 0.56, [28, 28, 8, 8]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.gold;
      ctx.fillRect(cx - cw / 2 + 4, baseY - ch * 0.52, cw - 8, 12);
      ctx.strokeRect(cx - cw / 2 + 4, baseY - ch * 0.52, cw - 8, 12);

      const dx = cx - cw / 2 + 20;
      const dy = baseY - ch + 22;
      const dw = 92;
      const dh = 104;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 14);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      for (let gx = dx + 18; gx < dx + dw - 8; gx += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, dy + 8);
        ctx.lineTo(gx, dy + dh - 8);
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Compact checklist progress slots row on the upper-left wall (next to arched window, zero overlap)
 */
export function drawProgressSlotsRow(
  ctx: CanvasRenderingContext2D,
  current: number,
  total: number,
  animTime = 0,
  typography?: CardTypographyOptions
): void {
  if (total <= 0) return;
  const fontFam = typography?.fontFamily ?? 'sans';
  const startX = 64;
  const rowY = 612;
  const boxSize = 56;
  const gap = 14;

  ctx.save();
  // Compact backing pill behind checklist slots for crisp legibility
  const panelW = total * boxSize + (total - 1) * gap + 166;
  const panelH = 74;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(startX, rowY, panelW, panelH, 20);
  ctx.fill();
  ctx.stroke();

  // Left step label
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 20, fontFam);
  ctx.fillText(current === 0 ? `${total} ŞART` : `${current}/${total} HAZIR`, startX + 18, rowY + panelH / 2 + 1);

  const slotsOriginX = startX + 144;
  for (let i = 1; i <= total; i++) {
    const sx = slotsOriginX + (i - 1) * (boxSize + gap);
    const sy = rowY + (panelH - boxSize) / 2;
    const isCompleted = i < current;
    const isActive = i === current;

    ctx.save();
    if (isActive && animTime > 0) {
      const pop = 1 + Math.sin(animTime * 6) * 0.04;
      ctx.translate(sx + boxSize / 2, sy + boxSize / 2);
      ctx.scale(pop, pop);
      ctx.translate(-(sx + boxSize / 2), -(sy + boxSize / 2));
    }

    if (isCompleted) {
      ctx.fillStyle = VET_NOT_PALETTE.tealMid;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(sx, sy, boxSize, boxSize, 14);
      ctx.fill();
      ctx.stroke();

      // White checkmark
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + 15, sy + 29);
      ctx.lineTo(sx + 24, sy + 38);
      ctx.lineTo(sx + 41, sy + 19);
      ctx.stroke();
    } else if (isActive) {
      ctx.fillStyle = VET_NOT_PALETTE.goldBright;
      ctx.strokeStyle = VET_NOT_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(sx, sy, boxSize, boxSize, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(900, 24, fontFam);
      ctx.fillText(String(i), sx + boxSize / 2, sy + boxSize / 2 + 1);
    } else {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.roundRect(sx, sy, boxSize, boxSize, 14);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = getCanvasFont(800, 22, fontFam);
      ctx.fillText(String(i), sx + boxSize / 2, sy + boxSize / 2 + 1);
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Prototype Small Room Props (foreground overlay rendered in front of cat when cat sits INSIDE cardboard box)
 */
export function drawRoomPropFront(
  ctx: CanvasRenderingContext2D,
  prop: RoomPropType
): void {
  if (prop !== 'cardboardBox') return;

  const bx = 390;
  const by = 1175;
  const bw = 300;
  const bh = 122;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Front kraft cardboard wall covering lower paws of cat inside the box
  ctx.fillStyle = '#D99B66';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, [4, 4, 14, 14]);
  ctx.fill();
  ctx.stroke();

  // Front folded flap + shipping tape strip
  ctx.fillStyle = '#E8B484';
  ctx.beginPath();
  ctx.roundRect(bx + 14, by + 4, bw - 28, 28, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(bx + bw / 2 - 44, by + 46, 88, 26);
  ctx.strokeRect(bx + bw / 2 - 44, by + 46, 88, 26);

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 17, 'sans');
  ctx.fillText('KUTU', bx + bw / 2, by + 59);

  ctx.restore();
}

/**
 * Prototype Choice-Driven Comment CTA Closing Card (only active on prototype CTA scenes)
 */
export function drawCtaCommentClosingBand(
  ctx: CanvasRenderingContext2D,
  options: {
    question: string;
    optionA: string;
    optionB: string;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
    isDog?: boolean;
    footerText?: string;
  }
): void {
  drawVideoInfoCard(ctx, {
    pillText: 'YORUMDA SEÇİMİNİ PAYLAŞ!',
    pillColor: VET_NOT_PALETTE.teal,
    headline: options.question,
    connectorLabel: '?',
    animTime: options.animTime,
    cardBackground: options.cardBackground,
    typography: options.typography,
    boxes: [
      {
        badgeText: '1',
        title: options.optionA,
        subtitle: 'Yorumlara "1" yaz',
        tintColor: '#FFFBEB',
        tintBottomColor: '#FEF3C7',
        borderColor: '#FCD34D',
        highlight: Math.floor(options.animTime * 1.1) % 2 === 0,
        highlightColor: VET_NOT_PALETTE.gold,
      },
      {
        badgeText: '2',
        title: options.optionB,
        subtitle: 'Yorumlara "2" yaz',
        tintColor: '#ECFDF5',
        tintBottomColor: '#CCFBF1',
        borderColor: '#5EEAD4',
        highlight: Math.floor(options.animTime * 1.1) % 2 === 1,
        highlightColor: VET_NOT_PALETTE.tealMid,
      },
    ],
  });

  // Animated bottom CTA pill encouraging viewers to comment
  const fontFam = options.typography?.fontFamily ?? 'sans';
  const pulse = 1 + Math.sin(options.animTime * 4.5) * 0.025;
  const botW = 740;
  const botH = 66;
  const botY = CANVAS_HEIGHT - 168;
  const bottomPrompt =
    options.footerText ??
    (options.isDog
      ? 'SENİN DOSTUNDA HANGİSİ? YORUMLARA 1 VEYA 2 YAZ!'
      : 'SENİN KEDİN HANGİSİ? YORUMLARA 1 VEYA 2 YAZ!');

  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, botY + botH / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-botW / 2, -botH / 2, botW, botH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 24, fontFam);
  ctx.fillText(bottomPrompt, 0, 1, botW - 36);
  ctx.restore();
}

function drawPrototypeCardShell(
  ctx: CanvasRenderingContext2D,
  pillText: string,
  pillColor: string,
  cardH: number,
  animTime: number,
  cardBackground: 'paper' | 'soft' | 'outlined' = 'paper',
  typography?: CardTypographyOptions
): { cardX: number; cardY: number; cardW: number; contentY: number; fontFam: CanvasFontFamily; scale: number } {
  const cardX = 56;
  const cardY = 205;
  const cardW = CANVAS_WIDTH - 112;
  const styleMode = cardBackground ?? typography?.cardBackground ?? 'paper';
  const fontFam = typography?.fontFamily ?? 'sans';
  const scale = Math.min(1.2, Math.max(0.8, (typography?.fontScalePct ?? 100) / 100));
  const pillDisplay = formatCardLabel(pillText, typography?.caseMode);

  // Drop shadow (static outer container)
  ctx.fillStyle = styleMode === 'outlined' ? 'rgba(11, 47, 58, 0.22)' : 'rgba(11, 47, 58, 0.12)';
  ctx.beginPath();
  ctx.roundRect(cardX + (styleMode === 'outlined' ? 7 : 4), cardY + (styleMode === 'outlined' ? 10 : 8), cardW, cardH, 26);
  ctx.fill();

  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  if (styleMode === 'soft') {
    panelGrad.addColorStop(0, 'rgba(255, 252, 242, 0.96)');
    panelGrad.addColorStop(1, 'rgba(255, 248, 232, 0.92)');
  } else {
    panelGrad.addColorStop(0, '#FFFFFF');
    panelGrad.addColorStop(1, '#F8FAFC');
  }
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = styleMode === 'soft' ? 'rgba(11, 47, 58, 0.25)' : VET_NOT_PALETTE.ink;
  ctx.lineWidth = styleMode === 'outlined' ? 5.5 : styleMode === 'soft' ? 2.5 : 3.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 26);
  ctx.fill();
  ctx.stroke();

  // Top tint bar
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX + 3, cardY + 3, cardW - 6, cardH - 6, 23);
  ctx.clip();
  ctx.fillStyle = pillColor;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(cardX, cardY, cardW, 12);
  ctx.restore();

  // Animated top pill
  ctx.font = getCanvasFont(800, 24 * scale, fontFam);
  const pillW = Math.min(cardW - 80, Math.max(360, ctx.measureText(pillDisplay).width + 88));
  const pillH = 54;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  const pillY = cardY + 22;

  ctx.save();
  if (animTime > 0) {
    const pillScale = 1 + Math.sin(animTime * 4.2) * 0.016;
    ctx.translate(CANVAS_WIDTH / 2, pillY + pillH / 2);
    ctx.scale(pillScale, pillScale);
    ctx.translate(-CANVAS_WIDTH / 2, -(pillY + pillH / 2));
  }

  ctx.fillStyle = pillColor;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 27);
  ctx.fill();

  if (animTime > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 27);
    ctx.clip();
    const shinePos = ((animTime * 0.55) % 1.6) - 0.3;
    const sx = pillX + shinePos * pillW;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(sx, pillY);
    ctx.lineTo(sx + 46, pillY);
    ctx.lineTo(sx + 18, pillY + pillH);
    ctx.lineTo(sx - 28, pillY + pillH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 27);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(800, 24 * scale, fontFam);
  ctx.fillText(pillDisplay, CANVAS_WIDTH / 2, pillY + pillH / 2 + 1, pillW - 36);
  ctx.restore();

  return { cardX, cardY, cardW, contentY: pillY + pillH + 22, fontFam, scale };
}

/**
 * Prototype 2: Single Question = Single Sharp Mechanism Card
 */
export function drawSingleMechanismCard(
  ctx: CanvasRenderingContext2D,
  options: {
    pillText: string;
    questionHeadline: string;
    mechanismTitle: string;
    mechanismDetail: string;
    icon: VetNotVectorIcon;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    options.pillText,
    VET_NOT_PALETTE.ink,
    378,
    options.animTime,
    options.cardBackground,
    options.typography
  );
  const caseMode = options.typography?.caseMode;

  // Crisp centered single question
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 34 * scale, fontFam);
  ctx.fillText(formatCardLabel(options.questionHeadline, caseMode), CANVAS_WIDTH / 2, contentY + 16, cardW - 80);

  // Single bright focal mechanism card inside
  const bx = cardX + 42;
  const by = contentY + 52;
  const bw = cardW - 84;
  const bh = 204;
  const pulse = 1 + Math.sin(options.animTime * 4.2) * 0.015;

  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, by + bh / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-CANVAS_WIDTH / 2, -(by + bh / 2));

  const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = grad;
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 20);
  ctx.fill();
  ctx.stroke();

  // Left circular icon badge
  ctx.fillStyle = VET_NOT_PALETTE.teal;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(bx + 94, by + bh / 2, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawVectorIcon(ctx, options.icon, bx + 94, by + bh / 2, 56, VET_NOT_PALETTE.goldBright, options.animTime);

  // Single mechanism title + sharp scientific note
  ctx.fillStyle = VET_NOT_PALETTE.teal;
  ctx.textAlign = 'left';
  ctx.font = getCanvasFont(800, 18 * scale, fontFam);
  ctx.fillText('BİLİMSEL MEKANİZMA', bx + 174, by + 54);

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.font = getCanvasFont(900, 34 * scale, fontFam);
  ctx.fillText(formatCardLabel(options.mechanismTitle, caseMode), bx + 174, by + 102, bw - 204);

  ctx.fillStyle = '#334155';
  ctx.font = getCanvasFont(600, 22 * scale, fontFam);
  ctx.fillText(options.mechanismDetail, bx + 174, by + 150, bw - 204);

  ctx.restore();
  ctx.restore();
}

/**
 * Prototype 2 Diagram 1: Cat-to-Human Age Calculation Table Card
 */
export function drawAgeTableCard(
  ctx: CanvasRenderingContext2D,
  options: {
    progress: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    'YAŞ HESAPLAMA TABLOSU',
    VET_NOT_PALETTE.teal,
    392,
    options.animTime,
    options.cardBackground,
    options.typography
  );

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 33 * scale, fontFam);
  ctx.fillText('Kedin İnsan Yaşıyla Kaç Yaşında?', CANVAS_WIDTH / 2, contentY + 14, cardW - 72);

  const rows = [
    { cat: '1 YIL', human: '15 YAŞ', note: 'Hızlı Gelişim' },
    { cat: '2 YIL', human: '24 YAŞ', note: 'Genç Yetişkin' },
    { cat: '5 YIL', human: '36 YAŞ', note: '+4 / Yıl' },
    { cat: '10 YIL', human: '56 YAŞ', note: 'Olgun Dönem' },
  ];

  const activeIdx = Math.min(3, Math.floor(options.progress * 4));
  const gx = cardX + 34;
  const gw = cardW - 68;
  const gap = 14;
  const colW = (gw - gap * 3) / 4;
  const colY = contentY + 46;
  const colH = 186;

  rows.forEach((row, idx) => {
    const x = gx + idx * (colW + gap);
    const isActive = idx === activeIdx;
    const midX = x + colW / 2;
    const midY = colY + colH / 2;
    const colScale = isActive ? 1 + Math.sin(options.animTime * 5) * 0.025 : 1;

    ctx.save();
    ctx.translate(midX, midY);
    ctx.scale(colScale, colScale);
    ctx.translate(-midX, -midY);

    ctx.fillStyle = isActive ? '#ECFDF5' : '#F8FAFC';
    ctx.strokeStyle = isActive ? VET_NOT_PALETTE.tealMid : '#CBD5E1';
    ctx.lineWidth = isActive ? 4 : 2.5;
    ctx.beginPath();
    ctx.roundRect(x, colY, colW, colH, 16);
    ctx.fill();
    ctx.stroke();

    // Top cat age pill
    ctx.fillStyle = isActive ? VET_NOT_PALETTE.teal : '#334155';
    ctx.beginPath();
    ctx.roundRect(x + 14, colY + 14, colW - 28, 36, 10);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = getCanvasFont(800, 19 * scale, fontFam);
    ctx.fillText(row.cat, midX, colY + 33);

    // Big human age equivalent
    ctx.fillStyle = isActive ? VET_NOT_PALETTE.teal : VET_NOT_PALETTE.ink;
    ctx.font = getCanvasFont(900, 32 * scale, fontFam);
    ctx.fillText(row.human, midX, colY + 104, colW - 18);

    // Subtle divider & stage note
    ctx.fillStyle = '#475569';
    ctx.font = getCanvasFont(600, 16 * scale, fontFam);
    ctx.fillText(row.note, midX, colY + 154, colW - 18);

    ctx.restore();
  });

  // Formula strip at bottom of card
  const fy = colY + colH + 14;
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(gx, fy, gw, 42, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(800, 18 * scale, fontFam);
  ctx.fillText('FORMÜL: İLK 2 YIL = 24 YAŞ · SONRASI HER YIL +4 İNSAN YAŞI', CANVAS_WIDTH / 2, fy + 22, gw - 24);

  ctx.restore();
}

/**
 * Prototype 2 Diagram 2: 3-Step Paw Preference Test Card
 */
export function drawPawTest3StepCard(
  ctx: CanvasRenderingContext2D,
  options: {
    progress: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    '3 ADIMLI PATİ TESTİ',
    VET_NOT_PALETTE.gold,
    388,
    options.animTime,
    options.cardBackground,
    options.typography
  );

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 33 * scale, fontFam);
  ctx.fillText('Kedin Sağlak mı, Solak mı?', CANVAS_WIDTH / 2, contentY + 14, cardW - 72);

  const steps = [
    { num: '1', title: 'ÖDÜL KOY', detail: 'Bardağa ödül koy', icon: 'home' as VetNotVectorIcon, color: VET_NOT_PALETTE.tealMid, bg: '#F0FDFA' },
    { num: '2', title: 'İLK PATİ', detail: 'Sağ mı sol mu izle', icon: 'paw' as VetNotVectorIcon, color: VET_NOT_PALETTE.gold, bg: '#FFFBEB' },
    { num: '3', title: '5 KEZ SAY', detail: '%70+ = Baskın pati', icon: 'check' as VetNotVectorIcon, color: '#0F766E', bg: '#ECFDF5' },
  ];

  const activeIdx = options.progress < 0.34 ? 0 : options.progress < 0.67 ? 1 : 2;
  const gx = cardX + 34;
  const gw = cardW - 68;
  const gap = 28;
  const boxW = (gw - gap * 2) / 3;
  const by = contentY + 48;
  const bh = 224;

  steps.forEach((st, idx) => {
    const x = gx + idx * (boxW + gap);
    const isActive = idx === activeIdx;
    const midX = x + boxW / 2;
    const midY = by + bh / 2;
    const sc = isActive ? 1 + Math.sin(options.animTime * 5) * 0.022 : 1;

    ctx.save();
    ctx.translate(midX, midY);
    ctx.scale(sc, sc);
    ctx.translate(-midX, -midY);

    ctx.fillStyle = isActive ? st.bg : '#F8FAFC';
    ctx.strokeStyle = isActive ? st.color : '#CBD5E1';
    ctx.lineWidth = isActive ? 4.2 : 2.5;
    ctx.beginPath();
    ctx.roundRect(x, by, boxW, bh, 18);
    ctx.fill();
    ctx.stroke();

    // Top-left numbered circle badge
    ctx.fillStyle = isActive ? st.color : '#94A3B8';
    ctx.beginPath();
    ctx.arc(x + 28, by + 28, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = getCanvasFont(900, 18, fontFam);
    ctx.fillText(st.num, x + 28, by + 29);

    drawVectorIcon(ctx, st.icon, midX, by + 84, 54, st.color, isActive ? options.animTime : 0);

    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.font = getCanvasFont(900, 23 * scale, fontFam);
    ctx.fillText(st.title, midX, by + 148, boxW - 22);

    ctx.fillStyle = '#334155';
    ctx.font = getCanvasFont(600, 17 * scale, fontFam);
    ctx.fillText(st.detail, midX, by + 184, boxW - 20);

    ctx.restore();

    // Connector arrow between steps
    if (idx < 2) {
      const ax = x + boxW + gap / 2;
      const ay = by + bh / 2;
      ctx.fillStyle = VET_NOT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.font = getCanvasFont(900, 24, fontFam);
      ctx.fillText('→', ax, ay);
    }
  });

  ctx.restore();
}

/**
 * Prototype 2 Diagram 3: Genetics / Coat Color Percentage Split Bar Card
 */
export function drawGeneticsRatioCard(
  ctx: CanvasRenderingContext2D,
  options: {
    localTime: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    'GENETİK · RENK DAĞILIMI',
    '#EC4899',
    388,
    options.animTime,
    options.cardBackground,
    options.typography
  );

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 33 * scale, fontFam);
  ctx.fillText('Üç Renkli (Calico) Kedi Sırrı', CANVAS_WIDTH / 2, contentY + 14, cardW - 72);

  // Smooth animated bar fill
  const fillT = smootherstep01(Math.min(1, options.localTime / 1.1));
  const femaleRatio = lerp(0.55, 0.96, fillT); // visually legible sliver on right for 0.1%

  const bx = cardX + 38;
  const bw = cardW - 76;
  const barY = contentY + 54;
  const barH = 62;

  // Bar background
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(bx, barY, bw, barH, 16);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, barY, bw, barH, 16);
  ctx.clip();

  // Left vibrant coral/pink bar (%99.9 Dişi)
  const leftW = bw * femaleRatio;
  const barGrad = ctx.createLinearGradient(bx, barY, bx + leftW, barY);
  barGrad.addColorStop(0, '#EC4899');
  barGrad.addColorStop(1, '#F43F5E');
  ctx.fillStyle = barGrad;
  ctx.fillRect(bx, barY, leftW, barH);

  // Right dark-gold rare XXY sliver (%0.1 Erkek)
  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.fillRect(bx + leftW, barY, bw - leftW, barH);
  ctx.restore();

  // Outer crisp stroke
  ctx.beginPath();
  ctx.roundRect(bx, barY, bw, barH, 16);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = getCanvasFont(900, 26 * scale, fontFam);
  ctx.fillText('%99.9 DİŞİ (XX KROMOZOMU)', bx + 22, barY + barH / 2 + 1);

  // Legend boxes underneath
  const legY = barY + barH + 22;
  const legH = 126;
  const gap = 20;
  const legW = (bw - gap) / 2;

  // Left legend box
  ctx.fillStyle = '#FDF2F8';
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(bx, legY, legW, legH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#BE185D';
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(900, 24 * scale, fontFam);
  ctx.fillText('%99.9 DİŞİ', bx + legW / 2, legY + 42);
  ctx.fillStyle = '#334155';
  ctx.font = getCanvasFont(600, 18 * scale, fontFam);
  ctx.fillText('Turuncu + siyah için 2 X gerekir', bx + legW / 2, legY + 84, legW - 24);

  // Right legend box
  const rx = bx + legW + gap;
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(rx, legY, legW, legH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.font = getCanvasFont(900, 24 * scale, fontFam);
  ctx.fillText('%0.1 ERKEK', rx + legW / 2, legY + 42);
  ctx.fillStyle = '#334155';
  ctx.font = getCanvasFont(600, 18 * scale, fontFam);
  ctx.fillText('Çok nadir XXY kromozom durumu', rx + legW / 2, legY + 84, legW - 24);

  ctx.restore();
}

/**
 * Prototype 2 Diagram 4: Cat Shelter Right vs Wrong Material Comparison Card
 */
export function drawShelterMaterialCard(
  ctx: CanvasRenderingContext2D,
  options: {
    progress: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  drawVideoInfoCard(ctx, {
    pillText: 'KEDİ EVİ MALZEME KIYASI',
    pillColor: VET_NOT_PALETTE.teal,
    headline: 'Kışın Hangisi Sıcak Tutar?',
    connectorLabel: 'VS',
    animTime: options.animTime,
    cardBackground: options.cardBackground,
    typography: options.typography,
    boxes: [
      {
        title: 'PAMUK / POLAR',
        subtitle: 'Nem çeker, soğutur',
        statusTag: 'YANLIŞ',
        icon: 'ban',
        iconColor: VET_NOT_PALETTE.red,
        tintColor: '#FFF1F2',
        tintBottomColor: '#FFE4E6',
        borderColor: '#FDA4AF',
        titleColor: '#9F1239',
        highlight: options.progress < 0.45,
        highlightColor: VET_NOT_PALETTE.red,
      },
      {
        title: 'KÖPÜK + SAMAN',
        subtitle: 'Kuru kalır, ısıyı tutar',
        statusTag: 'DOĞRU',
        icon: 'check',
        iconColor: VET_NOT_PALETTE.tealMid,
        tintColor: '#ECFDF5',
        tintBottomColor: '#CCFBF1',
        borderColor: '#5EEAD4',
        titleColor: '#0F766E',
        highlight: options.progress >= 0.45,
        highlightColor: VET_NOT_PALETTE.tealMid,
      },
    ],
  });
}

/**
 * Tabby Forehead "M" Mark Infographic Card
 */
export function drawTabbyForeheadMCard(
  ctx: CanvasRenderingContext2D,
  options: {
    progress: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    'EN BELİRGİN İŞARET',
    VET_NOT_PALETTE.teal,
    388,
    options.animTime,
    options.cardBackground,
    options.typography
  );

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 34 * scale, fontFam);
  ctx.fillText("Alnındaki 'M' Harfi Çizgisi", CANVAS_WIDTH / 2, contentY + 14, cardW - 72);

  // Left: Illustrated Tabby Forehead Close-up showing the iconic "M" stripes
  const gx = cardX + 38;
  const gy = contentY + 46;
  const gw = 290;
  const gh = 224;

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(gx, gy, gw, gh, 20);
  ctx.fill();
  ctx.stroke();

  const cx = gx + gw / 2;
  const cy = gy + gh / 2 + 12;

  // Cat head silhouette inside badge
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 4;
  // Ears
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 26, -42);
    ctx.lineTo(dir * 62, -78);
    ctx.lineTo(dir * 64, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Head circle
  ctx.beginPath();
  ctx.ellipse(0, 0, 68, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle happy eyes
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-26, 14, 6.5, 0, Math.PI * 2);
  ctx.arc(26, 14, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Glowing iconic "M" forehead marking
  const mPulse = 1 + Math.sin(options.animTime * 5) * 0.06;
  ctx.save();
  ctx.scale(mPulse, mPulse);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, -8);
  ctx.lineTo(-22, -36);
  ctx.lineTo(0, -14);
  ctx.lineTo(22, -36);
  ctx.lineTo(30, -8);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Right: Highlighted explanation box
  const rx = gx + gw + 22;
  const rw = cardW - 76 - gw - 22;
  const grad = ctx.createLinearGradient(rx, gy, rx, gy + gh);
  grad.addColorStop(0, '#ECFDF5');
  grad.addColorStop(1, '#CCFBF1');
  ctx.fillStyle = grad;
  ctx.strokeStyle = VET_NOT_PALETTE.tealMid;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(rx, gy, rw, gh, 20);
  ctx.fill();
  ctx.stroke();

  // Pill badge inside explanation
  ctx.fillStyle = VET_NOT_PALETTE.teal;
  ctx.beginPath();
  ctx.roundRect(rx + 28, gy + 28, 220, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(800, 17 * scale, fontFam);
  ctx.fillText('TABBY İMZASI', rx + 138, gy + 46);

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = getCanvasFont(900, 31 * scale, fontFam);
  ctx.fillText('ALINDAKİ "M" İŞARETİ', rx + 28, gy + 104, rw - 52);

  ctx.fillStyle = '#334155';
  ctx.font = getCanvasFont(600, 21 * scale, fontFam);
  ctx.fillText('Neredeyse tüm tekir desenli', rx + 28, gy + 148, rw - 52);
  ctx.fillText('kedilerin alnında belirgindir.', rx + 28, gy + 180, rw - 52);

  ctx.restore();
}

/**
 * L-Shaped Dog Ear Canal & Cotton Swab Hazard Infographic Card
 */
export function drawDogEarCanalCard(
  ctx: CanvasRenderingContext2D,
  options: {
    progress: number;
    animTime: number;
    cardBackground?: 'paper' | 'soft' | 'outlined';
    typography?: CardTypographyOptions;
  }
): void {
  ctx.save();
  const { cardX, cardW, contentY, fontFam, scale } = drawPrototypeCardShell(
    ctx,
    'BİLİMSEL GERÇEK · ANATOMİ',
    VET_NOT_PALETTE.red,
    396,
    options.animTime,
    options.cardBackground,
    options.typography
  );

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 33 * scale, fontFam);
  ctx.fillText('Köpek Kulağı "L" Şeklindedir!', CANVAS_WIDTH / 2, contentY + 14, cardW - 72);

  // Left: L-shaped ear canal schematic with swab pushing debris downward
  const gx = cardX + 38;
  const gy = contentY + 46;
  const gw = 330;
  const gh = 232;

  ctx.fillStyle = '#FFF1F2';
  ctx.strokeStyle = '#FDA4AF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(gx, gy, gw, gh, 20);
  ctx.fill();
  ctx.stroke();

  // Outer canal wall ("L" channel)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.moveTo(gx + 88, gy + 54);
  ctx.lineTo(gx + 88, gy + 162);
  ctx.lineTo(gx + 228, gy + 162);
  ctx.stroke();

  ctx.strokeStyle = '#FFE4E6';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(gx + 88, gy + 54);
  ctx.lineTo(gx + 88, gy + 162);
  ctx.lineTo(gx + 228, gy + 162);
  ctx.stroke();

  // Eardrum membrane at end of horizontal canal
  const drumPulse = 1 + Math.sin(options.animTime * 6) * 0.08;
  ctx.fillStyle = VET_NOT_PALETTE.red;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(gx + 232, gy + 162, 8 * drumPulse, 17 * drumPulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Compressed wax/debris pushed into the L-bend
  const pushShift = Math.sin(options.animTime * 4) * 5;
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(gx + 96 + Math.max(0, pushShift), gy + 160, 12, 0, Math.PI * 2);
  ctx.arc(gx + 114 + Math.max(0, pushShift), gy + 164, 9, 0, Math.PI * 2);
  ctx.fill();

  // Cotton swab coming down into vertical canal with red X
  const swabY = gy + 36 + Math.max(0, pushShift * 0.8);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx + 88, swabY - 22);
  ctx.lineTo(gx + 88, swabY + 72);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(gx + 88, swabY + 74, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Labels inside diagram
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = getCanvasFont(800, 15 * scale, fontFam);
  ctx.fillText('L-KANAL', gx + 124, gy + 96);
  ctx.fillStyle = VET_NOT_PALETTE.red;
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(800, 14 * scale, fontFam);
  ctx.fillText('KULAK ZARI', gx + 236, gy + 126);

  // Small red ban icon near swab top
  drawVectorIcon(ctx, 'ban', gx + 148, gy + 48, 30, VET_NOT_PALETTE.red, options.animTime);
  ctx.restore();

  // Right: Highlighted explanation box
  const rx = gx + gw + 20;
  const rw = cardW - 76 - gw - 20;
  const grad = ctx.createLinearGradient(rx, gy, rx, gy + gh);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = grad;
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(rx, gy, rw, gh, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.red;
  ctx.beginPath();
  ctx.roundRect(rx + 24, gy + 26, 224, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(800, 16 * scale, fontFam);
  ctx.fillText('ÇUBUK KİRİ DİBE İTER!', rx + 136, gy + 44);

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = getCanvasFont(900, 27 * scale, fontFam);
  ctx.fillText('KIRI DIŞARI ÇIKARMAZ', rx + 24, gy + 100, rw - 44);

  ctx.fillStyle = '#334155';
  ctx.font = getCanvasFont(600, 20 * scale, fontFam);
  ctx.fillText('Kiri ve mikropları kıvrıma', rx + 24, gy + 144, rw - 44);
  ctx.fillText('sıkıştırıp kulak zarına zarar', rx + 24, gy + 174, rw - 44);
  ctx.fillText('verebilir.', rx + 24, gy + 204, rw - 44);

  ctx.restore();
}

