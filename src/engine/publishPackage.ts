import type { VetNotProject } from './projectCatalog.ts';

export type ClosingCalloutType =
  | 'choice'
  | 'observation'
  | 'experience'
  | 'series'
  | 'share';

export const CLOSING_CALLOUT_TYPE_LABELS: Record<ClosingCalloutType, string> = {
  choice: 'Seçimli Yorum',
  observation: 'Gözlem Sorusu',
  experience: 'Deneyim Paylaşımı',
  series: 'Seri Devamı',
  share: 'Kişiye Özel Paylaşım',
};

export interface ClosingLedgerEntry {
  projectId: string;
  title: string;
  closingText: string;
  type: ClosingCalloutType;
  verb: string;
  pattern: string;
}

export interface ClosingRuleCheckResult {
  valid: boolean;
  violations: string[];
}

export interface PublishPackageData {
  primaryTitle: string;
  alternatives: [string, string, string];
  description: string;
  viralHashtags: string;
  youtubeTags: string;
  pinnedComment: string;
}

export const V41_DISCLAIMER_LINE =
  'Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez, şüphede veteriner hekime başvurun.';

/**
 * Kapanış Çağrısı Defteri — Initial snapshot of all 15 existing projects in Vet Not Studio.
 */
export const INITIAL_CLOSING_CALLOUT_LEDGER: ClosingLedgerEntry[] = [
  {
    projectId: 'catPurrMyth',
    title: 'Kedi Mırlaması Her Zaman Mutluluk mu?',
    closingText: 'Böyle bir durumda mutlaka veteriner hekiminize danışın.',
    type: 'observation',
    verb: 'danışın',
    pattern: 'koşul-ve-veteriner-yönlendirmesi',
  },
  {
    projectId: 'catBiteLick',
    title: 'Kediniz Sizi Isırıp Hemen Yalıyor mu?',
    closingText:
      'Isırması sertleşir ve sıklaşırsa, altta yatan bir ağrı ihtimaline karşı veteriner hekime danışın.',
    type: 'observation',
    verb: 'danışın',
    pattern: 'koşul-ve-veteriner-yönlendirmesi',
  },
  {
    projectId: 'catZoomies',
    title: "Kediniz Gece 3'te Neden Delice Koşuyor?",
    closingText:
      'Ancak aşırı miyavlama veya huzursuzluk eşlik ediyorsa veteriner hekiminize danışın.',
    type: 'observation',
    verb: 'danışın',
    pattern: 'koşul-ve-veteriner-yönlendirmesi',
  },
  {
    projectId: 'dogDisease',
    title: 'Kendinizi Hasta Hissettiğinizde Köpeğiniz Yanınızdan Hiç Ayrılmıyor mu?',
    closingText: 'Ancak köpekler tanı testi değildir. Şüphede doktora başvurun.',
    type: 'observation',
    verb: 'başvurun',
    pattern: 'sınır-belirtme-ve-uzman-çağrısı',
  },
  {
    projectId: 'catMilkMyth',
    title: 'Kediler Süt İçer Diye Biliyorsanız Yanılıyorsunuz!',
    closingText:
      'İshal veya kusma yirmi dört saatten uzun sürerse vakit kaybetmeden veteriner hekiminize başvurun.',
    type: 'observation',
    verb: 'başvurun',
    pattern: 'koşul-ve-veteriner-yönlendirmesi',
  },
  {
    projectId: 'catPropsCtaDemo',
    title: '[ÖRNEK PROTOTİP] Kedin Neden Klavyeye & Kutuya Bayılır?',
    closingText:
      'Peki senin kedin en çok hangisini yapıyor: kutuya mı giriyor, klavyeye mi yatıyor?',
    type: 'choice',
    verb: 'yapıyor',
    pattern: 'iki-seçenekli-soru',
  },
  {
    projectId: 'catMechanismCardsDemo',
    title: '[ÖRNEK PROTOTİP 2] Tek Mekanizma & 4 Yeni Diyagram Kartı',
    closingText:
      'Kışlık kedi evinde ise nem tutan pamuk yerine ısı yalıtımlı köpük ve kuru saman sıcak tutar.',
    type: 'observation',
    verb: 'tutar',
    pattern: 'bilgi-cümlesi-kapanışı',
  },
  {
    projectId: 'catTabbyMyth',
    title: 'Tekir Bir Kedi Cinsi mi? (Tabby Gerçeği)',
    closingText: 'Peki sizin kediniz hangi desende: klasik tekir mi, yoksa sarman mı?',
    type: 'choice',
    verb: 'hangi',
    pattern: 'iki-seçenekli-soru',
  },
  {
    projectId: 'catLegRubbing',
    title: 'Kediniz Neden Ayaklarınıza Sürtünüyor? (Sandığınızdan Farklı!)',
    closingText:
      'Peki sizin kediniz en çok ne zaman ayaklarınıza sürtünüyor? Eve döndüğünüzde mi, yoksa mama saatinde mi?',
    type: 'choice',
    verb: 'sürtünüyor',
    pattern: 'iki-seçenekli-soru',
  },
  {
    projectId: 'catStarterKitDemo',
    title: '[TEST] Kedi Sahiplenirken Başlangıç Seti (5 Temel Eşya)',
    closingText:
      'Peki sizce yeni kedi için en kritik eşya hangisi: taşıma çantası mı, kum ve mama seti mi?',
    type: 'choice',
    verb: 'hangisi',
    pattern: 'iki-seçenekli-soru',
  },
  {
    projectId: 'catAdoptionChecklistTest',
    title: 'Kedi Sahiplenmeden Önce Bilmeniz Gerekenler (15 Yıllık Sorumluluk)',
    closingText: 'Sizin kedinizle ilk gününüz nasıldı? Yorumlarda paylaşın.',
    type: 'experience',
    verb: 'paylaşın',
    pattern: 'açık-uçlu-deneyim-paylaş',
  },
  {
    projectId: 'dogToxicFoods16x9',
    title: 'Köpekler İçin En Tehlikeli 4 Ev Yiyeceği & İlk 5 Dakika Planı',
    closingText: 'Aynı konuyu kediler için de anlatmamı ister misiniz? Cevabınızı yorumlarda bekliyorum.',
    type: 'series',
    verb: 'bekliyorum',
    pattern: 'seri-devam-sorusu',
  },
  {
    projectId: 'dogEarSwabHazard',
    title: 'Köpeğinizin Kulağını Pamuklu Çubukla Temizlemeyin! Sebebi Çoğu Kişinin Bilmediği Şey',
    closingText: 'Siz köpeğinizin kulak bakımını nasıl yapıyorsunuz? Yorumlarda yazın.',
    type: 'experience',
    verb: 'yazın',
    pattern: 'açık-uçlu-soru-yaz',
  },
  {
    projectId: 'catTailLanguage',
    title: 'Kediniz Kuyruğunu Sallıyorsa Sevinçten Değil! İşte 4 Gizli Anlamı',
    closingText: 'Sizin kediniz kuyruğunu en çok nasıl tutuyor? Yorumlarda yazın.',
    type: 'observation',
    verb: 'yazın',
    pattern: 'açık-uçlu-soru-yaz',
  },
  {
    projectId: 'catKneading',
    title: 'Kediniz Neden Hamur Yoğuruyor? İşte Gerçek Neden',
    closingText: 'Battaniyeyi mi yoksa sizi mi? Yorumlara yazın.',
    type: 'choice',
    verb: 'yazın',
    pattern: 'iki-seçenekli-soru-yaz',
  },
];

