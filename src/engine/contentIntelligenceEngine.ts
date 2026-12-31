import { MoodAtmosphere } from './brandPalette.ts';

export type VetNotCategoryId =
  | 'catBehavior'
  | 'dogBehavior'
  | 'surprisingTraits'
  | 'petHealth'
  | 'mythsVsFacts'
  | 'anatomy'
  | 'physiology'
  | 'senses'
  | 'nutrition'
  | 'welfare'
  | 'clinicalWarnings'
  | 'vetEmergencies'
  | 'humanAnimalBond';

export interface CategoryProfile {
  id: VetNotCategoryId;
  label: string;
  mood: MoodAtmosphere;
  allowLoop: boolean;
  ctaPriority: 'educational' | 'clinical';
  targetTempoDesc: string;
}

export const VET_NOT_CATEGORIES: Record<VetNotCategoryId, CategoryProfile> = {
  catBehavior: {
    id: 'catBehavior',
    label: 'Kedi Davranışları',
    mood: 'curious',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Meraklı, akıcı ve ev içi gözlem odaklı',
  },
  dogBehavior: {
    id: 'dogBehavior',
    label: 'Köpek Davranışları',
    mood: 'warm',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Sıcak, güven bağı ve beden dili odaklı',
  },
  surprisingTraits: {
    id: 'surprisingTraits',
    label: 'Şaşırtıcı Özellikler',
    mood: 'curious',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Yüksek merak kancası, sade benzetmeli',
  },
  petHealth: {
    id: 'petHealth',
    label: 'Genel Hayvan Sağlığı',
    mood: 'scientific',
    allowLoop: false,
    ctaPriority: 'clinical',
    targetTempoDesc: 'Dengeli, önleyici hekimlik odaklı',
  },
  mythsVsFacts: {
    id: 'mythsVsFacts',
    label: 'Doğru Bilinen Yanlışlar',
    mood: 'clinical',
    allowLoop: false,
    ctaPriority: 'clinical',
    targetTempoDesc: 'Miti hızla çürüten net bilimsel düzeltme',
  },
  anatomy: {
    id: 'anatomy',
    label: 'Anatomi',
    mood: 'scientific',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Görsel kesit ve net etiketlerle açıklayıcı',
  },
  physiology: {
    id: 'physiology',
    label: 'Fizyoloji',
    mood: 'scientific',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Neden-sonuç zinciri sade tutularak anlatılır',
  },
  senses: {
    id: 'senses',
    label: 'Duyular',
    mood: 'curious',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'İnsan duyularıyla karşılaştırmalı anlatım',
  },
  nutrition: {
    id: 'nutrition',
    label: 'Beslenme',
    mood: 'clinical',
    allowLoop: false,
    ctaPriority: 'clinical',
    targetTempoDesc: 'Güvenli/sakıncalı ayrımı net vurgulanır',
  },
  welfare: {
    id: 'welfare',
    label: 'Refah & Yaşam Alanı',
    mood: 'warm',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Pratik ev düzenlemesi ve stres azaltımı',
  },
  clinicalWarnings: {
    id: 'clinicalWarnings',
    label: 'Klinik Uyarı İşaretleri',
    mood: 'clinical',
    allowLoop: false,
    ctaPriority: 'clinical',
    targetTempoDesc: 'Ciddi, net, erken fark etme odaklı',
  },
  vetEmergencies: {
    id: 'vetEmergencies',
    label: 'Acil Durumlar',
    mood: 'alert',
    allowLoop: false,
    ctaPriority: 'clinical',
    targetTempoDesc: 'Hızlı, telaşsız ama net hekime yönlendirme',
  },
  humanAnimalBond: {
    id: 'humanAnimalBond',
    label: 'İnsan-Hayvan Bağı',
    mood: 'warm',
    allowLoop: true,
    ctaPriority: 'educational',
    targetTempoDesc: 'Duygusal bağın bilimsel temeli',
  },
};

export interface GuardIssue {
  severity: 'error' | 'warning';
  rule: string;
  detail: string;
}

