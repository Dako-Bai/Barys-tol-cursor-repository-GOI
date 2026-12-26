import type { SoundCue, SoundReactionPrefs, SpeciesId } from './types';
import { DEFAULT_SOUND_PREFS } from './characters';

/**
 * Zero-dependency Web Audio API procedural sound & species voice synthesizer.
 * Supports master mute, volume (default 45%), per-reaction mute prefs, and
 * keyframe-synchronized sound cues with cooldown gating.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.45;
  private prefs: SoundReactionPrefs = { ...DEFAULT_SOUND_PREFS };
  private lastCueTime: Record<string, number> = {};

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public getVolume(): number {
    return this.volume;
  }

  public setPrefs(prefs: SoundReactionPrefs): void {
    this.prefs = { ...prefs };
  }

  public getPrefs(): SoundReactionPrefs {
    return { ...this.prefs };
  }

  public unlock(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ready(category?: keyof SoundReactionPrefs): AudioContext | null {
    if (this.muted || this.volume <= 0.001) return null;
    if (category && !this.prefs[category]) return null;
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private allowCue(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastCueTime[key] ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.lastCueTime[key] = now;
    return true;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 0.16,
    delay = 0,
    category?: keyof SoundReactionPrefs,
  ): void {
    const ctx = this.ready(category);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

      const peak = this.volume * gainScale;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.025, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // graceful silent fallback
    }
  }

  public playCue(cue: SoundCue): void {
    switch (cue) {
      case 'footstep':
        if (this.allowCue('footstep', 135)) {
          this.playTone(170 + Math.random() * 45, 95, 0.032, 'triangle', 0.045, 0, 'tap');
        }
        break;
      case 'hopLaunch':
        if (this.allowCue('hopLaunch', 120)) {
          this.playTone(230, 520, 0.11, 'sine', 0.09, 0, 'tap');
        }
        break;
      case 'hopLand':
        if (this.allowCue('hopLand', 120)) {
          this.playTone(185, 88, 0.07, 'triangle', 0.08, 0, 'tap');
        }
        break;
      case 'happyChime':
        if (this.allowCue('happyChime', 200)) {
          this.playTone(580, 760, 0.09, 'sine', 0.08, 0, 'purr');
          this.playTone(760, 980, 0.12, 'triangle', 0.065, 0.06, 'purr');
        }
        break;
      case 'digTap':
        if (this.allowCue('digTap', 90)) {
          this.playTone(360 + Math.random() * 90, 190, 0.048, 'triangle', 0.085, 0, 'tap');
        }
        break;
      case 'pounce':
        if (this.allowCue('pounce', 220)) {
          this.playTone(280, 680, 0.12, 'triangle', 0.095, 0, 'toy');
          this.playTone(620, 820, 0.08, 'sine', 0.06, 0.06, 'toy');
        }
        break;
      case 'yawn':
        if (this.allowCue('yawn', 500)) {
          this.playTone(390, 210, 0.38, 'sine', 0.075, 0, 'sleep');
        }
        break;
      case 'shakeOff':
        if (this.allowCue('shakeOff', 350)) {
          for (let i = 0; i < 4; i++) {
            this.playTone(340 + i * 60, 190 + i * 35, 0.04, 'triangle', 0.05, i * 0.06, 'dizzy');
          }
        }
        break;
      case 'sniff':
        if (this.allowCue('sniff', 400)) {
          this.playTone(260, 420, 0.04, 'sine', 0.045, 0, 'tap');
          this.playTone(290, 460, 0.04, 'sine', 0.04, 0.11, 'tap');
        }
        break;
      case 'wave':
        if (this.allowCue('wave', 350)) {
          this.playTone(520, 690, 0.09, 'sine', 0.085, 0, 'voice');
          this.playTone(690, 860, 0.11, 'sine', 0.075, 0.085, 'voice');
        }
        break;
      case 'curious':
        if (this.allowCue('curious', 450)) {
          this.playTone(410, 660, 0.12, 'sine', 0.075, 0, 'voice');
        }
        break;
      case 'purrPulse':
        if (this.allowCue('purrPulse', 480)) {
          this.playTone(95, 108, 0.24, 'triangle', 0.045, 0, 'purr');
        }
        break;
      case 'toyBounce':
        this.playToyBounce();
        break;
    }
  }

  public playTap(): void {
    this.playTone(340, 170, 0.065, 'triangle', 0.14, 0, 'tap');
  }

  public playDoubleTap(): void {
    this.playTone(420, 260, 0.07, 'triangle', 0.13, 0, 'tap');
    this.playTone(540, 380, 0.08, 'sine', 0.12, 0.07, 'tap');
  }

  public playScroll(): void {
    this.playTone(290, 440, 0.045, 'sine', 0.08, 0, 'roll');
  }

  public playSwitch(): void {
    this.playTone(520, 680, 0.09, 'sine', 0.11);
    this.playTone(680, 880, 0.1, 'triangle', 0.08, 0.055);
  }

  public playPurr(): void {
    const ctx = this.ready('purr');
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(92, now);
      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(this.volume * 0.055, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.1, now + 0.12);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.72);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.75);
      osc.stop(now + 0.75);
    } catch {
      // ignore
    }
  }

  public playDizzy(): void {
    this.playTone(820, 300, 0.24, 'sine', 0.13, 0, 'dizzy');
    this.playTone(300, 720, 0.22, 'sine', 0.12, 0.22, 'dizzy');
    this.playTone(1040, 1280, 0.11, 'triangle', 0.08, 0.44, 'dizzy');
    this.playTone(1240, 1480, 0.11, 'triangle', 0.07, 0.56, 'dizzy');
  }

  public playSleep(): void {
    this.playTone(392, 370, 0.36, 'sine', 0.09, 0, 'sleep');
    this.playTone(330, 310, 0.44, 'sine', 0.08, 0.18, 'sleep');
  }

  public playToyBounce(): void {
    if (!this.allowCue('toyBounce', 75)) return;
    this.playTone(210, 410, 0.08, 'triangle', 0.11, 0, 'toy');
  }

  public playVoice(species: SpeciesId): void {
    switch (species) {
      case 'barys':
        this.playTone(430, 620, 0.14, 'triangle', 0.13, 0, 'voice');
        this.playTone(620, 360, 0.18, 'sine', 0.12, 0.12, 'voice');
        break;
      case 'qulyn':
        this.playTone(540, 780, 0.09, 'triangle', 0.11, 0, 'voice');
        this.playTone(760, 640, 0.08, 'triangle', 0.1, 0.08, 'voice');
        this.playTone(640, 520, 0.14, 'sine', 0.1, 0.15, 'voice');
        break;
      case 'bota':
        this.playTone(190, 235, 0.24, 'sine', 0.15, 0, 'voice');
        this.playTone(235, 175, 0.24, 'triangle', 0.1, 0.2, 'voice');
        break;
      case 'buzau':
        this.playTone(165, 210, 0.18, 'triangle', 0.15, 0, 'voice');
        this.playTone(210, 155, 0.26, 'sawtooth', 0.055, 0.16, 'voice');
        break;
      case 'qozy':
        this.playTone(390, 450, 0.09, 'triangle', 0.12, 0, 'voice');
        this.playTone(450, 380, 0.09, 'triangle', 0.11, 0.09, 'voice');
        this.playTone(420, 340, 0.12, 'triangle', 0.09, 0.18, 'voice');
        break;
      case 'laq':
        this.playTone(520, 620, 0.08, 'triangle', 0.11, 0, 'voice');
        this.playTone(610, 490, 0.08, 'triangle', 0.1, 0.07, 'voice');
        this.playTone(560, 450, 0.11, 'sine', 0.09, 0.14, 'voice');
        break;
      case 'cat':
        this.playTone(480, 740, 0.14, 'sine', 0.13, 0, 'voice');
        this.playTone(740, 440, 0.22, 'sine', 0.12, 0.12, 'voice');
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
