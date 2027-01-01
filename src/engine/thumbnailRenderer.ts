import {
  VET_NOT_PALETTE,
  drawVetNotBrandLockup,
  getCanvasDimensions,
  getCanvasFont,
} from './brandPalette.ts';
import { VetNotProject } from './projectCatalog.ts';
import { toTurkishUpper } from './turkishTextNormalizer.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import { CharacterAnimation, CharacterExpression } from '../characters/characterRegistry.ts';
import type { SubtitleFontKind } from './subtitleEngine.ts';

export interface ThumbnailHeadline {
  line1: string;
  line2: string;
  punct: '?!' | '!' | '?';
}

type ThumbnailThemeId =
  | 'kneading'
  | 'tailLanguage'
  | 'purr'
  | 'milk'
  | 'zoomies'
  | 'legRub'
  | 'biteLick'
  | 'tabby'
  | 'earSwab'
  | 'dogDisease'
  | 'toxicFoods'
  | 'starterKit'
  | 'adoption'
  | 'whiskers'
  | 'scratch'
  | 'preferMen'
  | 'general';

interface TopicVisualSpec {
  theme: ThumbnailThemeId;
  badgeText: string;
  badgeBg: string;
  badgeFg: string;
  petAnim: CharacterAnimation;
  petExpr: CharacterExpression;
  tailPose?: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low';
  ownerAnim: CharacterAnimation;
  ownerExpr: CharacterExpression;
  accentBg: string;
  accentWedge: string;
  rugColor: string;
  rugInner: string;
}

const CURATED_HEADLINES: Record<string, ThumbnailHeadline> = {
  catMilkLactose: { line1: 'KEDİLERE', line2: 'SÜT VERMEYİN', punct: '!' },
  catPreferMen: { line1: 'NEDEN HEP', line2: 'ERKEKLERE', punct: '?!' },
  catKneading: { line1: 'NEDEN HAMUR', line2: 'YOĞURUYOR', punct: '?!' },
  catTailLanguage: { line1: 'KUYRUĞUN', line2: 'SIRRI NE', punct: '?!' },
  dogDisease: { line1: 'HASTAYKEN', line2: 'NEDEN YANINDA', punct: '?!' },
  dogEarSwabHazard: { line1: 'PAMUKLU ÇUBUK', line2: 'TEHLİKESİ', punct: '?!' },
  catPurrMyth: { line1: 'MIRLAMANIN', line2: 'SIRRI NE', punct: '?!' },
  catLegRubbing: { line1: 'SÜRTÜNMENİN', line2: 'SIRRI NE', punct: '?!' },
  catBiteLick: { line1: 'ISIRIP YALAMA', line2: 'NEDEN OLUR', punct: '?!' },
  catZoomies: { line1: 'GECE KOŞUSU', line2: 'NEDEN OLUR', punct: '?!' },
  catMilkMyth: { line1: 'KEDİYE SÜT', line2: 'VERİLİR Mİ', punct: '?!' },
  catTabbyMyth: { line1: 'ALINDAKİ M', line2: 'SIRRI NE', punct: '?!' },
  catAdoptionChecklistTest: { line1: 'SAHİPLENMEDEN', line2: '5 ALTIN KURAL', punct: '!' },
  dogToxicFoods16x9: { line1: 'KÖPEKLERE', line2: 'YASAK GIDALAR', punct: '!' },
  catStarterKitDemo: { line1: 'İLK KEDİ', line2: 'HAZIRLIK SETİ', punct: '!' },
  catPropsCtaDemo: { line1: 'KEDİLER İÇİN', line2: '5 İPUCU', punct: '!' },
  catMechanismCardsDemo: { line1: 'KEDİLERİN', line2: 'GİZLİ DİLİ', punct: '?!' },
};

const STOP_WORDS = new Set([
  'VE',
  'İLE',
  'BİZE',
  'SİZE',
  'BİR',
  'BU',
  'ŞU',
  'O',
  'DE',
  'DA',
  'Kİ',
  'İŞTE',
  'ÇOĞU',
  'KİŞİNİN',
  'BİLMEDİĞİ',
  'ŞEY',
  'SEBEBİ',
  'ASLINDA',
  'İÇİN',
  'HER',
  'ÇOK',
  'EN',
]);

