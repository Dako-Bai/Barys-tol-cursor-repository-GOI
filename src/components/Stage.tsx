import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ArrowUp,
  FileText,
  Hand,
  MessageCircle,
  Moon,
  RotateCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  clearToy,
  createFollowerSnapshot,
  drainPendingSounds,
  handlePointerMove,
  spawnToy,
  stepFollower,
  triggerCuriousTilt,
  triggerDigTap,
  triggerDizzy,
  triggerGroom,
  triggerHappyHop,
  triggerPeek,
  triggerPounce,
  triggerPurr,
  triggerScroll,
  triggerShakeOff,
  triggerSleep,
  triggerSniff,
  triggerTalk,
  triggerTap,
  triggerWave,
  triggerYawn,
} from '../engine/follower';
import {
  createPoseSpringState,
  impulsePoseSpring,
  stepPoseSpring,
} from '../engine/poseSpring';
import { applySpeciesSignature, evaluatePose } from '../engine/poses';
import type { Translations } from '../engine/i18n';
import {
  drawAnchorDot,
  drawParticles,
  drawPetCharacter,
  drawSpeechBubble,
  drawToy,
  drawVolumePillBar,
} from '../engine/renderer';
import {
  getInspirationText,
  type InspirationItem,
} from '../engine/inspiration';
import { soundEngine } from '../engine/sound';
import type { CharacterStyle, Language, PetPose, ToyKind } from '../engine/types';

interface StageProps {
  style: CharacterStyle;
  lang: Language;
  t: Translations;
  globalActive: boolean;
  soundMuted: boolean;
  onToggleSound: () => void;
  volume: number;
  onVolumeChange: (vol: number) => void;
  sleepAfterSec: number;
  onSleepAfterChange: (sec: number) => void;
  preferredToy: ToyKind;
  onPreferredToyChange: (kind: ToyKind) => void;
  activeWhisper?: InspirationItem | null;
  whisperKey?: number;
  whisperQuietMode?: boolean;
  onDismissWhisper?: () => void;
  onNextWhisper?: () => void;
}

const SKELETON_ROWS = [
  'w-4/5',
  'w-full',
  'w-3/5',
  'w-11/12',
  'w-2/3',
  'w-5/6',
  'w-3/4',
  'w-full',
  'w-1/2',
  'w-4/5',
  'w-3/5',
  'w-11/12',
];

