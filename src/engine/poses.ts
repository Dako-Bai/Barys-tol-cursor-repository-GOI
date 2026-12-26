import type { PetPose, PoseRigValues, SpeciesId } from './types';

export const CORE_POSE_LIST: PetPose[] = [
  'idle',
  'walk',
  'run',
  'sit',
  'loading',
  'sleep',
  'wake',
  'stretch',
  'leftPaw',
  'rightPaw',
  'bothPaws',
  'drag',
  'roll',
  'dizzy',
  'talk',
  'purr',
];

export const EXTRA_POSE_LIST: PetPose[] = [
  'peek',
  'pounce',
  'groom',
  'sniff',
  'yawn',
  'happyHop',
  'shakeOff',
  'wave',
  'curiousTilt',
  'digTap',
];

export const POSE_LIST: PetPose[] = [...CORE_POSE_LIST, ...EXTRA_POSE_LIST];

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * Conserves 2D plush area (scaleX * scaleY ≈ 1) while clamping safely.
 */
export function applyVolumeSquash(
  baseX: number,
  baseY: number,
  squash: number,
): { scaleX: number; scaleY: number } {
  const clamped = Math.max(-0.34, Math.min(0.34, squash));
  const sy = Math.max(0.72, Math.min(1.32, 1 + clamped));
  const sx = 1 / sy;
  return {
    scaleX: baseX * sx,
    scaleY: baseY * sy,
  };
}

export interface PoseInput {
  pose: PetPose;
  time: number;
  blink: number;
  pupilX: number;
  pupilY: number;
  tailLag: number;
  earLag: number;
  earTwitchL?: number;
  earTwitchR?: number;
  rollSpin: number;
  squash: number;
  poseElapsed?: number;
  headLookX?: number;
  headLookY?: number;
}

/**
 * Evaluates a cohesive 3/4 isometric chibi character pose in local facing (+X) space.
 * Origin (0, 0) sits right on the ground line under the pet's center.
 */
