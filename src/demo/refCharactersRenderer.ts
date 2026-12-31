import { VET_NOT_PALETTE, getCanvasFont } from '../engine/brandPalette.ts';

export type RefCharacterExpression =
  | 'happy'
  | 'wink'
  | 'surprised'
  | 'thinking'
  | 'angry'
  | 'sad';

export type RefHumanPose =
  | 'handsOnHips'
  | 'thumbsUp'
  | 'crossedArms'
  | 'walk'
  | 'holdClipboard'
  | 'explainHand'
  | 'thinkingChin'
  | 'pointUp';

export type RefCatPose = 'sit' | 'rubStretch' | 'curledSleep';
export type RefCatMood = 'happy' | 'shocked' | 'sleepy' | 'curious' | 'question' | 'grumpy';

const INK = '#16222E';

function drawRoundedShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1 = 1,
  angleRad = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(facing, 1);

  // White sneaker upper
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.quadraticCurveTo(-17, -17, -6, -18);
  ctx.quadraticCurveTo(4, -18, 12, -11);
  ctx.quadraticCurveTo(26, -8, 27, 2);
  ctx.lineTo(-16, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle grey cel-shadow at heel
  ctx.fillStyle = '#DCE4EE';
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.quadraticCurveTo(-15, -14, -7, -15);
  ctx.lineTo(-4, -2);
  ctx.closePath();
  ctx.fill();

  // Sole strip
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-17, 0, 45, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Laces
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -13);
  ctx.lineTo(10, -11);
  ctx.moveTo(8, -10);
  ctx.lineTo(14, -8);
  ctx.stroke();

  ctx.restore();
}

function drawDetailedHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  variant: 'open' | 'fist' | 'thumbsUp' | 'pointUp' | 'chin',
  facing: 1 | -1 = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#FCD5B5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (variant === 'thumbsUp') {
    ctx.beginPath();
    ctx.roundRect(-10, -8, 18, 18, 7);
    ctx.fill();
    ctx.stroke();
    // Raised thumb
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(-5, -24, 1, -24);
    ctx.quadraticCurveTo(6, -24, 5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Curled finger grooves
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.lineTo(8, -3);
    ctx.moveTo(3, 2);
    ctx.lineTo(8, 2);
    ctx.stroke();
  } else if (variant === 'pointUp') {
    ctx.beginPath();
    ctx.roundRect(-9, -8, 17, 17, 6);
    ctx.fill();
    ctx.stroke();
    // Raised index finger
    ctx.beginPath();
    ctx.roundRect(-3, -28, 7, 22, 3.5);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'fist') {
    ctx.beginPath();
    ctx.roundRect(-10, -9, 19, 17, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(5, -2);
    ctx.stroke();
  } else {
    // Open / chin expressive 5-finger silhouette
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [fx, fy, len] of [
      [-6, -6, 10],
      [-1, -8, 12],
      [4, -7, 11],
      [8, -3, 9],
    ]) {
      ctx.beginPath();
      ctx.roundRect(fx - 2, fy - len * 0.6, 4.5, len, 2.2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHumanHeadV2(
  ctx: CanvasRenderingContext2D,
  who: 'emre' | 'elif' | 'drcan',
  expression: RefCharacterExpression,
  timeSec: number,
  isTalking = false
): void {
  const isElif = who === 'elif';
  const isDoc = who === 'drcan';
  const hairBase = isDoc ? '#3B2316' : isElif ? '#633820' : '#5E3822';
  const hairHi = isDoc ? '#603B26' : isElif ? '#8A5233' : '#855236';

  ctx.save();

  // Back hair layer for Elif (sculpted shoulder-length wavy locks curling inward at tips)
  if (isElif) {
    ctx.fillStyle = hairBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(-32, -24);
    ctx.bezierCurveTo(-48, -2, -52, 34, -44, 62);
    ctx.quadraticCurveTo(-36, 72, -24, 66);
    ctx.quadraticCurveTo(-18, 56, -20, 42);
    ctx.lineTo(20, 42);
    ctx.quadraticCurveTo(18, 56, 24, 66);
    ctx.quadraticCurveTo(36, 72, 44, 62);
    ctx.bezierCurveTo(52, 34, 48, -2, 32, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wavy hair highlight waves
    ctx.strokeStyle = hairHi;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-39, 18);
    ctx.quadraticCurveTo(-44, 38, -36, 56);
    ctx.moveTo(39, 18);
    ctx.quadraticCurveTo(44, 38, 36, 56);
    ctx.stroke();
  }

  // Ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#FCD5B5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(dir * (isElif ? 30 : 34), 4, 6.2, 9.2, dir * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isElif) {
      // Pearl drop earring
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dir * 31, 14, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Face / jawline (distinct feminine taper for Elif vs squarer masculine jaw for Dr. Can)
  ctx.fillStyle = '#FCD5B5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  if (isElif) {
    ctx.moveTo(-30, -14);
    ctx.bezierCurveTo(-31, -44, 31, -44, 30, -14);
    ctx.bezierCurveTo(30, 14, 15, 34, 0, 36);
    ctx.bezierCurveTo(-15, 34, -30, 14, -30, -14);
  } else if (isDoc) {
    ctx.moveTo(-34, -14);
    ctx.bezierCurveTo(-35, -45, 35, -45, 34, -14);
    ctx.bezierCurveTo(35, 12, 26, 33, 9, 39);
    ctx.quadraticCurveTo(0, 41, -9, 39);
    ctx.bezierCurveTo(-26, 33, -35, 12, -34, -14);
  } else {
    ctx.moveTo(-33, -12);
    ctx.bezierCurveTo(-34, -44, 34, -44, 33, -12);
    ctx.bezierCurveTo(34, 16, 18, 36, 0, 38);
    ctx.bezierCurveTo(-18, 36, -34, 16, -33, -12);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle chin shadow
  ctx.fillStyle = 'rgba(224, 164, 122, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 33, isDoc ? 13 : 10, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cheek blush ONLY for Elif (keeps male characters unmistakably masculine)
  if (isElif) {
    ctx.fillStyle = 'rgba(248, 113, 113, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-17, 12, 7.2, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(17, 12, 7.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose
  ctx.strokeStyle = INK;
  ctx.lineWidth = isDoc ? 2.8 : 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1, -2);
  ctx.quadraticCurveTo(isElif ? 3.8 : 5, 7, 0, 10);
  ctx.stroke();

  // Eyes & Eyebrows
  const blink = timeSec % 4.2 > 4.05;
  for (const side of [-1, 1]) {
    const ex = side * (isElif ? 12.5 : 13.8);
    const ey = -4;

    // Eyebrows (thicker/straighter for male vet, slim/arched for Elif)
    ctx.strokeStyle = INK;
    ctx.lineWidth = isDoc ? 3.8 : isElif ? 2.5 : 3.2;
    ctx.beginPath();
    if (expression === 'angry') {
      ctx.moveTo(ex - side * 7, ey - 10);
      ctx.lineTo(ex + side * 6, ey - 15);
    } else if (expression === 'sad') {
      ctx.moveTo(ex - side * 7, ey - 15);
      ctx.lineTo(ex + side * 6, ey - 10);
    } else if (expression === 'surprised') {
      ctx.moveTo(ex - 7, ey - 16);
      ctx.quadraticCurveTo(ex, ey - 20, ex + 7, ey - 16);
    } else if (expression === 'thinking' && side === 1) {
      ctx.moveTo(ex - 6, ey - 15);
      ctx.quadraticCurveTo(ex, ey - 18, ex + 6, ey - 15);
    } else if (isDoc) {
      ctx.moveTo(ex - 7.5, ey - 13);
      ctx.lineTo(ex + 7.5, ey - 14);
    } else {
      ctx.moveTo(ex - 6.5, ey - 13);
      ctx.quadraticCurveTo(ex, ey - 16.5, ex + 6.5, ey - 13);
    }
    ctx.stroke();

    // Eyes
    if (blink || (expression === 'wink' && side === 1)) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey + 1, 5.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ex, ey, isElif ? 6 : 5.6, expression === 'surprised' ? 7 : 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const lookY = expression === 'thinking' ? -1.4 : 0.4;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(ex + (expression === 'thinking' ? 1 : 0.5), ey + lookY, 3.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 1.6, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Subtle winged lashes ONLY for Elif
      if (isElif) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex + side * 5, ey - 2);
        ctx.lineTo(ex + side * 8.5, ey - 4.8);
        ctx.moveTo(ex + side * 4.2, ey - 4.2);
        ctx.lineTo(ex + side * 7.2, ey - 7);
        ctx.stroke();
      }
    }
  }

  // Mouth (wide smiling D-mouth when talking; never round pink dot)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  if (isTalking) {
    const openH = 5.5 + Math.abs(Math.sin(timeSec * 10)) * 5.2;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(-9.5, 16);
    ctx.quadraticCurveTo(0, 17, 9.5, 16);
    ctx.quadraticCurveTo(8.5, 16 + openH, 0, 16 + openH);
    ctx.quadraticCurveTo(-8.5, 16 + openH, -9.5, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Upper teeth strip
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-7, 16.8, 14, 3, 1);
    ctx.fill();
  } else if (expression === 'happy' || expression === 'wink') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-9, 17);
    ctx.quadraticCurveTo(0, 18, 9, 17);
    ctx.quadraticCurveTo(7, 26, 0, 26);
    ctx.quadraticCurveTo(-7, 26, -9, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'surprised') {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(0, 22, 5.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'angry' || expression === 'sad') {
    ctx.beginPath();
    ctx.moveTo(-7, 23);
    ctx.quadraticCurveTo(0, 19, 7, 23);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, 21);
    ctx.quadraticCurveTo(0, 23, 6, 20);
    ctx.stroke();
  }

  // Front Hair Cap matching reference characters
  ctx.fillStyle = hairBase;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  if (isElif) {
    // Soft side-parted wavy bangs framing cheeks, tucked behind right ear for pearl earring
    ctx.moveTo(-34, -2);
    ctx.bezierCurveTo(-36, -48, 34, -50, 34, -8);
    ctx.quadraticCurveTo(26, -18, 10, -24);
    ctx.quadraticCurveTo(-8, -14, -28, 10);
    ctx.quadraticCurveTo(-34, 6, -34, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isDoc) {
    // Distinct short masculine doctor hairstyle with volume & clean sideburns
    ctx.moveTo(-34, -4);
    ctx.lineTo(-34, -18);
    ctx.bezierCurveTo(-38, -50, -6, -55, 6, -47);
    ctx.lineTo(14, -53);
    ctx.quadraticCurveTo(36, -44, 34, -18);
    ctx.lineTo(34, -4);
    ctx.quadraticCurveTo(28, -22, 14, -20);
    ctx.quadraticCurveTo(2, -30, -8, -18);
    ctx.quadraticCurveTo(-24, -24, -34, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Emre playful spiky tufts
    ctx.moveTo(-34, -8);
    ctx.bezierCurveTo(-40, -44, 0, -52, 10, -44);
    ctx.lineTo(18, -50);
    ctx.quadraticCurveTo(38, -40, 34, -8);
    ctx.quadraticCurveTo(18, -22, 4, -16);
    ctx.quadraticCurveTo(-10, -26, -22, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hair shine arc
  ctx.strokeStyle = hairHi;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-2, -29, 17, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();

  ctx.restore();
}

export function drawRefHumanCharacter(
  ctx: CanvasRenderingContext2D,
  options: {
    who: 'emre' | 'elif' | 'drcan';
    x: number;
    y: number;
    scale?: number;
    pose: RefHumanPose;
    expression: RefCharacterExpression;
    timeSec: number;
    facing?: 1 | -1;
    isTalking?: boolean;
  }
): void {
  const { who, x, y, pose, expression, timeSec, facing = 1, isTalking = false } = options;
  const scale = options.scale ?? 1;
  const breath = Math.sin(timeSec * 2.4) * 1.8;
  const walkPhase = pose === 'walk' ? Math.sin(timeSec * 6.5) : 0;

  const isEmre = who === 'emre';
  const isElif = who === 'elif';
  const isDoc = who === 'drcan';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(22, 34, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 6, isDoc ? 50 : 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs (Dr. Can slightly taller, Elif slightly slimmer)
  const hipTopY = isDoc ? -174 : isElif ? -162 : -168;
  const jeanColor = isDoc ? '#1E3A5F' : '#1B365D';
  const jeanShadow = '#132642';
  const legSpecs =
    pose === 'walk'
      ? [
          { hipX: -14, footX: -24 - walkPhase * 18, footY: -6 - Math.max(0, -walkPhase) * 8, tilt: walkPhase * 0.25 },
          { hipX: 14, footX: 22 + walkPhase * 18, footY: -6 - Math.max(0, walkPhase) * 8, tilt: -walkPhase * 0.25 },
        ]
      : [
          { hipX: isElif ? -13 : -15, footX: isElif ? -14 : -17, footY: -6, tilt: 0 },
          { hipX: isElif ? 13 : 15, footX: isElif ? 14 : 17, footY: -6, tilt: 0 },
        ];

  const halfThigh = isElif ? 10.5 : isDoc ? 14 : 13;
  const halfAnkle = isElif ? 7.5 : 9;

  for (const leg of legSpecs) {
    const kneeX = (leg.hipX + leg.footX) * 0.5 + (isElif ? 1.5 : 0);
    ctx.fillStyle = jeanColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(leg.hipX - halfThigh, hipTopY);
    ctx.quadraticCurveTo(kneeX - (halfThigh - 2), hipTopY * 0.52, leg.footX - halfAnkle, leg.footY - 6);
    ctx.lineTo(leg.footX + halfAnkle, leg.footY - 6);
    ctx.quadraticCurveTo(kneeX + (halfThigh - 1), hipTopY * 0.52, leg.hipX + halfThigh, hipTopY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner leg cel-shadow
    ctx.fillStyle = jeanShadow;
    ctx.beginPath();
    ctx.moveTo(leg.hipX - halfThigh + 3, hipTopY + 2);
    ctx.lineTo(leg.hipX - 3, hipTopY + 2);
    ctx.lineTo(leg.footX - 2.5, leg.footY - 8);
    ctx.lineTo(leg.footX - halfAnkle + 2, leg.footY - 8);
    ctx.closePath();
    ctx.fill();

    // Trouser cuff
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(leg.footX - halfAnkle, leg.footY - 11);
    ctx.lineTo(leg.footX + halfAnkle, leg.footY - 11);
    ctx.stroke();

    drawRoundedShoe(ctx, leg.footX + 3, leg.footY, 1, leg.tilt);
  }

  // Torso colors & heights (Dr. Can tallest & broadest, Elif sculpted feminine waist)
  const torsoMain = isDoc ? '#FFFFFF' : isElif ? '#FFF3E8' : '#0F8B8D';
  const torsoShadow = isDoc ? '#DCE5F0' : isElif ? '#F4DCC8' : '#0B6B6D';
  const shoulderY = (isDoc ? -298 : isElif ? -278 : -286) + breath;
  const shoulderHalfW = isDoc ? 39 : isElif ? 26 : 35;

  // Arm helper
  const drawArm = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    wx: number,
    wy: number,
    sleeveColor: string,
    sleeveShadow: string,
    handVariant: 'open' | 'fist' | 'thumbsUp' | 'pointUp' | 'chin'
  ) => {
    const outerW = isElif ? 20 : isDoc ? 26 : 24;
    const midW = isElif ? 14 : isDoc ? 19 : 17.5;
    const innerW = isElif ? 11.5 : isDoc ? 16 : 14.5;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(ex, ey, wx, wy);
    };
    trace();
    ctx.strokeStyle = INK;
    ctx.lineWidth = outerW;
    ctx.stroke();
    trace();
    ctx.strokeStyle = sleeveShadow;
    ctx.lineWidth = midW;
    ctx.stroke();
    trace();
    ctx.strokeStyle = sleeveColor;
    ctx.lineWidth = innerW;
    ctx.stroke();
    ctx.restore();

    drawDetailedHand(ctx, wx, wy, handVariant);
  };

  const sleeveCol = isDoc ? '#FFFFFF' : isElif ? '#F9734B' : '#0F8B8D';
  const sleeveShad = isDoc ? '#DCE5F0' : isElif ? '#D85732' : '#0B6B6D';
  const armSX = shoulderHalfW - 3;

  if (pose === 'walk') {
    drawArm(-armSX, shoulderY + 14, -armSX - 14, shoulderY + 56, -armSX - 10 - walkPhase * 18, shoulderY + 98, sleeveCol, sleeveShad, 'open');
  } else if (pose === 'handsOnHips') {
    drawArm(-armSX, shoulderY + 14, -armSX - 24, shoulderY + 56, -armSX - 2, shoulderY + 96, sleeveCol, sleeveShad, 'fist');
  } else if (pose === 'crossedArms') {
    // Both arms drawn in foreground
  } else if (pose === 'pointUp') {
    drawArm(-armSX, shoulderY + 14, -armSX - 16, shoulderY + 58, -armSX - 6, shoulderY + 102, sleeveCol, sleeveShad, 'open');
  } else {
    drawArm(-armSX, shoulderY + 14, -armSX - 14, shoulderY + 58, -armSX - 6, shoulderY + 104, sleeveCol, sleeveShad, 'open');
  }

  // Neck
  const neckW = isDoc ? 22 : isElif ? 16 : 20;
  ctx.fillStyle = '#FCD5B5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-neckW / 2, shoulderY - 22, neckW, 28, 7);
  ctx.fill();
  ctx.stroke();

  // Torso Silhouette
  if (isElif) {
    // Tapered feminine waist + gently rounded hips + cream scoop-neck tee
    ctx.fillStyle = torsoMain;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(-26, shoulderY + 5);
    ctx.quadraticCurveTo(0, shoulderY - 4, 26, shoulderY + 5);
    ctx.bezierCurveTo(28, shoulderY + 42, 20, shoulderY + 72, 26, -158);
    ctx.lineTo(-26, -158);
    ctx.bezierCurveTo(-20, shoulderY + 72, -28, shoulderY + 42, -26, shoulderY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scoop neckline reveal
    ctx.fillStyle = '#FCD5B5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, shoulderY + 2);
    ctx.quadraticCurveTo(0, shoulderY + 20, 10, shoulderY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tailored open coral cardigan halves with curved front & buttons
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#F9734B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(side * 10, shoulderY + 3);
      ctx.lineTo(side * 27, shoulderY + 6);
      ctx.bezierCurveTo(side * 28, shoulderY + 42, side * 21, shoulderY + 72, side * 27, -154);
      ctx.lineTo(side * 8, -154);
      ctx.quadraticCurveTo(side * 6, shoulderY + 64, side * 10, shoulderY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cardigan inner lapel & 2 small buttons
      ctx.fillStyle = '#D85732';
      ctx.beginPath();
      ctx.arc(side * 12, shoulderY + 44, 2.5, 0, Math.PI * 2);
      ctx.arc(side * 11, shoulderY + 72, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isDoc) {
    // Teal medical scrubs V-neck base torso + dark belt waist
    ctx.fillStyle = '#0D6E7A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-38, shoulderY + 6);
    ctx.quadraticCurveTo(0, shoulderY - 6, 38, shoulderY + 6);
    ctx.lineTo(34, -162);
    ctx.lineTo(-34, -162);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scrubs V-neck skin reveal
    ctx.fillStyle = '#FCD5B5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, shoulderY + 1);
    ctx.lineTo(0, shoulderY + 24);
    ctx.lineTo(12, shoulderY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long open white doctor lab coat extending smoothly to mid-thigh (-114)
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(side * 13, shoulderY + 2);
      ctx.lineTo(side * 39, shoulderY + 6);
      ctx.bezierCurveTo(side * 42, shoulderY + 64, side * 41, -148, side * 38, -114);
      ctx.lineTo(side * 12, -114);
      ctx.lineTo(side * 11, shoulderY + 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Coat cel-shadow fold on outer edge
      ctx.fillStyle = '#DCE5F0';
      ctx.beginPath();
      ctx.moveTo(side * 30, shoulderY + 12);
      ctx.lineTo(side * 37, shoulderY + 12);
      ctx.lineTo(side * 36, -117);
      ctx.lineTo(side * 29, -117);
      ctx.closePath();
      ctx.fill();

      // Sharp notched lab coat lapel
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(side * 13, shoulderY + 2);
      ctx.lineTo(side * 25, shoulderY + 18);
      ctx.lineTo(side * 18, shoulderY + 25);
      ctx.lineTo(side * 24, shoulderY + 33);
      ctx.lineTo(side * 11, shoulderY + 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle pocket line
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(side * 25 - 8, -172, 16, 19, 3);
      ctx.stroke();
    }

    // Chest pocket + blue clinic pen on Dr. Can's left chest
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(17, shoulderY + 40, 14, 15, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(21, shoulderY + 32, 4, 9);

    // Metallic Stethoscope draped cleanly around neck
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, shoulderY + 16, 22, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19, shoulderY + 28);
    ctx.lineTo(-22, shoulderY + 52);
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-22, shoulderY + 54, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(-22, shoulderY + 54, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Emre turquoise crew-neck sweater
    ctx.fillStyle = torsoMain;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-35, shoulderY + 6);
    ctx.quadraticCurveTo(0, shoulderY - 6, 35, shoulderY + 6);
    ctx.bezierCurveTo(39, shoulderY + 54, 37, -182, 33, -162);
    ctx.lineTo(-33, -162);
    ctx.bezierCurveTo(-37, -182, -39, shoulderY + 54, -35, shoulderY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = torsoShadow;
    ctx.beginPath();
    ctx.moveTo(-32, shoulderY + 8);
    ctx.lineTo(-22, shoulderY + 8);
    ctx.lineTo(-24, -165);
    ctx.lineTo(-31, -165);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 4, 15, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-31, -172);
    ctx.lineTo(31, -172);
    ctx.stroke();
  }

  // Near Arm / Foreground Pose + Props
  if (pose === 'thumbsUp') {
    drawArm(armSX, shoulderY + 14, armSX + 20, shoulderY + 46, armSX + 22, shoulderY + 16, sleeveCol, sleeveShad, 'thumbsUp');
  } else if (pose === 'pointUp') {
    drawArm(armSX, shoulderY + 14, armSX + 30, shoulderY + 20, armSX + 30, shoulderY - 34, sleeveCol, sleeveShad, 'pointUp');
  } else if (pose === 'thinkingChin') {
    drawArm(armSX, shoulderY + 14, armSX + 20, shoulderY + 48, 11, shoulderY - 14, sleeveCol, sleeveShad, 'chin');
  } else if (pose === 'explainHand') {
    drawArm(armSX, shoulderY + 14, armSX + 26, shoulderY + 46, armSX + 24, shoulderY + 28, sleeveCol, sleeveShad, 'open');
  } else if (pose === 'holdClipboard') {
    drawArm(armSX, shoulderY + 14, armSX + 16, shoulderY + 62, 16, shoulderY + 62, sleeveCol, sleeveShad, 'fist');
    ctx.save();
    ctx.translate(18, shoulderY + 58);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#1E3A5F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -28, 40, 54, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-14, -18, 28, 38);
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-10, -32, 20, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pose === 'crossedArms') {
    drawArm(armSX, shoulderY + 14, armSX + 14, shoulderY + 52, -10, shoulderY + 52, sleeveCol, sleeveShad, 'fist');
    drawArm(-armSX, shoulderY + 14, -armSX - 12, shoulderY + 54, 14, shoulderY + 56, sleeveCol, sleeveShad, 'fist');
  } else if (pose === 'handsOnHips') {
    drawArm(armSX, shoulderY + 14, armSX + 24, shoulderY + 56, armSX + 2, shoulderY + 96, sleeveCol, sleeveShad, 'fist');
  } else if (pose === 'walk') {
    drawArm(armSX, shoulderY + 14, armSX + 14, shoulderY + 56, armSX + 12 + walkPhase * 18, shoulderY + 98, sleeveCol, sleeveShad, 'open');
  }

  // Head
  ctx.save();
  ctx.translate(0, shoulderY - 56);
  drawHumanHeadV2(ctx, who, expression, timeSec, isTalking);
  ctx.restore();

  ctx.restore();
}

function drawMirmirHead(
  ctx: CanvasRenderingContext2D,
  mood: RefCatMood,
  timeSec: number,
  facing: 1 | -1 = 1
): void {
  ctx.save();

  // Ears
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 25, -24);
    ctx.rotate(dir * 0.22);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-13, 10);
    ctx.quadraticCurveTo(0, -24, 3, -24);
    ctx.quadraticCurveTo(14, -8, 12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(2, -14);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head oval
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 41, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tabby forehead M & cheek stripes
  ctx.strokeStyle = '#C2510A';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  for (const fx of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(fx, -29);
    ctx.lineTo(fx * 0.65, -18);
    ctx.stroke();
  }
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 38, -3);
    ctx.lineTo(dir * 27, -1);
    ctx.moveTo(dir * 36, 6);
    ctx.lineTo(dir * 26, 6);
    ctx.stroke();
  }

  // Cream muzzle patch
  ctx.fillStyle = '#FFF7E6';
  ctx.beginPath();
  ctx.ellipse(0, 14, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes matching 6 Mırmır Expressions
  const blink = timeSec % 4.0 > 3.86;
  for (const side of [-1, 1]) {
    const ex = side * 15;
    const ey = -3;

    if (mood === 'happy' || mood === 'sleepy' || blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      if (mood === 'sleepy') {
        ctx.arc(ex, ey, 8, 0.15, Math.PI - 0.15);
      } else {
        ctx.arc(ex, ey + 2, 8, Math.PI * 1.12, Math.PI * 1.88);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 8.5, mood === 'grumpy' ? 7 : 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, ey + 0.5, mood === 'shocked' ? 3.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 2, ey - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (mood === 'grumpy') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex - side * 8, ey - 8);
        ctx.lineTo(ex + side * 6, ey - 12);
        ctx.stroke();
      }
    }
  }

  // Pink nose + mouth
  ctx.fillStyle = '#FB7185';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4.5, 6);
  ctx.lineTo(4.5, 6);
  ctx.lineTo(0, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (mood === 'shocked' || mood === 'question') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(0, 18, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-7, 16);
    ctx.quadraticCurveTo(-3.5, 21, 0, 15);
    ctx.quadraticCurveTo(3.5, 21, 7, 16);
    ctx.stroke();
  }

  // Whiskers
  ctx.lineWidth = 1.8;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 18, 12);
    ctx.lineTo(dir * 42, 9);
    ctx.moveTo(dir * 18, 17);
    ctx.lineTo(dir * 41, 18);
    ctx.stroke();
  }

  // Comic overlays (?, shock marks, grumpy mark)
  if (mood === 'question') {
    ctx.save();
    ctx.translate(46, -16);
    ctx.scale(facing, 1);
    ctx.fillStyle = INK;
    ctx.font = getCanvasFont(900, 32, 'sans');
    ctx.fillText('?', 0, 0);
    ctx.restore();
  } else if (mood === 'shocked') {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    for (const ax of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.moveTo(ax, -44);
      ctx.lineTo(ax * 1.1, -55);
      ctx.stroke();
    }
  } else if (mood === 'grumpy') {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(36, -30);
    ctx.lineTo(42, -24);
    ctx.moveTo(42, -30);
    ctx.lineTo(36, -24);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawMirmirRefCat(
  ctx: CanvasRenderingContext2D,
  options: {
    x: number;
    y: number;
    scale?: number;
    pose: RefCatPose;
    mood: RefCatMood;
    timeSec: number;
    facing?: 1 | -1;
  }
): void {
  const { x, y, pose, mood, timeSec, facing = 1 } = options;
  const scale = options.scale ?? 1;
  const wag = Math.sin(timeSec * 4) * 10;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(22, 34, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 5, pose === 'curledSleep' ? 68 : 50, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pose === 'curledSleep') {
    // Tail wrapping cozy curled cat body
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -24, 54, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4;
    for (const sx of [-24, -6, 12]) {
      ctx.beginPath();
      ctx.moveTo(sx, -50);
      ctx.lineTo(sx - 4, -34);
      ctx.stroke();
    }

    // Curled tail tip
    ctx.beginPath();
    ctx.moveTo(-46, -12);
    ctx.quadraticCurveTo(-24, 12, 16, 4);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 10.5;
    ctx.stroke();

    ctx.save();
    ctx.translate(22, -32);
    drawMirmirHead(ctx, 'sleepy', timeSec, facing);
    ctx.restore();
  } else if (pose === 'rubStretch') {
    // Arched rubbing pose matching Reference Sheet bottom-right!
    const bob = Math.sin(timeSec * 3.5) * 3;
    // Tall curved tail
    ctx.beginPath();
    ctx.moveTo(-42, -52);
    ctx.bezierCurveTo(-56, -98, -28, -124 + wag * 0.4, -8 + wag * 0.3, -128);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 9.5;
    ctx.stroke();

    // Far legs
    for (const [lx, rx] of [[-30, -34], [26, 30]]) {
      ctx.fillStyle = '#EA761C';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lx - 7, -46, 14, 46, 7);
      ctx.fill();
      ctx.stroke();
    }

    // Arched torso
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -56 + bob, 48, 28, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Near legs
    for (const lx of [-20, 32]) {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(lx - 8, -46, 16, 46, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF7E6';
      ctx.beginPath();
      ctx.ellipse(lx + 2, 0, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Collar + Gold Bell
    ctx.save();
    ctx.translate(36, -68 + bob);
    ctx.rotate(0.42);
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-14, -4, 28, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 7, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(42, -92 + bob);
    ctx.rotate(0.18);
    drawMirmirHead(ctx, mood, timeSec, facing);
    ctx.restore();
  } else {
    // Sitting pose matching Mırmır reference sheet
    ctx.beginPath();
    ctx.moveTo(28, -14);
    ctx.bezierCurveTo(64, -18, 70, -64 + wag * 0.4, 56 + wag * 0.5, -88);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-26, -72);
    ctx.bezierCurveTo(-40, -34, -38, -2, -28, 0);
    ctx.lineTo(28, 0);
    ctx.bezierCurveTo(38, -2, 40, -34, 26, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream chest + paws
    ctx.fillStyle = '#FFF7E6';
    ctx.beginPath();
    ctx.ellipse(0, -40, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const lx of [-13, 13]) {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lx - 7, -46, 14, 44, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF7E6';
      ctx.beginPath();
      ctx.ellipse(lx, 0, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Orange collar + gold bell
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-22, -74, 44, 9, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -61, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -96);
    drawMirmirHead(ctx, mood, timeSec, facing);
    ctx.restore();
  }

  ctx.restore();
}
