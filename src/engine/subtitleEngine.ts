import {
  CANVAS_WIDTH,
  CanvasFontFamily,
  VET_NOT_PALETTE,
  getCanvasFont,
  lerp,
} from './brandPalette.ts';
import {
  TimedWord,
  toTurkishLower,
  toTurkishTitleCase,
  toTurkishUpper,
} from './turkishTextNormalizer.ts';

export type SubtitleAppearance = 'outlined' | 'capsule' | 'band';
export type SubtitleAnimation = 'karaoke' | 'semanticKinetic' | 'reveal' | 'static';
export type SubtitleCaseMode = 'natural' | 'upper' | 'title' | 'lower';
export type SubtitleFontKind = CanvasFontFamily;
export type SubtitlePosition = 'bottom' | 'midLow' | 'top';

export interface SubtitleSettings {
  showSubtitles: boolean;
  appearance: SubtitleAppearance;
  outlineWidth: number; // 10 - 26 px, default 18
  anim: SubtitleAnimation;
  fontSize: number; // 36 - 84 px, base 56
  fontScalePct: number; // 80 - 130 %, default 100 (applies to cards & labels)
  caseMode: SubtitleCaseMode;
  fontFamily: SubtitleFontKind;
  cardBackground: 'paper' | 'soft' | 'outlined';
  // Dedicated subtitle overrides (default 'inherit' follows card settings)
  subtitleFontFamily?: 'inherit' | SubtitleFontKind;
  subtitleCaseMode?: 'inherit' | SubtitleCaseMode;
  subtitlePosition?: SubtitlePosition;
  highlightColor?: string;
  maxWordsPerPage?: number;
}

export const DEFAULT_SUBTITLE_SETTINGS: SubtitleSettings = {
  showSubtitles: true,
  appearance: 'outlined',
  outlineWidth: 18,
  anim: 'karaoke',
  fontSize: 56,
  fontScalePct: 100,
  caseMode: 'natural',
  fontFamily: 'rounded',
  cardBackground: 'paper',
  subtitleFontFamily: 'inherit',
  subtitleCaseMode: 'inherit',
  subtitlePosition: 'bottom',
  highlightColor: VET_NOT_PALETTE.goldBright,
  maxWordsPerPage: 3,
};

interface WrappedLine {
  words: TimedWord[];
  widths: number[];
  totalWidth: number;
}

export function formatTurkishCase(word: string, caseMode: SubtitleCaseMode): string {
  switch (caseMode) {
    case 'upper':
      return toTurkishUpper(word);
    case 'lower':
      return toTurkishLower(word);
    case 'title':
      return toTurkishTitleCase(word);
    default:
      return word;
  }
}

function wrapTimedWords(
  ctx: CanvasRenderingContext2D,
  words: TimedWord[],
  maxWidth: number,
  fontSize: number,
  fontFamily: SubtitleFontKind,
  caseMode: SubtitleCaseMode
): WrappedLine[] {
  ctx.font = getCanvasFont(900, fontSize, fontFamily);
  const spaceW = ctx.measureText(' ').width * 1.15;
  const lines: WrappedLine[] = [];
  let currentWords: TimedWord[] = [];
  let currentWidths: number[] = [];
  let currentTotal = 0;

  for (const w of words) {
    const label = formatTurkishCase(w.text, caseMode);
    const width = ctx.measureText(label).width;
    const nextTotal =
      currentWords.length === 0 ? width : currentTotal + spaceW + width;
    if (currentWords.length > 0 && nextTotal > maxWidth) {
      lines.push({
        words: currentWords,
        widths: currentWidths,
        totalWidth: currentTotal,
      });
      currentWords = [w];
      currentWidths = [width];
      currentTotal = width;
    } else {
      currentWords.push(w);
      currentWidths.push(width);
      currentTotal = nextTotal;
    }
  }

  if (currentWords.length > 0) {
    lines.push({
      words: currentWords,
      widths: currentWidths,
      totalWidth: currentTotal,
    });
  }

  return lines;
}

/**
 * Splits a long sentence into chunked pages so Shorts subtitles
 * always stay scannable in 1080x1920 without crowding the scene.
 */
function pickActiveWordWindow(
  words: TimedWord[],
  timeSec: number,
  chunkSize = 6
): TimedWord[] {
  const tolerance = chunkSize <= 3 ? 0 : 1;
  if (words.length <= chunkSize + tolerance) return words;
  const activeIdx = Math.max(
    0,
    words.findIndex((w) => timeSec >= w.start && timeSec <= w.end)
  );
  const resolvedIdx =
    activeIdx >= 0
      ? activeIdx
      : timeSec > words[words.length - 1].end
        ? words.length - 1
        : 0;
  const pageIdx = Math.floor(resolvedIdx / chunkSize);
  const start = pageIdx * chunkSize;
  return words.slice(start, start + chunkSize);
}