export function evaluatePose(input: PoseInput): PoseRigValues {
  const {
    pose,
    time,
    blink,
    pupilX,
    pupilY,
    tailLag,
    earLag,
    earTwitchL = 0,
    earTwitchR = 0,
    rollSpin,
    squash,
    poseElapsed = time,
    headLookX = 0,
    headLookY = 0,
  } = input;

  const breath = Math.sin(time * 2.5);
  const breathSlow = Math.sin(time * 1.45);

  // Unified compact 3/4 chibi stance with subtle living breathing & gaze drift
  let bodyX = 0;
  let bodyY = -19.5 + breath * 1.15;
  let bodyAngle = 0;
  let scaleX = 1 + breath * 0.014;
  let scaleY = 1 - breath * 0.014;
  let headX = 13.5 + headLookX * 2.2;
  let headY = -13 + breath * 0.85 + headLookY * 1.4;
  let headAngle = breath * 0.028 + headLookY * 0.1;
  let earLeftAngle = -0.08 + earLag * 0.28 + earTwitchL;
  let earRightAngle = 0.08 + earLag * 0.28 + earTwitchR;
  let tailAngle = Math.sin(time * 2.2) * 0.22 + tailLag;
  let tailCurl = 0.55 + Math.sin(time * 1.6) * 0.12;

  // Clear negative space between front & back legs for crisp readability
  let pawFL = { x: 11, y: 17.5 };
  let pawFR = { x: 3.5, y: 18 };
  let pawBL = { x: -10.5, y: 17.5 };
  let pawBR = { x: -17.5, y: 18 };

  let happyEyes = 0;
  let dizzyEyes = 0;
  let sleepEyes = 0;
  let mouthOpen = 0;
  let rollAngle = 0;
  let rollAmount = 0;
  let sleepAmount = 0;
  let vibrate = 0;
  let loadingSpin = 0;
  let airHeight = 0;
  let purrWaves = 0;
  let starPhase = 0;
  let speedLines = 0;
  let markBubble: '?' | '!' | null = null;
  let maneSway = Math.sin(time * 2.8) * 0.12;

  switch (pose) {
    case 'idle': {
      bodyY = -19.5 + breath * 1.3;
      headY = -13 + Math.sin(time * 2.5 - 0.55) * 1.15 + headLookY * 1.4;
      tailAngle = Math.sin(time * 2.05) * 0.26 + Math.sin(time * 0.85) * 0.08 + tailLag;
      tailCurl = 0.58 + Math.sin(time * 1.4) * 0.16;
      break;
    }

    case 'walk': {
      // True 4-beat diagonal quadruped cycle (FL -> BR -> FR -> BL)
      const ph = time * 10.5;
      const flPh = ph;
      const brPh = ph + 0.35;
      const frPh = ph + Math.PI;
      const blPh = ph + Math.PI + 0.35;
      const bob = Math.abs(Math.sin(ph));
      bodyY = -20.2 - bob * 3.1;
      airHeight = bob * 3.1;
      // Subtle shoulder/hip counter-rotation roll
      bodyAngle = Math.sin(ph) * 0.055 + 0.045;
      headX = 14.5 + headLookX * 1.2;
      headY = -13.6 - Math.abs(Math.sin(ph - 0.45)) * 1.65;
      headAngle = 0.04 + Math.sin(ph - 0.25) * 0.04;
      scaleX = 1.03 - bob * 0.035;
      scaleY = 0.97 + bob * 0.035;
      const stride = 10.2;
      const lift = 7.4;
      pawFL = { x: 11 + Math.sin(flPh) * stride, y: 17.5 - Math.max(0, Math.cos(flPh)) * lift };
      pawBR = { x: -16.5 + Math.sin(brPh) * stride, y: 18 - Math.max(0, Math.cos(brPh)) * lift };
      pawFR = { x: 3.5 + Math.sin(frPh) * stride, y: 18 - Math.max(0, Math.cos(frPh)) * lift };
      pawBL = { x: -10 + Math.sin(blPh) * stride, y: 17.5 - Math.max(0, Math.cos(blPh)) * lift };
      tailAngle = 0.2 + Math.sin(ph * 0.8) * 0.26 + tailLag;
      earLeftAngle = -0.15 + Math.sin(ph) * 0.08 + earLag * 0.38;
      earRightAngle = -0.02 + Math.sin(ph + 0.3) * 0.08 + earLag * 0.38;
      maneSway = Math.sin(ph - 0.5) * 0.45;
      break;
    }

    case 'run': {
      // Bounding gallop with mid-air four-paw tuck + stretched flight phase
      const ph = time * 16.5;
      const arc = Math.sin(ph);
      const flight = Math.max(0, arc);
      const landSquash = Math.max(0, -arc);
      bodyY = -21.5 - flight * 9.5 + landSquash * 1.8;
      airHeight = flight * 10.5;
      bodyAngle = Math.cos(ph) * 0.2 + 0.08;
      scaleX = 1.13 + flight * 0.07 - landSquash * 0.06;
      scaleY = 0.89 - flight * 0.05 + landSquash * 0.07;
      headX = 16.8;
      headY = -12.8 + Math.cos(ph - 0.4) * 2.4;
      headAngle = 0.06 - flight * 0.1;
      const ext = Math.sin(ph + 0.4) * 14.5;
      const tuck = Math.max(0, -Math.sin(ph + 0.4)) * 9;
      pawFL = { x: 14 + ext - tuck * 0.3, y: 14.5 - flight * 6 };
      pawFR = { x: 8 + ext * 0.9 - tuck * 0.25, y: 15.5 - flight * 5 };
      pawBL = { x: -13 - ext + tuck * 0.3, y: 14.5 - flight * 6 };
      pawBR = { x: -19 - ext * 0.9 + tuck * 0.25, y: 15.5 - flight * 5 };
      tailAngle = -0.3 + Math.sin(ph * 0.85) * 0.16 + tailLag;
      tailCurl = 0.24;
      earLeftAngle = -0.45 + earLag * 0.35;
      earRightAngle = -0.3 + earLag * 0.35;
      speedLines = 0.88;
      maneSway = Math.sin(ph - 0.6) * 0.9;
      break;
    }

    case 'sit': {
      bodyY = -17.5 + breath * 0.9;
      bodyAngle = -0.26;
      headX = 9.5 + headLookX * 1.8;
      headY = -18 + breath * 0.78 + headLookY * 1.2;
      headAngle = 0.22 + headLookY * 0.08;
      pawFL = { x: 12.5, y: 16.5 };
      pawFR = { x: 5.5, y: 17.5 };
      pawBL = { x: -8.5, y: 13 };
      pawBR = { x: -14.5, y: 14 };
      tailAngle = 0.68 + Math.sin(time * 2.2) * 0.18 + tailLag * 0.6;
      tailCurl = 0.82;
      break;
    }

    case 'loading': {
      loadingSpin = time * 4.4;
      bodyY = -18 + Math.sin(time * 3.8) * 1.6;
      bodyAngle = -0.18;
      headX = 11.5;
      headY = -16.5 + Math.sin(time * 3.8 - 0.4) * 0.9;
      headAngle = Math.sin(time * 2.5) * 0.16;
      pawFL = { x: 12, y: 16.5 };
      pawFR = { x: 5, y: 17 };
      pawBL = { x: -9, y: 14 };
      pawBR = { x: -15, y: 14.5 };
      tailAngle = 0.55 + Math.sin(time * 5.2) * 0.35;
      tailCurl = 0.72;
      break;
    }

    case 'sleep': {
      sleepAmount = 1;
      sleepEyes = 1;
      bodyY = -12 + breathSlow * 1.3;
      scaleX = 1.08 + breathSlow * 0.036;
      scaleY = 0.8 - breathSlow * 0.028;
      headX = 11.5;
      headY = -5.5 + breathSlow * 0.85;
      headAngle = 0.23;
      pawFL = { x: 14, y: 10 };
      pawFR = { x: 7.5, y: 10.5 };
      pawBL = { x: -8.5, y: 10 };
      pawBR = { x: -14, y: 10.5 };
      tailAngle = 0.94 + Math.sin(time * 1.05) * 0.05;
      tailCurl = 1.0;
      earLeftAngle = -0.28;
      earRightAngle = 0.26;
      break;
    }

    case 'wake': {
      const bounce = Math.abs(Math.sin(time * 7.5));
      bodyY = -20 - bounce * 5.2;
      airHeight = bounce * 5.2;
      bodyAngle = -0.06;
      scaleX = 0.94 + (1 - bounce) * 0.06;
      scaleY = 1.08 + bounce * 0.05;
      headX = 13.5;
      headY = -15.5 - bounce * 1.8;
      headAngle = -0.1 + Math.sin(time * 8) * 0.06;
      earLeftAngle = 0.14;
      earRightAngle = -0.14;
      tailAngle = 0.58 + Math.sin(time * 7) * 0.26;
      mouthOpen = 0.35;
      break;
    }

    case 'stretch': {
      const ext = 0.5 + 0.5 * Math.sin(time * 2.8);
      bodyX = -2;
      bodyY = -14.5 - ext * 1.8;
      bodyAngle = 0.24 * ext;
      scaleX = 1.16 + ext * 0.14;
      scaleY = 0.85 - ext * 0.06;
      headX = 15.5 + ext * 3.2;
      headY = -8.5 + ext * 2.8;
      headAngle = -0.24 * ext;
      pawFL = { x: 22.5 + ext * 5, y: 13.5 };
      pawFR = { x: 17 + ext * 4.5, y: 14.5 };
      pawBL = { x: -13 - ext * 2, y: 16.5 };
      pawBR = { x: -19 - ext * 2, y: 17 };
      tailAngle = 0.74 + Math.sin(time * 3) * 0.16;
      tailCurl = 0.32;
      happyEyes = ext * 0.85;
      mouthOpen = ext * 0.28;
      break;
    }

    case 'leftPaw': {
      const strike = Math.max(0, Math.sin(time * 13));
      bodyY = -19.5 - strike * 2.4;
      airHeight = strike * 2.4;
      bodyAngle = 0.1;
      headX = 14.5;
      headY = -13 + strike * 1.2;
      headAngle = 0.14;
      scaleX = 1.03 - strike * 0.02;
      scaleY = 0.97 + strike * 0.03;
      pawFL = { x: 20 + strike * 4.5, y: 6 + strike * 12 };
      pawFR = { x: 4.5, y: 18 };
      pawBL = { x: -10.5, y: 17.5 };
      pawBR = { x: -17, y: 18 };
      tailAngle = 0.45 + strike * 0.1;
      mouthOpen = 0.12;
      break;
    }

    case 'rightPaw': {
      const strike = Math.max(0, Math.sin(time * 13 + 0.8));
      bodyY = -19.5 - strike * 2.4;
      airHeight = strike * 2.4;
      bodyAngle = 0.1;
      headX = 14.5;
      headY = -13 + strike * 1.2;
      headAngle = -0.06;
      scaleX = 1.03 - strike * 0.02;
      scaleY = 0.97 + strike * 0.03;
      pawFL = { x: 10.5, y: 17.5 };
      pawFR = { x: 19 + strike * 4.5, y: 5 + strike * 12 };
      pawBL = { x: -10.5, y: 17.5 };
      pawBR = { x: -17, y: 18 };
      tailAngle = 0.52 + strike * 0.1;
      mouthOpen = 0.14;
      break;
    }

    case 'bothPaws': {
      const cycle = (time * 1.9) % 1;
      // Anticipation crouch (0..0.22) -> stretch launch (0.22..0.72) -> land rebound (0.72..1)
      let hop = 0;
      if (cycle < 0.22) {
        const c = cycle / 0.22;
        scaleX = 1 + c * 0.16;
        scaleY = 1 - c * 0.17;
        bodyY = -17.5 + c * 2.2;
      } else if (cycle < 0.72) {
        const l = (cycle - 0.22) / 0.5;
        hop = Math.sin(l * Math.PI);
        scaleX = 0.86 + (1 - hop) * 0.14;
        scaleY = 1.18 - (1 - hop) * 0.18;
        bodyY = -20 - hop * 13;
        airHeight = hop * 13;
      } else {
        const r = (cycle - 0.72) / 0.28;
        const bounce = Math.sin(r * Math.PI);
        scaleX = 1 + bounce * 0.12;
        scaleY = 1 - bounce * 0.12;
        bodyY = -19 + bounce * 1.4;
      }
      bodyAngle = -0.16 * (0.4 + hop * 0.6);
      headX = 12;
      headY = -16.5 - hop * 2;
      headAngle = -0.12;
      pawFL = { x: 18.5, y: 9 - hop * 6 };
      pawFR = { x: 12.5, y: 11 - hop * 6 };
      pawBL = { x: -10, y: 18.5 };
      pawBR = { x: -16, y: 19.5 };
      tailAngle = 0.55 + hop * 0.2;
      happyEyes = 0.78;
      mouthOpen = 0.34;
      break;
    }

    case 'drag': {
      const strain = Math.sin(time * 14) * 1.3;
      bodyX = -3;
      bodyY = -17.5 + Math.abs(strain) * 0.65;
      airHeight = 1.5;
      bodyAngle = -0.2;
      headX = 13.5;
      headY = -13.5 + strain * 0.4;
      headAngle = 0.24;
      scaleX = 1.09;
      scaleY = 0.93;
      pawFL = { x: 21.5, y: 12 + strain * 0.5 };
      pawFR = { x: 16, y: 14.5 + strain * 0.5 };
      pawBL = { x: -15, y: 16.5 };
      pawBR = { x: -21, y: 17.5 };
      tailAngle = -0.35 + Math.sin(time * 8.5) * 0.24 + tailLag;
      tailCurl = 0.32;
      earLeftAngle = -0.32;
      earRightAngle = -0.16;
      mouthOpen = 0.2;
      break;
    }

    case 'roll': {
      rollAmount = 1;
      rollAngle = rollSpin;
      bodyY = -19.5 + Math.sin(rollSpin * 2) * 1.6;
      airHeight = 2 + Math.abs(Math.sin(rollSpin)) * 2;
      headX = 8;
      headY = -8;
      pawFL = { x: 9, y: 10 };
      pawFR = { x: 4, y: 11 };
      pawBL = { x: -6, y: 10 };
      pawBR = { x: -10, y: 11 };
      happyEyes = 0.55;
      speedLines = 0.95;
      break;
    }

    case 'dizzy': {
      dizzyEyes = 1;
      starPhase = time * 4.5;
      const wobble = Math.sin(time * 9);
      bodyY = -12.5 + Math.abs(wobble) * 1.1;
      bodyAngle = wobble * 0.16 + 0.08;
      scaleX = 1.2;
      scaleY = 0.78;
      headX = 13.5 + Math.sin(time * 10) * 1.8;
      headY = -6.5 + Math.cos(time * 9) * 1.2;
      headAngle = wobble * 0.28;
      pawFL = { x: 19, y: 12 };
      pawFR = { x: 11, y: 13 };
      pawBL = { x: -15, y: 12 };
      pawBR = { x: -22, y: 13 };
      earLeftAngle = -0.56;
      earRightAngle = 0.54;
      tailAngle = -0.1 + wobble * 0.28;
      tailCurl = 0.12;
      mouthOpen = 0.5;
      break;
    }

    case 'purr': {
      happyEyes = 1;
      purrWaves = 1;
      vibrate = 1;
      bodyY = -18 + breath * 1.2;
      scaleX = 1.07 + breath * 0.022;
      scaleY = 0.94 - breath * 0.022;
      headX = 12.5;
      headY = -12.5 + Math.sin(time * 5.2) * 1.3;
      headAngle = Math.sin(time * 4.2) * 0.085;
      pawFL = { x: 12.5, y: 16.5 };
      pawFR = { x: 5, y: 17 };
      pawBL = { x: -10, y: 16.5 };
      pawBR = { x: -16, y: 17 };
      tailAngle = 0.58 + Math.sin(time * 6) * 0.26;
      tailCurl = 0.78;
      mouthOpen = 0.15;
      break;
    }

    case 'talk': {
      const chirp = Math.abs(Math.sin(time * 13));
      bodyY = -19.5 - chirp * 2.4;
      airHeight = chirp * 2.4;
      bodyAngle = -0.06;
      headX = 13.5;
      headY = -14 - chirp * 1.6;
      headAngle = -0.12 - chirp * 0.08;
      pawFL = { x: 11.5, y: 17 };
      pawFR = { x: 4.5, y: 18 };
      pawBL = { x: -10.5, y: 17 };
      pawBR = { x: -16.5, y: 18 };
      happyEyes = 0.45;
      mouthOpen = 0.4 + chirp * 0.6;
      tailAngle = 0.45 + Math.sin(time * 5.5) * 0.24;
      break;
    }

    // ─── 10 NEW STUDIO-GRADE EXPRESSIVE POSES ──────────────────────────────

    case 'peek': {
      // Gently peers over the edge with blinking eyes & slowly shifting paws
      const shift = Math.sin(time * 2.1);
      bodyY = -13.5 + breath * 0.8;
      bodyAngle = 0.06;
      scaleX = 1.06;
      scaleY = 0.94;
      headX = 15 + shift * 2.4;
      headY = -12.5 + Math.sin(time * 1.8) * 1.6;
      headAngle = 0.12 + shift * 0.08;
      pawFL = { x: 16.5 + shift * 1.5, y: 11.5 + Math.max(0, shift) * 1.4 };
      pawFR = { x: 9.5 - shift * 1.5, y: 12.2 + Math.max(0, -shift) * 1.4 };
      pawBL = { x: -11, y: 12.5 };
      pawBR = { x: -17, y: 13 };
      tailAngle = 0.18 + Math.sin(time * 3.1) * 0.18;
      earLeftAngle = 0.08;
      earRightAngle = 0.2;
      break;
    }

    case 'pounce': {
      // Phase cycle (1.25s loop in preview): crouch + butt wiggle -> stretch parabolic launch -> land squash
      const p = (poseElapsed % 1.25) / 1.25;
      if (p < 0.44) {
        const w = p / 0.44;
        const wiggle = Math.sin(p * 44) * (0.4 + w * 0.6);
        bodyX = -4 - w * 2;
        bodyY = -13.5 + Math.abs(wiggle) * 0.9;
        bodyAngle = 0.18 + wiggle * 0.065;
        scaleX = 1.18;
        scaleY = 0.8;
        headX = 15.5;
        headY = -6.5 + wiggle * 0.8;
        headAngle = -0.14;
        pawFL = { x: 17, y: 12.5 };
        pawFR = { x: 11, y: 13 };
        pawBL = { x: -15, y: 12.5 + wiggle * 1.4 };
        pawBR = { x: -20, y: 13.5 - wiggle * 1.4 };
        tailAngle = -0.35 + wiggle * 0.42;
        tailCurl = 0.22;
        earLeftAngle = -0.34;
        earRightAngle = -0.18;
        markBubble = '!';
      } else if (p < 0.8) {
        const l = (p - 0.44) / 0.36;
        const arc = Math.sin(l * Math.PI);
        bodyX = 2 + l * 8;
        bodyY = -22 - arc * 18;
        airHeight = arc * 18;
        bodyAngle = (0.5 - l) * -0.58;
        scaleX = 0.82 + (1 - arc) * 0.18;
        scaleY = 1.24 - (1 - arc) * 0.24;
        headX = 16;
        headY = -13.5;
        headAngle = 0.06;
        pawFL = { x: 23, y: 6 + (1 - arc) * 8 };
        pawFR = { x: 18, y: 8 + (1 - arc) * 7 };
        pawBL = { x: -20, y: 14 };
        pawBR = { x: -25, y: 15 };
        tailAngle = -0.52;
        tailCurl = 0.15;
        speedLines = 1.0;
      } else {
        const r = (p - 0.8) / 0.2;
        const damp = Math.sin(r * Math.PI) * (1 - r * 0.45);
        bodyX = 10 - r * 10;
        bodyY = -18 + damp * 2.8;
        scaleX = 1 + damp * 0.18;
        scaleY = 1 - damp * 0.17;
        headX = 14.5;
        headY = -11.5 + damp * 1.6;
        pawFL = { x: 15, y: 16 };
        pawFR = { x: 9, y: 16.5 };
        pawBL = { x: -11, y: 16.5 };
        pawBR = { x: -17, y: 17 };
        tailAngle = 0.35 + damp * 0.3;
        happyEyes = 0.4;
      }
      break;
    }

    case 'groom': {
      // Sits neatly, raises front paw & softly licks/brushes across cheek/ear 2–3 times
      const lick = 0.5 + 0.5 * Math.sin(time * 7.2);
      bodyY = -17.5 + breath * 0.8;
      bodyAngle = -0.26;
      headX = 10.5;
      headY = -16.5 + lick * 2.2;
      headAngle = 0.22 + lick * 0.18;
      pawFL = { x: 16 - lick * 1.8, y: -4 - lick * 4.5 };
      pawFR = { x: 5.5, y: 17.5 };
      pawBL = { x: -8.5, y: 13 };
      pawBR = { x: -14.5, y: 14 };
      tailAngle = 0.72 + Math.sin(time * 2.6) * 0.14;
      tailCurl = 0.86;
      happyEyes = 0.85;
      mouthOpen = lick * 0.36;
      earLeftAngle = -0.14 - lick * 0.12;
      earRightAngle = 0.18 + lick * 0.12;
      break;
    }

    case 'sniff': {
      // Leans low forward with 3 rapid tiny nose/muzzle bobs
      const bob = Math.sin(time * 18) * 0.5 + 0.5;
      bodyX = 3;
      bodyY = -16.5 + bob * 1.0;
      bodyAngle = 0.18;
      scaleX = 1.08 + bob * 0.03;
      scaleY = 0.93 - bob * 0.025;
      headX = 17.5 + bob * 1.8;
      headY = -7.5 + bob * 1.8;
      headAngle = 0.14 - bob * 0.14;
      pawFL = { x: 15, y: 15 };
      pawFR = { x: 8, y: 15.8 };
      pawBL = { x: -12, y: 15.5 };
      pawBR = { x: -18, y: 16 };
      tailAngle = 0.42 + Math.sin(time * 9) * 0.24;
      earLeftAngle = 0.18;
      earRightAngle = 0.26;
      maneSway = bob * 0.35;
      break;
    }

    case 'yawn': {
      // Smooth wide yawn: tilt back, squeeze eyes shut, wide mouth, gentle stretch
      const yCycle = Math.sin(Math.min(Math.PI, ((poseElapsed % 2.1) / 2.1) * Math.PI));
      const hold = Math.pow(yCycle, 0.75);
      bodyY = -18 - hold * 1.6;
      bodyAngle = -0.12 * hold;
      scaleX = 0.96 - hold * 0.03;
      scaleY = 1.04 + hold * 0.07;
      headX = 12 - hold * 1.8;
      headY = -14.5 - hold * 2.5;
      headAngle = -0.34 * hold;
      pawFL = { x: 14 + hold * 3, y: 16 };
      pawFR = { x: 7.5 + hold * 2, y: 16.5 };
      pawBL = { x: -10, y: 16.5 };
      pawBR = { x: -16, y: 17 };
      sleepEyes = hold > 0.25 ? 1 : 0;
      mouthOpen = Math.min(1, hold * 1.25);
      earLeftAngle = -0.25 * hold;
      earRightAngle = 0.25 * hold;
      tailAngle = 0.42 + hold * 0.25;
      break;
    }

    case 'happyHop': {
      // Joyful double bounce with anticipation squash, stretch launch, ear flop & ^ ^ eyes
      const hCycle = (time * 2.4) % 1;
      let lift = 0;
      if (hCycle < 0.2) {
        const c = hCycle / 0.2;
        scaleX = 1 + c * 0.18;
        scaleY = 1 - c * 0.18;
        bodyY = -17.5 + c * 2;
      } else if (hCycle < 0.76) {
        const l = (hCycle - 0.2) / 0.56;
        lift = Math.sin(l * Math.PI);
        bodyY = -20 - lift * 16;
        airHeight = lift * 16;
        scaleX = 0.85 + (1 - lift) * 0.15;
        scaleY = 1.2 - (1 - lift) * 0.2;
      } else {
        const r = (hCycle - 0.76) / 0.24;
        const rb = Math.sin(r * Math.PI);
        scaleX = 1 + rb * 0.14;
        scaleY = 1 - rb * 0.13;
        bodyY = -18.5 + rb * 1.5;
      }
      bodyAngle = -0.08 * lift;
      headX = 13.5;
      headY = -14.5 - lift * 2.2;
      headAngle = Math.sin(time * 8) * 0.12;
      pawFL = { x: 13.5, y: 14 - lift * 5 };
      pawFR = { x: 6.5, y: 14.5 - lift * 5 };
      pawBL = { x: -10.5, y: 16.5 - lift * 3 };
      pawBR = { x: -16.5, y: 17 - lift * 3 };
      happyEyes = 1;
      mouthOpen = 0.45;
      earLeftAngle = -0.2 - lift * 0.28;
      earRightAngle = 0.2 + lift * 0.28;
      tailAngle = 0.7 + Math.sin(time * 12) * 0.34;
      maneSway = Math.sin(time * 12) * 0.85;
      break;
    }

    case 'shakeOff': {
      // Rapid wave-like shiver travelling head -> shoulders -> torso -> tail
      const wave = Math.sin(time * 36);
      const env = 0.65 + 0.35 * Math.sin(time * 4.5);
      vibrate = 1.35 * env;
      bodyY = -19 + Math.abs(wave) * 1.1;
      bodyAngle = wave * 0.12 * env;
      scaleX = 1.08 + wave * 0.05;
      scaleY = 0.93 - wave * 0.04;
      headX = 13 + Math.sin(time * 36 + 0.9) * 2.6 * env;
      headY = -13 + Math.cos(time * 36 + 0.9) * 1.0;
      headAngle = Math.sin(time * 36 + 0.9) * 0.32 * env;
      earLeftAngle = -0.45 + Math.sin(time * 36 + 1.4) * 0.4;
      earRightAngle = 0.45 + Math.sin(time * 36 + 1.4) * 0.4;
      tailAngle = 0.3 + Math.sin(time * 36 - 1.2) * 0.65 * env;
      sleepEyes = 1;
      mouthOpen = 0.2;
      maneSway = Math.sin(time * 36 + 0.5) * 1.1;
      break;
    }

    case 'wave': {
      // Friendly raised front-paw greeting!
      const sway = Math.sin(time * 10);
      bodyY = -18 + breath * 1.1;
      bodyAngle = -0.22;
      headX = 11.5;
      headY = -16.5 + breath * 0.8;
      headAngle = -0.14 + Math.sin(time * 5) * 0.08;
      pawFL = { x: 18 + sway * 4.8, y: -11 + Math.abs(sway) * 2.2 };
      pawFR = { x: 5.5, y: 17.5 };
      pawBL = { x: -9, y: 14 };
      pawBR = { x: -15, y: 14.5 };
      tailAngle = 0.62 + Math.sin(time * 5.2) * 0.26;
      happyEyes = 0.95;
      mouthOpen = 0.32;
      break;
    }

    case 'curiousTilt': {
      // Adorable 18° head tilt (0.31 rad), perked ears, tiny '?' bubble
      const breatheSoft = Math.sin(time * 2.4);
      bodyY = -18.5 + breatheSoft * 1.0;
      bodyAngle = -0.12;
      headX = 12.5 + headLookX * 2;
      headY = -16.5 + breatheSoft * 0.8;
      headAngle = 0.31 + Math.sin(time * 1.8) * 0.04;
      earLeftAngle = 0.22 + earTwitchL;
      earRightAngle = -0.12 + earTwitchR;
      pawFL = { x: 12, y: 16.5 };
      pawFR = { x: 5, y: 17.5 };
      pawBL = { x: -9.5, y: 15 };
      pawBR = { x: -15.5, y: 15.5 };
      tailAngle = 0.58 + Math.sin(time * 2.6) * 0.16;
      tailCurl = 0.88;
      markBubble = '?';
      break;
    }

    case 'digTap': {
      // Rapid alternating playful front-paw taps with energetic lean
      const t = time * 19;
      const fl = Math.max(0, Math.sin(t));
      const fr = Math.max(0, Math.sin(t + Math.PI));
      bodyX = 1.5;
      bodyY = -18 - Math.abs(Math.sin(t)) * 1.8;
      airHeight = Math.abs(Math.sin(t)) * 1.8;
      bodyAngle = 0.14;
      scaleX = 1.05;
      scaleY = 0.95;
      headX = 14.5;
      headY = -12 + Math.sin(t * 2) * 0.9;
      headAngle = 0.16;
      pawFL = { x: 20 + fl * 5, y: 8 + fl * 10 };
      pawFR = { x: 14 + fr * 5, y: 9 + fr * 10 };
      pawBL = { x: -11, y: 17.5 };
      pawBR = { x: -17, y: 18 };
      tailAngle = 0.42 + Math.sin(t * 0.7) * 0.36;
      happyEyes = 0.72;
      mouthOpen = 0.26;
      break;
    }
  }

  // Apply volume-conserving squash/stretch spring impulse on top of pose base
  const vol = applyVolumeSquash(scaleX, scaleY, squash * 0.19);
  scaleX = vol.scaleX;
  scaleY = vol.scaleY;

  return {
    bodyX,
    bodyY,
    bodyAngle,
    scaleX,
    scaleY,
    headX,
    headY,
    headAngle,
    earLeftAngle,
    earRightAngle,
    tailAngle,
    tailCurl,
    pawFL,
    pawFR,
    pawBL,
    pawBR,
    blink,
    happyEyes,
    dizzyEyes,
    sleepEyes,
    mouthOpen,
    pupilX,
    pupilY,
    rollAngle,
    rollAmount,
    sleepAmount,
    vibrate,
    loadingSpin,
    airHeight,
    purrWaves,
    starPhase,
    speedLines,
    markBubble,
    maneSway,
  };
}

