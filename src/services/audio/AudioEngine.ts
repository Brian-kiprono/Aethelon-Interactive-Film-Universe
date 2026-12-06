import type { SceneId, UserPreferences } from '../../types/universe';

class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private effectsGain: GainNode | null = null;

  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private currentScene: SceneId | null = null;
  private prefs: UserPreferences = {
    quality: 'balanced',
    masterVolume: 0.7,
    musicVolume: 0.65,
    ambientVolume: 0.75,
    effectsVolume: 0.8,
    muted: false,
    reducedMotion: false,
    updatedAt: 0,
  };

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.effectsGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.effectsGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyGains();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay blocked until user gesture; handled gracefully
      });
    }
    return this.ctx.state === 'running' || this.ctx.state === 'suspended';
  }

  public unlock(): void {
    const ok = this.ensureContext();
    if (ok && this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (this.currentScene && this.activeNodes.length === 0) {
      const s = this.currentScene;
      this.currentScene = null;
      this.setSceneSoundscape(s);
    }
  }

  public updatePreferences(next: UserPreferences): void {
    this.prefs = next;
    this.applyGains();
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambientGain || !this.effectsGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const masterTarget = this.prefs.muted ? 0 : this.prefs.masterVolume;
    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.08);
    this.musicGain.gain.setTargetAtTime(this.prefs.musicVolume * 0.32, now, 0.12);
    this.ambientGain.gain.setTargetAtTime(this.prefs.ambientVolume * 0.28, now, 0.12);
    this.effectsGain.gain.setTargetAtTime(this.prefs.effectsVolume * 0.45, now, 0.05);
  }

  public stopAllBeds(): void {
    for (const timer of this.activeTimers) {
      window.clearInterval(timer);
    }
    this.activeTimers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Node already stopped
      }
    }
    this.activeNodes = [];
  }

  private createNoiseBuffer(seconds = 3): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }
    return buffer;
  }

  public setSceneSoundscape(sceneId: SceneId): void {
    if (this.currentScene === sceneId && this.activeNodes.length > 0) return;
    this.currentScene = sceneId;
    this.stopAllBeds();

    if (!this.ensureContext() || !this.ctx || !this.musicGain || !this.ambientGain) return;

    const now = this.ctx.currentTime;

    // Select harmonic chord frequencies & ambient filter color per world
    const profiles: Record<
      SceneId,
      { notes: number[]; wave: OscillatorType; filterFreq: number; noiseFreq: number; noiseQ: number }
    > = {
      hub: { notes: [110, 164.81, 220, 277.18], wave: 'sine', filterFreq: 480, noiseFreq: 220, noiseQ: 0.7 },
      'last-frontier': { notes: [73.42, 110, 146.83, 219], wave: 'triangle', filterFreq: 360, noiseFreq: 340, noiseQ: 2.1 },
      'forgotten-kingdom': { notes: [98, 146.83, 196, 293.66], wave: 'sine', filterFreq: 620, noiseFreq: 680, noiseQ: 0.6 },
      'city-never-sleeps': { notes: [65.41, 98, 130.81, 155.56], wave: 'sawtooth', filterFreq: 280, noiseFreq: 1450, noiseQ: 0.5 },
      'silent-ocean': { notes: [55, 82.41, 123.47, 164.81], wave: 'sine', filterFreq: 240, noiseFreq: 170, noiseQ: 1.4 },
      'final-hour': { notes: [87.31, 130.81, 174.61, 220], wave: 'triangle', filterFreq: 440, noiseFreq: 510, noiseQ: 1.6 },
    };

    const profile = profiles[sceneId];

    // Harmonic music pad
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(profile.filterFreq, now);
    padFilter.connect(this.musicGain);
    this.activeNodes.push(padFilter);

    profile.notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = profile.wave;
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 1.5) * 4, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18 / profile.notes.length, now + 1.8);
      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      this.activeNodes.push(osc, gain);
    });

    // Filtered ambient noise bed (wind / rain / water current)
    const noiseBuf = this.createNoiseBuffer(3);
    if (noiseBuf) {
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = sceneId === 'city-never-sleeps' ? 'bandpass' : 'lowpass';
      noiseFilter.frequency.setValueAtTime(profile.noiseFreq, now);
      noiseFilter.Q.setValueAtTime(profile.noiseQ, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(0.35, now + 1.5);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ambientGain);
      noiseSrc.start(now);
      this.activeNodes.push(noiseSrc, noiseFilter, noiseGain);
    }

    // Subtle sonar ping for Silent Ocean or alien chime for Last Frontier
    if (sceneId === 'silent-ocean' || sceneId === 'last-frontier') {
      const timer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.prefs.muted) return;
        this.playTone(sceneId === 'silent-ocean' ? 587.33 : 440, 1.4, 0.08, 'sine');
      }, 9000);
      this.activeTimers.push(timer);
    }
  }

  public playTone(
    freq: number,
    duration = 0.45,
    peak = 0.25,
    type: OscillatorType = 'sine',
  ): void {
    if (!this.ensureContext() || !this.ctx || !this.effectsGain || this.prefs.muted) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public playInteractChime(): void {
    this.playTone(523.25, 0.35, 0.22, 'sine');
    window.setTimeout(() => this.playTone(783.99, 0.5, 0.18, 'triangle'), 90);
  }

  public playEventSwell(): void {
    this.playTone(130.81, 1.2, 0.28, 'triangle');
    window.setTimeout(() => this.playTone(261.63, 1.0, 0.2, 'sine'), 140);
    window.setTimeout(() => this.playTone(392.0, 1.2, 0.16, 'sine'), 280);
  }

  public playPortalTransition(): void {
    this.playTone(196.0, 0.9, 0.26, 'sine');
    window.setTimeout(() => this.playTone(293.66, 0.9, 0.22, 'sine'), 110);
  }

  public dispose(): void {
    this.stopAllBeds();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioEngine = new SpatialAudioEngine();
