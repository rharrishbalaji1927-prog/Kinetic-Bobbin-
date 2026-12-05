(function (ns) {
  'use strict';

  /**
   * Stable requestAnimationFrame loop with clamped delta-time calculation.
   */
  class GameLoop {
    /**
     * @param {object} options
     * @param {(dt: number, elapsedTime: number) => void} options.onUpdate
     * @param {(elapsedTime: number) => void} options.onRender
     * @param {number} [options.maxDeltaTime=0.05]
     */
    constructor({ onUpdate, onRender, maxDeltaTime = 0.05 }) {
      this._onUpdate = onUpdate;
      this._onRender = onRender;
      this._maxDeltaTime = maxDeltaTime;

      this._rafId = null;
      this._running = false;
      this._paused = false;
      this._lastTimestamp = 0;
      this._elapsedTime = 0;

      this._tick = this._tick.bind(this);
    }

    /**
     * Starts the animation loop if not already running.
     */
    start() {
      if (this._running) {
        return;
      }
      this._running = true;
      this._paused = false;
      this._lastTimestamp = performance.now();
      this._rafId = window.requestAnimationFrame(this._tick);
    }

    /**
     * Stops the animation loop completely.
     */
    stop() {
      this._running = false;
      if (this._rafId !== null) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    /**
     * Pauses updates while keeping the loop alive or ready to resume cleanly.
     */
    pause() {
      this._paused = true;
    }

    /**
     * Resumes updates and resets timestamp to avoid a delta spike.
     */
    resume() {
      if (!this._paused) {
        return;
      }
      this._paused = false;
      this._lastTimestamp = performance.now();
    }

    /** @returns {boolean} */
    isRunning() {
      return this._running;
    }

    /**
     * Core frame step invoked by requestAnimationFrame.
     * @param {number} timestamp
     * @private
     */
    _tick(timestamp) {
      if (!this._running) {
        return;
      }

      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;

      const dt = Math.min(Math.max(rawDt, 0), this._maxDeltaTime);

      if (!this._paused) {
        this._elapsedTime += dt;
        this._onUpdate(dt, this._elapsedTime);
      }

      this._onRender(this._elapsedTime);
      this._rafId = window.requestAnimationFrame(this._tick);
    }
  }

  ns.GameLoop = GameLoop;
})(window.KineticBobbin = window.KineticBobbin || {});
