import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  VET_NOT_PALETTE,
  getCanvasFont,
} from '../engine/brandPalette.ts';
import {
  drawFloatingHearts,
  drawPaperBackdrop,
  drawSpeechBubble,
} from '../engine/visualStyleEngine.ts';
import {
  RefCatMood,
  RefCatPose,
  RefCharacterExpression,
  RefHumanPose,
  drawMirmirRefCat,
  drawRefHumanCharacter,
} from './refCharactersRenderer.ts';

export const REF_SAMPLE_DURATION_SEC = 14.0;

function drawVerticalBackdrop(
  ctx: CanvasRenderingContext2D,
  isClinic: boolean,
  wallTint?: string
): void {
  drawPaperBackdrop(
    ctx,
    isClinic ? 'clinical' : 'warm',
    false,
    isClinic ? undefined : wallTint,
    CANVAS_WIDTH,
    CANVAS_HEIGHT
  );

  const floorY = 1495;
  if (isClinic) {
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.13)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= CANVAS_WIDTH; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }
    for (let y = 0; y <= floorY; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Clinic cabinet on right side behind Mırmır
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(830, 1215, 190, 280, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = VET_NOT_PALETTE.tealLight;
    ctx.fillRect(850, 1238, 150, 102);
    ctx.strokeRect(850, 1238, 150, 102);

    // Medical cross wall frame on left
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(72, 815, 124, 124, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = VET_NOT_PALETTE.redDeep;
    ctx.fillRect(120, 840, 28, 74);
    ctx.fillRect(97, 863, 74, 28);

    ctx.fillStyle = VET_NOT_PALETTE.clinicFloor;
    ctx.fillRect(0, floorY, CANVAS_WIDTH, CANVAS_HEIGHT - floorY);
    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.fillRect(0, floorY - 3, CANVAS_WIDTH, 5);
  } else {
    // Arched window on right wall (keeps character heads clean on cream wall)
    ctx.save();
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(805, 765, 175, 255, [88, 88, 16, 16]);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(892, 765);
    ctx.lineTo(892, 1020);
    ctx.moveTo(805, 892);
    ctx.lineTo(980, 892);
    ctx.stroke();
    ctx.restore();

    // Terracotta plant pot on far right
    ctx.save();
    ctx.fillStyle = VET_NOT_PALETTE.potTerracotta;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(918, 1405);
    ctx.lineTo(996, 1405);
    ctx.lineTo(984, 1495);
    ctx.lineTo(930, 1495);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = VET_NOT_PALETTE.leafGreen;
    for (const [dx, dy, ang] of [
      [-15, -48, -0.45],
      [0, -68, 0],
      [15, -48, 0.45],
    ]) {
      ctx.beginPath();
      ctx.ellipse(957 + dx, 1405 + dy, 13, 35, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Wood floor
    ctx.fillStyle = VET_NOT_PALETTE.woodMid;
    ctx.fillRect(0, floorY, CANVAS_WIDTH, CANVAS_HEIGHT - floorY);
    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.fillRect(0, floorY - 3, CANVAS_WIDTH, 5);

    // Oval teal rug
    ctx.fillStyle = VET_NOT_PALETTE.rugOuter;
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(540, 1545, 420, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = VET_NOT_PALETTE.rugInner;
    ctx.beginPath();
    ctx.ellipse(540, 1545, 330, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVerticalTopBanner(
  ctx: CanvasRenderingContext2D,
  badgeText: string,
  stepIdx: number
): void {
  ctx.save();
  // VET NOT logo top-left
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 34, 'sans');
  ctx.fillText('VET NOT', 102, 66);
  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.ellipse(72, 68, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [
    [-11, -10],
    [-4, -15],
    [4, -15],
    [11, -10],
  ]) {
    ctx.beginPath();
    ctx.arc(72 + dx, 68 + dy, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top-right 4-step badges
  for (let i = 0; i < 4; i++) {
    const cx = 876 + i * 42;
    ctx.fillStyle = i <= stepIdx ? VET_NOT_PALETTE.tealMid : '#FFFFFF';
    ctx.strokeStyle = VET_NOT_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(cx - 16, 48, 32, 32, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = i <= stepIdx ? '#FFFFFF' : VET_NOT_PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.font = getCanvasFont(900, 17, 'sans');
    ctx.fillText(String(i + 1), cx, 65);
  }

  // Gold center pill below header row
  const pillW = 540;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  ctx.fillStyle = VET_NOT_PALETTE.gold;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(pillX, 108, pillW, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = getCanvasFont(900, 22, 'sans');
  ctx.fillText(badgeText, CANVAS_WIDTH / 2, 133);
  ctx.restore();
}

function drawVerticalInfoCard(
  ctx: CanvasRenderingContext2D,
  options: {
    pill: string;
    pillColor: string;
    title: string;
    subtitle: string;
    cards: Array<{
      tag: string;
      heading: string;
      detail: string;
      bg: string;
      border: string;
      active: boolean;
    }>;
    footerText: string;
  }
): void {
  const x = 56;
  const y = 178;
  const w = 968;
  const h = 524;

  ctx.save();
  ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 10, w, h, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();
  ctx.stroke();

  // Header pill
  ctx.fillStyle = options.pillColor;
  ctx.strokeStyle = VET_NOT_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 220, y + 22, 440, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = getCanvasFont(900, 21, 'sans');
  ctx.fillText(options.pill, x + w / 2, y + 45);

  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.font = getCanvasFont(900, 38, 'sans');
  ctx.fillText(options.title, x + w / 2, y + 104, w - 60);

  ctx.fillStyle = '#475569';
  ctx.font = getCanvasFont(700, 21, 'sans');
  ctx.fillText(options.subtitle, x + w / 2, y + 144, w - 60);

  const boxW = (w - 88) / 2;
  const boxH = 248;
  const by = y + 178;
  options.cards.forEach((c, i) => {
    const bx = x + 32 + i * (boxW + 24);
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = c.active ? options.pillColor : c.border;
    ctx.lineWidth = c.active ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = options.pillColor;
    ctx.beginPath();
    ctx.roundRect(bx + 22, by + 20, 152, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = getCanvasFont(800, 16, 'sans');
    ctx.fillText(c.tag, bx + 98, by + 37);

    ctx.fillStyle = VET_NOT_PALETTE.ink;
    ctx.font = getCanvasFont(900, 28, 'sans');
    ctx.fillText(c.heading, bx + boxW / 2, by + 108, boxW - 32);

    ctx.fillStyle = '#334155';
    ctx.font = getCanvasFont(600, 21, 'sans');
    const words = c.detail.split(' ');
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), bx + boxW / 2, by + 168, boxW - 36);
    ctx.fillText(words.slice(mid).join(' '), bx + boxW / 2, by + 200, boxW - 36);
  });

  // Footer strip
  ctx.fillStyle = '#FEF3C7';
  ctx.strokeStyle = VET_NOT_PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 32, y + h - 76, w - 64, 52, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = VET_NOT_PALETTE.ink;
  ctx.font = getCanvasFont(800, 21, 'sans');
  ctx.fillText(options.footerText, x + w / 2, y + h - 50, w - 90);

  ctx.restore();
}

function drawVerticalBottomCaption(ctx: CanvasRenderingContext2D, line1: string, line2?: string): void {
  ctx.save();
  ctx.font = getCanvasFont(900, 44, 'sans');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#14181F';
  ctx.lineWidth = 14;
  if (line2) {
    ctx.strokeText(line1, CANVAS_WIDTH / 2, 1656, CANVAS_WIDTH - 120);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line1, CANVAS_WIDTH / 2, 1656, CANVAS_WIDTH - 120);
    ctx.strokeText(line2, CANVAS_WIDTH / 2, 1712, CANVAS_WIDTH - 120);
    ctx.fillText(line2, CANVAS_WIDTH / 2, 1712, CANVAS_WIDTH - 120);
  } else {
    ctx.strokeText(line1, CANVAS_WIDTH / 2, 1682, CANVAS_WIDTH - 120);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line1, CANVAS_WIDTH / 2, 1682, CANVAS_WIDTH - 120);
  }
  ctx.restore();
}

export function renderRefSampleFrame(ctx: CanvasRenderingContext2D, timeSec: number): void {
  const t = Math.max(0, Math.min(REF_SAMPLE_DURATION_SEC, timeSec));

  if (t < 3.5) {
    // Scene 1: Emre & Mırmır (9:16)
    const p = t / 3.5;
    drawVerticalBackdrop(ctx, false, '#FFF8E6');
    drawVerticalTopBanner(ctx, 'KARAKTER TESTİ · EMRE & MIRMIR', 0);

    const emreX = p < 0.35 ? 200 + (p / 0.35) * 145 : 345;
    const emrePose: RefHumanPose =
      p < 0.35 ? 'walk' : p < 0.72 ? 'thumbsUp' : 'handsOnHips';
    const emreExpr: RefCharacterExpression =
      p < 0.6 ? 'happy' : p < 0.85 ? 'wink' : 'surprised';

    drawMirmirRefCat(ctx, {
      x: 735,
      y: 1515,
      scale: 2.05,
      pose: 'sit',
      mood: p < 0.45 ? 'question' : p < 0.75 ? 'curious' : 'happy',
      timeSec: t,
      facing: -1,
    });
    drawRefHumanCharacter(ctx, {
      who: 'emre',
      x: emreX,
      y: 1528,
      scale: 1.66,
      pose: emrePose,
      expression: emreExpr,
      timeSec: t,
    });

    drawSpeechBubble(
      ctx,
      p < 0.5 ? 'MERHABA BEN EMRE!' : 'BU DA MIRMIR!',
      640,
      850 + Math.sin(t * 4) * 5,
      false,
      'sans'
    );

    drawVerticalInfoCard(ctx, {
      pill: 'SAHNE 1/4 · 9:16 DİKEY UYARLAMA',
      pillColor: VET_NOT_PALETTE.teal,
      title: 'Emre & Mırmır · Doğal Oran (1:5.2)',
      subtitle: 'ÜRETİM ŞABLONUNA DOKUNMADAN 9:16 TESTİ',
      cards: [
        {
          tag: 'EMRE STİLİ',
          heading: '5 Parmak & Cel-Shading',
          detail: 'Yürüyüş, başparmak ve doğal vücut oranları',
          bg: '#ECFDF5',
          border: '#5EEAD4',
          active: p < 0.5,
        },
        {
          tag: 'MIRMIR STİLİ',
          heading: 'Tekir Yüz & Altın Zil',
          detail: 'Turuncu tasma, soru işareti ve canlı gözler',
          bg: '#FFFBEB',
          border: '#FCD34D',
          active: p >= 0.5,
        },
      ],
      footerText: 'Onayınız gelene kadar mevcut üretim şablonu korunmaktadır.',
    });

    drawVerticalBottomCaption(ctx, 'Yeni karakter uyarlaması:', 'Emre ve Mırmır hareket testi');
  } else if (t < 7.0) {
    // Scene 2: Elif (kadın) & Mırmır (9:16)
    const p = (t - 3.5) / 3.5;
    drawVerticalBackdrop(ctx, false, '#FFF3E8');
    drawVerticalTopBanner(ctx, 'KARAKTER TESTİ · ELİF & MIRMIR', 1);

    const elifPose: RefHumanPose =
      p < 0.42 ? 'thinkingChin' : p < 0.78 ? 'explainHand' : 'thumbsUp';
    const elifExpr: RefCharacterExpression = p < 0.42 ? 'thinking' : 'happy';

    drawMirmirRefCat(ctx, {
      x: 745,
      y: 1515,
      scale: 2.02,
      pose: 'rubStretch',
      mood: 'happy',
      timeSec: t,
      facing: -1,
    });
    drawRefHumanCharacter(ctx, {
      who: 'elif',
      x: 335,
      y: 1528,
      scale: 1.64,
      pose: elifPose,
      expression: elifExpr,
      timeSec: t,
      isTalking: p >= 0.42 && p < 0.78,
    });

    drawFloatingHearts(ctx, 560, 1170, t);
    drawSpeechBubble(
      ctx,
      p < 0.45 ? 'HMMM, NEDEN ACABA?' : 'ŞİMDİ ANLADIM!',
      630,
      850 + Math.sin(t * 4) * 5,
      false,
      'sans'
    );

    drawVerticalInfoCard(ctx, {
      pill: 'SAHNE 2/4 · KADIN KARAKTER TESTİ',
      pillColor: '#EA580C',
      title: 'Elif & Mırmır · Dalgalı Saç & Sırnaşma',
      subtitle: 'YENİLENMİŞ KADIN SİLÜETİ, İNCİ KÜPE & HIRKA',
      cards: [
        {
          tag: 'ELİF TASARIMI',
          heading: 'Dalgalı Saç & İnce Hat',
          detail: 'Bel oyuntusu, kirpik ve mercan hırka detayı',
          bg: '#FFF7ED',
          border: '#FDBA74',
          active: p < 0.5,
        },
        {
          tag: 'KEDİ HAREKETİ',
          heading: 'Sırnaşma & Sırt Kavisi',
          detail: 'Referanstaki kalkık kuyruk ve mutlu gözler',
          bg: '#FFFBEB',
          border: '#FCD34D',
          active: p >= 0.5,
        },
      ],
      footerText: 'Elif net kadın oranları, kirpik ve katmanlı hırka ile yenilendi.',
    });

    drawVerticalBottomCaption(ctx, 'Elif düşünme pozu ve', 'Mırmır sırnaşma animasyonu');
  } else if (t < 10.5) {
    // Scene 3: Dr. Can (ERKEK VETERİNER HEKİM) in Clinic (9:16)
    const p = (t - 7.0) / 3.5;
    drawVerticalBackdrop(ctx, true);
    drawVerticalTopBanner(ctx, 'KARAKTER TESTİ · ERKEK VETERİNER', 2);

    const docPose: RefHumanPose = p < 0.58 ? 'pointUp' : 'holdClipboard';
    const docExpr: RefCharacterExpression = p < 0.58 ? 'happy' : 'thinking';
    const catMood: RefCatMood = p < 0.45 ? 'shocked' : p < 0.75 ? 'grumpy' : 'curious';

    drawMirmirRefCat(ctx, {
      x: 750,
      y: 1515,
      scale: 1.98,
      pose: 'sit',
      mood: catMood,
      timeSec: t,
      facing: -1,
    });
    drawRefHumanCharacter(ctx, {
      who: 'drcan',
      x: 345,
      y: 1528,
      scale: 1.68,
      pose: docPose,
      expression: docExpr,
      timeSec: t,
      isTalking: p < 0.75,
    });

    drawSpeechBubble(
      ctx,
      p < 0.58 ? 'İŞTE KLİNİK NOTU!' : 'KONTROL EDELİM',
      640,
      830 + Math.sin(t * 4) * 5,
      false,
      'sans'
    );

    drawVerticalInfoCard(ctx, {
      pill: 'SAHNE 3/4 · ERKEK VETERİNER HEKİM',
      pillColor: '#0284C7',
      title: 'Dr. Can · Erkek Veteriner Hekim',
      subtitle: 'KÖŞELİ ÇENE, UZUN BEYAZ ÖNLÜK & STETOSKOP',
      cards: [
        {
          tag: 'ERKEK HEKİM',
          heading: 'Geniş Omuz & Uzun Önlük',
          detail: 'Bel altı doktor önlüğü, V-yaka scrub ve stetoskop',
          bg: '#F0F9FF',
          border: '#7DD3FC',
          active: p < 0.55,
        },
        {
          tag: 'MIRMIR MİMİK',
          heading: 'Şaşkın & Kızgın Tepki',
          detail: 'Çizgi roman tarzı ünlem ve kızgınlık işaretleri',
          bg: '#FFF1F2',
          border: '#FDA4AF',
          active: p >= 0.55,
        },
      ],
      footerText: 'Dr. Can belirgin erkek yüz hatları ve uzun veteriner önlüğüyle yenilendi.',
    });

    drawVerticalBottomCaption(ctx, 'Erkek veteriner Dr. Can anlatımı', 've Mırmır anlık mimik tepkisi');
  } else {
    // Scene 4: Full Ensemble Closing (9:16)
    const p = (t - 10.5) / 3.5;
    drawVerticalBackdrop(ctx, false, '#FFF8E6');
    drawVerticalTopBanner(ctx, 'KARAKTER TESTİ · TAM EKİP ONAY', 3);

    drawRefHumanCharacter(ctx, {
      who: 'emre',
      x: 165,
      y: 1525,
      scale: 1.32,
      pose: 'thumbsUp',
      expression: 'happy',
      timeSec: t,
    });
    drawRefHumanCharacter(ctx, {
      who: 'elif',
      x: 410,
      y: 1525,
      scale: 1.32,
      pose: 'crossedArms',
      expression: p > 0.5 ? 'wink' : 'happy',
      timeSec: t,
    });
    drawRefHumanCharacter(ctx, {
      who: 'drcan',
      x: 660,
      y: 1525,
      scale: 1.36,
      pose: 'crossedArms',
      expression: 'happy',
      timeSec: t,
    });
    drawMirmirRefCat(ctx, {
      x: 890,
      y: 1520,
      scale: 1.65,
      pose: p < 0.55 ? 'curledSleep' : 'sit',
      mood: p < 0.55 ? 'sleepy' : 'happy',
      timeSec: t,
      facing: -1,
    });

    drawVerticalInfoCard(ctx, {
      pill: 'SAHNE 4/4 · 9:16 ONAY ÖZETİ',
      pillColor: VET_NOT_PALETTE.teal,
      title: 'Yeni 9:16 Karakter Stili Hazır!',
      subtitle: 'EMRE · ELİF · ERKEK VETERİNER DR. CAN · MIRMIR',
      cards: [
        {
          tag: 'ÖNCEKİ ŞABLON',
          heading: 'Korundu (Dokunulmadı)',
          detail: 'Mevcut videolarınız ve üretim şablonu aynı kaldı',
          bg: '#F8FAFC',
          border: '#CBD5E1',
          active: false,
        },
        {
          tag: 'YENİ UYARLAMA',
          heading: 'Onayınıza Sunuldu',
          detail: 'Beğenirseniz tüm stüdyoya uygulayabiliriz',
          bg: '#ECFDF5',
          border: '#5EEAD4',
          active: true,
        },
      ],
      footerText: 'Onay vermeniz halinde üretim şablonu bu 9:16 stile güncellenir.',
    });

    drawVerticalBottomCaption(ctx, '9:16 karakter uyarlama testi —', 'onayınız bekleniyor');
  }
}
