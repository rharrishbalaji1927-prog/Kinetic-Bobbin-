(function (ns) {
  'use strict';

  /**
   * Simulates workshop wind gusts and calm lull periods with smooth strength transitions,
   * level-specific difficulty scaling, and upcoming lull/gust warnings.
   */
  class WindSystem {
    /**
     * @param {object} windConfig - CONFIG.WIND configuration object.
     */
    constructor(windConfig) {
      if (!windConfig) {
        throw new Error('WindSystem requires a valid CONFIG.WIND object.');
      }

      this._config = windConfig;
      this._levelWind = windConfig.DEFAULT_LEVEL_WIND;

      this._phase = 'LULL';
      this._phaseTimer = 0;
      this._phaseDuration = windConfig.INITIAL_LULL_SECONDS;
      this._gustDirection = 1;
      this._currentStrength = 0;
      this._targetStrength = 0;

      this.reset();
    }

    /**
     * Resets wind state and optionally applies level-specific wind parameters.
     * @param {object} [levelWindConfig]
     */
    reset(levelWindConfig) {
      this._levelWind = levelWindConfig || this._config.DEFAULT_LEVEL_WIND;
      this._phase = 'LULL';
      this._phaseTimer = 0;
      this._phaseDuration = this._config.INITIAL_LULL_SECONDS;
      this._gustDirection = 1;
      this._currentStrength = 0;
      this._targetStrength = 0;
    }

    /**
     * Advances gust/lull cycle and smoothly interpolates wind strength using delta time.
     * @param {number} dt - Delta time in seconds.
     */
    update(dt) {
      if (dt <= 0) {
        return;
      }

      this._phaseTimer += dt;

      if (this._phaseTimer >= this._phaseDuration) {
        this._switchPhase();
      }

      if (this._phase === 'GUST') {
        const pulse = 0.82 + 0.18 * Math.sin(this._phaseTimer * 2.6);
        this._targetStrength = this._gustDirection * this._levelWind.maxStrength * pulse;
      } else {
        this._targetStrength = 0;
      }

      const alpha = 1 - Math.exp(-this._config.TRANSITION_SMOOTHING * dt);
      this._currentStrength += (this._targetStrength - this._currentStrength) * alpha;

      if (this._phase === 'LULL' && Math.abs(this._currentStrength) < 0.005) {
        this._currentStrength = 0;
      }
    }

    /** @private */
    _switchPhase() {
      this._phaseTimer = 0;
      if (this._phase === 'LULL') {
        this._phase = 'GUST';
        this._phaseDuration = this._levelWind.gustDuration;
      } else {
        this._phase = 'LULL';
        this._phaseDuration = this._levelWind.lullDuration;
        if (this._levelWind.alternateDirection) {
          this._gustDirection *= -1;
        }
      }
    }

    /**
     * Returns the signed rotational torque (rad/s^2) applied to the bobbin.
     * @returns {number}
     */
    getTorque() {
      return this._currentStrength * this._config.TORQUE_MULTIPLIER;
    }

    /** @returns {'GUST'|'LULL'} */
    get phase() {
      return this._phase;
    }

    /** @returns {number} Signed wind strength (-maxStrength..+maxStrength). */
    get signedStrength() {
      return this._currentStrength;
    }

    /** @returns {number} Absolute wind strength magnitude. */
    get strength() {
      return Math.abs(this._currentStrength);
    }

    /** @returns {number} Normalized wind strength from 0 to 1 relative to level max. */
    get normalizedStrength() {
      const max = Math.max(0.01, this._levelWind.maxStrength);
      return Math.min(1, Math.abs(this._currentStrength) / max);
    }

    /** @returns {number} -1 (CCW/left), 0 (calm), or 1 (CW/right). */
    get direction() {
      if (Math.abs(this._currentStrength) < 0.02) {
        return 0;
      }
      return this._currentStrength > 0 ? 1 : -1;
    }

    /** @returns {number} Seconds remaining in current gust or lull phase. */
    get phaseRemaining() {
      return Math.max(0, this._phaseDuration - this._phaseTimer);
    }

    /** @returns {boolean} True when a lull is about to begin during an active gust. */
    get isLullUpcoming() {
      return this._phase === 'GUST' && this.phaseRemaining <= this._config.LULL_WARNING_SECONDS;
    }

    /** @returns {boolean} True when a gust is about to begin during a lull. */
    get isGustUpcoming() {
      return this._phase === 'LULL' && this.phaseRemaining <= this._config.LULL_WARNING_SECONDS;
    }

    /** @returns {number} Upcoming gust direction (-1 or 1). */
    get upcomingDirection() {
      return this._gustDirection;
    }
  }

  ns.WindSystem = WindSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