export function deriveThumbnailHeadline(project: VetNotProject): ThumbnailHeadline {
  if (CURATED_HEADLINES[project.id]) {
    return CURATED_HEADLINES[project.id];
  }

  const raw = project.title || project.youtube?.primaryTitle || 'VET NOT';
  const isQuestion =
    raw.includes('?') ||
    /\b(neden|nasıl|ne demek|nedemek|ne\b|mı\b|mi\b|mu\b|mü\b|sır|sırrı)\b/i.test(raw);
  const cleaned = toTurkishUpper(raw)
    .replace(/[?!.,:;()"'’“”\-—–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned.split(' ').filter((w) => w.length > 0);
  const meaningful = words.filter((w) => !STOP_WORDS.has(w));
  const picked = (meaningful.length >= 2 ? meaningful : words).slice(0, 4);

  if (picked.length === 0) return { line1: 'VET NOT', line2: 'İPUCU', punct: '!' };
  if (picked.length === 1) return { line1: picked[0], line2: 'SIRRI NE', punct: '?!' };
  if (picked.length === 2) return { line1: picked[0], line2: picked[1], punct: isQuestion ? '?!' : '!' };
  if (picked.length === 3) {
    return {
      line1: `${picked[0]} ${picked[1]}`,
      line2: picked[2],
      punct: isQuestion ? '?!' : '!',
    };
  }
  return {
    line1: `${picked[0]} ${picked[1]}`,
    line2: `${picked[2]} ${picked[3]}`,
    punct: isQuestion ? '?!' : '!',
  };
}

function detectTopicTheme(project: VetNotProject): ThumbnailThemeId {
  const id = project.id;
  if (id === 'catPreferMen') return 'preferMen';
  if (id === 'catKneading') return 'kneading';
  if (id === 'catTailLanguage') return 'tailLanguage';
  if (id === 'catPurrMyth') return 'purr';
  if (id === 'catMilkLactose' || id === 'catMilkMyth') return 'milk';
  if (id === 'catZoomies') return 'zoomies';
  if (id === 'catLegRubbing') return 'legRub';
  if (id === 'catBiteLick') return 'biteLick';
  if (id === 'catTabbyMyth') return 'tabby';
  if (id === 'dogEarSwabHazard') return 'earSwab';
  if (id === 'dogDisease') return 'dogDisease';
  if (id === 'dogToxicFoods16x9') return 'toxicFoods';
  if (id === 'catStarterKitDemo') return 'starterKit';
  if (id === 'catAdoptionChecklistTest') return 'adoption';

  const text = `${project.title} ${project.script ?? ''}`.toLocaleLowerCase('tr-TR');
  if (/hamur|yoğur/.test(text)) return 'kneading';
  if (/kuyruk|kuyruğ/.test(text)) return 'tailLanguage';
  if (/mırla/.test(text)) return 'purr';
  if (/laktoz|\bsüt\b/.test(text)) return 'milk';
  if (/gece.*koş|zoomie/.test(text)) return 'zoomies';
  if (/sürtün/.test(text)) return 'legRub';
  if (/ısır.*yala/.test(text)) return 'biteLick';
  if (/tekir|tabby/.test(text)) return 'tabby';
  if (/pamuklu çubuk|kulak.*temiz/.test(text)) return 'earSwab';
  if (/zehirli|yasak gıda|çikolata/.test(text)) return 'toxicFoods';
  if (/tırmala/.test(text)) return 'scratch';
  if (/bıyık/.test(text)) return 'whiskers';
  return 'general';
}

function getTopicVisualSpec(project: VetNotProject): TopicVisualSpec {
  const theme = detectTopicTheme(project);
  switch (theme) {
    case 'kneading':
      return {
        theme,
        badgeText: '3 GİZLİ SEBEP · KEDİ DAVRANIŞI',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'kneadBlanket',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'pointPanel',
        ownerExpr: 'curious',
        accentBg: '#0F766E',
        accentWedge: '#9EEFD2',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
    case 'tailLanguage':
      return {
        theme,
        badgeText: '4 GİZLİ ANLAM · KUYRUK DİLİ',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'sit',
        petExpr: 'curious',
        tailPose: 'question',
        ownerAnim: 'thinkingChin',
        ownerExpr: 'curious',
        accentBg: '#0F766E',
        accentWedge: '#FDE68A',
        rugColor: '#7FC2BD',
        rugInner: '#4DA39D',
      };
    case 'milk':
      return {
        theme,
        badgeText: 'YAYGIN YANLIŞ · DİKKAT!',
        badgeBg: VET_NOT_PALETTE.red,
        badgeFg: '#FFFFFF',
        petAnim: 'sit',
        petExpr: 'curious',
        tailPose: 'swish',
        ownerAnim: 'stopGesture',
        ownerExpr: 'concerned',
        accentBg: '#DC2626',
        accentWedge: '#FECACA',
        rugColor: '#93C5FD',
        rugInner: '#60A5FA',
      };
    case 'earSwab':
      return {
        theme,
        badgeText: 'KRİTİK UYARI · KULAK BAKIMI',
        badgeBg: VET_NOT_PALETTE.red,
        badgeFg: '#FFFFFF',
        petAnim: 'headTilt',
        petExpr: 'curious',
        ownerAnim: 'stopGesture',
        ownerExpr: 'concerned',
        accentBg: '#DC2626',
        accentWedge: '#FED7AA',
        rugColor: '#93C5FD',
        rugInner: '#60A5FA',
      };
    case 'zoomies':
      return {
        theme,
        badgeText: 'GECE 03:00 · AV İÇGÜDÜSÜ',
        badgeBg: '#1E3A8A',
        badgeFg: '#FDE68A',
        petAnim: 'runZoomies',
        petExpr: 'happy',
        tailPose: 'puffed',
        ownerAnim: 'thinkingChin',
        ownerExpr: 'curious',
        accentBg: '#1D4ED8',
        accentWedge: '#BFDBFE',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
    case 'purr':
      return {
        theme,
        badgeText: 'SADECE MUTLULUK DEĞİL!',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'liePurr',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'petting',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#A7F3D0',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
    case 'legRub':
      return {
        theme,
        badgeText: 'GİZLİ KOKU MESAJI',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'rubStretch',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'petting',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#A7F3D0',
        rugColor: '#F59E0B',
        rugInner: '#D97706',
      };
    case 'biteLick':
      return {
        theme,
        badgeText: 'SEVGİ Mİ, SINIR MI?',
        badgeBg: '#B91C1C',
        badgeFg: '#FFFFFF',
        petAnim: 'pawPlay',
        petExpr: 'curious',
        tailPose: 'swish',
        ownerAnim: 'pointPanel',
        ownerExpr: 'curious',
        accentBg: '#0F766E',
        accentWedge: '#FECACA',
        rugColor: '#7FC2BD',
        rugInner: '#4DA39D',
      };
    case 'tabby':
      return {
        theme,
        badgeText: 'IRK DEĞİL, DESEN!',
        badgeBg: VET_NOT_PALETTE.goldBright,
        badgeFg: VET_NOT_PALETTE.ink,
        petAnim: 'sit',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'pointPanel',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#FDE68A',
        rugColor: '#F59E0B',
        rugInner: '#D97706',
      };
    case 'dogDisease':
      return {
        theme,
        badgeText: 'KOKU + YAKIN GÖZLEM',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'sniff',
        petExpr: 'curious',
        ownerAnim: 'petting',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#9EEFD2',
        rugColor: '#93C5FD',
        rugInner: '#60A5FA',
      };
    case 'toxicFoods':
      return {
        theme,
        badgeText: 'ACİL UYARI · 4 YASAK GIDA',
        badgeBg: VET_NOT_PALETTE.red,
        badgeFg: '#FFFFFF',
        petAnim: 'headTilt',
        petExpr: 'curious',
        ownerAnim: 'stopGesture',
        ownerExpr: 'concerned',
        accentBg: '#DC2626',
        accentWedge: '#FECACA',
        rugColor: '#FCA5A5',
        rugInner: '#EF4444',
      };
    case 'preferMen':
      return {
        theme,
        badgeText: 'CİNSİYET DEĞİL · SAKİNLİK!',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'walk',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'waveHello',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#FDE68A',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
    case 'scratch':
      return {
        theme,
        badgeText: 'TIRMALAMA İÇGÜDÜSÜ',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'scratchPost',
        petExpr: 'happy',
        tailPose: 'upright',
        ownerAnim: 'pointPanel',
        ownerExpr: 'curious',
        accentBg: '#0F766E',
        accentWedge: '#FDE68A',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
    default:
      return {
        theme,
        badgeText: 'VET NOT · BİLİMSEL BİLGİ',
        badgeBg: VET_NOT_PALETTE.teal,
        badgeFg: '#FFFFFF',
        petAnim: 'sit',
        petExpr: 'curious',
        tailPose: 'upright',
        ownerAnim: 'petting',
        ownerExpr: 'happy',
        accentBg: '#0F766E',
        accentWedge: '#9EEFD2',
        rugColor: '#67B7B0',
        rugInner: '#38958E',
      };
  }
}

function drawSunburstRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rayCount: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  const step = (Math.PI * 2) / rayCount;
  for (let i = 0; i < rayCount; i++) {
    const a1 = i * step;
    const a2 = a1 + step * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, a1, a2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHalftoneDots(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cols: number,
  rows: number,
  spacing: number,
  dotR: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.beginPath();
      ctx.arc(x + c * spacing + (r % 2) * (spacing * 0.5), y + r * spacing, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string,
  withOutline = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.18);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  if (withOutline) {
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawZigZagBolt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, -135);
  ctx.lineTo(68, -68);
  ctx.lineTo(-42, -8);
  ctx.lineTo(132, 68);
  ctx.lineTo(-10, 152);
  ctx.stroke();
  ctx.restore();
}

function drawAccentDash(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 12
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawStickerTag(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  bg: string,
  fg: string,
  tilt = 0,
  fontSize = 30,
  fontFamily: SubtitleFontKind = 'rounded'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.font = getCanvasFont(900, fontSize, fontFamily);
  const tw = ctx.measureText(text).width;
  const pw = tw + 56;
  const ph = fontSize + 30;

  // Solid comic drop shadow
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-pw / 2 + 5, -ph / 2 + 7, pw, ph, ph / 2);
  ctx.fill();

  // Outer white sticker ring
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-pw / 2 - 5, -ph / 2 - 5, pw + 10, ph + 10, (ph + 10) / 2);
  ctx.fill();

  // Main pill body
  ctx.fillStyle = bg;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

function drawPawIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  const main = () => {
    ctx.beginPath();
    ctx.ellipse(0, size * 0.22, size * 0.34, size * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(2, size * 0.08);
      ctx.stroke();
    }
    const beans: Array<[number, number, number]> = [
      [-0.34, -0.14, -0.35],
      [-0.12, -0.32, -0.12],
      [0.12, -0.32, 0.12],
      [0.34, -0.14, 0.35],
    ];
    for (const [bx, by, rot] of beans) {
      ctx.save();
      ctx.translate(bx * size, by * size);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.12, size * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(2, size * 0.07);
        ctx.stroke();
      }
      ctx.restore();
    }
  };
  main();
  ctx.restore();
}

function drawHeartShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.7, -size * 0.15, -size * 0.45, -size * 0.7, 0, -size * 0.25);
  ctx.bezierCurveTo(size * 0.45, -size * 0.7, size * 0.7, -size * 0.15, 0, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBrandCornerBadge(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawVetNotBrandLockup(ctx, x, y, 1.0, 'light');
}

function drawFloatingBubbleCard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tilt: number,
  bg: string,
  drawContent: (c: CanvasRenderingContext2D) => void
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Drop shadow
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.beginPath();
  ctx.arc(6, 9, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  // White die-cut ring
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
  ctx.fill();

  // Inner circle
  ctx.fillStyle = bg;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawContent(ctx);
  ctx.restore();
}

function drawRedProhibitionOverlay(ctx: CanvasRenderingContext2D, radius: number): void {
  ctx.save();
  ctx.strokeStyle = VET_NOT_PALETTE.red;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-radius * 0.7, -radius * 0.7);
  ctx.lineTo(radius * 0.7, radius * 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawStitchedOvalRug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  outer: string,
  inner: string
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, rx + 8, ry + 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outer;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.78, ry * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.88, ry * 0.84, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawTopicIllustrationLayer(
  ctx: CanvasRenderingContext2D,
  spec: TopicVisualSpec,
  W: number,
  H: number,
  isWide: boolean,
  petX: number,
  petY: number,
  fontFamily: SubtitleFontKind
): void {
  const ink = VET_NOT_PALETTE.ink;

  // Position helper: keep left prop over pet and right prop strictly ABOVE owner head
  const propX = isWide ? W * 0.76 : 210;
  const propY = isWide ? H * 0.28 : 975;
  const prop2X = isWide ? W * 0.45 : 855;
  const prop2Y = isWide ? H * 0.22 : 895;

  switch (spec.theme) {
    case 'kneading': {
      // Big cozy floating bread-dough / kneading icon badge + mini macro paw-scent bubble
      drawFloatingBubbleCard(ctx, propX, propY, 102, -0.09, '#FEF3C7', (c) => {
        // Golden rounded dough mound with cute kneading dimples
        c.fillStyle = '#FBBF24';
        c.strokeStyle = ink;
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(0, 18, 62, 40, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Highlight sheen
        c.fillStyle = '#FEF3C7';
        c.beginPath();
        c.ellipse(-18, 2, 22, 10, -0.25, 0, Math.PI * 2);
        c.fill();
        // Two pressing pink paw prints on dough
        drawPawIcon(c, -22, 12, 30, '#FB7185', ink);
        drawPawIcon(c, 22, 20, 28, '#FB7185', ink);
        // Cute action arcs above
        c.strokeStyle = VET_NOT_PALETTE.teal;
        c.lineWidth = 5;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-36, -34);
        c.lineTo(-28, -50);
        c.moveTo(0, -38);
        c.lineTo(0, -56);
        c.moveTo(36, -34);
        c.lineTo(28, -50);
        c.stroke();
      });

      drawFloatingBubbleCard(ctx, prop2X, isWide ? prop2Y : 885, 72, 0.1, '#ECFDF5', (c) => {
        // Scent-wave paw pad closeup badge
        for (let i = 0; i < 2; i++) {
          c.strokeStyle = i === 0 ? VET_NOT_PALETTE.teal : VET_NOT_PALETTE.mint;
          c.lineWidth = 4.5;
          c.beginPath();
          c.arc(0, 6, 40 + i * 14, -Math.PI * 0.85, -Math.PI * 0.15);
          c.stroke();
        }
        drawPawIcon(c, 0, 14, 54, '#FB7185', ink);
      });

      // Motion ripples + warm floating hearts right around Mırmır's kneading paws
      if (!isWide) {
        drawHeartShape(ctx, petX - 180, petY - 410, 48, '#FB7185');
        drawHeartShape(ctx, petX + 165, petY - 445, 38, '#F43F5E');
        drawStickerTag(ctx, petX, petY + 46, 'HAMUR GİBİ!', VET_NOT_PALETTE.goldBright, ink, -0.02, 28, fontFamily);
        // Radiant press arcs beside blanket
        ctx.save();
        ctx.strokeStyle = VET_NOT_PALETTE.teal;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(petX - 195, petY - 50, 42, Math.PI * 0.72, Math.PI * 1.25);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(petX + 195, petY - 50, 42, -Math.PI * 0.25, Math.PI * 0.28);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'tailLanguage': {
      // Three floating mini signal badges decoding the tail
      if (!isWide) {
        drawStickerTag(ctx, 215, 935, '↑ GÜVEN', '#ECFDF5', '#0F766E', -0.08, 30, fontFamily);
        drawStickerTag(ctx, 845, 895, '? OYUN', '#FEF3C7', ink, 0.08, 30, fontFamily);
        drawStickerTag(ctx, 215, 1068, '! ALAN İSTER', '#FEE2E2', '#991B1B', 0.04, 26, fontFamily);
        // Bold comic sweep arc around Mırmır's question-mark tail
        ctx.save();
        ctx.strokeStyle = VET_NOT_PALETTE.red;
        ctx.lineWidth = 10;
        ctx.setLineDash([18, 12]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(petX - 150, petY - 260, 155, Math.PI * 0.8, Math.PI * 1.55);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        drawStickerTag(ctx, propX, propY, '? OYUN · ↑ GÜVEN', '#FEF3C7', ink, 0.06, 28, fontFamily);
      }
      break;
    }

    case 'milk': {
      // Giant milk bowl inside red prohibition circle
      drawFloatingBubbleCard(ctx, propX, propY, 108, -0.06, '#FFF1F2', (c) => {
        c.fillStyle = '#FFFFFF';
        c.strokeStyle = ink;
        c.lineWidth = 6;
        c.beginPath();
        c.roundRect(-56, -8, 112, 52, 24);
        c.fill();
        c.stroke();
        c.fillStyle = '#DBEAFE';
        c.beginPath();
        c.ellipse(0, -4, 48, 16, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        drawRedProhibitionOverlay(c, 84);
      });
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'LAKTOZ RİSKİ!', VET_NOT_PALETTE.red, '#FFFFFF', 0.07, 26, fontFamily);
      }
      break;
    }

    case 'earSwab': {
      // Giant cotton swab inside red prohibition circle
      drawFloatingBubbleCard(ctx, propX, propY, 110, -0.08, '#FFF1F2', (c) => {
        c.save();
        c.rotate(-0.65);
        c.fillStyle = '#93C5FD';
        c.strokeStyle = ink;
        c.lineWidth = 5;
        c.beginPath();
        c.roundRect(-10, -68, 20, 136, 8);
        c.fill();
        c.stroke();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(0, -72, 20, 24, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.ellipse(0, 72, 20, 24, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
        drawRedProhibitionOverlay(c, 86);
      });
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'ASLA SOKMAYIN!', VET_NOT_PALETTE.red, '#FFFFFF', 0.07, 26, fontFamily);
      }
      break;
    }

    case 'zoomies': {
      // Crescent moon + 03:00 badge + speed lines
      drawFloatingBubbleCard(ctx, propX, propY, 96, -0.08, '#1E3A8A', (c) => {
        c.fillStyle = '#FBBF24';
        c.beginPath();
        c.arc(-8, 0, 44, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1E3A8A';
        c.beginPath();
        c.arc(16, -12, 36, 0, Math.PI * 2);
        c.fill();
      });
      drawStickerTag(ctx, prop2X, prop2Y, '03:00 KOŞUSU', VET_NOT_PALETTE.goldBright, ink, 0.06, 28, fontFamily);
      if (!isWide) {
        drawAccentDash(ctx, 90, 1380, 235, 1380, VET_NOT_PALETTE.goldBright, 12);
        drawAccentDash(ctx, 110, 1435, 220, 1435, VET_NOT_PALETTE.teal, 10);
        drawAccentDash(ctx, 75, 1490, 205, 1490, '#93C5FD', 10);
      }
      break;
    }

    case 'purr': {
      // Sound vibration arcs + heart vs stress trio
      ctx.save();
      ctx.strokeStyle = VET_NOT_PALETTE.teal;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.85 - i * 0.2;
        ctx.beginPath();
        ctx.arc(petX, petY - 220, 195 + i * 48, -Math.PI * 0.82, -Math.PI * 0.18);
        ctx.stroke();
      }
      ctx.restore();
      if (!isWide) {
        drawStickerTag(ctx, 225, 960, 'KEYİF', '#ECFDF5', '#0F766E', -0.07, 28, fontFamily);
        drawStickerTag(ctx, 855, 955, 'STRES?', '#FEE2E2', '#991B1B', 0.07, 28, fontFamily);
        drawHeartShape(ctx, petX - 155, petY - 380, 44, '#FB7185');
      }
      break;
    }

    case 'preferMen': {
      drawFloatingBubbleCard(ctx, propX, propY, 92, -0.07, '#ECFDF5', (c) => {
        drawHeartShape(c, 0, -4, 58, '#FB7185');
        c.strokeStyle = VET_NOT_PALETTE.teal;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, 68, -Math.PI * 0.82, -Math.PI * 0.18);
        c.stroke();
      });
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'SAKİN = GÜVEN', VET_NOT_PALETTE.goldBright, ink, 0.06, 26, fontFamily);
        drawStickerTag(ctx, 215, 1110, 'KİŞİSEL ALAN', '#E0F2FE', '#0369A1', 0.04, 24, fontFamily);
      }
      break;
    }

    case 'legRub': {
      drawFloatingBubbleCard(ctx, propX, propY, 92, -0.07, '#ECFDF5', (c) => {
        drawHeartShape(c, 0, -4, 62, '#FB7185');
        c.strokeStyle = VET_NOT_PALETTE.teal;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, 66, -Math.PI * 0.8, -Math.PI * 0.2);
        c.stroke();
      });
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'KOKU İŞARETİ', VET_NOT_PALETTE.teal, '#FFFFFF', 0.06, 26, fontFamily);
      }
      break;
    }

    case 'tabby': {
      // Glowing M emblem callout sticker
      drawFloatingBubbleCard(ctx, propX, propY, 96, -0.08, '#FEF3C7', (c) => {
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = getCanvasFont(900, 112, fontFamily);
        c.fillText('M', 0, 6);
      });
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'IRK DEĞİL!', VET_NOT_PALETTE.red, '#FFFFFF', 0.07, 28, fontFamily);
      }
      break;
    }

    case 'dogDisease': {
      // Stethoscope / medical cross + scent bubbles
      drawFloatingBubbleCard(ctx, propX, propY, 96, -0.08, '#ECFDF5', (c) => {
        c.fillStyle = VET_NOT_PALETTE.red;
        c.strokeStyle = ink;
        c.lineWidth = 5;
        c.beginPath();
        c.roundRect(-20, -52, 40, 104, 10);
        c.fill();
        c.stroke();
        c.beginPath();
        c.roundRect(-52, -20, 104, 40, 10);
        c.fill();
        c.stroke();
      });
      if (!isWide) {
        drawHeartShape(ctx, petX - 155, petY - 360, 46, '#FB7185');
        drawStickerTag(ctx, prop2X, prop2Y, 'KOKU ALGILAMA', VET_NOT_PALETTE.teal, '#FFFFFF', 0.06, 26, fontFamily);
      }
      break;
    }

    case 'toxicFoods': {
      drawStickerTag(ctx, W * 0.62, H * 0.2, 'ÇİKOLATA', '#FEE2E2', '#991B1B', -0.06, 28, fontFamily);
      drawStickerTag(ctx, W * 0.84, H * 0.22, 'ÜZÜM', '#FEE2E2', '#991B1B', 0.05, 28, fontFamily);
      drawStickerTag(ctx, W * 0.64, H * 0.34, 'SOĞAN', '#FEE2E2', '#991B1B', 0.04, 28, fontFamily);
      drawStickerTag(ctx, W * 0.86, H * 0.36, 'KSİLİTOL', '#FEE2E2', '#991B1B', -0.05, 28, fontFamily);
      break;
    }

    case 'biteLick': {
      drawHeartShape(ctx, propX, propY, 76, '#FB7185');
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, 'SEVGİ + SINIR', VET_NOT_PALETTE.goldBright, ink, 0.07, 26, fontFamily);
      }
      break;
    }

    case 'starterKit':
    case 'adoption': {
      drawStickerTag(ctx, propX, propY, '1. TAŞIMA', '#ECFDF5', '#0F766E', -0.07, 26, fontFamily);
      if (!isWide) {
        drawStickerTag(ctx, prop2X, prop2Y, '2. KUM & MAMA', '#FEF3C7', ink, 0.07, 26, fontFamily);
      }
      break;
    }

    default: {
      drawFloatingBubbleCard(ctx, propX, propY, 82, -0.07, '#ECFDF5', (c) => {
        drawPawIcon(c, 0, 4, 68, VET_NOT_PALETTE.teal, ink);
      });
      break;
    }
  }
}

