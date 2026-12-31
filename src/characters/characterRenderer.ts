import { VET_NOT_PALETTE } from '../engine/brandPalette.ts';
import {
  CharacterAngle,
  CharacterAnimation,
  CharacterExpression,
  DogAppearanceMode,
  VetNotCharacterId,
} from './characterRegistry.ts';

export interface CharacterRenderParams {
  id: VetNotCharacterId;
  x: number;
  y: number;
  scale?: number;
  angle?: CharacterAngle;
  expression?: CharacterExpression;
  animation?: CharacterAnimation;
  timeSec: number;
  dogMode?: DogAppearanceMode;
  tailPose?: 'default' | 'upright' | 'question' | 'swish' | 'puffed' | 'low';
  vetGender?: 'male' | 'female';
  ikTarget?: { x: number; y: number } | null;
}

interface Point2D {
  x: number;
  y: number;
}

const INK = '#16222E';

export function solve2BoneIK(
  shoulder: Point2D,
  target: Point2D,
  len1: number,
  len2: number,
  bendSign: 1 | -1 = 1
): { elbow: Point2D; wrist: Point2D } {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const maxReach = (len1 + len2) * 0.98;
  const minReach = Math.abs(len1 - len2) + 8;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle1 = Math.max(
    -1,
    Math.min(1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist))
  );
  const angle1 = baseAngle + bendSign * Math.acos(cosAngle1);

  const elbow: Point2D = {
    x: shoulder.x + Math.cos(angle1) * len1,
    y: shoulder.y + Math.sin(angle1) * len1,
  };
  const wrist: Point2D = {
    x: shoulder.x + (dx / rawDist) * dist,
    y: shoulder.y + (dy / rawDist) * dist,
  };
  return { elbow, wrist };
}

function drawSeamlessChainLimb(
  ctx: CanvasRenderingContext2D,
  points: Point2D[],
  thickness: number,
  fill: string,
  outline = INK,
  lineWidth = 4.2
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    if (points.length === 3) {
      const mid1x = (points[0].x + points[1].x) * 0.5;
      const mid1y = (points[0].y + points[1].y) * 0.5;
      const mid2x = (points[1].x + points[2].x) * 0.5;
      const mid2y = (points[1].y + points[2].y) * 0.5;
      ctx.lineTo(mid1x, mid1y);
      ctx.quadraticCurveTo(points[1].x, points[1].y, mid2x, mid2y);
      ctx.lineTo(points[2].x, points[2].y);
    } else {
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
    }
  };

  trace();
  ctx.strokeStyle = outline;
  ctx.lineWidth = thickness + lineWidth * 2;
  ctx.stroke();

  trace();
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.stroke();

  ctx.restore();
}

function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  a: Point2D,
  b: Point2D,
  rStart: number,
  rEnd: number,
  fill: string,
  outline = INK,
  lineWidth = 4.0
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const baseAngle = Math.atan2(dy, dx);
  const startCapAngle = baseAngle - Math.PI / 2;
  const endCapAngle = baseAngle + Math.PI / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(b.x, b.y, rEnd, startCapAngle, endCapAngle, false);
  ctx.arc(a.x, a.y, rStart, endCapAngle, baseAngle + Math.PI * 1.5, false);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function getAngleOrientation(angle: CharacterAngle): {
  facing: 1 | -1;
  profileFactor: number;
  isBack: boolean;
} {
  switch (angle) {
    case 'front':
      return { facing: 1, profileFactor: 0, isBack: false };
    case 'frontThreeQuarter':
      return { facing: 1, profileFactor: 0.25, isBack: false };
    case 'sideRight':
      return { facing: 1, profileFactor: 0.78, isBack: false };
    case 'sideLeft':
      return { facing: -1, profileFactor: 0.78, isBack: false };
    case 'rearThreeQuarter':
      return { facing: 1, profileFactor: 0.45, isBack: true };
    case 'back':
      return { facing: 1, profileFactor: 0, isBack: true };
  }
}

function drawPawEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.22, size * 0.34, size * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [tx, ty] of [
    [-size * 0.32, -size * 0.14],
    [-size * 0.11, -size * 0.3],
    [size * 0.11, -size * 0.3],
    [size * 0.32, -size * 0.14],
  ]) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, size * 0.11, size * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ============================================================================
 * MIRMIR (ORANGE TABBY CAT) — Reference-Matched Cel-Shaded Cat Renderer
 * ========================================================================== */

function drawMirmirCollar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rot = 0,
  width = 46
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = '#EA580C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-width / 2, -5, width, 10, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 9, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawVideoCatEyes(
  ctx: CanvasRenderingContext2D,
  faceShift: number,
  blinkOpen: number,
  expression: CharacterExpression,
  timeSec: number
): void {
  const isClosedHappy =
    expression === 'happy' ||
    expression === 'loving' ||
    expression === 'sleepy' ||
    blinkOpen < 0.3;

  for (const side of [-1, 1]) {
    const ex = faceShift + side * 16;
    const ey = -4;

    if (isClosedHappy) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expression === 'sleepy') {
        ctx.arc(ex, ey, 9.5, 0.15, Math.PI - 0.15, false);
      } else {
        ctx.arc(ex, ey + 2.5, 9.5, Math.PI * 1.12, Math.PI * 1.88, false);
      }
      ctx.stroke();
      continue;
    }

    const eyeRx = 10.5;
    const eyeRy = expression === 'discomfort' ? 8.5 : 11.8;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookX = Math.sin(timeSec * 1.2) * 1.4;
    const pupilR = expression === 'alert' ? 4.4 : expression === 'curious' ? 6.4 : 5.5;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex + lookX, ey + 0.8, pupilR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + lookX - 2.2, ey - 2.2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (expression === 'discomfort' || expression === 'concerned') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * 9, ey - 9);
      ctx.lineTo(ex + side * 7, ey - 13);
      ctx.stroke();
    }
  }
}

function drawVideoCatHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  tilt: number,
  orient: { facing: 1 | -1; profileFactor: number; isBack: boolean },
  expression: CharacterExpression,
  blinkOpen: number,
  timeSec: number,
  lineW = 4.0
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);

  const flatten =
    expression === 'discomfort'
      ? 0.45 + Math.sin(timeSec * 4.5) * 0.14
      : expression === 'concerned'
        ? 0.38
        : 0;

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 27, -28);
    ctx.rotate(dir * (0.24 + flatten));
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(-15, 11);
    ctx.quadraticCurveTo(-2, -28, 3, -30);
    ctx.quadraticCurveTo(15, -11, 15, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!orient.isBack) {
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.moveTo(-7, 6);
      ctx.lineTo(2, -18);
      ctx.lineTo(9, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.ellipse(0, 0, 45, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!orient.isBack) {
    const faceShift = orient.profileFactor * 7;

    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    for (const fx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(faceShift + fx, -33);
      ctx.lineTo(faceShift + fx * 0.7, -20);
      ctx.stroke();
    }
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(faceShift + dir * 41, -4);
      ctx.lineTo(faceShift + dir * 30, -2);
      ctx.moveTo(faceShift + dir * 39, 7);
      ctx.lineTo(faceShift + dir * 29, 7);
      ctx.stroke();
    }

    ctx.fillStyle = '#FFF7E6';
    ctx.beginPath();
    ctx.ellipse(faceShift, 15.5, 21, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    drawVideoCatEyes(ctx, faceShift, blinkOpen, expression, timeSec);

    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(faceShift - 5, 7);
    ctx.lineTo(faceShift + 5, 7);
    ctx.lineTo(faceShift, 12.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    if (expression === 'discomfort' || expression === 'alert') {
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(faceShift, 20.5, 6.2, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(faceShift - 8, 19);
      ctx.quadraticCurveTo(faceShift - 4, 24, faceShift, 18);
      ctx.quadraticCurveTo(faceShift + 4, 24, faceShift + 8, 19);
      ctx.stroke();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    for (const dir of [-1, 1]) {
      for (const wy of [-1, 5]) {
        ctx.beginPath();
        ctx.moveTo(faceShift + dir * 19, 13 + wy);
        ctx.lineTo(faceShift + dir * 44, 10 + wy * 1.7);
        ctx.stroke();
      }
    }

    // Comic expression cues (shock marks on alert, grumpy X on discomfort)
    if (expression === 'alert') {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.2;
      for (const ax of [-22, 0, 22]) {
        ctx.beginPath();
        ctx.moveTo(ax, -45);
        ctx.lineTo(ax * 1.1, -56);
        ctx.stroke();
      }
    } else if (expression === 'discomfort') {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(38, -32);
      ctx.lineTo(44, -26);
      ctx.moveTo(44, -32);
      ctx.lineTo(38, -26);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawVetNotCat(
  ctx: CanvasRenderingContext2D,
  params: CharacterRenderParams
): { collarAnchor: Point2D; headAnchor: Point2D; backAnchor: Point2D } {
  const scale = params.scale ?? 1;
  const angle = params.angle ?? 'front';
  const expression = params.expression ?? 'curious';
  const anim = params.animation ?? 'sit';
  const t = params.timeSec;
  const orient = getAngleOrientation(angle);

  const lineW = 4.0;
  const breath = Math.sin(t * 2.5) * 1.8;
  const blinkCycle = t % 4.0;
  const blinkOpen = blinkCycle > 3.85 ? Math.abs(Math.cos((blinkCycle - 3.85) * 20)) : 1;

  const isLying = anim === 'liePurr' || anim === 'curledSleep';
  const isKnead = anim === 'kneadBlanket' || anim === 'kneadLap';
  const isPawScent = anim === 'pawScentCheck';
  const isScratchPost = anim === 'scratchPost';
  const isRubStretch = anim === 'rubStretch' || anim === 'stretch';
  const isCrouch = anim === 'crouchHide' || anim === 'poopPosture' || anim === 'sniff';
  const isMoving = anim === 'walk' || anim === 'runZoomies';

  ctx.save();
  ctx.translate(params.x, params.y);
  ctx.scale(scale * orient.facing, scale);

  ctx.fillStyle = 'rgba(22, 34, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 4, isLying ? 86 : 62, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  let headPos = { x: 0, y: -112 };
  let neckPos = { x: 0, y: -82 };
  let backPos = { x: 0, y: -70 };

  if (isLying) {
    const purrVib = anim === 'liePurr' ? Math.sin(t * 28) * 1.4 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-64, -22);
    ctx.bezierCurveTo(-96, -24, -104, -68, -76, -80);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 19;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 11.5;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(-4 + purrVib * 0.4, -30, 64, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    for (const sx of [-36, -16, 4]) {
      ctx.beginPath();
      ctx.moveTo(sx, -59);
      ctx.lineTo(sx - 4, -40);
      ctx.stroke();
    }

    for (const px of [22, 48]) {
      ctx.fillStyle = '#FFF7E6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(px, -3, 14, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (anim === 'liePurr') {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 3.2;
      for (const side of [-1, 1]) {
        const rOff = (t * 24) % 16;
        ctx.beginPath();
        ctx.arc(side * 72, -38, 16 + rOff, side > 0 ? -0.6 : Math.PI - 0.6, side > 0 ? 0.6 : Math.PI + 0.6);
        ctx.stroke();
      }
    }

    drawMirmirCollar(ctx, 30, -34, 0.45, 34);

    headPos = { x: 40 + purrVib * 0.4, y: -54 + breath * 0.5 };
    neckPos = { x: 30, y: -34 };
    backPos = { x: -6, y: -56 };
    drawVideoCatHead(ctx, headPos.x, headPos.y, 0.04, orient, anim === 'curledSleep' ? 'sleepy' : expression, blinkOpen, t, lineW);
  } else if (isKnead) {
    // Phase-shifted alternating front-paw kneading (sin/cos + π) on plush blanket or cozy lap throw
    const isLap = anim === 'kneadLap';
    const phase = t * 5.6;
    const pressL = Math.max(0, Math.sin(phase));
    const pressR = Math.max(0, Math.sin(phase + Math.PI));
    const bob = Math.cos(phase * 2) * 2.2;
    const tailWag = Math.sin(t * 3.1) * 11;

    // Plush surface beneath Mırmır (teal blanket or cream lap throw)
    ctx.save();
    ctx.fillStyle = isLap ? '#FFF8E6' : '#0F766E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(-80, -24, 160, 32, 16);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isLap ? '#A7F3D0' : '#99F6E4';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.roundRect(-68, -17, 136, 18, 9);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dynamic compression dimples under each pressing paw
    ctx.fillStyle = 'rgba(11, 47, 58, 0.2)';
    ctx.beginPath();
    ctx.ellipse(-18, -6 + pressL * 3, 15 + pressL * 4, 5 + pressL * 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -6 + pressR * 3, 15 + pressR * 4, 5 + pressR * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Curled happy tail behind torso
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, -34 + bob);
    ctx.bezierCurveTo(-82, -46 + bob, -86 + tailWag * 0.4, -104, -56 + tailWag * 0.5, -114);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.restore();

    // Rounded seated torso gently swaying with kneading rhythm
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(0, -56 + bob, 44, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF7E6';
    ctx.beginPath();
    ctx.ellipse(orient.profileFactor * 4, -50 + bob, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tabby side stripes
    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 40, -64 + bob);
      ctx.lineTo(dir * 27, -60 + bob);
      ctx.moveTo(dir * 42, -48 + bob);
      ctx.lineTo(dir * 29, -45 + bob);
      ctx.stroke();
    }

    // Alternating kneading front paws
    for (const [px, press] of [
      [-17, pressL],
      [17, pressR],
    ] as [number, number][]) {
      const pawY = -2 - (1 - press) * 16;
      drawTaperedLimb(ctx, { x: px, y: -56 + bob }, { x: px, y: pawY - 6 }, 10.5, 8.5, '#F59E0B', INK, 3.5);
      ctx.save();
      ctx.translate(px, pawY);
      ctx.scale(1 + press * 0.14, 1 - press * 0.1);
      ctx.fillStyle = '#FFF7E6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Subtle mint press ripple
      if (press > 0.62) {
        ctx.strokeStyle = '#A7F3D0';
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = (press - 0.62) * 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 5, 19 + press * 8, 6.5, 0, 0, Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMirmirCollar(ctx, orient.profileFactor * 4, -84 + bob, 0, 44);
    headPos = { x: orient.profileFactor * 5, y: -112 + bob + breath * 0.4 };
    neckPos = { x: 0, y: -84 + bob };
    backPos = { x: 0, y: -96 + bob };
    drawVideoCatHead(
      ctx,
      headPos.x,
      headPos.y,
      Math.sin(t * 2.6) * 0.04,
      orient,
      isLap ? 'sleepy' : expression,
      blinkOpen,
      t,
      lineW
    );
  } else if (isScratchPost) {
    // Sisal scratching post column directly in front of Mırmır + alternating vertical rake strokes
    const rakeL = Math.sin(t * 7.2);
    const rakeR = Math.sin(t * 7.2 + Math.PI);
    const bodyStretch = Math.sin(t * 3.6) * 3;

    // Compact sisal scratching post
    ctx.save();
    ctx.fillStyle = '#D6B98C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(42, -162, 34, 160, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#A17E4E';
    ctx.lineWidth = 2.4;
    for (let sy = -150; sy < -12; sy += 14) {
      ctx.beginPath();
      ctx.moveTo(45, sy);
      ctx.lineTo(73, sy + 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(24, -14, 70, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Raised tail
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-36, -54);
    ctx.bezierCurveTo(-76, -86, -70, -138, -42, -146);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 10.5;
    ctx.stroke();
    ctx.restore();

    // Hind legs planted
    for (const lx of [-24, -4]) {
      drawTaperedLimb(ctx, { x: lx, y: -42 }, { x: lx - 4, y: -2 }, 11, 8.5, '#F59E0B', INK, 3.6);
    }

    // Stretched upright-diagonal torso leaning into the post
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(2, -78 + bodyStretch * 0.4, 34, 52, 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Alternating front paws raking down sisal column
    for (const [yOff, rake] of [
      [-108, rakeL],
      [-92, rakeR],
    ] as [number, number][]) {
      const targetY = yOff + rake * 20;
      drawTaperedLimb(ctx, { x: 18, y: -96 }, { x: 46, y: targetY }, 10, 8, '#F59E0B', INK, 3.4);
      ctx.fillStyle = '#FFF7E6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(48, targetY, 10, 7.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawMirmirCollar(ctx, 18, -116, 0.25, 42);
    headPos = { x: 12, y: -146 + bodyStretch * 0.5 };
    neckPos = { x: 18, y: -116 };
    backPos = { x: -16, y: -88 };
    drawVideoCatHead(ctx, headPos.x, headPos.y, -0.1, orient, expression, blinkOpen, t, lineW);
  } else if (isRubStretch) {
    const bob = Math.sin(t * 3.5) * 3;
    const wag = Math.sin(t * 4) * 10;

    ctx.beginPath();
    ctx.moveTo(-46, -56);
    ctx.bezierCurveTo(-62, -104, -32, -134 + wag * 0.4, -10 + wag * 0.3, -138);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 11;
    ctx.stroke();

    for (const lx of [-34, 30]) {
      ctx.fillStyle = '#EA761C';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.roundRect(lx - 8, -50, 16, 50, 8);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(0, -62 + bob, 54, 31, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (const sx of [-18, -2, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx, -88 + bob);
      ctx.lineTo(sx - 4, -68 + bob);
      ctx.stroke();
    }

    for (const lx of [-22, 35]) {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(lx - 9, -50, 18, 50, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF7E6';
      ctx.beginPath();
      ctx.ellipse(lx + 2, 0, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawMirmirCollar(ctx, 40, -76 + bob, 0.42, 34);

    headPos = { x: 46, y: -102 + bob };
    neckPos = { x: 40, y: -76 + bob };
    backPos = { x: 0, y: -88 + bob };
    drawVideoCatHead(ctx, headPos.x, headPos.y, 0.16, orient, expression, blinkOpen, t, lineW);
  } else if (isMoving || isCrouch) {
    const strideFreq = anim === 'runZoomies' ? 14 : 6;
    const stride = isMoving ? Math.sin(t * strideFreq) * 20 : 0;
    const crouchY = isCrouch ? 24 : 0;
    const bounce = isMoving ? Math.abs(Math.sin(t * strideFreq)) * 10 : 0;

    ctx.save();
    ctx.translate(0, -bounce);

    const tailWag = Math.sin(t * (expression === 'discomfort' ? 12 : 4)) * 14;
    ctx.beginPath();
    ctx.moveTo(-54, -56 + crouchY);
    ctx.quadraticCurveTo(-92, -88 + crouchY + tailWag * 0.5, -76, -118 + crouchY + tailWag);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 19;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 11.5;
    ctx.stroke();

    drawTaperedLimb(ctx, { x: -42, y: -42 + crouchY }, { x: -46 - stride, y: 0 }, 13, 8.5, '#EA761C', INK, 3.8);
    drawTaperedLimb(ctx, { x: 38, y: -42 + crouchY }, { x: 40 + stride, y: 0 }, 13, 8.5, '#EA761C', INK, 3.8);

    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(0, -56 + crouchY * 0.6, 58, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rh = { x: -32 + stride, y: 2 };
    const rf = { x: 48 - stride, y: 2 };
    drawTaperedLimb(ctx, { x: -34, y: -42 + crouchY }, rh, 14, 9, '#F59E0B', INK, lineW);
    drawTaperedLimb(ctx, { x: 42, y: -42 + crouchY }, rf, 13, 9, '#F59E0B', INK, lineW);

    for (const p of [rh, rf]) {
      ctx.fillStyle = '#FFF7E6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(p.x + 3, p.y, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawMirmirCollar(ctx, 38, -68 + crouchY * 0.6, 0.35, 34);

    headPos = { x: 44, y: -88 + crouchY * 0.6 };
    neckPos = { x: 34, y: -64 + crouchY * 0.6 };
    backPos = { x: 0, y: -84 + crouchY * 0.6 };
    drawVideoCatHead(ctx, headPos.x, headPos.y, 0.04, orient, expression, blinkOpen, t, lineW);
    ctx.restore();
  } else {
    const tailPose = params.tailPose ?? 'default';
    const isSharpTail = expression === 'alert' || expression === 'discomfort' || expression === 'concerned';
    const tailWag = Math.sin(t * (isSharpTail ? 11 : 3.2)) * (isSharpTail ? 20 : 10);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tailPose === 'upright') {
      const sway = Math.sin(t * 3.8) * 6;
      ctx.beginPath();
      ctx.moveTo(-34, -20);
      ctx.bezierCurveTo(-68, -28, -76, -86, -76 + sway, -152);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5.5;
      for (const sy of [-68, -98, -128]) {
        ctx.beginPath();
        ctx.moveTo(-81 + sway * ((sy + 40) / -112), sy);
        ctx.lineTo(-69 + sway * ((sy + 40) / -112), sy + 4);
        ctx.stroke();
      }
    } else if (tailPose === 'question') {
      const bob = Math.sin(t * 4.5) * 4;
      ctx.beginPath();
      ctx.moveTo(-34, -20);
      ctx.bezierCurveTo(-68, -26, -74, -84, -74, -138 + bob);
      ctx.bezierCurveTo(-74, -172 + bob, -108, -178 + bob, -116, -152 + bob);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5.5;
      for (const sy of [-72, -104]) {
        ctx.beginPath();
        ctx.moveTo(-80, sy);
        ctx.lineTo(-68, sy + 4);
        ctx.stroke();
      }
    } else if (tailPose === 'swish') {
      const whip = Math.sin(t * 10.5) * 28;
      ctx.beginPath();
      ctx.moveTo(-34, -22);
      ctx.bezierCurveTo(-76, -34 + whip * 0.25, -104, -62 + whip * 0.65, -118 + Math.abs(whip) * 0.15, -96 + whip);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 21;
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-98, -72 + whip * 0.55);
      ctx.lineTo(-88, -64 + whip * 0.55);
      ctx.stroke();
      // Subtle dynamic motion arcs
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-118, -94, 24, -1.9, -0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-118, -94, 24, 0.5, 1.9);
      ctx.stroke();
    } else if (tailPose === 'puffed') {
      const quiver = Math.sin(t * 18) * 2.5;
      ctx.save();
      ctx.translate(quiver, 0);
      const tufts: [number, number, number][] = [
        [-68, -54, -1],
        [-80, -84, -1],
        [-88, -114, -1],
        [-91, -140, -1],
        [-68, -54, 1],
        [-80, -84, 1],
        [-88, -114, 1],
        [-91, -140, 1],
      ];
      // Outer ink pass: tail core + spiky fur tufts
      ctx.strokeStyle = INK;
      ctx.lineWidth = 42;
      ctx.beginPath();
      ctx.moveTo(-34, -20);
      ctx.bezierCurveTo(-72, -32, -88, -92, -92, -148);
      ctx.stroke();
      ctx.fillStyle = INK;
      for (const [tx, ty, dir] of tufts) {
        ctx.beginPath();
        ctx.moveTo(tx, ty - 14);
        ctx.lineTo(tx + dir * 34, ty - 2);
        ctx.lineTo(tx, ty + 14);
        ctx.closePath();
        ctx.fill();
      }
      // Inner amber fur fill pass (seamless, zero interior seam lines!)
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 32;
      ctx.beginPath();
      ctx.moveTo(-34, -20);
      ctx.bezierCurveTo(-72, -32, -88, -92, -92, -148);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      for (const [tx, ty, dir] of tufts) {
        ctx.beginPath();
        ctx.moveTo(tx - dir * 4, ty - 9);
        ctx.lineTo(tx + dir * 27, ty - 2);
        ctx.lineTo(tx - dir * 4, ty + 9);
        ctx.closePath();
        ctx.fill();
      }
      // Crisp tabby stripes across the fluffy tail
      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5.5;
      for (const sy of [-76, -108, -132]) {
        ctx.beginPath();
        ctx.moveTo(-98, sy);
        ctx.lineTo(-76, sy + 5);
        ctx.stroke();
      }
      ctx.restore();
    } else if (tailPose === 'low') {
      const droop = Math.sin(t * 1.4) * 1.2;
      ctx.beginPath();
      ctx.moveTo(-34, -14);
      ctx.bezierCurveTo(-68, -6, -98, -2 + droop, -124, 0 + droop);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 20;
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-98, -4 + droop);
      ctx.lineTo(-92, 2 + droop);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-34, -18);
      ctx.bezierCurveTo(-76, -22, -86, -74 + tailWag * 0.4, -66 + tailWag * 0.6, -102 + tailWag * 0.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 20;
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 12;
      ctx.stroke();

      ctx.strokeStyle = '#C2510A';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-72 + tailWag * 0.3, -82 + tailWag * 0.25);
      ctx.lineTo(-62 + tailWag * 0.4, -76 + tailWag * 0.25);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(-31, -84);
    ctx.bezierCurveTo(-46, -42, -44, -4, -34, 0);
    ctx.lineTo(34, 0);
    ctx.bezierCurveTo(44, -4, 46, -42, 31, -84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C2510A';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      for (const sy of [-54, -36]) {
        ctx.beginPath();
        ctx.moveTo(dir * 37, sy);
        ctx.lineTo(dir * 26, sy + 4);
        ctx.stroke();
      }
    }

    if (!orient.isBack) {
      ctx.fillStyle = '#FFF7E6';
      ctx.beginPath();
      ctx.ellipse(orient.profileFactor * 6, -46, 21, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const isPawPlay = anim === 'pawPlay';
    for (const lx of [-15, 15]) {
      if (isPawScent && lx === 15) {
        // Close-focus raised paw showing pink toe beans + expanding mint scent waves
        const liftY = -68 + Math.sin(t * 3.8) * 6;
        const reachX = 32;
        drawTaperedLimb(ctx, { x: 15, y: -56 }, { x: reachX, y: liftY }, 11, 9, '#F59E0B', INK, 3.6);
        // Radiating scent rings from interdigital glands
        for (let ri = 0; ri < 3; ri++) {
          const rp = (t * 0.95 + ri * 0.33) % 1;
          ctx.save();
          ctx.strokeStyle = ri % 2 === 0 ? '#0F766E' : '#34D399';
          ctx.globalAlpha = (1 - rp) * 0.85;
          ctx.lineWidth = 2.6 - rp * 1.4;
          ctx.beginPath();
          ctx.arc(reachX + 6, liftY - 2, 16 + rp * 34, -0.9, Math.PI * 0.65);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(reachX + 4, liftY - 2);
        ctx.rotate(-0.28);
        ctx.fillStyle = '#FFF7E6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 13.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pink central pad + 3 tiny toe beans
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.arc(0, 3, 5.2, 0, Math.PI * 2);
        ctx.fill();
        for (const [bx, by] of [
          [-6.5, -4],
          [0, -6.5],
          [6.5, -4],
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (isPawPlay && lx === 15) {
        const liftY = -88 + Math.sin(t * 9) * 14;
        const reachX = 34 + Math.cos(t * 7) * 8;
        drawTaperedLimb(ctx, { x: 15, y: -58 }, { x: reachX, y: liftY }, 10.5, 8.5, '#F59E0B', INK, 3.6);
        ctx.fillStyle = '#FFF7E6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(reachX + 2, liftY - 2, 11.5, 8, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        drawTaperedLimb(ctx, { x: lx, y: -56 }, { x: lx, y: -4 }, 10.5, 8.5, '#F59E0B', INK, 3.6);
        ctx.fillStyle = '#FFF7E6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(lx, 1, 11.5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    drawMirmirCollar(ctx, orient.profileFactor * 4, -84, 0, 48);

    const tilt =
      anim === 'headTilt' || expression === 'curious'
        ? Math.sin(t * 2) * 0.08 + 0.05
        : expression === 'happy' || expression === 'loving'
          ? Math.sin(t * 5) * 0.045
          : 0;

    headPos = { x: orient.profileFactor * 6, y: -112 + breath * 0.4 };
    neckPos = { x: 0, y: -82 };
    backPos = { x: 0, y: -96 };
    drawVideoCatHead(ctx, headPos.x, headPos.y, tilt, orient, expression, blinkOpen, t, lineW);
  }

  ctx.restore();

  return {
    collarAnchor: { x: params.x + orient.facing * neckPos.x * scale, y: params.y + neckPos.y * scale },
    headAnchor: { x: params.x + orient.facing * headPos.x * scale, y: params.y + (headPos.y - 16) * scale },
    backAnchor: { x: params.x + orient.facing * backPos.x * scale, y: params.y + backPos.y * scale },
  };
}

/* ============================================================================
 * PATI (BLUE-GREY DOG) — Unified Cel-Shaded Canine Renderer
 * ========================================================================== */

function drawVideoDogHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  tilt: number,
  orient: { facing: 1 | -1; profileFactor: number; isBack: boolean },
  expression: CharacterExpression,
  blinkOpen: number,
  timeSec: number,
  lineW = 4.0
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);

  const earLift =
    expression === 'alert' || expression === 'curious'
      ? -0.22
      : expression === 'concerned' || expression === 'discomfort'
        ? 0.14
        : Math.sin(timeSec * 2.4) * 0.04;

  // 1. Far floppy ear peeking behind far side of forehead
  if (!orient.isBack) {
    ctx.save();
    ctx.translate(20, -22);
    ctx.rotate(-0.24 - earLift * 0.5);
    ctx.fillStyle = '#6B7590';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.quadraticCurveTo(18, -6, 22, 22);
    ctx.quadraticCurveTo(22, 42, 8, 42);
    ctx.quadraticCurveTo(-4, 38, -8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Canine Skull + Forehead Stop + Snout Base
  ctx.fillStyle = VET_NOT_PALETTE.dogFur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.moveTo(-20, -34);
  ctx.bezierCurveTo(6, -42, 30, -30, 32, -8);
  ctx.quadraticCurveTo(36, -1, 48, 0);
  ctx.bezierCurveTo(60, 2, 62, 22, 46, 26);
  ctx.bezierCurveTo(28, 30, 12, 34, -6, 32);
  ctx.bezierCurveTo(-36, 30, -46, 4, -36, -20);
  ctx.quadraticCurveTo(-30, -31, -20, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!orient.isBack) {
    // 3. Cream canine muzzle & nose bridge blaze
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.quadraticCurveTo(22, -4, 46, 0);
    ctx.bezierCurveTo(59, 2, 61, 22, 45, 25);
    ctx.bezierCurveTo(28, 29, 14, 28, 6, 20);
    ctx.quadraticCurveTo(2, 10, 8, 2);
    ctx.closePath();
    ctx.fillStyle = VET_NOT_PALETTE.dogCream;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.0;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = VET_NOT_PALETTE.dogCream;
    ctx.beginPath();
    ctx.ellipse(22, -4, 7, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // 4. Nose
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(43, 0);
    ctx.quadraticCurveTo(54, -2, 57, 5);
    ctx.quadraticCurveTo(55, 13, 47, 13);
    ctx.quadraticCurveTo(40, 10, 43, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(50, 3.5, 2.8, 1.6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 5. Mouth + happy dog tongue
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(47, 12);
    ctx.quadraticCurveTo(44, 21, 30, 21);
    ctx.quadraticCurveTo(22, 21, 18, 17);
    ctx.stroke();

    if (
      expression === 'happy' ||
      expression === 'playful' ||
      expression === 'loving'
    ) {
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(29, 21);
      ctx.bezierCurveTo(29, 32, 41, 32, 41, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Canine Eyes
    const isClosedHappy =
      expression === 'happy' ||
      expression === 'loving' ||
      expression === 'sleepy' ||
      blinkOpen < 0.3;

    const eyeSpecs = [
      { x: 5, y: -13, rx: 7.5, ry: 9 },
      { x: 24, y: -14, rx: 6.5, ry: 8.5 },
    ];

    for (const eye of eyeSpecs) {
      if (isClosedHappy) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(eye.x, eye.y + 2, 6.5, Math.PI * 1.12, Math.PI * 1.88, false);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(eye.x, eye.y, eye.rx, eye.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const lookX = Math.sin(timeSec * 1.3) * 1.1;
        const pupilR = expression === 'alert' || expression === 'curious' ? 4.6 : 4.1;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(eye.x + 1.4 + lookX, eye.y + 0.6, pupilR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(eye.x + lookX, eye.y - 1.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const browLift = expression === 'alert' || expression === 'concerned' ? -3.5 : 0;
      const browTilt = expression === 'concerned' ? -2 : 0;
      ctx.moveTo(eye.x - 6, eye.y - 12 + browLift + browTilt);
      ctx.quadraticCurveTo(eye.x, eye.y - 15 + browLift, eye.x + 6, eye.y - 12 + browLift - browTilt);
      ctx.stroke();
    }
  }

  // 7. Floppy Dog Ear
  ctx.save();
  ctx.translate(-17, -14);
  ctx.rotate(0.16 + earLift);
  ctx.fillStyle = '#6B7590';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.bezierCurveTo(10, -10, 12, 6, 8, 30);
  ctx.bezierCurveTo(5, 48, -16, 52, -22, 34);
  ctx.bezierCurveTo(-26, 16, -18, -8, -4, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!orient.isBack) {
    ctx.fillStyle = VET_NOT_PALETTE.dogEarInner;
    ctx.beginPath();
    ctx.ellipse(-6, 22, 4.8, 13, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

export function drawVetNotDog(
  ctx: CanvasRenderingContext2D,
  params: CharacterRenderParams
): { collarAnchor: Point2D; headAnchor: Point2D; backAnchor: Point2D } {
  const scale = params.scale ?? 1;
  const angle = params.angle ?? 'frontThreeQuarter';
  const expression = params.expression ?? 'happy';
  const anim = params.animation ?? 'idle';
  const mode = params.dogMode ?? 'naturalQuadruped';
  const t = params.timeSec;
  const orient = getAngleOrientation(angle);

  const breath = Math.sin(t * 2.2) * 2.1;
  const blinkCycle = t % 4.0;
  const blinkOpen = blinkCycle > 3.85 ? Math.abs(Math.cos((blinkCycle - 3.85) * 20)) : 1;
  const wag = Math.sin(t * (expression === 'happy' || expression === 'playful' ? 9 : 3.2)) * 18;
  const isPoop = anim === 'poopPosture';
  const isSniff = anim === 'sniff';
  const isWalk = anim === 'walk' || anim === 'runZoomies';
  const isTremble = anim === 'tremble';
  const trembleX = isTremble ? Math.sin(t * 28) * 2.4 : 0;
  const trembleY = isTremble ? Math.cos(t * 22) * 1.1 : 0;
  const lineW = 4.2;

  ctx.save();
  ctx.translate(params.x + trembleX, params.y + trembleY);
  ctx.scale(scale * orient.facing, scale);

  ctx.fillStyle = 'rgba(22, 34, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 92, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'anthropomorphicMascot') {
    drawTaperedLimb(ctx, { x: -20, y: -60 }, { x: -24, y: 0 }, 16, 12, VET_NOT_PALETTE.dogFur, INK, lineW);
    drawTaperedLimb(ctx, { x: 20, y: -60 }, { x: 24, y: 0 }, 16, 12, VET_NOT_PALETTE.dogFur, INK, lineW);
    ctx.fillStyle = VET_NOT_PALETTE.teal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.roundRect(-40, -155, 80, 95, 28);
    ctx.fill();
    ctx.stroke();
    drawPawEmblem(ctx, 0, -112, 26, '#FFFFFF');
    drawVideoDogHead(ctx, 0, -192, 0, orient, expression, blinkOpen, t, lineW);
  } else {
    const hipDrop = isPoop ? 24 : anim === 'crouchHide' ? 14 : 0;
    const headDrop = isSniff ? 44 : isPoop ? 8 : anim === 'crouchHide' ? 14 : 0;
    const stride = isWalk ? Math.sin(t * (anim === 'runZoomies' ? 12 : 7)) * 16 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-58, -80 + hipDrop * 0.7);
    ctx.quadraticCurveTo(-96, -104 + hipDrop + wag * 0.45, -88, -134 + hipDrop + wag);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 20;
    ctx.stroke();
    ctx.strokeStyle = VET_NOT_PALETTE.dogFur;
    ctx.lineWidth = 11.5;
    ctx.stroke();
    ctx.restore();

    const farHindPaw: Point2D = { x: -56 - stride, y: -4 };
    const farFrontPaw: Point2D = { x: 28 + stride, y: -4 };
    drawSeamlessChainLimb(
      ctx,
      [
        { x: -46, y: -74 + hipDrop * 0.6 },
        { x: -58 - stride * 0.4, y: -38 + hipDrop * 0.3 },
        farHindPaw,
      ],
      20,
      '#6B7590',
      INK,
      4
    );
    drawSeamlessChainLimb(
      ctx,
      [
        { x: 34, y: -72 },
        { x: 31 + stride * 0.4, y: -36 },
        farFrontPaw,
      ],
      19,
      '#6B7590',
      INK,
      4
    );
    for (const fp of [farHindPaw, farFrontPaw]) {
      ctx.fillStyle = '#E5DAC5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(fp.x + 4, 0, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = VET_NOT_PALETTE.dogFur;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(-36, -106 + hipDrop * 0.5);
    ctx.bezierCurveTo(6, -108, 42, -110, 56, -90);
    ctx.bezierCurveTo(68, -72, 62, -42, 34, -40);
    ctx.bezierCurveTo(8, -38, -14, -44, -36, -42 + hipDrop * 0.6);
    ctx.bezierCurveTo(-64, -40 + hipDrop * 0.7, -70, -76 + hipDrop * 0.6, -58, -94 + hipDrop * 0.5);
    ctx.quadraticCurveTo(-50, -104 + hipDrop * 0.5, -36, -106 + hipDrop * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle cel-shading along back & belly
    ctx.fillStyle = 'rgba(107, 117, 144, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-8, -50 + hipDrop * 0.4, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!orient.isBack) {
      ctx.fillStyle = VET_NOT_PALETTE.dogCream;
      ctx.beginPath();
      ctx.ellipse(46, -68, 17, 25, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    const rhPaw: Point2D = { x: -38 + stride, y: -4 };
    const rhKnee: Point2D = { x: -46 + stride * 0.4, y: -38 + hipDrop * 0.3 };
    const rhHip: Point2D = { x: -42, y: -70 + hipDrop * 0.6 };
    drawSeamlessChainLimb(ctx, [rhHip, rhKnee, rhPaw], 22, VET_NOT_PALETTE.dogFur, INK, lineW);

    ctx.fillStyle = VET_NOT_PALETTE.dogFur;
    ctx.beginPath();
    ctx.ellipse(-43, -65 + hipDrop * 0.55, 20, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-43, -64 + hipDrop * 0.55, 18, -Math.PI * 0.72, -Math.PI * 0.12, false);
    ctx.stroke();

    const rfPaw: Point2D = { x: 46 - stride, y: -4 };
    const rfElbow: Point2D = { x: 44 - stride * 0.35, y: -38 };
    const rfShoulder: Point2D = { x: 42, y: -66 };
    drawSeamlessChainLimb(ctx, [rfShoulder, rfElbow, rfPaw], 21, VET_NOT_PALETTE.dogFur, INK, lineW);

    ctx.fillStyle = VET_NOT_PALETTE.dogFur;
    ctx.beginPath();
    ctx.ellipse(41, -63, 15, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const p of [rhPaw, rfPaw]) {
      ctx.fillStyle = VET_NOT_PALETTE.dogCream;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(p.x + 5, 0, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const headCx = isSniff ? 80 : 54;
    const headCy = -126 + headDrop + breath * 0.5;
    drawSeamlessChainLimb(
      ctx,
      [
        { x: 42, y: -88 },
        { x: headCx - 12, y: headCy + 18 },
      ],
      30,
      VET_NOT_PALETTE.dogFur,
      INK,
      lineW
    );
    ctx.fillStyle = VET_NOT_PALETTE.dogFur;
    ctx.beginPath();
    ctx.ellipse(42, -88, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!orient.isBack) {
      ctx.fillStyle = VET_NOT_PALETTE.dogCream;
      ctx.beginPath();
      ctx.ellipse(47, -70, 15, 22, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(isSniff ? 59 : 46, isSniff ? -89 : -98 + breath * 0.3);
    ctx.rotate(isSniff ? 0.45 : 0.22);
    ctx.fillStyle = VET_NOT_PALETTE.teal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-19, -7, 38, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = VET_NOT_PALETTE.gold;
    ctx.beginPath();
    ctx.arc(14, 11, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const headTilt = isSniff
      ? 0.32
      : anim === 'headTilt' || expression === 'curious'
        ? Math.sin(t * 2.2) * 0.08 + 0.04
        : 0;
    drawVideoDogHead(ctx, headCx, headCy, headTilt, orient, expression, blinkOpen, t, lineW);
  }

  ctx.restore();

  return {
    collarAnchor: { x: params.x + orient.facing * 48 * scale, y: params.y - 96 * scale },
    headAnchor: { x: params.x + orient.facing * 54 * scale, y: params.y - 156 * scale },
    backAnchor: { x: params.x, y: params.y - 104 * scale },
  };
}

/* ============================================================================
 * HUMAN CHARACTERS (EMRE, ELIF, MALE VET DR. CAN) — 1:5.2 Cel-Shaded Rig
 * ========================================================================== */

type InternalHumanExpression = 'happy' | 'wink' | 'surprised' | 'thinking' | 'angry' | 'sad';

function mapExpressionToHuman(expr: CharacterExpression): InternalHumanExpression {
  switch (expr) {
    case 'happy':
    case 'loving':
      return 'happy';
    case 'playful':
      return 'wink';
    case 'alert':
      return 'surprised';
    case 'curious':
    case 'explaining':
    case 'calm':
    case 'neutral':
    case 'sniffing':
      return 'thinking';
    case 'discomfort':
      return 'angry';
    case 'concerned':
    case 'sleepy':
      return 'sad';
  }
}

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

  ctx.fillStyle = '#DCE4EE';
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.quadraticCurveTo(-15, -14, -7, -15);
  ctx.lineTo(-4, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-17, 0, 45, 7, 3.5);
  ctx.fill();
  ctx.stroke();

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
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(-5, -24, 1, -24);
    ctx.quadraticCurveTo(6, -24, 5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
  expression: InternalHumanExpression,
  timeSec: number,
  isTalking: boolean,
  orient: { facing: 1 | -1; profileFactor: number; isBack: boolean },
  isFemaleDoc = false
): void {
  const isElif = who === 'elif';
  const isDoc = who === 'drcan';
  const isFemale = isElif || (isDoc && isFemaleDoc);
  const hairBase = isDoc ? (isFemaleDoc ? '#3B2316' : '#3B2316') : isElif ? '#633820' : '#5E3822';
  const hairHi = isDoc ? '#603B26' : isElif ? '#8A5233' : '#855236';
  const faceShift = orient.isBack ? 0 : orient.profileFactor * 6;

  ctx.save();

  if (isFemale) {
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

  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#FCD5B5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(dir * (isFemale ? 30 : 34), 4, 6.2, 9.2, dir * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isFemale) {
      ctx.fillStyle = isFemaleDoc ? '#A7F3D0' : '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dir * 31, 14, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (orient.isBack) {
    // Full back hair cap
    ctx.fillStyle = hairBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -10, 35, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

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

  ctx.fillStyle = 'rgba(224, 164, 122, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 33, isDoc ? 13 : 10, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isFemale) {
    ctx.fillStyle = 'rgba(248, 113, 113, 0.25)';
    ctx.beginPath();
    ctx.ellipse(faceShift - 17, 12, 7.2, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(faceShift + 17, 12, 7.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = isDoc ? 2.8 : 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(faceShift + 1, -2);
  ctx.quadraticCurveTo(faceShift + (isElif ? 3.8 : 5), 7, faceShift, 10);
  ctx.stroke();

  const blink = timeSec % 4.2 > 4.05;
  for (const side of [-1, 1]) {
    const ex = faceShift + side * (isElif ? 12.5 : 13.8);
    const ey = -4;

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

      if (isFemale) {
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

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  if (isTalking) {
    const openH = 5.5 + Math.abs(Math.sin(timeSec * 10)) * 5.2;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(faceShift - 9.5, 16);
    ctx.quadraticCurveTo(faceShift, 17, faceShift + 9.5, 16);
    ctx.quadraticCurveTo(faceShift + 8.5, 16 + openH, faceShift, 16 + openH);
    ctx.quadraticCurveTo(faceShift - 8.5, 16 + openH, faceShift - 9.5, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(faceShift - 7, 16.8, 14, 3, 1);
    ctx.fill();
  } else if (expression === 'happy' || expression === 'wink') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(faceShift - 9, 17);
    ctx.quadraticCurveTo(faceShift, 18, faceShift + 9, 17);
    ctx.quadraticCurveTo(faceShift + 7, 26, faceShift, 26);
    ctx.quadraticCurveTo(faceShift - 7, 26, faceShift - 9, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'surprised') {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(faceShift, 22, 5.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'angry' || expression === 'sad') {
    ctx.beginPath();
    ctx.moveTo(faceShift - 7, 23);
    ctx.quadraticCurveTo(faceShift, 19, faceShift + 7, 23);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(faceShift - 7, 20);
    ctx.quadraticCurveTo(faceShift, 24, faceShift + 7, 19);
    ctx.stroke();
  }

  ctx.fillStyle = hairBase;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  if (isFemale) {
    ctx.moveTo(-34, -2);
    ctx.bezierCurveTo(-36, -48, 34, -50, 34, -8);
    ctx.quadraticCurveTo(26, -18, 10, -24);
    ctx.quadraticCurveTo(-8, -14, -28, 10);
    ctx.quadraticCurveTo(-34, 6, -34, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isDoc) {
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

  ctx.strokeStyle = hairHi;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-2, -29, 17, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();

  ctx.restore();
}

export function drawAnimatedVetNotHuman(
  ctx: CanvasRenderingContext2D,
  params: CharacterRenderParams
): void {
  const scale = params.scale ?? 1;
  const angle = params.angle ?? 'front';
  const expression = params.expression ?? 'calm';
  const anim = params.animation ?? 'idle';
  const t = params.timeSec;
  const orient = getAngleOrientation(angle);

  const who: 'emre' | 'elif' | 'drcan' =
    params.id === 'VETNOT_VET_FEMALE_01'
      ? 'drcan'
      : params.id === 'VETNOT_OWNER_FEMALE_01'
        ? 'elif'
        : 'emre';
  const isElif = who === 'elif';
  const isDoc = who === 'drcan';
  const isFemaleDoc = isDoc && params.vetGender === 'female';

  const breath = Math.sin(t * 2.1) * 1.8;
  const isWalk = anim === 'walk';
  const walkPhase = isWalk ? Math.sin(t * 6.2) : 0;

  // Map high-level CharacterAnimation + Expression onto clean poses
  const isPhoneCall = anim === 'phoneCall';
  const isTakePhoto = anim === 'takePhoto';
  const isPointPanel = anim === 'pointPanel';
  const isWaveHello = anim === 'waveHello';
  const isStopGesture = anim === 'stopGesture';
  const isPetting = anim === 'petting';
  const isCrossedArms = anim === 'crossedArms';
  const isThinkingChin = anim === 'thinkingChin';
  const isThumbsUp = anim === 'thumbsUp';
  const isClipboard =
    anim === 'holdClipboard' || (anim === 'explainClinic' && t % 6 >= 3.2);
  const isClinicPoint = anim === 'explainClinic' && t % 6 < 3.2;

  const isTalking =
    isPhoneCall ||
    anim === 'explainClinic' ||
    expression === 'explaining' ||
    isWaveHello;

  let mappedExpr = mapExpressionToHuman(expression);
  if (isThumbsUp || isWaveHello) mappedExpr = 'happy';
  if (isThinkingChin) mappedExpr = 'thinking';
  if (isStopGesture) mappedExpr = 'surprised';

  ctx.save();
  ctx.translate(params.x, params.y);
  ctx.scale(scale * orient.facing, scale);

  // 1. Ground shadow
  ctx.fillStyle = 'rgba(22, 34, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 6, isDoc ? 50 : 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Legs + White Sneakers
  const hipTopY = isDoc ? -174 : isElif ? -162 : -168;
  const jeanColor = isDoc ? '#1E3A5F' : '#1B365D';
  const jeanShadow = '#132642';
  const legSpecs = isWalk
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

    ctx.fillStyle = jeanShadow;
    ctx.beginPath();
    ctx.moveTo(leg.hipX - halfThigh + 3, hipTopY + 2);
    ctx.lineTo(leg.hipX - 3, hipTopY + 2);
    ctx.lineTo(leg.footX - 2.5, leg.footY - 8);
    ctx.lineTo(leg.footX - halfAnkle + 2, leg.footY - 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(leg.footX - halfAnkle, leg.footY - 11);
    ctx.lineTo(leg.footX + halfAnkle, leg.footY - 11);
    ctx.stroke();

    drawRoundedShoe(ctx, leg.footX + 3, leg.footY, 1, leg.tilt);
  }

  // 3. Torso dimensions & Arm helper (K4 female owner wears a clean SOLID coral sweater, matching male owner!)
  const torsoMain = isDoc ? '#FFFFFF' : isElif ? '#F9734B' : '#0F8B8D';
  const torsoShadow = isDoc ? '#DCE5F0' : isElif ? '#D85732' : '#0B6B6D';
  const shoulderY = (isDoc ? -298 : isElif ? -278 : -286) + breath;
  const shoulderHalfW = isDoc ? 39 : isElif ? 26 : 35;
  const sleeveCol = isDoc ? '#FFFFFF' : isElif ? '#F9734B' : '#0F8B8D';
  const sleeveShad = isDoc ? '#DCE5F0' : isElif ? '#D85732' : '#0B6B6D';
  const armSX = shoulderHalfW - 3;

  const drawArm = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    wx: number,
    wy: number,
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
    ctx.strokeStyle = sleeveShad;
    ctx.lineWidth = midW;
    ctx.stroke();
    trace();
    ctx.strokeStyle = sleeveCol;
    ctx.lineWidth = innerW;
    ctx.stroke();
    ctx.restore();

    drawDetailedHand(ctx, wx, wy, handVariant);
  };

  // Far arm (behind torso)
  if (isWalk) {
    drawArm(-armSX, shoulderY + 14, -armSX - 14, shoulderY + 56, -armSX - 10 - walkPhase * 18, shoulderY + 98, 'open');
  } else if (isStopGesture) {
    drawArm(-armSX, shoulderY + 14, -armSX - 24, shoulderY + 34, -armSX - 34, shoulderY + 28 + Math.sin(t * 6) * 6, 'open');
  } else if (isCrossedArms) {
    // Both arms drawn in foreground
  } else if (expression === 'curious' && anim === 'idle') {
    drawArm(-armSX, shoulderY + 14, -armSX - 24, shoulderY + 56, -armSX - 2, shoulderY + 96, 'fist');
  } else {
    drawArm(-armSX, shoulderY + 14, -armSX - 14, shoulderY + 58, -armSX - 6, shoulderY + 104, 'open');
  }

  // 4. Neck
  const neckW = isDoc ? 22 : isElif ? 16 : 20;
  ctx.fillStyle = '#FCD5B5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-neckW / 2, shoulderY - 22, neckW, 28, 7);
  ctx.fill();
  ctx.stroke();

  // 5. Torso Outfit (K4 wears a solid coral crewneck top matching Emre's solid sweater)
  if (isElif) {
    ctx.fillStyle = torsoMain;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(-28, shoulderY + 5);
    ctx.quadraticCurveTo(0, shoulderY - 5, 28, shoulderY + 5);
    ctx.bezierCurveTo(30, shoulderY + 44, 24, shoulderY + 74, 27, -156);
    ctx.lineTo(-27, -156);
    ctx.bezierCurveTo(-24, shoulderY + 74, -30, shoulderY + 44, -28, shoulderY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle solid-tone side cel-shadow
    ctx.fillStyle = torsoShadow;
    ctx.beginPath();
    ctx.moveTo(-27, shoulderY + 8);
    ctx.lineTo(-17, shoulderY + 4);
    ctx.lineTo(-16, -158);
    ctx.lineTo(-26, -158);
    ctx.closePath();
    ctx.fill();

    if (!orient.isBack) {
      ctx.fillStyle = '#FCD5B5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-11, shoulderY + 2);
      ctx.quadraticCurveTo(0, shoulderY + 14, 11, shoulderY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (isDoc) {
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

    if (!orient.isBack) {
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

        ctx.fillStyle = '#DCE5F0';
        ctx.beginPath();
        ctx.moveTo(side * 30, shoulderY + 12);
        ctx.lineTo(side * 37, shoulderY + 12);
        ctx.lineTo(side * 36, -117);
        ctx.lineTo(side * 29, -117);
        ctx.closePath();
        ctx.fill();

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

        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(side * 25 - 8, -172, 16, 19, 3);
        ctx.stroke();
      }

      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(17, shoulderY + 40, 14, 15, 2.5);
      ctx.stroke();
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(21, shoulderY + 32, 4, 9);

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
    }
  } else {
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

    if (!orient.isBack) {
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
  }

  // 6. Near Arm / Foreground Pose + Interactive Props (IK Petting, Phone, Photo, Clipboard, Wave, ThumbsUp, Point, Stop)
  if (isPhoneCall) {
    const wx = armSX + 8;
    const wy = shoulderY - 46 + Math.sin(t * 3) * 2;
    drawArm(armSX, shoulderY + 14, armSX + 34, shoulderY + 8, wx, wy, 'fist');

    ctx.save();
    ctx.translate(wx + 6, wy - 12);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-10, -24, 20, 40, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5EEAD4';
    ctx.beginPath();
    ctx.roundRect(-6.5, -19, 13, 28, 3);
    ctx.fill();

    const wavePulse = (t * 2.4) % 1;
    for (let wi = 0; wi < 2; wi++) {
      const wp = (wavePulse + wi * 0.5) % 1;
      ctx.strokeStyle = VET_NOT_PALETTE.tealMid;
      ctx.globalAlpha = Math.max(0.2, 1 - wp);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(12, -8, 12 + wp * 16, -0.55, 0.55);
      ctx.stroke();
    }
    ctx.restore();
  } else if (isTakePhoto) {
    const wx = armSX + 36;
    const wy = shoulderY - 4 + Math.sin(t * 3.2) * 3;
    drawArm(armSX, shoulderY + 14, armSX + 26, shoulderY + 34, wx, wy, 'fist');

    ctx.save();
    ctx.translate(wx + 8, wy - 8);
    ctx.rotate(0.12);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-11, -22, 22, 40, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.roundRect(-7, -17, 14, 28, 3);
    ctx.fill();

    const flash = Math.max(0, Math.sin(t * 5.2));
    if (flash > 0.35) {
      ctx.fillStyle = `rgba(250, 204, 21, ${(flash - 0.35) * 1.1})`;
      ctx.beginPath();
      ctx.arc(18, -14, 14 * flash, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (isPetting && params.ikTarget) {
    const strokeMotion = Math.sin(t * 4.5) * 8;
    const localTarget: Point2D = {
      x: ((params.ikTarget.x - params.x) / scale) * orient.facing + strokeMotion,
      y: (params.ikTarget.y - params.y) / scale + Math.abs(strokeMotion) * 0.25,
    };
    const shoulderPt = { x: armSX, y: shoulderY + 14 };
    const ik = solve2BoneIK(shoulderPt, localTarget, 68, 66, 1);
    drawArm(shoulderPt.x, shoulderPt.y, ik.elbow.x, ik.elbow.y, ik.wrist.x, ik.wrist.y, 'open');
  } else if (isStopGesture) {
    drawArm(armSX, shoulderY + 14, armSX + 26, shoulderY + 34, armSX + 36, shoulderY + 18 + Math.sin(t * 6) * 6, 'open');
  } else if (isWaveHello) {
    const waveX = armSX + 34 + Math.sin(t * 7) * 12;
    const waveY = shoulderY - 36 + Math.cos(t * 7) * 7;
    drawArm(armSX, shoulderY + 14, armSX + 28, shoulderY + 16, waveX, waveY, 'open');
  } else if (isThumbsUp) {
    drawArm(armSX, shoulderY + 14, armSX + 20, shoulderY + 46, armSX + 22, shoulderY + 16, 'thumbsUp');
  } else if (isPointPanel || isClinicPoint) {
    const dy = Math.sin(t * 3.5) * 4;
    drawArm(armSX, shoulderY + 14, armSX + 30, shoulderY + 20, armSX + 30, shoulderY - 34 + dy, 'pointUp');
  } else if (isThinkingChin) {
    drawArm(armSX, shoulderY + 14, armSX + 20, shoulderY + 48, 11, shoulderY - 14, 'chin');
  } else if (isClipboard) {
    drawArm(armSX, shoulderY + 14, armSX + 16, shoulderY + 62, 16, shoulderY + 62, 'fist');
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
  } else if (isCrossedArms) {
    drawArm(armSX, shoulderY + 14, armSX + 14, shoulderY + 52, -10, shoulderY + 52, 'fist');
    drawArm(-armSX, shoulderY + 14, -armSX - 12, shoulderY + 54, 14, shoulderY + 56, 'fist');
  } else if (isWalk) {
    drawArm(armSX, shoulderY + 14, armSX + 14, shoulderY + 56, armSX + 12 + walkPhase * 18, shoulderY + 98, 'open');
  } else if (expression === 'curious') {
    drawArm(armSX, shoulderY + 14, armSX + 24, shoulderY + 56, armSX + 2, shoulderY + 96, 'fist');
  } else if (expression === 'explaining') {
    drawArm(armSX, shoulderY + 14, armSX + 26, shoulderY + 46, armSX + 24, shoulderY + 24 + Math.sin(t * 4) * 5, 'open');
  } else {
    drawArm(armSX, shoulderY + 14, armSX + 16, shoulderY + 58, armSX + 8, shoulderY + 102, 'open');
  }

  // 7. Head (when walking, ensure head always faces walking direction)
  const headOrient = isWalk
    ? { ...orient, profileFactor: Math.max(0.6, orient.profileFactor) }
    : orient;
  ctx.save();
  ctx.translate(0, shoulderY - 56);
  drawHumanHeadV2(ctx, who, mappedExpr, t, isTalking, headOrient, isFemaleDoc);
  ctx.restore();

  ctx.restore();
}

export function drawVetNotCharacter(
  ctx: CanvasRenderingContext2D,
  params: CharacterRenderParams
): { collarAnchor: Point2D; headAnchor: Point2D; backAnchor: Point2D } | null {
  if (params.id === 'VETNOT_CAT_01') {
    return drawVetNotCat(ctx, params);
  }
  if (params.id === 'VETNOT_DOG_01') {
    return drawVetNotDog(ctx, params);
  }
  drawAnimatedVetNotHuman(ctx, params);
  return null;
}
