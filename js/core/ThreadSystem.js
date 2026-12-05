(function (ns) {
  'use strict';

  /**
   * Tracks thread winding amount, thread length, and dynamic tension
   * in response to the Bobbin's rotational velocity and momentum.
   */
  class ThreadSystem {
    /**
     * @param {object} threadConfig - CONFIG.THREAD configuration object.
     */
    constructor(threadConfig) {
      this._config = null;
      this._windingAmount = 0;
      this._threadLength = 0;
      this._tension = 0;

      this.init(threadConfig);
    }

    /**
     * Initializes configuration and resets tracked thread metrics.
     * @param {object} threadConfig - CONFIG.THREAD configuration object.
     */
    init(threadConfig) {
      if (!threadConfig) {
        throw new Error('ThreadSystem requires a valid CONFIG.THREAD object.');
      }
      this._config = threadConfig;
      this.reset();
    }

    /**
     * Resets winding amount, thread length, and tension to configured initial values.
     */
    reset() {
      this._windingAmount = this._config.INITIAL_WINDING;
      this._threadLength = this._config.INITIAL_LENGTH;
      this._tension = this._config.INITIAL_TENSION;
    }

    /**
     * Updates thread winding, length, and tension using delta time and bobbin rotation.
     * @param {number} dt - Delta time in seconds.
     * @param {ns.Bobbin} bobbin - Active Bobbin instance.
     */
    update(dt, bobbin) {
      if (dt <= 0 || !bobbin) {
        return;
      }

      const cfg = this._config;
      const angularVelocity = bobbin.angularVelocity;
      const deltaAngle = angularVelocity * dt;

      // Update wound thread amount (clockwise winds, counter-clockwise unwinds)
      const nextWinding = this._windingAmount + deltaAngle * cfg.WINDING_PER_RADIAN;
      this._windingAmount = Math.max(cfg.MIN_WINDING, Math.min(cfg.MAX_WINDING, nextWinding));

      // Update deployed/spooled thread length
      const nextLength = this._threadLength + deltaAngle * cfg.LENGTH_PER_RADIAN;
      this._threadLength = Math.max(cfg.MIN_LENGTH, Math.min(cfg.MAX_LENGTH, nextLength));

      // Compute target tension from rotational speed & momentum
      const speed = Math.abs(angularVelocity);
      const targetTension = Math.min(cfg.MAX_TENSION, speed * cfg.TENSION_SPEED_FACTOR);

      // Framerate-independent exponential smoothing toward target tension
      const rate =
        targetTension >= this._tension ? cfg.TENSION_RESPONSE_RATE : cfg.TENSION_RELAX_RATE;
      const alpha = 1 - Math.exp(-rate * dt);

      const nextTension = this._tension + (targetTension - this._tension) * alpha;
      this._tension = Math.max(cfg.MIN_TENSION, Math.min(cfg.MAX_TENSION, nextTension));
    }

    /** @returns {number} Current thread winding amount. */
    get windingAmount() {
      return this._windingAmount;
    }

    /** @returns {number} Maximum configured winding amount. */
    get maxWinding() {
      return this._config.MAX_WINDING;
    }

    /** @returns {number} Normalized winding amount from 0 to 1. */
    get normalizedWinding() {
      const range = this._config.MAX_WINDING - this._config.MIN_WINDING;
      if (range <= 0) {
        return 0;
      }
      return (this._windingAmount - this._config.MIN_WINDING) / range;
    }

    /** @returns {number} Current tracked thread length. */
    get threadLength() {
      return this._threadLength;
    }

    /** @returns {number} Maximum configured thread length. */
    get maxLength() {
      return this._config.MAX_LENGTH;
    }

    /** @returns {number} Current thread tension. */
    get tension() {
      return this._tension;
    }

    /** @returns {number} Maximum configured thread tension. */
    get maxTension() {
      return this._config.MAX_TENSION;
    }

    /** @returns {number} Normalized tension from 0 to 1. */
    get normalizedTension() {
      const range = this._config.MAX_TENSION - this._config.MIN_TENSION;
      if (range <= 0) {
        return 0;
      }
      return (this._tension - this._config.MIN_TENSION) / range;
    }

    /** @returns {boolean} True when tension meets or exceeds the high-tension threshold. */
    get isHighTension() {
      return this._tension >= this._config.HIGH_TENSION_THRESHOLD;
    }

    /**
     * Returns a read-only snapshot of current thread metrics.
     * @returns {{windingAmount: number, threadLength: number, tension: number, normalizedWinding: number, normalizedTension: number}}
     */
    getState() {
      return {
        windingAmount: this._windingAmount,
        threadLength: this._threadLength,
        tension: this._tension,
        normalizedWinding: this.normalizedWinding,
        normalizedTension: this.normalizedTension
      };
    }
  }

  ns.ThreadSystem = ThreadSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
