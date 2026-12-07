// Chaos Verse AAA Audio Engine — 8 Per-Biome Soundscapes + Adaptive Sequencer + Master Limiter + MXC 3-Host Booth
import { HOST_PERSONAS, HOST_QUIP_LIST, HOST_QUIPS_BY_ID } from './hostQuips.js';

const BIOME_PROFILES = {
  tropical: {
    bpmOffset: 2,
    arpWave: 'sine',
    bassWave: 'triangle',
    snareStyle: 'wood',
    // Bright C-Major / Lydian island marimba vibe
    bassRoots: [65.41, 65.41, 87.31, 87.31, 98.0, 98.0, 73.42, 98.0],
    arpNotes: [
      261.63, 329.63, 392.0, 523.25,
      349.23, 440.0, 523.25, 659.25,
      392.0, 493.88, 587.33, 783.99,
      293.66, 392.0, 493.88, 587.33
    ],
    ambient: { filterType: 'bandpass', freq: 420, q: 0.9, lfoHz: 0.16, lfoDepth: 210, gain: 0.022 } // Ocean surf waves
  },
  frost: {
    bpmOffset: -4,
    arpWave: 'sine',
    bassWave: 'triangle',
    snareStyle: 'chime',
    // Crystalline D-Major glockenspiel chimes
    bassRoots: [73.42, 73.42, 98.0, 98.0, 110.0, 110.0, 82.41, 110.0],
    arpNotes: [
      587.33, 739.99, 880.0, 1174.66,
      392.0, 493.88, 587.33, 783.99,
      440.0, 554.37, 659.25, 880.0,
      493.88, 587.33, 739.99, 880.0
    ],
    ambient: { filterType: 'bandpass', freq: 1450, q: 2.8, lfoHz: 0.12, lfoDepth: 480, gain: 0.015 } // Alpine wind shimmer
  },
  volcano: {
    bpmOffset: 6,
    arpWave: 'sawtooth',
    bassWave: 'sawtooth',
    snareStyle: 'tribal',
    // Intense E-Phrygian molten percussion & synth brass
    bassRoots: [82.41, 82.41, 87.31, 87.31, 73.42, 73.42, 65.41, 77.78],
    arpNotes: [
      329.63, 349.23, 415.3, 493.88,
      349.23, 440.0, 523.25, 659.25,
      293.66, 349.23, 440.0, 587.33,
      329.63, 392.0, 493.88, 622.25
    ],
    ambient: { filterType: 'lowpass', freq: 135, q: 1.4, lfoHz: 0.22, lfoDepth: 45, gain: 0.042 } // Geothermal magma rumble
  },
  sky: {
    bpmOffset: -2,
    arpWave: 'triangle',
    bassWave: 'sine',
    snareStyle: 'soft',
    // Airy F-Lydian celestial harp & clouds
    bassRoots: [87.31, 87.31, 98.0, 98.0, 110.0, 110.0, 130.81, 98.0],
    arpNotes: [
      349.23, 440.0, 523.25, 659.25,
      392.0, 493.88, 587.33, 739.99,
      440.0, 523.25, 659.25, 880.0,
      523.25, 659.25, 783.99, 1046.5
    ],
    ambient: { filterType: 'bandpass', freq: 920, q: 1.5, lfoHz: 0.14, lfoDepth: 320, gain: 0.016 } // High-altitude cloud breeze
  },
  haunted: {
    bpmOffset: -6,
    arpWave: 'sawtooth',
    bassWave: 'triangle',
    snareStyle: 'ghost',
    // Spooky D-Harmonic-Minor harpsichord + ghostly theremin accents
    bassRoots: [73.42, 73.42, 69.3, 69.3, 58.27, 58.27, 55.0, 69.3],
    arpNotes: [
      293.66, 349.23, 440.0, 554.37,
      277.18, 349.23, 440.0, 587.33,
      233.08, 293.66, 349.23, 466.16,
      220.0, 277.18, 329.63, 440.0
    ],
    ambient: { filterType: 'bandpass', freq: 520, q: 4.2, lfoHz: 0.19, lfoDepth: 190, gain: 0.019 } // Hollow graveyard wind
  },
  candy: {
    bpmOffset: 8,
    arpWave: 'square',
    bassWave: 'triangle',
    snareStyle: 'pop',
    // Bouncy F-Major Sugar Rush arcade chiptune!
    bassRoots: [87.31, 87.31, 110.0, 110.0, 116.54, 116.54, 130.81, 98.0],
    arpNotes: [
      349.23, 440.0, 523.25, 698.46,
      440.0, 523.25, 659.25, 880.0,
      466.16, 587.33, 698.46, 932.33,
      523.25, 659.25, 783.99, 1046.5
    ],
    ambient: null // Crisp, bright arcade floor — chimes triggered musically instead of noise
  },
  cyber: {
    bpmOffset: 4,
    arpWave: 'triangle',
    bassWave: 'sawtooth',
    snareStyle: 'synth',
    // Classic 80s Cyber Synthwave C-Minor
    bassRoots: [65.41, 65.41, 51.91, 51.91, 77.78, 77.78, 58.27, 58.27],
    arpNotes: [
      261.63, 311.13, 392.0, 523.25,
      207.65, 261.63, 311.13, 415.3,
      311.13, 392.0, 466.16, 622.25,
      233.08, 293.66, 349.23, 466.16
    ],
    ambient: { filterType: 'bandpass', freq: 2400, q: 0.7, lfoHz: 0.09, lfoDepth: 350, gain: 0.011 } // Neon rain & city hum
  },
  classic_v1: {
    bpmOffset: 6,
    arpWave: 'square',
    bassWave: 'triangle',
    snareStyle: 'wood',
    // Retro Nintendo/Arcade G-Major upbeat party anthem!
    bassRoots: [98.0, 98.0, 73.42, 73.42, 82.41, 82.41, 65.41, 73.42],
    arpNotes: [
      392.0, 493.88, 587.33, 783.99,
      293.66, 369.99, 440.0, 587.33,
      329.63, 392.0, 493.88, 659.25,
      261.63, 329.63, 392.0, 523.25
    ],
    ambient: null
  }
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.voiceEnabled = false;
    this.musicMode = 'lobby'; // 'lobby' | 'board' | 'overdrive' | 'showdown' | 'victory'
    this.biome = 'tropical';
    this.urgent = false;
    this.ducked = false;
    this.musicVol = 1.0;
    this.sfxVol = 1.0;
    this._seqTimer = null;
    this._step = 0;
    this._compressor = null;
    this._musicBus = null;
    this._ambientBus = null;
    this._sfxBus = null;
    this._noiseBuffer = null;
    this._ambientNodes = null;
    this._hostBuffers = new Map();
    this._hostLoading = new Map();
    this._activeHostSource = null;
    this._hostPlaySeq = 0;
    this._hostPreloaded = false;
    this.hostMode = 'trio';
    this._lastHostClipId = null;
    this._lastHostId = null;

    // Studio Multi-Instrument Soundtrack (.m4a) & Sampled Foley Engine!
    this._studioTrackBuffers = new Map();
    this._studioTrackLoading = new Map();
    this._studioActiveTrack = null; // { key, src, gain }
    this._studioTrackSeq = 0;
    this._studioSfxBuffers = new Map();
    this._studioSfxPreloaded = false;
  }

  toggleVoice() {
    this.voiceEnabled = false;
    return false;
  }

  announce() {
    // Robotic browser TTS removed — crisp Web Audio SFX & fanfares handle all callouts!
  }

  setBiome(biome) {
    if (!biome || this.biome === biome) return;
    this.biome = biome;
    if (this._seqTimer || this._ambientNodes || this._studioActiveTrack) {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this._initMixBuses();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this._seqTimer && !this._studioActiveTrack) {
      this._startSequencer();
    }
    return this.ctx;
  }

  _initMixBuses() {
    if (!this.ctx || this._compressor) return;
    try {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
      comp.knee.setValueAtTime(18, this.ctx.currentTime);
      comp.ratio.setValueAtTime(6, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
      comp.release.setValueAtTime(0.14, this.ctx.currentTime);

      // Warm Console Master EQ (gentle low-shelf warmth + air sparkle)
      const warmLow = this.ctx.createBiquadFilter();
      warmLow.type = 'lowshelf';
      warmLow.frequency.setValueAtTime(110, this.ctx.currentTime);
      warmLow.gain.setValueAtTime(3.2, this.ctx.currentTime);
      warmLow.connect(comp);
      comp.connect(this.ctx.destination);
      this._compressor = comp;
      this._masterEq = warmLow;

      this._musicBus = this.ctx.createGain();
      this._ambientBus = this.ctx.createGain();
      this._sfxBus = this.ctx.createGain();

      this._musicBus.connect(warmLow);
      this._ambientBus.connect(warmLow);
      this._sfxBus.connect(warmLow);

      // Lush Stereo Studio Hall Convolver Reverb Send (glues music & SFX into a console stadium mix!)
      try {
        const sr = this.ctx.sampleRate;
        const irLen = Math.floor(sr * 1.25);
        const irBuf = this.ctx.createBuffer(2, irLen, sr);
        for (let ch = 0; ch < 2; ch++) {
          const data = irBuf.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < irLen; i++) {
            const decay = Math.pow(1 - i / irLen, 2.7);
            const raw = (Math.random() * 2 - 1) * decay;
            lp = lp * 0.62 + raw * 0.38;
            data[i] = lp;
          }
        }
        const conv = this.ctx.createConvolver();
        conv.buffer = irBuf;
        const revOut = this.ctx.createGain();
        revOut.gain.setValueAtTime(0.24, this.ctx.currentTime);
        conv.connect(revOut);
        revOut.connect(warmLow);

        const musicRevSend = this.ctx.createGain();
        musicRevSend.gain.setValueAtTime(0.32, this.ctx.currentTime);
        this._musicBus.connect(musicRevSend);
        musicRevSend.connect(conv);

        const sfxRevSend = this.ctx.createGain();
        sfxRevSend.gain.setValueAtTime(0.22, this.ctx.currentTime);
        this._sfxBus.connect(sfxRevSend);
        sfxRevSend.connect(conv);
        this._reverb = conv;
      } catch {
        this._reverb = null;
      }

      this._applyBusGains(true);
    } catch {
      this._compressor = null;
    }
  }

  _getMusicDest() {
    return this._musicBus || this.ctx?.destination;
  }

  _getSfxDest() {
    return this._sfxBus || this.ctx?.destination;
  }

  _applyBusGains(immediate = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const duckMult = this.ducked ? 0.36 : 1.0;
    const targetMusic = (this.muted || !this.musicEnabled ? 0 : this.musicVol) * duckMult;
    const targetAmbient = (this.muted || !this.musicEnabled ? 0 : this.musicVol) * (this.ducked ? 0.32 : 1.0);
    const targetSfx = this.muted ? 0 : this.sfxVol;

    const ramp = (node, val) => {
      if (!node) return;
      try {
        node.gain.cancelScheduledValues(now);
        if (immediate) {
          node.gain.setValueAtTime(val, now);
        } else {
          node.gain.setTargetAtTime(val, now, 0.08);
        }
      } catch {
        // Ignore browser gain ramp quirks
      }
    };
    ramp(this._musicBus, targetMusic);
    ramp(this._ambientBus, targetAmbient);
    ramp(this._sfxBus, targetSfx);
  }

  setDucking(active) {
    const next = Boolean(active);
    if (this.ducked === next) return;
    this.ducked = next;
    this._applyBusGains(false);
  }

  unlock() {
    this._ensureCtx();
    this.preloadHostVoices();
    this.preloadStudioSfx();
  }

  _resolveStudioTrackKey() {
    if (this.musicMode === 'lobby') return 'lobby';
    if (this.musicMode === 'victory') return 'victory';
    if (this.musicMode === 'showdown') return 'showdown';
    if (this.biome === 'tropical' || this.biome === 'candy') return 'tropical';
    if (this.biome === 'haunted') return 'haunted';
    if (this.biome === 'frost' || this.biome === 'sky') return 'frost_sky';
    return 'cyber';
  }

  _resolveStudioPlaybackRate() {
    if (this.musicMode === 'showdown' && this.urgent) return 1.12;
    if (this.musicMode === 'overdrive') return 1.07;
    return 1.0;
  }

  async _loadStudioTrackBuffer(key) {
    if (!this.ctx || typeof fetch !== 'function') return null;
    if (this._studioTrackBuffers.has(key)) return this._studioTrackBuffers.get(key);
    if (this._studioTrackLoading.has(key)) return this._studioTrackLoading.get(key);
    const p = fetch(`/audio/music/${key}.m4a`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab.slice(0)) : null))
      .then((buf) => {
        if (buf) this._studioTrackBuffers.set(key, buf);
        this._studioTrackLoading.delete(key);
        return buf;
      })
      .catch(() => {
        this._studioTrackLoading.delete(key);
        return null;
      });
    this._studioTrackLoading.set(key, p);
    return p;
  }

  _stopStudioTrack(fadeSec = 0.35) {
    const cur = this._studioActiveTrack;
    this._studioActiveTrack = null;
    if (!cur || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      cur.gain.gain.cancelScheduledValues(now);
      cur.gain.gain.setValueAtTime(Math.max(0.0001, cur.gain.gain.value), now);
      cur.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      cur.src.stop(now + fadeSec + 0.04);
    } catch { /* already stopped */ }
  }

  async _startStudioTrack() {
    if (this.muted || !this.musicEnabled || !this.ctx) return false;
    const key = this._resolveStudioTrackKey();
    const rate = this._resolveStudioPlaybackRate();
    if (this._studioActiveTrack && this._studioActiveTrack.key === key) {
      try {
        this._studioActiveTrack.src.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.15);
      } catch { /* ignore */ }
      return true;
    }

    const seq = ++this._studioTrackSeq;
    const buf = await this._loadStudioTrackBuffer(key);
    if (!buf || seq !== this._studioTrackSeq || this.muted || !this.musicEnabled || !this.ctx) return false;

    // Fade out previous studio track and stop procedural synth fallback!
    this._stopStudioTrack(0.5);
    if (this._seqTimer) {
      clearInterval(this._seqTimer);
      this._seqTimer = null;
    }

    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.setValueAtTime(rate, now);

      const gain = this.ctx.createGain();
      const targetGain = this.musicMode === 'lobby' ? 0.36 : this.musicMode === 'showdown' ? 0.44 : 0.38;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.55);

      src.connect(gain);
      gain.connect(this._getMusicDest());
      src.start(now);
      this._studioActiveTrack = { key, src, gain };
      return true;
    } catch {
      return false;
    }
  }

  preloadStudioSfx() {
    if (this._studioSfxPreloaded || !this.ctx || typeof fetch !== 'function') return;
    this._studioSfxPreloaded = true;
    const keys = ['star_get', 'achievement', 'coin_chime', 'dice_hit', 'dice_tick', 'trap_boom', 'victory_fanfare'];
    keys.forEach((k) => {
      fetch(`/audio/sfx/${k}.m4a`)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab.slice(0)) : null))
        .then((buf) => {
          if (buf) this._studioSfxBuffers.set(k, buf);
        })
        .catch(() => {});
    });
  }

  _playStudioSfx(key, gainVal = 0.65, rate = 1.0) {
    if (this.muted) return false;
    const ctx = this._ensureCtx();
    if (!ctx) return false;
    const buf = this._studioSfxBuffers.get(key);
    if (!buf) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(rate, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      src.connect(gain);
      gain.connect(this._getSfxDest());
      src.start(ctx.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this._stopSequencer();
    else if (this.musicEnabled) this._startSequencer();
    this._applyBusGains(false);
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
    this._applyBusGains(false);
    return this.musicEnabled;
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (mode !== 'showdown') this.urgent = false;
    if (this._seqTimer || this._studioActiveTrack) {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  setMusicVolume(v) {
    this.musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    this._applyBusGains(false);
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    this._applyBusGains(false);
  }

  setUrgent(isUrgent) {
    const next = Boolean(isUrgent);
    if (this.urgent === next) return;
    this.urgent = next;
    if (this._studioActiveTrack && this.musicMode === 'showdown') {
      try {
        this._studioActiveTrack.src.playbackRate.setTargetAtTime(this._resolveStudioPlaybackRate(), this.ctx.currentTime, 0.15);
      } catch { /* ignore */ }
    }
    if (this._seqTimer && this.musicMode === 'showdown') {
      this._stopSequencer();
      if (this.musicEnabled && !this.muted) this._startSequencer();
    }
  }

  _getPinkNoiseBuffer() {
    if (!this.ctx) return null;
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Paul Kellet pink-noise approximation (warm, smooth, zero harsh hiss)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    this._noiseBuffer = buf;
    return buf;
  }

  _stopAmbient() {
    if (!this._ambientNodes) return;
    const { src, lfo, gain, filter } = this._ambientNodes;
    try {
      src.stop();
      src.disconnect();
    } catch {}
    try {
      lfo.stop();
      lfo.disconnect();
    } catch {}
    try {
      filter.disconnect();
      gain.disconnect();
    } catch {}
    this._ambientNodes = null;
  }

  _startAmbient(profile) {
    this._stopAmbient();
    if (!this.ctx || this.muted || !this.musicEnabled) return;
    if (!profile?.ambient) return;
    // Keep fast arcade showdowns & victory podium crisp without background wind/surf
    if (this.musicMode === 'showdown' || this.musicMode === 'victory') return;

    const buf = this._getPinkNoiseBuffer();
    if (!buf) return;
    try {
      const now = this.ctx.currentTime;
      const cfg = profile.ambient;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = cfg.filterType;
      filter.frequency.setValueAtTime(cfg.freq, now);
      filter.Q.setValueAtTime(cfg.q, now);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(cfg.lfoHz, now);
      lfoGain.gain.setValueAtTime(cfg.lfoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gain = this.ctx.createGain();
      const modeScale = this.musicMode === 'lobby' ? 0.65 : 1.0;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(cfg.gain * modeScale, now + 0.8);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this._ambientBus || this.ctx.destination);

      src.start(now);
      lfo.start(now);
      this._ambientNodes = { src, lfo, gain, filter };
    } catch {
      this._ambientNodes = null;
    }
  }

  _stopSequencer() {
    if (this._seqTimer) {
      clearInterval(this._seqTimer);
      this._seqTimer = null;
    }
    this._stopStudioTrack(0.35);
    this._stopAmbient();
  }

  _startSequencer() {
    if (this._seqTimer) {
      clearInterval(this._seqTimer);
      this._seqTimer = null;
    }
    this._stopAmbient();
    if (this.muted || !this.musicEnabled || !this.ctx) return;

    const profile = BIOME_PROFILES[this.biome] || BIOME_PROFILES.cyber;
    this._startAmbient(profile);

    // Launch real studio multi-instrument .m4a soundtrack (smooth crossfade); skip oscillator sequencer if studio track is cached!
    const targetKey = this._resolveStudioTrackKey();
    if (this._studioTrackBuffers.has(targetKey)) {
      this._startStudioTrack();
      return;
    }
    this._startStudioTrack();

    // 16th-note interval per mode (Final-5-Seconds Urgent Frenzy boosts Showdown to 166 BPM!)
    const baseBpm =
      this.musicMode === 'showdown'
        ? (this.urgent ? 166 : 136)
        : this.musicMode === 'victory'
        ? 124
        : this.musicMode === 'overdrive'
        ? 128 + Math.max(0, profile.bpmOffset * 0.5)
        : this.musicMode === 'board'
        ? 112 + profile.bpmOffset
        : 94;
    const stepMs = (60 / baseBpm / 4) * 1000;

    // Victory mode uses a jubilant C-Major championship progression regardless of world biome
    let bassRoots = profile.bassRoots;
    let arpNotes = profile.arpNotes;
    let arpWave = profile.arpWave;
    let bassWave = profile.bassWave;
    const snareStyle = profile.snareStyle;

    if (this.musicMode === 'victory') {
      bassRoots = [65.41, 65.41, 87.31, 87.31, 98.0, 98.0, 130.81, 98.0];
      arpNotes = [
        523.25, 659.25, 783.99, 1046.5,
        349.23, 440.0, 523.25, 698.46,
        392.0, 493.88, 587.33, 783.99,
        523.25, 659.25, 783.99, 1046.5
      ];
      arpWave = 'triangle';
      bassWave = 'triangle';
    }

    this._arpWave = arpWave;
    this._bassWave = bassWave;

    this._seqTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      if ((this.musicVol ?? 1.0) <= 0.005) return;
      const now = this.ctx.currentTime;
      const s = this._step % 64;
      const bar = Math.floor(s / 16); // 0..3
      const beatInBar = s % 16;

      // Kick on 0, 4, 8, 12 (stronger in board/overdrive/showdown/victory)
      if (beatInBar % 4 === 0 && this.musicMode !== 'lobby') {
        const kickVol =
          this.musicMode === 'overdrive' || this.musicMode === 'showdown'
            ? 0.085
            : this.musicMode === 'victory'
            ? 0.072
            : 0.056;
        this._kick(now, kickVol);
      }

      // Biome-flavored backbeat accent on steps 4 & 12 (tribal tom on volcano, woodblock on tropical/classic, pop on candy, ghost shimmer on haunted)
      if ((beatInBar === 4 || beatInBar === 12) && this.musicMode !== 'lobby') {
        this._biomePerc(now, snareStyle, 0.026);
      }

      // Soft hi-hat tick on off-beats
      if (beatInBar % 2 === 1 && this.musicMode !== 'lobby') {
        this._hat(now, snareStyle === 'chime' ? 0.011 : 0.015);
      }

      // Rolling 8th-note biome bass
      if (beatInBar % 2 === 0) {
        const root = bassRoots[(bar * 2 + (beatInBar >= 8 ? 1 : 0)) % bassRoots.length];
        const octaveBump = beatInBar % 4 === 2 ? 2 : 1;
        this._synthBass(now, root * octaveBump, (stepMs * 1.7) / 1000, this.musicMode === 'lobby' ? 0.024 : 0.04);
      }

      // Shimmering Biome Arpeggio / Melody
      if (this.musicMode === 'showdown' || this.musicMode === 'overdrive' || this.musicMode === 'victory' || beatInBar % 2 === 0) {
        const idx = bar * 4 + (beatInBar % 4);
        const octMult =
          (this.musicMode === 'overdrive' && beatInBar % 8 === 6) ||
          (this.musicMode === 'victory' && beatInBar % 4 === 3)
            ? 2
            : 1;
        const freq = arpNotes[idx % arpNotes.length] * octMult;
        this._synthArp(now, freq, (stepMs * 1.45) / 1000, this.musicMode === 'lobby' ? 0.015 : 0.023);
      }

      // Signature Per-Biome Musical Flourishes (subtle, once every 1–2 bars in board/lobby/victory)
      if (beatInBar === 0 && (this.musicMode === 'board' || this.musicMode === 'overdrive')) {
        if (this.biome === 'haunted' && bar % 2 === 1) {
          // Ghostly sliding theremin whisper
          this._thereminWhisper(now, arpNotes[bar * 4] * 2, 0.55, 0.014);
        } else if (this.biome === 'frost' && bar % 2 === 0) {
          // High crystalline icicle bell overtone
          this._synthArp(now, arpNotes[bar * 4 + 3] * 2, 0.42, 0.014);
        } else if (this.biome === 'sky' && bar % 2 === 0) {
          // Warm floating celestial fifth pad
          this._padChord(now, [arpNotes[bar * 4], arpNotes[bar * 4] * 1.5], 0.9, 0.013);
        } else if (this.biome === 'candy' && bar % 2 === 1) {
          // Sparkly sugar-bell double glint
          this._synthArp(now, arpNotes[bar * 4 + 2] * 2, 0.14, 0.016);
        } else if (this.biome === 'tropical' && bar % 2 === 0) {
          // Steel-drum island overtone ping
          this._synthArp(now, arpNotes[bar * 4 + 1] * 2, 0.18, 0.015);
        }
      } else if (beatInBar === 0 && this.musicMode === 'victory') {
        this._padChord(now, [arpNotes[bar * 4] * 0.5, arpNotes[bar * 4 + 1] * 0.5, arpNotes[bar * 4 + 2] * 0.5], 0.72, 0.015);
      }

      this._step += 1;
    }, stepMs);
  }

  _kick(now, vol) {
    const dest = this._getMusicDest();
    // Punchy Sub-Sine Body Drop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    gain.gain.setValueAtTime(vol * 1.15, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);

    // Tactile Studio Beater Click Transient
    const click = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1650, now);
    click.frequency.exponentialRampToValueAtTime(220, now + 0.018);
    cGain.gain.setValueAtTime(vol * 0.32, now);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    click.connect(cGain);
    cGain.connect(dest);
    click.start(now);
    click.stop(now + 0.025);
  }

  _noiseBurst(now, dur, filterType, freq, q, vol, dest) {
    const buf = this._getPinkNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, now);
    flt.Q.setValueAtTime(q, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 1.4);
    src.stop(now + dur + 0.015);
  }

  _biomePerc(now, style, vol) {
    const dest = this._getMusicDest();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (style === 'tribal') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(74, now + 0.12);
      gain.gain.setValueAtTime(vol * 1.35, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      this._noiseBurst(now, 0.045, 'bandpass', 1400, 1.8, vol * 0.55, dest);
    } else if (style === 'wood') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.048);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      this._noiseBurst(now, 0.032, 'bandpass', 2400, 2.2, vol * 0.45, dest);
    } else if (style === 'pop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
      gain.gain.setValueAtTime(vol * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      this._noiseBurst(now, 0.065, 'bandpass', 2200, 1.4, vol * 0.72, dest);
    } else if (style === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2349.3, now);
      gain.gain.setValueAtTime(vol * 0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      this._noiseBurst(now, 0.055, 'highpass', 4200, 1.0, vol * 0.45, dest);
    } else {
      // Crisp studio acoustic snare/clap snap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.06);
      gain.gain.setValueAtTime(vol * 0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      this._noiseBurst(now, 0.095, 'bandpass', 1950, 1.1, vol * 0.95, dest);
    }
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  _hat(now, vol) {
    // Authentic studio filtered-noise closed hi-hat (zero 8-bit square beeps!)
    this._noiseBurst(now, 0.038, 'highpass', 7600 + Math.random() * 1200, 0.9, vol * 1.45, this._getMusicDest());
  }

  _synthBass(now, freq, dur, vol) {
    const dest = this._getMusicDest();
    // Warm resonant lowpass bass + deep clean sub-sine foundation
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = this._bassWave || 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(this.musicMode === 'overdrive' ? 760 : 520, now);
    filter.frequency.exponentialRampToValueAtTime(135, now + dur);
    gain.gain.setValueAtTime(vol * 0.92, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
  }

  _synthArp(now, freq, dur, vol) {
    // Lush Dual-Detuned Stereo PolySynth Pluck through Swept Resonant Lowpass Filter!
    const dest = this._getMusicDest();
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const wave = this._arpWave || 'triangle';
    oscA.type = wave;
    oscB.type = wave === 'square' ? 'triangle' : 'sine';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 1.0045, now); // +7.8 cents lush studio chorus detune!
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.8, now);
    filter.frequency.setValueAtTime(Math.min(5200, freq * 5.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.6), now + dur);
    const v = wave === 'sawtooth' ? vol * 0.56 : wave === 'square' ? vol * 0.48 : vol * 0.92;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + dur + 0.025);
    oscB.stop(now + dur + 0.025);
  }

  _thereminWhisper(now, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.96, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + dur);
    lfo.frequency.setValueAtTime(6.2, now);
    lfoGain.gain.setValueAtTime(12, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this._getMusicDest());
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);
  }

  _padChord(now, freqs, dur, vol) {
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this._getMusicDest());
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.12, startOffset = 0, freqEnd = null) {
    const ctx = this._ensureCtx();
    if (!ctx || (this.sfxVol ?? 1.0) <= 0.005) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this._getSfxDest());
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // ==================== REAL SPOKEN MXC 3-HOST STUDIO ANNOUNCER ENGINE ====================
  preloadHostVoices() {
    if (this._hostPreloaded || typeof fetch !== 'function' || typeof window === 'undefined') return;
    this._hostPreloaded = true;
    const priority = [
      'three', 'two', 'one', 'go', 'finish', 'final_frenzy',
      'welcome_vic', 'welcome_kenny', 'welcome_guy',
      'showtime_vic', 'showtime_kenny', 'showtime_guy',
      'showtime_3r_vic', 'showtime_3r_kenny', 'showtime_3r_guy',
      'round_2_vic', 'round_2_kenny', 'final_round_guy',
      'five_seconds_kenny', 'mg_winner_vic', 'mg_winner_kenny', 'mg_winner_guy'
    ];
    priority.forEach((id) => {
      this._loadHostBuffer(id).catch(() => {});
    });
  }

  async _loadHostBuffer(clipId) {
    if (!clipId || typeof fetch !== 'function') return null;
    if (this._hostBuffers.has(clipId)) return this._hostBuffers.get(clipId);
    if (this._hostLoading.has(clipId)) return this._hostLoading.get(clipId);

    const ctx = this._ensureCtx();
    if (!ctx) return null;

    const promise = fetch(`/audio/host/${clipId}.mp3`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((buf) => {
        this._hostBuffers.set(clipId, buf);
        this._hostLoading.delete(clipId);
        return buf;
      })
      .catch(() => {
        this._hostLoading.delete(clipId);
        return null;
      });

    this._hostLoading.set(clipId, promise);
    return promise;
  }

  stopHostVoice() {
    this._hostPlaySeq += 1;
    if (this._activeHostSource) {
      try { this._activeHostSource.stop(); } catch (_) {}
      this._activeHostSource = null;
    }
    if (this._activeHostHtmlAudio) {
      try {
        this._activeHostHtmlAudio.pause();
        this._activeHostHtmlAudio.currentTime = 0;
      } catch (_) {}
      this._activeHostHtmlAudio = null;
    }
  }

  playHostClip(clipId, opts = {}) {
    if (!clipId || this.muted || this.hostVoiceMuted || this.hostMode === 'off' || (this.sfxVol ?? 1.0) <= 0.005) return;
    if (typeof window === 'undefined') return;

    const safeId = HOST_VOICE_SET.has(clipId) ? clipId : 'react_hype_kenny';
    const seq = ++this._hostPlaySeq;

    // Stop any currently speaking clip cleanly so two announcer lines never talk over each other
    if (this._activeHostSource) {
      try { this._activeHostSource.stop(); } catch (_) {}
      this._activeHostSource = null;
    }

    const ctx = this._ensureCtx();
    if (!ctx) return;

    const startBuffer = (buf) => {
      if (!buf || seq !== this._hostPlaySeq || this.muted || this.hostVoiceMuted || this.hostMode === 'off') return;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      // Clean broadcast studio presence boost (natural voice clarity over music!)
      const gain = ctx.createGain();
      const vol = opts.volume ?? 1.65;
      gain.gain.setValueAtTime(vol, ctx.currentTime);

      src.connect(gain);
      gain.connect(this._getSfxDest());

      const shouldDuck = opts.duck !== false;
      const wasInCutscene = typeof document !== 'undefined' && document.body?.classList?.contains('cutscene-active');
      if (shouldDuck && !wasInCutscene) {
        this.setDucking(true);
      }

      this._activeHostSource = src;
      src.onended = () => {
        if (this._activeHostSource === src) this._activeHostSource = null;
        if (shouldDuck && typeof document !== 'undefined' && !document.body?.classList?.contains('cutscene-active')) {
          this.setDucking(false);
        }
      };
      try {
        src.start(0);
      } catch (_) {
        if (this._activeHostSource === src) this._activeHostSource = null;
      }
    };

    const cached = this._hostBuffers.get(safeId);
    if (cached) {
      startBuffer(cached);
    } else {
      this._loadHostBuffer(safeId).then((buf) => {
        if (buf) startBuffer(buf);
      });
    }
  }

  // Real spoken MXC 3-Host studio booth banter — returns exact chosen quip so captions match audio!
  hostChatter(mood = 'hype', text = '', explicitClip = null) {
    const quip = this.pickHostQuip(text, mood, explicitClip);
    if (!quip) return null;
    this._lastHostClipId = quip.id;
    this._lastHostId = quip.host;
    if (this.hostMode !== 'off' && !this.hostVoiceMuted) {
      this.playHostClip(quip.id);
    }
    return quip;
  }

  pickHostQuip(text = '', mood = 'hype', explicitClip = null) {
    if (explicitClip && HOST_QUIPS_BY_ID[explicitClip]) {
      return HOST_QUIPS_BY_ID[explicitClip];
    }
    const category = resolveHostCategory(text, mood, explicitClip);
    let pool = HOST_QUIP_LIST.filter((q) => q.category === category);
    if (pool.length === 0) {
      const fbCat = mood === 'drama' ? 'react_drama' : mood === 'win' ? 'react_win' : 'react_hype';
      pool = HOST_QUIP_LIST.filter((q) => q.category === fbCat);
    }

    // Respect single-host lock ('vic' | 'kenny' | 'guy') when chosen in Settings
    if (this.hostMode === 'vic' || this.hostMode === 'kenny' || this.hostMode === 'guy') {
      const hostSpecific = pool.filter((q) => q.host === this.hostMode);
      if (hostSpecific.length > 0) {
        pool = hostSpecific;
      } else {
        const moodFallback = HOST_QUIP_LIST.filter(
          (q) => q.host === this.hostMode && (q.mood === mood || q.category.startsWith('react_'))
        );
        if (moodFallback.length > 0) pool = moodFallback;
      }
    } else if (pool.length > 1) {
      // Trio mode: alternate hosts naturally like Vic -> Kenny -> Guy MXC banter!
      const freshHost = pool.filter((q) => q.host !== this._lastHostId && q.id !== this._lastHostClipId);
      if (freshHost.length > 0) pool = freshHost;
      else {
        const freshClip = pool.filter((q) => q.id !== this._lastHostClipId);
        if (freshClip.length > 0) pool = freshClip;
      }
    }

    return pool[Math.floor(Math.random() * pool.length)] || HOST_QUIP_LIST[0] || null;
  }

  cutsceneWhoosh() {
    this._tone(110, 0.32, 'sine', 0.09, 0, 340);
    this._tone(420, 0.24, 'triangle', 0.055, 0.04, 180);
  }

  freeze() {
    // Crystalline ice-cage lock-in cascade
    [1760, 1480, 1174.66, 880].forEach((f, i) => {
      this._tone(f, 0.18, 'sine', 0.095, i * 0.04, f * 0.92);
    });
    this._tone(2349.3, 0.28, 'triangle', 0.07, 0.06, 1567.98);
  }

  iceShatter() {
    // Sparkling glass/ice thaw burst!
    [2093, 2637, 1760, 3136, 1396.9].forEach((f, i) => {
      this._tone(f, 0.11, 'triangle', 0.085, i * 0.024, f * 0.65);
    });
  }

  missileLaunch() {
    // Ballistic plasma rocket ignition whoosh
    this._tone(140, 0.38, 'sawtooth', 0.095, 0, 720);
    this._tone(280, 0.34, 'triangle', 0.08, 0.05, 1180);
  }

  missileImpact() {
    // Heavy knockback plasma detonation
    this._tone(160, 0.42, 'sawtooth', 0.15, 0, 34);
    this._tone(96, 0.46, 'square', 0.11, 0.02, 28);
    this._tone(520, 0.22, 'triangle', 0.08, 0.04, 110);
  }

  bankDeposit() {
    // Metallic vault coin-drop clink
    this._tone(1174.66, 0.08, 'sine', 0.09, 0, 987.77);
    this._tone(1567.98, 0.14, 'triangle', 0.085, 0.055);
  }

  bankJackpot() {
    // Slot-machine vault safe jackpot cascade!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((f, i) => {
      this._tone(f, 0.22, 'triangle', 0.115, i * 0.052);
      this._tone(f * 1.5, 0.14, 'sine', 0.06, i * 0.052 + 0.02);
    });
  }

  luckySpin() {
    // Four-leaf clover sparkling harp glissando
    [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
      this._tone(f, 0.19, 'sine', 0.1, i * 0.045);
    });
  }

  click() {
    // Crisp tactile Xbox UI glass/woodblock click
    const ctx = this._ensureCtx();
    if (ctx) this._noiseBurst(ctx.currentTime, 0.022, 'bandpass', 3200, 2.5, 0.08, this._getSfxDest());
    this._tone(840, 0.045, 'sine', 0.075, 0, 1180);
  }

  emote(emoji = '') {
    const clean = String(emoji || '').trim();
    if (clean === '😂') {
      // Bouncy Mario Party staccato laugh trill!
      [660, 784, 660, 880].forEach((f, i) => {
        this._tone(f, 0.065, 'triangle', 0.095, i * 0.055, f * 1.12);
      });
    } else if (clean === '😱') {
      // Dramatic shocked gasp slide!
      this._tone(980, 0.14, 'sawtooth', 0.075, 0, 520);
      this._tone(520, 0.16, 'triangle', 0.085, 0.08, 280);
    } else if (clean === '💀') {
      // Comedic mini sad-trombone "oof!"
      this._tone(392, 0.12, 'sawtooth', 0.075, 0, 370);
      this._tone(349.2, 0.12, 'sawtooth', 0.075, 0.12, 330);
      this._tone(311.1, 0.22, 'triangle', 0.09, 0.24, 245);
    } else if (clean === '👏') {
      // Crisp double-clap pop!
      this._tone(1320, 0.045, 'square', 0.06, 0, 420);
      this._tone(1480, 0.05, 'square', 0.065, 0.09, 460);
      this._tone(784, 0.1, 'sine', 0.08, 0.09, 1046);
    } else if (clean === '👑' || clean === '🎉') {
      // Bright victory mini-fanfare chime!
      [587.3, 739.9, 880, 1174.7].forEach((f, i) => {
        this._tone(f, 0.11, 'triangle', 0.095, i * 0.045);
      });
    } else if (clean === '😈') {
      // Mischievous minor snicker!
      this._tone(440, 0.08, 'sawtooth', 0.07, 0, 415);
      this._tone(415, 0.08, 'sawtooth', 0.07, 0.075, 370);
      this._tone(523, 0.11, 'triangle', 0.075, 0.15, 493);
    } else if (clean === '🤝') {
      // Warm friendly major-fifth chime!
      this._tone(523.25, 0.12, 'sine', 0.095, 0);
      this._tone(783.99, 0.18, 'triangle', 0.095, 0.065);
    } else if (clean === '🔥') {
      // Fiery hype burst!
      this._tone(340, 0.075, 'sawtooth', 0.07, 0, 680);
      this._tone(523.25, 0.095, 'sawtooth', 0.075, 0.03, 784);
      this._tone(784, 0.14, 'triangle', 0.095, 0.07, 1046.5);
    } else {
      this._tone(580, 0.08, 'sine', 0.09, 0, 920);
      this._tone(920, 0.1, 'triangle', 0.08, 0.05, 1180);
    }
  }

  diceTick() {
    if (this._playStudioSfx('dice_tick', 0.42, 0.9 + Math.random() * 0.24)) return;
    const ctx = this._ensureCtx();
    if (ctx) this._noiseBurst(ctx.currentTime, 0.028, 'bandpass', 2600 + Math.random() * 900, 2.2, 0.11, this._getSfxDest());
    this._tone(520 + Math.random() * 260, 0.038, 'triangle', 0.06, 0, 340);
  }

  diceLand(val) {
    if (this._playStudioSfx('dice_hit', 0.62, 0.88 + (Number(val) || 3) * 0.04)) return;
    const ctx = this._ensureCtx();
    if (ctx) this._noiseBurst(ctx.currentTime, 0.055, 'bandpass', 1750, 1.5, 0.13, this._getSfxDest());
    this._tone(150, 0.11, 'sine', 0.14, 0, 52);
    const base = 390 + val * 44;
    this._tone(base, 0.16, 'triangle', 0.125, 0, base * 1.25);
    this._tone(base * 1.5, 0.24, 'sine', 0.1, 0.045);
  }

  hop(stepIdx = 0) {
    // Soft bouncy footstep thump + melodic climb pop!
    const ctx = this._ensureCtx();
    if (ctx) this._noiseBurst(ctx.currentTime, 0.032, 'lowpass', 920, 1.0, 0.08, this._getSfxDest());
    const pitch = 320 + (stepIdx % 6) * 44;
    this._tone(pitch, 0.095, 'sine', 0.105, 0, pitch * 1.42);
  }

  coin() {
    if (this._playStudioSfx('coin_chime', 0.56, 0.97 + Math.random() * 0.06)) return;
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
    if (this._playStudioSfx('trap_boom', 0.68, 1.0)) return;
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
    if (this._playStudioSfx('star_get', 0.72, 1.0)) return;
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
    if (this._playStudioSfx('victory_fanfare', 0.78, 1.0)) return;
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

  // ==================== LIVE STADIUM CROWD ROARS, GASPS & APPLAUSE ====================
  crowdCheer(intensity = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx || (this.sfxVol ?? 1.0) <= 0.005) return;
    const noiseBuf = this._getPinkNoiseBuffer();
    if (!noiseBuf) return;

    const now = ctx.currentTime;
    const dest = this._getSfxDest();
    const dur = 1.15 + Math.min(0.65, intensity * 0.35);

    // Dual vocal-band formant roar (crowd "YEEEAAAH!!" swell)
    [
      { fStart: 520, fPeak: 820, q: 1.9, gain: 0.72 * intensity },
      { fStart: 1280, fPeak: 1920, q: 2.4, gain: 0.48 * intensity }
    ].forEach((band) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = band.q;
      bp.frequency.setValueAtTime(band.fStart, now);
      bp.frequency.exponentialRampToValueAtTime(band.fPeak, now + 0.32);
      bp.frequency.exponentialRampToValueAtTime(band.fStart * 1.12, now + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(Math.min(1.1, band.gain), now + 0.2);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(bp);
      bp.connect(env);
      env.connect(dest);
      src.start(now, Math.random() * 1.2);
      src.stop(now + dur + 0.04);
    });
  }

  crowdGasp() {
    const ctx = this._ensureCtx();
    if (!ctx || (this.sfxVol ?? 1.0) <= 0.005) return;
    const noiseBuf = this._getPinkNoiseBuffer();
    if (!noiseBuf) return;

    const now = ctx.currentTime;
    const dest = this._getSfxDest();
    const dur = 0.78;

    // Classic Mario Party stadium "OOOOH!!" downward crowd gasp
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(1080, now);
    bp.frequency.exponentialRampToValueAtTime(490, now + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.82, now + 0.11);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(dest);
    src.start(now, Math.random() * 1.5);
    src.stop(now + dur + 0.04);
  }

  crowdApplause(durationSec = 1.25) {
    const ctx = this._ensureCtx();
    if (!ctx || (this.sfxVol ?? 1.0) <= 0.005) return;
    const noiseBuf = this._getPinkNoiseBuffer();
    if (!noiseBuf) return;

    const now = ctx.currentTime;
    const dest = this._getSfxDest();
    const claps = Math.max(10, Math.min(20, Math.round(durationSec * 14)));

    for (let i = 0; i < claps; i++) {
      const t0 = now + (i / claps) * durationSec + Math.random() * 0.045;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + Math.random() * 1200, t0);
      bp.Q.value = 2.2;

      const fade = 1 - (i / claps) * 0.55;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.42 * fade, t0 + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);

      src.connect(bp);
      bp.connect(env);
      env.connect(dest);
      src.start(t0, Math.random() * 1.5);
      src.stop(t0 + 0.09);
    }
  }

  achievementUnlock() {
    // Iconic radiant Xbox-style Achievement Unlocked studio celesta/vibraphone/harp chime!
    if (this.muted) return;
    if (this._playStudioSfx('achievement', 0.74, 1.0)) return;
    // Warm resonant low-mid "bloop" pop
    this._tone(392.0, 0.14, 'sine', 0.13, 0, 523.25);
    this._tone(587.33, 0.12, 'triangle', 0.08, 0.04, 783.99);
    // Sparkling glassy major-9th bell shimmer cascade
    [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      this._tone(f, 0.42, 'sine', 0.095, 0.11 + i * 0.042);
      this._tone(f * 2, 0.24, 'triangle', 0.032, 0.13 + i * 0.042);
    });
  }

  fireworkBurst() {
    // Festive distant stadium firework mortar pop + glittering crackle
    if (this.muted) return;
    this._tone(165, 0.18, 'sine', 0.11, 0, 46);
    this._tone(92, 0.22, 'triangle', 0.08, 0.01, 34);
    const sparkles = [1480, 1975, 2489, 2960, 2217];
    sparkles.forEach((f, i) => {
      this._tone(f * (0.94 + Math.random() * 0.12), 0.09, 'sine', 0.042, 0.05 + i * 0.032, f * 0.72);
    });
  }

  victory() {
    this.crowdCheer(1.15);
    this.crowdApplause(1.5);
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    chord.forEach((f, i) => {
      this._tone(f, 0.5, 'triangle', 0.12, i * 0.08);
    });
  }
}

