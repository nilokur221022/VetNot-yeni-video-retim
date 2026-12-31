import { CharacterAnimation } from '../characters/characterRegistry.ts';
import { splitScriptIntoSentences } from './turkishTextNormalizer.ts';
import type { VetNotProject, VetNotSceneSpec } from './projectCatalog.ts';

export type VisualIntentType = NonNullable<VetNotSceneSpec['visualIntent']>;
export type RequiredSemanticProp = NonNullable<VetNotSceneSpec['requiredProps']>[number];
export type SceneMatchPolicy = NonNullable<VetNotSceneSpec['matchPolicy']>;

export interface SemanticExtraction {
  matchedKeywords: string[];
  visualIntent: VisualIntentType;
  expectedAnimations: CharacterAnimation[];
  suggestedAnimation: CharacterAnimation;
  requiredProps: RequiredSemanticProp[];
  confidence: 'high' | 'medium' | 'low';
}

export interface ResolvedSceneSemantic {
  sceneIndex: number;
  sceneId: string;
  sentenceText: string;
  extracted: SemanticExtraction;
  visualIntent: VisualIntentType;
  requiredProps: RequiredSemanticProp[];
  matchPolicy: SceneMatchPolicy;
  effectiveAnimation: CharacterAnimation;
  isAnimationAligned: boolean;
  requiresSemanticLayer: boolean;
}

export type SceneIntegrityIssueCode =
  | 'ANIMATION_MISMATCH'
  | 'VISUAL_INTENT_MISMATCH'
  | 'MISSING_REQUIRED_PROP'
  | 'CONSECUTIVE_DUPLICATE'
  | 'HOOK_ACTION_MISMATCH';

export interface SceneIntegrityIssue {
  code: SceneIntegrityIssueCode;
  severity: 'error' | 'warning';
  sceneIndex: number;
  sceneId: string;
  message: string;
  suggestion: string;
}

export interface ProjectIntegrityReport {
  projectId: string;
  isValid: boolean;
  score: number;
  issues: SceneIntegrityIssue[];
  resolvedScenes: ResolvedSceneSemantic[];
}

interface SemanticRule {
  id: VisualIntentType;
  keywords: string[];
  anyOf?: string[];
  allGroups?: string[][];
  excludeIf?: string[];
  expectedAnimations: CharacterAnimation[];
  suggestedAnimation: CharacterAnimation;
  requiredProps: RequiredSemanticProp[];
  priority: number;
}

