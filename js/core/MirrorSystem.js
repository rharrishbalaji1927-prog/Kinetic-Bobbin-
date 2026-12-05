(function (ns) {
  'use strict';

  /**
   * Manages interactive rotating mirror panels (45-degree increments), switches,
   * target receiver, and thread-path reflection in the workshop.
   */
  class MirrorSystem {
    /**
     * @param {object} mirrorConfig - CONFIG.MIRRORS configuration object.
     * @param {object} canvasConfig - CONFIG.CANVAS configuration object.
     */
    constructor(mirrorConfig, canvasConfig) {
      if (!mirrorConfig || !canvasConfig) {
        throw new Error('MirrorSystem requires CONFIG.MIRRORS and CONFIG.CANVAS.');
      }

      this._config = mirrorConfig;
      this._bounds = {
        width: canvasConfig.LOGICAL_WIDTH,
        height: canvasConfig.LOGICAL_HEIGHT
      };

      this._mirrors = [];
      this._receiver = { x: 940, y: 220 };
      this._threadPath = [];
      this._isAligned = false;
      this._lastActivatedMirror = null;
    }

    /**
     * Loads mirror and receiver layout from a level configuration.
     * @param {object} levelData
     */
    loadLevel(levelData) {
      const mirrorList = (levelData && levelData.mirrors) || [];
      this._receiver = (levelData && levelData.receiver) || { x: 940, y: 220 };

      this._mirrors = mirrorList.map((m, idx) => {
        const step = ((m.initialStep || 0) % 8 + 8) % 8;
        const angle = step * this._config.ROTATION_STEP_RAD;
        return {
          id: m.id || `M${idx + 1}`,
          x: m.x,
          y: m.y,
          initialStep: step,
          step,
          targetAngle: angle,
          displayAngle: angle,
          switchX: m.x,
          switchY: m.y + this._config.SWITCH_OFFSET_Y,
          switchKey: m.switchKey || String(idx + 1),
          switchPulse: 0
        };
      });

      this._recalculatePath();
    }

    /**
     * Resets all mirrors back to their initial 45-degree step angles.
     */
    reset() {
      for (let i = 0; i < this._mirrors.length; i++) {
        const m = this._mirrors[i];
        m.step = m.initialStep;
        m.targetAngle = m.step * this._config.ROTATION_STEP_RAD;
        m.displayAngle = m.targetAngle;
        m.switchPulse = 0;
      }
      this._recalculatePath();
    }

    /**
     * Rotates the mirror at the given index by exactly 45 degrees and updates the thread path.
     * @param {number} index
     * @returns {boolean} True if activated.
     */
    activateSwitch(index) {
      const mirror = this._mirrors[index];
      if (!mirror) {
        return false;
      }

      mirror.step = (mirror.step + 1) % 8;
      mirror.targetAngle += this._config.ROTATION_STEP_RAD;
      mirror.switchPulse = 1.0;
      this._lastActivatedMirror = mirror;

      this._recalculatePath();
      return true;
    }

    /**
     * Returns the activated mirror if a switch was triggered since the last check.
     * @returns {object|null}
     */
    consumeSwitchActivated() {
      if (!this._lastActivatedMirror) {
        return null;
      }
      const activated = this._lastActivatedMirror;
      this._lastActivatedMirror = null;
      return activated;
    }

    /**
     * Processes switch keyboard/mouse input and animates mirror rotation.
     * @param {number} dt - Delta time in seconds.
     * @param {ns.InputManager} inputManager
     */
    update(dt, inputManager) {
      if (dt <= 0) {
        return;
      }

      if (inputManager) {
        // Keyboard switch shortcuts ('1', '2', '3', ...)
        for (let i = 0; i < this._mirrors.length; i++) {
          if (inputManager.consumeKeyPress(this._mirrors[i].switchKey)) {
            this.activateSwitch(i);
          }
        }

        // Mouse click on switch pad or mirror body
        const mouse = inputManager.getMouseState();
        if (mouse.justPressed) {
          this._handleMouseClick(mouse.x, mouse.y);
        }
      }

      // Smooth visual rotation interpolation & switch pulse decay
      const lerpAlpha = 1 - Math.exp(-this._config.ROTATION_SPEED * dt);
      for (let i = 0; i < this._mirrors.length; i++) {
        const m = this._mirrors[i];
        m.displayAngle += (m.targetAngle - m.displayAngle) * lerpAlpha;
        if (Math.abs(m.targetAngle - m.displayAngle) < 0.002) {
          m.displayAngle = m.targetAngle;
        }
        if (m.switchPulse > 0) {
          m.switchPulse = Math.max(0, m.switchPulse - dt * 2.5);
        }
      }
    }

    /** @private */
    _handleMouseClick(mx, my) {
      const switchHitR = this._config.SWITCH_RADIUS + 6;
      const mirrorHitR = this._config.MIRROR_HALF_LENGTH + 4;

      for (let i = 0; i < this._mirrors.length; i++) {
        const m = this._mirrors[i];
        const dxS = mx - m.switchX;
        const dyS = my - m.switchY;
        if (dxS * dxS + dyS * dyS <= switchHitR * switchHitR) {
          this.activateSwitch(i);
          return;
        }

        const dxM = mx - m.x;
        const dyM = my - m.y;
        if (dxM * dxM + dyM * dyM <= mirrorHitR * mirrorHitR) {
          this.activateSwitch(i);
          return;
        }
      }
    }

    /**
     * Traces the redirected thread path from the bobbin origin through mirror reflections.
     * @private
     */
    _recalculatePath() {
      const origin = this._config.THREAD_ORIGIN;
      let ox = origin.x;
      let oy = origin.y;
      let dx = 0;
      let dy = -1;

      const path = [{ x: ox, y: oy }];
      this._isAligned = false;

      const maxBounces = this._config.MAX_BOUNCES;
      const halfLen = this._config.MIRROR_HALF_LENGTH;
      const receiverR = this._config.RECEIVER_RADIUS;

      for (let bounce = 0; bounce <= maxBounces; bounce++) {
        let closestT = Infinity;
        let hitType = 'BOUNDARY';
        let hitMirror = null;

        // Check target receiver intersection
        const recT = this._intersectRayCircle(ox, oy, dx, dy, this._receiver.x, this._receiver.y, receiverR);
        if (recT !== null && recT < closestT) {
          closestT = recT;
          hitType = 'RECEIVER';
        }

        // Check mirror intersections
        for (let i = 0; i < this._mirrors.length; i++) {
          const m = this._mirrors[i];
          const angle = m.step * this._config.ROTATION_STEP_RAD;
          const tx = Math.cos(angle);
          const ty = Math.sin(angle);

          const x1 = m.x - tx * halfLen;
          const y1 = m.y - ty * halfLen;
          const x2 = m.x + tx * halfLen;
          const y2 = m.y + ty * halfLen;

          const segT = this._intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2);
          if (segT !== null && segT < closestT) {
            closestT = segT;
            hitType = 'MIRROR';
            hitMirror = m;
          }
        }

        if (hitType === 'RECEIVER') {
          path.push({ x: this._receiver.x, y: this._receiver.y });
          this._isAligned = true;
          break;
        }

        if (hitType === 'MIRROR' && hitMirror) {
          const hitX = ox + dx * closestT;
          const hitY = oy + dy * closestT;
          path.push({ x: hitX, y: hitY });

          const angle = hitMirror.step * this._config.ROTATION_STEP_RAD;
          const nx = -Math.sin(angle);
          const ny = Math.cos(angle);
          const dot = dx * nx + dy * ny;

          // If ray is nearly parallel to mirror surface, stop cleanly
          if (Math.abs(dot) < 0.01) {
            break;
          }

          dx = dx - 2 * dot * nx;
          dy = dy - 2 * dot * ny;
          ox = hitX;
          oy = hitY;
          continue;
        }

        // Hit workshop boundary
        const boundT = this._intersectRayBounds(ox, oy, dx, dy);
        path.push({
          x: ox + dx * boundT,
          y: oy + dy * boundT
        });
        break;
      }

      this._threadPath = path;
    }

    /** @private */
    _intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
      const sx = x2 - x1;
      const sy = y2 - y1;
      const denom = dx * sy - dy * sx;
      if (Math.abs(denom) < 1e-6) {
        return null;
      }

      const qpx = x1 - ox;
      const qpy = y1 - oy;
      const t = (qpx * sy - qpy * sx) / denom;
      const u = (qpx * dy - qpy * dx) / denom;

      if (t > 2 && u >= 0 && u <= 1) {
        return t;
      }
      return null;
    }

    /** @private */
    _intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) {
        return null;
      }
      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      if (t1 > 2) return t1;
      if (t2 > 2) return t2;
      return null;
    }

    /** @private */
    _intersectRayBounds(ox, oy, dx, dy) {
      const w = this._bounds.width;
      const h = this._bounds.height;
      let minT = Infinity;

      if (dx > 1e-6) minT = Math.min(minT, (w - ox) / dx);
      else if (dx < -1e-6) minT = Math.min(minT, -ox / dx);

      if (dy > 1e-6) minT = Math.min(minT, (h - oy) / dy);
      else if (dy < -1e-6) minT = Math.min(minT, -oy / dy);

      return Math.max(0, minT);
    }

    /** @returns {Array<object>} */
    get mirrors() {
      return this._mirrors;
    }

    /** @returns {{x: number, y: number}} */
    get receiver() {
      return this._receiver;
    }

    /** @returns {Array<{x: number, y: number}>} */
    get threadPath() {
      return this._threadPath;
    }

    /** @returns {boolean} True when thread path reaches the target receiver. */
    get isAligned() {
      return this._isAligned;
    }
  }

  ns.MirrorSystem = MirrorSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