export interface EditorialQualityReport {
  checklistScore: number; // 0-100 editorial checklist score (NOT real YouTube retention)
  wordCount: number;
  estimatedDurationSec: number;
  isWithinTargetRange: boolean;
  hasVoiceover: boolean;
  scientificStatus: 'VERIFIED' | 'NEEDS_VERIFICATION' | 'UNVERIFIED';
  publishReady: boolean;
  issues: GuardIssue[];
  breakdown: {
    hook: number; // max 20
    audienceClarity: number; // max 15
    storyFlow: number; // max 15
    visualRichness: number; // max 15
    scientificSafety: number; // max 15
    payoff: number; // max 10
    shareability: number; // max 5
    closing: number; // max 5
  };
}

const EXAGGERATION_PATTERNS = [
  /%\s*100/i,
  /\bkesinlikle\b/i,
  /\bmucize\b/i,
  /\bher zaman tek sebep\b/i,
  /\basla yanılmaz\b/i,
];

const ANTHROPOMORPHISM_PATTERNS = [
  /\bintikam\b/i,
  /\binat(ç|c)ı\b/i,
  /\binat için\b/i,
  /\bözür diliyor\b/i,
  /\bsuçlu hissediyor\b/i,
  /\bküsüyor\b/i,
];

const AI_CLICHE_PATTERNS = [
  /\bmerhaba arkadaşlar\b/i,
  /\bbu videoda sizlere\b/i,
  /\bhemen inceleyelim\b/i,
  /\bunutmayın ki\b/i,
];

export function evaluateEditorialScript(params: {
  script: string;
  sceneCount: number;
  hasHookTitle: boolean;
  hasVoiceover: boolean;
  hasVerifiedSource: boolean;
}): EditorialQualityReport {
  const clean = params.script.trim();
  const words = clean ? clean.split(/\s+/) : [];
  const wordCount = words.length;
  // Turkish narration average ~2.35 words/sec
  const estimatedDurationSec = Number((wordCount / 2.35).toFixed(1));
  const issues: GuardIssue[] = [];

  for (const rx of EXAGGERATION_PATTERNS) {
    const m = clean.match(rx);
    if (m) {
      issues.push({
        severity: 'error',
        rule: 'Abartılı Kesinlik Yasağı',
        detail: `"${m[0]}" ifadesi bilimsel iletişimde kullanılamaz; daha ölçülü bir ifade kullanın.`,
      });
    }
  }

  for (const rx of ANTHROPOMORPHISM_PATTERNS) {
    const m = clean.match(rx);
    if (m) {
      issues.push({
        severity: 'error',
        rule: 'Yanlış Antropomorfizm Yasağı',
        detail: `"${m[0]}" gibi insani niyet yükleyen ifadeler yerine davranış bilimi terimleri kullanın.`,
      });
    }
  }

  for (const rx of AI_CLICHE_PATTERNS) {
    const m = clean.match(rx);
    if (m) {
      issues.push({
        severity: 'warning',
        rule: 'AI Kalıp Giriş Tespiti',
        detail: `"${m[0]}" yerine doğrudan merak uyandıran bir cümle ile başlayın.`,
      });
    }
  }

  const sentences = clean.split(/[.!?…]+/).map((s) => s.trim()).filter(Boolean);
  const longSentences = sentences.filter((s) => s.split(/\s+/).length > 18);
  if (longSentences.length > 0) {
    issues.push({
      severity: 'warning',
      rule: 'Cümle Akıcılığı',
      detail: `${longSentences.length} cümle 18 kelimeden uzun; nefes ve altyazı okunabilirliği için kısaltmanız önerilir.`,
    });
  }

  if (!params.hasVerifiedSource) {
    issues.push({
      severity: 'warning',
      rule: 'Bilimsel Kaynak Kapısı',
      detail: 'Veterinerlik kaynağı henüz doğrulanmadı (NEEDS_VERIFICATION).',
    });
  }

  if (!params.hasVoiceover) {
    issues.push({
      severity: 'warning',
      rule: 'Seslendirme Eksik',
      detail: 'ElevenLabs (Zuhal) MP3 seslendirmesi yüklenmeden yayın hazır sayılmaz.',
    });
  }

  const hasError = issues.some((i) => i.severity === 'error');
  const scientificStatus = hasError
    ? 'UNVERIFIED'
    : params.hasVerifiedSource
      ? 'VERIFIED'
      : 'NEEDS_VERIFICATION';

  const hook = params.hasHookTitle && sentences.length > 0 ? 19 : 11;
  const audienceClarity = longSentences.length === 0 ? 14 : 11;
  const storyFlow = sentences.length >= 4 ? 14 : 9;
  const visualRichness = params.sceneCount >= 5 ? 14 : 9;
  const scientificSafety = hasError ? 4 : params.hasVerifiedSource ? 15 : 10;
  const payoff = sentences.length >= 3 ? 9 : 6;
  const shareability = wordCount >= 40 && wordCount <= 120 ? 5 : 3;
  const closing = 5;

  const checklistScore =
    hook +
    audienceClarity +
    storyFlow +
    visualRichness +
    scientificSafety +
    payoff +
    shareability +
    closing;

  const isWithinTargetRange =
    estimatedDurationSec >= 20 && estimatedDurationSec <= 48;

  const publishReady =
    !hasError && params.hasVerifiedSource && params.hasVoiceover && wordCount >= 20;

  return {
    checklistScore,
    wordCount,
    estimatedDurationSec,
    isWithinTargetRange,
    hasVoiceover: params.hasVoiceover,
    scientificStatus,
    publishReady,
    issues,
    breakdown: {
      hook,
      audienceClarity,
      storyFlow,
      visualRichness,
      scientificSafety,
      payoff,
      shareability,
      closing,
    },
  };
}

