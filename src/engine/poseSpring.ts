import type { PoseRigValues } from './types';

interface SpringChannelConfig {
  stiffness: number;
  damping: number;
  maxDelta?: number;
}

const BODY_SPRING: SpringChannelConfig = { stiffness: 195, damping: 21 };
const HEAD_SPRING: SpringChannelConfig = { stiffness: 230, damping: 19 };
const EAR_SPRING: SpringChannelConfig = { stiffness: 290, damping: 16 };
const TAIL_SPRING: SpringChannelConfig = { stiffness: 165, damping: 14 };
const PAW_SPRING: SpringChannelConfig = { stiffness: 260, damping: 22 };
const SCALE_SPRING: SpringChannelConfig = { stiffness: 280, damping: 19 };
const SOFT_SPRING: SpringChannelConfig = { stiffness: 175, damping: 22 };

type NumericKey =
  | 'bodyX'
  | 'bodyY'
  | 'bodyAngle'
  | 'scaleX'
  | 'scaleY'
  | 'headX'
  | 'headY'
  | 'headAngle'
  | 'earLeftAngle'
  | 'earRightAngle'
  | 'tailAngle'
  | 'tailCurl'
  | 'pawFLX'
  | 'pawFLY'
  | 'pawFRX'
  | 'pawFRY'
  | 'pawBLX'
  | 'pawBLY'
  | 'pawBRX'
  | 'pawBRY'
  | 'airHeight'
  | 'sleepAmount'
  | 'rollAmount'
  | 'maneSway';

const CHANNEL_CONFIG: Record<NumericKey, SpringChannelConfig> = {
  bodyX: BODY_SPRING,
  bodyY: BODY_SPRING,
  bodyAngle: BODY_SPRING,
  scaleX: SCALE_SPRING,
  scaleY: SCALE_SPRING,
  headX: HEAD_SPRING,
  headY: HEAD_SPRING,
  headAngle: HEAD_SPRING,
  earLeftAngle: EAR_SPRING,
  earRightAngle: EAR_SPRING,
  tailAngle: TAIL_SPRING,
  tailCurl: TAIL_SPRING,
  pawFLX: PAW_SPRING,
  pawFLY: PAW_SPRING,
  pawFRX: PAW_SPRING,
  pawFRY: PAW_SPRING,
  pawBLX: PAW_SPRING,
  pawBLY: PAW_SPRING,
  pawBRX: PAW_SPRING,
  pawBRY: PAW_SPRING,
  airHeight: BODY_SPRING,
  sleepAmount: SOFT_SPRING,
  rollAmount: SOFT_SPRING,
  maneSway: TAIL_SPRING,
};

const CHANNEL_KEYS = Object.keys(CHANNEL_CONFIG) as NumericKey[];

export interface PoseSpringState {
  initialized: boolean;
  values: Record<NumericKey, number>;
  velocities: Record<NumericKey, number>;
  current: PoseRigValues | null;
}

function readTarget(p: PoseRigValues, key: NumericKey): number {
  switch (key) {
    case 'pawFLX': return p.pawFL.x;
    case 'pawFLY': return p.pawFL.y;
    case 'pawFRX': return p.pawFR.x;
    case 'pawFRY': return p.pawFR.y;
    case 'pawBLX': return p.pawBL.x;
    case 'pawBLY': return p.pawBL.y;
    case 'pawBRX': return p.pawBR.x;
    case 'pawBRY': return p.pawBR.y;
    default: return p[key];
  }
}

function emptyRecord(): Record<NumericKey, number> {
  const rec = {} as Record<NumericKey, number>;
  for (const k of CHANNEL_KEYS) {
    rec[k] = 0;
  }
  return rec;
}

export function createPoseSpringState(): PoseSpringState {
  return {
    initialized: false,
    values: emptyRecord(),
    velocities: emptyRecord(),
    current: null,
  };
}

export function resetPoseSpring(state: PoseSpringState, target: PoseRigValues): PoseRigValues {
  for (const k of CHANNEL_KEYS) {
    state.values[k] = readTarget(target, k);
    state.velocities[k] = 0;
  }
  state.initialized = true;
  state.current = {
    ...target,
    pawFL: { ...target.pawFL },
    pawFR: { ...target.pawFR },
    pawBL: { ...target.pawBL },
    pawBR: { ...target.pawBR },
  };
  return state.current;
}

/**
 * Adds a subtle kinetic impulse to the spring rig (e.g. when switching species,
 * clicking, or landing) for lively physical response.
 */