export const HOST_VOICE_CLIPS = HOST_QUIP_LIST.map((q) => q.id);
const HOST_VOICE_SET = new Set(HOST_VOICE_CLIPS);

export function resolveHostCategory(text = '', mood = 'hype', explicitClip = null) {
  if (explicitClip) {
    if (HOST_QUIPS_BY_ID[explicitClip]) return HOST_QUIPS_BY_ID[explicitClip].category;
    return explicitClip;
  }
  const t = String(text || '').toLowerCase();
  if (/mic check/.test(t)) return 'mic_check';
  if (/five seconds/.test(t)) return 'five_seconds';
  if (/final frenzy/.test(t)) return 'final_frenzy';
  if (/best of 3|escalating rounds/.test(t)) return 'showtime_3r';
  if (/showtime! welcome/.test(t)) return 'showtime';
  if (/final round/.test(t)) return 'final_round';
  if (/round 2|round two|for round 2/.test(t)) return 'round_2';
  if (/photo finish/.test(t)) return 'photo_finish';
  if (/3-round|three-round/.test(t)) return 'series_champ';
  if (/new best|new high score|new record/.test(t)) return 'new_record';
  if (/finish!!|takes the crown/.test(t)) return 'mg_winner';
  if (/phantom|spooky robbery|heist/.test(t)) return 'phantom_heist';
  if (/chaos star|captured a chaos star|claimed a chaos star/.test(t)) return 'star_captured';
  if (/duel/.test(t)) return 'cyber_duel';
  if (/jackpot|vault bank|ka-ching/.test(t)) return 'vault_jackpot';
  if (/overdrive/.test(t)) return 'overdrive';
  if (/omnibyte|red alert/.test(t)) return 'boss_alert';
  if (/chance time/.test(t)) return 'chance_time';
  if (/world event/.test(t)) return 'world_event';
  if (/party cup/.test(t)) return 'party_cup';
  if (/bonus star/.test(t)) return 'bonus_stars';
  if (/champion|wins the/.test(t)) return 'champion';
  if (/spin|roulette|showdown/.test(t)) return 'minigame_time';
  if (/welcome to chaos verse/.test(t)) return 'welcome';
  if (mood === 'drama') return 'react_drama';
  if (mood === 'win') return 'react_win';
  return 'react_hype';
}

export function resolveHostClipId(text = '', mood = 'hype', explicitClip = null) {
  const quip = sfx.pickHostQuip(text, mood, explicitClip);
  return quip ? quip.id : 'react_hype_kenny';
}

export const sfx = new SoundEngine();
export { BIOME_PROFILES, HOST_PERSONAS };
