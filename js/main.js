(function () {
  'use strict';

  /**
   * Application entry point for Kinetic Bobbin.
   * Connects configuration, state management, canvas, renderer, and game loop
   * without exposing unnecessary global variables.
   */
  function bootstrap() {
    const ns = window.KineticBobbin;
    if (!ns || !ns.CONFIG || !ns.GameState || !ns.CanvasManager || !ns.Renderer || !ns.GameLoop) {
      throw new Error('Kinetic Bobbin modules failed to load.');
    }

    const { CONFIG, GameState, CanvasManager, Renderer, GameLoop } = ns;

    const canvasEl = document.getElementById('game-canvas');
    const loadingScreenEl = document.getElementById('loading-screen');
    const loadingFillEl = document.getElementById('loading-fill');
    const loadingPercentEl = document.getElementById('loading-percent');
    const loadingStatusEl = document.getElementById('loading-status');
    const loadingProgressBarEl = document.getElementById('loading-progressbar');

    const stateOverlayEl = document.getElementById('state-overlay');
    const stateBadgeEl = document.getElementById('state-badge');
    const stateHeadingEl = document.getElementById('state-heading');
    const stateDescriptionEl = document.getElementById('state-description');
    const primaryActionBtn = document.getElementById('btn-primary-action');

    const canvasManager = new CanvasManager(canvasEl, CONFIG.CANVAS);
    const gameState = new GameState(CONFIG.STATES, CONFIG.STATES.MENU);
    const renderer = new Renderer(canvasManager, CONFIG);

    const gameLoop = new GameLoop({
      maxDeltaTime: CONFIG.LOOP.MAX_DELTA_TIME,
      onUpdate: (dt) => {
        gameState.update(dt);
        renderer.update(dt);
      },
      onRender: (elapsedTime) => {
        renderer.render(elapsedTime, gameState);
      }
    });

    /**
     * Synchronizes the DOM overlay with the active GameState.
     * @param {string} state
     */
    function syncStateOverlay(state) {
      const { MENU, PLAYING, WIN, LOSE } = CONFIG.STATES;

      if (state === PLAYING) {
        stateOverlayEl.classList.add('is-hidden');
        return;
      }

      stateOverlayEl.classList.remove('is-hidden');

      if (state === MENU) {
        stateBadgeEl.textContent = 'WORKSHOP READY';
        stateHeadingEl.textContent = 'KINETIC BOBBIN';
        stateDescriptionEl.textContent =
          'Canvas & clockwork foundation online. Engage the mechanism to begin.';
        primaryActionBtn.textContent = 'Enter Workshop';
      } else if (state === WIN) {
        stateBadgeEl.textContent = 'MECHANISM SYNCHRONIZED';
        stateHeadingEl.textContent = 'CALIBRATION COMPLETE';
        stateDescriptionEl.textContent = 'All tension springs aligned cleanly.';
        primaryActionBtn.textContent = 'Return to Menu';
      } else if (state === LOSE) {
        stateBadgeEl.textContent = 'TENSION OVERLOAD';
        stateHeadingEl.textContent = 'MECHANISM JAMMED';
        stateDescriptionEl.textContent = 'Reset the workshop loom and try again.';
        primaryActionBtn.textContent = 'Return to Menu';
      }
    }

    gameState.onChange((nextState) => {
      syncStateOverlay(nextState);
    });

    primaryActionBtn.addEventListener('click', () => {
      if (gameState.is(CONFIG.STATES.MENU)) {
        gameState.setState(CONFIG.STATES.PLAYING);
      } else {
        gameState.setState(CONFIG.STATES.MENU);
      }
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && gameState.is(CONFIG.STATES.PLAYING)) {
        gameState.setState(CONFIG.STATES.MENU);
      } else if (
        (event.key === 'Enter' || event.key === ' ') &&
        gameState.is(CONFIG.STATES.MENU) &&
        loadingScreenEl.classList.contains('is-hidden')
      ) {
        event.preventDefault();
        gameState.setState(CONFIG.STATES.PLAYING);
      }
    });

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
            syncStateOverlay(gameState.current);
          }, 260);
        }
      }

      gameLoop.start();
      window.setTimeout(advanceStage, 120);
    }

    runLoadingSequence();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
