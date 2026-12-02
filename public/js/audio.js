// Chaos Verse AAA Audio Engine — Layered Cyber SFX + Adaptive Procedural Synthwave Sequencer

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.voiceEnabled = false;
    this.musicMode = 'lobby'; // 'lobby' | 'board' | 'overdrive' | 'showdown'
    this.biome = 'tropical';
    this.urgent = false;
    this.musicVol = 1.0;
    this.sfxVol = 1.0;
    this._seqTimer = null;
    this._step = 0;
  }

  toggleVoice() {
    this.voiceEnabled = false;
    return false;
  }

  announce() {
    // Robotic browser TTS removed — crisp Web Audio SFX & fanfares handle all callouts!
  }

  setBiome(biome) {
    if (this.biome === biome) return;
    this.biome = biome;
    if (this._seqTimer) {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this._seqTimer) {
      this._startSequencer();
    }
    return this.ctx;
  }

  unlock() {
    this._ensureCtx();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this._stopSequencer();
    else if (this.musicEnabled) this._startSequencer();
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this._stopSequencer();
    } else if (!this.muted) {
      this._ensureCtx();
      this._startSequencer();
    }
    return this.musicEnabled;
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (mode !== 'showdown') this.urgent = false;
    if (this._seqTimer) {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  setMusicVolume(v) {
    this.musicVol = Math.max(0, Math.min(1, Number(v) || 0));
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
  }

  setUrgent(isUrgent) {
    const next = Boolean(isUrgent);
    if (this.urgent === next) return;
    this.urgent = next;
    if (this._seqTimer && this.musicMode === 'showdown') {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  _stopSequencer() {
    if (this._seqTimer) {
      clearInterval(this._seqTimer);
      this._seqTimer = null;
    }
  }

  _startSequencer() {
    this._stopSequencer();
    if (this.muted || !this.musicEnabled || !this.ctx) return;

    // 16th-note interval per mode (Final-5-Seconds Urgent Frenzy boosts Showdown to 166 BPM!)
    const bpm =
      this.musicMode === 'showdown'
        ? (this.urgent ? 166 : 136)
        : this.musicMode === 'overdrive'
        ? 128
        : this.musicMode === 'board'
        ? 112
        : 94;
    const stepMs = (60 / bpm / 4) * 1000;

    // Biome-adaptive musical scales & chord progressions!
    let bassRoots, arpNotes, arpWave = 'triangle';
    if (this.biome === 'candy') {
      // Bouncy F-Major Sugar Rush Arcade Chiptune!
      bassRoots = [87.31, 87.31, 110.0, 110.0, 116.54, 116.54, 130.81, 98.0];
      arpNotes = [
        349.23, 440.0, 523.25, 698.46,
        440.0, 523.25, 659.25, 880.0,
        466.16, 587.33, 698.46, 932.33,
        523.25, 659.25, 783.99, 1046.5
      ];
      arpWave = 'triangle';
    } else if (this.biome === 'tropical' || this.biome === 'sky') {
      // Bright C-Major / Lydian upbeat island & celestial vibes
      bassRoots = [65.41, 65.41, 87.31, 87.31, 98.0, 98.0, 73.42, 98.0];
      arpNotes = [
        261.63, 329.63, 392.0, 523.25,
        349.23, 440.0, 523.25, 659.25,
        392.0, 493.88, 587.33, 783.99,
        293.66, 392.0, 493.88, 587.33
      ];
      arpWave = 'sine';
    } else if (this.biome === 'frost') {
      // Crystalline D-Major / Suspended winter chimes
      bassRoots = [73.42, 73.42, 98.0, 98.0, 110.0, 110.0, 82.41, 110.0];
      arpNotes = [
        587.33, 739.99, 880.0, 1174.66,
        392.0, 493.88, 587.33, 783.99,
        440.0, 554.37, 659.25, 880.0,
        493.88, 587.33, 739.99, 880.0
      ];
      arpWave = 'sine';
    } else if (this.biome === 'volcano' || this.biome === 'haunted') {
      // Dramatic E-Phrygian / Gothic Minor tension
      bassRoots = [82.41, 82.41, 87.31, 87.31, 73.42, 73.42, 65.41, 77.78];
      arpNotes = [
        329.63, 349.23, 415.3, 493.88,
        349.23, 440.0, 523.25, 659.25,
        293.66, 349.23, 440.0, 587.33,
        329.63, 392.0, 493.88, 622.25
      ];
      arpWave = 'sawtooth';
    } else {
      // Classic Cyber Synthwave C-Minor
      bassRoots = [65.41, 65.41, 51.91, 51.91, 77.78, 77.78, 58.27, 58.27];
      arpNotes = [
        261.63, 311.13, 392.0, 523.25,
        207.65, 261.63, 311.13, 415.3,
        311.13, 392.0, 466.16, 622.25,
        233.08, 293.66, 349.23, 466.16
      ];
      arpWave = 'triangle';
    }
    this._arpWave = arpWave;

    this._seqTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const s = this._step % 64;
      const bar = Math.floor(s / 16); // 0..3
      const beatInBar = s % 16;

      // Kick on 0, 4, 8, 12 (stronger in board/overdrive/showdown)
      const mv = this.musicVol ?? 1.0;
      if (mv <= 0.005) return;
      if (beatInBar % 4 === 0 && this.musicMode !== 'lobby') {
        const kickVol = (this.musicMode === 'overdrive' || this.musicMode === 'showdown' ? 0.08 : 0.055) * mv;
        this._kick(now, kickVol);
      }

      // Soft hi-hat tick on off-beats
      if (beatInBar % 2 === 1 && this.musicMode !== 'lobby') {
        this._hat(now, 0.015 * mv);
      }

      // Rolling 8th-note synthwave bass
      if (beatInBar % 2 === 0) {
        const root = bassRoots[(bar * 2 + (beatInBar >= 8 ? 1 : 0)) % bassRoots.length];
        const octaveBump = beatInBar % 4 === 2 ? 2 : 1;
        this._synthBass(now, root * octaveBump, stepMs * 1.7 / 1000, (this.musicMode === 'lobby' ? 0.025 : 0.042) * mv);
      }

      // Shimmering Neon Arpeggio
      if (this.musicMode === 'showdown' || this.musicMode === 'overdrive' || beatInBar % 2 === 0) {
        const idx = bar * 4 + (beatInBar % 4);
        const freq = arpNotes[idx % arpNotes.length] * (this.musicMode === 'overdrive' && beatInBar % 8 === 6 ? 2 : 1);
        this._synthArp(now, freq, stepMs * 1.4 / 1000, (this.musicMode === 'lobby' ? 0.016 : 0.024) * mv);
      }

      this._step += 1;
    }, stepMs);
  }

  _kick(now, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  _hat(now, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(6400 + Math.random() * 1400, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  _synthBass(now, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.musicMode === 'overdrive' ? 680 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _synthArp(now, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this._arpWave || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const v = osc.type === 'sawtooth' ? vol * 0.55 : vol;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.12, startOffset = 0, freqEnd = null) {
    const ctx = this._ensureCtx();
    const sv = this.sfxVol ?? 1.0;
    if (!ctx || sv <= 0.005) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal * sv, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Expressive LEGO / Nintendo-style musical Game-Show Host vocal blips (zero robotic TTS!)
  hostChatter(mood = 'hype') {
    const notes =
      mood === 'drama'
        ? [440, 392, 523.25, 349.23, 587.33]
        : mood === 'win'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 587.33, 659.25, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this._tone(f, 0.075, 'triangle', 0.085, idx * 0.068, f * 1.08);
    });
  }

  click() {
    this._tone(720, 0.055, 'triangle', 0.09, 0, 980);
  }

  emote() {
    this._tone(580, 0.08, 'sine', 0.09, 0, 920);
    this._tone(920, 0.1, 'triangle', 0.08, 0.05, 1180);
  }

  diceTick() {
    this._tone(380 + Math.random() * 340, 0.04, 'square', 0.045);
  }

  diceLand(val) {
    const base = 360 + val * 42;
    this._tone(base, 0.15, 'triangle', 0.13, 0, base * 1.25);
    this._tone(base * 1.5, 0.2, 'sine', 0.1, 0.05);
  }

  hop(stepIdx = 0) {
    const pitch = 310 + (stepIdx % 6) * 44;
    this._tone(pitch, 0.09, 'sine', 0.11, 0, pitch * 1.38);
  }

  coin() {
    this._tone(880, 0.1, 'sine', 0.11, 0);
    this._tone(1318.5, 0.17, 'triangle', 0.11, 0.065);
  }

  orbPickup() {
    this._tone(1046, 0.07, 'sine', 0.09, 0, 1568);
  }

  bonus() {
    [784, 987.7, 1174.6, 1568].forEach((f, i) => {
      this._tone(f, 0.16, 'triangle', 0.11, i * 0.05);
    });
  }

  shopOpen() {
    [523.25, 659.25, 1046.5].forEach((f, i) => {
      this._tone(f, 0.12, 'sine', 0.09, i * 0.045);
    });
  }

  itemUse() {
    this._tone(440, 0.16, 'sawtooth', 0.08, 0, 880);
    this._tone(880, 0.18, 'triangle', 0.1, 0.08, 1320);
  }

  minePlant() {
    this._tone(520, 0.09, 'square', 0.07, 0, 260);
    this._tone(780, 0.07, 'sine', 0.08, 0.09);
  }

  mineExplode() {
    this._tone(190, 0.36, 'sawtooth', 0.15, 0, 42);
    this._tone(120, 0.42, 'square', 0.11, 0.03, 32);
  }

  trap() {
    this._tone(240, 0.22, 'sawtooth', 0.1, 0, 88);
    this._tone(175, 0.24, 'square', 0.07, 0.07, 62);
  }

  laserHit() {
    this._tone(320, 0.16, 'sawtooth', 0.1, 0, 110);
  }

  shieldBlock() {
    this._tone(540, 0.1, 'sine', 0.11, 0, 840);
    this._tone(1080, 0.2, 'triangle', 0.1, 0.06);
  }

  boost() {
    this._tone(280, 0.28, 'sawtooth', 0.09, 0, 1040);
    this._tone(440, 0.28, 'triangle', 0.09, 0.04, 1560);
  }

  portal() {
    this._tone(680, 0.3, 'sine', 0.11, 0, 180);
    this._tone(220, 0.35, 'triangle', 0.11, 0.11, 1160);
  }

  chaos() {
    [440, 554.3, 659.2, 830.6, 987.7].forEach((f, i) => {
      this._tone(f, 0.18, 'sawtooth', 0.075, i * 0.05);
    });
  }

  overdrive() {
    [220, 330, 440, 660, 880].forEach((f, i) => {
      this._tone(f, 0.35, 'sawtooth', 0.09, i * 0.07, f * 1.12);
    });
  }

  star() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.26, 'triangle', 0.13, i * 0.06);
    });
  }

  bonusStar() {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5, 1760];
    notes.forEach((f, i) => {
      this._tone(f, 0.3, 'triangle', 0.12, i * 0.065);
    });
  }

  victoryFanfare() {
    // Console-style celebratory brassy synth triad + golden arpeggio flourish!
    const seq = [
      [523.25, 0.0, 0.14],
      [659.25, 0.13, 0.14],
      [783.99, 0.26, 0.16],
      [1046.5, 0.42, 0.55],
      [783.99, 0.42, 0.52],
      [659.25, 0.42, 0.52],
      [1318.5, 0.62, 0.45],
      [1567.98, 0.78, 0.65]
    ];
    seq.forEach(([f, t, dur]) => {
      this._tone(f, dur, 'triangle', 0.11, t);
    });
  }

  bossAlarm() {
    [180, 140, 180, 120].forEach((f, i) => {
      this._tone(f, 0.24, 'sawtooth', 0.12, i * 0.18, f * 0.85);
    });
  }

  ultimateBurst() {
    this._tone(160, 0.32, 'sawtooth', 0.12, 0, 640);
    [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      this._tone(f, 0.28, 'triangle', 0.12, 0.08 + i * 0.055);
    });
  }

  pongHit() {
    this._tone(640 + Math.random() * 160, 0.055, 'square', 0.07);
  }

  quickDrawGo() {
    this._tone(987.77, 0.16, 'sawtooth', 0.12, 0, 1480);
  }

  victory() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    chord.forEach((f, i) => {
      this._tone(f, 0.5, 'triangle', 0.12, i * 0.08);
    });
  }
}

export const sfx = new SoundEngine();
