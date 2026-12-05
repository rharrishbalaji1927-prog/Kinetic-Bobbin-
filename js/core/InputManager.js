(function (ns) {
  'use strict';

  /**
   * Handles keyboard and mouse input cleanly with logical canvas coordinate mapping
   * and lifecycle-safe listener management (no duplicate listeners or leaks).
   */
  class InputManager {
    /**
     * @param {ns.CanvasManager} canvasManager
     */
    constructor(canvasManager) {
      if (!canvasManager) {
        throw new Error('InputManager requires a CanvasManager instance.');
      }

      this._cm = canvasManager;
      this._canvas = canvasManager.canvas;
      this._attached = false;

      this._downKeys = new Set();
      this._justPressedKeys = new Set();
      this._keyListeners = new Set();

      this._mouse = {
        x: 0,
        y: 0,
        isDown: false,
        justPressed: false,
        inside: false
      };

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onWindowBlur = this._handleWindowBlur.bind(this);
      this._onMouseMove = this._handleMouseMove.bind(this);
      this._onMouseDown = this._handleMouseDown.bind(this);
      this._onMouseUp = this._handleMouseUp.bind(this);
      this._onMouseLeave = this._handleMouseLeave.bind(this);

      this.attach();
    }

    /**
     * Attaches DOM event listeners once.
     */
    attach() {
      if (this._attached) {
        return;
      }

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onWindowBlur);

      this._canvas.addEventListener('mousemove', this._onMouseMove);
      this._canvas.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mouseup', this._onMouseUp);
      this._canvas.addEventListener('mouseleave', this._onMouseLeave);

      this._attached = true;
    }

    /**
     * Removes all attached event listeners and clears tracked input state.
     */
    destroy() {
      if (!this._attached) {
        return;
      }

      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onWindowBlur);

      this._canvas.removeEventListener('mousemove', this._onMouseMove);
      this._canvas.removeEventListener('mousedown', this._onMouseDown);
      window.removeEventListener('mouseup', this._onMouseUp);
      this._canvas.removeEventListener('mouseleave', this._onMouseLeave);

      this._downKeys.clear();
      this._justPressedKeys.clear();
      this._keyListeners.clear();
      this._attached = false;
    }

    /**
     * Normalizes key identifiers for consistent cross-browser checks.
     * @param {KeyboardEvent} event
     * @returns {string}
     * @private
     */
    _normalizeKey(event) {
      if (event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar') {
        return 'Space';
      }
      return event.key;
    }

    /** @private */
    _handleKeyDown(event) {
      const key = this._normalizeKey(event);

      if (key === 'Space' || key === 'Tab') {
        event.preventDefault();
      }

      if (event.repeat) {
        return;
      }

      this._downKeys.add(key);
      this._justPressedKeys.add(key);

      this._keyListeners.forEach((listener) => {
        listener(key, event);
      });
    }

    /** @private */
    _handleKeyUp(event) {
      const key = this._normalizeKey(event);
      this._downKeys.delete(key);
    }

    /** @private */
    _handleWindowBlur() {
      this._downKeys.clear();
      this._justPressedKeys.clear();
      this._mouse.isDown = false;
      this._mouse.justPressed = false;
    }

    /**
     * Maps client pointer coordinates to logical canvas coordinates.
     * @param {MouseEvent} event
     * @private
     */
    _updateMousePosition(event) {
      const rect = this._canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }
      const scaleX = this._cm.width / rect.width;
      const scaleY = this._cm.height / rect.height;

      this._mouse.x = (event.clientX - rect.left) * scaleX;
      this._mouse.y = (event.clientY - rect.top) * scaleY;
    }

    /** @private */
    _handleMouseMove(event) {
      this._mouse.inside = true;
      this._updateMousePosition(event);
    }

    /** @private */
    _handleMouseDown(event) {
      if (event.button !== 0) {
        return;
      }
      this._mouse.inside = true;
      this._updateMousePosition(event);
      this._mouse.isDown = true;
      this._mouse.justPressed = true;
    }

    /** @private */
    _handleMouseUp(event) {
      if (event.button !== 0) {
        return;
      }
      this._mouse.isDown = false;
    }

    /** @private */
    _handleMouseLeave() {
      this._mouse.inside = false;
    }

    /**
     * Checks whether a key is currently held down.
     * @param {string} key
     * @returns {boolean}
     */
    isKeyDown(key) {
      return this._downKeys.has(key);
    }

    /**
     * Checks whether a key was pressed during the current frame.
     * @param {string} key
     * @returns {boolean}
     */
    wasKeyPressed(key) {
      return this._justPressedKeys.has(key);
    }

    /**
     * Consumes a single-frame key press so it is not handled twice.
     * @param {string} key
     * @returns {boolean}
     */
    consumeKeyPress(key) {
      if (!this._justPressedKeys.has(key)) {
        return false;
      }
      this._justPressedKeys.delete(key);
      return true;
    }

    /**
     * Registers an immediate key-press callback.
     * @param {(key: string, event: KeyboardEvent) => void} callback
     * @returns {() => void} Unsubscribe function.
     */
    onKeyPress(callback) {
      this._keyListeners.add(callback);
      return () => this._keyListeners.delete(callback);
    }

    /**
     * Returns a snapshot of the current pointer state in logical coordinates.
     * @returns {{x: number, y: number, isDown: boolean, justPressed: boolean, inside: boolean}}
     */
    getMouseState() {
      return {
        x: this._mouse.x,
        y: this._mouse.y,
        isDown: this._mouse.isDown,
        justPressed: this._mouse.justPressed,
        inside: this._mouse.inside
      };
    }

    /**
     * Clears per-frame edge-triggered input flags. Should be called at the end of each update tick.
     */
    clearFrameState() {
      this._justPressedKeys.clear();
      this._mouse.justPressed = false;
    }
  }

  ns.InputManager = InputManager;
})(window.KineticBobbin = window.KineticBobbin || {});
