import { SPECIES_SPEECH } from './characters';
import type {
  FollowerSnapshot,
  Particle,
  ParticleKind,
  PetPose,
  SoundCue,
  SpeciesId,
  ToyKind,
} from './types';

export interface FollowerBounds {
  width: number;
  height: number;
}

const MAX_PARTICLES = 64;

function makeEmptyParticle(): Particle {
  return {
    active: false,
    id: 0,
    kind: 'spark',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    life: 1,
    size: 4,
    rotation: 0,
    vRot: 0,
    color: '#1D6FD6',
  };
}

function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool.push(makeEmptyParticle());
  }
  return pool;
}

function queueSound(state: FollowerSnapshot, cue: SoundCue): void {
  if (state.pendingSounds.length < 12) {
    state.pendingSounds.push(cue);
  }
}

export function drainPendingSounds(state: FollowerSnapshot): SoundCue[] {
  if (state.pendingSounds.length === 0) return [];
  const cues = state.pendingSounds.slice();
  state.pendingSounds.length = 0;
  return cues;
}

export function setPoseWithTransition(
  state: FollowerSnapshot,
  nextPose: PetPose,
  timer: number,
  duration = 0.18,
  ease: 'back' | 'cubic' = 'cubic',
): void {
  if (state.pose !== nextPose) {
    state.transitionFromPose = state.pose;
    state.transitionFromTime = state.time;
    state.transitionTime = 0;
    state.transitionDuration = Math.max(0.12, Math.min(0.26, duration));
    state.transitionEase = ease;
    state.poseElapsed = 0;
  }
  state.pose = nextPose;
  state.poseTimer = timer;
}

export function createFollowerSnapshot(
  startX = 280,
  startY = 220,
  sleepAfterSec = 10,
): FollowerSnapshot {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    prevVx: 0,
    prevVy: 0,
    targetX: startX + 16,
    targetY: startY - 8,
    facing: 1,
    pivotFacing: 1,
    pose: 'idle',
    poseTimer: 0,
    poseElapsed: 0,
    transitionFromPose: null,
    transitionFromTime: 0,
    transitionTime: 1,
    transitionDuration: 0.18,
    transitionEase: 'cubic',
    pendingDizzy: false,
    pendingSleepAfterYawn: false,
    pendingShakeAfterDizzy: false,
    idleTime: 0,
    sleepAfterSec,
    rollSpin: 0,
    rollVelocity: 0,
    speechText: null,
    speechTimer: 0,
    volumeBarTimer: 0,
    volumeLevel: 0.45,
    nextPawLeft: true,
    shakeScore: 0,
    gentleScore: 0,
    lastDirX: 0,
    lastDirTime: 0,
    directionFlips: [],
    petCombo: 0,
    lastPetTime: -99,
    isDragging: false,
    isPointerDown: false,
    dragAnchor: null,
    hotspotX: startX + 16,
    hotspotY: startY - 8,
    pounceStart: null,
    pounceTarget: null,
    pounceProgress: 0,
    pounceLaunched: false,
    fileJiggle: 0,
    squashVel: 0,
    squash: 0,
    headLookX: 0,
    headLookY: 0,
    tailLag: 0,
    tailChain: [0, 0, 0, 0],
    tailChainVel: [0, 0, 0, 0],
    accessorySway: 0,
    accessoryVel: 0,
    accessoryLift: 0,
    accessoryLiftVel: 0,
    earLag: 0,
    earTwitchTimer: 2.8,
    earTwitchL: 0,
    earTwitchR: 0,
    blinkTimer: 2.3,
    blinkPhase: 0,
    doubleBlinkPending: false,
    sleepZTimer: 0,
    microIdleTimer: 6.8,
    microIdleCooldown: 0,
    hoverContext: { kind: 'none', stillTime: 0 },
    lastStepIndex: -1,
    lastDigIndex: -1,
    lastHopIndex: -1,
    lastPurrWaveIndex: -1,
    lastDustTime: -99,
    shakeProgress: 0,
    pendingSounds: [],
    particles: createParticlePool(),
    nextParticleId: 1,
    time: 0,
    chaseTimer: 0,
    toy: {
      active: false,
      kind: 'yarn',
      x: startX + 120,
      y: startY,
      vx: 0,
      vy: 0,
      radius: 17,
      rotation: 0,
      vRot: 0,
      dragging: false,
    },
  };
}

/**
 * Zero-GC pooled particle emitter: reuses inactive slots (or oldest slot).
 */
