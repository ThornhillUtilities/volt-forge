(function (root) {
  'use strict';

  const VF = (root.VF = root.VF || {});

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.whiteBuffer = null;
      this.muted = false;
      this.musicEnabled = false;
      this.musicIntense = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.lastAutoSound = 0;
    }

    setMuted(muted) {
      this.muted = !!muted;
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = !!enabled;
      if (this.musicEnabled) {
        this._startMusicLoop();
      } else {
        this._stopMusicLoop();
      }
    }

    setMusicIntense(intense) {
      this.musicIntense = !!intense;
    }

    _ensureContext(forMusic = false) {
      if (!forMusic && this.muted) return null;
      if (forMusic && !this.musicEnabled) return null;
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this._buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _buildNoiseBuffer() {
      const ctx = this.ctx;
      const len = ctx.sampleRate * 1.5;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.whiteBuffer = buf;
    }

    _startMusicLoop() {
      if (this.musicTimer || typeof setInterval === 'undefined') return;
      this.musicTimer = setInterval(() => this._tickChiptune(), 120);
    }

    _stopMusicLoop() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _tickChiptune() {
      const ctx = this._ensureContext(true);
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const s = this.musicStep % 64;
      this.musicStep++;

      const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

      // Driving 16-bit industrial electro-bass (Em - C - G - D)
      const bassRoots = [40, 36, 43, 38];
      const bar = Math.floor(s / 16);
      const beat = s % 16;
      const rootNote = bassRoots[bar];
      const bassPat = [0, 0, 12, -1, 0, -1, 7, 12, 0, 0, 12, -1, 7, 5, 3, -1];
      if (bassPat[beat] >= 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToHz(rootNote + bassPat[beat]), now);
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      }

      // Energetic 16-bit power-plant pulse lead
      const melody = [
        64, -1, 67, -1, 71, -1, 74, 71, 67, -1, 64, -1, 71, -1, -1, -1,
        60, -1, 64, -1, 67, -1, 72, 71, 67, -1, 64, -1, 67, -1, -1, -1,
        67, -1, 71, -1, 74, -1, 79, 76, 74, -1, 71, -1, 74, -1, -1, -1,
        66, -1, 69, -1, 74, -1, 76, 74, 71, -1, 69, -1, 66, -1, -1, -1,
      ];
      const note = melody[s];
      if (note > 0) {
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(midiToHz(note), now);
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(this.musicIntense ? 2600 : 1400, now);
        g.gain.setValueAtTime(this.musicIntense ? 0.03 : 0.02, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(lpf).connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      }

      // Crisp 16-bit percussion
      if (this.whiteBuffer && (beat % 2 === 0 || this.musicIntense)) {
        const isSnare = beat === 4 || beat === 12;
        const isHat = !isSnare && beat % 2 === 0;
        if (isSnare || isHat) {
          const src = ctx.createBufferSource();
          src.buffer = this.whiteBuffer;
          const flt = ctx.createBiquadFilter();
          flt.type = isSnare ? 'bandpass' : 'highpass';
          flt.frequency.setValueAtTime(isSnare ? 1850 : 6500, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(isSnare ? 0.026 : 0.01, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + (isSnare ? 0.075 : 0.025));
          src.connect(flt).connect(g).connect(ctx.destination);
          src.start(now, Math.random() * 0.5, isSnare ? 0.08 : 0.03);
        }
      }

      // High-voltage Overdrive arpeggio shimmer!
      if (this.musicIntense && beat % 2 === 1) {
        const arp = [12, 15, 19, 24];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(midiToHz(rootNote + arp[(beat >> 1) % arp.length]), now);
        g.gain.setValueAtTime(0.014, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      }
    }

    playCrank(rpmNorm = 0, isCrit = false, isAuto = false) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Throttle auto-crank clicks so high-speed auto-crank sounds crisp rather than noisy
      if (isAuto) {
        if (now - this.lastAutoSound < 0.14) return;
        this.lastAutoSound = now;
      }

      const baseFreq = (190 + rpmNorm * 220) * randRange(0.95, 1.05);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isCrit ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (isCrit ? 2.4 : 1.45), now + 0.055);
      gain.gain.setValueAtTime(isAuto ? 0.025 : isCrit ? 0.11 : 0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.14 : 0.065));
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isCrit ? 0.15 : 0.07));

      if (isCrit) {
        const spark = ctx.createOscillator();
        const sg = ctx.createGain();
        spark.type = 'triangle';
        spark.frequency.setValueAtTime(880, now + 0.02);
        spark.frequency.exponentialRampToValueAtTime(1760, now + 0.14);
        sg.gain.setValueAtTime(0.09, now + 0.02);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        spark.connect(sg).connect(ctx.destination);
        spark.start(now + 0.02);
        spark.stop(now + 0.17);
      }
    }

    playBuy(isBig = false) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = isBig ? [330, 440, 554, 659] : [392, 523];
      notes.forEach((hz, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      });
    }

    playVent() {
      const ctx = this._ensureContext();
      if (!ctx || !this.whiteBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.whiteBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(2600, now);
      flt.frequency.exponentialRampToValueAtTime(750, now + 0.35);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(flt).connect(g).connect(ctx.destination);
      src.start(now, Math.random() * 0.4, 0.4);
    }

    playScram() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.18;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.linearRampToValueAtTime(240, t + 0.14);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      }
    }

    playOverdrive() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [110, 220, 330, 440, 660, 880];
      freqs.forEach((hz, i) => {
        const t = now + i * 0.04;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i < 2 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(hz, t);
        osc.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.25);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }

    playOrbZap() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.16);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);

      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = 'square';
      chime.frequency.setValueAtTime(784, now + 0.08);
      chime.frequency.setValueAtTime(1046, now + 0.15);
      cg.gain.setValueAtTime(0.07, now + 0.08);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      chime.connect(cg).connect(ctx.destination);
      chime.start(now + 0.08);
      chime.stop(now + 0.3);
    }

    playFanfare() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523, 659, 784, 1046];
      notes.forEach((hz, i) => {
        const t = now + i * 0.075;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(0.075, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }
  }

  VF.SoundEngine = SoundEngine;
})(typeof window !== 'undefined' ? window : globalThis);