function drawStickerHeadline(
  ctx: CanvasRenderingContext2D,
  headline: ThumbnailHeadline,
  centerX: number,
  centerY: number,
  maxWidth: number,
  fontFamily: SubtitleFontKind = 'rounded'
): void {
  const line1 = headline.line1;
  const line2Main = headline.line2;
  const punct = headline.punct;
  const line2Full = `${line2Main}${punct}`;

  let fontSize = 148;
  while (fontSize > 72) {
    ctx.font = getCanvasFont(900, fontSize, fontFamily);
    const w1 = ctx.measureText(line1).width;
    const w2 = ctx.measureText(line2Full).width;
    if (Math.max(w1, w2) + 120 <= maxWidth) break;
    fontSize -= 4;
  }

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(-0.048);
  ctx.font = getCanvasFont(900, fontSize, fontFamily);
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const lineGap = Math.round(fontSize * 1.12);
  const y1 = -lineGap * 0.5;
  const y2 = lineGap * 0.5;

  const wMain = ctx.measureText(line2Main).width;
  const wPunct = ctx.measureText(punct).width;
  const totalW2 = wMain + wPunct + Math.round(fontSize * 0.04);
  const x2Main = -totalW2 / 2;
  const x2Punct = x2Main + wMain + Math.round(fontSize * 0.04);

  const inkCol = VET_NOT_PALETTE.ink;

  // Thick white outer sticker die-cut halo
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.round(fontSize * 0.34);
  ctx.textAlign = 'center';
  ctx.strokeText(line1, 0, y1);
  ctx.strokeText(line1, 0, y1 + 10);
  ctx.textAlign = 'left';
  ctx.strokeText(line2Main, x2Main, y2);
  ctx.strokeText(line2Main, x2Main, y2 + 10);
  ctx.strokeText(punct, x2Punct, y2);
  ctx.strokeText(punct, x2Punct, y2 + 10);

  // 3D solid ink extrusion shadow
  ctx.strokeStyle = inkCol;
  ctx.fillStyle = inkCol;
  ctx.lineWidth = Math.round(fontSize * 0.21);
  ctx.textAlign = 'center';
  ctx.strokeText(line1, 0, y1 + 11);
  ctx.fillText(line1, 0, y1 + 11);
  ctx.textAlign = 'left';
  ctx.strokeText(line2Main, x2Main, y2 + 11);
  ctx.fillText(line2Main, x2Main, y2 + 11);
  ctx.strokeText(punct, x2Punct, y2 + 11);
  ctx.fillText(punct, x2Punct, y2 + 11);

  // Foreground ink border
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = Math.round(fontSize * 0.19);
  ctx.textAlign = 'center';
  ctx.strokeText(line1, 0, y1);
  ctx.textAlign = 'left';
  ctx.strokeText(line2Main, x2Main, y2);
  ctx.strokeText(punct, x2Punct, y2);

  // Vibrant color fills
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(line1, 0, y1);

  ctx.textAlign = 'left';
  ctx.fillStyle = VET_NOT_PALETTE.red;
  ctx.fillText(line2Main, x2Main, y2);

  ctx.fillStyle = VET_NOT_PALETTE.goldBright;
  ctx.fillText(punct, x2Punct, y2);

  ctx.restore();
}