export function impulsePoseSpring(
  state: PoseSpringState,
  impulses: {
    bodyYVel?: number;
    headAngleVel?: number;
    earVel?: number;
    scaleYVel?: number;
    scaleXVel?: number;
    tailVel?: number;
  },
): void {
  if (!state.initialized) return;
  if (impulses.bodyYVel) state.velocities.bodyY += impulses.bodyYVel;
  if (impulses.headAngleVel) state.velocities.headAngle += impulses.headAngleVel;
  if (impulses.earVel) {
    state.velocities.earLeftAngle += impulses.earVel;
    state.velocities.earRightAngle -= impulses.earVel * 0.85;
  }
  if (impulses.scaleYVel) state.velocities.scaleY += impulses.scaleYVel;
  if (impulses.scaleXVel) state.velocities.scaleX += impulses.scaleXVel;
  if (impulses.tailVel) state.velocities.tailAngle += impulses.tailVel;
}

/**
 * Steps all anatomical pose channels toward the target pose using 2x sub-stepped
 * damped springs. Guarantees zero popping even during rapid pose interruptions.
 */
export function stepPoseSpring(
  state: PoseSpringState,
  target: PoseRigValues,
  rawDt: number,
  speedScale = 1,
): PoseRigValues {
  if (!state.initialized || !state.current) {
    return resetPoseSpring(state, target);
  }

  const dt = Math.max(0.0001, Math.min(rawDt, 0.05)) * Math.max(0.25, Math.min(2.2, speedScale));
  const sub = 2;
  const h = dt / sub;

  for (let s = 0; s < sub; s++) {
    for (const k of CHANNEL_KEYS) {
      const cfg = CHANNEL_CONFIG[k];
      const tgt = readTarget(target, k);
      const val = state.values[k];
      const vel = state.velocities[k];
      const accel = (tgt - val) * cfg.stiffness - vel * cfg.damping;
      let nextVel = vel + accel * h;
      let nextVal = val + nextVel * h;
      if (!Number.isFinite(nextVal) || !Number.isFinite(nextVel)) {
        nextVal = tgt;
        nextVel = 0;
      }
      state.velocities[k] = nextVel;
      state.values[k] = nextVal;
    }
  }

  // Soft exponential smoothing for facial/effect scalars so transitions feel silky
  const exprAlpha = 1 - Math.exp(-18 * dt);
  const prev = state.current;
  const smooth = (a: number, b: number) => a + (b - a) * exprAlpha;

  const v = state.values;
  state.current = {
    bodyX: v.bodyX,
    bodyY: v.bodyY,
    bodyAngle: v.bodyAngle,
    scaleX: Math.max(0.55, Math.min(1.6, v.scaleX)),
    scaleY: Math.max(0.55, Math.min(1.6, v.scaleY)),
    headX: v.headX,
    headY: v.headY,
    headAngle: v.headAngle,
    earLeftAngle: v.earLeftAngle,
    earRightAngle: v.earRightAngle,
    tailAngle: v.tailAngle,
    tailCurl: Math.max(-1.6, Math.min(2.4, v.tailCurl)),
    pawFL: { x: v.pawFLX, y: v.pawFLY },
    pawFR: { x: v.pawFRX, y: v.pawFRY },
    pawBL: { x: v.pawBLX, y: v.pawBLY },
    pawBR: { x: v.pawBRX, y: v.pawBRY },
    blink: target.blink > 0.5 ? 1 : smooth(prev.blink, target.blink),
    happyEyes: smooth(prev.happyEyes, target.happyEyes),
    dizzyEyes: smooth(prev.dizzyEyes, target.dizzyEyes),
    sleepEyes: smooth(prev.sleepEyes, target.sleepEyes),
    mouthOpen: smooth(prev.mouthOpen, target.mouthOpen),
    pupilX: smooth(prev.pupilX, target.pupilX),
    pupilY: smooth(prev.pupilY, target.pupilY),
    rollAngle: target.rollAngle,
    rollAmount: Math.max(0, Math.min(1, v.rollAmount)),
    sleepAmount: Math.max(0, Math.min(1, v.sleepAmount)),
    vibrate: smooth(prev.vibrate, target.vibrate),
    loadingSpin: target.loadingSpin,
    airHeight: Math.max(0, v.airHeight),
    purrWaves: smooth(prev.purrWaves, target.purrWaves),
    starPhase: target.starPhase,
    speedLines: smooth(prev.speedLines, target.speedLines),
    markBubble: target.markBubble,
    maneSway: Math.max(-1.4, Math.min(1.4, v.maneSway)),
  };

  return state.current;
}
