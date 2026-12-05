(function (ns) {
  'use strict';

  const STORAGE_KEY = 'kinetic_bobbin_progress_v1';

  /**
   * Manages level loading, current level tracking, unlock/completion progression,
   * and level transitions (up to 5 levels).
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
      this._unlockedMaxLevel = 1;
      this._completedLevels = new Set();
      this._listeners = new Set();

      this._loadProgress();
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

    /** @returns {number} Highest unlocked 1-based level number. */
    get unlockedMaxLevel() {
      return this._unlockedMaxLevel;
    }

    /**
     * @param {number} levelNumber
     * @returns {boolean}
     */
    isLevelUnlocked(levelNumber) {
      return levelNumber >= 1 && levelNumber <= this._unlockedMaxLevel;
    }

    /**
     * @param {number} levelNumber
     * @returns {boolean}
     */
    isLevelCompleted(levelNumber) {
      return this._completedLevels.has(levelNumber);
    }

    /**
     * Marks a level as completed and unlocks the next level if available.
     * @param {number} levelNumber
     */
    markLevelCompleted(levelNumber) {
      if (levelNumber < 1 || levelNumber > this._levels.length) {
        return;
      }
      this._completedLevels.add(levelNumber);
      if (levelNumber >= this._unlockedMaxLevel && levelNumber < this._levels.length) {
        this._unlockedMaxLevel = levelNumber + 1;
      }
      this._saveProgress();
    }

    /**
     * Returns metadata and lock/completion status for all configured levels.
     * @returns {Array<{id: number, name: string, difficultyTier: string, unlocked: boolean, completed: boolean}>}
     */
    getAllLevels() {
      return this._levels.map((lvl) => ({
        id: lvl.id,
        name: lvl.name,
        difficultyTier: lvl.difficultyTier || 'CHALLENGE',
        unlocked: this.isLevelUnlocked(lvl.id),
        completed: this.isLevelCompleted(lvl.id)
      }));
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
     * Resets active selection back to Level 1 (preserves unlock/completion progress).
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

    /** @private */
    _loadProgress() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed.unlockedMaxLevel === 'number') {
          this._unlockedMaxLevel = Math.max(1, Math.min(this._levels.length, parsed.unlockedMaxLevel));
        }
        if (Array.isArray(parsed.completedLevels)) {
          parsed.completedLevels.forEach((id) => {
            if (typeof id === 'number' && id >= 1 && id <= this._levels.length) {
              this._completedLevels.add(id);
            }
          });
        }
      } catch (_err) {
        // Ignore storage errors in restricted environments
      }
    }

    /** @private */
    _saveProgress() {
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            unlockedMaxLevel: this._unlockedMaxLevel,
            completedLevels: Array.from(this._completedLevels)
          })
        );
      } catch (_err) {
        // Ignore storage errors in restricted environments
      }
    }
  }

  ns.LevelManager = LevelManager;
})(window.KineticBobbin = window.KineticBobbin || {});
