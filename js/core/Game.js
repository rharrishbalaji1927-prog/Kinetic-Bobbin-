(function (ns) {
  'use strict';

  /**
   * Central coordinator for Kinetic Bobbin.
   * Connects CanvasManager, GameLoop, GameState, InputManager, LevelManager, and Renderer.
   */
  class Game {
    /**
     * @param {object} options
     * @param {HTMLCanvasElement} options.canvas
     * @param {object} options.ui - DOM overlay elements.
     * @param {object} options.config - CONFIG constants.
     * @param {object} options.gameConfig - GAME_CONFIG gameplay & level settings.
     */
    constructor({ canvas, ui, config, gameConfig }) {
      this._config = config;
      this._gameConfig = gameConfig;
      this._ui = ui;
      this._isReady = false;
      this._destroyed = false;

      this.canvasManager = new ns.CanvasManager(canvas, config.CANVAS);
      this.gameState = new ns.GameState(config.STATES, config.STATES.MENU);
      this.inputManager = new ns.InputManager(this.canvasManager);
      this.levelManager = new ns.LevelManager(gameConfig);
      this.bobbin = new ns.Bobbin(config.BOBBIN);
      this.threadSystem = new ns.ThreadSystem(config.THREAD);
      this.threadSystem.reset(this.levelManager.currentLevelData.spoolCapacity);
      this.seamPatternSystem = new ns.SeamPatternSystem(gameConfig);
      this.windSystem = new ns.WindSystem(config.WIND);
      this.windSystem.reset(this.levelManager.currentLevelData.wind);
      this.mirrorSystem = new ns.MirrorSystem(config.MIRRORS, config.CANVAS);
      this.mirrorSystem.loadLevel(this.levelManager.currentLevelData);
      this.tutorialSystem = new ns.TutorialSystem();
      this.tutorialSystem.reset(this.levelManager.currentLevelNumber);
      this.audioManager = new ns.AudioManager(config.AUDIO);
      this.renderer = new ns.Renderer(this.canvasManager, config);

      this._pressureTimeRemaining = null;
      this._loseReason = 'SPOOL';
      this._levelIntroTimer = 0;
      this._initPressureForLevel(this.levelManager.currentLevelData);

      this.gameLoop = new ns.GameLoop({
        maxDeltaTime: config.LOOP.MAX_DELTA_TIME,
        onUpdate: this._update.bind(this),
        onRender: this._render.bind(this)
      });

      this._onPrimaryActionClick = this._handlePrimaryAction.bind(this);
      this._onMuteClick = this._handleMuteToggle.bind(this);
      this._onVolumeInput = this._handleVolumeInput.bind(this);
      this._unsubscribeState = this.gameState.onChange((nextState) => {
        this._handleStateTransition(nextState);
      });
      this._unsubscribeLevel = this.levelManager.onChange(() => {
        if (this.gameState.is(this._config.STATES.PLAYING)) {
          this._syncStateOverlay(this.gameState.current);
        }
      });

      if (this._ui && this._ui.primaryActionBtn) {
        this._ui.primaryActionBtn.addEventListener('click', this._onPrimaryActionClick);
      }
      if (this._ui && this._ui.muteBtn) {
        this._ui.muteBtn.addEventListener('click', this._onMuteClick);
      }
      if (this._ui && this._ui.volumeSlider) {
        this._ui.volumeSlider.addEventListener('input', this._onVolumeInput);
      }
      this._syncAudioUI();
    }

    /**
     * Starts the game loop and marks the game ready for input once loading finishes.
     */
    start() {
      this.gameLoop.start();
    }

    /**
     * Marks the initial loading sequence complete and reveals the MENU overlay.
     */
    setReady() {
      this._isReady = true;
      this._syncStateOverlay(this.gameState.current);
    }

    /**
     * Cleanly tears down all subsystems and event listeners.
     */
    destroy() {
      if (this._destroyed) {
        return;
      }
      this._destroyed = true;

      this.gameLoop.stop();
      this.inputManager.destroy();
      this.canvasManager.destroy();
      this.audioManager.destroy();

      if (this._unsubscribeState) {
        this._unsubscribeState();
        this._unsubscribeState = null;
      }
      if (this._unsubscribeLevel) {
        this._unsubscribeLevel();
        this._unsubscribeLevel = null;
      }
      if (this._ui && this._ui.primaryActionBtn) {
        this._ui.primaryActionBtn.removeEventListener('click', this._onPrimaryActionClick);
      }
      if (this._ui && this._ui.muteBtn) {
        this._ui.muteBtn.removeEventListener('click', this._onMuteClick);
      }
      if (this._ui && this._ui.volumeSlider) {
        this._ui.volumeSlider.removeEventListener('input', this._onVolumeInput);
      }
    }

    /**
     * Main per-frame update routed by current GameState.
     * @param {number} dt
     * @private
     */
    _update(dt) {
      if (!this._isReady) {
        this.gameState.update(dt);
        this.renderer.update(dt);
        this.bobbin.update(dt);
        this.inputManager.clearFrameState();
        return;
      }

      if (this.inputManager.consumeKeyPress('m') || this.inputManager.consumeKeyPress('M')) {
        this._handleMuteToggle();
      }

      const { MENU, PLAYING, PAUSED, WIN, LOSE } = this._config.STATES;
      const state = this.gameState.current;

      if (state !== PAUSED) {
        this.gameState.update(dt);
      }

      if (state === MENU) {
        this._updateMenu(dt);
      } else if (state === PLAYING) {
        this._updatePlaying(dt);
      } else if (state === PAUSED) {
        this._updatePaused();
      } else if (state === WIN) {
        this._updateWin(dt);
      } else if (state === LOSE) {
        this._updateLose(dt);
      }

      this.inputManager.clearFrameState();
    }

    /**
     * Main per-frame render pass.
     * @param {number} elapsedTime
     * @private
     */
    _render(elapsedTime) {
      this.renderer.render(
        elapsedTime,
        this.gameState,
        this.levelManager.currentLevelData,
        this.levelManager.totalLevels,
        this.bobbin,
        this.seamPatternSystem,
        this.threadSystem,
        this.windSystem,
        this.mirrorSystem,
        this.tutorialSystem,
        this._pressureTimeRemaining,
        this._levelIntroTimer
      );
    }

    /** @private */
    _updateMenu(dt) {
      this.renderer.update(dt);
      this.bobbin.update(dt);
      if (this.inputManager.consumeKeyPress('Enter') || this.inputManager.consumeKeyPress('Space')) {
        this._startNewRun();
      }
    }

    /** @private */
    _updatePlaying(dt) {
      if (this.inputManager.consumeKeyPress('Escape')) {
        this.gameState.setState(this._config.STATES.PAUSED);
        return;
      }

      const levelData = this.levelManager.currentLevelData;
      const speedMult = levelData ? levelData.gearSpeedMultiplier : 1;
      this.renderer.update(dt, speedMult);

      const left =
        this.inputManager.isKeyDown('ArrowLeft') ||
        this.inputManager.isKeyDown('a') ||
        this.inputManager.isKeyDown('A');
      const right =
        this.inputManager.isKeyDown('ArrowRight') ||
        this.inputManager.isKeyDown('d') ||
        this.inputManager.isKeyDown('D');

      const keyboardDir = (right ? 1 : 0) - (left ? 1 : 0);
      const mouse = this.inputManager.getMouseState();

      this.windSystem.update(dt);
      this.mirrorSystem.update(dt, this.inputManager);
      if (this.mirrorSystem.consumeSwitchActivated()) {
        this.audioManager.playMirrorSwitch();
      }

      this.bobbin.updatePhysics(dt, {
        keyboardDir,
        mouse,
        externalTorque: this.windSystem.getTorque()
      });
      this.threadSystem.update(dt, this.bobbin);

      const prevCompleted = this.seamPatternSystem.completedCount;
      this.seamPatternSystem.update(dt, this.threadSystem, this.mirrorSystem.isAligned);
      if (this.seamPatternSystem.completedCount > prevCompleted) {
        this.audioManager.playStitchComplete(this.seamPatternSystem.completedCount);
      }

      this.audioManager.updatePlaying(dt, this.bobbin, this.threadSystem, this.windSystem);

      this.tutorialSystem.update(dt, {
        inputManager: this.inputManager,
        bobbin: this.bobbin,
        mirrorSystem: this.mirrorSystem,
        seamPatternSystem: this.seamPatternSystem
      });

      if (this._levelIntroTimer > 0) {
        this._levelIntroTimer = Math.max(0, this._levelIntroTimer - dt);
      }

      if (this._pressureTimeRemaining !== null) {
        this._pressureTimeRemaining = Math.max(0, this._pressureTimeRemaining - dt);
      }

      if (this.seamPatternSystem.isComplete) {
        this.gameState.setState(this._config.STATES.WIN);
      } else if (this.threadSystem.isSpoolExhausted) {
        this._loseReason = 'SPOOL';
        this.gameState.setState(this._config.STATES.LOSE);
      } else if (this._pressureTimeRemaining !== null && this._pressureTimeRemaining <= 0) {
        this._loseReason = 'PRESSURE';
        this.gameState.setState(this._config.STATES.LOSE);
      }
    }

    /** @private */
    _updatePaused() {
      if (
        this.inputManager.consumeKeyPress('Escape') ||
        this.inputManager.consumeKeyPress('Enter') ||
        this.inputManager.consumeKeyPress('Space')
      ) {
        this.gameState.setState(this._config.STATES.PLAYING);
      }
    }

    /** @private */
    _updateWin(dt) {
      this.renderer.update(dt * 0.5);
      this.bobbin.update(dt, 0.5);
      if (this.inputManager.consumeKeyPress('Enter') || this.inputManager.consumeKeyPress('Space')) {
        this._advanceOrReturnToMenu();
      } else if (this.inputManager.consumeKeyPress('Escape')) {
        this._returnToMenu();
      }
    }

    /** @private */
    _updateLose(dt) {
      this.renderer.update(dt * 0.25);
      this.bobbin.update(dt, 0.25);
      if (this.inputManager.consumeKeyPress('Enter') || this.inputManager.consumeKeyPress('Space')) {
        this._retryCurrentLevel();
      } else if (this.inputManager.consumeKeyPress('Escape')) {
        this._returnToMenu();
      }
    }

    /**
     * Handles side effects when transitioning between states.
     * @param {string} nextState
     * @private
     */
    _handleStateTransition(nextState) {
      const { PLAYING, WIN, LOSE } = this._config.STATES;
      if (nextState !== PLAYING) {
        this.audioManager.pauseContinuous();
      }
      if (nextState === WIN) {
        this.audioManager.playVictory();
      } else if (nextState === LOSE) {
        if (this._loseReason === 'SPOOL') {
          this.audioManager.playSpoolExhausted();
        }
        this.audioManager.playDefeat();
      }
      this._syncStateOverlay(nextState);
    }

    /** @private */
    _handleMuteToggle() {
      this.audioManager.unlock();
      this.audioManager.toggleMute();
      this._syncAudioUI();
    }

    /** @private */
    _handleVolumeInput(event) {
      this.audioManager.unlock();
      const raw = Number(event.target.value);
      this.audioManager.setVolume(raw / 100);
      if (raw > 0 && this.audioManager.isMuted) {
        this.audioManager.setMuted(false);
      }
      this._syncAudioUI();
    }

    /** @private */
    _syncAudioUI() {
      if (!this._ui) {
        return;
      }
      if (this._ui.muteBtn) {
        const muted = this.audioManager.isMuted;
        this._ui.muteBtn.textContent = muted ? 'MUTED' : 'SOUND ON';
        this._ui.muteBtn.classList.toggle('is-muted', muted);
        this._ui.muteBtn.setAttribute('aria-pressed', String(muted));
      }
      if (this._ui.volumeSlider) {
        this._ui.volumeSlider.value = String(Math.round(this.audioManager.volume * 100));
      }
    }

    /**
     * Primary overlay button handler matching keyboard confirm actions.
     * @private
     */
    _handlePrimaryAction() {
      if (!this._isReady) {
        return;
      }

      const { MENU, PAUSED, WIN, LOSE } = this._config.STATES;
      const state = this.gameState.current;

      if (state === MENU) {
        this._startNewRun();
      } else if (state === PAUSED) {
        this.gameState.setState(this._config.STATES.PLAYING);
      } else if (state === WIN) {
        this._advanceOrReturnToMenu();
      } else if (state === LOSE) {
        this._retryCurrentLevel();
      }
    }

    /** @private */
    _initPressureForLevel(levelData) {
      if (levelData && levelData.highPressure && levelData.highPressure.enabled) {
        this._pressureTimeRemaining = levelData.highPressure.timeLimit;
      } else {
        this._pressureTimeRemaining = null;
      }
      this._loseReason = 'SPOOL';
    }

    /** @private */
    _applyLevelSetup(levelData) {
      this.bobbin.reset();
      this.threadSystem.reset(levelData.spoolCapacity);
      this.seamPatternSystem.loadPatternForLevel(levelData);
      this.windSystem.reset(levelData.wind);
      this.mirrorSystem.loadLevel(levelData);
      this.tutorialSystem.reset(levelData.id);
      this.audioManager.resetContinuous();
      this._initPressureForLevel(levelData);
      this._levelIntroTimer = 3.2;
    }

    /** @private */
    _startNewRun() {
      this.levelManager.reset();
      this._applyLevelSetup(this.levelManager.currentLevelData);
      this.gameState.setState(this._config.STATES.PLAYING);
    }

    /** @private */
    _retryCurrentLevel() {
      const levelData = this.levelManager.loadLevel(this.levelManager.currentLevelNumber);
      this._applyLevelSetup(levelData);
      this.gameState.setState(this._config.STATES.PLAYING);
    }

    /** @private */
    _advanceOrReturnToMenu() {
      if (this.levelManager.hasNextLevel()) {
        const levelData = this.levelManager.nextLevel();
        this._applyLevelSetup(levelData);
        this.gameState.setState(this._config.STATES.PLAYING);
      } else {
        this._returnToMenu();
      }
    }

    /** @private */
    _returnToMenu() {
      this.levelManager.reset();
      this._applyLevelSetup(this.levelManager.currentLevelData);
      this.gameState.setState(this._config.STATES.MENU);
    }

    /**
     * Synchronizes the DOM overlay with the active state without altering workshop styling.
     * @param {string} state
     * @private
     */
    _syncStateOverlay(state) {
      if (!this._ui || !this._ui.stateOverlay) {
        return;
      }

      const { MENU, PLAYING, PAUSED, WIN, LOSE } = this._config.STATES;
      const { stateOverlay, stateBadge, stateHeading, stateDescription, primaryActionBtn } = this._ui;
      const level = this.levelManager.currentLevelData;

      if (state === PLAYING) {
        stateOverlay.classList.add('is-hidden');
        return;
      }

      stateOverlay.classList.remove('is-hidden');

      if (state === MENU) {
        stateBadge.textContent = 'WORKSHOP READY';
        stateHeading.textContent = 'KINETIC BOBBIN';
        stateDescription.textContent =
          'Canvas & clockwork foundation online. Press Enter, Space, or click below to begin.';
        primaryActionBtn.textContent = 'Enter Workshop';
      } else if (state === PAUSED) {
        stateBadge.textContent = `LEVEL ${level.id} OF ${this.levelManager.totalLevels} // PAUSED`;
        stateHeading.textContent = 'WORKSHOP PAUSED';
        stateDescription.textContent = `${level.name} — Press Esc, Enter, or Space to resume.`;
        primaryActionBtn.textContent = 'Resume Workshop';
      } else if (state === WIN) {
        const hasNext = this.levelManager.hasNextLevel();
        const nextLevel = hasNext
          ? this._gameConfig.LEVELS[this.levelManager.currentIndex + 1]
          : null;
        stateBadge.textContent = `LEVEL ${level.id} COMPLETE`;
        stateHeading.textContent = hasNext ? 'CALIBRATION COMPLETE' : 'MASTER LOOM COMPLETE';
        stateDescription.textContent = nextLevel
          ? `Next: Level ${nextLevel.id} — ${nextLevel.name} (${nextLevel.difficultyTier || 'CHALLENGE'}).`
          : 'All 5 workshop mechanisms calibrated cleanly.';
        primaryActionBtn.textContent = hasNext ? 'Next Level' : 'Return to Menu';
      } else if (state === LOSE) {
        if (this._loseReason === 'PRESSURE') {
          stateBadge.textContent = `LEVEL ${level.id} // PRESSURE OVERLOAD`;
          stateHeading.textContent = 'PRESSURE CRITICAL';
          stateDescription.textContent =
            'Workshop pressure peaked before the seam pattern was completed. Retry to recalibrate.';
        } else {
          stateBadge.textContent = `LEVEL ${level.id} // SPOOL EXHAUSTED`;
          stateHeading.textContent = 'SPOOL DEPLETED';
          stateDescription.textContent =
            'Thread spool exhausted before completing the seam pattern. Retry to recalibrate.';
        }
        primaryActionBtn.textContent = 'Retry Level';
      }
    }
  }

  ns.Game = Game;
})(window.KineticBobbin = window.KineticBobbin || {});
