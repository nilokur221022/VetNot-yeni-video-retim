export interface TimedWord {
  text: string;
  clean: string;
  start: number;
  end: number;
  isEmphasis: boolean;
}

const EMPHASIS_WORDS = new Set([
  'neden',
  'asla',
  'dikkat',
  'veteriner',
  'acil',
  'tehlike',
  'gercek',
  'gerçek',
  'bilimsel',
  'beyin',
  'koku',
  'enerji',
  'av',
  'laktoz',
  'ishal',
  'karanlik',
  'karanlık',
  'guven',
  'güven',
  'stres',
  'kanser',
  'sinyal',
  'gece',
  'sut',
  'süt',
  'koruma',
  'hastalık',
  'hastalik',
  'belirti',
  'uyarı',
  'uyari',
]);

export function toTurkishUpper(input: string): string {
  return input
    .replace(/i/g, 'İ')
    .replace(/ı/g, 'I')
    .replace(/ş/g, 'Ş')
    .replace(/ğ/g, 'Ğ')
    .replace(/ü/g, 'Ü')
    .replace(/ö/g, 'Ö')
    .replace(/ç/g, 'Ç')
    .toUpperCase();
}

export function toTurkishLower(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/Ş/g, 'ş')
    .replace(/Ğ/g, 'ğ')
    .replace(/Ü/g, 'ü')
    .replace(/Ö/g, 'ö')
    .replace(/Ç/g, 'ç')
    .toLowerCase();
}

export function toTurkishTitleCase(input: string): string {
  return input
    .split(/\s+/)
    .map((word) => {
      if (!word) return word;
      const lower = toTurkishLower(word);
      const first = toTurkishUpper(lower.charAt(0));
      return first + lower.slice(1);
    })
    .join(' ');
}

export function normalizeTurkishText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function tokenizeTimedWords(
  text: string,
  startSec: number,
  endSec: number
): TimedWord[] {
  const normalized = normalizeTurkishText(text);
  if (!normalized) return [];
  const rawWords = normalized.split(' ');
  const duration = Math.max(0.2, endSec - startSec);

  const weights = rawWords.map((w) => {
    const clean = w.replace(/[.,!?;:"'()…]/g, '');
    const base = Math.max(2.2, clean.length * 0.85);
    const pauseBoost = /[.,!?…]$/.test(w) ? 1.8 : 0;
    return base + pauseBoost;
  });

  const totalWeight = weights.reduce((acc, v) => acc + v, 0) || 1;
  let cursor = startSec;

  return rawWords.map((word, idx) => {
    const span = (weights[idx] / totalWeight) * duration;
    const wStart = cursor;
    const wEnd = idx === rawWords.length - 1 ? endSec : cursor + span;
    cursor = wEnd;
    const clean = toTurkishLower(word.replace(/[.,!?;:"'()…]/g, ''));
    return {
      text: word,
      clean,
      start: wStart,
      end: wEnd,
      isEmphasis: EMPHASIS_WORDS.has(clean),
    };
  });
}

export function splitScriptIntoSentences(script: string): string[] {
  const cleaned = normalizeTurkishText(script);
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+[.!?…]?/g) ?? [cleaned];
  return parts.map((s) => s.trim()).filter(Boolean);
}

/**
 * Aligns sentences proportionally or against measured silence midpoints from ffmpeg silencedetect.
 */
export function alignSentencesToTimeline(
  sentences: string[],
  totalDurationSec: number,
  silenceMidpoints: number[] = []
): Array<{ text: string; start: number; end: number; words: TimedWord[] }> {
  if (sentences.length === 0) return [];
  const dur = Math.max(1, totalDurationSec);

  if (silenceMidpoints.length === sentences.length - 1 && sentences.length > 1) {
    const boundaries = [0, ...silenceMidpoints, dur];
    return sentences.map((text, idx) => {
      const start = boundaries[idx];
      const end = boundaries[idx + 1];
      return {
        text,
        start,
        end,
        words: tokenizeTimedWords(text, start, end),
      };
    });
  }

  if (silenceMidpoints.length >= sentences.length - 1 && sentences.length > 1) {
    const chosen: number[] = [];
    for (let i = 1; i < sentences.length; i++) {
      const expected = (i / sentences.length) * dur;
      let best = silenceMidpoints[0];
      let bestDiff = Math.abs(best - expected);
      for (const mp of silenceMidpoints) {
        if (mp > (chosen[chosen.length - 1] ?? 0.3) + 0.3 && mp < dur - 0.3) {
          const diff = Math.abs(mp - expected);
          if (diff < bestDiff) {
            best = mp;
            bestDiff = diff;
          }
        }
      }
      chosen.push(best);
    }

    const boundaries = [0, ...chosen, dur];
    return sentences.map((text, idx) => {
      const start = boundaries[idx];
      const end = boundaries[idx + 1];
      return {
        text,
        start,
        end,
        words: tokenizeTimedWords(text, start, end),
      };
    });
  }

  const charWeights = sentences.map((s) => Math.max(8, s.length));
  const totalChars = charWeights.reduce((a, b) => a + b, 0) || 1;
  let cursor = 0;

  return sentences.map((text, idx) => {
    const slice = (charWeights[idx] / totalChars) * dur;
    const start = cursor;
    const end = idx === sentences.length - 1 ? dur : cursor + slice;
    cursor = end;
    return {
      text,
      start,
      end,
      words: tokenizeTimedWords(text, start, end),
    };
  });
}