const SEMANTIC_RULES: SemanticRule[] = [
  {
    id: 'kneading_blanket',
    keywords: ['yoğur', 'hamur', 'battaniye', 'yorgan', 'örtü'],
    allGroups: [
      ['yoğur', 'hamur'],
      ['battaniye', 'yorgan', 'örtü', 'minder'],
    ],
    expectedAnimations: ['kneadBlanket'],
    suggestedAnimation: 'kneadBlanket',
    requiredProps: ['blanket'],
    priority: 100,
  },
  {
    id: 'kneading_lap',
    keywords: ['yoğur', 'hamur', 'kucak', 'kucağ', 'üzeriniz', 'diziniz', 'sizi'],
    allGroups: [
      ['yoğur', 'hamur'],
      ['kucak', 'kucağ', 'üzeriniz', 'diziniz', 'huzurlu', 'güvende'],
    ],
    expectedAnimations: ['kneadLap', 'kneadBlanket'],
    suggestedAnimation: 'kneadLap',
    requiredProps: ['couchThrow'],
    priority: 95,
  },
  {
    id: 'paw_scent_closeup',
    keywords: ['pati', 'patiler', 'yastık', 'koku', 'bez', 'iz'],
    allGroups: [
      ['pati', 'patiler', 'yastık'],
      ['koku', 'bez', 'iz', 'bırak'],
    ],
    expectedAnimations: ['pawScentCheck'],
    suggestedAnimation: 'pawScentCheck',
    requiredProps: [],
    priority: 92,
  },
  {
    id: 'lactose_warning',
    keywords: ['süt', 'laktoz', 'ishal', 'kusma', 'sindirim'],
    anyOf: ['süt', 'laktoz'],
    excludeIf: ['süt em', 'anne sütü', 'süt akış', 'annenin sütü', 'annelerinden süt'],
    expectedAnimations: ['stopGesture', 'crouchHide', 'sit'],
    suggestedAnimation: 'stopGesture',
    requiredProps: ['milkBowl'],
    priority: 88,
  },
  {
    id: 'vet_triage',
    keywords: ['veteriner', 'klinik', 'muayene', 'hekim', 'doktor'],
    anyOf: ['veteriner', 'klinik', 'muayene', 'hekim', 'doktor'],
    expectedAnimations: ['explainClinic', 'stopGesture', 'sit'],
    suggestedAnimation: 'explainClinic',
    requiredProps: ['stethoscope'],
    priority: 85,
  },
  {
    id: 'scent_marking',
    keywords: ['tırmala', 'tırman', 'tırnak', 'koltuk'],
    anyOf: ['tırmala', 'tırmalama', 'tırnak'],
    expectedAnimations: ['scratchPost', 'rubStretch'],
    suggestedAnimation: 'scratchPost',
    requiredProps: ['scratchPost'],
    priority: 84,
  },
  {
    id: 'scent_marking',
    keywords: ['koku', 'sürtün', 'yanak', 'çene', 'feromon', 'kuyruk dibi'],
    anyOf: ['sürtün', 'feromon', 'koku bez'],
    expectedAnimations: ['rubStretch', 'petting', 'sit'],
    suggestedAnimation: 'rubStretch',
    requiredProps: [],
    priority: 80,
  },
  {
    id: 'zoomies_energy',
    keywords: ['gece', 'koş', 'koşuştur', 'zoomie', 'fırla', 'enerji', 'dört nala'],
    allGroups: [
      ['gece', 'sabah', 'enerji', 'av'],
      ['koş', 'fırla', 'zoomie', 'enerji', 'zıpla'],
    ],
    expectedAnimations: ['runZoomies', 'pawPlay', 'walk'],
    suggestedAnimation: 'runZoomies',
    requiredProps: [],
    priority: 78,
  },
  {
    id: 'kneading_blanket',
    keywords: ['yoğur', 'hamur', 'masaj'],
    anyOf: ['yoğur', 'hamur'],
    expectedAnimations: ['kneadBlanket', 'kneadLap'],
    suggestedAnimation: 'kneadBlanket',
    requiredProps: ['blanket'],
    priority: 75,
  },
  {
    id: 'general_info',
    keywords: ['kutu', 'karton'],
    anyOf: ['kutu', 'karton'],
    expectedAnimations: ['sit', 'liePurr', 'headTilt'],
    suggestedAnimation: 'sit',
    requiredProps: ['cardboardBox'],
    priority: 60,
  },
];

function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectMatches(text: string, terms: string[]): string[] {
  const found: string[] = [];
  for (const term of terms) {
    if (text.includes(term)) {
      found.push(term);
    }
  }
  return found;
}