export function drawVetNotSubtitle(
  ctx: CanvasRenderingContext2D,
  words: TimedWord[],
  timeSec: number,
  settings: SubtitleSettings,
  hasBottomClinicalBand: boolean,
  canvasWidth = CANVAS_WIDTH,
  canvasHeight = 1920
): void {
  if (!settings.showSubtitles || !words || words.length === 0) return;

  const isWidescreen = canvasWidth > canvasHeight;
  const resolvedFont: SubtitleFontKind =
    settings.subtitleFontFamily && settings.subtitleFontFamily !== 'inherit'
      ? settings.subtitleFontFamily
      : settings.fontFamily;
  const resolvedCase: SubtitleCaseMode =
    settings.subtitleCaseMode && settings.subtitleCaseMode !== 'inherit'
      ? settings.subtitleCaseMode
      : settings.caseMode;
  const resolvedHighlight = settings.highlightColor || VET_NOT_PALETTE.goldBright;
  const resolvedMaxWords = settings.maxWordsPerPage ?? (isWidescreen ? 5 : 3);
  const rawFont = settings.fontSize * ((settings.fontScalePct ?? 100) / 100);
  const effectiveFontSize = Math.max(
    30,
    Math.min(104, Math.round(isWidescreen ? Math.min(54, rawFont * 0.92) : rawFont))
  );

  const activeWindow = pickActiveWordWindow(words, timeSec, resolvedMaxWords);
  const maxWidth = canvasWidth - (isWidescreen ? 200 : 140);
  const lines = wrapTimedWords(
    ctx,
    activeWindow,
    maxWidth,
    effectiveFontSize,
    resolvedFont,
    resolvedCase
  );
  if (lines.length === 0) return;

  const lineHeight = effectiveFontSize * 1.24;
  let baseCenterY: number;
  if (isWidescreen) {
    baseCenterY = hasBottomClinicalBand ? 950 : 972;
    if (settings.subtitlePosition === 'midLow') {
      baseCenterY = 928;
    } else if (settings.subtitlePosition === 'top') {
      baseCenterY = 148;
    }
  } else {
    baseCenterY = hasBottomClinicalBand ? 1390 : 1515;
    if (settings.subtitlePosition === 'midLow') {
      baseCenterY = hasBottomClinicalBand ? 1310 : 1365;
    } else if (settings.subtitlePosition === 'top') {
      baseCenterY = 665;
    }
  }

  const totalHeight = lines.length * lineHeight;
  const startY = baseCenterY - totalHeight / 2 + lineHeight / 2;

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  if (settings.appearance === 'capsule') {
    const widest = Math.max(...lines.map((l) => l.totalWidth));
    const padX = 44;
    const padY = isWidescreen ? 20 : 26;
    const boxW = Math.min(canvasWidth - 80, widest + padX * 2);
    const boxH = totalHeight + padY * 2;
    const boxX = (canvasWidth - boxW) / 2;
    const boxY = baseCenterY - boxH / 2;

    ctx.fillStyle = 'rgba(11, 47, 58, 0.90)';
    ctx.strokeStyle = VET_NOT_PALETTE.tealMid;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 28);
    ctx.fill();
    ctx.stroke();
  } else if (settings.appearance === 'band') {
    const padY = isWidescreen ? 18 : 24;
    const boxW = canvasWidth - 96;
    const boxH = totalHeight + padY * 2;
    const boxX = 48;
    const boxY = baseCenterY - boxH / 2;

    ctx.fillStyle = 'rgba(7, 13, 25, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 22);
    ctx.fill();
    ctx.stroke();
  }

  ctx.font = getCanvasFont(900, effectiveFontSize, resolvedFont);
  const spaceW = ctx.measureText(' ').width * 1.15;

  lines.forEach((line, lineIdx) => {
    const y = startY + lineIdx * lineHeight;
    let cursorX = (canvasWidth - line.totalWidth) / 2;

    line.words.forEach((w, wordIdx) => {
      const wordW = line.widths[wordIdx];
      const display = formatTurkishCase(w.text, resolvedCase);

      const isActive = timeSec >= w.start && timeSec <= w.end;
      const isSpoken = timeSec >= w.start;

      if (settings.anim === 'reveal' && !isSpoken) {
        cursorX += wordW + spaceW;
        return;
      }

      let scale = 1;
      let fill: string = VET_NOT_PALETTE.white;

      if (settings.anim === 'karaoke') {
        if (isActive) {
          fill = resolvedHighlight;
          const progress = Math.min(
            1,
            (timeSec - w.start) / Math.max(0.08, w.end - w.start)
          );
          scale = lerp(1.068, 1.03, progress);
        } else if (w.isEmphasis && isSpoken) {
          fill = resolvedHighlight === '#FFFFFF' ? '#FEF08A' : resolvedHighlight;
        }
      } else if (settings.anim === 'semanticKinetic') {
        if (isActive) {
          fill = w.isEmphasis ? resolvedHighlight : VET_NOT_PALETTE.mint;
          scale = w.isEmphasis ? 1.09 : 1.045;
        } else if (w.isEmphasis) {
          fill = resolvedHighlight;
        }
      } else if (settings.anim === 'reveal') {
        if (isActive) {
          fill = resolvedHighlight;
          scale = 1.04;
        }
      }

      const wordCenterX = cursorX + wordW / 2;
      ctx.save();
      ctx.translate(wordCenterX, y);
      ctx.scale(scale, scale);

      if (settings.appearance === 'outlined') {
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;

        // Soft ambient drop shadow
        ctx.save();
        ctx.translate(0, 6);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.lineWidth = settings.outlineWidth + 2;
        ctx.strokeText(display, -wordW / 2, 0);
        ctx.restore();

        // Crisp dark contour (#14181F)
        ctx.strokeStyle = VET_NOT_PALETTE.subtitleStroke;
        ctx.lineWidth = settings.outlineWidth;
        ctx.strokeText(display, -wordW / 2, 0);
      } else {
        ctx.lineJoin = 'round';
        ctx.strokeStyle = VET_NOT_PALETTE.ink;
        ctx.lineWidth = 5;
        ctx.strokeText(display, -wordW / 2, 0);
      }

      ctx.fillStyle = fill;
      ctx.fillText(display, -wordW / 2, 0);
      ctx.restore();

      cursorX += wordW + spaceW;
    });
  });

  ctx.restore();
}
