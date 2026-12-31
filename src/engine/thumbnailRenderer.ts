import {
  VET_NOT_PALETTE,
  getCanvasDimensions,
  getCanvasFont,
} from './brandPalette.ts';
import { VetNotProject } from './projectCatalog.ts';
import { toTurkishUpper } from './turkishTextNormalizer.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import type { SubtitleFontKind } from './subtitleEngine.ts';

export interface ThumbnailHeadline {
  line1: string;
  line2: string;
  punct: '?!' | '!' | '?';
}

const CURATED_HEADLINES: Record<string, ThumbnailHeadline> = {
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

/**
 * Generates a punchy 2-line poster headline derived from the active project title.
 */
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

  if (picked.length === 0) {
    return { line1: 'VET NOT', line2: 'İPUCU', punct: '!' };
  }
  if (picked.length === 1) {
    return { line1: picked[0], line2: 'SIRRI NE', punct: '?!' };
  }
  if (picked.length === 2) {
    return { line1: picked[0], line2: picked[1], punct: isQuestion ? '?!' : '!' };
  }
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

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string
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
  ctx.rotate(-0.048); // Signature playful ~-2.8° comic tilt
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

  // Pass 1: Thick white outer sticker die-cut halo around both lines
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

  // Pass 2: 3D solid ink extrusion shadow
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

  // Pass 3: Foreground crisp ink border
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = Math.round(fontSize * 0.19);
  ctx.textAlign = 'center';
  ctx.strokeText(line1, 0, y1);
  ctx.textAlign = 'left';
  ctx.strokeText(line2Main, x2Main, y2);
  ctx.strokeText(punct, x2Punct, y2);

  // Pass 4: Vibrant reference color fills (White line 1, Red line 2, Gold ?!)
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
  tailPose?: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low';
} {
  const firstScene = project.scenes[0];
  const petId =
    firstScene?.primaryCharacter === 'VETNOT_DOG_01' ? 'VETNOT_DOG_01' : 'VETNOT_CAT_01';

  // Always prefer the consistent opening human owner on the cover poster
  const openingHuman = project.scenes.find(
    (s) =>
      s.secondaryCharacter === 'VETNOT_OWNER_MALE_01' ||
      s.secondaryCharacter === 'VETNOT_OWNER_FEMALE_01'
  )?.secondaryCharacter;

  const ownerId =
    openingHuman === 'VETNOT_OWNER_FEMALE_01'
      ? 'VETNOT_OWNER_FEMALE_01'
      : 'VETNOT_OWNER_MALE_01';

  let tailPose: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low' | undefined;
  if (petId === 'VETNOT_CAT_01') {
    if (project.id === 'catTailLanguage') tailPose = 'question';
    else if (project.id === 'catPurrMyth' || project.id === 'catLegRubbing') tailPose = 'upright';
    else tailPose = 'upright';
  }

  return { petId, ownerId, tailPose };
}

