(function () {
  'use strict';

  /**
   * Application entry point for Kinetic Bobbin.
   * Bootstraps the central Game coordinator and loading sequence without global leaks.
   */
  function bootstrap() {
    const ns = window.KineticBobbin;
    if (
      !ns ||
      !ns.CONFIG ||
      !ns.GAME_CONFIG ||
      !ns.GameState ||
      !ns.CanvasManager ||
      !ns.InputManager ||
      !ns.LevelManager ||
      !ns.Bobbin ||
      !ns.ThreadSystem ||
      !ns.SeamPatternSystem ||
      !ns.WindSystem ||
      !ns.MirrorSystem ||
      !ns.TutorialSystem ||
      !ns.AudioManager ||
      !ns.EffectsSystem ||
      !ns.Renderer ||
      !ns.GameLoop ||
      !ns.Game
    ) {
      throw new Error('Kinetic Bobbin modules failed to load.');
    }

    const { CONFIG, GAME_CONFIG, Game } = ns;

    const loadingScreenEl = document.getElementById('loading-screen');
    const loadingFillEl = document.getElementById('loading-fill');
    const loadingPercentEl = document.getElementById('loading-percent');
    const loadingStatusEl = document.getElementById('loading-status');
    const loadingProgressBarEl = document.getElementById('loading-progressbar');

    const game = new Game({
      canvas: document.getElementById('game-canvas'),
      config: CONFIG,
      gameConfig: GAME_CONFIG,
      ui: {
        stateOverlay: document.getElementById('state-overlay'),
        stateCard: document.getElementById('state-card'),
        stateBadge: document.getElementById('state-badge'),
        stateHeading: document.getElementById('state-heading'),
        stateDescription: document.getElementById('state-description'),
        levelGrid: document.getElementById('level-grid'),
        primaryActionBtn: document.getElementById('btn-primary-action'),
        secondaryActionBtn: document.getElementById('btn-secondary-action'),
        menuActionBtn: document.getElementById('btn-menu-action'),
        controlsHint: document.getElementById('state-controls-hint'),
        muteBtn: document.getElementById('btn-mute-toggle'),
        volumeSlider: document.getElementById('volume-slider')
      }
    });

    window.addEventListener(
      'beforeunload',
      () => {
        game.destroy();
      },
      { once: true }
    );

    /**
     * Runs the initial workshop loading sequence and reveals the canvas.
     */
    function runLoadingSequence() {
      const stages = [
        { percent: 25, label: 'MOUNTING 2D CANVAS' },
        { percent: 55, label: 'ALIGNING CLOCKWORK GEARS' },
        { percent: 85, label: 'CALIBRATING WORKSHOP LIGHTING' },
        { percent: 100, label: 'WORKSHOP ONLINE' }
      ];

      let index = 0;
      const stepDelayMs = 220;

      function advanceStage() {
        const stage = stages[index];
        loadingFillEl.style.width = `${stage.percent}%`;
        loadingPercentEl.textContent = `${stage.percent}%`;
        loadingStatusEl.textContent = stage.label;
        loadingProgressBarEl.setAttribute('aria-valuenow', String(stage.percent));

        index += 1;
        if (index < stages.length) {
          window.setTimeout(advanceStage, stepDelayMs);
        } else {
          window.setTimeout(() => {
            loadingScreenEl.classList.add('is-hidden');
            game.setReady();
          }, 260);
        }
      }

      game.start();
      window.setTimeout(advanceStage, 120);
    }

    runLoadingSequence();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
