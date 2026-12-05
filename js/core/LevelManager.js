(function (ns) {
  'use strict';

  /**
   * Manages level loading, current level tracking, and level transitions (up to 5 levels).
   */
  class LevelManager {
    /**
     * @param {object} gameConfig - Centralized GAME_CONFIG object.
     */
    constructor(gameConfig) {
      if (!gameConfig || !Array.isArray(gameConfig.LEVELS) || gameConfig.LEVELS.length === 0) {
        throw new Error('LevelManager requires valid level definitions.');
      }

      const maxLevels = Math.min(gameConfig.MAX_LEVELS || 5, 5);
      this._levels = gameConfig.LEVELS.slice(0, maxLevels);
      this._currentIndex = 0;
      this._listeners = new Set();
    }

    /** @returns {number} 1-based current level number. */
    get currentLevelNumber() {
      return this._currentIndex + 1;
    }

    /** @returns {number} 0-based current level index. */
    get currentIndex() {
      return this._currentIndex;
    }

    /** @returns {number} Total available levels (up to 5). */
    get totalLevels() {
      return this._levels.length;
    }

    /** @returns {object} Active level configuration object. */
    get currentLevelData() {
      return this._levels[this._currentIndex];
    }

    /**
     * Loads a specific level by 1-based level number.
     * @param {number} levelNumber
     * @returns {object} Loaded level data.
     */
    loadLevel(levelNumber) {
      const targetIndex = levelNumber - 1;
      if (targetIndex < 0 || targetIndex >= this._levels.length) {
        throw new Error(`Invalid level number: ${levelNumber}. Must be between 1 and ${this._levels.length}.`);
      }

      this._currentIndex = targetIndex;
      const levelData = this.currentLevelData;

      this._listeners.forEach((listener) => {
        listener(levelData, this.currentLevelNumber, this.totalLevels);
      });

      return levelData;
    }

    /**
     * @returns {boolean} True if another level exists after the current one.
     */
    hasNextLevel() {
      return this._currentIndex + 1 < this._levels.length;
    }

    /**
     * Advances to the next level if available.
     * @returns {object|null} Next level data, or null if already at the final level.
     */
    nextLevel() {
      if (!this.hasNextLevel()) {
        return null;
      }
      return this.loadLevel(this.currentLevelNumber + 1);
    }

    /**
     * Resets progression back to Level 1.
     * @returns {object} Level 1 data.
     */
    reset() {
      return this.loadLevel(1);
    }

    /**
     * Subscribes to level load/transition events.
     * @param {(levelData: object, levelNumber: number, totalLevels: number) => void} callback
     * @returns {() => void} Unsubscribe function.
     */
    onChange(callback) {
      this._listeners.add(callback);
      return () => this._listeners.delete(callback);
    }
  }

  ns.LevelManager = LevelManager;
})(window.KineticBobbin = window.KineticBobbin || {});
