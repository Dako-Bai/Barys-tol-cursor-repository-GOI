export type SpeciesId =
  | 'barys'
  | 'qulyn'
  | 'bota'
  | 'buzau'
  | 'qozy'
  | 'laq'
  | 'cat';

export type CoatPattern =
  | 'solid'
  | 'rosettes'
  | 'stripes'
  | 'spots'
  | 'tuxedo'
  | 'woolly';

export type AccessoryId =
  | 'none'
  | 'taqiya'
  | 'tumar'
  | 'scarf'
  | 'bell'
  | 'bowtie'
  | 'santa';

export type PetPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'loading'
  | 'sleep'
  | 'wake'
  | 'stretch'
  | 'leftPaw'
  | 'rightPaw'
  | 'bothPaws'
  | 'drag'
  | 'roll'
  | 'dizzy'
  | 'talk'
  | 'purr'
  | 'peek'
  | 'pounce'
  | 'groom'
  | 'sniff'
  | 'yawn'
  | 'happyHop'
  | 'shakeOff'
  | 'wave'
  | 'curiousTilt'
  | 'digTap';

export type Language = 'kk' | 'en';

export type ToyKind = 'yarn' | 'asyk';

export type SoundCue =
  | 'footstep'
  | 'hopLaunch'
  | 'hopLand'
  | 'happyChime'
  | 'digTap'
  | 'pounce'
  | 'yawn'
  | 'shakeOff'
  | 'sniff'
  | 'wave'
  | 'curious'
  | 'purrPulse'
  | 'toyBounce';

export interface SoundReactionPrefs {
  tap: boolean;
  purr: boolean;
  dizzy: boolean;
  sleep: boolean;
  voice: boolean;
  roll: boolean;
  toy: boolean;
}

export interface CharacterStyle {
  id: string;
  name: { kk: string; en: string };
  species: SpeciesId;
  pattern: CoatPattern;
  primaryColor: string;
  secondaryColor: string;
  innerEarColor: string;
  bellyColor: string;
  accessoryColor: string;
  eyeColor: string;
  eyeSize: number; // 0.74 to 1.38
  pupilSize: number; // 0.36 to 0.86
  scale: number; // 0.65 to 1.55
  smoothness: number; // 0.08 to 0.38
  anchorDotSize: number; // 0 to 8 px
  showNose: boolean;
  showOutline: boolean;
  showShadow: boolean;
  accessory: AccessoryId;
  builtIn?: boolean;
}

export interface BonePoint {
  x: number;
  y: number;
}

export type PoseMarkBubble = '?' | '!' | null;

export interface PoseRigValues {
  // Primary body transform relative to ground contact / hotspot
  bodyX: number;
  bodyY: number;
  bodyAngle: number; // radians
  scaleX: number;
  scaleY: number;
  // Head offset & tilt relative to body center
  headX: number;
  headY: number;
  headAngle: number;
  // Ear spring offsets (radians)
  earLeftAngle: number;
  earRightAngle: number;
  // Tail phase & bend
  tailAngle: number;
  tailCurl: number;
  // Paw targets relative to body center (in local facing +X space)
  pawFL: BonePoint;
  pawFR: BonePoint;
  pawBL: BonePoint;
  pawBR: BonePoint;
  // Expressions
  blink: number; // 0 open, 1 closed
  happyEyes: number; // 0..1 arcs ^ ^
  dizzyEyes: number; // 0..1 spirals @ @
  sleepEyes: number; // 0..1 curved closed / half-lids
  mouthOpen: number; // 0..1
  pupilX: number; // -1..1
  pupilY: number; // -1..1
  // Roll angle for scroll spin
  rollAngle: number;
  rollAmount: number; // 0..1 tuck into ball
  // Curl for sleeping
  sleepAmount: number; // 0..1
  // Vibration intensity for purr / excitement / shakeOff
  vibrate: number;
  // Loading halo / spinning dot ring indicator
  loadingSpin: number;
  // Lift height above ground for dynamic shadow scaling
  airHeight: number;
  // Purr wave arc intensity
  purrWaves: number;
  // Orbiting dizzy stars phase
  starPhase: number;
  // Speed lines / motion arcs intensity (0..1)
  speedLines: number;
  // Optional floating symbol above head (? or !)
  markBubble: PoseMarkBubble;
  // Species secondary hair/wool jiggle (-1..1)
  maneSway: number;
}

