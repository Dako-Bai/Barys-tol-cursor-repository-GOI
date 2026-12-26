import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  RotateCcw,
  Save,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ACCESSORY_LIST,
  PATTERN_LIST,
  SPECIES_LIST,
  getStyleDisplayName,
} from '../engine/characters';
import type { Translations } from '../engine/i18n';
import {
  CORE_POSE_LIST,
  EXTRA_POSE_LIST,
  applySpeciesSignature,
  evaluatePose,
} from '../engine/poses';
import {
  createPoseSpringState,
  impulsePoseSpring,
  stepPoseSpring,
} from '../engine/poseSpring';
import { drawPetCharacter } from '../engine/renderer';
import {
  getInspirationText,
  type InspirationItem,
  type InspirationSettings,
} from '../engine/inspiration';
import { soundEngine } from '../engine/sound';
import type {
  CharacterStyle,
  Language,
  PetPose,
  SoundReactionPrefs,
  ToyKind,
} from '../engine/types';
import { InspirationStudioPanel } from './InspirationStudioPanel';
import { StyleThumbnail } from './StyleThumbnail';

interface StudioProps {
  style: CharacterStyle;
  allStyles: CharacterStyle[];
  lang: Language;
  t: Translations;
  globalActive: boolean;
  onToggleGlobal: () => void;
  volume: number;
  onVolumeChange: (val: number) => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  soundPrefs: SoundReactionPrefs;
  onToggleSoundPref: (key: keyof SoundReactionPrefs) => void;
  preferredToy: ToyKind;
  onPreferredToyChange: (kind: ToyKind) => void;
  onSelectStyle: (style: CharacterStyle) => void;
  onChange: (patch: Partial<CharacterStyle>) => void;
  onNameChange: (name: string) => void;
  onSelectSpecies: (species: CharacterStyle['species']) => void;
  onSurprise: () => void;
  onCopy: () => void;
  onSave: () => void;
  onDelete: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  inspirationSettings: InspirationSettings;
  onInspirationChange: (next: InspirationSettings) => void;
  onPreviewWhisper: (item?: InspirationItem) => void;
  onNotify: (msg: string) => void;
}