function normalizeForCompare(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validates a candidate closing callout against the v4.1 Kapanış Çağrısı Defteri rules.
 */
export function checkClosingCalloutRules(
  candidate: { closingText: string; type: ClosingCalloutType; verb: string; pattern: string },
  ledger: ClosingLedgerEntry[] = INITIAL_CLOSING_CALLOUT_LEDGER
): ClosingRuleCheckResult {
  const violations: string[] = [];
  const normCandidate = normalizeForCompare(candidate.closingText);
  const exactMatch = ledger.find((e) => normalizeForCompare(e.closingText) === normCandidate);
  if (exactMatch) {
    violations.push(`Defterde birebir aynı cümle mevcut: "${exactMatch.title}"`);
  }

  const lastFive = ledger.slice(-5);
  const normVerb = normalizeForCompare(candidate.verb);
  const normPattern = normalizeForCompare(candidate.pattern);

  if (lastFive.some((e) => normalizeForCompare(e.verb) === normVerb)) {
    violations.push(`Aynı eylem fiili ("${candidate.verb}") son 5 videoda kullanılmış.`);
  }
  if (lastFive.some((e) => normalizeForCompare(e.pattern) === normPattern)) {
    violations.push(`Aynı cümle kalıbı ("${candidate.pattern}") son 5 videoda kullanılmış.`);
  }

  const prev = ledger[ledger.length - 1];
  if (prev && prev.type === candidate.type) {
    violations.push(
      `Kapanış türü bir önceki videoyla aynı (${CLOSING_CALLOUT_TYPE_LABELS[candidate.type]}).`
    );
  }

  return { valid: violations.length === 0, violations };
}

function stripEmoji(input: string): string {
  return input
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampText(input: string, maxLen: number): string {
  const cleaned = stripEmoji(input);
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen).replace(/\s+\S*$/, '').trim();
}

/**
 * Curated v4.1 Yayın Paketi for the existing "Battaniyeyi mi" (catKneading) video.
 */
const CURATED_PUBLISH_PACKAGES: Record<string, PublishPackageData> = {
  catKneading: {
    primaryTitle: 'Kediniz Neden Hamur Yoğuruyor? İşte Gerçek Neden',
    alternatives: [
      'Kedi Hamur Yoğurma Hareketinin 3 Temel Sebebi',
      'Battaniye Yoğuran Kediniz Size Ne Anlatıyor?',
      'Kedilerde Yoğurma Davranışı: Normal mi, Uyarı mı?',
    ],
    description: [
      'Kediniz battaniyenizi ya da kucağınızı hamur gibi mi yoğuruyor? Bu kedi hamur yoğurma hareketinin ardında şımarıklık değil, yavruluktan gelen bir içgüdü vardır.',
      'Yavru kediler annelerinden süt emerken karın bölgesini yoğurarak beslenme refleksi geliştirir.',
      'Yetişkinlikte bu davranış rahatlık ve güven anlarında sürebilir; pati yastıklarındaki koku bezleri de iz bırakır.',
      'Davranış aniden aşırıya kaçıyor, tüy yolma veya huzursuzluk eşlik ediyorsa değerlendirme gerekir.',
      '',
      V41_DISCLAIMER_LINE,
      '',
      '#kedihamuryoğurma #kedidavranışı #kediler #veteriner #kedi #evcilhayvan #kedibakımı #vetnot',
    ].join('\n'),
    viralHashtags:
      '#kedihamuryoğurma #kedinedenyoğurur #kedidavranışı #kediler #kedibakımı #kedisağlığı #kediipuçları #veterinerhekim #evcilhayvan #kedipsikolojisi',
    youtubeTags:
      'kedi hamur yoğurma, kediniz neden hamur yoğuruyor, kedi neden yoğurur, kedi davranışları, kedi masaj yapma, kedi pati hareketi, kedi koku bezleri, kedi bebeklik refleksi, kedi bakımı, veteriner bilgilendirme, evcil hayvan sağlığı, vet not',
    pinnedComment: 'Kediniz yoğururken mırlıyor mu? (Evet / Hayır)',
  },
};

export function buildDefaultPublishPackage(project: VetNotProject): PublishPackageData {
  if (CURATED_PUBLISH_PACKAGES[project.id]) {
    return CURATED_PUBLISH_PACKAGES[project.id];
  }

  const baseTitle = clampText(project.youtube.primaryTitle || project.title, 60);
  const alts = project.youtube.alternatives.slice(0, 3).map((a) => clampText(a, 60));
  while (alts.length < 3) {
    alts.push(clampText(`${project.title} (${alts.length + 1})`, 60));
  }

  const cleanTags = project.youtube.hashtags
    .map((h) => stripEmoji(h).trim())
    .filter(Boolean);
  const descTags = cleanTags.slice(0, 8);
  const extraTopicTags = project.youtube.keywords
    .map((k) => `#${k.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşıöç]/gi, '')}`)
    .filter((h) => h.length > 2 && !cleanTags.includes(h));
  const viralList = [...cleanTags, ...extraTopicTags].slice(0, 12);

  const descBody = stripEmoji(project.youtube.description || project.title);
  const description = [
    descBody,
    '',
    V41_DISCLAIMER_LINE,
    '',
    descTags.join(' '),
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .trim();

  const rawKeywords = [
    ...project.youtube.keywords,
    ...cleanTags.map((t) => t.replace(/^#/, '')),
    'vet not',
    'evcil hayvan',
  ];
  const uniqueKw = Array.from(
    new Set(rawKeywords.map((k) => stripEmoji(k).trim()).filter(Boolean))
  );
  let youtubeTags = '';
  for (const kw of uniqueKw) {
    const candidate = youtubeTags ? `${youtubeTags}, ${kw}` : kw;
    if (candidate.length > 400) break;
    youtubeTags = candidate;
  }

  const cleanPinned = stripEmoji(
    project.youtube.pinnedComment || 'Bu davranışı kendi dostunuzda gözlemlediniz mi? (Evet / Hayır)'
  );

  return {
    primaryTitle: baseTitle,
    alternatives: [alts[0], alts[1], alts[2]],
    description,
    viralHashtags: viralList.join(' '),
    youtubeTags,
    pinnedComment: cleanPinned,
  };
}

export function formatFullPublishPackage(pkg: PublishPackageData): string {
  return [
    '=== ANA BAŞLIK ===',
    pkg.primaryTitle.trim(),
    '',
    '=== ALTERNATİF BAŞLIKLAR ===',
    pkg.alternatives.map((a, i) => `${i + 1}. ${a.trim()}`).join('\n'),
    '',
    '=== AÇIKLAMA ===',
    pkg.description.trim(),
    '',
    '=== VİRAL ETİKETLER (HASHTAG) ===',
    pkg.viralHashtags.trim(),
    '',
    '=== YOUTUBE ETİKETLERİ ===',
    pkg.youtubeTags.trim(),
    '',
    '=== SABİT YORUM ===',
    pkg.pinnedComment.trim(),
  ].join('\n');
}

/**
 * Copies text via Clipboard API with iframe-safe textarea + execCommand fallback.
 */
export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for sandboxed iframes
    }
  }
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
  return false;
}
