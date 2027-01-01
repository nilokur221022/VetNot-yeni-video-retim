export const VET_NOT_PALETTE = {
  ink: '#0B2F3A',
  inkSoft: '#113F4D',
  teal: '#0F766E',
  tealMid: '#159A8C',
  tealLight: '#67B7B0',
  rugOuter: '#67B7B0',
  rugInner: '#38958E',
  mint: '#A7F3D0',
  mintSoft: '#DCFCE7',
  cream: '#FFF8E6',
  creamWarm: '#FDF2D6',
  paper: '#FFFDF7',
  woodLight: '#F3D9B1',
  woodMid: '#E9C691',
  woodLine: '#D4A86A',
  cushionBlue: '#5B8096',
  cushionDark: '#47687D',
  potTerracotta: '#D97745',
  leafGreen: '#4ADE80',
  leafDark: '#22C55E',
  clinicWall: '#E6F7F4',
  clinicFloor: '#C2E7E1',
  gold: '#FBBF24',
  goldBright: '#FACC15',
  red: '#EF4444',
  redDeep: '#DC2626',
  blueSoft: '#93C5FD',
  slate: '#64748B',
  slateLight: '#CBD5E1',
  subtitleStroke: '#14181F',
  white: '#FFFFFF',
  // Video-matched Orange Tabby Cat
  catFur: '#F59E0B',
  catFurLight: '#FBBF24',
  catFurDark: '#B45309',
  catWhite: '#FFFBEB',
  catEye: '#FBBF24',
  // Video-matched Dog
  dogFur: '#858FA8',
  dogCream: '#F9F0DF',
  dogEarInner: '#F49B8C',
  // Video-matched Humans
  skinLight: '#FDE2C8',
  skinWarm: '#F4C9A5',
  hairBrown: '#3E2723',
  hairDark: '#231917',
  pantsDark: '#1E293B',
  denim: '#3B5C7D',
} as const;

export type MoodAtmosphere =
  | 'curious'
  | 'warm'
  | 'scientific'
  | 'clinical'
  | 'playful'
  | 'alert'
  | 'calm'
  | 'mystery';

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;
export const WIDESCREEN_WIDTH = 1920;
export const WIDESCREEN_HEIGHT = 1080;
export const CANVAS_FPS = 30;

export type VideoAspectRatio = '9:16' | '16:9';

export function getCanvasDimensions(aspectRatio: VideoAspectRatio = '9:16'): {
  width: number;
  height: number;
} {
  return aspectRatio === '16:9'
    ? { width: WIDESCREEN_WIDTH, height: WIDESCREEN_HEIGHT }
    : { width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
}

export type CanvasFontFamily = 'sans' | 'rounded' | 'editorial' | 'condensed' | 'mono';

export function getCanvasFont(
  weight: 500 | 600 | 700 | 800 | 900,
  sizePx: number,
  family: CanvasFontFamily = 'sans'
): string {
  const stack =
    family === 'editorial'
      ? '"Playfair Display", "Noto Serif Display", "Noto Serif", "DejaVu Serif", serif'
      : family === 'rounded'
        ? '"Nunito", "DejaVu Sans", sans-serif'
        : family === 'condensed'
          ? '"Oswald", "Liberation Sans Narrow", "Noto Sans Display", sans-serif'
          : family === 'mono'
            ? '"JetBrains Mono", "DejaVu Sans Mono", monospace'
            : '"Plus Jakarta Sans", "Noto Sans", "Liberation Sans", system-ui, sans-serif';
  return `${weight} ${Math.round(sizePx)}px ${stack}`;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smootherstep01(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Draws the official Vet Not brand lockup matching the approved reference image:
 * tilted teal paw + clean "Vet Not" wordmark + arched underline + cream disclaimer pill.
 */
export function drawVetNotBrandLockup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  variant: 'light' | 'dark' = 'light'
): void {
  const pawColor = variant === 'dark' ? VET_NOT_PALETTE.mint : VET_NOT_PALETTE.teal;
  const wordColor = variant === 'dark' ? '#FFFFFF' : VET_NOT_PALETTE.ink;
  const swooshColor = variant === 'dark' ? VET_NOT_PALETTE.mint : VET_NOT_PALETTE.teal;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // 1. Solid tilted paw icon (no harsh outer circle or border)
  ctx.save();
  ctx.translate(22, 24);
  ctx.rotate(-0.18);
  ctx.fillStyle = pawColor;
  ctx.beginPath();
  ctx.ellipse(0, 8, 13.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy, rot, rx, ry] of [
    [-14.5, -5.5, -0.5, 4.6, 6.5],
    [-5.5, -13.5, -0.16, 4.8, 7.0],
    [5.5, -13.5, 0.16, 4.8, 7.0],
    [14.5, -4.8, 0.5, 4.6, 6.5],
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

  // 2. Clean title-case "Vet Not" wordmark
  const textX = 56;
  const textY = 23;
  ctx.fillStyle = wordColor;
  ctx.font = getCanvasFont(600, 39, 'sans');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Vet Not', textX, textY);
  const logoW = ctx.measureText('Vet Not').width;

  // 3. Smooth arched underline swoosh under "Vet Not"
  ctx.strokeStyle = swooshColor;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(textX - 1, textY + 25);
  ctx.quadraticCurveTo(textX + logoW * 0.5, textY + 17, textX + logoW + 2, textY + 25);
  ctx.stroke();

  // 4. Warm cream disclaimer pill right beneath logo
  const disclaimer = 'Genel bilgilendirme amaçlıdır';
  ctx.font = getCanvasFont(500, 18.5, 'sans');
  const dW = ctx.measureText(disclaimer).width;
  const pillX = 4;
  const pillY = 59;
  const pillW = Math.max(246, dW + 30);
  const pillH = 31;

  ctx.fillStyle = VET_NOT_PALETTE.cream;
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(disclaimer, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  ctx.restore();
}

