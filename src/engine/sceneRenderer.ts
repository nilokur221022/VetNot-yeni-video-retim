import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  VET_NOT_PALETTE,
  getCanvasDimensions,
  lerp,
  smootherstep01,
} from './brandPalette.ts';
import { renderWidescreenVetNotFrame } from './widescreenRenderer.ts';
import { renderReferenceProductionFrame } from './referenceTemplateRenderer.ts';
import {
  TimedWord,
  alignSentencesToTimeline,
  splitScriptIntoSentences,
} from './turkishTextNormalizer.ts';
import { SubtitleSettings, drawVetNotSubtitle } from './subtitleEngine.ts';
import { VetNotProject, VetNotSceneSpec } from './projectCatalog.ts';
import {
  CardTypographyOptions,
  drawAgeTableCard,
  drawClinicalClosingBand,
  drawCtaCommentClosingBand,
  drawDogEarCanalCard,
  drawFloatingHearts,
  drawGeneticsRatioCard,
  drawPaperBackdrop,
  drawPawTest3StepCard,
  drawProgressSlotsRow,
  drawRoomPropBack,
  drawRoomPropFront,
  drawShelterMaterialCard,
  drawSingleMechanismCard,
  drawSpeechBubble,
  drawTabbyForeheadMCard,
  drawTopBrandBar,
  drawVectorIcon,
  drawVetNotHookCard,
  drawVideoInfoCard,
  drawVideoRoomEnvironment,
  drawWarningPillBanner,
} from './visualStyleEngine.ts';
import {
  CharacterAnimation,
  CharacterExpression,
} from '../characters/characterRegistry.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import {
  ProjectIntegrityReport,
  ResolvedSceneSemantic,
  resolveSceneSemanticSpec,
  sceneRequiresDedicatedSemanticLayer,
  validateProjectSceneIntegrity,
} from './semanticSceneResolver.ts';

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export interface TimelineSceneSegment {
  scene: VetNotSceneSpec;
  start: number;
  end: number;
  semantic?: ResolvedSceneSemantic;
}

export interface TimelineSentenceSegment {
  text: string;
  start: number;
  end: number;
  words: TimedWord[];
}

export interface MasterTimeline {
  durationSec: number;
  sentences: TimelineSentenceSegment[];
  scenes: TimelineSceneSegment[];
  allWords: TimedWord[];
  integrity?: ProjectIntegrityReport;
}

export function buildMasterTimeline(project: VetNotProject): MasterTimeline {
  const sentencesRaw = splitScriptIntoSentences(project.script);
  const durationSec = Math.max(4, project.durationSec);
  const sentences = alignSentencesToTimeline(
    sentencesRaw,
    durationSec,
    project.silenceMidpoints ?? []
  );

  const sceneList = project.scenes.length > 0 ? project.scenes : [];
  const scenes: TimelineSceneSegment[] = [];

  if (sceneList.length > 0) {
    const usesExplicitRanges = sceneList.some((sc) => Array.isArray(sc.sentenceRange));
    if (usesExplicitRanges) {
      for (let i = 0; i < sceneList.length; i++) {
        const sc = sceneList[i];
        const range = sc.sentenceRange;
        if (range && sentences.length > 0) {
          const sIdxStart = Math.max(0, Math.min(sentences.length - 1, range[0]));
          const sIdxEnd = Math.max(sIdxStart, Math.min(sentences.length - 1, range[1]));
          const start = i === 0 ? 0 : sentences[sIdxStart].start;
          const end = i === sceneList.length - 1 ? durationSec : sentences[sIdxEnd].end;
          scenes.push({
            scene: sc,
            start,
            end: Math.max(start + 0.5, end),
          });
        } else {
          const prevEnd = scenes[scenes.length - 1]?.end ?? 0;
          scenes.push({
            scene: sc,
            start: prevEnd,
            end: i === sceneList.length - 1 ? durationSec : Math.min(durationSec, prevEnd + 4),
          });
        }
      }
    } else if (sentences.length >= sceneList.length) {
      for (let i = 0; i < sceneList.length; i++) {
        const sIdxStart = Math.floor((i / sceneList.length) * sentences.length);
        const sIdxEnd =
          i === sceneList.length - 1
            ? sentences.length - 1
            : Math.max(
                sIdxStart,
                Math.floor(((i + 1) / sceneList.length) * sentences.length) - 1
              );
        const start = i === 0 ? 0 : sentences[sIdxStart].start;
        const end = i === sceneList.length - 1 ? durationSec : sentences[sIdxEnd].end;
        scenes.push({
          scene: sceneList[i],
          start,
          end: Math.max(start + 0.5, end),
        });
      }
    } else {
      const slice = durationSec / sceneList.length;
      for (let i = 0; i < sceneList.length; i++) {
        scenes.push({
          scene: sceneList[i],
          start: i * slice,
          end: i === sceneList.length - 1 ? durationSec : (i + 1) * slice,
        });
      }
    }
  }

  const integrity = validateProjectSceneIntegrity(project);
  for (let i = 0; i < scenes.length; i++) {
    const seg = scenes[i];
    const resolvedFromReport = integrity.resolvedScenes[i];
    const sentenceText = sentences
      .filter((s) => s.end > seg.start && s.start < seg.end)
      .map((s) => s.text)
      .join(' ');
    seg.semantic =
      resolvedFromReport ?? resolveSceneSemanticSpec(seg.scene, sentenceText, i);
  }

  const allWords = sentences.flatMap((s) => s.words);
  return { durationSec, sentences, scenes, allWords, integrity };
}

