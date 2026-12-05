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
      this._spoolCapacity = 0;
      this._spoolRemaining = 0;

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
     * Resets winding amount, thread length, tension, and spool capacity.
     * @param {number} [spoolCapacity] - Optional level-specific spool capacity override.
     */
    reset(spoolCapacity) {
      const capacity =
        typeof spoolCapacity === 'number' && spoolCapacity > 0
          ? spoolCapacity
          : this._config.DEFAULT_SPOOL_CAPACITY;

      this._spoolCapacity = capacity;
      this._spoolRemaining = capacity;
      this._windingAmount = this._config.INITIAL_WINDING;
      this._threadLength = this._config.INITIAL_LENGTH;
      this._tension = this._config.INITIAL_TENSION;
    }

    /**
     * Updates thread winding, spool consumption, length, and tension using delta time.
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

      if (this._spoolRemaining > 0 && deltaAngle !== 0) {
        const consumed = Math.abs(deltaAngle) * cfg.SPOOL_CONSUMPTION_PER_RADIAN;
        this._spoolRemaining = Math.max(0, this._spoolRemaining - consumed);

        // Update wound thread amount (clockwise winds, counter-clockwise unwinds)
        const nextWinding = this._windingAmount + deltaAngle * cfg.WINDING_PER_RADIAN;
        this._windingAmount = Math.max(cfg.MIN_WINDING, Math.min(cfg.MAX_WINDING, nextWinding));

        // Update deployed/spooled thread length
        const nextLength = this._threadLength + deltaAngle * cfg.LENGTH_PER_RADIAN;
        this._threadLength = Math.max(cfg.MIN_LENGTH, Math.min(cfg.MAX_LENGTH, nextLength));
      }

      // Compute target tension from rotational speed & momentum (drops when spool is empty)
      const speed = this._spoolRemaining > 0 ? Math.abs(angularVelocity) : 0;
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

    /** @returns {number} Configured total spool capacity for the active run. */
    get spoolCapacity() {
      return this._spoolCapacity;
    }

    /** @returns {number} Remaining thread spool quantity. */
    get spoolRemaining() {
      return this._spoolRemaining;
    }

    /** @returns {number} Normalized remaining spool from 0 to 1. */
    get normalizedSpool() {
      if (this._spoolCapacity <= 0) {
        return 0;
      }
      return Math.max(0, Math.min(1, this._spoolRemaining / this._spoolCapacity));
    }

    /** @returns {boolean} True when remaining spool is at or below the low threshold. */
    get isLowSpool() {
      return this._spoolRemaining > 0 && this.normalizedSpool <= this._config.LOW_SPOOL_THRESHOLD;
    }

    /** @returns {boolean} True when no thread remains on the supply spool. */
    get isSpoolExhausted() {
      return this._spoolRemaining <= 0;
    }

    /**
     * Returns a read-only snapshot of current thread and spool metrics.
     * @returns {{windingAmount: number, threadLength: number, tension: number, normalizedWinding: number, normalizedTension: number, spoolRemaining: number, spoolCapacity: number, normalizedSpool: number}}
     */
    getState() {
      return {
        windingAmount: this._windingAmount,
        threadLength: this._threadLength,
        tension: this._tension,
        normalizedWinding: this.normalizedWinding,
        normalizedTension: this.normalizedTension,
        spoolRemaining: this._spoolRemaining,
        spoolCapacity: this._spoolCapacity,
        normalizedSpool: this.normalizedSpool
      };
    }
  }

  ns.ThreadSystem = ThreadSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