/**
 * Adds unique species-specific signature motion personality on top of evaluated pose.
 */
export function applySpeciesSignature(
  values: PoseRigValues,
  species: SpeciesId,
  pose: PetPose,
  time: number,
): PoseRigValues {
  const out: PoseRigValues = {
    ...values,
    pawFL: { ...values.pawFL },
    pawFR: { ...values.pawFR },
    pawBL: { ...values.pawBL },
    pawBR: { ...values.pawBR },
  };

  switch (species) {
    case 'barys': {
      // Extra-plush flowing snow leopard tail balance, graceful feline stride, stealth pounce crouch
      out.tailCurl += Math.sin(time * 1.9) * 0.14;
      if (pose === 'pounce') {
        out.bodyY += 2.6;
        out.tailAngle -= 0.18;
      } else if (pose === 'idle') {
        out.tailAngle += Math.sin(time * 1.4) * 0.06;
      } else if (pose === 'walk' || pose === 'run') {
        out.bodyAngle *= 0.82;
      }
      break;
    }

    case 'qulyn': {
      // Lively proud prancing trot (жорға) with high knee lift, tossing mane & happy tail swish
      if (pose === 'walk' || pose === 'run') {
        const prance = Math.abs(Math.sin(time * (pose === 'run' ? 16.5 : 10.5)));
        out.bodyY -= prance * 2.5;
        out.airHeight += prance * 2.4;
        out.pawFL.y -= prance * 3.9;
        out.pawBR.y -= prance * 3.4;
        out.headAngle -= prance * 0.12;
        out.maneSway *= 1.55;
        out.tailAngle += Math.sin(time * 9.5) * 0.18;
      } else if (pose === 'happyHop' || pose === 'talk' || pose === 'wave') {
        out.maneSway = Math.sin(time * 12) * 1.25;
        out.headAngle -= 0.06;
      } else if (pose === 'idle') {
        out.maneSway = Math.sin(time * 2.1) * 0.25;
        out.tailAngle += Math.sin(time * 2.6) * 0.08;
      }
      break;
    }

    case 'bota': {
      // Gentle desert ship rocking sway, serene long-neck bob & cushioned bounce
      const sway = Math.sin(time * 3.8);
      if (pose === 'walk' || pose === 'idle' || pose === 'sit') {
        out.bodyAngle += sway * 0.045;
        out.headX += sway * 1.45;
        out.headY += Math.cos(time * 3.8) * 1.25;
        out.headAngle += sway * 0.05;
      }
      if (pose === 'happyHop') {
        out.bodyY += 2.2;
        out.scaleX = lerp(out.scaleX, 1.06, 0.28);
        out.scaleY = lerp(out.scaleY, 0.94, 0.28);
      } else if (pose === 'talk') {
        out.headY -= Math.abs(Math.sin(time * 7)) * 1.5;
      }
      break;
    }

    case 'buzau': {
      // Enthusiastic chunky bouncy calf trot, floppy ear bob & playful forehead nudge
      if (pose === 'walk' || pose === 'run') {
        const chunk = Math.abs(Math.sin(time * (pose === 'run' ? 14 : 11.2)));
        out.scaleX *= 1.045;
        out.scaleY *= 0.955;
        out.bodyY -= chunk * 1.8;
        out.earLeftAngle += Math.sin(time * 11) * 0.14;
        out.earRightAngle -= Math.sin(time * 11) * 0.14;
      } else if (pose === 'digTap' || pose === 'sniff' || pose === 'talk') {
        const butt = Math.max(0, Math.sin(time * 9.5));
        out.headX += butt * 3.4;
        out.headAngle += butt * 0.18;
      } else if (pose === 'idle') {
        // Gentle content chew-bob
        out.headY += Math.sin(time * 2.8) * 0.55;
      }
      break;
    }

    case 'qozy': {
      // Extra-springy boing-boing pronk hops (қос аяқтап секіру) & plush cloud wool jiggle
      if (pose === 'walk' || pose === 'run' || pose === 'happyHop') {
        const pronk = Math.abs(Math.sin(time * (pose === 'walk' ? 9.5 : 13.5)));
        out.bodyY -= pronk * 4.6;
        out.airHeight += pronk * 4.6;
        out.maneSway = Math.sin(time * 16.5) * 1.05;
        out.tailAngle += Math.sin(time * 18) * 0.25;
      } else if (pose === 'idle') {
        out.maneSway = Math.sin(time * 2.4) * 0.18;
        out.tailAngle += Math.sin(time * 4.8) * 0.12;
      }
      break;
    }

    case 'laq': {
      // Agile mischievous zigzag kid jump, lively horn-tilt nod & perky ear flick
      if (pose === 'happyHop' || pose === 'pounce') {
        out.bodyX += Math.sin(time * 11.5) * 3.6;
        out.headAngle += Math.sin(time * 14.5) * 0.22;
        out.tailAngle += Math.sin(time * 16) * 0.24;
      } else if (pose === 'idle' || pose === 'curiousTilt') {
        out.headAngle += Math.sin(time * 3.4) * 0.065;
        out.tailAngle += Math.sin(time * 5.2) * 0.1;
      } else if (pose === 'walk' || pose === 'run') {
        const skip = Math.abs(Math.sin(time * 14));
        out.airHeight += skip * 1.8;
        out.bodyY -= skip * 1.8;
      }
      break;
    }

    case 'cat': {
      // Sleek classic spine-arch stretch & fast whisking tail tip
      if (pose === 'stretch') {
        out.bodyAngle = 0.32;
        out.bodyY -= 2.4;
      }
      if (pose === 'idle' || pose === 'sit') {
        out.tailAngle += Math.sin(time * 6.8) * 0.14;
      } else if (pose === 'purr') {
        out.tailCurl += Math.sin(time * 4.5) * 0.12;
      }
      break;
    }
  }

  return out;
}

