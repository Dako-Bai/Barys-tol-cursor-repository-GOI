import { useEffect, useRef } from 'react';
import {
  createFollowerSnapshot,
  drainPendingSounds,
  handlePointerMove,
  stepFollower,
  triggerScroll,
  triggerTap,
  triggerWave,
} from '../engine/follower';
import {
  createPoseSpringState,
  stepPoseSpring,
} from '../engine/poseSpring';
import { applySpeciesSignature, evaluatePose } from '../engine/poses';
import {
  drawAnchorDot,
  drawParticles,
  drawPetCharacter,
  drawSpeechBubble,
} from '../engine/renderer';
import { soundEngine } from '../engine/sound';
import type { CharacterStyle } from '../engine/types';

interface GlobalCursorOverlayProps {
  active: boolean;
  style: CharacterStyle;
  sleepAfterSec: number;
}

export function GlobalCursorOverlay({
  active,
  style,
  sleepAfterSec,
}: GlobalCursorOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const styleRef = useRef<CharacterStyle>(style);
  const sleepRef = useRef<number>(sleepAfterSec);

  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  useEffect(() => {
    sleepRef.current = sleepAfterSec;
  }, [sleepAfterSec]);

  useEffect(() => {
    if (!active) {
      document.documentElement.classList.remove('global-pet-cursor-active');
      return;
    }

    document.documentElement.classList.add('global-pet-cursor-active');
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = createFollowerSnapshot(
      window.innerWidth * 0.5,
      window.innerHeight * 0.5,
      sleepRef.current,
    );
    const poseSpring = createPoseSpringState();
    triggerWave(state);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const res = handlePointerMove(state, e.clientX, e.clientY, state.time);
      if (res.triggeredDizzy) soundEngine.playDizzy();
      else if (res.triggeredPurr) soundEngine.playPurr();
    };
    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      triggerTap(state, e.button === 2 ? 'bothPaws' : false);
      if (e.button === 2) soundEngine.playDoubleTap();
      else soundEngine.playTap();
    };
    const onWheel = (e: WheelEvent) => {
      triggerScroll(state, e.deltaY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      state.sleepAfterSec = sleepRef.current;

      stepFollower(state, dt, styleRef.current.smoothness, {
        width: window.innerWidth,
        height: window.innerHeight,
      });

      const cues = drainPendingSounds(state);
      for (const cue of cues) {
        soundEngine.playCue(cue);
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const transitionProgress = state.transitionFromPose
        ? Math.min(1, state.transitionTime / Math.max(0.01, state.transitionDuration))
        : 1;

      const pupilX = Math.max(-1, Math.min(1, (state.targetX - state.x) / 60)) * state.facing;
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
      const springPose = stepPoseSpring(poseSpring, signedTarget, dt, 1);

      drawPetCharacter(ctx, styleRef.current, {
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

      drawAnchorDot(ctx, state.hotspotX, state.hotspotY, styleRef.current.anchorDotSize);

      drawParticles(ctx, state.particles);
      if (state.speechText) {
        drawSpeechBubble(ctx, state.speechText, state.x, state.y, state.facing);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('global-pet-cursor-active');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="global-cursor-canvas"
      className="fixed inset-0 z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
}