export function extractSemanticIntent(rawText: string): SemanticExtraction {
  const text = normalizeTr(rawText);
  if (!text) {
    return {
      matchedKeywords: [],
      visualIntent: 'general_info',
      expectedAnimations: [],
      suggestedAnimation: 'sit',
      requiredProps: [],
      confidence: 'low',
    };
  }

  let bestRule: SemanticRule | null = null;
  let bestScore = 0;
  let bestMatched: string[] = [];

  for (const rule of SEMANTIC_RULES) {
    if (rule.excludeIf && rule.excludeIf.some((ex) => text.includes(ex))) {
      continue;
    }

    let matchesGroup = true;
    const matched = new Set<string>();

    if (rule.allGroups && rule.allGroups.length > 0) {
      for (const group of rule.allGroups) {
        const gMatches = collectMatches(text, group);
        if (gMatches.length === 0) {
          matchesGroup = false;
          break;
        }
        gMatches.forEach((m) => matched.add(m));
      }
    } else if (rule.anyOf && rule.anyOf.length > 0) {
      const aMatches = collectMatches(text, rule.anyOf);
      if (aMatches.length === 0) {
        matchesGroup = false;
      } else {
        aMatches.forEach((m) => matched.add(m));
      }
    } else {
      matchesGroup = false;
    }

    if (!matchesGroup) continue;

    // Bonus for extra supporting keywords in the same rule
    collectMatches(text, rule.keywords).forEach((m) => matched.add(m));
    const score = rule.priority + matched.size * 3;
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
      bestMatched = Array.from(matched);
    }
  }

  if (!bestRule) {
    return {
      matchedKeywords: [],
      visualIntent: 'general_info',
      expectedAnimations: [],
      suggestedAnimation: 'sit',
      requiredProps: [],
      confidence: 'low',
    };
  }

  return {
    matchedKeywords: bestMatched,
    visualIntent: bestRule.id,
    expectedAnimations: bestRule.expectedAnimations,
    suggestedAnimation: bestRule.suggestedAnimation,
    requiredProps: bestRule.requiredProps,
    confidence: bestMatched.length >= 2 ? 'high' : 'medium',
  };
}

function getSentenceTextForScene(
  sentences: string[],
  scene: VetNotSceneSpec,
  sceneIndex: number,
  sceneCount: number
): string {
  if (sentences.length === 0) {
    return `${scene.label} ${scene.cardTitle} ${scene.cardSubtitle ?? ''}`;
  }

  if (Array.isArray(scene.sentenceRange)) {
    const start = Math.max(0, Math.min(sentences.length - 1, scene.sentenceRange[0]));
    const end = Math.max(start, Math.min(sentences.length - 1, scene.sentenceRange[1]));
    return sentences.slice(start, end + 1).join(' ');
  }

  if (sentences.length >= sceneCount) {
    const start = Math.floor((sceneIndex / sceneCount) * sentences.length);
    const end =
      sceneIndex === sceneCount - 1
        ? sentences.length - 1
        : Math.max(start, Math.floor(((sceneIndex + 1) / sceneCount) * sentences.length) - 1);
    return sentences.slice(start, end + 1).join(' ');
  }

  const mappedIdx = Math.min(
    sentences.length - 1,
    Math.floor((sceneIndex / Math.max(1, sceneCount)) * sentences.length)
  );
  return sentences[mappedIdx] ?? '';
}

const ANIMATION_TO_INTENT: Partial<Record<CharacterAnimation, VisualIntentType>> = {
  kneadBlanket: 'kneading_blanket',
  kneadLap: 'kneading_lap',
  pawScentCheck: 'paw_scent_closeup',
  scratchPost: 'scent_marking',
  rubStretch: 'scent_marking',
  runZoomies: 'zoomies_energy',
  explainClinic: 'vet_triage',
};

const SEMANTIC_ANIMATIONS = new Set<CharacterAnimation>([
  'kneadBlanket',
  'kneadLap',
  'pawScentCheck',
  'scratchPost',
]);

export function sceneRequiresDedicatedSemanticLayer(
  scene: VetNotSceneSpec,
  semantic?: ResolvedSceneSemantic
): boolean {
  if (SEMANTIC_ANIMATIONS.has(scene.animation)) return true;
  if (semantic && SEMANTIC_ANIMATIONS.has(semantic.effectiveAnimation)) return true;
  const intent = scene.visualIntent ?? semantic?.visualIntent;
  return (
    intent === 'kneading_blanket' ||
    intent === 'kneading_lap' ||
    intent === 'paw_scent_closeup'
  );
}