export function emitParticle(
  state: FollowerSnapshot,
  kind: ParticleKind,
  x: number,
  y: number,
  count = 1,
): void {
  const pool = state.particles;
  for (let i = 0; i < count; i++) {
    let slot: Particle | null = null;
    let oldest = pool[0];
    for (let j = 0; j < pool.length; j++) {
      const p = pool[j];
      if (!p.active) {
        slot = p;
        break;
      }
      if (p.age > oldest.age) oldest = p;
    }
    const p = slot ?? oldest;
    p.active = true;
    p.id = state.nextParticleId++;
    p.kind = kind;
    p.age = 0;

    if (kind === 'heart') {
      p.x = x + (Math.random() - 0.5) * 32;
      p.y = y - 44 + (Math.random() - 0.5) * 10;
      p.vx = (Math.random() - 0.5) * 24;
      p.vy = -38 - Math.random() * 20;
      p.life = 1.15 + Math.random() * 0.3;
      p.size = 8.5 + Math.random() * 3.5;
      p.rotation = (Math.random() - 0.5) * 0.35;
      p.vRot = (Math.random() - 0.5) * 0.7;
      p.color = '#E55A7A';
    } else if (kind === 'star') {
      p.x = x + Math.cos((i / Math.max(1, count)) * Math.PI * 2) * 18;
      p.y = y - 54;
      p.vx = (Math.random() - 0.5) * 16;
      p.vy = -14 - Math.random() * 14;
      p.life = 0.9 + Math.random() * 0.25;
      p.size = 6.5 + Math.random() * 3;
      p.rotation = Math.random() * Math.PI;
      p.vRot = 3.4;
      p.color = '#F59E0B';
    } else if (kind === 'zzz') {
      const step = i % 3;
      p.x = x + 14 + step * 7;
      p.y = y - 34 - step * 8;
      p.vx = 11;
      p.vy = -20;
      p.life = 1.85 + step * 0.2;
      p.size = 11 + step * 2.5;
      p.rotation = 0.08;
      p.vRot = -0.05;
      p.color = '#525866';
    } else if (kind === 'ripple') {
      p.x = x;
      p.y = y;
      p.vx = 0;
      p.vy = 0;
      p.life = 0.4;
      p.size = 5;
      p.rotation = 0;
      p.vRot = 0;
      p.color = '#1D6FD6';
    } else if (kind === 'dust') {
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y - 2 + Math.random() * 4;
      p.vx = -state.facing * (18 + Math.random() * 28) + (Math.random() - 0.5) * 18;
      p.vy = -8 - Math.random() * 18;
      p.life = 0.48 + Math.random() * 0.2;
      p.size = 4.2 + Math.random() * 3.8;
      p.rotation = 0;
      p.vRot = 0;
      p.color = '#C5CBD6';
    } else if (kind === 'speedLine') {
      p.x = x - state.facing * (14 + Math.random() * 16);
      p.y = y - 10 - Math.random() * 28;
      p.vx = -state.facing * (110 + Math.random() * 60);
      p.vy = (Math.random() - 0.5) * 10;
      p.life = 0.22 + Math.random() * 0.08;
      p.size = 12 + Math.random() * 10;
      p.rotation = 0;
      p.vRot = 0;
      p.color = '#9AA3B2';
    } else {
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y - 22 + (Math.random() - 0.5) * 16;
      p.vx = (Math.random() - 0.5) * 88;
      p.vy = -42 - Math.random() * 64;
      p.life = 0.46 + Math.random() * 0.22;
      p.size = 3.8 + Math.random() * 2.6;
      p.rotation = Math.random() * Math.PI;
      p.vRot = 4.5;
      p.color = '#1D6FD6';
    }
  }
}

export interface PointerMoveEventResult {
  triggeredPurr: boolean;
  triggeredDizzy: boolean;
  wokeUp: boolean;
}

export function handlePointerMove(
  state: FollowerSnapshot,
  x: number,
  y: number,
  nowSec: number,
): PointerMoveEventResult {
  const dx = x - state.targetX;
  const dy = y - state.targetY;
  const dist = Math.hypot(dx, dy);

  state.targetX = x;
  state.targetY = y;
  state.hotspotX = x;
  state.hotspotY = y;

  const result: PointerMoveEventResult = {
    triggeredPurr: false,
    triggeredDizzy: false,
    wokeUp: false,
  };

  if (dist > 1.2) {
    state.hoverContext.stillTime = 0;
    if (state.pose === 'sleep') {
      state.pendingSleepAfterYawn = false;
      setPoseWithTransition(state, 'wake', 0.55, 0.16, 'back');
      state.squashVel -= 2.6;
      state.accessoryLiftVel += 4.2;
      result.wokeUp = true;
    } else if (state.pose === 'peek' || state.pose === 'curiousTilt') {
      if (Math.hypot(x - state.x, y - state.y) > 95) {
        state.poseTimer = 0;
      }
    }
    state.idleTime = 0;
  }

  // Shake detection (gentle stroke = purr, fast shake = spin & dizzy)
  if (Math.abs(dx) > 4.5 && !state.isDragging) {
    const dir = dx > 0 ? 1 : -1;
    if (state.lastDirX !== 0 && dir !== state.lastDirX) {
      state.directionFlips.push(nowSec);
      state.directionFlips = state.directionFlips.filter((t) => nowSec - t <= 0.85);
      const flipCount = state.directionFlips.length;

      if (flipCount >= 7 && Math.abs(dx) > 11 && state.pose !== 'dizzy' && !state.pendingDizzy) {
        triggerDizzy(state, true);
        state.directionFlips = [];
        result.triggeredDizzy = true;
      } else if (
        flipCount >= 3 &&
        flipCount < 7 &&
        Math.hypot(x - state.x, y - state.y) < 115 &&
        state.pose !== 'dizzy' &&
        state.pose !== 'purr' &&
        !state.pendingDizzy
      ) {
        triggerPurr(state);
        result.triggeredPurr = true;
      }
    }
    state.lastDirX = dir;
    state.lastDirTime = nowSec;
  }

  return result;
}

