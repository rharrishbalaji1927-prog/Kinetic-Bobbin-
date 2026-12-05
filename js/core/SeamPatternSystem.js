(function (ns) {
  'use strict';

  /**
   * Tracks bobbin thread winding against a target seam pattern
   * and provides progress and completion feedback.
   */
  class SeamPatternSystem {
    /**
     * @param {object} [gameConfig] - Optional GAME_CONFIG for default pattern loading.
     */
    constructor(gameConfig) {
      this._pattern = {
        id: 'default',
        name: 'Running Stitch',
        targets: [25, 55, 85]
      };
      this._completedCount = 0;
      this._isComplete = false;
      this._feedbackTimer = 0;
      this._currentWinding = 0;
      this._isPathAligned = true;

      if (gameConfig && Array.isArray(gameConfig.LEVELS) && gameConfig.LEVELS.length > 0) {
        this.loadPatternForLevel(gameConfig.LEVELS[0]);
      }
    }

    /**
     * Loads a seam pattern from a level configuration object.
     * @param {object} levelData
     */
    loadPatternForLevel(levelData) {
      if (levelData && levelData.seamPattern) {
        this.loadPattern(levelData.seamPattern);
      } else {
        this.reset();
      }
    }

    /**
     * Loads a specific seam pattern definition and resets progress.
     * @param {object} patternConfig
     */
    loadPattern(patternConfig) {
      if (!patternConfig || !Array.isArray(patternConfig.targets) || patternConfig.targets.length === 0) {
        throw new Error('SeamPatternSystem requires a pattern with at least one target.');
      }

      this._pattern = {
        id: patternConfig.id || 'custom',
        name: patternConfig.name || 'Custom Seam',
        targets: patternConfig.targets.slice()
      };
      this.reset();
    }

    /**
     * Resets pattern completion progress and feedback state.
     */
    reset() {
      this._completedCount = 0;
      this._isComplete = false;
      this._feedbackTimer = 0;
      this._currentWinding = 0;
      this._isPathAligned = true;
    }

    /**
     * Advances pattern tracking using the active ThreadSystem state.
     * Requires the mirror-redirected thread path to be aligned to lock stitches.
     * @param {number} dt - Delta time in seconds.
     * @param {ns.ThreadSystem} threadSystem
     * @param {boolean} [isPathAligned=true] - Whether the mirror thread path reaches the receiver.
     */
    update(dt, threadSystem, isPathAligned = true) {
      if (dt <= 0 || !threadSystem) {
        return;
      }

      if (this._feedbackTimer > 0) {
        this._feedbackTimer = Math.max(0, this._feedbackTimer - dt);
      }

      this._currentWinding = threadSystem.windingAmount;
      this._isPathAligned = Boolean(isPathAligned);

      if (this._isComplete || !this._isPathAligned) {
        return;
      }

      const targets = this._pattern.targets;
      while (
        this._completedCount < targets.length &&
        this._currentWinding >= targets[this._completedCount]
      ) {
        this._completedCount += 1;
        this._feedbackTimer = 0.65;
      }

      if (this._completedCount >= targets.length) {
        this._isComplete = true;
      }
    }

    /** @returns {string} */
    get patternName() {
      return this._pattern.name;
    }

    /** @returns {number[]} */
    get targets() {
      return this._pattern.targets;
    }

    /** @returns {number} */
    get completedCount() {
      return this._completedCount;
    }

    /** @returns {number} */
    get totalCount() {
      return this._pattern.targets.length;
    }

    /** @returns {number} Normalized completion progress from 0 to 1. */
    get progress() {
      if (this._pattern.targets.length === 0) {
        return 0;
      }
      return this._completedCount / this._pattern.targets.length;
    }

    /** @returns {boolean} */
    get isComplete() {
      return this._isComplete;
    }

    /** @returns {number|null} Next target winding threshold, or null if complete. */
    get nextTarget() {
      if (this._isComplete) {
        return null;
      }
      return this._pattern.targets[this._completedCount];
    }

    /** @returns {number} Current tracked thread winding value. */
    get currentWinding() {
      return this._currentWinding;
    }

    /** @returns {number} Normalized completion pulse intensity from 0 to 1. */
    get feedbackIntensity() {
      return Math.min(1, this._feedbackTimer / 0.65);
    }

    /** @returns {boolean} True when the redirected thread path is aligned with the receiver. */
    get isPathAligned() {
      return this._isPathAligned;
    }
  }

  ns.SeamPatternSystem = SeamPatternSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