export function resolveSceneSemanticSpec(
  scene: VetNotSceneSpec,
  sentenceText: string,
  sceneIndex: number
): ResolvedSceneSemantic {
  const combinedSource = `${sentenceText} ${scene.label} ${scene.cardTitle}`.trim();
  const extracted = extractSemanticIntent(combinedSource);
  const matchPolicy: SceneMatchPolicy = scene.matchPolicy ?? 'guided';
  const visualIntent: VisualIntentType = scene.visualIntent ?? extracted.visualIntent;

  const mergedProps = new Set<RequiredSemanticProp>([
    ...(scene.requiredProps ?? []),
    ...(matchPolicy === 'card_only' ? [] : extracted.requiredProps),
  ]);
  const requiredProps = Array.from(mergedProps);

  const isAnimationAligned =
    extracted.expectedAnimations.length === 0 ||
    extracted.expectedAnimations.includes(scene.animation) ||
    matchPolicy === 'card_only';

  const effectiveAnimation: CharacterAnimation =
    matchPolicy === 'strict' &&
    !isAnimationAligned &&
    extracted.confidence !== 'low' &&
    extracted.expectedAnimations.length > 0
      ? extracted.suggestedAnimation
      : scene.animation;

  const requiresSemanticLayer =
    SEMANTIC_ANIMATIONS.has(effectiveAnimation) ||
    visualIntent === 'kneading_blanket' ||
    visualIntent === 'kneading_lap' ||
    visualIntent === 'paw_scent_closeup';

  return {
    sceneIndex,
    sceneId: scene.id,
    sentenceText,
    extracted,
    visualIntent,
    requiredProps,
    matchPolicy,
    effectiveAnimation,
    isAnimationAligned,
    requiresSemanticLayer,
  };
}

function doesSceneSupportProp(scene: VetNotSceneSpec, prop: RequiredSemanticProp): boolean {
  switch (prop) {
    case 'blanket':
      return (
        scene.animation === 'kneadBlanket' ||
        scene.visualIntent === 'kneading_blanket' ||
        Boolean(scene.hasCushion)
      );
    case 'couchThrow':
      return (
        scene.animation === 'kneadLap' ||
        scene.visualIntent === 'kneading_lap' ||
        scene.animation === 'petting'
      );
    case 'milkBowl':
      return (
        scene.preset === 'milkMythHook' ||
        scene.preset === 'lactoseGut' ||
        scene.roomProp === 'foodWaterBowls' ||
        scene.visualIntent === 'lactose_warning'
      );
    case 'stethoscope':
      return (
        Boolean(scene.isClinicalClosing) ||
        scene.preset === 'clinicalClosing' ||
        scene.secondaryCharacter === 'VETNOT_VET_FEMALE_01' ||
        scene.visualIntent === 'vet_triage'
      );
    case 'scratchPost':
      return (
        scene.animation === 'scratchPost' ||
        scene.preset === 'starterScratch' ||
        scene.roomProp === 'scratchPost'
      );
    case 'cardboardBox':
      return (
        Boolean(scene.hasShelter) ||
        scene.preset === 'purrHideShelter' ||
        scene.preset === 'shelterMaterialCard' ||
        scene.roomProp === 'cardboardBox' ||
        scene.roomProp === 'litterBox'
      );
    default:
      return true;
  }
}