export const ANALYTICS_IMPORT_FIELDS = [
  'video_id',
  'title',
  'category',
  'published_at',
  'measurement_window_days',
  'duration_sec',
  'views',
  'impressions',
  'ctr_pct',
  'avg_view_duration_sec',
  'avg_percentage_viewed',
  'stayed_to_watch_pct',
  'swiped_away_pct',
  'retention_3s_pct',
  'retention_10s_pct',
  'likes',
  'comments',
  'shares',
  'subscribers_gained',
] as const;

export interface AnalyticsRow {
  video_id: string;
  title: string;
  category: string;
  published_at: string;
  measurement_window_days: number;
  duration_sec: number;
  views: number;
  stayed_to_watch_pct: number;
  avg_percentage_viewed: number;
  shares: number;
}

export function generateAnalyticsCsvTemplate(): string {
  const header = ANALYTICS_IMPORT_FIELDS.join(',');
  const sampleComment =
    '# Gerçek YouTube Studio verilerinizi buraya ekleyin. En az 10 video önerilir.';
  return `${header}\n${sampleComment}\n`;
}

export function parseAnalyticsCsv(csvText: string): {
  rows: AnalyticsRow[];
  warnings: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  if (lines.length < 2) {
    return {
      rows: [],
      warnings: ['CSV dosyasında veri satırı bulunamadı.'],
    };
  }
  const headers = lines[0].split(',').map((h) => h.trim());
  const idx = (name: string) => headers.indexOf(name);
  const rows: AnalyticsRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const videoId = cols[idx('video_id')] || `row-${i}`;
    rows.push({
      video_id: videoId,
      title: cols[idx('title')] || 'İsimsiz Video',
      category: cols[idx('category')] || 'petHealth',
      published_at: cols[idx('published_at')] || '',
      measurement_window_days: Number(cols[idx('measurement_window_days')] || 0),
      duration_sec: Number(cols[idx('duration_sec')] || 0),
      views: Number(cols[idx('views')] || 0),
      stayed_to_watch_pct: Number(cols[idx('stayed_to_watch_pct')] || 0),
      avg_percentage_viewed: Number(cols[idx('avg_percentage_viewed')] || 0),
      shares: Number(cols[idx('shares')] || 0),
    });
  }

  const warnings: string[] = [];
  if (rows.length < 10) {
    warnings.push(
      `Düşük örneklem uyarısı (${rows.length}/10 video): İstatistiksel kıyaslama için en az 10 video önerilir.`
    );
  }
  const windows = new Set(rows.map((r) => r.measurement_window_days).filter(Boolean));
  if (windows.size > 1) {
    warnings.push(
      'Farklı ölçüm pencereleri (measurement_window_days) tespit edildi; metrikleri doğrudan kıyaslarken dikkatli olun.'
    );
  }

  return { rows, warnings };
}