export function triggerTap(
  state: FollowerSnapshot,
  mode: boolean | 'leftPaw' | 'rightPaw' | 'bothPaws' = false,
): void {
  state.idleTime = 0;
  state.isPointerDown = true;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;

  let nextPose: PetPose;
  if (mode === 'leftPaw' || mode === 'rightPaw' || mode === 'bothPaws') {
    nextPose = mode;
  } else if (mode === true) {
    nextPose = 'bothPaws';
  } else {
    nextPose = state.nextPawLeft ? 'leftPaw' : 'rightPaw';
    state.nextPawLeft = !state.nextPawLeft;
  }

  setPoseWithTransition(
    state,
    nextPose,
    nextPose === 'bothPaws' ? 0.62 : 0.38,
    0.13,
    'back',
  );
  state.squashVel -= nextPose === 'bothPaws' ? 4.4 : 2.3;
  state.accessoryLiftVel += nextPose === 'bothPaws' ? 5.5 : 2.2;
  emitParticle(state, 'ripple', state.hotspotX, state.hotspotY, 1);
  if (nextPose === 'bothPaws') {
    emitParticle(state, 'spark', state.x, state.y, 4);
    emitParticle(state, 'dust', state.x, state.y, 3);
    queueSound(state, 'hopLaunch');
  }
}

export function triggerScroll(state: FollowerSnapshot, deltaY: number): void {
  state.idleTime = 0;
  state.pendingSleepAfterYawn = false;
  if (state.pose === 'dizzy' || state.pendingDizzy) return;
  const clamped = Math.max(-180, Math.min(180, deltaY));
  setPoseWithTransition(state, 'roll', Math.max(state.poseTimer, 0.66), 0.14, 'cubic');
  state.rollVelocity = (clamped >= 0 ? 1 : -1) * Math.max(8.5, Math.min(18, Math.abs(clamped) * 0.14));
  state.squashVel += 1.8;
  emitParticle(state, 'speedLine', state.x, state.y, 2);
}

export function triggerPurr(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;

  // Petting combo rewards joyful double hop!
  if (state.time - state.lastPetTime < 3.4) {
    state.petCombo += 1;
  } else {
    state.petCombo = 1;
  }
  state.lastPetTime = state.time;

  if (state.petCombo >= 3) {
    state.petCombo = 0;
    triggerHappyHop(state);
    return;
  }

  setPoseWithTransition(state, 'purr', 1.9, 0.2, 'cubic');
  state.squashVel += 1.4;
  emitParticle(state, 'heart', state.x, state.y, 3);
}

export function triggerDizzy(state: FollowerSnapshot, withSpinArc = true): void {
  state.idleTime = 0;
  state.pendingSleepAfterYawn = false;
  if (withSpinArc) {
    setPoseWithTransition(state, 'roll', 0.42, 0.12, 'cubic');
    state.rollVelocity = 19 * state.facing;
    state.pendingDizzy = true;
    state.pendingShakeAfterDizzy = true;
    state.squashVel -= 3.2;
    emitParticle(state, 'speedLine', state.x, state.y, 3);
  } else {
    state.pendingDizzy = false;
    state.pendingShakeAfterDizzy = true;
    setPoseWithTransition(state, 'dizzy', 2.4, 0.18, 'cubic');
    state.squashVel += 4.6;
    emitParticle(state, 'star', state.x, state.y, 3);
    emitParticle(state, 'dust', state.x, state.y, 3);
  }
}

export function triggerSleep(state: FollowerSnapshot): void {
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'sleep', 9999, 0.24, 'cubic');
  state.idleTime = state.sleepAfterSec + 1;
  state.vx = 0;
  state.vy = 0;
  state.sleepZTimer = 0.9;
  emitParticle(state, 'zzz', state.x, state.y, 2);
}

export function triggerTalk(
  state: FollowerSnapshot,
  species: SpeciesId,
  customPhrase?: string,
  showVolumeBar?: number,
): string {
  state.idleTime = 0;
  state.pendingSleepAfterYawn = false;
  const phrases = SPECIES_SPEECH[species];
  const text =
    customPhrase ?? phrases[Math.floor(Math.random() * phrases.length) % phrases.length];
  state.speechText = text;
  state.speechTimer = 1.8;
  if (typeof showVolumeBar === 'number') {
    state.volumeLevel = Math.max(0, Math.min(1, showVolumeBar));
    state.volumeBarTimer = 1.9;
  }
  if (state.pose !== 'dizzy' && state.pose !== 'roll' && !state.pendingDizzy) {
    setPoseWithTransition(state, 'talk', 0.98, 0.14, 'back');
  }
  state.squashVel -= 2.4;
  state.accessoryLiftVel += 2.6;
  emitParticle(state, 'spark', state.x, state.y - 12, 2);
  return text;
}

