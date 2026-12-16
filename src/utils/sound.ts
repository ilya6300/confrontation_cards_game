// Atmospheric Adaptive Web Audio Engine & Tactical Combat SFX Synthesizer

export type AmbientScene =
  | 'menu'
  | 'campaign_map'
  | 'cutscene'
  | 'battle_prep'
  | 'battle_combat'
  | 'battle_intense';

export type CombatArchetype =
  | 'sniper_tracer'
  | 'lightning'
  | 'toxic'
  | 'artillery'
  | 'shield_dome'
  | 'holy_purge'
  | 'arcane_ritual'
  | 'melee_strike';

export type CombatStatusSoundKind =
  | 'destroy'
  | 'armor_break'
  | 'dodge'
  | 'reduce_rank'
  | 'cancel'
  | 'disable'
  | 'protect'
  | 'revive'
  | 'evacuate';

export interface CardCombatSfxOptions {
  targetCount?: number;
  speedFactor?: number;
}

export interface AudioSettings {
  isMuted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

const AUDIO_STORAGE_KEY = 'card_game_audio_settings_v1';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  isMuted: false,
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.62,
  sfxVolume: 0.85,
};

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0.5;
  return Math.max(0, Math.min(1, val));
}

function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : DEFAULT_AUDIO_SETTINGS.isMuted,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_AUDIO_SETTINGS.musicEnabled,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clamp01(parsed.musicVolume)
          : DEFAULT_AUDIO_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clamp01(parsed.sfxVolume)
          : DEFAULT_AUDIO_SETTINGS.sfxVolume,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

// D-minor / Phrygian dark cinematic chord voicings (Hz)
const DARK_PAD_CHORDS: number[][] = [
  [73.42, 110.0, 174.61, 220.0], // Dm (D2 A2 F3 A3)
  [58.27, 116.54, 174.61, 220.0], // Bbmaj7 (Bb1 Bb2 F3 A3)
  [65.41, 130.81, 155.56, 196.0], // Cm / G-tension
  [55.0, 110.0, 164.81, 185.0], // A7sus/Phrygian dark pull
];

const BATTLE_BASS_PATTERN = [
  73.42, // D2
  73.42,
  77.78, // Eb2 (Phrygian dark tension)
  73.42,
  87.31, // F2
  73.42,
  65.41, // C2
  55.0, // A1
];

type SettingsListener = (settings: AudioSettings) => void;

class AtmosphericSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturnGain: GainNode | null = null;

  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  // Continuous ambient bed nodes
  private ambientActive = false;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneLfo: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private windGain: GainNode | null = null;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private stepCount = 0;
  private lastPadTime = 0;
  private lastAccentTime = 0;
  private lastHoverTime = 0;

  private currentScene: AmbientScene = 'menu';
  private settings: AudioSettings = loadAudioSettings();
  private listeners = new Set<SettingsListener>();
  private unlockBound = false;

  constructor() {
    this.bindFirstGestureUnlock();
  }

  private bindFirstGestureUnlock(): void {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.ensureContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume().then(() => {
            this.syncAmbientPlayback();
          }).catch(() => {});
        } else {
          this.syncAmbientPlayback();
        }
      }
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;

    // White noise buffer
    const white = ctx.createBuffer(1, length, sampleRate);
    const whiteData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      whiteData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuffer = white;

    // Stereo pink-ish noise buffer (Paul Kellet filter) for warm atmospheric wind & thunder
    const pink = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = pink.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
    this.pinkNoiseBuffer = pink;
  }

  private createReverbImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const duration = 1.15;
    const length = Math.floor(sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Tight tactical hall decay (avoids muddy low-mid resonance build-up)
        const env = Math.pow(1 - t, 3.1);
        const raw = (Math.random() * 2 - 1) * env;
        prev = prev * 0.45 + raw * 0.55;
        channelData[i] = prev * 0.85;
      }
    }
    return impulse;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Master output limiter/compressor so stacked explosions & chords stay clean without pumping
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-11, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.22, ctx.currentTime);

        const master = ctx.createGain();
        master.gain.setValueAtTime(this.settings.isMuted ? 0 : 0.92, ctx.currentTime);

        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(
          this.settings.musicEnabled ? this.settings.musicVolume * 0.56 : 0,
          ctx.currentTime
        );

        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(
          this.settings.sfxEnabled ? this.settings.sfxVolume * 0.88 : 0,
          ctx.currentTime
        );

        const reverb = ctx.createConvolver();
        reverb.buffer = this.createReverbImpulse(ctx);
        const reverbHighpass = ctx.createBiquadFilter();
        reverbHighpass.type = 'highpass';
        reverbHighpass.frequency.setValueAtTime(280, ctx.currentTime);
        const reverbReturn = ctx.createGain();
        reverbReturn.gain.setValueAtTime(0.3, ctx.currentTime);

        musicBus.connect(master);
        sfxBus.connect(master);
        reverb.connect(reverbHighpass);
        reverbHighpass.connect(reverbReturn);
        reverbReturn.connect(master);

        master.connect(compressor);
        compressor.connect(ctx.destination);

        this.compressor = compressor;
        this.masterGain = master;
        this.musicBus = musicBus;
        this.sfxBus = sfxBus;
        this.reverbNode = reverb;
        this.reverbReturnGain = reverbReturn;

        this.createNoiseBuffers(ctx);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitSettings(): void {
    const snap = this.getSettings();
    saveAudioSettings(snap);
    this.applyGainLevels();
    this.syncAmbientPlayback();
    this.listeners.forEach((fn) => fn(snap));
  }

  private applyGainLevels(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.settings.isMuted ? 0 : 0.92, now, 0.04);
    }
    if (this.musicBus) {
      const targetMusic = this.settings.musicEnabled ? this.settings.musicVolume * 0.56 : 0;
      this.musicBus.gain.setTargetAtTime(targetMusic, now, 0.14);
    }
    if (this.sfxBus) {
      const targetSfx = this.settings.sfxEnabled ? this.settings.sfxVolume * 0.88 : 0;
      this.sfxBus.gain.setTargetAtTime(targetSfx, now, 0.03);
    }
  }

  public updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    this.ensureContext();
    this.settings = {
      ...this.settings,
      ...patch,
      musicVolume:
        patch.musicVolume !== undefined ? clamp01(patch.musicVolume) : this.settings.musicVolume,
      sfxVolume:
        patch.sfxVolume !== undefined ? clamp01(patch.sfxVolume) : this.settings.sfxVolume,
    };
    this.emitSettings();
    return this.getSettings();
  }

  public toggleMute(): boolean {
    this.updateSettings({ isMuted: !this.settings.isMuted });
    return this.settings.isMuted;
  }

  public getMuted(): boolean {
    return this.settings.isMuted;
  }

  /**
   * Switches the adaptive ambient soundtrack scene with smooth filter & rhythmic transitions.
   */
  public setScene(scene: AmbientScene): void {
    if (this.currentScene === scene) return;
    this.currentScene = scene;
    this.stepCount = 0;

    if (this.ctx && this.ambientActive) {
      this.applySceneBedTuning();
      this.restartSceneScheduler();
    }
  }

  private applySceneBedTuning(): void {
    if (!this.ctx || !this.droneGain || !this.droneFilter || !this.windGain || !this.windFilter) {
      return;
    }
    const now = this.ctx.currentTime;

    switch (this.currentScene) {
      case 'menu':
        this.droneGain.gain.setTargetAtTime(0.28, now, 0.65);
        this.droneFilter.frequency.setTargetAtTime(165, now, 0.65);
        this.windGain.gain.setTargetAtTime(0.16, now, 0.65);
        this.windFilter.frequency.setTargetAtTime(340, now, 0.65);
        break;
      case 'campaign_map':
        this.droneGain.gain.setTargetAtTime(0.24, now, 0.6);
        this.droneFilter.frequency.setTargetAtTime(140, now, 0.6);
        this.windGain.gain.setTargetAtTime(0.11, now, 0.6);
        this.windFilter.frequency.setTargetAtTime(480, now, 0.6);
        break;
      case 'cutscene':
        this.droneGain.gain.setTargetAtTime(0.22, now, 0.45);
        this.droneFilter.frequency.setTargetAtTime(125, now, 0.45);
        this.windGain.gain.setTargetAtTime(0.08, now, 0.45);
        this.windFilter.frequency.setTargetAtTime(260, now, 0.45);
        break;
      case 'battle_prep':
        this.droneGain.gain.setTargetAtTime(0.26, now, 0.45);
        this.droneFilter.frequency.setTargetAtTime(175, now, 0.45);
        this.windGain.gain.setTargetAtTime(0.13, now, 0.45);
        this.windFilter.frequency.setTargetAtTime(400, now, 0.45);
        break;
      case 'battle_combat':
        this.droneGain.gain.setTargetAtTime(0.3, now, 0.35);
        this.droneFilter.frequency.setTargetAtTime(235, now, 0.35);
        this.windGain.gain.setTargetAtTime(0.14, now, 0.35);
        this.windFilter.frequency.setTargetAtTime(520, now, 0.35);
        break;
      case 'battle_intense':
        this.droneGain.gain.setTargetAtTime(0.34, now, 0.3);
        this.droneFilter.frequency.setTargetAtTime(300, now, 0.3);
        this.windGain.gain.setTargetAtTime(0.18, now, 0.3);
        this.windFilter.frequency.setTargetAtTime(640, now, 0.3);
        break;
    }
  }

  private syncAmbientPlayback(): void {
    const shouldPlay =
      !this.settings.isMuted &&
      this.settings.musicEnabled &&
      this.settings.musicVolume > 0.005 &&
      this.ctx !== null &&
      this.ctx.state === 'running';

    if (shouldPlay && !this.ambientActive) {
      this.startAmbientBed();
    } else if (!shouldPlay && this.ambientActive) {
      this.stopAmbientBed();
    }
  }

  private startAmbientBed(): void {
    if (!this.ctx || !this.musicBus || !this.pinkNoiseBuffer || this.ambientActive) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Sub-rift foundation drone (D1 + A1 detuned low-pass oscillators)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(160, now);
    droneFilter.Q.setValueAtTime(2.4, now);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(36.71, now); // D1
    const osc1SubGain = ctx.createGain();
    osc1SubGain.gain.setValueAtTime(0.55, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(55.12, now); // A1 subtly detuned
    const osc2SubGain = ctx.createGain();
    osc2SubGain.gain.setValueAtTime(0.45, now);

    const droneLfo = ctx.createOscillator();
    droneLfo.type = 'sine';
    droneLfo.frequency.setValueAtTime(0.065, now);
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.setValueAtTime(48, now);
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneFilter.frequency);

    osc1.connect(osc1SubGain);
    osc2.connect(osc2SubGain);
    osc1SubGain.connect(droneFilter);
    osc2SubGain.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.musicBus);

    // 2. Continuous stereo atmospheric warzone wind / dimensional haze
    const windSource = ctx.createBufferSource();
    windSource.buffer = this.pinkNoiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(360, now);
    windFilter.Q.setValueAtTime(0.55, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.09, now);
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.setValueAtTime(70, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, now);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.musicBus);
    if (this.reverbNode) {
      const windRevSend = ctx.createGain();
      windRevSend.gain.setValueAtTime(0.1, now);
      windGain.connect(windRevSend);
      windRevSend.connect(this.reverbNode);
    }

    osc1.start(now);
    osc2.start(now);
    droneLfo.start(now);
    windSource.start(now);
    windLfo.start(now);

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneFilter = droneFilter;
    this.droneLfo = droneLfo;
    this.droneGain = droneGain;
    this.windSource = windSource;
    this.windFilter = windFilter;
    this.windLfo = windLfo;
    this.windGain = windGain;
    this.ambientActive = true;
    this.lastPadTime = 0;
    this.lastAccentTime = now;

    this.applySceneBedTuning();
    this.restartSceneScheduler();
  }

  private stopAmbientBed(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    const safeStop = (node: AudioScheduledSourceNode | null) => {
      if (!node) return;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // already stopped
      }
    };

    safeStop(this.droneOsc1);
    safeStop(this.droneOsc2);
    safeStop(this.droneLfo);
    safeStop(this.windSource);
    safeStop(this.windLfo);

    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneFilter = null;
    this.droneLfo = null;
    this.droneGain = null;
    this.windSource = null;
    this.windFilter = null;
    this.windLfo = null;
    this.windGain = null;
    this.ambientActive = false;
  }

  private restartSceneScheduler(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (!this.ambientActive) return;

    const tickMs =
      this.currentScene === 'battle_intense'
        ? 258
        : this.currentScene === 'battle_combat'
        ? 305
        : this.currentScene === 'battle_prep'
        ? 350
        : 650;

    // Trigger an initial dark pad immediately if quiet
    this.onAmbientTick();
    this.schedulerTimer = setInterval(() => this.onAmbientTick(), tickMs);
  }

  private onAmbientTick(): void {
    if (
      !this.ctx ||
      !this.musicBus ||
      !this.ambientActive ||
      this.settings.isMuted ||
      !this.settings.musicEnabled
    ) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const step = this.stepCount++;

    // Evolving dark orchestral-industrial pad chords across all scenes
    const padInterval =
      this.currentScene === 'cutscene'
        ? 7.2
        : this.currentScene === 'battle_intense'
        ? 4.6
        : 6.0;

    if (now - this.lastPadTime >= padInterval) {
      this.lastPadTime = now;
      const chordIdx = Math.floor(now / padInterval) % DARK_PAD_CHORDS.length;
      const chord = DARK_PAD_CHORDS[chordIdx];
      const padGain =
        this.currentScene === 'cutscene'
          ? 0.075
          : this.currentScene === 'menu'
          ? 0.115
          : 0.095;
      this.playAmbientPadChord(chord, padInterval + 1.4, padGain);
    }

    // Scene-specific rhythmic & atmospheric motifs
    if (this.currentScene === 'menu') {
      if (now - this.lastAccentTime >= 9.5) {
        this.lastAccentTime = now;
        this.playDistantSteelChime(step % 2 === 0 ? 587.33 : 659.25); // D5 / E5
      }
    } else if (this.currentScene === 'campaign_map') {
      if (now - this.lastAccentTime >= 4.8) {
        this.lastAccentTime = now;
        this.playTacticalSonarPing();
      }
    } else if (this.currentScene === 'battle_prep') {
      // Tactical heartbeat double-thump + clockwork pulse
      const beat = step % 8;
      if (beat === 0 || beat === 1) {
        this.playWarDrumKick(beat === 0 ? 0.24 : 0.14, beat === 0 ? 58 : 48);
      }
      if (beat === 4) {
        this.playIndustrialTick(0.055, 1650);
      }
    } else if (this.currentScene === 'battle_combat') {
      const beat = step % 8;
      if (beat === 0 || beat === 3 || beat === 4) {
        this.playWarDrumKick(beat === 0 ? 0.34 : 0.22, 62);
      }
      if (beat === 2 || beat === 6) {
        this.playMetallicSnare(0.11);
      }
      if (beat % 2 === 1) {
        this.playIndustrialTick(0.045, 2200);
      }
      this.playOstinatoBass(BATTLE_BASS_PATTERN[beat], 0.24, 0.13);
    } else if (this.currentScene === 'battle_intense') {
      const beat = step % 8;
      if (beat === 0 || beat === 2 || beat === 3 || beat === 5) {
        this.playWarDrumKick(beat === 0 ? 0.42 : 0.28, 66);
      }
      if (beat === 2 || beat === 6 || beat === 7) {
        this.playMetallicSnare(beat === 7 ? 0.08 : 0.16);
      }
      this.playIndustrialTick(beat % 2 === 0 ? 0.07 : 0.04, beat % 2 === 0 ? 2900 : 2100);
      this.playOstinatoBass(BATTLE_BASS_PATTERN[beat], 0.21, 0.18);
    }
  }

  private playAmbientPadChord(freqs: number[], duration: number, level: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(840, now + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(420, now + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(level, now + duration * 0.32);
    env.gain.setValueAtTime(level * 0.85, now + duration * 0.68);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(env);
    env.connect(this.musicBus);
    if (this.reverbNode) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.45, now);
      env.connect(revSend);
      revSend.connect(this.reverbNode);
    }

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * (4 + idx * 2), now);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.34 : 0.16, now);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.08);
    });
  }

  private playDistantSteelChime(freq: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [1, 2.756].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.02, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 3.2 : 1.5));
      osc.connect(g);
      g.connect(this.musicBus!);
      if (this.reverbNode) {
        g.connect(this.reverbNode);
      }
      osc.start(now);
      osc.stop(now + 3.4);
    });
  }

  private playTacticalSonarPing(): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, now); // D6 tactical ping

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1175, now);
    filter.Q.setValueAtTime(8, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicBus);
    if (this.reverbNode) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.6, now);
      g.connect(revSend);
      revSend.connect(this.reverbNode);
    }

    osc.start(now);
    osc.stop(now + 0.7);
  }

  private playWarDrumKick(gainLevel: number, startFreq: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq * 2.1, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.58, now + 0.18);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playMetallicSnare(gainLevel: number): void {
    if (!this.ctx || !this.musicBus || !this.whiteNoiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.whiteNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, now);
    bp.Q.setValueAtTime(1.8, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    noise.connect(bp);
    bp.connect(g);
    g.connect(this.musicBus);
    if (this.reverbNode) {
      const rev = ctx.createGain();
      rev.gain.setValueAtTime(0.35, now);
      g.connect(rev);
      rev.connect(this.reverbNode);
    }

    noise.start(now);
    noise.stop(now + 0.16);
  }

  private playIndustrialTick(gainLevel: number, freq: number): void {
    if (!this.ctx || !this.musicBus || !this.whiteNoiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.whiteNoiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    noise.connect(hp);
    hp.connect(g);
    g.connect(this.musicBus);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  private playOstinatoBass(freq: number, dur: number, level: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(135, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  // =========================================================================
  // UTILITY HELPERS FOR SFX SYNTHESIS
  // =========================================================================

  private canPlaySfx(): boolean {
    if (this.settings.isMuted || !this.settings.sfxEnabled || this.settings.sfxVolume <= 0.005) {
      return false;
    }
    const ctx = this.ensureContext();
    return Boolean(ctx && this.sfxBus);
  }

  private triggerNoiseBurst(opts: {
    duration: number;
    delay?: number;
    gain: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    pink?: boolean;
    reverbSend?: number;
  }): void {
    if (!this.ctx || !this.sfxBus) return;
    const buf = opts.pink ? this.pinkNoiseBuffer : this.whiteNoiseBuffer;
    if (!buf) return;

    const ctx = this.ctx;
    const start = ctx.currentTime + (opts.delay ?? 0);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const maxOffset = Math.max(0, buf.duration - opts.duration - 0.05);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(opts.freqStart, start);
    if (opts.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.freqEnd),
        start + opts.duration
      );
    }
    if (opts.q !== undefined) {
      filter.Q.setValueAtTime(opts.q, start);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(opts.gain, start + Math.min(0.018, opts.duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);

    if (opts.reverbSend && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(opts.reverbSend, start);
      g.connect(send);
      send.connect(this.reverbNode);
    }

    src.start(start, offset, opts.duration + 0.04);
    src.stop(start + opts.duration + 0.04);
  }

  private triggerTone(opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    duration: number;
    delay?: number;
    gain: number;
    attack?: number;
    reverbSend?: number;
    filterCutoff?: number;
  }): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + (opts.delay ?? 0);
    const attack = opts.attack ?? 0.008;

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(20, opts.freqStart), start);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.freqEnd),
        start + opts.duration
      );
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(opts.gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);

    if (opts.filterCutoff) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(opts.filterCutoff, start);
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(this.sfxBus);

    if (opts.reverbSend && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(opts.reverbSend, start);
      g.connect(send);
      send.connect(this.reverbNode);
    }

    osc.start(start);
    osc.stop(start + opts.duration + 0.04);
  }

  // =========================================================================
  // UI & CARD FOLEY
  // =========================================================================

  /** UI clicks intentionally silent so only card placement & combat SFX play */
  public playSelect(): void {
    // intentionally silent
  }

  public playUiClick(): void {
    // intentionally silent
  }

  /** Dry tactile cardboard placement slap when staging a card */
  public playCardStage(): void {
    if (!this.canPlaySfx()) return;
    this.triggerNoiseBurst({
      duration: 0.024,
      gain: 0.14,
      filterType: 'bandpass',
      freqStart: 1650,
      q: 0.8,
    });
    this.triggerTone({
      type: 'triangle',
      freqStart: 125,
      freqEnd: 78,
      duration: 0.028,
      gain: 0.2,
      attack: 0.002,
    });
  }

  /** Soft dry card lift when returning a staged card to hand */
  public playCardUnstage(): void {
    if (!this.canPlaySfx()) return;
    this.triggerNoiseBurst({
      duration: 0.028,
      gain: 0.1,
      filterType: 'bandpass',
      freqStart: 1400,
      freqEnd: 850,
      q: 0.7,
    });
  }

  /** Ultra-subtle dry paper rustle on card hover */
  public playCardHover(): void {
    if (!this.canPlaySfx()) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 68) return;
    this.lastHoverTime = now;

    this.triggerNoiseBurst({
      duration: 0.018,
      gain: 0.038,
      filterType: 'highpass',
      freqStart: 2800 + Math.random() * 350,
    });
  }

  /** Crisp dry card flip & table snap (throttled across staggered reveals) */
  public playCardFlip(staggerIndex = 0): void {
    if (!this.canPlaySfx()) return;
    if (staggerIndex >= 3) return;
    const delay = staggerIndex * 0.068;
    const gainScale = 1 - staggerIndex * 0.22;

    this.triggerNoiseBurst({
      duration: 0.055,
      delay,
      gain: 0.14 * gainScale,
      filterType: 'bandpass',
      freqStart: 1350,
      q: 0.65,
    });
    this.triggerTone({
      type: 'triangle',
      freqStart: 135,
      freqEnd: 85,
      duration: 0.026,
      delay: delay + 0.03,
      gain: 0.14 * gainScale,
      attack: 0.002,
    });
  }

  /** Dramatic war-horn & heavy lock impact when battle begins */
  public playBattleStart(): void {
    if (!this.canPlaySfx()) return;
    // Deep sub-impact
    this.triggerTone({
      type: 'sine',
      freqStart: 115,
      freqEnd: 34,
      duration: 0.45,
      gain: 0.42,
      attack: 0.005,
      reverbSend: 0.3,
    });
    // Dark industrial brass fifth (D2 + A2)
    this.triggerTone({
      type: 'sawtooth',
      freqStart: 73.42,
      freqEnd: 71.5,
      duration: 0.62,
      gain: 0.18,
      attack: 0.04,
      filterCutoff: 420,
      reverbSend: 0.55,
    });
    this.triggerTone({
      type: 'sawtooth',
      freqStart: 110.0,
      freqEnd: 108.5,
      duration: 0.58,
      delay: 0.04,
      gain: 0.15,
      attack: 0.04,
      filterCutoff: 560,
      reverbSend: 0.55,
    });
    // Metallic clash
    this.triggerNoiseBurst({
      duration: 0.18,
      gain: 0.22,
      filterType: 'bandpass',
      freqStart: 1800,
      freqEnd: 520,
      q: 1.5,
      reverbSend: 0.4,
    });
  }

  // =========================================================================
  // ARCHETYPE-MATCHED COMBAT SFX (SYNCED WITH BattleVfxLayer)
  // =========================================================================

  public playCombatArchetype(
    archetype: CombatArchetype,
    phase: 'cast' | 'impact'
  ): void {
    if (!this.canPlaySfx()) return;

    switch (archetype) {
      case 'sniper_tracer':
        if (phase === 'cast') {
          // Metallic rifle bolt slide & chamber click (no pew beep)
          this.triggerNoiseBurst({
            duration: 0.04,
            gain: 0.14,
            filterType: 'bandpass',
            freqStart: 2200,
            freqEnd: 1100,
            q: 0.9,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 170,
            freqEnd: 85,
            duration: 0.025,
            delay: 0.03,
            gain: 0.12,
            attack: 0.002,
          });
        } else {
          // Supersonic rifle crack + kinetic punch
          this.triggerNoiseBurst({
            duration: 0.11,
            gain: 0.42,
            filterType: 'bandpass',
            freqStart: 3200,
            freqEnd: 750,
            q: 0.9,
            reverbSend: 0.45,
          });
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 240,
            freqEnd: 52,
            duration: 0.1,
            gain: 0.28,
            attack: 0.002,
            filterCutoff: 750,
          });
        }
        break;

      case 'lightning':
        if (phase === 'cast') {
          // High-voltage arc crackle & low transformer hum (no upward pew)
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 110,
            duration: 0.16,
            gain: 0.14,
            filterCutoff: 360,
          });
          this.triggerNoiseBurst({
            duration: 0.14,
            delay: 0.02,
            gain: 0.18,
            filterType: 'highpass',
            freqStart: 3400,
          });
        } else {
          // Jagged electric arc snaps + thunderclap rumble
          for (let i = 0; i < 3; i++) {
            this.triggerNoiseBurst({
              duration: 0.065,
              delay: i * 0.055,
              gain: 0.34 - i * 0.06,
              filterType: 'bandpass',
              freqStart: 4200 - i * 800,
              freqEnd: 900,
              q: 1.4,
              reverbSend: 0.55,
            });
          }
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 135,
            freqEnd: 46,
            duration: 0.34,
            gain: 0.24,
            filterCutoff: 480,
            reverbSend: 0.5,
          });
          this.triggerNoiseBurst({
            duration: 0.58,
            delay: 0.05,
            gain: 0.36,
            filterType: 'lowpass',
            freqStart: 420,
            freqEnd: 80,
            pink: true,
            reverbSend: 0.65,
          });
        }
        break;

      case 'toxic':
        if (phase === 'cast') {
          // Dry pressurized bio-hazard hiss
          this.triggerNoiseBurst({
            duration: 0.2,
            gain: 0.18,
            filterType: 'highpass',
            freqStart: 2400,
            freqEnd: 1400,
            reverbSend: 0.18,
          });
        } else {
          // Corrosive acid hiss + crackling bio-noise + ominous dark drone (no bubbly sweeps)
          this.triggerNoiseBurst({
            duration: 0.42,
            gain: 0.26,
            filterType: 'highpass',
            freqStart: 3100,
            freqEnd: 2200,
            reverbSend: 0.22,
          });
          this.triggerNoiseBurst({
            duration: 0.28,
            delay: 0.04,
            gain: 0.18,
            filterType: 'bandpass',
            freqStart: 1600,
            q: 0.9,
          });
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 86,
            freqEnd: 74,
            duration: 0.42,
            gain: 0.16,
            filterCutoff: 240,
          });
        }
        break;

      case 'artillery':
        if (phase === 'cast') {
          // Aerodynamic incoming artillery shell whistle (no bare sine pew)
          this.triggerMissileWhistle(1480, 310, 0.23, 0, 0.16);
        } else {
          // Massive artillery detonation: transient crack + sub shockwave + debris roar
          this.triggerTone({
            type: 'sine',
            freqStart: 130,
            freqEnd: 24,
            duration: 0.65,
            gain: 0.55,
            attack: 0.003,
            reverbSend: 0.35,
          });
          this.triggerNoiseBurst({
            duration: 0.12,
            gain: 0.46,
            filterType: 'bandpass',
            freqStart: 1600,
            freqEnd: 320,
            q: 0.8,
            reverbSend: 0.5,
          });
          this.triggerNoiseBurst({
            duration: 0.78,
            delay: 0.02,
            gain: 0.48,
            filterType: 'lowpass',
            freqStart: 680,
            freqEnd: 75,
            pink: true,
            reverbSend: 0.72,
          });
        }
        break;

      case 'shield_dome':
        if (phase === 'cast') {
          // Low energy barrier generator hum & air shimmer (no pew sweep)
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 110,
            duration: 0.18,
            gain: 0.14,
            attack: 0.015,
            filterCutoff: 340,
          });
          this.triggerNoiseBurst({
            duration: 0.18,
            gain: 0.12,
            filterType: 'bandpass',
            freqStart: 1100,
            freqEnd: 1600,
            q: 0.9,
          });
        } else {
          // Warm low-mid resonant hex-shield lock
          [220.0, 293.66, 329.63].forEach((freq, idx) => {
            this.triggerTone({
              type: 'triangle',
              freqStart: freq,
              duration: 0.34 - idx * 0.04,
              delay: idx * 0.028,
              gain: 0.14 - idx * 0.02,
              attack: 0.02,
              filterCutoff: 750,
              reverbSend: 0.35,
            });
          });
        }
        break;

      case 'holy_purge':
        if (phase === 'cast') {
          // Warm cathedral organ swell (no pitch slide)
          [146.83, 220.0].forEach((f) => {
            this.triggerTone({
              type: 'sawtooth',
              freqStart: f,
              duration: 0.22,
              gain: 0.09,
              attack: 0.02,
              filterCutoff: 540,
              reverbSend: 0.4,
            });
          });
        } else {
          // Deep purifying cathedral bell & warm chord
          [293.66, 440.0, 587.33].forEach((freq, idx) => {
            this.triggerTone({
              type: 'triangle',
              freqStart: freq,
              duration: 0.58 - idx * 0.08,
              delay: idx * 0.025,
              gain: idx === 0 ? 0.18 : 0.11,
              attack: 0.015,
              filterCutoff: 950,
              reverbSend: 0.5,
            });
          });
          this.triggerNoiseBurst({
            duration: 0.24,
            gain: 0.1,
            filterType: 'highpass',
            freqStart: 3800,
            reverbSend: 0.4,
          });
        }
        break;

      case 'arcane_ritual':
        if (phase === 'cast') {
          // Dark occult wind rush & deep sub-hum (no rising sine beep)
          this.triggerNoiseBurst({
            duration: 0.24,
            gain: 0.16,
            filterType: 'bandpass',
            freqStart: 380,
            freqEnd: 950,
            q: 1.0,
            pink: true,
            reverbSend: 0.4,
          });
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 73.42,
            duration: 0.22,
            gain: 0.14,
            attack: 0.02,
            filterCutoff: 260,
            reverbSend: 0.35,
          });
        } else {
          // Deep abyssal pulse + dark resonant overtone
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 104,
            freqEnd: 36,
            duration: 0.46,
            gain: 0.34,
            attack: 0.008,
            filterCutoff: 340,
            reverbSend: 0.5,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 155.56,
            duration: 0.38,
            delay: 0.03,
            gain: 0.14,
            filterCutoff: 520,
            reverbSend: 0.45,
          });
          this.triggerNoiseBurst({
            duration: 0.34,
            gain: 0.22,
            filterType: 'bandpass',
            freqStart: 850,
            freqEnd: 220,
            q: 1.2,
            pink: true,
            reverbSend: 0.45,
          });
        }
        break;

      case 'melee_strike':
        if (phase === 'cast') {
          // Savage blade / claw slash through air
          this.triggerNoiseBurst({
            duration: 0.16,
            gain: 0.22,
            filterType: 'bandpass',
            freqStart: 420,
            freqEnd: 2500,
            q: 1.4,
          });
        } else {
          // Visceral kinetic clash + meaty low impact + metallic rip
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 240,
            freqEnd: 48,
            duration: 0.22,
            gain: 0.36,
            attack: 0.003,
            filterCutoff: 620,
            reverbSend: 0.3,
          });
          this.triggerNoiseBurst({
            duration: 0.15,
            gain: 0.34,
            filterType: 'bandpass',
            freqStart: 2200,
            freqEnd: 520,
            q: 1.1,
            reverbSend: 0.35,
          });
        }
        break;
    }
  }

  /**
   * Outcome cues: destruction and generic status blips are intentionally silenced
   * so only genuine card combat SFX and card placement sounds are heard.
   */
  public playStatusEffect(kind: CombatStatusSoundKind): void {
    if (!this.canPlaySfx()) return;

    switch (kind) {
      case 'revive':
        // Warm low-mid revival chord (combat effect for Medic / Necromancer)
        [146.83, 220.0, 293.66, 349.23].forEach((f, idx) => {
          this.triggerTone({
            type: 'triangle',
            freqStart: f,
            duration: 0.32,
            delay: idx * 0.055,
            gain: 0.13,
            attack: 0.018,
            filterCutoff: 750,
            reverbSend: 0.3,
          });
        });
        break;

      case 'evacuate':
        // Clean air extraction turbine whoosh (no high-pitched beep)
        this.triggerNoiseBurst({
          duration: 0.28,
          gain: 0.22,
          filterType: 'bandpass',
          freqStart: 460,
          freqEnd: 1900,
          q: 0.8,
          reverbSend: 0.2,
        });
        break;

      case 'destroy':
      case 'armor_break':
      case 'dodge':
      case 'reduce_rank':
      case 'cancel':
      case 'disable':
      case 'protect':
        // Silenced: card combat effects handle battle impact audio directly
        break;
    }
  }

  // =========================================================================
  // SPECIALIZED CARD-ACCURATE COMBAT SYNTHESIS PRIMITIVES
  // =========================================================================

  private triggerGunshot(
    kind: 'pistol' | 'rifle' | 'mg' | 'sniper',
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const jitter = (Math.random() - 0.5) * 0.08;

    if (kind === 'pistol') {
      // Sharp 9mm handgun muzzle crack + tight chamber punch (no high sine ping)
      this.triggerNoiseBurst({
        duration: 0.078,
        delay,
        gain: 0.42,
        filterType: 'bandpass',
        freqStart: 2350 * (1 + jitter),
        freqEnd: 480,
        q: 0.95,
        reverbSend: 0.4,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: 260 * (1 + jitter),
        freqEnd: 62,
        duration: 0.062,
        delay,
        gain: 0.34,
        attack: 0.002,
      });
      this.triggerNoiseBurst({
        duration: 0.032,
        delay,
        gain: 0.24,
        filterType: 'highpass',
        freqStart: 3600,
      });
    } else if (kind === 'rifle') {
      // Tactical assault rifle burst: crisp supersonic crack + heavy stock thump
      this.triggerNoiseBurst({
        duration: 0.088,
        delay,
        gain: 0.42,
        filterType: 'bandpass',
        freqStart: 2700 * (1 + jitter),
        freqEnd: 520,
        q: 0.85,
        reverbSend: 0.46,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 290 * (1 + jitter),
        freqEnd: 58,
        duration: 0.075,
        delay,
        gain: 0.3,
        attack: 0.002,
        filterCutoff: 1100,
      });
      this.triggerNoiseBurst({
        duration: 0.036,
        delay,
        gain: 0.26,
        filterType: 'highpass',
        freqStart: 4100,
      });
    } else if (kind === 'mg') {
      // Heavy mounted machine gun: deeper percussive bark
      this.triggerNoiseBurst({
        duration: 0.072,
        delay,
        gain: 0.36,
        filterType: 'bandpass',
        freqStart: 1800 * (1 + jitter),
        freqEnd: 330,
        q: 0.9,
        reverbSend: 0.42,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 195 * (1 + jitter),
        freqEnd: 46,
        duration: 0.072,
        delay,
        gain: 0.32,
        attack: 0.002,
        filterCutoff: 850,
      });
    } else {
      // High-caliber sniper supersonic crack + heavy kinetic boom (no high sine squeak)
      this.triggerNoiseBurst({
        duration: 0.145,
        delay,
        gain: 0.48,
        filterType: 'bandpass',
        freqStart: 3500,
        freqEnd: 380,
        q: 0.8,
        reverbSend: 0.65,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 260,
        freqEnd: 48,
        duration: 0.13,
        delay,
        gain: 0.36,
        attack: 0.002,
        filterCutoff: 750,
        reverbSend: 0.45,
      });
      this.triggerNoiseBurst({
        duration: 0.055,
        delay,
        gain: 0.34,
        filterType: 'highpass',
        freqStart: 4400,
        reverbSend: 0.5,
      });
    }
  }

  private triggerCannonShot(kind: 'tank' | 'mech', delay = 0): void {
    if (kind === 'tank') {
      // 125mm tank cannon blast: sub-pressure thump + propellant crack + metallic breech ring
      this.triggerTone({
        type: 'sine',
        freqStart: 155,
        freqEnd: 24,
        duration: 0.54,
        delay,
        gain: 0.58,
        attack: 0.003,
        reverbSend: 0.48,
      });
      this.triggerNoiseBurst({
        duration: 0.16,
        delay,
        gain: 0.5,
        filterType: 'bandpass',
        freqStart: 1450,
        freqEnd: 210,
        q: 0.75,
        reverbSend: 0.58,
      });
      this.triggerNoiseBurst({
        duration: 0.65,
        delay: delay + 0.02,
        gain: 0.46,
        filterType: 'lowpass',
        freqStart: 560,
        freqEnd: 65,
        pink: true,
        reverbSend: 0.7,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: 350,
        freqEnd: 145,
        duration: 0.22,
        delay: delay + 0.01,
        gain: 0.18,
        reverbSend: 0.45,
      });
    } else {
      // War Robots heavy armored cannon blast: cannon boom + futuristic rail resonance
      this.triggerTone({
        type: 'sine',
        freqStart: 175,
        freqEnd: 28,
        duration: 0.44,
        delay,
        gain: 0.52,
        attack: 0.003,
        reverbSend: 0.45,
      });
      this.triggerNoiseBurst({
        duration: 0.14,
        delay,
        gain: 0.46,
        filterType: 'bandpass',
        freqStart: 1950,
        freqEnd: 280,
        q: 0.85,
        reverbSend: 0.55,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 480,
        freqEnd: 92,
        duration: 0.22,
        delay,
        gain: 0.24,
        filterCutoff: 1350,
        reverbSend: 0.45,
      });
    }
  }

  private triggerMissileWhistle(
    startFreq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    gain = 0.16
  ): void {
    // Aerodynamic falling rocket/shell whistle (filtered wind bands instead of synth sine pew)
    this.triggerNoiseBurst({
      duration,
      delay,
      gain: gain * 1.05,
      filterType: 'bandpass',
      freqStart: startFreq,
      freqEnd: endFreq,
      q: 4.5,
      reverbSend: 0.32,
    });
    this.triggerNoiseBurst({
      duration,
      delay,
      gain: gain * 0.8,
      filterType: 'bandpass',
      freqStart: startFreq * 0.6,
      freqEnd: endFreq * 0.7,
      q: 1.4,
      pink: true,
      reverbSend: 0.25,
    });
  }

  private triggerExplosion(scale: 'small' | 'medium' | 'massive', delay = 0): void {
    const g = scale === 'massive' ? 0.56 : scale === 'medium' ? 0.44 : 0.34;
    const dur = scale === 'massive' ? 0.76 : scale === 'medium' ? 0.52 : 0.36;
    this.triggerTone({
      type: 'sine',
      freqStart: scale === 'massive' ? 132 : 148,
      freqEnd: 24,
      duration: dur * 0.85,
      delay,
      gain: g,
      attack: 0.003,
      reverbSend: 0.45,
    });
    this.triggerNoiseBurst({
      duration: 0.12,
      delay,
      gain: g * 0.88,
      filterType: 'bandpass',
      freqStart: 1650,
      freqEnd: 290,
      q: 0.8,
      reverbSend: 0.55,
    });
    this.triggerNoiseBurst({
      duration: dur,
      delay: delay + 0.015,
      gain: g * 0.86,
      filterType: 'lowpass',
      freqStart: 720,
      freqEnd: 72,
      pink: true,
      reverbSend: 0.72,
    });
  }

  private triggerRoar(
    kind: 'vampire' | 'demon' | 'dogs' | 'gargoyle' | 'zombie',
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;

    if (kind === 'demon') {
      // Abyssal multi-layered demonic roar: sub rumble + formant growl + breath snarl
      const dur = 0.56;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, start);
      filter.frequency.exponentialRampToValueAtTime(210, start + dur);
      filter.Q.setValueAtTime(2.6, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.38, start + 0.045);
      g.gain.setValueAtTime(0.32, start + dur * 0.52);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      [76, 81.5, 114].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.18, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.62, start + dur);
        const og = ctx.createGain();
        og.gain.setValueAtTime(idx === 0 ? 0.5 : 0.3, start);
        osc.connect(og);
        og.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      });

      filter.connect(g);
      g.connect(this.sfxBus);
      if (this.reverbNode) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(0.68, start);
        g.connect(send);
        send.connect(this.reverbNode);
      }

      this.triggerTone({
        type: 'sine',
        freqStart: 92,
        freqEnd: 28,
        duration: 0.58,
        delay,
        gain: 0.42,
        reverbSend: 0.55,
      });
      this.triggerNoiseBurst({
        duration: 0.48,
        delay: delay + 0.02,
        gain: 0.28,
        filterType: 'bandpass',
        freqStart: 960,
        freqEnd: 240,
        q: 1.5,
        pink: true,
        reverbSend: 0.62,
      });
    } else if (kind === 'vampire') {
      // Vampiric predatory snarl-roar + razor hiss
      const dur = 0.42;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(860, start);
      filter.frequency.exponentialRampToValueAtTime(340, start + dur);
      filter.Q.setValueAtTime(2.8, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.32, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      [148, 156, 224].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.22, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.68, start + dur);
        const og = ctx.createGain();
        og.gain.setValueAtTime(idx === 0 ? 0.46 : 0.28, start);
        osc.connect(og);
        og.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.04);
      });

      filter.connect(g);
      g.connect(this.sfxBus);
      if (this.reverbNode) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(0.56, start);
        g.connect(send);
        send.connect(this.reverbNode);
      }

      this.triggerNoiseBurst({
        duration: 0.34,
        delay,
        gain: 0.26,
        filterType: 'bandpass',
        freqStart: 3200,
        freqEnd: 820,
        q: 1.8,
        reverbSend: 0.48,
      });
    } else if (kind === 'dogs') {
      // Rapid vicious barks + feral snarl
      [0, 0.11, 0.22].forEach((d, idx) => {
        this.triggerTone({
          type: 'sawtooth',
          freqStart: 220 + idx * 35,
          freqEnd: 115,
          duration: 0.1,
          delay: delay + d,
          gain: 0.24,
          attack: 0.008,
          filterCutoff: 950,
          reverbSend: 0.35,
        });
        this.triggerNoiseBurst({
          duration: 0.09,
          delay: delay + d,
          gain: 0.22,
          filterType: 'bandpass',
          freqStart: 1350,
          freqEnd: 460,
          q: 1.6,
        });
      });
    } else if (kind === 'gargoyle') {
      // Deep stone gargoyle snarl
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 310,
        freqEnd: 145,
        duration: 0.32,
        delay,
        gain: 0.22,
        attack: 0.015,
        filterCutoff: 850,
        reverbSend: 0.45,
      });
      this.triggerNoiseBurst({
        duration: 0.26,
        delay,
        gain: 0.22,
        filterType: 'bandpass',
        freqStart: 1500,
        freqEnd: 460,
        q: 1.4,
        reverbSend: 0.4,
      });
    } else {
      // Zombie raspy undead groan
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 132,
        freqEnd: 74,
        duration: 0.42,
        delay,
        gain: 0.24,
        attack: 0.035,
        filterCutoff: 420,
        reverbSend: 0.5,
      });
      this.triggerNoiseBurst({
        duration: 0.32,
        delay,
        gain: 0.18,
        filterType: 'bandpass',
        freqStart: 780,
        freqEnd: 310,
        q: 2.2,
        pink: true,
        reverbSend: 0.45,
      });
    }
  }

  private triggerClawSlashes(count: number, delay = 0): void {
    for (let i = 0; i < count; i++) {
      const d = delay + i * 0.075;
      this.triggerNoiseBurst({
        duration: 0.12,
        delay: d,
        gain: 0.3,
        filterType: 'bandpass',
        freqStart: 3100 - i * 320,
        freqEnd: 620,
        q: 1.4,
        reverbSend: 0.4,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 320 - i * 30,
        freqEnd: 62,
        duration: 0.14,
        delay: d,
        gain: 0.22,
        attack: 0.004,
        filterCutoff: 780,
      });
    }
  }

  private triggerHumanScreams(delay = 0): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const baseStart = ctx.currentTime + delay;

    // Multi-voice haunting human cries/wails synthesized with formant filters & vocal vibrato
    const voices = [
      { f0: 660, f1: 490, formant: 1180, d: 0.0, dur: 0.58, g: 0.17 },
      { f0: 870, f1: 630, formant: 1450, d: 0.06, dur: 0.64, g: 0.16 },
      { f0: 540, f1: 385, formant: 940, d: 0.13, dur: 0.66, g: 0.15 },
      { f0: 990, f1: 710, formant: 1620, d: 0.2, dur: 0.52, g: 0.13 },
    ];

    voices.forEach((v, idx) => {
      const s = baseStart + v.d;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(v.f0 * 0.92, s);
      osc.frequency.linearRampToValueAtTime(v.f0, s + v.dur * 0.18);
      osc.frequency.exponentialRampToValueAtTime(v.f1, s + v.dur);

      // Vocal vibrato
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.8 + idx * 0.7, s);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(14 + idx * 3, s);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const vocalFormant = ctx.createBiquadFilter();
      vocalFormant.type = 'bandpass';
      vocalFormant.frequency.setValueAtTime(v.formant, s);
      vocalFormant.frequency.exponentialRampToValueAtTime(v.formant * 0.68, s + v.dur);
      vocalFormant.Q.setValueAtTime(3.6, s);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, s);
      env.gain.linearRampToValueAtTime(v.g, s + 0.065);
      env.gain.setValueAtTime(v.g * 0.78, s + v.dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, s + v.dur);

      osc.connect(vocalFormant);
      vocalFormant.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbNode) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(0.68, s);
        env.connect(send);
        send.connect(this.reverbNode);
      }

      osc.start(s);
      lfo.start(s);
      osc.stop(s + v.dur + 0.05);
      lfo.stop(s + v.dur + 0.05);
    });
  }

  private triggerRotorChop(blades: number, spacing: number, delay = 0): void {
    for (let i = 0; i < blades; i++) {
      const d = delay + i * spacing;
      this.triggerNoiseBurst({
        duration: 0.038,
        delay: d,
        gain: 0.2,
        filterType: 'lowpass',
        freqStart: 440,
        freqEnd: 110,
        pink: true,
      });
      this.triggerTone({
        type: 'sine',
        freqStart: 88,
        freqEnd: 46,
        duration: 0.042,
        delay: d,
        gain: 0.14,
        attack: 0.004,
      });
    }
  }

  private triggerDroneBuzz(duration: number, delay = 0): void {
    [110, 165].forEach((f, idx) => {
      this.triggerTone({
        type: 'sawtooth',
        freqStart: f,
        duration,
        delay,
        gain: idx === 0 ? 0.11 : 0.075,
        attack: 0.025,
        filterCutoff: 520,
        reverbSend: 0.2,
      });
    });
    this.triggerNoiseBurst({
      duration,
      delay,
      gain: 0.12,
      filterType: 'bandpass',
      freqStart: 640,
      q: 1.1,
    });
  }

  // =========================================================================
  // CARD-SPECIFIC COMBAT AUDIO DISPATCHER (ALL 46 CARDS)
  // =========================================================================

  public playCardCombat(
    cardId: string,
    phase: 'cast' | 'impact' | 'full',
    opts: CardCombatSfxOptions = {}
  ): void {
    if (!this.canPlaySfx()) return;

    const targetCount = Math.max(1, opts.targetCount ?? 1);
    const sf = Math.max(0.45, Math.min(1.2, opts.speedFactor ?? 1));
    const impactOffset = phase === 'full' ? 0.22 * sf : 0;

    switch (cardId) {
      // 1. ПОЛИЦЕЙСКИЙ — пистолет: минимум 2 выстрела из ручного оружия
      case 'policeman': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.03,
            gain: 0.14,
            filterType: 'highpass',
            freqStart: 2800,
          });
          // At least 2 distinct handgun shots synced 1-to-1 with bullet launches
          this.triggerGunshot('pistol', 0.065 * sf);
          this.triggerGunshot('pistol', 0.185 * sf);
          if (targetCount >= 2) {
            this.triggerGunshot('pistol', 0.295 * sf);
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.05,
            delay: impactOffset,
            gain: 0.22,
            filterType: 'bandpass',
            freqStart: 2500,
            freqEnd: 1050,
            q: 0.9,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 145,
            freqEnd: 58,
            duration: 0.048,
            delay: impactOffset,
            gain: 0.18,
            attack: 0.002,
          });
        }
        break;
      }

      // 2. АРМИЯ — 4 выстрела из ручного оружия (по 2 пули в каждую цель)
      case 'army':
      case 'reserves': {
        if (phase === 'cast' || phase === 'full') {
          if (cardId === 'reserves') {
            this.triggerNoiseBurst({
              duration: 0.04,
              gain: 0.11,
              filterType: 'bandpass',
              freqStart: 1800,
              q: 1.0,
            });
          }
          for (let i = 0; i < 4; i++) {
            this.triggerGunshot('rifle', (0.05 + i * 0.078) * sf);
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.1,
            delay: impactOffset,
            gain: 0.22,
            filterType: 'bandpass',
            freqStart: 2400,
            freqEnd: 650,
            q: 1.1,
          });
        }
        break;
      }

      // 3. ПИКАП С ПУЛЕМЁТОМ — плотная пулемётная очередь
      case 'pickup_truck': {
        if (phase === 'cast' || phase === 'full') {
          for (let i = 0; i < 5; i++) {
            this.triggerGunshot('mg', (0.045 + i * 0.056) * sf);
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.12,
            delay: impactOffset,
            gain: 0.25,
            filterType: 'bandpass',
            freqStart: 1900,
            freqEnd: 420,
            q: 1.0,
          });
        }
        break;
      }

      // 4. СНАЙПЕР И ЭКЗО-ОТРЯД — щелчок затвора / стелс-импульс + точный выстрел
      case 'sniper':
      case 'exo_squad': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.035,
            gain: 0.15,
            filterType: 'bandpass',
            freqStart: 2400,
            freqEnd: 1200,
            q: 0.9,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 180,
            freqEnd: 90,
            duration: 0.022,
            delay: 0.025,
            gain: 0.12,
            attack: 0.002,
          });
          this.triggerGunshot('sniper', 0.11 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.065,
            delay: impactOffset,
            gain: 0.26,
            filterType: 'bandpass',
            freqStart: 2800,
            freqEnd: 900,
            q: 0.85,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 165,
            freqEnd: 52,
            duration: 0.065,
            delay: impactOffset,
            gain: 0.22,
            attack: 0.002,
          });
        }
        break;
      }

      // 5. ТАНК — тяжёлый выстрел танковой пушки + разрыв бронебойного снаряда
      case 'tank': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.055,
            gain: 0.18,
            filterType: 'bandpass',
            freqStart: 950,
            freqEnd: 380,
            q: 1.5,
          });
          this.triggerCannonShot('tank', 0.09 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      // 6. БОЕВЫЕ РОБОТЫ — гидравлика + залп тяжёлой пушки меха
      case 'war_robots': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 95,
            freqEnd: 62,
            duration: 0.1,
            gain: 0.16,
            filterCutoff: 380,
          });
          this.triggerNoiseBurst({
            duration: 0.045,
            gain: 0.14,
            filterType: 'bandpass',
            freqStart: 1200,
            freqEnd: 500,
            q: 1.0,
          });
          this.triggerCannonShot('mech', 0.085 * sf);
          this.triggerCannonShot('mech', 0.185 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      // 7. БПЛА — жужжание квадрокоптера + свистящее пикирование ракеты + взрыв
      case 'drone_squad': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerDroneBuzz(0.24 * sf, 0);
          this.triggerMissileWhistle(1680, 340, 0.22 * sf, 0.05 * sf, 0.17);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      // 8. САМОЛЁТНАЯ АВИАЦИЯ — реактивный пролёт + свист ракет + мощный удар
      case 'jet_aviation': {
        if (phase === 'cast' || phase === 'full') {
          // Supersonic jet afterburner sweep
          this.triggerNoiseBurst({
            duration: 0.34 * sf,
            gain: 0.28,
            filterType: 'bandpass',
            freqStart: 420,
            freqEnd: 2450,
            q: 1.1,
            reverbSend: 0.55,
          });
          this.triggerMissileWhistle(1820, 310, 0.25 * sf, 0.03 * sf, 0.18);
          this.triggerMissileWhistle(1620, 290, 0.23 * sf, 0.09 * sf, 0.15);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('massive', impactOffset);
        }
        break;
      }

      // 9. ВЕРТОЛЁТНАЯ АВИАЦИЯ — стрекот винтов + залп свистящих НУРСов + взрывы
      case 'heli_aviation': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRotorChop(6, 0.048 * sf, 0);
          this.triggerMissileWhistle(1520, 350, 0.21 * sf, 0.04 * sf, 0.16);
          this.triggerMissileWhistle(1400, 330, 0.21 * sf, 0.11 * sf, 0.14);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
          this.triggerExplosion('small', impactOffset + 0.09 * sf);
        }
        break;
      }

      // 10. АРТИЛЛЕРИЯ / АРТИЛЛЕРИСТ — залп гаубиц + хор свистящих ракет + ковровый разрыв
      case 'artillery':
      case 'seer':
      case 'artillerist': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sine',
            freqStart: 120,
            freqEnd: 38,
            duration: 0.16,
            gain: 0.3,
          });
          this.triggerMissileWhistle(1580, 265, 0.26 * sf, 0.01 * sf, 0.18);
          this.triggerMissileWhistle(1420, 250, 0.24 * sf, 0.075 * sf, 0.16);
          this.triggerMissileWhistle(1680, 285, 0.22 * sf, 0.13 * sf, 0.14);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('massive', impactOffset);
          this.triggerExplosion('medium', impactOffset + 0.08 * sf);
        }
        break;
      }

      // 11. ВАМПИР — шипящий демонический рык + порезы когтями
      case 'vampire': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.14,
            gain: 0.18,
            filterType: 'bandpass',
            freqStart: 620,
            freqEnd: 1950,
            q: 1.6,
            pink: true,
          });
          this.triggerRoar('vampire', 0.04 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(3, impactOffset);
        }
        break;
      }

      // 12. ДЕМОН — глубокий инфернальный демонический рёв + сокрушительные порезы
      case 'demon': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRoar('demon', 0.01 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(4, impactOffset);
          this.triggerTone({
            type: 'sine',
            freqStart: 110,
            freqEnd: 28,
            duration: 0.36,
            delay: impactOffset,
            gain: 0.38,
            reverbSend: 0.55,
          });
        }
        break;
      }

      // 13. БЕШЕНЫЕ ПСЫ — рычание, лай и укус
      case 'rabid_dogs': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRoar('dogs', 0);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(2, impactOffset);
        }
        break;
      }

      // 14. ГАРГУЛЬЯ — крик и удар каменных когтей
      case 'gargoyle': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRoar('gargoyle', 0);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(2, impactOffset);
        }
        break;
      }

      // 15. ЗОМБИ — хриплый стон мертвеца + раздирание когтями
      case 'zombie': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRoar('zombie', 0);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(2, impactOffset);
        }
        break;
      }

      // 16. КАМЕННЫЙ ГОЛЕМ — тяжёлая поступь и камнепад
      case 'stone_golem': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sine',
            freqStart: 98,
            freqEnd: 32,
            duration: 0.16,
            gain: 0.32,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 88,
            freqEnd: 28,
            duration: 0.18,
            delay: 0.12 * sf,
            gain: 0.36,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
          this.triggerNoiseBurst({
            duration: 0.24,
            delay: impactOffset + 0.04 * sf,
            gain: 0.32,
            filterType: 'bandpass',
            freqStart: 1200,
            freqEnd: 240,
            q: 1.3,
          });
        }
        break;
      }

      // 17. ЧУМА — крики людей + ядовитое шипение и мрачный гул
      case 'plague': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerHumanScreams(0.02 * sf);
          this.triggerNoiseBurst({
            duration: 0.45 * sf,
            gain: 0.22,
            filterType: 'bandpass',
            freqStart: 2200,
            freqEnd: 520,
            q: 1.8,
            pink: true,
            reverbSend: 0.6,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerHumanScreams(impactOffset);
          this.playCombatArchetype('toxic', 'impact');
        }
        break;
      }

      // 18. СТРАШНАЯ БОЛЕЗНЬ / ПАРАЗИТ
      case 'terrible_disease': {
        if (phase === 'cast' || phase === 'full') {
          this.playCombatArchetype('toxic', 'cast');
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('toxic', 'impact');
          this.triggerNoiseBurst({
            duration: 0.16,
            delay: impactOffset,
            gain: 0.24,
            filterType: 'highpass',
            freqStart: 3200,
            reverbSend: 0.45,
          });
        }
        break;
      }

      case 'parasite': {
        if (phase === 'cast' || phase === 'full') {
          [0, 0.05, 0.1].forEach((d) => {
            this.triggerNoiseBurst({
              duration: 0.03,
              delay: d * sf,
              gain: 0.16,
              filterType: 'highpass',
              freqStart: 3800,
            });
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 260,
            freqEnd: 82,
            duration: 0.18,
            delay: impactOffset,
            gain: 0.22,
            filterCutoff: 650,
          });
        }
        break;
      }

      // 19. МОЛНИИ И ЭЛЕКТРИЧЕСТВО
      case 'abnormal_lightning':
      case 'ball_lightning':
      case 'jammer': {
        if (phase === 'cast' || phase === 'full') {
          if (cardId === 'ball_lightning') {
            this.triggerTone({
              type: 'sawtooth',
              freqStart: 110,
              duration: 0.22 * sf,
              gain: 0.18,
              filterCutoff: 420,
              reverbSend: 0.3,
            });
            this.triggerNoiseBurst({
              duration: 0.16 * sf,
              gain: 0.14,
              filterType: 'highpass',
              freqStart: 3200,
            });
          } else {
            this.playCombatArchetype('lightning', 'cast');
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('lightning', 'impact');
        }
        break;
      }

      // 20. РАЗРЯД БЕЗДНЫ / СТИХИЙНОЕ БЕДСТВИЕ / ТЁМНЫЙ ПОДРЫВНИК
      case 'energy_storm': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 360,
            freqEnd: 72,
            duration: 0.22 * sf,
            gain: 0.2,
            filterCutoff: 950,
            reverbSend: 0.55,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('lightning', 'impact');
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      case 'natural_disaster': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.28 * sf,
            gain: 0.24,
            filterType: 'lowpass',
            freqStart: 320,
            freqEnd: 85,
            pink: true,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('massive', impactOffset);
        }
        break;
      }

      case 'dark_sapper': {
        if (phase === 'cast' || phase === 'full') {
          // Fuse hiss + dry mechanical charge click (no square beeps)
          this.triggerNoiseBurst({
            duration: 0.18 * sf,
            gain: 0.18,
            filterType: 'highpass',
            freqStart: 2800,
          });
          this.triggerNoiseBurst({
            duration: 0.028,
            gain: 0.16,
            filterType: 'bandpass',
            freqStart: 1600,
            q: 0.9,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      // 21. СВЕТОШУМОВАЯ ГРАНАТА — чека + ослепляющий взрыв (без писка в ушах)
      case 'flashbang': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.035,
            gain: 0.16,
            filterType: 'highpass',
            freqStart: 2800,
          });
          this.triggerNoiseBurst({
            duration: 0.035,
            delay: 0.03,
            gain: 0.14,
            filterType: 'bandpass',
            freqStart: 1900,
            freqEnd: 1100,
            q: 1.0,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.18,
            delay: impactOffset,
            gain: 0.44,
            filterType: 'bandpass',
            freqStart: 2800,
            freqEnd: 460,
            q: 0.85,
            reverbSend: 0.45,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 135,
            freqEnd: 34,
            duration: 0.22,
            delay: impactOffset,
            gain: 0.38,
          });
        }
        break;
      }

      // 22. ЗАЩИТА / ПОДДЕРЖКА (Инженер, Учёный, Наука, Медик, Эвакуация, Вызов, Расчёт)
      case 'engineer':
      case 'scientist':
      case 'progressive_science': {
        if (phase === 'cast' || phase === 'full') {
          if (cardId === 'engineer') {
            this.triggerNoiseBurst({
              duration: 0.06,
              gain: 0.18,
              filterType: 'bandpass',
              freqStart: 2200,
              freqEnd: 900,
              q: 1.8,
            });
          }
          this.playCombatArchetype('shield_dome', 'cast');
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('shield_dome', 'impact');
        }
        break;
      }

      case 'medic': {
        if (phase === 'cast' || phase === 'full') {
          // Defibrillator capacitor charge hum & electric crackle
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 150,
            freqEnd: 340,
            duration: 0.18 * sf,
            gain: 0.12,
            attack: 0.015,
            filterCutoff: 900,
          });
          this.triggerNoiseBurst({
            duration: 0.12 * sf,
            gain: 0.09,
            filterType: 'bandpass',
            freqStart: 2200,
            q: 1.0,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.075,
            delay: impactOffset,
            gain: 0.26,
            filterType: 'bandpass',
            freqStart: 2400,
            freqEnd: 700,
            q: 1.4,
          });
          this.playStatusEffect('revive');
        }
        break;
      }

      case 'evacuation': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerRotorChop(4, 0.055 * sf, 0);
        }
        if (phase === 'impact' || phase === 'full') {
          this.playStatusEffect('evacuate');
        }
        break;
      }

      case 'call_reserves': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.08,
            gain: 0.16,
            filterType: 'bandpass',
            freqStart: 1900,
            freqEnd: 1100,
            q: 1.2,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerTone({
            type: 'sine',
            freqStart: 115,
            freqEnd: 44,
            duration: 0.16,
            delay: impactOffset,
            gain: 0.28,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 105,
            freqEnd: 40,
            duration: 0.16,
            delay: impactOffset + 0.09 * sf,
            gain: 0.24,
          });
        }
        break;
      }

      case 'cold_calculation': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.06,
            gain: 0.15,
            filterType: 'bandpass',
            freqStart: 1100,
            freqEnd: 550,
            q: 0.9,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.12,
            delay: impactOffset,
            gain: 0.18,
            filterType: 'bandpass',
            freqStart: 850,
            freqEnd: 420,
            q: 0.85,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 110,
            freqEnd: 45,
            duration: 0.14,
            delay: impactOffset,
            gain: 0.22,
          });
        }
        break;
      }

      // 23. СВЯТЫЕ КАРТЫ (Инквизитор, Боевая церковь, Молитва)
      case 'priest':
      case 'battle_church':
      case 'prayer': {
        if (phase === 'cast' || phase === 'full') {
          if (cardId === 'battle_church') {
            // Pipe organ chord
            [146.83, 220.0, 293.66].forEach((f) => {
              this.triggerTone({
                type: 'sawtooth',
                freqStart: f,
                duration: 0.26 * sf,
                gain: 0.09,
                filterCutoff: 680,
                reverbSend: 0.65,
              });
            });
          } else {
            this.playCombatArchetype('holy_purge', 'cast');
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('holy_purge', 'impact');
        }
        break;
      }

      // 24. НЕЖИТЬ И ТЁМНАЯ МАГИЯ (Старый колдун, Некромант, Заклинатель, Ведьма, Покров тьмы, Гипноз, Великий ужас, Бес, Злой дух, Призрак)
      case 'old_wizard': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sine',
            freqStart: 118,
            freqEnd: 44,
            duration: 0.2,
            gain: 0.25,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          // Crystalline shield shatter + occult chime
          this.triggerNoiseBurst({
            duration: 0.22,
            delay: impactOffset,
            gain: 0.28,
            filterType: 'highpass',
            freqStart: 3200,
            reverbSend: 0.55,
          });
          this.playCombatArchetype('arcane_ritual', 'impact');
        }
        break;
      }

      case 'necromancer':
      case 'conjurer': {
        if (phase === 'cast' || phase === 'full') {
          this.playCombatArchetype('arcane_ritual', 'cast');
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('arcane_ritual', 'impact');
        }
        break;
      }

      case 'witch':
      case 'dark_veil': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.26 * sf,
            gain: 0.2,
            filterType: 'bandpass',
            freqStart: 340,
            freqEnd: 1100,
            q: 1.1,
            pink: true,
            reverbSend: 0.45,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 98,
            freqEnd: 48,
            duration: 0.26,
            delay: impactOffset,
            gain: 0.22,
            filterCutoff: 340,
            reverbSend: 0.45,
          });
        }
        break;
      }

      case 'hypnosis': {
        if (phase === 'cast' || phase === 'full') {
          // Deep pulsing shadowy whisper & dark sub-chord (no squeaks)
          this.triggerNoiseBurst({
            duration: 0.28 * sf,
            gain: 0.16,
            filterType: 'bandpass',
            freqStart: 650,
            q: 0.9,
            pink: true,
            reverbSend: 0.35,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          [73.42, 110.0].forEach((f, idx) => {
            this.triggerTone({
              type: 'sawtooth',
              freqStart: f,
              duration: 0.3,
              delay: impactOffset + idx * 0.05 * sf,
              gain: 0.13,
              attack: 0.025,
              filterCutoff: 320,
              reverbSend: 0.35,
            });
          });
        }
        break;
      }

      case 'great_terror': {
        if (phase === 'cast' || phase === 'full') {
          // Deep eldritch rumble & wind howl (no high squeak)
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 140,
            freqEnd: 62,
            duration: 0.28 * sf,
            gain: 0.24,
            filterCutoff: 420,
            reverbSend: 0.5,
          });
          this.triggerNoiseBurst({
            duration: 0.26 * sf,
            gain: 0.2,
            filterType: 'bandpass',
            freqStart: 780,
            freqEnd: 260,
            q: 1.2,
            pink: true,
            reverbSend: 0.45,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerTone({
            type: 'sine',
            freqStart: 96,
            freqEnd: 28,
            duration: 0.42,
            delay: impactOffset,
            gain: 0.44,
            reverbSend: 0.55,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 88,
            freqEnd: 28,
            duration: 0.35,
            delay: impactOffset + 0.14 * sf,
            gain: 0.3,
          });
        }
        break;
      }

      case 'imp': {
        if (phase === 'cast' || phase === 'full') {
          // Raspy low feral imp snarl (no high pitch squeak)
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 185,
            freqEnd: 125,
            duration: 0.1,
            gain: 0.18,
            filterCutoff: 720,
          });
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 240,
            freqEnd: 130,
            duration: 0.12,
            delay: 0.08 * sf,
            gain: 0.18,
            filterCutoff: 720,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(2, impactOffset);
        }
        break;
      }

      case 'astral_hunter': {
        if (phase === 'cast' || phase === 'full') {
          // Ethereal bowstring draw + astral shimmer
          this.triggerNoiseBurst({
            duration: 0.14 * sf,
            gain: 0.16,
            filterType: 'bandpass',
            freqStart: 950,
            freqEnd: 2400,
            q: 1.5,
            reverbSend: 0.45,
          });
          this.triggerTone({
            type: 'sine',
            freqStart: 420,
            freqEnd: 780,
            duration: 0.14 * sf,
            gain: 0.14,
            attack: 0.01,
            reverbSend: 0.5,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('arcane_ritual', 'impact');
        }
        break;
      }

      case 'evil_spirit':
      case 'ghost': {
        if (phase === 'cast' || phase === 'full') {
          // Hollow spectral wind & deep moan (no sine whistle)
          this.triggerNoiseBurst({
            duration: 0.3 * sf,
            gain: 0.2,
            filterType: 'bandpass',
            freqStart: 720,
            freqEnd: 320,
            q: 1.3,
            pink: true,
            reverbSend: 0.5,
          });
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 146,
            freqEnd: 92,
            duration: 0.28 * sf,
            gain: 0.15,
            attack: 0.03,
            filterCutoff: 340,
            reverbSend: 0.45,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerClawSlashes(3, impactOffset);
        }
        break;
      }

      // 25. КИБЕРПРИШЕЛЬЦЫ (Орбитальный лазер, ЭМИ-шторм, Гравитационный импульс, Дроны, Командор, Ядро, Глушитель и др.)
      case 'orbital_knight':
      case 'heavy_automaton':
      case 'giant_hunter': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerCannonShot('mech', 0.04 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('medium', impactOffset);
        }
        break;
      }

      case 'shuttle_dreadnought':
      case 'siege_drone': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerDroneBuzz(0.18 * sf, 0);
          this.triggerCannonShot('mech', 0.06 * sf);
          this.triggerCannonShot('mech', 0.16 * sf);
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('massive', impactOffset);
        }
        break;
      }

      case 'cyber_commander':
      case 'plasma_turret':
      case 'scanner_hunter':
      case 'phase_scout':
      case 'steel_arachnid':
      case 'mechanical_scarab':
      case 'combat_drones':
      case 'sapper_drone':
      case 'stealth_probe': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 420,
            freqEnd: 110,
            duration: 0.11 * sf,
            gain: 0.2,
            filterCutoff: 1400,
          });
          this.triggerGunshot(cardId === 'scanner_hunter' || cardId === 'cyber_commander' ? 'sniper' : 'rifle', 0.06 * sf);
          if (targetCount >= 2) {
            this.triggerGunshot('rifle', 0.16 * sf);
          }
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerNoiseBurst({
            duration: 0.09,
            delay: impactOffset,
            gain: 0.28,
            filterType: 'bandpass',
            freqStart: 2600,
            freqEnd: 700,
            q: 1.0,
          });
          this.triggerTone({
            type: 'triangle',
            freqStart: 165,
            freqEnd: 48,
            duration: 0.09,
            delay: impactOffset,
            gain: 0.24,
          });
        }
        break;
      }

      case 'orbital_laser':
      case 'cascade_breach': {
        if (phase === 'cast' || phase === 'full') {
          this.triggerTone({
            type: 'sawtooth',
            freqStart: 540,
            freqEnd: 92,
            duration: 0.22 * sf,
            gain: 0.22,
            filterCutoff: 1600,
            reverbSend: 0.55,
          });
        }
        if (phase === 'impact' || phase === 'full') {
          this.triggerExplosion('massive', impactOffset);
        }
        break;
      }

      case 'magnetic_anomaly':
      case 'gravity_pulse':
      case 'neuro_jammer':
      case 'synthetic_infiltrator': {
        if (phase === 'cast' || phase === 'full') {
          this.playCombatArchetype('lightning', 'cast');
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('lightning', 'impact');
        }
        break;
      }

      case 'emp_storm':
      case 'recovery_core':
      case 'drop_beacon':
      case 'spatial_shift':
      case 'quantum_constructor': {
        if (phase === 'cast' || phase === 'full') {
          this.playCombatArchetype('shield_dome', 'cast');
        }
        if (phase === 'impact' || phase === 'full') {
          this.playCombatArchetype('shield_dome', 'impact');
          if (cardId === 'recovery_core' || cardId === 'emp_storm') {
            this.playStatusEffect('revive');
          }
        }
        break;
      }

      default: {
        if (phase === 'full') {
          this.playCombatArchetype('melee_strike', 'cast');
          this.playCombatArchetype('melee_strike', 'impact');
        } else {
          this.playCombatArchetype('melee_strike', phase);
        }
        break;
      }
    }
  }

  // Legacy aliases routed to rich combat foley
  public playHit(): void {
    this.playCombatArchetype('melee_strike', 'impact');
  }

  public playShield(): void {
    this.playCombatArchetype('shield_dome', 'impact');
  }

  /** Triumphant dark-heroic orchestral victory fanfare */
  public playVictory(): void {
    if (!this.canPlaySfx()) return;
    // Timpani roll impact
    this.triggerTone({
      type: 'sine',
      freqStart: 120,
      freqEnd: 46,
      duration: 0.42,
      gain: 0.35,
      reverbSend: 0.45,
    });
    // Heroic D-major brass/strings resolution (D4 -> A4 -> D5 -> F#5 -> A5)
    const notes = [
      { f: 293.66, d: 0.0, dur: 0.55, g: 0.18 },
      { f: 440.0, d: 0.12, dur: 0.55, g: 0.18 },
      { f: 587.33, d: 0.25, dur: 0.72, g: 0.2 },
      { f: 739.99, d: 0.4, dur: 0.95, g: 0.2 },
      { f: 880.0, d: 0.42, dur: 1.05, g: 0.15 },
    ];
    notes.forEach((n) => {
      this.triggerTone({
        type: 'triangle',
        freqStart: n.f,
        duration: n.dur,
        delay: n.d,
        gain: n.g,
        attack: 0.025,
        reverbSend: 0.65,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: n.f * 0.5,
        duration: n.dur,
        delay: n.d,
        gain: n.g * 0.45,
        attack: 0.03,
        filterCutoff: 850,
        reverbSend: 0.55,
      });
    });
  }

  /** Heavy somber defeat brass & deep resonant sub-gong */
  public playDefeat(): void {
    if (!this.canPlaySfx()) return;
    this.triggerTone({
      type: 'sine',
      freqStart: 98,
      freqEnd: 30,
      duration: 0.95,
      gain: 0.42,
      reverbSend: 0.65,
    });
    const notes = [
      { f: 146.83, d: 0.0, dur: 0.48 }, // D3
      { f: 130.81, d: 0.22, dur: 0.48 }, // C3
      { f: 116.54, d: 0.46, dur: 0.6 }, // Bb2
      { f: 110.0, d: 0.72, dur: 1.15 }, // A2
    ];
    notes.forEach((n) => {
      this.triggerTone({
        type: 'sawtooth',
        freqStart: n.f,
        freqEnd: n.f * 0.97,
        duration: n.dur,
        delay: n.d,
        gain: 0.16,
        attack: 0.035,
        filterCutoff: 420,
        reverbSend: 0.65,
      });
    });
  }

  /** Subtle tactile mechanical/elemental click when tapping a pet */
  public playPetInteract(side: 'resistance' | 'dark_side' | 'cyber_aliens'): void {
    if (!this.canPlaySfx()) return;
    if (side === 'cyber_aliens') {
      this.triggerNoiseBurst({
        duration: 0.07,
        gain: 0.16,
        filterType: 'bandpass',
        freqStart: 1120,
        freqEnd: 540,
        q: 1.1,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: 168,
        freqEnd: 118,
        duration: 0.09,
        gain: 0.16,
        filterCutoff: 460,
        reverbSend: 0.25,
      });
    } else if (side === 'dark_side') {
      this.triggerNoiseBurst({
        duration: 0.11,
        gain: 0.18,
        filterType: 'bandpass',
        freqStart: 780,
        freqEnd: 290,
        q: 0.9,
      });
      this.triggerTone({
        type: 'sawtooth',
        freqStart: 112,
        freqEnd: 68,
        duration: 0.15,
        gain: 0.15,
        filterCutoff: 320,
        reverbSend: 0.45,
      });
    } else {
      this.triggerNoiseBurst({
        duration: 0.055,
        gain: 0.16,
        filterType: 'bandpass',
        freqStart: 1380,
        freqEnd: 620,
        q: 1.0,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: 145,
        freqEnd: 66,
        duration: 0.075,
        gain: 0.18,
        filterCutoff: 420,
        reverbSend: 0.25,
      });
    }
  }

  /** Rare Dark Side pet: fiery abyssal fireball whoosh, detonation, and lingering flame crackle */
  public playPetFireball(): void {
    if (!this.canPlaySfx()) return;
    // Deep flame ignition whoosh
    this.triggerNoiseBurst({
      duration: 0.44,
      gain: 0.32,
      filterType: 'bandpass',
      freqStart: 920,
      freqEnd: 260,
      q: 0.85,
      reverbSend: 0.45,
    });
    this.triggerTone({
      type: 'sawtooth',
      freqStart: 138,
      freqEnd: 56,
      duration: 0.38,
      gain: 0.18,
      filterCutoff: 420,
      reverbSend: 0.5,
    });
    // Impact detonation
    this.triggerExplosion('medium', 0.46);
    // Lingering fire crackle across the scorched zone
    [0.62, 0.86, 1.15, 1.48].forEach((delay, idx) => {
      this.triggerNoiseBurst({
        duration: 0.24,
        delay,
        gain: 0.14 - idx * 0.025,
        filterType: 'bandpass',
        freqStart: 1150 - idx * 110,
        freqEnd: 380,
        q: 1.2,
        reverbSend: 0.35,
      });
    });
  }

  /** Rare Cyber-Aliens pet: smooth turbine doppler flyby air-rush + table shockwave thud */
  public playPetDroneFlyby(): void {
    if (!this.canPlaySfx()) return;
    // Approaching air turbine rush (pure sculpted airflow, no squeal)
    this.triggerNoiseBurst({
      duration: 0.42,
      gain: 0.26,
      filterType: 'bandpass',
      freqStart: 280,
      freqEnd: 1180,
      q: 0.9,
      reverbSend: 0.35,
    });
    // Low anti-grav engine hum
    this.triggerTone({
      type: 'sawtooth',
      freqStart: 132,
      freqEnd: 78,
      duration: 0.65,
      gain: 0.16,
      attack: 0.04,
      filterCutoff: 340,
      reverbSend: 0.4,
    });
    // Passing shockwave & departing air wake
    this.triggerNoiseBurst({
      duration: 0.62,
      delay: 0.34,
      gain: 0.32,
      filterType: 'bandpass',
      freqStart: 1250,
      freqEnd: 190,
      q: 0.75,
      reverbSend: 0.45,
    });
    // Sub-bass table shockwave thump as cards jump
    this.triggerTone({
      type: 'sine',
      freqStart: 108,
      freqEnd: 34,
      duration: 0.36,
      delay: 0.36,
      gain: 0.34,
      reverbSend: 0.35,
    });
  }

  /** Rare Resistance pet: low rotor thump + pressurized rocket launches + 5 staggered shell impacts */
  public playPetHeliSalvo(): void {
    if (!this.canPlaySfx()) return;
    // Rapid low rotor blade chuffs
    [0, 0.085, 0.17, 0.255, 0.34].forEach((delay) => {
      this.triggerNoiseBurst({
        duration: 0.055,
        delay,
        gain: 0.2,
        filterType: 'lowpass',
        freqStart: 310,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: 92,
        freqEnd: 46,
        duration: 0.06,
        delay,
        gain: 0.18,
        filterCutoff: 240,
      });
    });
    // 5 pressurized micro-rocket whooshes
    [0.08, 0.17, 0.26, 0.35, 0.44].forEach((delay) => {
      this.triggerNoiseBurst({
        duration: 0.12,
        delay,
        gain: 0.16,
        filterType: 'bandpass',
        freqStart: 1750,
        freqEnd: 680,
        q: 1.0,
        reverbSend: 0.3,
      });
    });
    // 5 staggered table shell crater explosions
    [0.42, 0.52, 0.62, 0.72, 0.82].forEach((delay, idx) => {
      this.triggerExplosion(idx === 4 ? 'medium' : 'small', delay);
    });
  }

  /** Heavy mechanical vault latch + pneumatic hiss + warm low-mid brass chord on chest open */
  public playChestOpen(): void {
    if (!this.canPlaySfx()) return;
    // Heavy metallic bolt unlatch
    this.triggerNoiseBurst({
      duration: 0.065,
      gain: 0.22,
      filterType: 'bandpass',
      freqStart: 1050,
      freqEnd: 360,
      q: 1.2,
    });
    this.triggerTone({
      type: 'triangle',
      freqStart: 138,
      freqEnd: 54,
      duration: 0.09,
      gain: 0.26,
      filterCutoff: 380,
    });
    // Pressurized container air release
    this.triggerNoiseBurst({
      duration: 0.26,
      delay: 0.08,
      gain: 0.16,
      filterType: 'bandpass',
      freqStart: 1350,
      freqEnd: 480,
      q: 0.75,
      reverbSend: 0.35,
    });
    // Warm D-major low-mid brass/pad reveal chord (no shrill high pitch)
    [
      { f: 146.83, d: 0.16, dur: 0.58, g: 0.18 }, // D3
      { f: 220.0, d: 0.2, dur: 0.56, g: 0.16 }, // A3
      { f: 293.66, d: 0.25, dur: 0.62, g: 0.15 }, // D4
      { f: 369.99, d: 0.31, dur: 0.68, g: 0.14 }, // F#4
    ].forEach((n) => {
      this.triggerTone({
        type: 'sawtooth',
        freqStart: n.f,
        duration: n.dur,
        delay: n.d,
        gain: n.g,
        attack: 0.04,
        filterCutoff: 880,
        reverbSend: 0.55,
      });
      this.triggerTone({
        type: 'triangle',
        freqStart: n.f * 0.5,
        duration: n.dur,
        delay: n.d,
        gain: n.g * 0.7,
        attack: 0.04,
        filterCutoff: 620,
        reverbSend: 0.45,
      });
    });
  }
}

export const sound = new AtmosphericSoundEngine();
