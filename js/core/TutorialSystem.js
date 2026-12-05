(function (ns) {
  'use strict';

  const TUTORIAL_STEPS = Object.freeze([
    {
      id: 'crank',
      title: 'STEP 1/6: CRANK ROTATION',
      instruction: 'Hold D / ► or drag the crank handle to spin the bobbin.',
      highlight: 'CRANK'
    },
    {
      id: 'mirror',
      title: 'STEP 2/6: MIRROR SWITCHES',
      instruction: 'Press [1] or click Switch 1 to rotate Mirror M1 by 45° and align.',
      highlight: 'MIRROR'
    },
    {
      id: 'seam',
      title: 'STEP 3/6: THREAD WINDING & SEAMS',
      instruction: 'Wind clockwise (D / ►) while aligned to lock your first stitch.',
      highlight: 'SEAM'
    },
    {
      id: 'spool',
      title: 'STEP 4/6: SPOOL MANAGEMENT',
      instruction: 'Watch Spool Supply above — excessive spinning wastes thread.',
      highlight: 'SPOOL'
    },
    {
      id: 'wind',
      title: 'STEP 5/6: WIND & LULL CYCLES',
      instruction: 'Workshop gusts push the bobbin. Watch the Wind gauge for lulls.',
      highlight: 'WIND'
    },
    {
      id: 'complete',
      title: 'STEP 6/6: FINISH THE SEAM',
      instruction: 'Lock all remaining stitches before the spool runs out!',
      highlight: 'SEAM'
    }
  ]);

  const SKIP_BUTTON_BOUNDS = Object.freeze({
    x: 288,
    y: 68,
    w: 64,
    h: 20
  });

  /**
   * Guides players through Level 1 mechanics in short interactive steps
   * with control highlights, skip support, and completion feedback.
   */
  class TutorialSystem {
    constructor() {
      this._active = false;
      this._skipped = false;
      this._completed = false;
      this._stepIndex = 0;
      this._stepTimer = 0;
      this._stepAdvanceFlash = 0;
      this._completionBannerTimer = 0;
    }

    /**
     * Resets the tutorial for the given level number (active only on Level 1).
     * @param {number} levelNumber
     */
    reset(levelNumber) {
      this._active = levelNumber === 1;
      this._skipped = false;
      this._completed = false;
      this._stepIndex = 0;
      this._stepTimer = 0;
      this._stepAdvanceFlash = 0;
      this._completionBannerTimer = 0;
    }

    /**
     * Skips the active tutorial immediately.
     */
    skip() {
      if (!this._active) {
        return;
      }
      this._skipped = true;
      this._active = false;
    }

    /**
     * Updates tutorial step progression, skip input, and feedback timers.
     * @param {number} dt
     * @param {object} context
     * @param {ns.InputManager} context.inputManager
     * @param {ns.Bobbin} context.bobbin
     * @param {ns.MirrorSystem} context.mirrorSystem
     * @param {ns.SeamPatternSystem} context.seamPatternSystem
     */
    update(dt, { inputManager, bobbin, mirrorSystem, seamPatternSystem }) {
      if (dt <= 0) {
        return;
      }

      if (this._stepAdvanceFlash > 0) {
        this._stepAdvanceFlash = Math.max(0, this._stepAdvanceFlash - dt);
      }

      if (this._completionBannerTimer > 0) {
        this._completionBannerTimer = Math.max(0, this._completionBannerTimer - dt);
      }

      if (!this._active || this._skipped || this._completed) {
        return;
      }

      // Skip via Tab key or clicking the Skip button
      if (inputManager) {
        if (inputManager.consumeKeyPress('Tab')) {
          this.skip();
          return;
        }
        const mouse = inputManager.getMouseState();
        if (mouse.justPressed && this._isInsideSkipButton(mouse.x, mouse.y)) {
          this.skip();
          return;
        }
      }

      this._stepTimer += dt;

      const step = TUTORIAL_STEPS[this._stepIndex];
      if (!step) {
        return;
      }

      if (this._isStepSatisfied(step.id, { bobbin, mirrorSystem, seamPatternSystem })) {
        this._advanceStep();
      }
    }

    /** @private */
    _isStepSatisfied(stepId, { bobbin, mirrorSystem, seamPatternSystem }) {
      if (stepId === 'crank') {
        return bobbin && Math.abs(bobbin.angularVelocity) >= 2.2;
      }
      if (stepId === 'mirror') {
        return Boolean(mirrorSystem && mirrorSystem.isAligned);
      }
      if (stepId === 'seam') {
        return Boolean(seamPatternSystem && seamPatternSystem.completedCount >= 1);
      }
      if (stepId === 'spool') {
        return (
          this._stepTimer >= 3.5 ||
          Boolean(seamPatternSystem && seamPatternSystem.completedCount >= 2)
        );
      }
      if (stepId === 'wind') {
        return (
          this._stepTimer >= 4.0 ||
          Boolean(seamPatternSystem && seamPatternSystem.isComplete)
        );
      }
      if (stepId === 'complete') {
        return Boolean(seamPatternSystem && seamPatternSystem.isComplete);
      }
      return false;
    }

    /** @private */
    _advanceStep() {
      this._stepTimer = 0;
      this._stepAdvanceFlash = 0.65;

      if (this._stepIndex + 1 < TUTORIAL_STEPS.length) {
        this._stepIndex += 1;
      } else {
        this._completed = true;
        this._active = false;
        this._completionBannerTimer = 2.5;
      }
    }

    /** @private */
    _isInsideSkipButton(mx, my) {
      const b = SKIP_BUTTON_BOUNDS;
      return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
    }

    /** @returns {boolean} */
    get isActive() {
      return this._active;
    }

    /** @returns {boolean} */
    get isCompleted() {
      return this._completed;
    }

    /** @returns {boolean} */
    get isSkipped() {
      return this._skipped;
    }

    /** @returns {object|null} */
    get currentStep() {
      if (!this._active) {
        return null;
      }
      return TUTORIAL_STEPS[this._stepIndex] || null;
    }

    /** @returns {string|null} */
    get highlightTarget() {
      const step = this.currentStep;
      return step ? step.highlight : null;
    }

    /** @returns {number} */
    get stepFlashIntensity() {
      return Math.min(1, this._stepAdvanceFlash / 0.65);
    }

    /** @returns {number} */
    get completionBannerTimer() {
      return this._completionBannerTimer;
    }

    /** @returns {{x: number, y: number, w: number, h: number}} */
    get skipButtonBounds() {
      return SKIP_BUTTON_BOUNDS;
    }
  }

  ns.TutorialSystem = TutorialSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