/**
 * Renders a high-impact Vet Not YouTube Shorts / Video Cover Thumbnail
 * matching the approved cream-poster sticker layout (vetnot_biyiklarin_sirri_kapak).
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
  const { petId, ownerId, tailPose } = getHeroCharacters(project);
  const fontFamily = options?.fontFamily ?? 'rounded';

  ctx.save();

  // 1. Warm Vet Not cream background & subtle sandy floor strip
  ctx.fillStyle = VET_NOT_PALETTE.cream;
  ctx.fillRect(0, 0, W, H);

  const floorY = isWide ? Math.round(H * 0.82) : Math.round(H * 0.845);
  ctx.fillStyle = '#F7ECD3';
  ctx.fillRect(0, floorY, W, H - floorY);

  // 2. Bold diagonal geometric color blocks & radar arcs behind characters
  if (isWide) {
    // Deep teal tilted block left-back behind pet
    ctx.save();
    ctx.fillStyle = VET_NOT_PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(W * 0.42, H * 0.46);
    ctx.lineTo(W * 0.62, H * 0.52);
    ctx.lineTo(W * 0.56, H * 0.84);
    ctx.lineTo(W * 0.36, H * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Pastel mint wedge bleeding off right edge
    ctx.fillStyle = '#9EEFD2';
    ctx.beginPath();
    ctx.moveTo(W * 0.78, H * 0.62);
    ctx.lineTo(W, H * 0.42);
    ctx.lineTo(W, H * 0.92);
    ctx.closePath();
    ctx.fill();

    // Soft mint circle behind pet
    ctx.fillStyle = '#D7EFE2';
    ctx.beginPath();
    ctx.arc(W * 0.62, H * 0.68, 220, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric signal arcs above pet head
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.22)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(W * 0.62, H * 0.58, 155 + i * 38, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
    }

    // Comic pop accents
    drawStarburst(ctx, 130, 145, 110, 56, 12, VET_NOT_PALETTE.red);
    drawZigZagBolt(ctx, W - 125, 165, 0.72, VET_NOT_PALETTE.goldBright);
    drawAccentDash(ctx, 90, 620, 185, 598, VET_NOT_PALETTE.teal, 11);
    drawAccentDash(ctx, 420, 650, 520, 632, VET_NOT_PALETTE.red, 11);
    drawAccentDash(ctx, 560, 290, 635, 272, VET_NOT_PALETTE.goldBright, 11);

    // Left-aligned bold sticker headline
    drawStickerHeadline(ctx, headline, W * 0.28, H * 0.46, 860, fontFamily);

    // Right-side hero pet & owner
    ctx.fillStyle = 'rgba(11, 47, 58, 0.12)';
    ctx.beginPath();
    ctx.ellipse(W * 0.62, floorY + 70, 175, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(W * 0.84, floorY + 72, 125, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    const petAnchors = drawVetNotCharacter(ctx, {
      id: petId,
      x: W * 0.62,
      y: floorY + 55,
      scale: petId === 'VETNOT_DOG_01' ? 2.45 : 2.8,
      angle: 'frontThreeQuarter',
      expression: 'curious',
      animation: 'sit',
      tailPose,
      timeSec: 0.4,
    });

    drawVetNotCharacter(ctx, {
      id: ownerId,
      x: W * 0.84,
      y: floorY + 62,
      scale: 1.9,
      angle: 'sideLeft',
      expression: 'happy',
      animation: 'petting',
      timeSec: 0.4,
      ikTarget: petAnchors ? { x: petAnchors.headAnchor.x + 70, y: petAnchors.headAnchor.y + 30 } : null,
    });
  } else {
    // === 9:16 VERTICAL POSTER (Exact Reference Match: vetnot_biyiklarin_sirri_kapak) ===
    // Left deep teal tilted block bleeding off left edge
    ctx.save();
    ctx.fillStyle = VET_NOT_PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(-40, 995);
    ctx.lineTo(240, 1045);
    ctx.lineTo(190, 1345);
    ctx.lineTo(-40, 1300);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Right pastel mint triangle wedge bleeding off right edge
    ctx.fillStyle = '#9EEFD2';
    ctx.beginPath();
    ctx.moveTo(820, 1265);
    ctx.lineTo(W + 30, 1040);
    ctx.lineTo(W + 30, 1555);
    ctx.closePath();
    ctx.fill();

    // Soft pale mint circle directly behind the pet
    ctx.fillStyle = '#D7EFE2';
    ctx.beginPath();
    ctx.arc(385, 1465, 255, 0, Math.PI * 2);
    ctx.fill();

    // 3 concentric subtle radar/signal arcs rising above the pet's ears
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.22)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(365, 1285, 175 + i * 44, -Math.PI * 0.72, -Math.PI * 0.27);
      ctx.stroke();
    }

    // Playful comic accent shapes framing the upper headline
    drawStarburst(ctx, 150, 215, 138, 70, 12, VET_NOT_PALETTE.red);
    drawZigZagBolt(ctx, 935, 225, 0.88, VET_NOT_PALETTE.goldBright);

    // Crisp tilted accent dashes around headline (kept outside text safe area)
    drawAccentDash(ctx, 118, 825, 240, 800, VET_NOT_PALETTE.teal, 13);
    drawAccentDash(ctx, 835, 795, 975, 768, VET_NOT_PALETTE.red, 13);
    drawAccentDash(ctx, 42, 535, 92, 518, VET_NOT_PALETTE.red, 11);
    drawAccentDash(ctx, 46, 492, 78, 480, VET_NOT_PALETTE.goldBright, 11);
    drawAccentDash(ctx, 988, 502, 1044, 484, VET_NOT_PALETTE.teal, 11);
    drawAccentDash(ctx, 996, 545, 1042, 532, VET_NOT_PALETTE.red, 11);

    // Hero 2-line tilted sticker headline
    drawStickerHeadline(ctx, headline, W / 2, 515, W - 110, fontFamily);

    // Ground soft shadows under hero pet & owner
    const isCat = petId === 'VETNOT_CAT_01';
    const petX = isCat ? 415 : 355;
    const petY = isCat ? 1745 : 1742;
    const petScale = isCat ? 3.05 : 2.68;

    ctx.fillStyle = 'rgba(11, 47, 58, 0.13)';
    ctx.beginPath();
    ctx.ellipse(petX + 10, 1758, isCat ? 210 : 220, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(815, 1765, 165, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hero pet on left (large expressive scale with full tail inside frame!)
    const petAnchors = drawVetNotCharacter(ctx, {
      id: petId,
      x: petX,
      y: petY,
      scale: petScale,
      angle: 'frontThreeQuarter',
      expression: 'curious',
      animation: 'sit',
      tailPose,
      timeSec: 0.4,
    });

    // Opening owner character on right gently petting top/side of pet's head (clear of eyes!)
    const ownerTarget = petAnchors
      ? isCat
        ? { x: petAnchors.headAnchor.x + 115, y: petAnchors.headAnchor.y + 8 }
        : { x: petAnchors.headAnchor.x + 28, y: petAnchors.headAnchor.y - 42 }
      : { x: 540, y: 1320 };
    drawVetNotCharacter(ctx, {
      id: ownerId,
      x: 815,
      y: 1755,
      scale: 2.15,
      angle: 'sideLeft',
      expression: 'happy',
      animation: 'petting',
      timeSec: 0.4,
      ikTarget: ownerTarget,
    });
  }

  ctx.restore();
}