// ─── 10 NEW EXPRESSIVE POSE TRIGGERS ──────────────────────────────────────

export function triggerPeek(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'peek', 2.4, 0.22, 'cubic');
}

export function triggerPounce(
  state: FollowerSnapshot,
  targetX?: number,
  targetY?: number,
): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  const tx = targetX ?? state.x + state.facing * 120;
  const ty = targetY ?? state.y;
  state.pounceStart = { x: state.x, y: state.y };
  state.pounceTarget = { x: tx, y: ty };
  state.targetX = tx + 16;
  state.targetY = ty - 8;
  state.hotspotX = state.targetX;
  state.hotspotY = state.targetY;
  state.pounceProgress = 0;
  state.pounceLaunched = false;
  if (Math.abs(tx - state.x) > 8) {
    state.facing = tx >= state.x ? 1 : -1;
  }
  setPoseWithTransition(state, 'pounce', 1.25, 0.15, 'cubic');
  state.squashVel += 2.8; // crouch squash anticipation
  queueSound(state, 'pounce');
}

export function triggerGroom(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'groom', 2.2, 0.22, 'cubic');
}

export function triggerSniff(state: FollowerSnapshot, jiggleFile = false): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'sniff', 1.4, 0.18, 'cubic');
  if (jiggleFile) state.fileJiggle = Math.max(state.fileJiggle, 0.45);
  queueSound(state, 'sniff');
}

export function triggerYawn(state: FollowerSnapshot, sleepAfter = false): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = sleepAfter;
  setPoseWithTransition(state, 'yawn', 2.0, 0.22, 'cubic');
  queueSound(state, 'yawn');
}

export function triggerHappyHop(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'happyHop', 1.45, 0.14, 'back');
  state.squashVel -= 4.2;
  state.accessoryLiftVel += 6.2;
  emitParticle(state, 'spark', state.x, state.y - 24, 5);
  emitParticle(state, 'heart', state.x, state.y, 2);
  queueSound(state, 'happyChime');
}

export function triggerShakeOff(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  state.shakeProgress = 0;
  setPoseWithTransition(state, 'shakeOff', 0.95, 0.12, 'cubic');
  emitParticle(state, 'dust', state.x, state.y, 4);
  emitParticle(state, 'spark', state.x, state.y - 16, 3);
  queueSound(state, 'shakeOff');
}

export function triggerWave(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'wave', 1.65, 0.18, 'back');
  state.squashVel -= 1.8;
  emitParticle(state, 'spark', state.x + 12 * state.facing, state.y - 34, 3);
  queueSound(state, 'wave');
}

export function triggerCuriousTilt(state: FollowerSnapshot): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'curiousTilt', 1.85, 0.2, 'cubic');
  queueSound(state, 'curious');
}

export function triggerDigTap(state: FollowerSnapshot, jiggleFile = true): void {
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
  setPoseWithTransition(state, 'digTap', 1.25, 0.13, 'back');
  if (jiggleFile) state.fileJiggle = 1.0;
  state.squashVel -= 2.0;
  emitParticle(state, 'spark', state.x + 22 * state.facing, state.y - 4, 4);
  emitParticle(state, 'dust', state.x + 14 * state.facing, state.y, 3);
  queueSound(state, 'digTap');
}

export function spawnToy(
  state: FollowerSnapshot,
  kind: ToyKind,
  bounds: FollowerBounds,
): void {
  const toy = state.toy;
  toy.active = true;
  toy.kind = kind;
  toy.dragging = false;
  toy.radius = kind === 'asyk' ? 16 : 18;
  toy.x = Math.max(toy.radius + 20, Math.min(bounds.width - toy.radius - 20, state.x + 26 * state.facing));
  toy.y = Math.max(toy.radius + 20, Math.min(bounds.height - toy.radius - 20, state.y - 26));
  toy.vx = state.facing * (270 + Math.random() * 120);
  toy.vy = -255 - Math.random() * 80;
  toy.vRot = state.facing * 9;
  state.chaseTimer = 3.2;
  state.idleTime = 0;
  state.pendingDizzy = false;
  state.pendingSleepAfterYawn = false;
}

export function clearToy(state: FollowerSnapshot): void {
  state.toy.active = false;
  state.toy.dragging = false;
  state.chaseTimer = 0;
  state.pounceStart = null;
  state.pounceTarget = null;
}