export function Stage({
  style,
  lang,
  t,
  globalActive,
  soundMuted,
  onToggleSound,
  volume,
  onVolumeChange,
  sleepAfterSec,
  onSleepAfterChange,
  preferredToy,
  onPreferredToyChange,
  activeWhisper,
  whisperKey = 0,
  whisperQuietMode = false,
  onDismissWhisper,
  onNextWhisper,
}: StageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const toyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const petCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileCardRef = useRef<HTMLDivElement | null>(null);
  const scrollCardRef = useRef<HTMLDivElement | null>(null);

  const styleRef = useRef<CharacterStyle>(style);
  const sleepRef = useRef<number>(sleepAfterSec);
  const stateRef = useRef(createFollowerSnapshot(340, 220, sleepAfterSec));
  const poseSpringRef = useRef(createPoseSpringState());
  const lastReportedPoseRef = useRef<PetPose>('idle');

  const [activePose, setActivePose] = useState<PetPose>('idle');
  const [showMoreMoves, setShowMoreMoves] = useState(false);
  const [toyActive, setToyActive] = useState(false);
  const [filePos, setFilePos] = useState({ x: 30, y: 54 });
  const filePosRef = useRef({ x: 30, y: 54 });
  const [fileSelected, setFileSelected] = useState(false);
  const [fileDragging, setFileDragging] = useState(false);
  const [fileIndex, setFileIndex] = useState(0);

  const fileDragRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const toyDragRef = useRef(false);
  const lastTalkRef = useRef(0);
  const lastFileTapRef = useRef(0);
  const selectTimerRef = useRef<number | null>(null);
  const prevSpeciesRef = useRef(style.species);
  const prevGlobalRef = useRef(globalActive);
  const greetedRef = useRef(false);

  useEffect(() => {
    filePosRef.current = filePos;
  }, [filePos]);

  useEffect(() => {
    styleRef.current = style;
    if (prevSpeciesRef.current !== style.species) {
      prevSpeciesRef.current = style.species;
      triggerHappyHop(stateRef.current);
      impulsePoseSpring(poseSpringRef.current, {
        bodyYVel: -130,
        scaleYVel: 3.4,
        scaleXVel: -2.4,
        earVel: 4.5,
        tailVel: 3.2,
      });
      setActivePose(stateRef.current.pose);
    }
  }, [style]);

  useEffect(() => {
    if (!prevGlobalRef.current && globalActive) {
      triggerWave(stateRef.current);
      setActivePose(stateRef.current.pose);
    }
    prevGlobalRef.current = globalActive;
  }, [globalActive]);

  useEffect(() => {
    sleepRef.current = sleepAfterSec;
    stateRef.current.sleepAfterSec = sleepAfterSec;
  }, [sleepAfterSec]);

  useEffect(() => {
    if (!activeWhisper || whisperKey === 0 || whisperQuietMode) return;
    const state = stateRef.current;
    if (state.pose !== 'sleep' && !state.isDragging) {
      triggerWave(state);
      setActivePose(state.pose);
    }
    soundEngine.playWhisperChime();
  }, [activeWhisper, whisperKey, whisperQuietMode]);

  useEffect(() => {
    return () => {
      if (selectTimerRef.current !== null) {
        window.clearTimeout(selectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const toyCanvas = toyCanvasRef.current;
    const petCanvas = petCanvasRef.current;
    if (!stage || !toyCanvas || !petCanvas) return;
    const toyCtx = toyCanvas.getContext('2d');
    const petCtx = petCanvas.getContext('2d');
    if (!toyCtx || !petCtx) return;

    const state = stateRef.current;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(rect.width * dpr));
      const ph = Math.max(1, Math.round(rect.height * dpr));

      toyCanvas.width = pw;
      toyCanvas.height = ph;
      toyCanvas.style.width = `${rect.width}px`;
      toyCanvas.style.height = `${rect.height}px`;
      toyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      petCanvas.width = pw;
      petCanvas.height = ph;
      petCanvas.style.width = `${rect.width}px`;
      petCanvas.style.height = `${rect.height}px`;
      petCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (state.x === 340 && state.y === 220 && rect.width > 120) {
        state.x = rect.width * 0.48;
        state.y = rect.height * 0.54;
        state.targetX = state.x + 16;
        state.targetY = state.y - 8;
        state.hotspotX = state.targetX;
        state.hotspotY = state.targetY;
        if (!greetedRef.current) {
          greetedRef.current = true;
          triggerWave(state);
        }
      }

      if (rect.width > 140 && rect.height > 140) {
        setFilePos((prev) => {
          const maxX = Math.max(12, rect.width - 124);
          const maxY = Math.max(46, rect.height - 112);
          const cx = Math.max(12, Math.min(maxX, prev.x));
          const cy = Math.max(46, Math.min(maxY, prev.y));
          return cx === prev.x && cy === prev.y ? prev : { x: cx, y: cy };
        });
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let rafId = 0;
    let lastTs = performance.now();
    let prevToyY = 0;

    const frame = (ts: number) => {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      const rect = stage.getBoundingClientRect();

      state.sleepAfterSec = sleepRef.current;
      prevToyY = state.toy.vy;

      stepFollower(state, dt, styleRef.current.smoothness, {
        width: rect.width,
        height: rect.height,
      });

      const cues = drainPendingSounds(state);
      for (const cue of cues) {
        soundEngine.playCue(cue);
      }

      if (state.toy.active && prevToyY > 110 && state.toy.vy < -40) {
        soundEngine.playToyBounce();
      }

      // Subtle zero-rerender horizontal shake on бауырсақ.txt when pet digs/taps it
      if (fileCardRef.current) {
        const jiggleX =
          state.fileJiggle > 0.01
            ? Math.sin(state.time * 58) * state.fileJiggle * 4.2
            : 0;
        const jiggleRot =
          state.fileJiggle > 0.01
            ? Math.sin(state.time * 42) * state.fileJiggle * 2.4
            : 0;
        fileCardRef.current.style.transform = `translate3d(${(filePosRef.current.x + jiggleX).toFixed(2)}px, ${filePosRef.current.y.toFixed(2)}px, 0) rotate(${jiggleRot.toFixed(2)}deg)`;
      }

      if (state.pose !== lastReportedPoseRef.current) {
        lastReportedPoseRef.current = state.pose;
        setActivePose(state.pose);
      }

      // Layer z-[15]: throwable toy strictly ABOVE z-10 cards and BELOW z-30 pet
      toyCtx.clearRect(0, 0, rect.width, rect.height);
      drawToy(toyCtx, state.toy);

      // Layer z-30: pet rig + bubbles + particles + anchor dot strictly in FRONT of everything!
      petCtx.clearRect(0, 0, rect.width, rect.height);

      const transitionProgress = state.transitionFromPose
        ? Math.min(1, state.transitionTime / Math.max(0.01, state.transitionDuration))
        : 1;

      const pupilX =
        Math.max(-1, Math.min(1, (state.targetX - state.x) / 60)) * state.facing;
      const pupilY = Math.max(-1, Math.min(1, (state.targetY - state.y) / 60));

      const rawTarget = evaluatePose({
        pose: state.pose,
        time: state.time,
        blink: state.blinkPhase > 0 ? 1 : 0,
        pupilX,
        pupilY,
        tailLag: state.tailLag,
        earLag: state.earLag,
        earTwitchL: state.earTwitchL,
        earTwitchR: state.earTwitchR,
        rollSpin: state.rollSpin,
        squash: state.squash,
        poseElapsed: state.poseElapsed,
        headLookX: state.headLookX,
        headLookY: state.headLookY,
      });
      const signedTarget = applySpeciesSignature(
        rawTarget,
        styleRef.current.species,
        state.pose,
        state.time,
      );
      const springPose = stepPoseSpring(poseSpringRef.current, signedTarget, dt, 1);

      drawPetCharacter(petCtx, styleRef.current, {
        x: state.x,
        y: state.y,
        facing: state.facing,
        pivotFacing: state.pivotFacing,
        pose: state.pose,
        time: state.time,
        poseElapsed: state.poseElapsed,
        blink: state.blinkPhase > 0 ? 1 : 0,
        pupilX,
        pupilY,
        headLookX: state.headLookX,
        headLookY: state.headLookY,
        tailLag: state.tailLag,
        tailChain: state.tailChain,
        earLag: state.earLag,
        earTwitchL: state.earTwitchL,
        earTwitchR: state.earTwitchR,
        accessorySway: state.accessorySway,
        accessoryLift: state.accessoryLift,
        rollSpin: state.rollSpin,
        squash: state.squash,
        transitionFromPose: state.transitionFromPose,
        transitionFromTime: state.transitionFromTime,
        transitionProgress,
        transitionEase: state.transitionEase,
        springPose,
        showHotspot: false,
      });

      // Tiny crisp anchor dot near cursor (never covers face)
      if (!globalActive && styleRef.current.anchorDotSize > 0) {
        drawAnchorDot(
          petCtx,
          state.hotspotX,
          state.hotspotY,
          styleRef.current.anchorDotSize,
        );
      }

      drawParticles(petCtx, state.particles);

      if (state.volumeBarTimer > 0) {
        drawVolumePillBar(petCtx, state.volumeLevel, state.x, state.y, state.facing);
      }

      if (state.speechText) {
        drawSpeechBubble(petCtx, state.speechText, state.x, state.y, state.facing);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [globalActive]);

  const getLocalCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0, w: 0, h: 0 };
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  };

  const hopPetOntoFile = (fx: number, fy: number) => {
    const state = stateRef.current;
    state.targetX = fx + 56;
    state.targetY = fy + 4;
    state.hotspotX = fx + 56;
    state.hotspotY = fy + 9;
    state.idleTime = 0;
    triggerTap(state, state.nextPawLeft ? 'leftPaw' : 'rightPaw');
    soundEngine.playTap();
  };

  const flashFileSelection = () => {
    setFileSelected(true);
    if (selectTimerRef.current !== null) {
      window.clearTimeout(selectTimerRef.current);
    }
    selectTimerRef.current = window.setTimeout(() => {
      setFileSelected(false);
    }, 1200);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { x, y, w, h } = getLocalCoords(e.clientX, e.clientY);
    const state = stateRef.current;

    if (fileDragRef.current) {
      const nx = Math.max(12, Math.min(w - 124, x - fileDragRef.current.offsetX));
      const ny = Math.max(46, Math.min(h - 112, y - fileDragRef.current.offsetY));
      setFilePos({ x: nx, y: ny });
      state.isDragging = true;
      // Keep pet strictly in front and perched right on the top edge pulling!
      state.dragAnchor = { x: nx + 54, y: ny + 9 };
      state.hotspotX = nx + 56;
      state.hotspotY = ny + 12;
      state.targetX = nx + 56;
      state.targetY = ny + 8;
      return;
    }

    if (toyDragRef.current && state.toy.active) {
      state.toy.vx = (x - state.toy.x) * 14;
      state.toy.vy = (y - state.toy.y) * 14;
      state.toy.x = Math.max(state.toy.radius + 10, Math.min(w - state.toy.radius - 10, x));
      state.toy.y = Math.max(state.toy.radius + 10, Math.min(h - state.toy.radius - 10, y));
      state.isDragging = true;
      state.dragAnchor = { x: state.toy.x - 10 * state.facing, y: state.toy.y + 8 };
    }

    // Track hover context for authentic ambient micro-behaviors (peek near edges, sniff file, curiousTilt on pet)
    const fx = filePosRef.current.x;
    const fy = filePosRef.current.y;
    const scEl = scrollCardRef.current;
    const stEl = stageRef.current;
    let nextHover: 'none' | 'pet' | 'file' | 'edge' | 'scroll' = 'none';
    if (x >= fx - 6 && x <= fx + 118 && y >= fy - 6 && y <= fy + 112) {
      nextHover = 'file';
    } else if (scEl && stEl) {
      const sr = scEl.getBoundingClientRect();
      const tr = stEl.getBoundingClientRect();
      const sl = sr.left - tr.left;
      const st = sr.top - tr.top;
      if (x >= sl && x <= sl + sr.width && y >= st && y <= st + sr.height) {
        nextHover = 'scroll';
      }
    }
    if (nextHover === 'none') {
      if (Math.hypot(x - state.x, y - (state.y - 24)) < 48) {
        nextHover = 'pet';
      } else if (x < 46 || x > w - 46 || y < 44 || y > h - 40) {
        nextHover = 'edge';
      }
    }
    if (state.hoverContext.kind !== nextHover) {
      state.hoverContext = { kind: nextHover, stillTime: 0 };
    }

    const res = handlePointerMove(state, x, y, state.time);
    if (res.triggeredDizzy) {
      soundEngine.playDizzy();
    } else if (res.triggeredPurr) {
      soundEngine.playPurr();
    }
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select, [data-scroll-card="true"], [data-file-card="true"]')) {
      return;
    }
    soundEngine.unlock();
    const { x, y } = getLocalCoords(e.clientX, e.clientY);
    const state = stateRef.current;

    if (state.toy.active && Math.hypot(x - state.toy.x, y - state.toy.y) <= state.toy.radius + 16) {
      toyDragRef.current = true;
      state.toy.dragging = true;
      state.isDragging = true;
      state.dragAnchor = { x: state.toy.x - 10 * state.facing, y: state.toy.y + 8 };
      e.currentTarget.setPointerCapture(e.pointerId);
      soundEngine.playTap();
      return;
    }

    handlePointerMove(state, x, y, state.time);
    triggerTap(state, e.button === 2 ? 'bothPaws' : false);
    if (e.button === 2) soundEngine.playDoubleTap();
    else soundEngine.playTap();
  };

  const onStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = stateRef.current;
    state.isPointerDown = false;
    state.isDragging = false;
    state.dragAnchor = null;
    if (fileDragRef.current) {
      fileDragRef.current = null;
      setFileDragging(false);
    }
    if (toyDragRef.current) {
      toyDragRef.current = false;
      state.toy.dragging = false;
      state.chaseTimer = 3.0;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onFilePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    soundEngine.unlock();
    const { x, y } = getLocalCoords(e.clientX, e.clientY);
    fileDragRef.current = {
      offsetX: x - filePos.x,
      offsetY: y - filePos.y,
    };
    setFileDragging(true);
    setFileSelected(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    const state = stateRef.current;
    state.isDragging = true;
    state.dragAnchor = { x: filePos.x + 54, y: filePos.y + 9 };
    hopPetOntoFile(filePos.x, filePos.y);
  };

  const onFilePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!fileDragRef.current) return;
    e.stopPropagation();
    onStagePointerMove(e);
  };

  const onFilePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    fileDragRef.current = null;
    setFileDragging(false);
    stateRef.current.isDragging = false;
    stateRef.current.dragAnchor = null;
    flashFileSelection();
  };

  const onFileClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.unlock();
    flashFileSelection();
    const now = performance.now();
    if (now - lastFileTapRef.current < 580) {
      triggerDigTap(stateRef.current, true);
      setActivePose(stateRef.current.pose);
    } else {
      hopPetOntoFile(filePos.x, filePos.y);
    }
    lastFileTapRef.current = now;
  };

  const onFileDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.unlock();
    setFileIndex((idx) => (idx + 1) % t.fileNames.length);
    flashFileSelection();
    triggerTalk(stateRef.current, styleRef.current.species, undefined, soundMuted ? 0 : volume);
    soundEngine.playVoice(styleRef.current.species);
  };

  const onFileHover = () => {
    if (!fileDragging) {
      setFileSelected(true);
    }
  };

  const onFileLeave = () => {
    if (!fileDragging) {
      setFileSelected(false);
    }
  };

  const onScrollWindow = (deltaY: number) => {
    const state = stateRef.current;
    const scRect = scrollCardRef.current?.getBoundingClientRect();
    const stRect = stageRef.current?.getBoundingClientRect();
    if (scRect && stRect) {
      // Gently tumble happily across the scroll card!
      state.targetX = scRect.left - stRect.left + scRect.width * 0.5;
      state.targetY = scRect.top - stRect.top + 38;
    }
    triggerScroll(state, deltaY);
    soundEngine.playScroll();
  };

  const onStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    triggerScroll(stateRef.current, e.deltaY);
    soundEngine.playScroll();
  };

  const runAction = (action: 'pet' | 'dizzy' | 'roll' | 'sleep' | 'talk' | 'tap' | 'hop') => {
    soundEngine.unlock();
    const state = stateRef.current;
    switch (action) {
      case 'pet':
        triggerPurr(state);
        soundEngine.playPurr();
        break;
      case 'dizzy':
        triggerDizzy(state, true);
        soundEngine.playDizzy();
        break;
      case 'roll':
        triggerScroll(state, 165);
        soundEngine.playScroll();
        break;
      case 'sleep':
        triggerSleep(state);
        soundEngine.playSleep();
        break;
      case 'talk':
        triggerTalk(state, styleRef.current.species, undefined, soundMuted ? 0 : volume);
        soundEngine.playVoice(styleRef.current.species);
        break;
      case 'tap':
        triggerTap(state, false);
        soundEngine.playTap();
        break;
      case 'hop':
        triggerTap(state, 'bothPaws');
        soundEngine.playDoubleTap();
        break;
    }
    setActivePose(state.pose);
  };

  const runExtraMove = (
    pose:
      | 'peek'
      | 'pounce'
      | 'groom'
      | 'sniff'
      | 'yawn'
      | 'happyHop'
      | 'shakeOff'
      | 'wave'
      | 'curiousTilt'
      | 'digTap',
  ) => {
    soundEngine.unlock();
    const state = stateRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    switch (pose) {
      case 'peek':
        triggerPeek(state);
        break;
      case 'pounce': {
        const w = rect?.width ?? 640;
        const h = rect?.height ?? 420;
        const dir = state.x > w * 0.62 ? -1 : state.x < w * 0.34 ? 1 : state.facing;
        const tx = Math.max(60, Math.min(w - 60, state.x + dir * 135));
        const ty = Math.max(92, Math.min(h - 52, state.y));
        triggerPounce(state, tx, ty);
        break;
      }
      case 'groom':
        triggerGroom(state);
        break;
      case 'sniff':
        triggerSniff(state, false);
        break;
      case 'yawn':
        triggerYawn(state, false);
        break;
      case 'happyHop':
        triggerHappyHop(state);
        break;
      case 'shakeOff':
        triggerShakeOff(state);
        break;
      case 'wave':
        triggerWave(state);
        break;
      case 'curiousTilt':
        triggerCuriousTilt(state);
        break;
      case 'digTap':
        triggerDigTap(state, true);
        break;
    }
    setActivePose(state.pose);
  };

  const handleThrowToy = (kind: ToyKind) => {
    soundEngine.unlock();
    onPreferredToyChange(kind);
    const rect = stageRef.current?.getBoundingClientRect();
    spawnToy(stateRef.current, kind, {
      width: rect?.width ?? 760,
      height: rect?.height ?? 440,
    });
    setToyActive(true);
    soundEngine.playToyBounce();
  };

  const handleClearToy = () => {
    clearToy(stateRef.current);
    setToyActive(false);
  };

  const handleVolumeSlider = (val: number) => {
    onVolumeChange(val);
    const state = stateRef.current;
    state.volumeLevel = val;
    state.volumeBarTimer = 1.9;
    const now = performance.now();
    if (now - lastTalkRef.current > 460 && val > 0.04) {
      lastTalkRef.current = now;
      triggerTalk(state, styleRef.current.species, undefined, val);
      soundEngine.playVoice(styleRef.current.species);
    }
  };

  const currentFileName = t.fileNames[fileIndex % t.fileNames.length];

  return (
    <section className="space-y-4">
      {/* Compact Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#17181C] text-balance">
            {t.stageTitle}
          </h1>
          <p className="text-sm text-[#5B606A] mt-1 max-w-[66ch] leading-relaxed">
            {t.stageSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#5B606A] whitespace-nowrap shrink-0 tabular-nums">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#DFE1E6] text-[#17181C] font-medium">
            {t.statePrefix}: <strong className="font-semibold">{t.poseLabels[activePose]}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-[#DFE1E6] text-[#5B606A]">
            {t.hotkeyHint}
          </kbd>
        </div>
      </div>

      {/* Interactive Stage with STRICT z-index stacking */}
      <div
        ref={stageRef}
        data-testid="playground-stage"
        data-pet-state={activePose}
        data-pet-species={style.species}
        onPointerMove={onStagePointerMove}
        onPointerDown={onStagePointerDown}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
        onWheel={onStageWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative w-full h-[410px] sm:h-[470px] rounded-2xl border border-[#DFE1E6] stage-paper overflow-hidden select-none touch-none ${
          globalActive ? '' : 'stage-pet-cursor'
        }`}
      >
        {/* z-0: subtle species caption pinned on dotted background */}
        <div className="pointer-events-none absolute top-3.5 left-4 z-0 text-xs text-[#7C828D] flex items-center gap-2">
          <span className="font-medium text-[#5B606A]">{t.speciesNames[style.species]}</span>
          <span aria-hidden="true">·</span>
          <span>{t.cursorActiveHere}</span>
        </div>

        {/* z-10: Draggable desktop file card (`бауырсақ.txt`) */}
        <div
          ref={fileCardRef}
          data-file-card="true"
          data-testid="draggable-file-card"
          data-selected={fileSelected ? 'true' : 'false'}
          onPointerDown={onFilePointerDown}
          onPointerMove={onFilePointerMove}
          onPointerUp={onFilePointerUp}
          onPointerCancel={onFilePointerUp}
          onPointerEnter={onFileHover}
          onPointerLeave={onFileLeave}
          onClick={onFileClick}
          onDoubleClick={onFileDoubleClick}
          style={{
            transform: `translate3d(${filePos.x}px, ${filePos.y}px, 0)`,
          }}
          className={`absolute top-0 left-0 z-10 w-[112px] px-2 py-2.5 rounded-xl border touch-none select-none flex flex-col items-center gap-1.5 transition-colors ${
            fileDragging
              ? 'bg-white border-[#1D6FD6]/45 shadow-md'
              : fileSelected
              ? 'bg-white border-[#1D6FD6]/30 shadow-xs'
              : 'bg-white/92 border-[#DFE1E6] shadow-xs hover:bg-white'
          }`}
          role="button"
          tabIndex={0}
          aria-label={`${currentFileName} — ${t.fileCardLabel}`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              flashFileSelection();
              hopPetOntoFile(filePos.x, filePos.y);
            }
          }}
        >
          <div
            className={`w-10 h-11 rounded-lg border flex items-center justify-center transition-colors ${
              fileSelected
                ? 'bg-[#EAF3FF] border-[#B6D4FA] text-[#1D6FD6]'
                : 'bg-[#F4F5F8] border-[#DFE1E6] text-[#1C4E80]'
            }`}
          >
            <FileText className="w-5 h-5" />
          </div>
          <span
            className={`text-[11px] font-medium px-1.5 py-0.5 rounded-md truncate max-w-full transition-colors ${
              fileSelected
                ? 'bg-[#1D6FD6] text-white'
                : 'text-[#17181C]'
            }`}
          >
            {currentFileName}
          </span>
          <span className="text-[10px] text-[#7C828D] leading-none">{t.fileCardLabel}</span>
        </div>

        {/* z-10: Compact mock scrollable mini-window card */}
        <div
          ref={scrollCardRef}
          data-scroll-card="true"
          data-testid="mock-scroll-window"
          className="hidden sm:flex flex-col absolute top-4 right-4 z-10 w-[212px] h-[164px] rounded-xl bg-white/95 border border-[#DFE1E6] shadow-xs overflow-hidden"
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#ECEEF2] bg-[#FAFBFD]">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
            </div>
            <span className="text-[11px] font-semibold text-[#5B606A] truncate">
              {t.scrollCardTitle}
            </span>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <div
              onScroll={() => onScrollWindow(120)}
              onWheel={(e) => {
                e.stopPropagation();
                onScrollWindow(e.deltaY);
              }}
              className="h-full overflow-y-scroll studio-scroll p-3 space-y-2.5 touch-pan-y"
              aria-label={t.scrollCardHint}
            >
              <p className="text-[10.5px] font-medium text-[#5B606A] leading-tight">
                {t.scrollCardHint}
              </p>
              {SKELETON_ROWS.map((widthCls, i) => (
                <div
                  key={i}
                  className={`h-2 rounded-full bg-[#E6E8EE] ${widthCls}`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-white to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* z-10: Bottom-right compact Sound Bar (default 45%) */}
        <div
          className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/95 border border-[#DFE1E6] shadow-xs"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundMuted ? t.soundOff : t.soundOn}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#17181C] hover:bg-[#F2F3F5] transition-colors shrink-0 cursor-pointer"
          >
            {soundMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#7C828D]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#1C4E80]" />
            )}
          </button>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="stage-volume"
              className="text-[10px] font-medium text-[#5B606A] leading-none"
            >
              {t.volumeWidgetLabel}
            </label>
            <input
              id="stage-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={soundMuted ? 0 : volume}
              onChange={(e) => handleVolumeSlider(parseFloat(e.target.value))}
              className="studio-slider w-24 sm:w-28"
              aria-label={t.volume}
            />
          </div>
          <span
            data-testid="stage-volume-percent"
            className="text-[11px] font-mono tabular-nums text-[#5B606A] w-8 text-right self-end pb-0.5 shrink-0"
          >
            {soundMuted ? '0%' : `${Math.round(volume * 100)}%`}
          </span>
        </div>

        {/* z-20: Calm, non-blocking Inspiration whisper pill */}
        {activeWhisper && (
          <div
            data-testid="stage-whisper-card"
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-18 left-3.5 right-3.5 sm:bottom-3.5 sm:right-auto sm:max-w-[380px] z-20 flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-white/95 backdrop-blur-sm border border-[#DFE1E6] shadow-sm transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1C4E80] shrink-0 mt-0.5" />
            <p className="flex-1 min-w-0 text-xs text-[#17181C] leading-snug">
              {getInspirationText(activeWhisper, lang)}
            </p>
            <div className="flex items-center gap-0.5 shrink-0">
              {onNextWhisper && (
                <button
                  type="button"
                  onClick={onNextWhisper}
                  aria-label={lang === 'kk' ? 'Келесі' : 'Next'}
                  title={lang === 'kk' ? 'Келесі' : 'Next'}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[#5B606A] hover:text-[#1C4E80] hover:bg-[#F2F7FF] transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
              )}
              {onDismissWhisper && (
                <button
                  type="button"
                  onClick={onDismissWhisper}
                  aria-label={lang === 'kk' ? 'Жабу' : 'Dismiss'}
                  title={lang === 'kk' ? 'Жабу' : 'Dismiss'}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[#7C828D] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* z-15: Toys canvas strictly ABOVE cards (z-10) and BELOW pet rig (z-30) */}
        <canvas
          ref={toyCanvasRef}
          data-testid="toy-canvas"
          className="absolute inset-0 z-[15] pointer-events-none block"
        />

        {/* z-30: Pet rig canvas + speech bubbles + particles + anchor dot STRICTLY IN FRONT */}
        <canvas
          ref={petCanvasRef}
          data-testid="stage-canvas"
          className="absolute inset-0 z-30 pointer-events-none block"
        />
      </div>

      {/* Balanced Responsive Action Bar + Unified Toy Launcher Row */}
      <div className="flex flex-col gap-2.5 pt-0.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={t.actionsLabel}
        >
          {[
            { id: 'pet' as const, label: t.actPet, Icon: Hand },
            { id: 'dizzy' as const, label: t.actDizzy, Icon: Zap },
            { id: 'roll' as const, label: t.actRoll, Icon: RotateCw },
            { id: 'sleep' as const, label: t.actSleep, Icon: Moon },
            { id: 'talk' as const, label: t.actTalk, Icon: MessageCircle },
            { id: 'tap' as const, label: t.actTap, Icon: Sparkles },
            { id: 'hop' as const, label: t.actHop, Icon: ArrowUp },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => runAction(id)}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 text-[#1C4E80] shrink-0" />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            data-testid="more-moves-toggle"
            aria-expanded={showMoreMoves}
            onClick={() => setShowMoreMoves((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              showMoreMoves
                ? 'bg-[#EAF3FF] border-[#1D6FD6]/40 text-[#1C4E80]'
                : 'bg-[#F7F8FA] border-[#DFE1E6] text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5]'
            }`}
          >
            <span>{showMoreMoves ? t.hideMoves : t.moreMoves}</span>
            {showMoreMoves ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        </div>

        {showMoreMoves && (
          <div
            data-testid="more-moves-strip"
            className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-white/90 border border-[#DFE1E6]"
            role="group"
            aria-label={t.moreMoves}
          >
            {(
              [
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
              ] as const
            ).map((pose) => {
              const isActive = activePose === pose;
              return (
                <button
                  key={pose}
                  type="button"
                  data-testid={`extra-move-${pose}`}
                  onClick={() => runExtraMove(pose)}
                  className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#17181C] text-white border-[#17181C]'
                      : 'bg-[#FAFBFD] text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                  }`}
                >
                  {t.poseLabels[pose]}
                </button>
              );
            })}
          </div>
        )}

        {/* Unified single-row Toy Launcher + Sleep Timer */}
        <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleThrowToy('yarn')}
              className={`inline-flex items-center h-9 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                preferredToy === 'yarn'
                  ? 'bg-[#1C4E80] text-white hover:bg-[#163E66]'
                  : 'bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5]'
              }`}
            >
              {t.throwYarn}
            </button>
            <button
              type="button"
              onClick={() => handleThrowToy('asyk')}
              className={`inline-flex items-center h-9 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                preferredToy === 'asyk'
                  ? 'bg-[#1C4E80] text-white hover:bg-[#163E66]'
                  : 'bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5]'
              }`}
            >
              {t.throwAsyk}
            </button>
            {toyActive && (
              <button
                type="button"
                onClick={handleClearToy}
                aria-label={t.clearToy}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-[#DFE1E6] text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sleep-timer" className="text-xs text-[#5B606A] whitespace-nowrap">
              {t.sleepTimer}
            </label>
            <select
              id="sleep-timer"
              aria-label={t.sleepTimer}
              value={sleepAfterSec}
              onChange={(e) => onSleepAfterChange(Number(e.target.value))}
              className="h-9 text-xs font-medium text-[#17181C] bg-white border border-[#DFE1E6] rounded-lg px-2.5 tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1C4E80]"
            >
              <option value={4}>4 {t.secondsShort}</option>
              <option value={6}>6 {t.secondsShort}</option>
              <option value={10}>10 {t.secondsShort}</option>
              <option value={20}>20 {t.secondsShort}</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
