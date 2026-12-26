import { buildRig } from './rig';
import type {
  AccessoryId,
  CharacterStyle,
  Particle,
  PetPose,
  PoseRigValues,
  RigState,
  SpeciesId,
  ToyState,
} from './types';

// Reusable offscreen buffers for crisp zero-seam die-cut white sticker outlines
let rawCanvas: HTMLCanvasElement | null = null;
let rawCtx: CanvasRenderingContext2D | null = null;
let maskCanvas: HTMLCanvasElement | null = null;
let maskCtx: CanvasRenderingContext2D | null = null;
let outlineCanvas: HTMLCanvasElement | null = null;
let outlineCtx: CanvasRenderingContext2D | null = null;

function ensureBuffers(size: number): boolean {
  if (typeof document === 'undefined') return false;
  if (!rawCanvas) {
    rawCanvas = document.createElement('canvas');
    rawCtx = rawCanvas.getContext('2d');
  }
  if (!maskCanvas) {
    maskCanvas = document.createElement('canvas');
    maskCtx = maskCanvas.getContext('2d');
  }
  if (!outlineCanvas) {
    outlineCanvas = document.createElement('canvas');
    outlineCtx = outlineCanvas.getContext('2d');
  }
  if (!rawCtx || !maskCtx || !outlineCtx) return false;
  if (rawCanvas.width !== size || rawCanvas.height !== size) {
    rawCanvas.width = size;
    rawCanvas.height = size;
    maskCanvas.width = size;
    maskCanvas.height = size;
    outlineCanvas.width = size;
    outlineCanvas.height = size;
  }
  return true;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function drawRoundedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  tipColor?: string,
  species?: SpeciesId,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (tipColor) {
    if (species === 'bota') {
      // Wide cushioned camel foot pad (табан)
      ctx.fillStyle = shadeHex(tipColor, 0.88);
      ctx.beginPath();
      ctx.ellipse(x2 + 1.0, y2 + 1.2, width * 0.62, width * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'qulyn' || species === 'laq') {
      // Crisp glossy dark hoof with subtle highlight
      ctx.fillStyle = '#3B322C';
      ctx.beginPath();
      ctx.roundRect(x2 - width * 0.38, y2 - width * 0.14, width * 0.78, width * 0.56, 2.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(x2 + width * 0.12, y2 + width * 0.04, width * 0.13, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'buzau' || species === 'qozy') {
      // Cute dark socks on lamb + chunky rounded cloven hoof cap
      if (species === 'qozy') {
        ctx.strokeStyle = tipColor;
        ctx.lineWidth = width * 0.82;
        ctx.beginPath();
        ctx.moveTo(x1 + (x2 - x1) * 0.52, y1 + (y2 - y1) * 0.52);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3F3530';
      ctx.beginPath();
      ctx.ellipse(x2 + 0.4, y2 + 0.8, width * 0.42, width * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Plush curved feline paw
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.ellipse(x2 + 0.6, y2 + 0.5, width * 0.46, width * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCoatPattern(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  rx: number,
  ry: number,
): void {
  const { pattern, secondaryColor, primaryColor } = style;
  if (pattern === 'solid') return;

  ctx.save();
  if (pattern === 'rosettes') {
    // Clean, decluttered snow leopard rosettes readable at 64–96px cursor size
    const spots = [
      { x: -11, y: -4, r: 4.1 },
      { x: -1, y: -7.5, r: 3.7 },
      { x: -5, y: 4.5, r: 3.3 },
      { x: 6, y: 2.5, r: 3.1 },
    ];
    for (const s of spots) {
      ctx.strokeStyle = secondaryColor;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r, s.r * 0.8, 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = shadeHex(primaryColor, 0.88);
      ctx.globalAlpha = 0.4;
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.strokeStyle = secondaryColor;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8 - 1, -ry + 2);
      ctx.quadraticCurveTo(i * 8 + 3, 0, i * 8 - 1, ry * 0.5);
      ctx.stroke();
    }
  } else if (pattern === 'spots') {
    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.9;
    const blobs = [
      { x: -10.5, y: -4, rx: 6.8, ry: 5.2, a: 0.35 },
      { x: 4, y: -5.5, rx: 5.2, ry: 4.2, a: -0.28 },
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx, b.ry, b.a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'tuxedo') {
    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(8.5, 4.5, rx * 0.44, ry * 0.62, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'woolly') {
    ctx.strokeStyle = shadeHex(primaryColor, 0.86);
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.6;
    const puffs = [
      [-11, -4],
      [-2, -7],
      [6, -4],
      [-6, 3],
    ];
    for (const [px, py] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0.15, Math.PI * 1.1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTail(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  rig: RigState,
): void {
  const { species, primaryColor, secondaryColor } = style;
  ctx.save();
  ctx.translate(-16.5, -2);
  ctx.rotate(-0.62 + rig.tailAngle);

  // Sum spring-linked chain segment deltas for organic trailing whip & curl
  const c0 = rig.tailChain[0] ?? 0;
  const c1 = rig.tailChain[1] ?? 0;
  const c2 = rig.tailChain[2] ?? 0;
  const c3 = rig.tailChain[3] ?? 0;
  const tipSwing = (c0 * 0.4 + c1 * 0.7 + c2 + c3 * 1.2) * 14;
  const midSwing = (c0 * 0.6 + c1 * 0.9) * 8;

  if (species === 'barys') {
    const tx = -24.5 + tipSwing * 0.65;
    const ty = -25 - rig.tailCurl * 4.5 + tipSwing * 0.4;
    const cx2 = -23 + midSwing * 0.75;
    const cy2 = -10 + midSwing * 0.3;

    ctx.lineCap = 'round';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 11.2;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.bezierCurveTo(-12, -2 + c0 * 6, cx2, cy2, tx, ty);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.bezierCurveTo(-12, -5 + c0 * 6, cx2 + 2, cy2 - 2, tx + 2, ty + 1);
    ctx.stroke();

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.9;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.ellipse(-11 + c0 * 4, -4 + c0 * 3, 2.9, 2.1, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-19.5 + midSwing * 0.5, -13 + midSwing * 0.2, 2.7, 2.2, 0.9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.92;
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(tx, ty - 0.5, 5.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'cat') {
    const tx = -15 + rig.tailCurl * 5 + tipSwing * 0.75;
    const ty = -30 + Math.abs(tipSwing) * 0.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-15, -6 + c0 * 5, -23 + midSwing * 0.65, -21, tx, ty);
    ctx.stroke();
  } else if (species === 'qulyn') {
    const tx = -18 + tipSwing * 0.55;
    ctx.lineCap = 'round';
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-13, -7 + c0 * 5, tx, 9.5);
    ctx.stroke();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(tx + 1, 8, 5.0, 8.2, 0.35 + c2 * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'buzau') {
    const tx = -17 + tipSwing * 0.55;
    ctx.lineCap = 'round';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-11, -4 + c0 * 4, tx, 8);
    ctx.stroke();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(tx - 0.5, 9.5, 4.2, 5.8, 0.25 + c2 * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'bota') {
    const tx = -10 + tipSwing * 0.38;
    ctx.lineCap = 'round';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tx, 7.5);
    ctx.stroke();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(tx - 0.5, 8.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'qozy') {
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(-5, c0 * 3, 7.0, 0, Math.PI * 2);
    ctx.arc(-9.5, -2 + c1 * 4, 5.0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.lineCap = 'round';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-7, -10 + c0 * 4, -9 + tipSwing * 0.4, -13.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  rig?: RigState,
): void {
  const { species, primaryColor, secondaryColor, bellyColor } = style;
  const sway = rig?.maneSway ?? 0;
  ctx.save();

  if (species === 'qozy') {
    // Plush cloud lamb fleece with gentle wool jiggle when hopping
    ctx.fillStyle = primaryColor;
    const jx = sway * 1.1;
    const puffs = [
      { x: 0, y: 0, r: 16.2 },
      { x: -11.5 - jx * 0.5, y: -3, r: 11.0 },
      { x: 9.5 + jx * 0.4, y: -4, r: 11.0 },
      { x: -9.5, y: 6.5, r: 9.8 },
      { x: 2 + jx * 0.3, y: -11, r: 10.6 },
      { x: -6 - jx * 0.3, y: -10.8, r: 9.6 },
      { x: 10.5, y: 5.5, r: 9.0 },
      { x: 0, y: 7.5, r: 9.2 },
    ];
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft fleece highlight crest
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-2 + jx * 0.3, -10.5, 9.5, 4.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
    ctx.clip();
    drawCoatPattern(ctx, style, 20, 15);
  } else {
    const rx = species === 'bota' ? 20.5 : species === 'barys' ? 20.8 : 19.6;
    const ry = species === 'buzau' ? 14.2 : 13.6;
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    if (species === 'bota') {
      // Soft rounded baby camel hump (өркеш) with cozy golden wool crown
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.ellipse(-3, -12, 10.6, 9.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondaryColor;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(-3, -18.5, 6.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Graceful curved camel neck linking smoothly to head
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.quadraticCurveTo(18.5, -18, 17, -1);
      ctx.lineTo(10, 7);
      ctx.closePath();
      ctx.fill();
    }

    if (species === 'qulyn') {
      // Proud arched equine neck + layered waving mane tufts
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(7, -8);
      ctx.quadraticCurveTo(17.5, -18, 17, -2);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(6.5 - sway * 1.4, -12.5, 5.4, 8.2, -0.45 - sway * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(10.5 - sway * 1.1, -16.2, 4.2, 5.8, -0.35 - sway * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    drawCoatPattern(ctx, style, rx, ry);

    // Custom belly tint cleanly integrated on lower 3/4 underside
    ctx.fillStyle = bellyColor;
    ctx.globalAlpha = species === 'cat' ? 0.24 : 0.78;
    ctx.beginPath();
    ctx.ellipse(2.5, 9.2, rx * 0.72, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft chest patch (төс) on barys, buzau, laq
    if (species === 'barys' || species === 'buzau' || species === 'laq') {
      ctx.fillStyle = bellyColor;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.ellipse(14.5, 2.5, 6.4, 8.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawEar(
  ctx: CanvasRenderingContext2D,
  species: SpeciesId,
  x: number,
  y: number,
  angle: number,
  outerColor: string,
  innerColor: string,
  side: 'left' | 'right',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (species === 'barys' || species === 'bota') {
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.ellipse(0, -5, 6.0, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.ellipse(0, -4.6, 3.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'buzau' || species === 'qozy') {
    const dir = side === 'left' ? -1 : 1;
    ctx.rotate(dir * 0.72);
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.ellipse(dir * 2, -2.5, 4.6, 8.2, dir * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.ellipse(dir * 2, -2.3, 2.4, 5.0, dir * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'qulyn' || species === 'laq') {
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.moveTo(-4.8, 3);
    ctx.quadraticCurveTo(0, -13.5, 4.8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(-2.5, 1.5);
    ctx.quadraticCurveTo(0, -8.2, 2.5, 1.5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.quadraticCurveTo(-1, -12.8, 5.8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(-3.2, 1.6);
    ctx.quadraticCurveTo(-0.5, -7.5, 3.2, 1.6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: AccessoryId,
  accent: string,
  part: 'neck' | 'head',
  sway = 0,
  lift = 0,
): void {
  if (accessory === 'none') return;

  if (part === 'neck') {
    if (accessory === 'scarf') {
      ctx.save();
      // Neck wrap
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(0, -1, 17, 7.2, 3.5);
      ctx.fill();
      ctx.strokeStyle = '#F2C14E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2.5, 2.6);
      ctx.lineTo(13.5, 2.6);
      ctx.stroke();

      // Fluttering scarf tail driven by velocity spring sway & bounce lift!
      ctx.save();
      ctx.translate(1.5, 3.5);
      ctx.rotate(sway * 1.15);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-3.6, -1.5, 7.2, 11.5 - lift * 0.25, 3);
      ctx.fill();
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.moveTo(0, 3.2);
      ctx.lineTo(1.9, 5.3);
      ctx.lineTo(0, 7.4);
      ctx.lineTo(-1.9, 5.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else if (accessory === 'tumar') {
      ctx.save();
      ctx.strokeStyle = '#4B3A2C';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -1);
      ctx.quadraticCurveTo(9, 7, 15, -1);
      ctx.stroke();

      // Swinging pendulum charm pivoted at the cord center
      ctx.save();
      ctx.translate(9, 4.2);
      ctx.rotate(sway * 1.25);
      ctx.fillStyle = '#D5DCE4';
      ctx.strokeStyle = '#5B6777';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5.5, 9.0);
      ctx.lineTo(-5.5, 9.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 6.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else if (accessory === 'bell') {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(1, 0, 15, 4.5, 2.2);
      ctx.fill();
      ctx.save();
      ctx.translate(10.5, 3.2);
      ctx.rotate(sway * 1.1);
      ctx.fillStyle = '#F4C430';
      ctx.strokeStyle = '#9E7311';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 4.4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF7C2';
      ctx.beginPath();
      ctx.arc(-1.5, 3.0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else if (accessory === 'bowtie') {
      ctx.save();
      ctx.translate(10, 4.2);
      ctx.rotate(sway * 0.25);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-6.2, -3.8);
      ctx.lineTo(-6.2, 3.8);
      ctx.closePath();
      ctx.moveTo(0, 0);
      ctx.lineTo(6.2, -3.8);
      ctx.lineTo(6.2, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadeHex(accent, 0.72);
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (part === 'head') {
    if (accessory === 'taqiya') {
      ctx.save();
      ctx.translate(-1, -13.5 - lift * 0.65);
      ctx.rotate(-0.08 + sway * 0.35);
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(-2.5 + sway * 5, -14.5, 2.5 + sway * 8, -17.5);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 10.2, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.roundRect(-10.8, -1.5, 21.6, 3.5, 1.7);
      ctx.fill();
      ctx.fillStyle = '#FFF0B8';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(2.3, -4.3);
      ctx.lineTo(0, -1.8);
      ctx.lineTo(-2.3, -4.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (accessory === 'santa') {
      ctx.save();
      ctx.translate(-1, -13 - lift * 0.55);
      ctx.rotate(-0.15 + sway * 0.32);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-10.5, 1);
      ctx.quadraticCurveTo(-2, -17, 11.5 + sway * 5, -7.5);
      ctx.lineTo(9.5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(13 + sway * 6, -5.8 + Math.abs(sway) * 2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-11.5, -1.5, 23, 5, 2.5);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  style: CharacterStyle,
  rig: RigState,
): void {
  const r = 4.3 * style.eyeSize;
  const isClosed = rig.blink > 0.5 || rig.sleepEyes > 0.5;
  const isHappy = rig.happyEyes > 0.5;
  const isDizzy = rig.dizzyEyes > 0.5;

  ctx.save();
  ctx.translate(x, y);

  if (isDizzy) {
    ctx.strokeStyle = '#1E2028';
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let t = 0; t < Math.PI * 3.8; t += 0.28) {
      const sr = t * 0.4;
      const sx = Math.cos(t + rig.starPhase) * sr;
      const sy = Math.sin(t + rig.starPhase) * sr;
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  } else if (isHappy) {
    ctx.strokeStyle = style.species === 'cat' ? '#F2D06B' : '#1E2028';
    ctx.lineWidth = 2.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1.5, r * 0.85, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (isClosed) {
    ctx.strokeStyle = style.species === 'cat' ? '#E8C55A' : '#2C2F36';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -0.5, r * 0.84, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    ctx.fillStyle = style.eyeColor;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    const pr = Math.max(1.5, r * style.pupilSize);
    const px = rig.pupilX * (r - pr) * 0.48;
    const py = rig.pupilY * (r - pr) * 0.48;
    ctx.fillStyle = '#14161B';
    ctx.beginPath();
    if (style.species === 'cat' || style.species === 'barys') {
      ctx.ellipse(px, py, pr * 0.86, pr, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px - pr * 0.36, py - pr * 0.36, Math.max(1.15, r * 0.28), 0, Math.PI * 2);
    ctx.fill();

    if (style.species === 'bota') {
      ctx.strokeStyle = '#3B281B';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, -r * 0.72);
      ctx.lineTo(-r * 1.1, -r * 1.2);
      ctx.moveTo(0, -r * 0.88);
      ctx.lineTo(0, -r * 1.4);
      ctx.moveTo(r * 0.58, -r * 0.72);
      ctx.lineTo(r * 1.05, -r * 1.2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  rig: RigState,
  turnBias = 0,
): void {
  const { species, primaryColor, secondaryColor, innerEarColor, accessoryColor, showNose } = style;
  ctx.save();
  ctx.translate(rig.headX + turnBias * 4, rig.headY);
  ctx.rotate(rig.headAngle);

  const earBackColor =
    species === 'qozy' || species === 'buzau' ? secondaryColor : primaryColor;
  drawEar(ctx, species, 4.5, -10.5, rig.earRightAngle + 0.14, earBackColor, innerEarColor, 'right');

  if (species === 'qulyn') {
    const ms = rig.maneSway;
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-9.5 - ms * 1.4, -6, 6.4, 11.4, -0.35 - ms * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  if (species === 'laq') {
    // Graceful ringed ivory kid goat horns
    ctx.strokeStyle = '#C9B290';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(-10.5, -21.5, -4.5, -22.5);
    ctx.moveTo(3, -12);
    ctx.quadraticCurveTo(1.2, -21.5, 5.8, -21.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,232,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.2, -16);
    ctx.lineTo(-5.5, -16.2);
    ctx.moveTo(2.4, -16);
    ctx.lineTo(4.1, -16.2);
    ctx.stroke();
  } else if (species === 'buzau') {
    // Soft rounded budding calf horn nubs
    ctx.fillStyle = '#D1BE9F';
    ctx.beginPath();
    ctx.ellipse(-6, -12.8, 2.5, 3.8, -0.32, 0, Math.PI * 2);
    ctx.ellipse(4, -12.8, 2.3, 3.6, 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'bota') {
    // Fluffy sandy wool tuft on top of baby camel head
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-1.5, -14.2, 5.8, 3.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const faceColor = species === 'qozy' ? secondaryColor : primaryColor;
  ctx.fillStyle = faceColor;
  ctx.beginPath();
  if (species === 'qulyn' || species === 'bota') {
    ctx.ellipse(1.8, -1, 16.8, 14.5, 0.08, 0, Math.PI * 2);
  } else if (species === 'barys') {
    // Extra-plush rounded snow leopard cheeks
    ctx.ellipse(0, -1, 17.0, 14.9, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, -1, 16.5, 15.0, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  if (species === 'qulyn') {
    // Classic white foal forehead blaze
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.94;
    ctx.beginPath();
    ctx.ellipse(5.5, -5.5, 3.2, 5.6, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (species === 'barys') {
    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(-4.8, -9.2, 2.0, 0, Math.PI * 2);
    ctx.arc(3.8, -10.8, 1.7, 0, Math.PI * 2);
    ctx.arc(-10.5, -3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (species === 'buzau' && style.pattern === 'spots') {
    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.ellipse(-6, -5, 6.2, 6.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (species === 'qozy') {
    // Fluffy cloud wool bangs bobbing gently with hop
    const jx = rig.maneSway * 0.9;
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(-3 + jx, -12.2, 7.0, 0, Math.PI * 2);
    ctx.arc(4.2 + jx * 0.6, -11.6, 5.8, 0, Math.PI * 2);
    ctx.arc(-9.2, -8.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (species === 'qulyn') {
    // Swaying foal forelock (кекіл)
    const ms = rig.maneSway;
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(1.5 + ms * 1.1, -13.6, 7.0, 4.2, -0.25 + ms * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  if (species === 'laq') {
    // Cute fluttering kid chin beard tuft (сақалша)
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.moveTo(8, 9.8);
    ctx.quadraticCurveTo(12.2 + rig.maneSway, 16.5, 14.5, 10.2);
    ctx.closePath();
    ctx.fill();
  }

  drawEar(ctx, species, -9, -10.5, rig.earLeftAngle - 0.16, earBackColor, innerEarColor, 'left');

  if (species === 'buzau') {
    ctx.fillStyle = '#F2B8BE';
    ctx.beginPath();
    ctx.ellipse(7, 6.5, 8.6, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'qulyn' || species === 'bota') {
    ctx.fillStyle = shadeHex(primaryColor, 0.9);
    ctx.beginPath();
    ctx.ellipse(9.5, 4.5, 8.0, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rig.happyEyes > 0.25 || rig.sleepEyes > 0.25) {
    ctx.fillStyle = '#F48C9C';
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(-2, 4.5, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(12.5, 3.5, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const eyeShift = turnBias * 2.5;
  drawEye(ctx, 1.5 + eyeShift, -1.5, style, rig);
  drawEye(ctx, 11.2 + eyeShift, -1.8, style, rig);

  // Cute plush camel eyelashes (gentle desert baby charm)
  if (species === 'bota' && rig.blink < 0.5 && rig.sleepEyes < 0.5) {
    ctx.strokeStyle = '#523C2C';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.2 + eyeShift, -5.6);
    ctx.lineTo(-3.2 + eyeShift, -7.2);
    ctx.moveTo(13.8 + eyeShift, -5.8);
    ctx.lineTo(15.6 + eyeShift, -7.3);
    ctx.stroke();
  }

  if (showNose) {
    if (species === 'buzau') {
      ctx.fillStyle = '#9C5C65';
      ctx.beginPath();
      ctx.ellipse(4.8 + eyeShift, 6.2, 1.2, 1.8, -0.2, 0, Math.PI * 2);
      ctx.ellipse(10.2 + eyeShift, 6.2, 1.2, 1.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'barys' || species === 'cat') {
      ctx.fillStyle = '#EA8B9C';
      ctx.beginPath();
      ctx.moveTo(7.8 + eyeShift, 3.2);
      ctx.lineTo(10.6 + eyeShift, 3.2);
      ctx.lineTo(9.2 + eyeShift, 5.2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#3B2B26';
      ctx.beginPath();
      ctx.ellipse(10.2 + eyeShift, 3.2, 2.5, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = species === 'cat' ? '#585F70' : '#403430';
  ctx.lineWidth = 1.45;
  ctx.lineCap = 'round';
  if (rig.mouthOpen > 0.2) {
    ctx.fillStyle = '#D95D73';
    ctx.beginPath();
    ctx.ellipse(9.2 + eyeShift, 7.6, 2.8, 1.8 + rig.mouthOpen * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(7.2 + eyeShift, 6.4);
    ctx.quadraticCurveTo(9.2 + eyeShift, 8.5, 11.4 + eyeShift, 6.4);
    ctx.stroke();
  }

  if (species === 'cat' || species === 'barys') {
    ctx.strokeStyle = species === 'cat' ? 'rgba(255,255,255,0.65)' : 'rgba(70,76,88,0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(1.5, 4.8);
    ctx.lineTo(-5.5, 3.8);
    ctx.moveTo(1.5, 6.4);
    ctx.lineTo(-5, 7.3);
    ctx.moveTo(13, 4.2);
    ctx.lineTo(18.5, 3.2);
    ctx.moveTo(13, 5.8);
    ctx.lineTo(18, 6.8);
    ctx.stroke();
  }

  drawAccessory(ctx, style.accessory, accessoryColor, 'head', rig.accessorySway, rig.accessoryLift);
  ctx.restore();
}

function drawCharacterCore(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  rig: RigState,
  turnBias = 0,
): void {
  const { species, primaryColor, secondaryColor, accessoryColor } = style;
  const pawDark =
    species === 'qulyn' || species === 'buzau' || species === 'qozy' || species === 'laq'
      ? secondaryColor
      : shadeHex(primaryColor, 0.94);

  const legWidth = species === 'barys' ? 8.8 : species === 'bota' ? 7.0 : 7.4;

  ctx.save();
  ctx.translate(rig.bodyX, rig.bodyY);

  if (rig.vibrate > 0) {
    ctx.translate(
      Math.sin(performance.now() * 0.09) * 0.85 * rig.vibrate + rig.shiverOffset * 0.65,
      Math.cos(performance.now() * 0.11) * 0.55 * rig.vibrate,
    );
  }

  if (rig.rollAmount > 0.5) {
    ctx.rotate(rig.rollAngle);
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
    ctx.clip();
    drawCoatPattern(ctx, style, 19.5, 19.5);
    ctx.restore();
    drawEar(ctx, species, -9, -14, -0.35, species === 'qozy' ? secondaryColor : primaryColor, style.innerEarColor, 'left');
    drawEar(ctx, species, 7, -14, 0.35, species === 'qozy' ? secondaryColor : primaryColor, style.innerEarColor, 'right');
    ctx.strokeStyle = secondaryColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0.4, 2.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawEye(ctx, 4, -2, style, rig);
    ctx.restore();
    return;
  }

  ctx.rotate(rig.bodyAngle);
  ctx.scale(rig.scaleX, rig.scaleY);

  // Far-side paws/hooves/pads
  drawRoundedLimb(ctx, -11, 5, rig.pawBR.x, rig.pawBR.y, legWidth * 0.92, shadeHex(primaryColor, 0.9), pawDark, species);
  drawRoundedLimb(ctx, 8, 5, rig.pawFR.x, rig.pawFR.y, legWidth * 0.92, shadeHex(primaryColor, 0.9), pawDark, species);

  // Tail behind torso
  drawTail(ctx, style, rig);

  // Compact rounded torso (passes rig for qozy wool jiggle & qulyn mane wave)
  drawBody(ctx, style, rig);

  // Near-side paws/hooves/pads
  drawRoundedLimb(ctx, -9, 6, rig.pawBL.x, rig.pawBL.y, legWidth, primaryColor, pawDark, species);
  drawRoundedLimb(ctx, 11, 6, rig.pawFL.x, rig.pawFL.y, legWidth, primaryColor, pawDark, species);

  // Neck accessory cleanly visible in front of chest with spring sway
  drawAccessory(ctx, style.accessory, accessoryColor, 'neck', rig.accessorySway, rig.accessoryLift);

  // Chibi oversized head on top
  drawHead(ctx, style, rig, turnBias);

  ctx.restore();
}

function drawBonesOverlay(ctx: CanvasRenderingContext2D, rig: RigState): void {
  const { bones } = rig;
  ctx.save();
  ctx.strokeStyle = '#1D6FD6';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.8;

  const links: Array<[{ x: number; y: number }, { x: number; y: number }]> = [
    [bones.hip, bones.chest],
    [bones.chest, bones.neck],
    [bones.neck, bones.head],
    [bones.head, bones.earL],
    [bones.head, bones.earR],
    [bones.hip, bones.tailNodes[0]],
  ];
  for (let i = 0; i < bones.tailNodes.length - 1; i++) {
    links.push([bones.tailNodes[i], bones.tailNodes[i + 1]]);
  }

  ctx.beginPath();
  for (const [a, b] of links) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  const joints = [
    bones.hip,
    bones.chest,
    bones.neck,
    bones.head,
    bones.earL,
    bones.earR,
    ...bones.tailNodes,
  ];
  for (const j of joints) {
    ctx.beginPath();
    ctx.arc(j.x, j.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawMarkBubble(
  ctx: CanvasRenderingContext2D,
  symbol: '?' | '!',
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
): void {
  ctx.save();
  const bx = x + facing * 14 * scale;
  const by = y - 64 * scale;
  const r = 11 * scale;

  ctx.fillStyle = 'rgba(18, 22, 32, 0.1)';
  ctx.beginPath();
  ctx.arc(bx, by + 2.5, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = symbol === '!' ? '#FEF3C7' : '#FFFFFF';
  ctx.strokeStyle = symbol === '!' ? '#D97706' : '#17181C';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = symbol === '!' ? '#B45309' : '#1D6FD6';
  ctx.font = `800 ${Math.round(13 * scale)}px Manrope, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, bx, by + 0.5);
  ctx.restore();
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  intensity: number,
  time: number,
  scale: number,
): void {
  ctx.save();
  ctx.strokeStyle = '#9AA3B2';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.9;
  for (let i = 0; i < 3; i++) {
    const phase = ((time * 8 + i * 0.37) % 1);
    const lx = x - facing * (22 + phase * 18 + i * 6) * scale;
    const ly = y - (10 + i * 11) * scale;
    const len = (11 + (1 - phase) * 9) * scale;
    ctx.globalAlpha = (1 - phase) * 0.55 * intensity;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx - facing * len, ly);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPurrWaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale: number,
): void {
  const pulse = (time * 2.2) % 1;
  ctx.save();
  ctx.strokeStyle = '#1D6FD6';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;

  for (const dir of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const p = (pulse + i * 0.45) % 1;
      const rad = (24 + p * 16) * scale;
      ctx.globalAlpha = (1 - p) * 0.65;
      ctx.beginPath();
      if (dir === 1) {
        ctx.arc(x + 8 * scale, y - 22 * scale, rad, -0.45, 0.45);
      } else {
        ctx.arc(x - 8 * scale, y - 22 * scale, rad, Math.PI - 0.45, Math.PI + 0.45);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawOrbitingStars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  scale: number,
): void {
  ctx.save();
  const cx = x;
  const cy = y - 50 * scale;
  const rx = 24 * scale;
  const ry = 8 * scale;

  for (let i = 0; i < 3; i++) {
    const a = phase + (i / 3) * Math.PI * 2;
    const sx = cx + Math.cos(a) * rx;
    const sy = cy + Math.sin(a) * ry;
    const depthScale = 0.72 + (Math.sin(a) + 1) * 0.22;
    const outer = 6.2 * depthScale * scale;
    const inner = outer * 0.46;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(phase * 1.4 + i);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? outer : inner;
      const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawLoadingRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spin: number,
  scale: number,
): void {
  ctx.save();
  const cx = x;
  const cy = y - 56 * scale;
  const rad = 11 * scale;
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2;
    const dx = cx + Math.cos(a) * rad;
    const dy = cy + Math.sin(a) * rad;
    ctx.fillStyle = '#1D6FD6';
    ctx.globalAlpha = 0.22 + ((i + 1) / 6) * 0.78;
    ctx.beginPath();
    ctx.arc(dx, dy, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface DrawPetOptions {
  x: number;
  y: number;
  facing: 1 | -1;
  pivotFacing?: number;
  pose: PetPose;
  time: number;
  scaleMultiplier?: number;
  turnBias?: number;
  blink?: number;
  pupilX?: number;
  pupilY?: number;
  tailLag?: number;
  tailChain?: number[];
  earLag?: number;
  earTwitchL?: number;
  earTwitchR?: number;
  rollSpin?: number;
  squash?: number;
  poseElapsed?: number;
  headLookX?: number;
  headLookY?: number;
  accessorySway?: number;
  accessoryLift?: number;
  transitionFromPose?: PetPose | null;
  transitionFromTime?: number;
  transitionProgress?: number;
  transitionEase?: 'back' | 'cubic';
  springPose?: PoseRigValues | null;
  showBones?: boolean;
  showHotspot?: boolean;
}

export function drawPetCharacter(
  ctx: CanvasRenderingContext2D,
  style: CharacterStyle,
  opts: DrawPetOptions,
): void {
  const totalScale = style.scale * (opts.scaleMultiplier ?? 1);
  const rig = buildRig(style.species, opts.pose, opts.time, {
    blink: opts.blink,
    pupilX: opts.pupilX,
    pupilY: opts.pupilY,
    tailLag: opts.tailLag,
    tailChain: opts.tailChain,
    earLag: opts.earLag,
    earTwitchL: opts.earTwitchL,
    earTwitchR: opts.earTwitchR,
    rollSpin: opts.rollSpin,
    squash: opts.squash,
    poseElapsed: opts.poseElapsed,
    headLookX: opts.headLookX,
    headLookY: opts.headLookY,
    accessorySway: opts.accessorySway,
    accessoryLift: opts.accessoryLift,
    transitionFromPose: opts.transitionFromPose,
    transitionFromTime: opts.transitionFromTime,
    transitionProgress: opts.transitionProgress,
    transitionEase: opts.transitionEase,
    springPose: opts.springPose,
  });

  // Smooth horizontal turn-around arc via pivotFacing (-1..1, minimum 0.3 width)
  const rawPivot = opts.pivotFacing ?? opts.facing;
  const pivotSign = rawPivot >= 0 ? 1 : -1;
  const pivotScaleX = pivotSign * Math.max(0.3, Math.abs(rawPivot));

  // Soft diagonal ground shadow (stretches when running, widens on squash, lifts/shrinks on jumps)
  if (style.showShadow) {
    ctx.save();
    const liftFactor = Math.max(0.48, 1 - rig.airHeight * 0.028);
    const sleepShrink = opts.pose === 'sleep' ? 0.88 : 1;
    const dashStretch = 1 + rig.speedLines * 0.24;
    const squashWiden = Math.max(0.85, Math.min(1.22, rig.scaleX));
    ctx.translate(
      opts.x + (5 + rig.airHeight * 0.42) * totalScale,
      opts.y + (3 + rig.airHeight * 0.18) * totalScale,
    );
    ctx.rotate(-0.08);
    ctx.fillStyle = `rgba(18, 22, 32, ${(0.125 * liftFactor).toFixed(3)})`;
    const rx = 24 * totalScale * liftFactor * sleepShrink * dashStretch * squashWiden;
    const ry = 5.4 * totalScale * liftFactor;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Smooth speed lines behind dashing/rolling/pouncing pet
  if (rig.speedLines > 0.25) {
    drawSpeedLines(ctx, opts.x, opts.y - rig.airHeight * totalScale * 0.6, opts.facing, rig.speedLines, opts.time, totalScale);
  }

  // Smooth 10-step merged die-cut white sticker outline (zero-blur, generous headroom for high leaps)
  const bufSize = 192;
  const center = bufSize / 2;
  const yOffset = 26;
  const usedOffscreen = style.showOutline && ensureBuffers(bufSize);

  if (usedOffscreen && rawCtx && maskCtx && outlineCtx && rawCanvas && maskCanvas && outlineCanvas) {
    rawCtx.clearRect(0, 0, bufSize, bufSize);
    rawCtx.save();
    rawCtx.translate(center, center + yOffset);
    rawCtx.scale(pivotScaleX, 1);
    drawCharacterCore(rawCtx, style, rig, opts.turnBias ?? 0);
    rawCtx.restore();

    maskCtx.clearRect(0, 0, bufSize, bufSize);
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.drawImage(rawCanvas, 0, 0);
    maskCtx.globalCompositeOperation = 'source-in';
    maskCtx.fillStyle = '#FFFFFF';
    maskCtx.fillRect(0, 0, bufSize, bufSize);
    maskCtx.globalCompositeOperation = 'source-over';

    outlineCtx.clearRect(0, 0, bufSize, bufSize);
    const outlineR = 4.0;
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      outlineCtx.drawImage(
        maskCanvas,
        Math.cos(a) * outlineR,
        Math.sin(a) * outlineR,
      );
    }

    ctx.save();
    ctx.translate(opts.x, opts.y - yOffset * totalScale);
    ctx.scale(totalScale, totalScale);

    if (style.showShadow) {
      maskCtx.clearRect(0, 0, bufSize, bufSize);
      maskCtx.globalCompositeOperation = 'source-over';
      maskCtx.drawImage(outlineCanvas, 0, 0);
      maskCtx.globalCompositeOperation = 'source-in';
      maskCtx.fillStyle = 'rgba(18, 22, 32, 0.14)';
      maskCtx.fillRect(0, 0, bufSize, bufSize);
      maskCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(maskCanvas, -center + 2, -center + 3.5);
    }

    ctx.drawImage(outlineCanvas, -center, -center);
    ctx.drawImage(rawCanvas, -center, -center);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(opts.x, opts.y);
    ctx.scale(pivotScaleX * totalScale, totalScale);
    drawCharacterCore(ctx, style, rig, opts.turnBias ?? 0);
    ctx.restore();
  }

  // Pulsing purr wave arcs on both left & right sides
  if (rig.purrWaves > 0.5) {
    drawPurrWaves(ctx, opts.x, opts.y, opts.time, totalScale);
  }

  // 3 orbiting golden stars above head during dizzy
  if (rig.dizzyEyes > 0.5) {
    drawOrbitingStars(ctx, opts.x, opts.y, rig.starPhase, totalScale);
  }

  // Loading dots ring indicator above head
  if (opts.pose === 'loading') {
    drawLoadingRing(ctx, opts.x, opts.y, rig.loadingSpin, totalScale);
  }

  // Cute floating ? (curiousTilt) or ! (pounce start) badge
  if (rig.markBubble) {
    drawMarkBubble(ctx, rig.markBubble, opts.x, opts.y, opts.facing, totalScale);
  }

  if (opts.showBones) {
    ctx.save();
    ctx.translate(opts.x, opts.y);
    ctx.scale(pivotScaleX * totalScale, totalScale);
    drawBonesOverlay(ctx, rig);
    ctx.restore();
  }

  if (opts.showHotspot && style.anchorDotSize > 0) {
    drawAnchorDot(
      ctx,
      opts.x + 22 * opts.facing * totalScale,
      opts.y + 1,
      style.anchorDotSize,
    );
  }
}

export function drawAnchorDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  if (size <= 0.1) return;
  ctx.save();
  ctx.fillStyle = '#17181C';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
): void {
  for (const p of particles) {
    if (!p.active) continue;
    const t = p.age / p.life;
    const alpha = Math.max(0, 1 - t * t);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.kind === 'heart') {
      const s = p.size * (0.78 + (1 - t) * 0.25);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s * 1.1, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.55, -s * 1.1, s, -s * 0.35, 0, s * 0.35);
      ctx.fill();
    } else if (p.kind === 'star') {
      const outer = p.size;
      const inner = p.size * 0.45;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'zzz') {
      ctx.font = `700 ${Math.round(p.size)}px Manrope, sans-serif`;
      ctx.fillStyle = p.color;
      ctx.fillText('Z', -4, 4);
    } else if (p.kind === 'ripple') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = alpha * 0.55;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'speedLine') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.55;
      ctx.beginPath();
      ctx.moveTo(-p.size * 0.5, 0);
      ctx.lineTo(p.size * 0.5, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  facing: 1 | -1,
): void {
  ctx.save();
  ctx.font = '700 12.5px Manrope, Onest, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 12;
  const bw = tw + padX * 2;
  const bh = 28;
  const bx = x - bw / 2 + facing * 14;
  const by = y - 88;

  // Fast zero-blur offset drop shadow
  ctx.fillStyle = 'rgba(18, 22, 30, 0.1)';
  ctx.beginPath();
  ctx.roundRect(bx, by + 3, bw, bh, 14);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#17181C';
  ctx.lineWidth = 1.5;

  // Thought-style pill bubble
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.stroke();
  // Thought-style trailing dots
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + facing * 10, by + bh + 6, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + facing * 6, by + bh + 13, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#17181C';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
  ctx.restore();
}

/**
 * Sleek vertical rounded pill volume bar displayed beside the pet when volume changes or talking.
 */
export function drawVolumePillBar(
  ctx: CanvasRenderingContext2D,
  level: number,
  x: number,
  y: number,
  facing: 1 | -1,
): void {
  const clamped = Math.max(0, Math.min(1, level));
  const w = 10;
  const h = 44;
  const bx = x - facing * 54 - w / 2;
  const by = y - 56;

  ctx.save();
  ctx.fillStyle = 'rgba(18, 22, 30, 0.1)';
  ctx.beginPath();
  ctx.roundRect(bx, by + 2.5, w, h, 5);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DFE1E6';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 5);
  ctx.fill();
  ctx.stroke();

  // Inner track
  ctx.fillStyle = '#E5E7EB';
  ctx.beginPath();
  ctx.roundRect(bx + 2.5, by + 3, w - 5, h - 6, 3);
  ctx.fill();

  // Fill level
  const fillH = Math.max(0, (h - 6) * clamped);
  if (fillH > 0.5) {
    ctx.fillStyle = '#1D6FD6';
    ctx.beginPath();
    ctx.roundRect(bx + 2.5, by + h - 3 - fillH, w - 5, fillH, 3);
    ctx.fill();
  }
  ctx.restore();
}

export function drawToy(ctx: CanvasRenderingContext2D, toy: ToyState): void {
  if (!toy.active) return;
  ctx.save();
  ctx.translate(toy.x, toy.y);

  // Soft diagonal contact shadow
  ctx.fillStyle = 'rgba(18, 22, 32, 0.14)';
  ctx.beginPath();
  ctx.ellipse(3, toy.radius + 3, toy.radius * 0.9, 4.4, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(toy.rotation);

  if (toy.kind === 'yarn') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, toy.radius + 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C83E4D';
    ctx.beginPath();
    ctx.arc(0, 0, toy.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#F5B7BF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, toy.radius * 0.78, -0.5, 2.5);
    ctx.moveTo(-toy.radius * 0.85, -4);
    ctx.quadraticCurveTo(0, -10, toy.radius * 0.85, 5);
    ctx.moveTo(-toy.radius * 0.65, 8);
    ctx.quadraticCurveTo(0, 2, toy.radius * 0.68, -9);
    ctx.stroke();

    ctx.strokeStyle = '#C83E4D';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(toy.radius * 0.85, 2);
    ctx.bezierCurveTo(toy.radius + 8, 8, toy.radius + 4, 15, toy.radius + 12, 13);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-toy.radius - 2.5, -toy.radius * 0.82 - 2.5, (toy.radius + 2.5) * 2, (toy.radius * 0.82 + 2.5) * 2, 10);
    ctx.fill();

    ctx.fillStyle = '#1E88A8';
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.quadraticCurveTo(-8, -13, 0, -9);
    ctx.quadraticCurveTo(9, -13, 13, -6);
    ctx.quadraticCurveTo(15, 1, 12, 8);
    ctx.quadraticCurveTo(5, 13, 0, 9);
    ctx.quadraticCurveTo(-8, 13, -13, 7);
    ctx.quadraticCurveTo(-15, 0, -13, -7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#F7DF9A';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.quadraticCurveTo(0, 1, 7, -3);
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(0, 7, 6, 4);
    ctx.stroke();
  }

  ctx.restore();
}