function drawSemanticPropLayer(
  ctx: CanvasRenderingContext2D,
  scene: VetNotSceneSpec,
  localTime: number,
  clampedTime: number,
  semantic?: ResolvedSceneSemantic
): void {
  const effectiveAnim = semantic?.effectiveAnimation ?? scene.animation;
  const intent = scene.visualIntent ?? semantic?.visualIntent;
  const ink = VET_NOT_PALETTE.ink;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (effectiveAnim === 'kneadBlanket' || intent === 'kneading_blanket') {
    // Dedicated plush quilted blanket surface with rhythmic kneading dimples
    const bx = 540;
    const by = 1298;
    const pressL = Math.max(0, Math.sin(clampedTime * 5.2));
    const pressR = Math.max(0, Math.sin(clampedTime * 5.2 + Math.PI));

    // Soft cast shadow
    ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 76, 365, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blanket fold base
    ctx.fillStyle = VET_NOT_PALETTE.teal;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx - 350, by + 40);
    ctx.quadraticCurveTo(bx - 210, by - 48, bx, by - 36);
    ctx.quadraticCurveTo(bx + 220, by - 48, bx + 350, by + 40);
    ctx.quadraticCurveTo(bx + 220, by + 88, bx, by + 82);
    ctx.quadraticCurveTo(bx - 220, by + 88, bx - 350, by + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stitched quilt band
    ctx.strokeStyle = VET_NOT_PALETTE.mint;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(bx - 290, by + 16);
    ctx.quadraticCurveTo(bx, by - 12, bx + 290, by + 16);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left / right kneading pressure ripples
    const drawRipple = (rx: number, ry: number, amt: number) => {
      if (amt < 0.08) return;
      ctx.save();
      ctx.strokeStyle = VET_NOT_PALETTE.mint;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.25 + (1 - amt) * 0.55;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 28 + amt * 42, 10 + amt * 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };
    drawRipple(bx - 92, by - 10 + pressL * 10, pressL);
    drawRipple(bx + 92, by - 10 + pressR * 10, pressR);
  } else if (effectiveAnim === 'kneadLap' || intent === 'kneading_lap') {
    // Cream sofa throw draped across owner lap + warm heartbeat glow
    const lx = 540;
    const ly = 1308;
    const pulse = 0.5 + 0.5 * Math.sin(clampedTime * 4.1);

    ctx.fillStyle = 'rgba(100, 116, 139, 0.2)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 82, 345, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sofa cushion backing
    ctx.fillStyle = '#93C5FD';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(lx - 320, ly - 52, 640, 126, 48);
    ctx.fill();
    ctx.stroke();

    // Cream woven lap throw overlay
    ctx.fillStyle = VET_NOT_PALETTE.cream;
    ctx.beginPath();
    ctx.moveTo(lx - 260, ly - 46);
    ctx.quadraticCurveTo(lx, ly - 74 + pulse * 4, lx + 260, ly - 46);
    ctx.lineTo(lx + 240, ly + 68);
    ctx.quadraticCurveTo(lx, ly + 92, lx - 240, ly + 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm stitched hem
    ctx.strokeStyle = VET_NOT_PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(lx - 210, ly + 42);
    ctx.quadraticCurveTo(lx, ly + 60, lx + 210, ly + 42);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (effectiveAnim === 'pawScentCheck' || intent === 'paw_scent_closeup') {
    // Macro paw-pad inset badge with radiating #A7F3D0 scent waves
    const px = 805;
    const py = 1090;
    const entry = easeOutBack(Math.min(1, localTime / 0.45));
    const wavePhase = (clampedTime * 1.4) % 1;

    ctx.translate(px, py);
    ctx.scale(0.86 + entry * 0.14, 0.86 + entry * 0.14);

    // Outer macro circle
    ctx.fillStyle = VET_NOT_PALETTE.cream;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Accent ring
    ctx.strokeStyle = VET_NOT_PALETTE.teal;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 102, 0, Math.PI * 2);
    ctx.stroke();

    // Concentric mint scent waves
    for (let w = 0; w < 3; w++) {
      const wp = (wavePhase + w / 3) % 1;
      ctx.save();
      ctx.strokeStyle = VET_NOT_PALETTE.mint;
      ctx.lineWidth = 6 * (1 - wp * 0.45);
      ctx.globalAlpha = (1 - wp) * 0.85;
      ctx.beginPath();
      ctx.arc(0, 4, 42 + wp * 56, -Math.PI * 0.9, -Math.PI * 0.1);
      ctx.stroke();
      ctx.restore();
    }

    // Main paw pad + 3 toe beans
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 26, 36, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const beans = [
      [-32, -16],
      [0, -28],
      [32, -16],
    ];
    for (const [bx, by] of beans) {
      ctx.beginPath();
      ctx.ellipse(bx, by, 14, 17, bx * 0.008, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (effectiveAnim === 'scratchPost') {
    // Sisal vertical post cue badge on stage side
    const sx = 835;
    const sy = 1230;
    ctx.fillStyle = VET_NOT_PALETTE.cream;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(sx - 56, sy + 72, 112, 30, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D9B88C';
    ctx.beginPath();
    ctx.roundRect(sx - 24, sy - 110, 48, 186, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#926F3F';
    ctx.lineWidth = 3;
    for (let y = sy - 88; y <= sy + 60; y += 16) {
      ctx.beginPath();
      ctx.moveTo(sx - 20, y);
      ctx.lineTo(sx + 20, y + 6);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSceneCardAndProps(
  ctx: CanvasRenderingContext2D,
  scene: VetNotSceneSpec,
  localTime: number,
  sceneDuration: number,
  clampedTime: number,
  typography: CardTypographyOptions,
  semantic?: ResolvedSceneSemantic
): void {
  const p = Math.max(0, Math.min(1, localTime / Math.max(0.5, sceneDuration)));
  const cardBackground = typography.cardBackground ?? 'paper';

  if (sceneRequiresDedicatedSemanticLayer(scene, semantic)) {
    drawSemanticPropLayer(ctx, scene, localTime, clampedTime, semantic);
  }

  switch (scene.preset) {
    case 'purrHookCushion':
    case 'biteHookCushion':
    case 'hookZoomies':
    case 'dogSniffHook':
    case 'demoPropHook':
    case 'tabbyHook':
    case 'legRubHook':
    case 'starterHook':
    case 'adoptHook':
    case 'dogEarHook': {
      drawVetNotHookCard(
        ctx,
        scene.cardTitle,
        scene.cardSubtitle,
        scene.icon,
        205,
        VET_NOT_PALETTE.gold,
        cardBackground,
        typography
      );
      break;
    }

    case 'purrMythCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'YAYGIN YANILGI',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Çoğu Kişi Yanılıyor!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'SADECE MUTLULUK',
            subtitle: 'Tek duygu sanılır',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'ÇOK YÖNLÜ SİNYAL',
            subtitle: 'Keyif, stres ve ağrı',
            statusTag: 'GERÇEK',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'biteMythCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'YAYGIN YANILGI',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Özür Dilemiyor!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'PİŞMANLIK / ÖZÜR',
            subtitle: 'İnsani yorumlama',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'İÇGÜDÜ & İLETİŞİM',
            subtitle: 'Sosyal bakım & sınır',
            statusTag: 'GERÇEK',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'purrLoveBond': {
      drawVideoInfoCard(ctx, {
        pillText: '1 · KEYİF & GÜVEN MIRLAMASI',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Huzur & Bağ Kurma',
        connectorLabel: '+',
        cardBackground,
        typography,
        animTime: clampedTime,
        boxes: [
          {
            title: 'SEVGİ & TEMAS',
            subtitle: 'Okşarken rahatlama',
            icon: 'heart',
            iconColor: '#FB7185',
            tintColor: '#FFF1F2',
            tintBottomColor: '#FCE7F3',
            borderColor: '#F9A8D4',
            highlight: p < 0.5,
            highlightColor: '#FB7185',
          },
          {
            title: 'GÜVENLİ ORTAM',
            subtitle: 'Tanıdık yuva hissi',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p >= 0.5,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'biteSocialGroom': {
      drawVideoInfoCard(ctx, {
        pillText: '1. NEDEN · SOSYAL BAKIM (ALLOGROOMİNG)',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Sevgi & Güven Bağı',
        centerIllustration: p < 0.42 ? 'heartPulse' : 'groomCats',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: '1. Nazikçe Dişler',
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            borderColor: '#99F6E4',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: '2. Güvenle Yalar',
            tintColor: '#ECFDF5',
            tintBottomColor: '#D1FAE5',
            borderColor: '#6EE7B7',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'purrStress3Way': {
      const step = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      drawVideoInfoCard(ctx, {
        pillText: 'AYNI SES · FARKLI SEBEPLER',
        pillColor: VET_NOT_PALETTE.red,
        cardBackground,
        typography,
        animTime: clampedTime,
        boxes: [
          {
            title: '1. STRES',
            subtitle: 'Gerginlik anı',
            icon: 'lightning',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: step === 0,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: '2. KORKU / TEHDİT',
            subtitle: 'Güvensiz ortam',
            icon: 'warning',
            iconColor: '#F97316',
            tintColor: '#FFF7ED',
            tintBottomColor: '#FFEDD5',
            borderColor: '#FDBA74',
            highlight: step === 1,
            highlightColor: '#F97316',
          },
          {
            title: '3. AĞRI',
            subtitle: 'Fiziksel acı',
            icon: 'medicalCross',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: step === 2,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'purrWaveBio': {
      drawVideoInfoCard(ctx, {
        pillText: '25 - 150 HZ · BİYOLOJİK TİTREŞİM',
        pillColor: VET_NOT_PALETTE.ink,
        oscilloscopeTime: localTime,
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: '25 - 150 HZ',
            subtitle: 'Ölçülen Titreşim Aralığı',
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            highlight: p < 0.5,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'VÜCUDU SAKİNLEŞTİRİR',
            subtitle: 'Öz Düzenleme Tepkisi',
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            highlight: p >= 0.5,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'purrHideShelter': {
      drawVideoInfoCard(ctx, {
        pillText: 'DİKKAT EDİLECEK UYARI İŞARETLERİ',
        pillColor: VET_NOT_PALETTE.red,
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'HAREKETSİZLİK',
            subtitle: 'İçe kapanma & durgunluk',
            icon: 'warning',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.5,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'SAKLANARAK MIRLAMA',
            subtitle: 'Koltuk altı / kuytu köşe',
            icon: 'medicalCross',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p >= 0.5,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'biteThresholdMeter': {
      let meter = 0.45;
      let step = 0;
      let meterBarColor: string = VET_NOT_PALETTE.tealMid;
      let meterStatusText = '%45';

      if (p < 0.42) {
        const sub = smootherstep01(p / 0.42);
        meter = lerp(0.38, 0.72, sub);
        step = 0;
        meterBarColor = sub > 0.72 ? VET_NOT_PALETTE.gold : VET_NOT_PALETTE.tealMid;
        meterStatusText = `%${Math.round(meter * 100)}`;
      } else if (p < 0.76) {
        meter = 1.0;
        step = 1;
        meterBarColor = VET_NOT_PALETTE.red;
        meterStatusText = 'EŞİK DOLDU!';
      } else {
        const sub = smootherstep01((p - 0.76) / 0.24);
        meter = lerp(0.92, 0.46, sub);
        step = 2;
        meterBarColor = VET_NOT_PALETTE.tealMid;
        meterStatusText = 'YATIŞIYOR';
      }

      drawVideoInfoCard(ctx, {
        pillText: '2. NEDEN · AŞIRI UYARILMA DÖNGÜSÜ',
        pillColor: step === 1 ? VET_NOT_PALETTE.red : VET_NOT_PALETTE.gold,
        meterProgress: meter,
        meterLabel: 'DOKUNMA EŞİĞİ',
        meterStatusText,
        meterBarColor,
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            badgeText: '1',
            title: 'UZUN OKŞAMA',
            subtitle: 'Uyarım birikir',
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            highlight: step === 0,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            badgeText: '2',
            title: 'HAFİF ISIRIK',
            subtitle: '"Dur" uyarısı',
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            highlight: step === 1,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            badgeText: '3',
            title: 'YALAMA',
            subtitle: 'Sakinleşme tepkisi',
            tintColor: '#ECFDF5',
            tintBottomColor: '#D1FAE5',
            highlight: step === 2,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'biteStopSignals': {
      drawVideoInfoCard(ctx, {
        pillText: 'DUR SİNYALLERİ',
        pillColor: VET_NOT_PALETTE.red,
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: '1. KULAKLAR GERİYE',
            subtitle: 'Gerginlik / Rahatsızlık',
            icon: 'earFlat',
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p < 0.48 || p >= 0.75,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: '2. SERT KUYRUK',
            subtitle: 'Hızlı & Sert Sallama',
            icon: 'tailFlick',
            tintColor: '#FFF7ED',
            tintBottomColor: '#FFEDD5',
            borderColor: '#FDBA74',
            highlight: p >= 0.4,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'milkMythHook':
    case 'lactoseGut': {
      drawVideoInfoCard(ctx, {
        pillText: 'BESLENME MİTİ vs GERÇEK',
        pillColor: VET_NOT_PALETTE.red,
        headline: scene.cardTitle,
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'İNEK SÜTÜ (LAKTOZ)',
            subtitle: 'Sindirim & ishal riski',
            statusTag: 'ZARARLI',
            icon: 'milkCarton',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p < 0.45,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'TEMİZ İÇME SUYU',
            subtitle: 'Güvenli günlük ihtiyaç',
            statusTag: 'DOĞRU',
            icon: 'droplet',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.45,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'olfactoryCells': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİMSEL KIYAS · KOKU DUYUSU',
        pillColor: VET_NOT_PALETTE.ink,
        meterProgress: smootherstep01(Math.min(1, localTime * 0.65)),
        meterLabel: 'KOKU RESEPTÖRÜ KAPASİTESİ',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'İNSAN: ~5 MİLYON',
            subtitle: 'Standart koku alanı',
            tintColor: '#F8FAFC',
            tintBottomColor: '#E2E8F0',
            highlight: p < 0.45,
            highlightColor: '#64748B',
          },
          {
            title: 'KÖPEK: ~300 MİLYON',
            subtitle: '60x hassas biyolojik sensör',
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            highlight: p >= 0.45,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'predatorClock':
    case 'playTip':
    case 'trustBond':
    case 'demoPropExplain': {
      drawVideoInfoCard(ctx, {
        pillText: scene.categoryBadge,
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: scene.cardTitle,
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: scene.cardSubtitle ?? 'Doğal Davranış Döngüsü',
            subtitle: 'Kedi Davranış Gözlemi',
            icon: scene.icon,
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: true,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'ctaCommentClosing': {
      drawCtaCommentClosingBand(ctx, {
        question: scene.ctaQuestion ?? scene.cardTitle,
        optionA: scene.ctaOptions?.[0] ?? 'KUTUYA GİRİYOR',
        optionB: scene.ctaOptions?.[1] ?? 'KLAVYEYE YATIYOR',
        animTime: clampedTime,
        cardBackground,
        typography,
        isDog: scene.primaryCharacter === 'VETNOT_DOG_01',
      });
      break;
    }

    case 'singleMechanismFocus': {
      drawSingleMechanismCard(ctx, {
        pillText: scene.categoryBadge,
        questionHeadline: scene.cardTitle,
        mechanismTitle: scene.cardSubtitle ?? 'BİLİMSEL MEKANİZMA',
        mechanismDetail: scene.mechanismDetail ?? 'Tek net davranış mekanizması',
        icon: scene.icon,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'ageTableCard': {
      drawAgeTableCard(ctx, {
        progress: p,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'pawTest3StepCard': {
      drawPawTest3StepCard(ctx, {
        progress: p,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'geneticsRatioCard': {
      drawGeneticsRatioCard(ctx, {
        localTime,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'shelterMaterialCard': {
      drawShelterMaterialCard(ctx, {
        progress: p,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'tabbyMythCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİNEN YANLIŞ',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Irk Değil, Tüy Deseni!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'AYRI BİR IRK',
            subtitle: 'Safkan kedi cinsi sanılır',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'DOĞAL TÜY DESENİ',
            subtitle: 'Genetik çizgi & benek yapısı',
            statusTag: 'DOĞRU',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'tabbyForeheadM': {
      drawTabbyForeheadMCard(ctx, {
        progress: p,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'tabbyBreedSpread': {
      const step = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      drawVideoInfoCard(ctx, {
        pillText: 'PEK ÇOK KEDİDE GÖRÜLÜR',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Aynı Desen · Farklı Kediler',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'SOKAK KEDİSİ',
            subtitle: 'En yaygın doğal form',
            icon: 'paw',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: step === 0,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'BRITISH SHORTHAIR',
            subtitle: 'Gümüş / klasik tekir',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: step === 1,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'MAINE COON',
            subtitle: 'İri yapılı tekir desen',
            icon: 'heart',
            iconColor: '#FB7185',
            tintColor: '#FFF1F2',
            tintBottomColor: '#FCE7F3',
            borderColor: '#F9A8D4',
            highlight: step === 2,
            highlightColor: '#FB7185',
          },
        ],
      });
      break;
    }

    case 'tabbyCamouflage': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİMSEL GERÇEK',
        pillColor: VET_NOT_PALETTE.ink,
        headline: 'Soy Değil, Doğal Kamuflaj',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KEDİNİN IRKI DEĞİL',
            subtitle: 'Farklı cinslerde ortaktır',
            icon: 'eye',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.45,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'DOĞAL KAMUFLAJ',
            subtitle: 'Vahşi atadan genetik miras',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.45,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'tabbyCommentEnding': {
      drawVideoInfoCard(ctx, {
        pillText: 'SİZİN KEDİNİZ HANGİSİ?',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Klasik Tekir mi, Sarman mı?',
        connectorLabel: '?',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            badgeText: '1',
            title: 'KLASİK TEKİR',
            subtitle: 'Gri / boz siyah çizgili',
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p < 0.52,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            badgeText: '2',
            title: 'SARMAN',
            subtitle: 'Turuncu / bal sarısı çizgili',
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p >= 0.52,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'legRubMythCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİNEN YANLIŞ',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Sadece Mama İsteme Değil!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'SADECE MAMA İSTEME',
            subtitle: 'Tek sebep sanılır',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'KOKU İŞARETLEME',
            subtitle: 'Feromon & grup kokusu',
            statusTag: 'GERÇEK',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'legRubScentMark': {
      drawVideoInfoCard(ctx, {
        pillText: 'GÜVENLİ İŞARETLEME',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Size Kendi Kokusunu Bırakır',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KENDİ KOKUSU',
            subtitle: 'Bacaklarınıza sürtünerek bırakır',
            icon: 'nose',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'GÜVENLİ & TANIDIK',
            subtitle: 'Sizi güvenli olarak işaretler',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'legRubGroupScent': {
      drawVideoInfoCard(ctx, {
        pillText: 'EVE DÖNÜNCE · KOKU YENİLEME',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Yabancı Kokuyu Değiştirir',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'DIŞARI KOKUSU',
            subtitle: 'Eve getirilen yabancı kokular',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'KENDİ KOKUSUYLA YENİLER',
            subtitle: 'Ortak tanıdık koku profili',
            icon: 'nose',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'legRubFamilyBond': {
      drawVideoInfoCard(ctx, {
        pillText: 'AİLE & GÜVEN BAĞI',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Ailesinin Bir Parçası Görür',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'AİLE GRUBU',
            subtitle: 'Sizi kendi çevresinden sayar',
            icon: 'heart',
            iconColor: '#FB7185',
            tintColor: '#FFF1F2',
            tintBottomColor: '#FCE7F3',
            borderColor: '#F9A8D4',
            highlight: p < 0.48,
            highlightColor: '#FB7185',
          },
          {
            title: 'GÜVEN & HUZUR',
            subtitle: 'Ev içi sosyal bağ kurar',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'starterCarrier': {
      drawVideoInfoCard(ctx, {
        pillText: '1. ŞART · GÜVENLİ ULAŞIM',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Kapaklı Taşıma Çantası',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KUCAĞINDA GETİRME',
            subtitle: 'Korkup kaçabilir!',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.44,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'KAPAKLI ÇANTA',
            subtitle: 'Güvenli ilk yolculuk',
            statusTag: 'DOĞRU',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.44,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'starterLitter': {
      drawVideoInfoCard(ctx, {
        pillText: '2. ŞART · TUVALET KURALI',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Kum Kabı Seçimi',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KEDİ SAYISI + 1 KAP',
            subtitle: 'Her zaman bir yedek kap',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'TOPAKLANAN KUM',
            subtitle: 'Tozutmayan temiz yapı',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'starterBowls': {
      drawVideoInfoCard(ctx, {
        pillText: '3. ŞART · BESLENME KURALI',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Mama & Suyu Yan Yana Koyma!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'BİTİŞİK KAPLAR',
            subtitle: 'Daha az su içebilir',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.44,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'AYRI KONUMLANDIR',
            subtitle: 'Suyu yemekten uzakta içer',
            statusTag: 'DOĞRU',
            icon: 'droplet',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.44,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'starterScratch': {
      drawSingleMechanismCard(ctx, {
        pillText: '4. ŞART · EŞYA KORUMA',
        questionHeadline: 'Tırmalama Tahtası Nasıl Olmalı?',
        mechanismTitle: 'BOYU KADAR UZUN & SAĞLAM',
        mechanismDetail: 'Kısa ya da sallanırsa koltuğun gider!',
        icon: 'paw',
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'starterWand': {
      drawSingleMechanismCard(ctx, {
        pillText: '5. ŞART · AV OYUNU',
        questionHeadline: 'Neden Olta Oyuncağı Şart?',
        mechanismTitle: 'GÜNLÜK AV ENERJİSİ ATIMI',
        mechanismDetail: 'Birkaç dakikalık oyun bağınızı güçlendirir',
        icon: 'lightning',
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'adopt15Years': {
      drawVideoInfoCard(ctx, {
        pillText: '15+ YILLIK SORUMLULUK',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Uzun Bir Yolculuğa Hazır mısınız?',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'GEÇİCİ HEVES DEĞİL',
            subtitle: 'Kısa süreli hediye olmaz',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.44,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'EN AZ 15+ YIL',
            subtitle: 'Ömür boyu sevgi & bakım',
            statusTag: 'GERÇEK',
            icon: 'clock',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.44,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'adoptPrepTrio': {
      const step = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      drawVideoInfoCard(ctx, {
        pillText: '1. ADIM · EVE GELMEDEN HAZIRLA',
        pillColor: VET_NOT_PALETTE.teal,
        headline: '3 Temel Hazırlık Şart!',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KUM KABI',
            subtitle: 'Temiz & rahat giriş',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#F0FDFA',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: step === 0,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'TAŞIMA ÇANTASI',
            subtitle: 'Kapaklı güvenli taşıma',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: step === 1,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'PENCERE FİLESİ',
            subtitle: 'Yüksekten düşmeye karşı',
            icon: 'warning',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: step === 2,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'adoptHazardRemove': {
      drawVideoInfoCard(ctx, {
        pillText: '2. ADIM · EV GÜVENLİĞİ',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Gizli Tehlikeleri Kaldır!',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'ZEHİRLİ BİTKİLER',
            subtitle: 'Zambak vb. odadan çıkar',
            statusTag: 'KALDIR',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'KÜÇÜK EŞYALAR',
            subtitle: 'İp, lastik & yutulacak parça',
            statusTag: 'KALDIR',
            icon: 'warning',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'adoptSlowIntro': {
      drawVideoInfoCard(ctx, {
        pillText: '4. ADIM · EVDE BAŞKA DOST VARSA',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'İlk Hafta Yavaşça Tanıştır',
        connectorLabel: '→',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: '1. AYRI ODA',
            subtitle: 'İlk hafta güvenli alan',
            icon: 'home',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: '2. KOKU ALIŞMASI',
            subtitle: 'Kapı altından kademeli',
            icon: 'nose',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'adoptBudgetPlan': {
      drawVideoInfoCard(ctx, {
        pillText: '5. ADIM · SÜRDÜRÜLEBİLİR BAKIM',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Sağlık Bütçesini Önceden Planla',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'DÜZENLİ BAKIM',
            subtitle: 'Mama, kum & kısırlaştırma',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'ACİL SAĞLIK FONU',
            subtitle: 'Beklenmedik veteriner gideri',
            icon: 'medicalCross',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'adoptFromShelter': {
      drawVideoInfoCard(ctx, {
        pillText: '6. ADIM · EN GÜZEL KARAR',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Satın Alma, Yuva Ol!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'SATIN ALMAK',
            subtitle: 'Ticari üretimi artırır',
            statusTag: 'YERİNE',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'BARINAK / SOKAK',
            subtitle: 'Bir cana sıcak yuva ol',
            statusTag: 'SAHİPLEN',
            icon: 'heart',
            iconColor: '#FB7185',
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'dogEarMythCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİNEN YANLIŞ',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Pamuklu Çubuk Kiri Temizlemez!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'KİRİ ÇIKARIR SANILIR',
            subtitle: 'İnsan kulağı gibi düz değil',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.44,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: 'KİRİ DİBE İTER!',
            subtitle: 'Kıvrıma bakteri & kir tıkar',
            statusTag: 'TEHLİKE',
            icon: 'warning',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            titleColor: '#92400E',
            highlight: p >= 0.44,
            highlightColor: VET_NOT_PALETTE.gold,
          },
        ],
      });
      break;
    }

    case 'dogEarCanalDiagram': {
      drawDogEarCanalCard(ctx, {
        progress: p,
        animTime: clampedTime,
        cardBackground,
        typography,
      });
      break;
    }

    case 'dogEarSafeClean': {
      drawVideoInfoCard(ctx, {
        pillText: 'DOĞRU KULAK BAKIMI',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Sadece Dış Kısmı Nazikçe Silin',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'NEMLİ GAZLI BEZ',
            subtitle: 'Dış kulak kıvrımlarını temizler',
            statusTag: 'DOĞRU',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p < 0.54,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
          {
            title: 'PAMUKLU ÇUBUK',
            subtitle: 'Asla kulak kanalına sokmayın',
            statusTag: 'YASAK',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p >= 0.54,
            highlightColor: VET_NOT_PALETTE.red,
          },
        ],
      });
      break;
    }

    case 'dogTwoReasonsCompare': {
      drawVideoInfoCard(ctx, {
        pillText: 'BİLİMSEL GERÇEK',
        pillColor: VET_NOT_PALETTE.red,
        headline: 'Altıncı His Değil, 2 Güçlü Neden!',
        connectorLabel: 'VS',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'ALTINCI HİS SANILIR',
            subtitle: 'Doğaüstü bir sezgi değil',
            statusTag: 'YANLIŞ',
            icon: 'ban',
            iconColor: VET_NOT_PALETTE.red,
            tintColor: '#FFF1F2',
            tintBottomColor: '#FFE4E6',
            borderColor: '#FDA4AF',
            titleColor: '#9F1239',
            highlight: p < 0.42,
            highlightColor: VET_NOT_PALETTE.red,
          },
          {
            title: '1. KOKU · 2. GÖZLEM',
            subtitle: 'İki güçlü biyolojik mekanizma',
            statusTag: 'GERÇEK',
            icon: 'check',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.42,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'dogVolatileMolecules': {
      drawVideoInfoCard(ctx, {
        pillText: '1. NEDEN · UÇUCU KOKU MOLEKÜLLERİ',
        pillColor: VET_NOT_PALETTE.teal,
        headline: 'Vücuttaki Değişimi Koklarlar',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'NEFES, TER & İDRAR',
            subtitle: 'Uçucu koku molekülleri değişir',
            icon: 'nose',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'EĞİTİMLİ KÖPEKLER',
            subtitle: 'Düşük kan şekeri & hastalık kokusu',
            icon: 'brain',
            iconColor: VET_NOT_PALETTE.tealMid,
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    case 'dogObservationSkill': {
      drawVideoInfoCard(ctx, {
        pillText: '2. NEDEN · YAKIN GÖZLEM',
        pillColor: VET_NOT_PALETTE.tealMid,
        headline: 'Ses, Duruş & Rutini Fark Eder',
        connectorLabel: '+',
        animTime: clampedTime,
        cardBackground,
        typography,
        boxes: [
          {
            title: 'SES TONU & DURUŞ',
            subtitle: 'Rutindeki en ufak değişimi izler',
            icon: 'eye',
            iconColor: VET_NOT_PALETTE.gold,
            tintColor: '#FFFBEB',
            tintBottomColor: '#FEF3C7',
            borderColor: '#FCD34D',
            highlight: p < 0.48,
            highlightColor: VET_NOT_PALETTE.gold,
          },
          {
            title: 'KOKU + DAVRANIŞ',
            subtitle: 'İpuçlarını birleştirip algılarlar',
            icon: 'heart',
            iconColor: '#FB7185',
            tintColor: '#ECFDF5',
            tintBottomColor: '#CCFBF1',
            borderColor: '#5EEAD4',
            titleColor: '#0F766E',
            highlight: p >= 0.48,
            highlightColor: VET_NOT_PALETTE.tealMid,
          },
        ],
      });
      break;
    }

    default:
      break;
  }
}

export function renderVetNotFrame(
  ctx: CanvasRenderingContext2D,
  project: VetNotProject,
  timeline: MasterTimeline,
  timeSec: number,
  subtitleSettings: SubtitleSettings,
  options?: { showSafeZone?: boolean }
): void {
  const clampedTime = Math.max(0, Math.min(timeline.durationSec, timeSec));
  const activeSceneSeg =
    timeline.scenes.find((s) => clampedTime >= s.start && clampedTime <= s.end) ??
    timeline.scenes[timeline.scenes.length - 1];

  const scene = activeSceneSeg?.scene ?? project.scenes[0];
  const isFirstScene = !activeSceneSeg || activeSceneSeg === timeline.scenes[0];
  const localTime = clampedTime - (activeSceneSeg?.start ?? 0);
  const sceneDur = activeSceneSeg ? activeSceneSeg.end - activeSceneSeg.start : 4;
  const p = Math.max(0, Math.min(1, localTime / Math.max(0.5, sceneDur)));
  const isNight = Boolean(scene?.isNight);
  const isClinic = Boolean(scene?.isClinicalClosing);
  const dims = getCanvasDimensions(project.aspectRatio);
  const isWidescreen = project.aspectRatio === '16:9';

  const activeSentence =
    timeline.sentences.find(
      (s) => clampedTime >= s.start && clampedTime <= s.end
    ) ?? timeline.sentences[timeline.sentences.length - 1];
  const sentenceElapsed = activeSentence ? Math.max(0, clampedTime - activeSentence.start) : localTime;

  const cardTypography: CardTypographyOptions = {
    fontFamily: subtitleSettings.fontFamily,
    fontScalePct: subtitleSettings.fontScalePct,
    caseMode: subtitleSettings.caseMode,
    cardBackground: subtitleSettings.cardBackground,
  };

  if (isWidescreen) {
    renderWidescreenVetNotFrame(
      ctx,
      project,
      scene,
      isFirstScene,
      localTime,
      sceneDur,
      clampedTime,
      cardTypography,
      subtitleSettings.fontFamily,
      activeSentence?.text ?? '',
      sentenceElapsed
    );
  } else {
    renderReferenceProductionFrame(
      ctx,
      project,
      timeline,
      clampedTime,
      subtitleSettings,
      options
    );
    return;
  }

  // 5. Subtitles (Outlined 18px Gold Karaoke or Capsule, synced to bottom safe zone)
  if (activeSentence) {
    const resolvedSubtitleSettings = project.subtitleMaxWords
      ? { ...subtitleSettings, maxWordsPerPage: project.subtitleMaxWords }
      : subtitleSettings;
    drawVetNotSubtitle(
      ctx,
      activeSentence.words,
      clampedTime,
      resolvedSubtitleSettings,
      isClinic,
      dims.width,
      dims.height
    );
  }

  // 6. Optional YouTube Safe-Zone Overlay (preview only)
  if (options?.showSafeZone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    if (isWidescreen) {
      ctx.strokeRect(56, 92, dims.width - 112, dims.height - 200);
    } else {
      ctx.strokeRect(48, 180, CANVAS_WIDTH - 190, CANVAS_HEIGHT - 540);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
}