function getHeroCharacters(project: VetNotProject): {
  petId: 'VETNOT_CAT_01' | 'VETNOT_DOG_01';
  ownerId: 'VETNOT_OWNER_MALE_01' | 'VETNOT_OWNER_FEMALE_01';
} {
  const firstScene = project.scenes[0];
  const petId =
    firstScene?.primaryCharacter === 'VETNOT_DOG_01' ? 'VETNOT_DOG_01' : 'VETNOT_CAT_01';

  const openingHuman = project.scenes.find(
    (s) =>
      s.secondaryCharacter === 'VETNOT_OWNER_MALE_01' ||
      s.secondaryCharacter === 'VETNOT_OWNER_FEMALE_01'
  )?.secondaryCharacter;

  const ownerId =
    openingHuman === 'VETNOT_OWNER_FEMALE_01'
      ? 'VETNOT_OWNER_FEMALE_01'
      : 'VETNOT_OWNER_MALE_01';

  return { petId, ownerId };
}

/**
 * Renders a high-impact, topic-specific Vet Not YouTube Shorts / Video Cover Thumbnail
 * matching the approved comic poster style with custom topic props, badges, and poses.
 */
export function renderVetNotThumbnail(
  ctx: CanvasRenderingContext2D,
  project: VetNotProject,
  options?: { fontFamily?: SubtitleFontKind }
): void {
  const dims = getCanvasDimensions(project.aspectRatio);
  const W = dims.width;
  const H = dims.height;
  const isWide = project.aspectRatio === '16:9';
  const headline = deriveThumbnailHeadline(project);
  const spec = getTopicVisualSpec(project);
  const { petId, ownerId } = getHeroCharacters(project);
  const fontFamily = options?.fontFamily ?? 'rounded';

  ctx.save();

  // 1. Warm cream poster base + subtle radial sunburst rays + sandy floor strip
  ctx.fillStyle = VET_NOT_PALETTE.cream;
  ctx.fillRect(0, 0, W, H);

  drawSunburstRays(
    ctx,
    isWide ? W * 0.62 : W / 2,
    isWide ? H * 0.56 : 1260,
    Math.max(W, H) * 1.15,
    18,
    'rgba(251, 191, 36, 0.085)'
  );

  // Comic halftone texture corners
  drawHalftoneDots(ctx, 36, 118, 7, 5, 28, 4.5, 'rgba(15, 118, 110, 0.12)');
  drawHalftoneDots(ctx, W - 210, isWide ? 60 : 720, 7, 4, 28, 4.5, 'rgba(239, 68, 68, 0.1)');

  const floorY = isWide ? Math.round(H * 0.82) : Math.round(H * 0.855);
  ctx.fillStyle = '#F3E5C3';
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.fillStyle = '#E5D3AC';
  ctx.fillRect(0, floorY, W, 6);

  if (isWide) {
    // Bold diagonal geometric framing blocks
    ctx.fillStyle = spec.accentBg;
    ctx.beginPath();
    ctx.moveTo(W * 0.42, H * 0.46);
    ctx.lineTo(W * 0.62, H * 0.52);
    ctx.lineTo(W * 0.56, H * 0.84);
    ctx.lineTo(W * 0.36, H * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spec.accentWedge;
    ctx.beginPath();
    ctx.moveTo(W * 0.78, H * 0.62);
    ctx.lineTo(W, H * 0.42);
    ctx.lineTo(W, H * 0.92);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#D7EFE2';
    ctx.beginPath();
    ctx.arc(W * 0.62, H * 0.68, 225, 0, Math.PI * 2);
    ctx.fill();

    drawBrandCornerBadge(ctx, 48, 34);
    drawStarburst(ctx, 130, 224, 78, 39, 12, VET_NOT_PALETTE.red, true);
    drawZigZagBolt(ctx, W - 115, 160, 0.68, VET_NOT_PALETTE.goldBright);

    drawStickerHeadline(ctx, headline, W * 0.28, H * 0.45, 860, fontFamily);
    drawStickerTag(ctx, W * 0.28, H * 0.69, spec.badgeText, spec.badgeBg, spec.badgeFg, -0.02, 26, fontFamily);

    drawStitchedOvalRug(ctx, W * 0.64, floorY + 60, 215, 36, spec.rugColor, spec.rugInner);

    const petAnchors = drawVetNotCharacter(ctx, {
      id: petId,
      x: W * 0.62,
      y: floorY + 52,
      scale: petId === 'VETNOT_DOG_01' ? 2.45 : 2.82,
      angle: 'frontThreeQuarter',
      expression: spec.petExpr,
      animation: spec.petAnim,
      tailPose: spec.tailPose,
      timeSec: 0.42,
    });

    drawVetNotCharacter(ctx, {
      id: ownerId,
      x: W * 0.84,
      y: floorY + 60,
      scale: 1.9,
      angle: 'sideLeft',
      expression: spec.ownerExpr,
      animation: spec.ownerAnim,
      timeSec: 0.42,
      ikTarget:
        spec.ownerAnim === 'petting' && petAnchors
          ? { x: petAnchors.headAnchor.x + 70, y: petAnchors.headAnchor.y + 30 }
          : null,
    });

    drawTopicIllustrationLayer(ctx, spec, W, H, true, W * 0.62, floorY + 52, fontFamily);
  } else {
    // === 9:16 VERTICAL HIGH-CTR POSTER ===
    // Bold diagonal framing geometry
    ctx.fillStyle = spec.accentBg;
    ctx.beginPath();
    ctx.moveTo(-40, 1020);
    ctx.lineTo(265, 1085);
    ctx.lineTo(205, 1410);
    ctx.lineTo(-40, 1345);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spec.accentWedge;
    ctx.beginPath();
    ctx.moveTo(800, 1270);
    ctx.lineTo(W + 30, 1015);
    ctx.lineTo(W + 30, 1605);
    ctx.closePath();
    ctx.fill();

    // Big warm spotlight circle behind the pet
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.arc(430, 1475, 290, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#D7EFE2';
    ctx.beginPath();
    ctx.arc(420, 1485, 255, 0, Math.PI * 2);
    ctx.fill();

    // Concentric signal arcs above pet ears
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.24)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(415, 1315, 185 + i * 44, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
    }

    // Crisp brand pill top-left
    drawBrandCornerBadge(ctx, 44, 34);

    // Playful comic accent shapes framing headline
    drawStarburst(ctx, 136, 268, 98, 50, 12, VET_NOT_PALETTE.red, true);
    drawZigZagBolt(ctx, 940, 235, 0.85, VET_NOT_PALETTE.goldBright);

    drawAccentDash(ctx, 98, 815, 225, 792, VET_NOT_PALETTE.teal, 13);
    drawAccentDash(ctx, 845, 788, 985, 762, VET_NOT_PALETTE.red, 13);
    drawAccentDash(ctx, 36, 520, 88, 502, VET_NOT_PALETTE.red, 11);
    drawAccentDash(ctx, 988, 492, 1044, 474, VET_NOT_PALETTE.teal, 11);

    // Hero 2-line tilted sticker headline + crisp topic sub-badge right underneath
    drawStickerHeadline(ctx, headline, W / 2, 488, W - 96, fontFamily);
    drawStickerTag(ctx, W / 2, 748, spec.badgeText, spec.badgeBg, spec.badgeFg, -0.02, 28, fontFamily);

    // Cozy stitched rug anchoring both characters in real room space
    const isCat = petId === 'VETNOT_CAT_01';
    const petX = isCat ? 420 : 375;
    const petY = isCat ? 1715 : 1718;
    const petScale = isCat ? 3.1 : 2.68;

    drawStitchedOvalRug(ctx, 565, 1742, 430, 68, spec.rugColor, spec.rugInner);

    // Hero pet on left using topic-specific animation & expression
    const petAnchors = drawVetNotCharacter(ctx, {
      id: petId,
      x: petX,
      y: petY,
      scale: petScale,
      angle: spec.theme === 'preferMen' ? 'sideRight' : 'frontThreeQuarter',
      expression: spec.petExpr,
      animation: spec.petAnim,
      tailPose: spec.tailPose,
      timeSec: 0.42,
    });

    // Opening owner character on right reacting to the topic
    const ownerTarget =
      spec.ownerAnim === 'petting' && petAnchors
        ? isCat
          ? { x: petAnchors.headAnchor.x + 115, y: petAnchors.headAnchor.y + 8 }
          : { x: petAnchors.headAnchor.x + 28, y: petAnchors.headAnchor.y - 42 }
        : null;

    drawVetNotCharacter(ctx, {
      id: ownerId,
      x: 825,
      y: 1742,
      scale: 1.94,
      angle: 'sideLeft',
      expression: spec.ownerExpr,
      animation: spec.ownerAnim,
      timeSec: 0.42,
      ikTarget: ownerTarget,
    });

    // Bold topic-specific floating props, icons, and callout badges
    drawTopicIllustrationLayer(ctx, spec, W, H, false, petX, petY, fontFamily);
  }

  ctx.restore();
}