/**
 * Smoothly cross-fades two PoseRigValues over normalized t in [0..1].
 */
export function blendPoseValues(
  from: PoseRigValues,
  to: PoseRigValues,
  t: number,
  ease: 'back' | 'cubic' = 'cubic',
): PoseRigValues {
  const k = ease === 'back' ? easeOutBack(t) : easeInOutCubic(t);
  const kc = Math.max(0, Math.min(1, k));

  return {
    bodyX: lerp(from.bodyX, to.bodyX, k),
    bodyY: lerp(from.bodyY, to.bodyY, k),
    bodyAngle: lerp(from.bodyAngle, to.bodyAngle, k),
    scaleX: lerp(from.scaleX, to.scaleX, k),
    scaleY: lerp(from.scaleY, to.scaleY, k),
    headX: lerp(from.headX, to.headX, k),
    headY: lerp(from.headY, to.headY, k),
    headAngle: lerp(from.headAngle, to.headAngle, k),
    earLeftAngle: lerp(from.earLeftAngle, to.earLeftAngle, k),
    earRightAngle: lerp(from.earRightAngle, to.earRightAngle, k),
    tailAngle: lerp(from.tailAngle, to.tailAngle, k),
    tailCurl: lerp(from.tailCurl, to.tailCurl, k),
    pawFL: { x: lerp(from.pawFL.x, to.pawFL.x, k), y: lerp(from.pawFL.y, to.pawFL.y, k) },
    pawFR: { x: lerp(from.pawFR.x, to.pawFR.x, k), y: lerp(from.pawFR.y, to.pawFR.y, k) },
    pawBL: { x: lerp(from.pawBL.x, to.pawBL.x, k), y: lerp(from.pawBL.y, to.pawBL.y, k) },
    pawBR: { x: lerp(from.pawBR.x, to.pawBR.x, k), y: lerp(from.pawBR.y, to.pawBR.y, k) },
    blink: kc > 0.5 ? to.blink : from.blink,
    happyEyes: lerp(from.happyEyes, to.happyEyes, kc),
    dizzyEyes: lerp(from.dizzyEyes, to.dizzyEyes, kc),
    sleepEyes: lerp(from.sleepEyes, to.sleepEyes, kc),
    mouthOpen: lerp(from.mouthOpen, to.mouthOpen, kc),
    pupilX: lerp(from.pupilX, to.pupilX, kc),
    pupilY: lerp(from.pupilY, to.pupilY, kc),
    rollAngle: kc > 0.15 ? to.rollAngle : from.rollAngle,
    rollAmount: lerp(from.rollAmount, to.rollAmount, kc),
    sleepAmount: lerp(from.sleepAmount, to.sleepAmount, kc),
    vibrate: lerp(from.vibrate, to.vibrate, kc),
    loadingSpin: to.loadingSpin,
    airHeight: Math.max(0, lerp(from.airHeight, to.airHeight, k)),
    purrWaves: lerp(from.purrWaves, to.purrWaves, kc),
    starPhase: to.starPhase,
    speedLines: lerp(from.speedLines, to.speedLines, kc),
    markBubble: kc > 0.3 ? to.markBubble : from.markBubble,
    maneSway: lerp(from.maneSway, to.maneSway, k),
  };
}