export interface RigState extends PoseRigValues {
  // Multi-segment spring-linked tail chain deltas (4 segments)
  tailChain: number[];
  // Accessory spring sway angle & bounce lift
  accessorySway: number;
  accessoryLift: number;
  // Travelling shake wave offset (-1..1)
  shiverOffset: number;
  // Computed world-ish bone coordinates for optional skeleton debug overlay
  bones: {
    hip: BonePoint;
    chest: BonePoint;
    neck: BonePoint;
    head: BonePoint;
    earL: BonePoint;
    earR: BonePoint;
    tailBase: BonePoint;
    tailMid: BonePoint;
    tailTip: BonePoint;
    tailNodes: BonePoint[];
  };
}

export type ParticleKind = 'heart' | 'star' | 'zzz' | 'ripple' | 'spark' | 'dust' | 'speedLine';

export interface Particle {
  active: boolean;
  id: number;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
}

export interface ToyState {
  active: boolean;
  kind: ToyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  vRot: number;
  dragging: boolean;
}

export interface HoverContext {
  kind: 'none' | 'pet' | 'file' | 'edge' | 'scroll';
  stillTime: number;
}

export interface FollowerSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevVx: number;
  prevVy: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  // Smooth pivot facing (-1..1) to turn around gracefully instead of instant flip
  pivotFacing: number;
  pose: PetPose;
  poseTimer: number;
  poseElapsed: number;
  // Smooth pose cross-fade blending (120–240ms)
  transitionFromPose: PetPose | null;
  transitionFromTime: number;
  transitionTime: number;
  transitionDuration: number;
  transitionEase: 'back' | 'cubic';
  // Multi-stage chained state triggers
  pendingDizzy: boolean;
  pendingSleepAfterYawn: boolean;
  pendingShakeAfterDizzy: boolean;
  idleTime: number;
  sleepAfterSec: number;
  rollSpin: number;
  rollVelocity: number;
  speechText: string | null;
  speechTimer: number;
  volumeBarTimer: number;
  volumeLevel: number;
  // Next alternating paw for clicks
  nextPawLeft: boolean;
  // Shake detection trackers
  shakeScore: number;
  gentleScore: number;
  lastDirX: number;
  lastDirTime: number;
  directionFlips: number[];
  // Pet combo tracker for happy_hop reward
  petCombo: number;
  lastPetTime: number;
  // Interaction flags
  isDragging: boolean;
  isPointerDown: boolean;
  dragAnchor: BonePoint | null;
  hotspotX: number;
  hotspotY: number;
  // Pounce trajectory
  pounceStart: BonePoint | null;
  pounceTarget: BonePoint | null;
  pounceProgress: number;
  pounceLaunched: boolean;
  // File card playful jiggle feedback (0..1)
  fileJiggle: number;
  // Spring squash/stretch impulses (volume-conserving)
  squashVel: number;
  squash: number;
  // Delayed head tracking gaze behind eyes (-1..1)
  headLookX: number;
  headLookY: number;
  // Secondary spring-linked multi-segment tail chain (4 segments)
  tailLag: number;
  tailChain: number[];
  tailChainVel: number[];
  // Accessory spring pendulum (tumar, scarf ends, taqiya tilt, bell)
  accessorySway: number;
  accessoryVel: number;
  accessoryLift: number;
  accessoryLiftVel: number;
  // Independent ear lag & idle twitches
  earLag: number;
  earTwitchTimer: number;
  earTwitchL: number;
  earTwitchR: number;
  // Natural blinking (with occasional double-blinks)
  blinkTimer: number;
  blinkPhase: number;
  doubleBlinkPending: boolean;
  sleepZTimer: number;
  // Ambient living idle & micro-behavior cooldowns
  microIdleTimer: number;
  microIdleCooldown: number;
  hoverContext: HoverContext;
  // Gait & keyframe sync trackers
  lastStepIndex: number;
  lastDigIndex: number;
  lastHopIndex: number;
  lastPurrWaveIndex: number;
  lastDustTime: number;
  // Shake-off wave progress (0..1)
  shakeProgress: number;
  // Keyframe-synced audio cue queue drained each frame by UI
  pendingSounds: SoundCue[];
  // Pooled zero-GC particle buffer
  particles: Particle[];
  nextParticleId: number;
  time: number;
  // Toy chasing
  chaseTimer: number;
  toy: ToyState;
}
