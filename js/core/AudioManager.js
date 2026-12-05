(function (ns) {
  'use strict';

  /**
   * Lightweight Web Audio API sound synthesizer and controller for Kinetic Bobbin.
   * Initializes audio only after user interaction, prevents overlapping SFX via cooldowns,
   * and supports mute, volume, pause, and reset.
   */
  class AudioManager {
    /**
     * @param {object} [audioConfig] - CONFIG.AUDIO settings.
     */
    constructor(audioConfig) {
      this._config = audioConfig || {
        DEFAULT_VOLUME: 0.5,
        MIN_COOLDOWN_SEC: 0.06,
        CRANK_TICK_INTERVAL_RAD: Math.PI / 3
      };

      this._ctx = null;
      this._masterGain = null;
      this._windGain = null;
      this._windFilter = null;
      this._humGain = null;
      this._humOsc = null;

      this._volume = this._config.DEFAULT_VOLUME;
      this._muted = false;
      this._unlocked = false;
      this._destroyed = false;

      this._cooldowns = new Map();
      this._crankAccumRad = 0;

      this._onUserGesture = this.unlock.bind(this);
      window.addEventListener('pointerdown', this._onUserGesture, { passive: true });
      window.addEventListener('keydown', this._onUserGesture, { passive: true });
    }

    /**
     * Lazily initializes and resumes the AudioContext after a user gesture.
     */
    unlock() {
      if (this._destroyed) {
        return;
      }

      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          return;
        }
        this._ctx = new AudioCtx();
        this._masterGain = this._ctx.createGain();
        this._masterGain.gain.value = this._muted ? 0 : this._volume;
        this._masterGain.connect(this._ctx.destination);

        this._initContinuousNodes();
      }

      if (this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }

      this._unlocked = true;
    }

    /** @private */
    _initContinuousNodes() {
      if (!this._ctx || !this._masterGain) {
        return;
      }

      const now = this._ctx.currentTime;

      // 1. Reusable filtered white-noise source for workshop wind gusts
      const bufferSize = this._ctx.sampleRate * 2;
      const noiseBuffer = this._ctx.createBuffer(1, bufferSize, this._ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseSource = this._ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      this._windFilter = this._ctx.createBiquadFilter();
      this._windFilter.type = 'bandpass';
      this._windFilter.frequency.setValueAtTime(320, now);
      this._windFilter.Q.setValueAtTime(1.4, now);

      this._windGain = this._ctx.createGain();
      this._windGain.gain.setValueAtTime(0, now);

      noiseSource.connect(this._windFilter);
      this._windFilter.connect(this._windGain);
      this._windGain.connect(this._masterGain);
      noiseSource.start(now);

      // 2. Reusable lowpass triangle oscillator for bobbin momentum & winding hum
      this._humOsc = this._ctx.createOscillator();
      this._humOsc.type = 'triangle';
      this._humOsc.frequency.setValueAtTime(75, now);

      const humFilter = this._ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(240, now);

      this._humGain = this._ctx.createGain();
      this._humGain.gain.setValueAtTime(0, now);

      this._humOsc.connect(humFilter);
      humFilter.connect(this._humGain);
      this._humGain.connect(this._masterGain);
      this._humOsc.start(now);
    }

    /** @returns {boolean} */
    get isMuted() {
      return this._muted;
    }

    /** @returns {number} */
    get volume() {
      return this._volume;
    }

    /**
     * Sets master volume (0 to 1).
     * @param {number} value
     */
    setVolume(value) {
      this._volume = Math.max(0, Math.min(1, Number(value) || 0));
      this._applyMasterGain();
    }

    /**
     * Sets mute state.
     * @param {boolean} muted
     */
    setMuted(muted) {
      this._muted = Boolean(muted);
      this._applyMasterGain();
    }

    /**
     * Toggles mute state and returns the new state.
     * @returns {boolean}
     */
    toggleMute() {
      this.setMuted(!this._muted);
      return this._muted;
    }

    /** @private */
    _applyMasterGain() {
      if (!this._ctx || !this._masterGain) {
        return;
      }
      const target = this._muted ? 0 : this._volume;
      this._masterGain.gain.setTargetAtTime(target, this._ctx.currentTime, 0.02);
    }

    /**
     * Checks cooldown so identical sounds do not overlap excessively.
     * @param {string} key
     * @param {number} [cooldown]
     * @returns {boolean}
     * @private
     */
    _canPlay(key, cooldown) {
      if (!this._ctx || !this._unlocked || this._muted || this._volume <= 0) {
        return false;
      }
      if (this._ctx.state !== 'running') {
        return false;
      }
      const now = this._ctx.currentTime;
      const minGap = cooldown !== undefined ? cooldown : this._config.MIN_COOLDOWN_SEC;
      const last = this._cooldowns.get(key) || -Infinity;
      if (now - last < minGap) {
        return false;
      }
      this._cooldowns.set(key, now);
      return true;
    }

    /**
     * Updates continuous momentum hum, crank ticks, and wind gust audio during PLAYING.
     * @param {number} dt
     * @param {ns.Bobbin} bobbin
     * @param {ns.ThreadSystem} threadSystem
     * @param {ns.WindSystem} windSystem
     */
    updatePlaying(dt, bobbin, threadSystem, windSystem) {
      if (!this._ctx || !this._unlocked || this._ctx.state !== 'running') {
        return;
      }

      const now = this._ctx.currentTime;
      const speedNorm = bobbin ? bobbin.normalizedSpeed : 0;
      const angularVel = bobbin ? bobbin.angularVelocity : 0;
      const isWinding = Boolean(bobbin && threadSystem && !threadSystem.isSpoolExhausted && angularVel > 0.25);

      // Continuous bobbin momentum & winding hum
      if (this._humGain && this._humOsc) {
        const targetHumGain = speedNorm > 0.03 ? (0.02 + speedNorm * (isWinding ? 0.09 : 0.05)) : 0;
        const targetFreq = 65 + speedNorm * 115 + (isWinding ? 18 : 0);
        this._humOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
        this._humGain.gain.setTargetAtTime(targetHumGain, now, 0.06);
      }

      // Periodic mechanical crank/winding tick proportional to rotation angle
      if (bobbin && dt > 0 && Math.abs(angularVel) > 0.4) {
        this._crankAccumRad += Math.abs(angularVel) * dt;
        if (this._crankAccumRad >= this._config.CRANK_TICK_INTERVAL_RAD) {
          this._crankAccumRad %= this._config.CRANK_TICK_INTERVAL_RAD;
          this.playCrankTick(speedNorm, isWinding);
        }
      }

      // Continuous wind gust whoosh
      if (this._windGain && this._windFilter && windSystem) {
        const windNorm = windSystem.normalizedStrength;
        const targetWindGain = windNorm > 0.03 ? windNorm * 0.08 : 0;
        const targetWindFreq = 220 + windNorm * 460;
        this._windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.08);
        this._windGain.gain.setTargetAtTime(targetWindGain, now, 0.08);
      }
    }

    /**
     * Silences continuous momentum/winding/wind audio when paused or outside PLAYING.
     */
    pauseContinuous() {
      if (!this._ctx) {
        return;
      }
      const now = this._ctx.currentTime;
      if (this._humGain) {
        this._humGain.gain.setTargetAtTime(0, now, 0.04);
      }
      if (this._windGain) {
        this._windGain.gain.setTargetAtTime(0, now, 0.04);
      }
    }

    /**
     * Resets continuous audio state and tick accumulators on retry/level reset.
     */
    resetContinuous() {
      this._crankAccumRad = 0;
      this.pauseContinuous();
    }

    /**
     * Short mechanical click for crank rotation & thread winding.
     * @param {number} speedNorm
     * @param {boolean} isWinding
     */
    playCrankTick(speedNorm, isWinding) {
      if (!this._canPlay('crankTick', 0.065)) {
        return;
      }
      const baseFreq = isWinding ? 360 + speedNorm * 140 : 240 + speedNorm * 90;
      this._playTone(baseFreq, baseFreq * 0.72, 0.035, 'triangle', 0.06);
    }

    /**
     * Crisp brass latch sound when a mirror rotates 45 degrees.
     */
    playMirrorSwitch() {
      if (!this._canPlay('mirrorSwitch', 0.07)) {
        return;
      }
      this._playTone(540, 820, 0.06, 'sine', 0.14);
      this._playTone(320, 220, 0.05, 'triangle', 0.09);
    }

    /**
     * Warm brass chime when a seam stitch locks in.
     * @param {number} stitchIndex
     */
    playStitchComplete(stitchIndex = 1) {
      if (!this._canPlay('stitchComplete', 0.09)) {
        return;
      }
      const pitchOffset = Math.min(6, stitchIndex) * 45;
      this._playTone(520 + pitchOffset, 660 + pitchOffset, 0.14, 'sine', 0.16);
    }

    /**
     * Low mechanical clunk when the thread spool is exhausted.
     */
    playSpoolExhausted() {
      if (!this._canPlay('spoolExhausted', 0.25)) {
        return;
      }
      this._playTone(210, 95, 0.22, 'sawtooth', 0.14);
    }

    /**
     * Ascending brass arpeggio on level victory.
     */
    playVictory() {
      if (!this._canPlay('victory', 0.3)) {
        return;
      }
      const notes = [440, 554.37, 659.25, 880];
      for (let i = 0; i < notes.length; i++) {
        this._playTone(notes[i], notes[i], 0.18, 'triangle', 0.14, i * 0.075);
      }
    }

    /**
     * Descending mechanical power-down on defeat.
     */
    playDefeat() {
      if (!this._canPlay('defeat', 0.3)) {
        return;
      }
      const notes = [330, 261.63, 196];
      for (let i = 0; i < notes.length; i++) {
        this._playTone(notes[i], notes[i] * 0.88, 0.2, 'sawtooth', 0.11, i * 0.09);
      }
    }

    /** @private */
    _playTone(startFreq, endFreq, duration, type, peakGain, delay = 0) {
      if (!this._ctx || !this._masterGain) {
        return;
      }
      const startTime = this._ctx.currentTime + delay;
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, startTime);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
      }

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this._masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    /**
     * Cleans up event listeners and closes the AudioContext.
     */
    destroy() {
      if (this._destroyed) {
        return;
      }
      this._destroyed = true;

      window.removeEventListener('pointerdown', this._onUserGesture);
      window.removeEventListener('keydown', this._onUserGesture);

      if (this._ctx) {
        this._ctx.close().catch(() => {});
        this._ctx = null;
      }
    }
  }

  ns.AudioManager = AudioManager;
})(window.KineticBobbin = window.KineticBobbin || {});
