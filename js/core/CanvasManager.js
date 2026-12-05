(function (ns) {
  'use strict';

  /**
   * Initializes the HTML5 2D canvas, manages logical/physical dimensions,
   * and handles responsive window resizing with DPR scaling.
   */
  class CanvasManager {
    /**
     * @param {HTMLCanvasElement} canvasElement
     * @param {object} canvasConfig - CONFIG.CANVAS settings.
     */
    constructor(canvasElement, canvasConfig) {
      if (!canvasElement) {
        throw new Error('CanvasManager requires a valid canvas element.');
      }

      this._canvas = canvasElement;
      this._ctx = canvasElement.getContext('2d');
      if (!this._ctx) {
        throw new Error('Unable to acquire 2D rendering context.');
      }

      this._logicalWidth = canvasConfig.LOGICAL_WIDTH;
      this._logicalHeight = canvasConfig.LOGICAL_HEIGHT;
      this._maxDpr = canvasConfig.MAX_DPR || 2;
      this._dpr = 1;
      this._resizeRafId = null;

      this._handleResize = this._onWindowResize.bind(this);
      window.addEventListener('resize', this._handleResize);

      this.resize();
    }

    /** @returns {HTMLCanvasElement} */
    get canvas() {
      return this._canvas;
    }

    /** @returns {CanvasRenderingContext2D} */
    get context() {
      return this._ctx;
    }

    /** @returns {number} */
    get width() {
      return this._logicalWidth;
    }

    /** @returns {number} */
    get height() {
      return this._logicalHeight;
    }

    /** @returns {number} */
    get dpr() {
      return this._dpr;
    }

    /**
     * Synchronizes the canvas backing buffer to the logical size scaled by DPR,
     * while keeping the CSS display size fitted to its container.
     */
    resize() {
      this._dpr = Math.min(window.devicePixelRatio || 1, this._maxDpr);

      const targetWidth = Math.round(this._logicalWidth * this._dpr);
      const targetHeight = Math.round(this._logicalHeight * this._dpr);

      if (this._canvas.width !== targetWidth || this._canvas.height !== targetHeight) {
        this._canvas.width = targetWidth;
        this._canvas.height = targetHeight;
      }

      this._ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
    }

    /**
     * Clears the entire logical canvas viewport.
     */
    clear() {
      this._ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
      this._ctx.clearRect(0, 0, this._logicalWidth, this._logicalHeight);
    }

    /**
     * Throttles resize handling to the next animation frame.
     * @private
     */
    _onWindowResize() {
      if (this._resizeRafId !== null) {
        return;
      }
      this._resizeRafId = window.requestAnimationFrame(() => {
        this._resizeRafId = null;
        this.resize();
      });
    }

    /**
     * Removes event listeners and cancels pending resize callbacks.
     */
    destroy() {
      window.removeEventListener('resize', this._handleResize);
      if (this._resizeRafId !== null) {
        window.cancelAnimationFrame(this._resizeRafId);
        this._resizeRafId = null;
      }
    }
  }

  ns.CanvasManager = CanvasManager;
})(window.KineticBobbin = window.KineticBobbin || {});