function stepSecondarySprings(state: FollowerSnapshot, dt: number): void {
  // 2× sub-stepped spring integration for rock-solid stability at any refresh rate (60–120Hz)
  const sub = 2;
  const h = dt / sub;
  const accelX = (state.vx - state.prevVx) / Math.max(0.001, dt);
  const clampedAccelX = Math.max(-1800, Math.min(1800, accelX));

  for (let s = 0; s < sub; s++) {
    // 1. Volume-conserving squash & stretch damped oscillator
    state.squashVel += (-state.squash * 125 - state.squashVel * 11.5) * h;
    state.squash = Math.max(-0.55, Math.min(0.55, state.squash + state.squashVel * h));

    // 2. Smooth pivot facing turn-around arc (-1..1)
    const pivotForce = (state.facing - state.pivotFacing) * 16;
    state.pivotFacing += pivotForce * h;
    state.pivotFacing = Math.max(-1, Math.min(1, state.pivotFacing));

    // 3. Delayed head tracking gaze (eyes look first, head follows softly)
    const desiredLookX = Math.max(-1, Math.min(1, ((state.targetX - state.x) / 90) * state.facing));
    const desiredLookY = Math.max(-1, Math.min(1, (state.targetY - state.y) / 90));
    state.headLookX += (desiredLookX - state.headLookX) * Math.min(1, h * 5.2);
    state.headLookY += (desiredLookY - state.headLookY) * Math.min(1, h * 5.2);

    // 4. Multi-segment spring-linked tail chain (4 segments -> 5 bone nodes)
    const baseVelDrive = -state.vx * 0.00075 * state.facing - clampedAccelX * 0.00018 * state.facing;
    let parentAngle = baseVelDrive + Math.sin(state.time * 2.3) * 0.08;
    if (state.pose === 'sleep') parentAngle = 0.14;
    if (state.pose === 'shakeOff') parentAngle = Math.sin(state.time * 36 - 0.8) * 0.48;

    for (let i = 0; i < 4; i++) {
      const stiffness = 92 - i * 14;
      const damping = 9.5 - i * 1.1;
      const target = parentAngle * (1 + i * 0.18) + (state.pose === 'happyHop' ? Math.sin(state.time * 12 - i * 0.7) * 0.12 : 0);
      const force = (target - state.tailChain[i]) * stiffness - state.tailChainVel[i] * damping;
      state.tailChainVel[i] += force * h;
      state.tailChain[i] = Math.max(-0.65, Math.min(0.65, state.tailChain[i] + state.tailChainVel[i] * h));
      parentAngle = state.tailChain[i];
    }

    // 5. Accessory spring pendulum (tumar charm, scarf tail flutter, taqiya tilt, bell)
    const targetAcc = Math.max(
      -0.62,
      Math.min(0.62, -state.vx * 0.00095 * state.facing - clampedAccelX * 0.00014 * state.facing),
    );
    state.accessoryVel += ((targetAcc - state.accessorySway) * 86 - state.accessoryVel * 7.2) * h;
    state.accessorySway = Math.max(-0.7, Math.min(0.7, state.accessorySway + state.accessoryVel * h));

    const targetLift = Math.max(-3, Math.min(5, -state.vy * 0.008));
    state.accessoryLiftVel += ((targetLift - state.accessoryLift) * 105 - state.accessoryLiftVel * 9.5) * h;
    state.accessoryLift = Math.max(-3.5, Math.min(5.5, state.accessoryLift + state.accessoryLiftVel * h));
  }
}

/**
 * Pure clamped-timestep physics step (no DOM, safe for node:test).
 */
