import { useEffect, useRef, useState } from 'react';
import {
  createFollowerSnapshot,
  drainPendingSounds,
  handlePointerMove,
  stepFollower,
  triggerScroll,
  triggerTap,
  triggerWave,
} from '../engine/follower';
import { createPoseSpringState, stepPoseSpring } from '../engine/poseSpring';
import { applySpeciesSignature, evaluatePose } from '../engine/poses';
import {
  drawAnchorDot,
  drawParticles,
  drawPetCharacter,
  drawSpeechBubble,
} from '../engine/renderer';
import { soundEngine } from '../engine/sound';
import type { CharacterStyle } from '../engine/types';

declare global {
  interface Window {
    barysDesktop?: {
      isElectron: boolean;
      platform: string;
      onCursorMove?: (cb: (pos: { x: number; y: number }) => void) => () => void;
      onToggleOverlay?: (cb: (active: boolean) => void) => () => void;
      onStyleSync?: (cb: (style: CharacterStyle) => void) => () => void;
      syncStyle?: (style: CharacterStyle) => void;
      toggleOverlay?: () => void;
      openStudio?: () => void;
      quit?: () => void;
    };
  }
}

interface DesktopOverlayModeProps {
  style: CharacterStyle;
  sleepAfterSec: number;
  whisperText?: string | null;
}

/**
 * Transparent full-screen pet canvas rendered on `#overlay`.
 * Zero chrome, zero UI bars — ideal for Electron click-through desktop windows.
 */
export function DesktopOverlayMode({
  style,
  sleepAfterSec,
  whisperText = null,
}: DesktopOverlayModeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const styleRef = useRef<CharacterStyle>(style);
  const sleepRef = useRef<number>(sleepAfterSec);
  const whisperRef = useRef<string | null>(whisperText);
  const [overlayVisible, setOverlayVisible] = useState(true);

  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  useEffect(() => {
    sleepRef.current = sleepAfterSec;
  }, [sleepAfterSec]);

  useEffect(() => {
    whisperRef.current = whisperText;
  }, [whisperText]);

  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevOverflow = document.body.style.overflow;

    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.backgroundColor = 'transparent';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.backgroundColor = '';
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const desktop = window.barysDesktop;
    const cleanups: Array<() => void> = [];

    if (desktop?.onToggleOverlay) {
      cleanups.push(desktop.onToggleOverlay((active) => setOverlayVisible(active)));
    }
    if (desktop?.onStyleSync) {
      cleanups.push(
        desktop.onStyleSync((next) => {
          if (next && next.species) styleRef.current = next;
        }),
      );
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  useEffect(() => {
    if (!overlayVisible) return;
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

    const onMove = (x: number, y: number) => {
      const res = handlePointerMove(state, x, y, state.time);
      if (res.triggeredDizzy) soundEngine.playDizzy();
      else if (res.triggeredPurr) soundEngine.playPurr();
    };

    const onPointerMove = (e: PointerEvent) => onMove(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      triggerTap(state, e.button === 2 ? 'bothPaws' : false);
      if (e.button === 2) soundEngine.playDoubleTap();
      else soundEngine.playTap();
    };
    const onWheel = (e: WheelEvent) => triggerScroll(state, e.deltaY);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    const unsubCursor = window.barysDesktop?.onCursorMove?.((pos) => {
      onMove(pos.x, pos.y);
    });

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
        springPose,
        showHotspot: false,
      });

      if (styleRef.current.anchorDotSize > 0) {
        drawAnchorDot(ctx, state.hotspotX, state.hotspotY, styleRef.current.anchorDotSize);
      }

      drawParticles(ctx, state.particles);
      const bubbleText = state.speechText || whisperRef.current;
      if (bubbleText) {
        drawSpeechBubble(ctx, bubbleText, state.x, state.y, state.facing);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('wheel', onWheel);
      unsubCursor?.();
    };
  }, [overlayVisible]);

  return (
    <div
      data-testid="desktop-overlay-root"
      className="fixed inset-0 w-screen h-screen bg-transparent pointer-events-none overflow-hidden"
    >
      {overlayVisible && (
        <canvas
          ref={canvasRef}
          data-testid="desktop-overlay-canvas"
          className="fixed inset-0 z-30 pointer-events-none block"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