export function validateProjectSceneIntegrity(project: VetNotProject): ProjectIntegrityReport {
  const sentences = splitScriptIntoSentences(project.script);
  const scenes = project.scenes ?? [];
  const issues: SceneIntegrityIssue[] = [];
  const resolvedScenes: ResolvedSceneSemantic[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const sentenceText = getSentenceTextForScene(sentences, scene, i, scenes.length);
    const resolved = resolveSceneSemanticSpec(scene, sentenceText, i);
    resolvedScenes.push(resolved);

    const policy = resolved.matchPolicy;
    const isStrict = policy === 'strict';
    const isCardOnly = policy === 'card_only';

    // 1. Visual intent check vs explicit animation
    if (
      !isCardOnly &&
      resolved.extracted.visualIntent !== 'general_info' &&
      scene.visualIntent &&
      scene.visualIntent !== resolved.extracted.visualIntent &&
      resolved.extracted.confidence === 'high'
    ) {
      issues.push({
        code: 'VISUAL_INTENT_MISMATCH',
        severity: isStrict ? 'error' : 'warning',
        sceneIndex: i,
        sceneId: scene.id,
        message: `Sahne "${scene.id}" visualIntent="${scene.visualIntent}" ancak anlatım "${resolved.extracted.visualIntent}" (${resolved.extracted.matchedKeywords.join(', ')}) gerektiriyor.`,
        suggestion: `visualIntent değerini "${resolved.extracted.visualIntent}" olarak güncelleyin.`,
      });
    }

    // 2. Animation alignment check against narration actions
    if (
      !isCardOnly &&
      resolved.extracted.expectedAnimations.length > 0 &&
      !resolved.isAnimationAligned &&
      resolved.extracted.confidence !== 'low'
    ) {
      issues.push({
        code: 'ANIMATION_MISMATCH',
        severity: isStrict ? 'error' : 'warning',
        sceneIndex: i,
        sceneId: scene.id,
        message: `Sahne "${scene.id}" animasyonu "${scene.animation}", fakat anlatım "${resolved.extracted.matchedKeywords.join(', ')}" içeriyor.`,
        suggestion: `animation değerini "${resolved.extracted.suggestedAnimation}" (veya ${resolved.extracted.expectedAnimations.join(' / ')}) yapın.`,
      });
    }

    // 3. Required props check
    if (!isCardOnly && resolved.requiredProps.length > 0) {
      for (const prop of resolved.requiredProps) {
        if (!doesSceneSupportProp(scene, prop)) {
          issues.push({
            code: 'MISSING_REQUIRED_PROP',
            severity: isStrict ? 'error' : 'warning',
            sceneIndex: i,
            sceneId: scene.id,
            message: `Sahne "${scene.id}" için "${prop}" propu bekleniyor ancak sahnede tanımlı değil.`,
            suggestion: `requiredProps içine "${prop}" ekleyin ve ilgili animasyon/katmanı (${resolved.extracted.suggestedAnimation}) etkinleştirin.`,
          });
        }
      }
    }

    // 4. Consecutive duplicate preset + animation check
    if (i > 0) {
      const prev = scenes[i - 1];
      if (prev.preset === scene.preset && prev.animation === scene.animation) {
        issues.push({
          code: 'CONSECUTIVE_DUPLICATE',
          severity: 'warning',
          sceneIndex: i,
          sceneId: scene.id,
          message: `Ardışık sahneler ("${prev.id}" ve "${scene.id}") aynı preset ("${scene.preset}") ve animasyonu ("${scene.animation}") tekrar ediyor.`,
          suggestion: `Görsel monotonluğu önlemek için "${scene.id}" sahnesinde farklı bir preset veya animasyon kullanın.`,
        });
      }
    }
  }

  // 5. Hook (first scene) main-action check
  if (scenes.length > 0) {
    const hookScene = scenes[0];
    const hookExtraction = extractSemanticIntent(
      `${sentences[0] ?? ''} ${project.title} ${hookScene.cardTitle}`
    );
    const hookIntentFromAnim = ANIMATION_TO_INTENT[hookScene.animation];

    if (
      hookExtraction.visualIntent !== 'general_info' &&
      hookExtraction.expectedAnimations.length > 0 &&
      !hookExtraction.expectedAnimations.includes(hookScene.animation) &&
      hookScene.visualIntent !== hookExtraction.visualIntent &&
      hookIntentFromAnim !== hookExtraction.visualIntent
    ) {
      issues.push({
        code: 'HOOK_ACTION_MISMATCH',
        severity: hookScene.matchPolicy === 'strict' ? 'error' : 'warning',
        sceneIndex: 0,
        sceneId: hookScene.id,
        message: `Kanca (ilk sahne "${hookScene.id}") videonun ana eylemini ("${hookExtraction.visualIntent}") göstermiyor; mevcut animasyon: "${hookScene.animation}".`,
        suggestion: `İlk karede hareket ve konu bütünlüğü için animation="${hookExtraction.suggestedAnimation}" ve visualIntent="${hookExtraction.visualIntent}" kullanın.`,
      });
    }
  }

  let score = 100;
  for (const issue of issues) {
    score -= issue.severity === 'error' ? 18 : 8;
  }
  score = Math.max(0, score);

  const hasError = issues.some((it) => it.severity === 'error');
  return {
    projectId: project.id,
    isValid: !hasError,
    score,
    issues,
    resolvedScenes,
  };
}
