export interface AudioSettings {
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
}

const AUDIO_STORAGE_KEY = 'campus_runner_audio_v1';

const DEFAULT_SETTINGS: AudioSettings = {
  sfxVolume: 0.8,
  musicVolume: 0.45,
  muted: false,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : DEFAULT_SETTINGS.sfxVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clamp01(parsed.musicVolume)
          : DEFAULT_SETTINGS.musicVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

// Upbeat campus groove pattern (pentatonic marimba/kalimba notes in Hz, null = rest)
const MELODY_PATTERN: (number | null)[] = [
  523.25, null, 659.25, 587.33, 523.25, null, 392.0, null,
  440.0, null, 523.25, 659.25, 587.33, null, 440.0, null,
  523.25, null, 659.25, 783.99, 659.25, null, 587.33, null,
  440.0, 523.25, null, 392.0, 329.63, null, 392.0, null,
];

const BASS_PATTERN: (number | null)[] = [
  130.81, null, null, 130.81, null, null, 164.81, null,
  110.0, null, null, 110.0, null, null, 130.81, null,
  130.81, null, null, 130.81, null, null, 196.0, null,
  110.0, null, null, 98.0, null, null, 130.81, null,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private settings: AudioSettings = loadAudioSettings();

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;
  private musicPaused = false;

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this.settings.muted && !allowWhenMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this.applyGainLevels();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyGainLevels(): void {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const targetSfx = this.settings.muted ? 0 : this.settings.sfxVolume;
    const targetMusic =
      this.settings.muted || this.musicPaused ? 0 : this.settings.musicVolume * 0.42;
    this.sfxGain.gain.setTargetAtTime(targetSfx, now, 0.02);
    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.04);
  }

  public unlock(): void {
    this.ensureContext(true);
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public setMuted(muted: boolean): void {
    this.settings = { ...this.settings, muted };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public setSfxVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      sfxVolume: next,
      muted: next > 0 && this.settings.muted && this.settings.musicVolume === 0 ? false : this.settings.muted,
    };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
  }

  public setMusicVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      musicVolume: next,
      muted: next > 0 && this.settings.muted && this.settings.sfxVolume === 0 ? false : this.settings.muted,
    };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
  }

  // ---------- BACKGROUND MUSIC LOOP ----------

  public startMusic(): void {
    this.musicActive = true;
    this.musicPaused = false;
    this.ensureContext(true);
    this.applyGainLevels();
    if (this.musicTimer !== null) return;

    const stepMs = 155; // ~97 BPM upbeat sixteenth groove
    this.musicTimer = window.setInterval(() => {
      if (!this.musicActive || this.musicPaused || this.settings.muted || this.settings.musicVolume <= 0.005) {
        return;
      }
      const ctx = this.ctx;
      const dest = this.musicGain;
      if (!ctx || !dest || ctx.state !== 'running') return;

      const idx = this.musicStep % MELODY_PATTERN.length;
      this.musicStep++;
      const now = ctx.currentTime;

      // Marimba melody pluck
      const melFreq = MELODY_PATTERN[idx];
      if (melFreq !== null) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(melFreq, now);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.15);
      }

      // Warm bass pulse
      const bassFreq = BASS_PATTERN[idx];
      if (bassFreq !== null) {
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.28, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        bass.connect(bGain);
        bGain.connect(dest);
        bass.start(now);
        bass.stop(now + 0.25);
      }

      // Subtle off-beat shaker tick
      if (idx % 2 === 1) {
        const tickLen = Math.floor(ctx.sampleRate * 0.025);
        const buffer = ctx.createBuffer(1, tickLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < tickLen; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / tickLen);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, now);

        const sGain = ctx.createGain();
        sGain.gain.setValueAtTime(idx % 4 === 3 ? 0.09 : 0.045, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

        noise.connect(hp);
        hp.connect(sGain);
        sGain.connect(dest);
        noise.start(now);
        noise.stop(now + 0.028);
      }
    }, stepMs);
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    this.applyGainLevels();
  }

  public stopMusic(): void {
    this.musicActive = false;
    this.musicPaused = false;
    this.musicStep = 0;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.applyGainLevels();
  }

  // ---------- SOUND EFFECTS ----------

  public playSfxPreview(): void {
    this.playCoin();
  }

  public playLaneSwitch(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.065);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.18);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.2);
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, now); // B5
    osc1.frequency.setValueAtTime(1318.51, now + 0.055); // E6

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(gain);
    gain.connect(dest);
    osc1.start(now);
    osc1.stop(now + 0.23);
  }

  public playPastQuestions(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playPureWater(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.12);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playHit(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.26);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.29);

    const yell = ctx.createOscillator();
    const yellGain = ctx.createGain();
    yell.type = 'square';
    yell.frequency.setValueAtTime(340, now + 0.05);
    yell.frequency.linearRampToValueAtTime(220, now + 0.25);
    yellGain.gain.setValueAtTime(0.06, now + 0.05);
    yellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    yell.connect(yellGain);
    yellGain.connect(dest);
    yell.start(now + 0.05);
    yell.stop(now + 0.27);
  }

  public playSpeedUp(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playGameOver(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 220.0];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playEquip(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playUnlock(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playLampClick(isLit: boolean, colorIndex = 0): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const snapLen = Math.floor(ctx.sampleRate * 0.018);
    const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      snapData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snapLen, 2.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = snapBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(isLit ? 1600 : 1000, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.18, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    noise.connect(filter);
    filter.connect(snapGain);
    snapGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.022);

    const tones = [392, 466.16, 523.25, 587.33, 659.25];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = isLit ? tones[colorIndex % tones.length] : 185;
    osc.frequency.setValueAtTime(baseFreq, now + 0.008);
    osc.frequency.exponentialRampToValueAtTime(isLit ? baseFreq * 1.12 : 110, now + 0.09);
    gain.gain.setValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now + 0.008);
    osc.stop(now + 0.14);
  }

  public playPowerUpPickup(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playPowerUpActivate(kind: 'speed' | 'magnet' | 'freeze'): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    if (kind === 'speed') {
      // Turbo energy surge whoosh + chord
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.34);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.4);

      const chord = [523.25, 659.25, 1046.5];
      chord.forEach((f, i) => {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'triangle';
        const t = now + 0.05 + i * 0.03;
        c.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.1, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        c.connect(cg);
        cg.connect(dest);
        c.start(t);
        c.stop(t + 0.32);
      });
    } else if (kind === 'magnet') {
      // Resonant magnetic hum + bright shimmer
      const hum = ctx.createOscillator();
      const hg = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(220, now);
      hum.frequency.exponentialRampToValueAtTime(440, now + 0.25);
      hg.gain.setValueAtTime(0.16, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      hum.connect(hg);
      hg.connect(dest);
      hum.start(now);
      hum.stop(now + 0.38);

      const shimmer = [783.99, 987.77, 1318.51];
      shimmer.forEach((f, i) => {
        const s = ctx.createOscillator();
        const sg = ctx.createGain();
        s.type = 'sine';
        const t = now + i * 0.05;
        s.frequency.setValueAtTime(f, t);
        sg.gain.setValueAtTime(0.1, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        s.connect(sg);
        sg.connect(dest);
        s.start(t);
        s.stop(t + 0.24);
      });
    } else if (kind === 'freeze') {
      // Crystalline icy time-slow sweep + glass chimes
      const sweep = ctx.createOscillator();
      const sg = ctx.createGain();
      sweep.type = 'sine';
      sweep.frequency.setValueAtTime(1180, now);
      sweep.frequency.exponentialRampToValueAtTime(220, now + 0.48);
      sg.gain.setValueAtTime(0.14, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      sweep.connect(sg);
      sg.connect(dest);
      sweep.start(now);
      sweep.stop(now + 0.54);

      const chimes = [1567.98, 1318.51, 1046.5, 783.99];
      chimes.forEach((f, i) => {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'triangle';
        const t = now + i * 0.055;
        c.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.08, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        c.connect(cg);
        cg.connect(dest);
        c.start(t);
        c.stop(t + 0.32);
      });
    }
  }

  public playPowerUpEnd(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [587.33, 440, 329.63];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playComboPop(combo: number): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo, 5) * 90;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(1174 + pitchBoost, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playTrotroHorn(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    // Double short Ghana Trotro horn beep-beep!
    for (const offset of [0, 0.15]) {
      for (const freq of [340, 428]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + offset;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }
  }

  public playMissionClaim(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playGiftOpen(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.048;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const soundEngine = new SoundEngine();