export function stepFollower(
  state: FollowerSnapshot,
  rawDt: number,
  smoothness: number,
  bounds?: FollowerBounds,
): void {
  const dt = Math.max(0.0001, Math.min(rawDt, 0.05));
  state.time += dt;
  state.poseElapsed += dt;
  state.prevVx = state.vx;
  state.prevVy = state.vy;

  // Cross-fade transition timer
  if (state.transitionFromPose && state.transitionTime < state.transitionDuration) {
    state.transitionTime = Math.min(state.transitionDuration, state.transitionTime + dt);
    if (state.transitionTime >= state.transitionDuration) {
      state.transitionFromPose = null;
    }
  }

  // File jiggle decay
  if (state.fileJiggle > 0) {
    state.fileJiggle = Math.max(0, state.fileJiggle - dt * 2.8);
  }

  // Prune old shake flip timestamps
  if (state.directionFlips.length > 0 && state.time - state.lastDirTime > 1.0) {
    state.directionFlips = [];
  }

  // Follow responsiveness (smoothness 0.08..0.38 maps to responsiveness)
  const responsiveness = 4.6 + smoothness * 20;

  let desiredX = state.targetX - 16;
  let desiredY = state.targetY + 8;

  // Pounce parabolic leap trajectory!
  if (state.pose === 'pounce' && state.pounceStart && state.pounceTarget) {
    state.pounceProgress = Math.min(1, state.poseElapsed / 1.25);
    if (state.pounceProgress < 0.44) {
      // Crouch & butt wiggle anticipation in place
      state.vx *= 0.8;
      state.vy *= 0.8;
    } else if (state.pounceProgress < 0.8) {
      if (!state.pounceLaunched) {
        state.pounceLaunched = true;
        state.squashVel -= 4.8;
        state.accessoryLiftVel += 6;
        emitParticle(state, 'dust', state.x, state.y, 4);
        emitParticle(state, 'speedLine', state.x, state.y, 3);
        queueSound(state, 'hopLaunch');
      }
      const l = (state.pounceProgress - 0.44) / 0.36;
      const nextX = state.pounceStart.x + (state.pounceTarget.x - state.pounceStart.x) * l;
      const nextY = state.pounceStart.y + (state.pounceTarget.y - state.pounceStart.y) * l;
      state.vx = (nextX - state.x) / dt;
      state.vy = (nextY - state.y) / dt;
      state.x = nextX;
      state.y = nextY;
    } else {
      if (state.pounceLaunched) {
        state.pounceLaunched = false;
        state.squashVel += 4.6;
        emitParticle(state, 'dust', state.x, state.y, 5);
        queueSound(state, 'hopLand');
      }
      state.vx *= Math.pow(0.02, dt);
      state.vy *= Math.pow(0.02, dt);
      if (state.pounceProgress >= 0.99) {
        state.pounceStart = null;
        state.pounceTarget = null;
      }
    }
  } else {
    if (state.isDragging && state.dragAnchor) {
      desiredX = state.dragAnchor.x;
      desiredY = state.dragAnchor.y;
    } else if (
      state.toy.active &&
      !state.toy.dragging &&
      state.chaseTimer > 0 &&
      state.idleTime > 0.2 &&
      !state.isDragging
    ) {
      state.chaseTimer = Math.max(0, state.chaseTimer - dt);
      desiredX = state.toy.x;
      desiredY = state.toy.y + 8;

      // Launch playful pounce when chasing a toy that's a nice leap away!
      const toyDist = Math.hypot(state.toy.x - state.x, state.toy.y - state.y);
      if (toyDist > 125 && toyDist < 310 && state.pose !== 'pounce' && state.poseTimer <= 0) {
        triggerPounce(state, state.toy.x, state.toy.y + 8);
      }
    }

    if (
      state.pose === 'sleep' ||
      state.pose === 'dizzy' ||
      state.pose === 'groom' ||
      state.pose === 'yawn' ||
      state.pose === 'shakeOff'
    ) {
      state.vx *= Math.pow(0.01, dt);
      state.vy *= Math.pow(0.01, dt);
      if (Math.hypot(state.vx, state.vy) < 1) {
        state.vx = 0;
        state.vy = 0;
      }
    } else {
      const dx = desiredX - state.x;
      const dy = desiredY - state.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 1.2) {
        state.x = desiredX;
        state.y = desiredY;
        state.vx *= Math.pow(0.005, dt);
        state.vy *= Math.pow(0.005, dt);
        if (Math.hypot(state.vx, state.vy) < 2) {
          state.vx = 0;
          state.vy = 0;
        }
      } else {
        const effectiveResp = state.isDragging && state.dragAnchor ? 22 : responsiveness;
        const alpha = 1 - Math.exp(-effectiveResp * dt);
        const maxStep = (state.isDragging ? 1800 : 1080) * dt;
        let stepX = dx * alpha;
        let stepY = dy * alpha;
        const stepLen = Math.hypot(stepX, stepY);
        if (stepLen > maxStep) {
          stepX = (stepX / stepLen) * maxStep;
          stepY = (stepY / stepLen) * maxStep;
        }
        state.vx = stepX / dt;
        state.vy = stepY / dt;
        state.x += stepX;
        state.y += stepY;
      }
    }
  }

  // Clamp cleanly inside playground bounds so pet never clips off-screen
  if (bounds && bounds.width > 120 && bounds.height > 80) {
    state.x = Math.max(52, Math.min(bounds.width - 52, state.x));
    state.y = Math.max(58, Math.min(bounds.height - 16, state.y));
  }

  const speed = Math.hypot(state.vx, state.vy);

  // Facing flip hysteresis — character NEVER walks backward!
  if (state.pose !== 'sleep' && state.pose !== 'dizzy') {
    if (state.vx > 24 && state.facing !== 1) {
      state.facing = 1;
    } else if (state.vx < -24 && state.facing !== -1) {
      state.facing = -1;
    }
  }

  // Fast stop dust puff!
  const prevSpeed = Math.hypot(state.prevVx, state.prevVy);
  if (prevSpeed > 260 && speed < 140 && state.time - state.lastDustTime > 0.32) {
    state.lastDustTime = state.time;
    emitParticle(state, 'dust', state.x + state.facing * 12, state.y, 3);
    state.squashVel += 2.2;
  }

  // Sub-stepped secondary springs (tail chain, accessory pendulum, squash, gaze)
  stepSecondarySprings(state, dt);

  // Velocity tail/ear lag scalars
  const targetTailLag = Math.max(-0.65, Math.min(0.65, -state.vx * 0.00085 * state.facing));
  const targetEarLag = Math.max(-0.5, Math.min(0.5, -state.vx * 0.00065 * state.facing));
  state.tailLag += (targetTailLag - state.tailLag) * Math.min(1, dt * 8);
  state.earLag += (targetEarLag - state.earLag) * Math.min(1, dt * 10);

  // Independent idle ear twitches
  state.earTwitchTimer -= dt;
  if (state.earTwitchTimer <= 0) {
    if (Math.random() < 0.5) state.earTwitchL = -0.28;
    else state.earTwitchR = 0.28;
    state.earTwitchTimer = 2.4 + Math.random() * 3.8;
  }
  state.earTwitchL *= Math.pow(0.001, dt);
  state.earTwitchR *= Math.pow(0.001, dt);

  // Roll spin physics
  if (state.pose === 'roll') {
    state.rollSpin += state.rollVelocity * dt;
    state.rollVelocity *= Math.pow(0.32, dt);
  } else {
    state.rollVelocity *= 0.8;
    state.rollSpin *= Math.pow(0.05, dt);
  }

  // Natural blinking with occasional double-blinks
  state.blinkTimer -= dt;
  if (state.blinkTimer <= 0) {
    state.blinkPhase = 0.13;
    if (state.doubleBlinkPending) {
      state.doubleBlinkPending = false;
      state.blinkTimer = 3.2 + Math.random() * 3.2;
    } else if (Math.random() < 0.26) {
      state.doubleBlinkPending = true;
      state.blinkTimer = 0.22;
    } else {
      state.blinkTimer = 2.6 + Math.random() * 3.0;
    }
  }
  if (state.blinkPhase > 0) {
    state.blinkPhase = Math.max(0, state.blinkPhase - dt);
  }

  // Speech bubble & vertical volume pill bar timers
  if (state.speechTimer > 0) {
    state.speechTimer = Math.max(0, state.speechTimer - dt);
    if (state.speechTimer === 0) state.speechText = null;
  }
  if (state.volumeBarTimer > 0) {
    state.volumeBarTimer = Math.max(0, state.volumeBarTimer - dt);
  }

  // Keyframe-synced audio & VFX pulses
  if (state.pose === 'walk' || state.pose === 'run') {
    const rate = state.pose === 'run' ? 16.5 : 10.5;
    const stepIdx = Math.floor((state.time * rate) / Math.PI);
    if (stepIdx !== state.lastStepIndex) {
      state.lastStepIndex = stepIdx;
      queueSound(state, 'footstep');
      if (state.pose === 'run') {
        emitParticle(state, 'dust', state.x - state.facing * 8, state.y, 1);
        emitParticle(state, 'speedLine', state.x, state.y, 1);
      }
    }
  } else if (state.pose === 'digTap') {
    const digIdx = Math.floor((state.time * 19) / Math.PI);
    if (digIdx !== state.lastDigIndex) {
      state.lastDigIndex = digIdx;
      queueSound(state, 'digTap');
      state.fileJiggle = Math.min(1, state.fileJiggle + 0.55);
      emitParticle(state, 'spark', state.x + 20 * state.facing, state.y - 2, 2);
    }
  } else if (state.pose === 'happyHop') {
    const hopIdx = Math.floor(state.time * 2.4);
    if (hopIdx !== state.lastHopIndex) {
      state.lastHopIndex = hopIdx;
      queueSound(state, 'hopLaunch');
      emitParticle(state, 'dust', state.x, state.y, 2);
    }
  } else if (state.pose === 'purr') {
    const waveIdx = Math.floor(state.time * 1.4);
    if (waveIdx !== state.lastPurrWaveIndex) {
      state.lastPurrWaveIndex = waveIdx;
      queueSound(state, 'purrPulse');
    }
  }

  // State machine timer transitions & chained organic follow-ups
  if (state.poseTimer > 0 && state.pose !== 'sleep') {
    state.poseTimer = Math.max(0, state.poseTimer - dt);
    if (state.pose === 'purr' && Math.random() < dt * 2.2) {
      emitParticle(state, 'heart', state.x, state.y, 1);
    }
    if (state.pose === 'shakeOff') {
      state.shakeProgress = Math.min(1, 1 - state.poseTimer / 0.95);
    }
    if (state.poseTimer === 0) {
      if (state.pendingDizzy) {
        state.pendingDizzy = false;
        setPoseWithTransition(state, 'dizzy', 2.4, 0.18, 'cubic');
        state.squashVel += 4.4;
        emitParticle(state, 'star', state.x, state.y, 3);
        emitParticle(state, 'dust', state.x, state.y, 3);
      } else if (state.pendingShakeAfterDizzy && state.pose === 'dizzy') {
        state.pendingShakeAfterDizzy = false;
        triggerShakeOff(state);
      } else if (state.pendingSleepAfterYawn && state.pose === 'yawn') {
        state.pendingSleepAfterYawn = false;
        triggerSleep(state);
      } else if (state.pose === 'wake') {
        triggerYawn(state, false);
      } else if (state.pose === 'stretch') {
        triggerYawn(state, state.idleTime >= state.sleepAfterSec - 1.5);
      }
    }
  }

  if (state.microIdleCooldown > 0) {
    state.microIdleCooldown = Math.max(0, state.microIdleCooldown - dt);
  }

  if (state.isDragging) {
    if (state.pose !== 'drag') {
      setPoseWithTransition(state, 'drag', 0, 0.12, 'cubic');
    }
    state.idleTime = 0;
  } else if (state.pose === 'sleep') {
    state.sleepZTimer -= dt;
    if (state.sleepZTimer <= 0) {
      state.sleepZTimer = 1.05;
      emitParticle(state, 'zzz', state.x, state.y, 1);
    }
  } else if (state.poseTimer <= 0) {
    if (speed > 280) {
      setPoseWithTransition(state, 'run', 0, 0.14, 'cubic');
      state.idleTime = 0;
    } else if (speed > 28) {
      setPoseWithTransition(state, 'walk', 0, 0.16, 'cubic');
      state.idleTime = 0;
    } else {
      state.idleTime += dt;
      state.hoverContext.stillTime += dt;

      if (state.idleTime >= state.sleepAfterSec) {
        triggerYawn(state, true);
      } else if (
        state.hoverContext.kind === 'pet' &&
        state.hoverContext.stillTime > 1.8 &&
        state.microIdleCooldown <= 0
      ) {
        state.microIdleCooldown = 7.5;
        triggerCuriousTilt(state);
      } else if (
        state.hoverContext.kind === 'file' &&
        state.hoverContext.stillTime > 1.4 &&
        state.microIdleCooldown <= 0
      ) {
        state.microIdleCooldown = 6.5;
        triggerSniff(state, true);
      } else if (
        (state.hoverContext.kind === 'edge' || state.hoverContext.kind === 'scroll') &&
        state.hoverContext.stillTime > 1.6 &&
        state.microIdleCooldown <= 0
      ) {
        state.microIdleCooldown = 8.0;
        triggerPeek(state);
      } else if (state.idleTime >= state.microIdleTimer && state.idleTime < state.sleepAfterSec - 2.6) {
        state.microIdleTimer = state.idleTime + 6.5 + Math.random() * 3.5;
        const pick = Math.random();
        if (pick < 0.4) triggerGroom(state);
        else if (pick < 0.72) triggerSniff(state, false);
        else triggerCuriousTilt(state);
      } else if (state.idleTime >= 2.2) {
        if (state.pose !== 'sit') {
          setPoseWithTransition(state, 'sit', 0, 0.22, 'cubic');
        }
      } else if (state.pose !== 'idle') {
        setPoseWithTransition(state, 'idle', 0, 0.2, 'cubic');
      }
    }
  }

  // Update throwable toy physics
  if (state.toy.active && !state.toy.dragging && bounds) {
    const toy = state.toy;
    const gravity = 640;
    toy.vy += gravity * dt;
    toy.x += toy.vx * dt;
    toy.y += toy.vy * dt;
    toy.rotation += toy.vRot * dt;

    const floorY = Math.max(toy.radius + 10, bounds.height - toy.radius - 18);
    if (toy.y > floorY) {
      toy.y = floorY;
      if (Math.abs(toy.vy) > 45) {
        toy.vy = -toy.vy * 0.62;
        toy.vRot = toy.vx * 0.045;
      } else {
        toy.vy = 0;
      }
      toy.vx *= Math.pow(0.4, dt);
      toy.vRot *= Math.pow(0.4, dt);
    }
    if (toy.x < toy.radius + 14) {
      toy.x = toy.radius + 14;
      toy.vx = Math.abs(toy.vx) * 0.72;
      toy.vRot = Math.abs(toy.vRot) * 0.8;
    } else if (toy.x > bounds.width - toy.radius - 14) {
      toy.x = bounds.width - toy.radius - 14;
      toy.vx = -Math.abs(toy.vx) * 0.72;
      toy.vRot = -Math.abs(toy.vRot) * 0.8;
    }
    if (toy.y < toy.radius + 14) {
      toy.y = toy.radius + 14;
      toy.vy = Math.abs(toy.vy) * 0.6;
    }

    // Playful bat when the pet bumps into the toy!
    const tdx = toy.x - state.x;
    const tdy = toy.y - (state.y - 16);
    const tdist = Math.hypot(tdx, tdy);
    if (tdist < toy.radius + 28 && (speed > 55 || state.chaseTimer > 0)) {
      const nx = tdist > 0.01 ? tdx / tdist : state.facing;
      toy.vx += nx * 185 + state.vx * 0.35;
      toy.vy = Math.min(toy.vy, -180);
      toy.vRot = nx * 10;
      emitParticle(state, 'spark', toy.x, toy.y, 2);
      state.squashVel -= 1.8;
      queueSound(state, 'toyBounce');
    }
  }

  // Update pooled zero-GC floating particles
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.life) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vRot * dt;
    if (p.kind === 'ripple') {
      p.size += dt * 46;
    } else if (p.kind === 'spark') {
      p.vy += 200 * dt;
    } else if (p.kind === 'dust') {
      p.vx *= Math.pow(0.25, dt);
      p.size += dt * 6;
    }
  }
}

export function getActivePoseLabel(pose: PetPose, labels: Record<PetPose, string>): string {
  return labels[pose] ?? pose;
}