export function Studio({
  style,
  allStyles,
  lang,
  t,
  globalActive,
  onToggleGlobal,
  volume,
  onVolumeChange,
  soundMuted,
  onToggleSound,
  soundPrefs,
  onToggleSoundPref,
  preferredToy,
  onPreferredToyChange,
  onSelectStyle,
  onChange,
  onNameChange,
  onSelectSpecies,
  onSurprise,
  onCopy,
  onSave,
  onDelete,
  onExport,
  onImport,
  onReset,
  inspirationSettings,
  onInspirationChange,
  onPreviewWhisper,
  onNotify,
}: StudioProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'style' | 'cursor' | 'focus'>('style');
  const [previewPose, setPreviewPose] = useState<PetPose>('idle');
  const [showBones, setShowBones] = useState(false);
  const [animSpeed, setAnimSpeed] = useState(1.0);
  const [slowMo, setSlowMo] = useState(false);

  // Interactive turntable "Drag to turn" state
  const turnRef = useRef<{ dragging: boolean; startX: number; baseBias: number }>({
    dragging: false,
    startX: 0,
    baseBias: 0,
  });
  const facingRef = useRef<1 | -1>(1);
  const turnBiasRef = useRef(0);

  const styleRef = useRef(style);
  const poseRef = useRef(previewPose);
  const bonesRef = useRef(showBones);
  const speedRef = useRef(1.0);
  const poseElapsedRef = useRef(0);
  const transitionRef = useRef<{
    fromPose: PetPose | null;
    fromTime: number;
    elapsed: number;
    duration: number;
    ease: 'back' | 'cubic';
  }>({
    fromPose: null,
    fromTime: 0,
    elapsed: 1,
    duration: 0.2,
    ease: 'cubic',
  });
  const timeRef = useRef(0);
  const poseSpringRef = useRef(createPoseSpringState());
  const prevSpeciesRef = useRef<CharacterStyle['species']>(style.species);
  const entryBurstRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    color: string;
  }>({
    active: false,
    elapsed: 0,
    duration: 0.85,
    color: style.accessoryColor || '#1C4E80',
  });

  useEffect(() => {
    styleRef.current = style;
    const speciesChanged = prevSpeciesRef.current !== style.species;
    if (speciesChanged) {
      prevSpeciesRef.current = style.species;
      impulsePoseSpring(poseSpringRef.current, {
        bodyYVel: -185,
        scaleYVel: 4.8,
        scaleXVel: -3.2,
        headAngleVel: 4.6,
        earVel: 6.8,
        tailVel: 4.8,
      });
      entryBurstRef.current = {
        active: true,
        elapsed: 0,
        duration: 0.85,
        color: style.accessoryColor || '#1C4E80',
      };
      soundEngine.playVoice(style.species);
    } else {
      impulsePoseSpring(poseSpringRef.current, {
        scaleYVel: 2.2,
        scaleXVel: -1.6,
        earVel: 3.4,
      });
    }
  }, [style]);
  useEffect(() => {
    if (poseRef.current !== previewPose) {
      transitionRef.current = {
        fromPose: poseRef.current,
        fromTime: timeRef.current,
        elapsed: 0,
        duration: 0.2,
        ease: 'cubic',
      };
      poseElapsedRef.current = 0;
    }
    poseRef.current = previewPose;
  }, [previewPose]);
  useEffect(() => {
    bonesRef.current = showBones;
  }, [showBones]);
  useEffect(() => {
    speedRef.current = slowMo ? 0.5 : animSpeed;
  }, [animSpeed, slowMo]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 340;
    const h = 236;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();
    let isVisible = true;

    const renderFrame = (dt: number) => {
      const scaledDt = dt * speedRef.current;
      time += scaledDt;
      timeRef.current = time;
      poseElapsedRef.current += scaledDt;

      const tr = transitionRef.current;
      if (tr.fromPose && tr.elapsed < tr.duration) {
        tr.elapsed = Math.min(tr.duration, tr.elapsed + dt);
        if (tr.elapsed >= tr.duration) {
          tr.fromPose = null;
        }
      }
      const transitionProgress = tr.fromPose
        ? Math.min(1, tr.elapsed / Math.max(0.01, tr.duration))
        : 1;

      ctx.clearRect(0, 0, w, h);

      const rawTarget = evaluatePose({
        pose: poseRef.current,
        time,
        blink: Math.sin(time * 0.9) > 0.96 ? 1 : 0,
        pupilX: 0,
        pupilY: 0,
        tailLag: 0,
        earLag: 0,
        rollSpin: time * 7,
        squash: 0,
        poseElapsed: poseElapsedRef.current,
      });
      const signedTarget = applySpeciesSignature(
        rawTarget,
        styleRef.current.species,
        poseRef.current,
        time,
      );
      const springPose = stepPoseSpring(
        poseSpringRef.current,
        signedTarget,
        dt || 0.016,
        speedRef.current,
      );

      // Species-switch joyful ripple ring (behind) + sparkle burst VFX (in front) — zero shadowBlur
      const burst = entryBurstRef.current;
      let entryScalePop = 1;
      let entryLiftY = 0;
      let burstP = -1;
      if (burst.active) {
        burst.elapsed += dt || 0.016;
        const p = Math.min(1, burst.elapsed / burst.duration);
        if (p >= 1) {
          burst.active = false;
        } else {
          burstP = p;
          const decay = Math.exp(-5.4 * p);
          entryScalePop = 1 - 0.16 * decay * Math.cos(14 * p);
          entryLiftY = -Math.sin(Math.min(1, p * 2.1) * Math.PI) * 18 * decay;

          const cx = w * 0.5;
          const cy = h * 0.74;
          const ringR = 28 + p * 82;
          const ringAlpha = (1 - p) * (1 - p) * 0.56;

          ctx.save();
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = burst.color;
          ctx.lineWidth = Math.max(1, 3.4 * (1 - p));
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4, ringR, ringR * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();

          const r2 = 18 + p * 60;
          ctx.globalAlpha = ringAlpha * 0.72;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = Math.max(1, 2.2 * (1 - p));
          ctx.beginPath();
          ctx.ellipse(cx, cy - 30, r2, r2 * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      drawPetCharacter(ctx, { ...styleRef.current, scale: 1 }, {
        x: w * 0.5,
        y: h * 0.76 + entryLiftY,
        facing: facingRef.current,
        pose: poseRef.current,
        time,
        poseElapsed: poseElapsedRef.current,
        scaleMultiplier: 1.98 * (0.68 + styleRef.current.scale * 0.28) * entryScalePop,
        turnBias: turnBiasRef.current,
        blink: Math.sin(time * 0.9) > 0.96 ? 1 : 0,
        rollSpin: time * 7,
        transitionFromPose: tr.fromPose,
        transitionFromTime: tr.fromTime,
        transitionProgress,
        transitionEase: tr.ease,
        springPose,
        showBones: bonesRef.current,
        showHotspot: false,
      });

      // Foreground sparkle stars popping radially around the new species
      if (burstP >= 0) {
        const cx = w * 0.5;
        const cy = h * 0.74;
        const sparkleCount = 8;
        ctx.save();
        for (let i = 0; i < sparkleCount; i++) {
          const angle = (i / sparkleCount) * Math.PI * 2 - Math.PI * 0.5 + burstP * 0.55;
          const dist = 38 + burstP * (56 + (i % 2) * 18);
          const sx = cx + Math.cos(angle) * dist * 1.15;
          const sy = cy - 46 + Math.sin(angle) * dist * 0.72 - burstP * 20;
          const sr = (i % 2 === 0 ? 6.2 : 4.2) * (1 - burstP * 0.65);
          ctx.globalAlpha = (1 - burstP) * 0.95;
          ctx.fillStyle =
            i % 3 === 0 ? '#F59E0B' : i % 3 === 1 ? burst.color : '#38BDF8';
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2;
            const ox = sx + Math.cos(a) * sr;
            const oy = sy + Math.sin(a) * sr;
            const ix = sx + Math.cos(a + Math.PI / 4) * sr * 0.34;
            const iy = sy + Math.sin(a + Math.PI / 4) * sr * 0.34;
            if (k === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
            ctx.lineTo(ix, iy);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const loop = (ts: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      renderFrame(dt);
      rafId = requestAnimationFrame(loop);
    };

    renderFrame(0);

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nextVisible = entries.some((entry) => entry.isIntersecting);
              if (nextVisible === isVisible && rafId !== 0) return;
              isVisible = nextVisible;
              if (isVisible && rafId === 0) {
                lastTs = performance.now();
                rafId = requestAnimationFrame(loop);
              } else if (!isVisible && rafId !== 0) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { threshold: 0.05 },
          )
        : null;

    if (observer) {
      observer.observe(canvas);
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  const onTurnDown = (e: React.PointerEvent<HTMLDivElement>) => {
    turnRef.current = {
      dragging: true,
      startX: e.clientX,
      baseBias: turnBiasRef.current,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onTurnMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!turnRef.current.dragging) return;
    const dx = e.clientX - turnRef.current.startX;
    if (dx < -34) {
      facingRef.current = -1;
    } else if (dx > 34) {
      facingRef.current = 1;
    }
    const raw = (dx / 120) * facingRef.current;
    turnBiasRef.current = Math.max(-1, Math.min(1, raw * 0.85));
  };

  const onTurnUp = (e: React.PointerEvent<HTMLDivElement>) => {
    turnRef.current.dragging = false;
    turnBiasRef.current = 0;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const displayName = getStyleDisplayName(style, lang);

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#17181C]">
            {t.studioTitle}
          </h2>
          <p className="text-sm text-[#5B606A] mt-1 max-w-[64ch]">
            {t.studioSubtitle}
          </p>
        </div>
        <span className="text-xs text-[#7C828D] tabular-nums">
          {allStyles.length}
        </span>
      </div>

      {/* Top horizontal Styles Gallery strip with compact action buttons */}
      <div className="rounded-2xl bg-white border border-[#DFE1E6] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5B606A]">
            {t.galleryTitle}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onSurprise}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg bg-[#F2F3F5] text-[#17181C] hover:bg-[#E5E7EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#1C4E80]" />
              {t.btnSurprise}
            </button>
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg bg-[#F2F3F5] text-[#17181C] hover:bg-[#E5E7EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {t.btnCopy}
            </button>
            <button
              type="button"
              onClick={onSave}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-[#1C4E80] text-white hover:bg-[#163E66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {t.btnSave}
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={style.builtIn}
              title={style.builtIn ? t.toastCannotDeleteBuiltIn : t.btnDelete}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.btnDelete}
            </button>
          </div>
        </div>

        <div
          className="flex items-stretch gap-2.5 overflow-x-auto pb-1 studio-scroll"
          data-testid="styles-gallery-strip"
        >
          {allStyles.map((item) => {
            const selected = style.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectStyle(item)}
                className={`w-[104px] shrink-0 rounded-xl p-2 text-center transition-all cursor-pointer border ${
                  selected
                    ? 'bg-[#F2F7FF] border-[#1D6FD6] ring-1 ring-[#1D6FD6]/25'
                    : 'bg-[#FAFBFD] border-[#E5E7EC] hover:bg-white hover:border-[#C7CBD4]'
                }`}
              >
                <StyleThumbnail style={item} size={64} />
                <p className="text-[11px] font-semibold text-[#17181C] truncate mt-1">
                  {getStyleDisplayName(item, lang)}
                </p>
                <p className="text-[10px] text-[#7C828D] truncate">
                  {t.accessoryLabels[item.accessory]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Two-column desktop / stacked mobile Studio Card */}
      <div className="rounded-2xl bg-white border border-[#DFE1E6] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Preview Stage */}
        <div className="lg:col-span-5 space-y-4">
          <div
            onPointerDown={onTurnDown}
            onPointerMove={onTurnMove}
            onPointerUp={onTurnUp}
            onPointerCancel={onTurnUp}
            className="rounded-xl border border-[#DFE1E6] stage-paper p-3.5 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none select-none"
          >
            <div className="w-full flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-medium text-[#5B606A] truncate">
                {t.speciesNames[style.species]} · {t.dragToTurn}
              </span>
              <label
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#17181C] cursor-pointer select-none shrink-0"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={showBones}
                  onChange={(e) => setShowBones(e.target.checked)}
                  className="accent-[#1D6FD6] w-3.5 h-3.5 rounded cursor-pointer"
                />
                {t.showBones}
              </label>
            </div>

            <canvas
              ref={previewCanvasRef}
              data-testid="studio-preview-canvas"
              className="w-full max-w-[340px] h-[236px] block pointer-events-none"
            />
          </div>

          {/* Animation speed slider + 0.5x Slow-mo toggle */}
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#FAFBFD] border border-[#E5E7EC]">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="studio-anim-speed" className="font-medium text-[#5B606A]">
                  {t.animSpeedLabel}
                </label>
                <span className="font-mono tabular-nums text-[#17181C]">
                  {slowMo ? '0.50×' : `${animSpeed.toFixed(2)}×`}
                </span>
              </div>
              <input
                id="studio-anim-speed"
                type="range"
                min={0.75}
                max={1.5}
                step={0.05}
                value={animSpeed}
                disabled={slowMo}
                onChange={(e) => setAnimSpeed(parseFloat(e.target.value))}
                className="studio-slider w-full disabled:opacity-45"
              />
            </div>
            <button
              type="button"
              data-testid="slow-mo-toggle"
              aria-pressed={slowMo}
              onClick={() => setSlowMo((prev) => !prev)}
              className={`h-8 px-2.5 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                slowMo
                  ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                  : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
              }`}
            >
              {t.slowMoToggle}
            </button>
          </div>

          {/* All 26 pose/state chips grouped into Basic (16) + New Moves (10) */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5B606A]">
                  {t.poseBasicLabel}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#7C828D]">
                  {CORE_POSE_LIST.length}
                </span>
              </div>
              <div
                className="grid grid-cols-4 gap-1.5"
                role="group"
                aria-label={t.poseBasicLabel}
              >
                {CORE_POSE_LIST.map((pose) => {
                  const active = previewPose === pose;
                  return (
                    <button
                      key={pose}
                      type="button"
                      onClick={() => setPreviewPose(pose)}
                      className={`h-8 px-1.5 text-[11px] font-medium rounded-lg border transition-colors truncate cursor-pointer ${
                        active
                          ? 'bg-[#17181C] text-white border-[#17181C]'
                          : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                      }`}
                    >
                      {t.poseLabels[pose]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-[#ECEEF2]">
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-[#5B606A]">
                  {t.poseExtraLabel}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#7C828D]">
                  {EXTRA_POSE_LIST.length}
                </span>
              </div>
              <div
                className="grid grid-cols-4 sm:grid-cols-5 gap-1.5"
                role="group"
                aria-label={t.poseExtraLabel}
              >
                {EXTRA_POSE_LIST.map((pose) => {
                  const active = previewPose === pose;
                  return (
                    <button
                      key={pose}
                      type="button"
                      data-testid={`studio-pose-${pose}`}
                      onClick={() => setPreviewPose(pose)}
                      className={`h-8 px-1.5 text-[11px] font-medium rounded-lg border transition-colors truncate cursor-pointer ${
                        active
                          ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                          : 'bg-[#FAFBFD] text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                      }`}
                    >
                      {t.poseLabels[pose]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls Panel with Segmented Tabs (Стиль | Курсор) */}
        <div className="lg:col-span-7 space-y-5">
          <div
            className="inline-flex p-1 rounded-xl bg-[#F2F3F5] border border-[#E5E7EC]"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'style'}
              onClick={() => setActiveTab('style')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'style'
                  ? 'bg-white text-[#17181C] shadow-xs'
                  : 'text-[#5B606A] hover:text-[#17181C]'
              }`}
            >
              {t.tabStyle}
            </button>
            <button
              type="button"
              role="tab"
              data-testid="studio-tab-cursor"
              aria-selected={activeTab === 'cursor'}
              onClick={() => setActiveTab('cursor')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'cursor'
                  ? 'bg-white text-[#17181C] shadow-xs'
                  : 'text-[#5B606A] hover:text-[#17181C]'
              }`}
            >
              {t.tabCursor}
            </button>
            <button
              type="button"
              role="tab"
              data-testid="studio-tab-focus"
              aria-selected={activeTab === 'focus'}
              onClick={() => setActiveTab('focus')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'focus'
                  ? 'bg-white text-[#17181C] shadow-xs'
                  : 'text-[#5B606A] hover:text-[#17181C]'
              }`}
            >
              {lang === 'kk' ? 'Шабыт' : 'Focus'}
            </button>
          </div>

          {activeTab === 'focus' ? (
            <InspirationStudioPanel
              settings={inspirationSettings}
              lang={lang}
              onChange={onInspirationChange}
              onPreviewWhisper={(item) => {
                onPreviewWhisper(item);
                if (item) {
                  onNotify(getInspirationText(item, lang));
                }
              }}
              onNotify={onNotify}
            />
          ) : activeTab === 'style' ? (
            <div className="space-y-5">
              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="style-name-input" className="block text-xs font-semibold text-[#5B606A]">
                  {t.styleNameLabel}
                </label>
                <input
                  id="style-name-input"
                  type="text"
                  value={displayName}
                  placeholder={t.styleNamePlaceholder}
                  onChange={(e) => onNameChange(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-[#17181C] bg-[#F7F8FA] border border-[#DFE1E6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D6FD6]/30 focus:border-[#1D6FD6]"
                />
              </div>

              {/* Character selector */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.speciesLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SPECIES_LIST.map((sp) => {
                    const active = style.species === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => {
                          soundEngine.unlock();
                          onSelectSpecies(sp);
                        }}
                        className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                            : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                        }`}
                      >
                        {t.speciesNames[sp]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Coat pattern */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.patternLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PATTERN_LIST.map((pat) => {
                    const active = style.pattern === pat;
                    return (
                      <button
                        key={pat}
                        type="button"
                        onClick={() => onChange({ pattern: pat })}
                        className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#17181C] text-white border-[#17181C]'
                            : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                        }`}
                      >
                        {t.patternLabels[pat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color pickers: Main / Secondary / Inner Ear / Belly / Accessory / Eyes */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.colorsLabel}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'primaryColor' as const, label: t.primaryColor },
                    { key: 'secondaryColor' as const, label: t.secondaryColor },
                    { key: 'innerEarColor' as const, label: t.innerEarColor },
                    { key: 'bellyColor' as const, label: t.bellyColor },
                    { key: 'accessoryColor' as const, label: t.accessoryColor },
                    { key: 'eyeColor' as const, label: t.eyeColor },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#F7F8FA] border border-[#DFE1E6] cursor-pointer hover:border-[#C2C6D0] transition-colors"
                    >
                      <input
                        type="color"
                        value={style[item.key]}
                        onChange={(e) => onChange({ [item.key]: e.target.value })}
                        className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="text-xs font-medium text-[#17181C] truncate">
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Accessories */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.accessoryLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORY_LIST.map((acc) => {
                    const active = style.accessory === acc;
                    return (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => onChange({ accessory: acc })}
                        className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                            : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                        }`}
                      >
                        {t.accessoryLabels[acc]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Eye size, Pupil size, Body scale sliders + Nose toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-[#ECEEF2]">
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-eye-size" className="font-medium text-[#17181C]">
                      {t.eyeSize}
                    </label>
                    <span className="font-mono tabular-nums text-[#5B606A]">
                      {style.eyeSize.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="slider-eye-size"
                    type="range"
                    min={0.74}
                    max={1.38}
                    step={0.02}
                    value={style.eyeSize}
                    onChange={(e) => onChange({ eyeSize: parseFloat(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-pupil-size" className="font-medium text-[#17181C]">
                      {t.pupilSize}
                    </label>
                    <span className="font-mono tabular-nums text-[#5B606A]">
                      {Math.round(style.pupilSize * 100)}%
                    </span>
                  </div>
                  <input
                    id="slider-pupil-size"
                    type="range"
                    min={0.36}
                    max={0.86}
                    step={0.02}
                    value={style.pupilSize}
                    onChange={(e) => onChange({ pupilSize: parseFloat(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-scale" className="font-medium text-[#17181C]">
                      {t.scaleLabel}
                    </label>
                    <span className="font-mono tabular-nums text-[#5B606A]">
                      {style.scale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="slider-scale"
                    type="range"
                    min={0.65}
                    max={1.55}
                    step={0.05}
                    value={style.scale}
                    onChange={(e) => onChange({ scale: parseFloat(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={style.showNose}
                  onChange={(e) => onChange({ showNose: e.target.checked })}
                  className="accent-[#1C4E80] w-4 h-4 rounded cursor-pointer"
                />
                {t.showNose}
              </label>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Pointer dot size, Follow smoothness, Volume */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-dot-size" className="font-medium text-[#17181C]">
                      {t.anchorDotLabel}
                    </label>
                    <span className="font-mono tabular-nums text-[#5B606A]">
                      {style.anchorDotSize.toFixed(1)} px
                    </span>
                  </div>
                  <input
                    id="slider-dot-size"
                    type="range"
                    min={0}
                    max={8}
                    step={0.5}
                    value={style.anchorDotSize}
                    onChange={(e) => onChange({ anchorDotSize: parseFloat(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-smooth" className="font-medium text-[#17181C]">
                      {t.smoothnessLabel}
                    </label>
                    <span className="font-mono tabular-nums text-[#5B606A]">
                      {Math.round(style.smoothness * 100)}
                    </span>
                  </div>
                  <input
                    id="slider-smooth"
                    type="range"
                    min={0.08}
                    max={0.38}
                    step={0.01}
                    value={style.smoothness}
                    onChange={(e) => onChange({ smoothness: parseFloat(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              {/* Sticker border, Soft shadow, Global overlay */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 border-t border-[#ECEEF2]">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none pt-2">
                  <input
                    type="checkbox"
                    checked={style.showOutline}
                    onChange={(e) => onChange({ showOutline: e.target.checked })}
                    className="accent-[#1C4E80] w-4 h-4 rounded cursor-pointer"
                  />
                  {t.showOutline}
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none pt-2">
                  <input
                    type="checkbox"
                    checked={style.showShadow}
                    onChange={(e) => onChange({ showShadow: e.target.checked })}
                    className="accent-[#1C4E80] w-4 h-4 rounded cursor-pointer"
                  />
                  {t.showShadow}
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none pt-2">
                  <input
                    type="checkbox"
                    checked={globalActive}
                    onChange={onToggleGlobal}
                    className="accent-[#1C4E80] w-4 h-4 rounded cursor-pointer"
                  />
                  {t.globalModeDesc}
                </label>
              </div>

              {/* Volume & Master Mute */}
              <div className="space-y-2 pt-2 border-t border-[#ECEEF2]">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="studio-volume" className="font-semibold text-[#5B606A]">
                    {t.volume}
                  </label>
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className="text-xs font-medium text-[#1C4E80] hover:underline cursor-pointer"
                  >
                    {soundMuted ? t.soundOff : t.soundOn}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="studio-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={soundMuted ? 0 : volume}
                    onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                    className="studio-slider flex-1"
                  />
                  <span className="text-xs font-mono tabular-nums text-[#5B606A] w-10 text-right">
                    {soundMuted ? '0%' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>
              </div>

              {/* Per-reaction sound mutes */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.reactionSoundsLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(soundPrefs) as Array<keyof SoundReactionPrefs>).map((key) => {
                    const enabled = soundPrefs[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onToggleSoundPref(key)}
                        className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          enabled
                            ? 'bg-[#17181C] text-white border-[#17181C]'
                            : 'bg-white text-[#7C828D] border-[#DFE1E6] line-through'
                        }`}
                      >
                        {t.soundPrefLabels[key]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default toy preference */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#5B606A]">
                  {t.toyPrefLabel}
                </span>
                <div className="flex items-center gap-2">
                  {(['yarn', 'asyk'] as ToyKind[]).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onPreferredToyChange(kind)}
                      className={`h-8 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        preferredToy === kind
                          ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                          : 'bg-white text-[#17181C] border-[#DFE1E6] hover:bg-[#F2F3F5]'
                      }`}
                    >
                      {kind === 'yarn' ? t.throwYarn : t.throwAsyk}
                    </button>
                  ))}
                </div>
              </div>

              {/* JSON export/import + Reset defaults */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#ECEEF2]">
                <button
                  type="button"
                  onClick={onExport}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.btnExport}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {t.btnImport}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.btnReset}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImport(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
