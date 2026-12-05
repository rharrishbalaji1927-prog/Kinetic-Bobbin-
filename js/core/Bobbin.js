(function (ns) {
  'use strict';

  /**
   * Represents the central mechanical Kinetic Bobbin on the workshop workbench.
   * Renders a detailed 3D-shaded spool with central steel axle, circular brass/copper
   * flanges, metallic bevels, visible wound thread layers, and subtle idle animation.
   */
  class Bobbin {
    /**
     * @param {object} bobbinConfig - CONFIG.BOBBIN configuration object.
     */
    constructor(bobbinConfig) {
      if (!bobbinConfig) {
        throw new Error('Bobbin requires a valid configuration object.');
      }

      this._pos = bobbinConfig.POSITION;
      this._dim = bobbinConfig.DIMENSIONS;
      this._anim = bobbinConfig.ANIMATION;
      this._physics = bobbinConfig.PHYSICS;
      this._colors = bobbinConfig.COLORS;

      this._rotationAngle = 0;
      this._angularVelocity = 0;
      this._idleTime = 0;
      this._activeInputDir = 0;
      this._isDraggingCrank = false;
      this._lastPointerAngle = null;
    }

    /** @returns {number} Current angular velocity in rad/s. */
    get angularVelocity() {
      return this._angularVelocity;
    }

    /** @returns {number} Maximum configured angular speed in rad/s. */
    get maxAngularSpeed() {
      return this._physics.MAX_ANGULAR_SPEED;
    }

    /** @returns {number} Normalized speed from 0 to 1. */
    get normalizedSpeed() {
      return Math.min(1, Math.abs(this._angularVelocity) / this._physics.MAX_ANGULAR_SPEED);
    }

    /** @returns {number} -1 (CCW), 0 (idle), or 1 (CW). */
    get direction() {
      if (Math.abs(this._angularVelocity) < this._physics.STOP_THRESHOLD) {
        return 0;
      }
      return this._angularVelocity > 0 ? 1 : -1;
    }

    /**
     * Advances subtle idle rotation and mechanical glow animation (used outside PLAYING).
     * @param {number} dt - Delta time in seconds.
     * @param {number} [speedMultiplier=1] - Optional level speed multiplier.
     */
    update(dt, speedMultiplier = 1) {
      if (dt <= 0) {
        return;
      }
      this._idleTime += dt;
      this._activeInputDir = 0;
      this._angularVelocity = 0;
      this._isDraggingCrank = false;
      this._lastPointerAngle = null;
      this._rotationAngle =
        (this._rotationAngle + this._anim.idleRotationSpeed * speedMultiplier * dt) % (Math.PI * 2);
    }

    /**
     * Updates crank input, external wind torque, rotational acceleration, momentum, and friction.
     * @param {number} dt - Delta time in seconds.
     * @param {object} inputData
     * @param {number} [inputData.keyboardDir=0] - -1, 0, or +1 from keyboard input.
     * @param {object} [inputData.mouse] - Mouse state from InputManager.
     * @param {number} [inputData.externalTorque=0] - External rotational acceleration (e.g. wind).
     */
    updatePhysics(dt, inputData = {}) {
      if (dt <= 0) {
        return;
      }

      this._idleTime += dt;

      const keyboardDir = inputData.keyboardDir || 0;
      const mouse = inputData.mouse || null;
      const externalTorque = inputData.externalTorque || 0;
      let mouseTorque = 0;

      if (mouse && mouse.isDown) {
        const pointerAngle = Math.atan2(mouse.y - this._pos.y, mouse.x - this._pos.x);

        if (!this._isDraggingCrank || mouse.justPressed || this._lastPointerAngle === null) {
          this._isDraggingCrank = true;
          this._lastPointerAngle = pointerAngle;
        } else {
          let dAngle = pointerAngle - this._lastPointerAngle;
          if (dAngle > Math.PI) {
            dAngle -= Math.PI * 2;
          } else if (dAngle < -Math.PI) {
            dAngle += Math.PI * 2;
          }

          const maxStep = this._physics.MAX_MOUSE_ANGULAR_STEP;
          const clampedStep = Math.max(-maxStep, Math.min(maxStep, dAngle));
          mouseTorque = (clampedStep / dt) * this._physics.MOUSE_TORQUE_GAIN;
          this._lastPointerAngle = pointerAngle;
        }
      } else {
        this._isDraggingCrank = false;
        this._lastPointerAngle = null;
      }

      const maxAccel = this._physics.ACCELERATION;
      const keyboardAccel = keyboardDir * maxAccel;
      const clampedMouseAccel = Math.max(-maxAccel * 1.5, Math.min(maxAccel * 1.5, mouseTorque));
      const playerAccel = keyboardAccel + clampedMouseAccel;
      const totalAccel = playerAccel + externalTorque;

      this._activeInputDir = playerAccel !== 0 ? Math.sign(playerAccel) : 0;

      // Apply smooth rotational acceleration
      this._angularVelocity += totalAccel * dt;

      // Apply framerate-independent friction damping
      this._angularVelocity *= Math.exp(-this._physics.FRICTION * dt);

      // Apply gentle linear drag when coasting so the bobbin settles cleanly
      if (totalAccel === 0 && this._angularVelocity !== 0) {
        const drag = this._physics.LINEAR_DRAG * dt;
        if (Math.abs(this._angularVelocity) <= drag) {
          this._angularVelocity = 0;
        } else {
          this._angularVelocity -= Math.sign(this._angularVelocity) * drag;
        }
      }

      if (Math.abs(this._angularVelocity) < this._physics.STOP_THRESHOLD && totalAccel === 0) {
        this._angularVelocity = 0;
      }

      // Clamp to realistic maximum angular speed
      const maxSpeed = this._physics.MAX_ANGULAR_SPEED;
      this._angularVelocity = Math.max(-maxSpeed, Math.min(maxSpeed, this._angularVelocity));

      this._rotationAngle = (this._rotationAngle + this._angularVelocity * dt) % (Math.PI * 2);
    }

    /**
     * Resets rotation, velocity, and drag state cleanly.
     */
    reset() {
      this._rotationAngle = 0;
      this._angularVelocity = 0;
      this._idleTime = 0;
      this._activeInputDir = 0;
      this._isDraggingCrank = false;
      this._lastPointerAngle = null;
    }

    /**
     * Draws the complete mechanical bobbin and its bearing mounts on the workbench.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const cx = this._pos.x;
      const bobOffset = Math.sin(this._idleTime * this._anim.idleBobSpeed) * this._anim.idleBobAmplitude;
      const cy = this._pos.y + bobOffset;
      const pedestalY = this._pos.pedestalTopY;

      const halfSpool = this._dim.spoolWidth / 2;
      const leftFlangeX = cx - halfSpool;
      const rightFlangeX = cx + halfSpool;

      ctx.save();

      this._drawPedestalShadow(ctx, cx, pedestalY);
      this._drawBearingStanchions(ctx, leftFlangeX, rightFlangeX, cy, pedestalY);
      this._drawAmbientCoreGlow(ctx, cx, cy);

      // Left (rear) circular flange
      this._drawCircularFlange(ctx, leftFlangeX, cy, false);

      // Central cylindrical spool body & wound thread layers
      this._drawSpoolBodyAndThreads(ctx, leftFlangeX, rightFlangeX, cy);

      // Right (front) circular flange with rotating spokes & metallic bevel
      this._drawCircularFlange(ctx, rightFlangeX, cy, true);

      // Central machined steel axle passing through both flanges and bearings
      this._drawCentralAxle(ctx, leftFlangeX, rightFlangeX, cy);

      // Interactive crank arm & directional motion arc on right side
      this._drawMotionFeedbackArc(ctx, rightFlangeX + this._dim.flangeThickness, cy);
      this._drawCrankHandle(ctx, rightFlangeX + this._dim.flangeThickness, cy);

      ctx.restore();
    }

    /** @private */
    _drawPedestalShadow(ctx, cx, pedestalY) {
      ctx.save();
      const grad = ctx.createRadialGradient(cx, pedestalY - 2, 12, cx, pedestalY - 2, 108);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, pedestalY - 2, 108, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /** @private */
    _drawAmbientCoreGlow(ctx, cx, cy) {
      const speedBoost = this.normalizedSpeed * 0.45;
      const pulse = 0.75 + Math.sin(this._idleTime * this._anim.glowPulseSpeed) * 0.25 + speedBoost;
      const radius = this._dim.flangeRadius * (1.45 + this.normalizedSpeed * 0.25);

      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
      grad.addColorStop(0, this._colors.GLOW);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = Math.min(1, pulse);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /** @private */
    _drawBearingStanchions(ctx, leftFlangeX, rightFlangeX, cy, pedestalY) {
      const offsetOut = this._dim.flangeThickness + 14;
      const positions = [leftFlangeX - offsetOut, rightFlangeX + offsetOut];

      for (let i = 0; i < positions.length; i++) {
        const sx = positions[i];
        const legTopY = cy;
        const legHeight = pedestalY - legTopY;

        // Steel support pillar
        const pillarGrad = ctx.createLinearGradient(sx - 9, 0, sx + 9, 0);
        pillarGrad.addColorStop(0, this._colors.STEEL_SHADOW);
        pillarGrad.addColorStop(0.45, this._colors.STEEL_MID);
        pillarGrad.addColorStop(1, this._colors.STEEL_SHADOW);

        ctx.fillStyle = pillarGrad;
        ctx.beginPath();
        ctx.moveTo(sx - 8, legTopY);
        ctx.lineTo(sx + 8, legTopY);
        ctx.lineTo(sx + 13, pedestalY);
        ctx.lineTo(sx - 13, pedestalY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#14171d';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Brass mounting foot on pedestal
        ctx.fillStyle = this._colors.BRASS_MID;
        ctx.fillRect(sx - 16, pedestalY - 7, 32, 7);
        ctx.strokeStyle = this._colors.BRASS_SHADOW;
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 16, pedestalY - 7, 32, 7);

        // Brass bearing housing collar around axle
        ctx.beginPath();
        ctx.arc(sx, cy, this._dim.axleRadius + 5, 0, Math.PI * 2);
        ctx.fillStyle = this._colors.BRASS_SHADOW;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = this._colors.BRASS_HIGHLIGHT;
        ctx.stroke();

        // Subtle vertical highlight on pillar
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(sx - 3, legTopY + 14, 2, Math.max(0, legHeight - 24));
      }
    }

    /** @private */
    _drawSpoolBodyAndThreads(ctx, leftX, rightX, cy) {
      const r = this._dim.spoolRadius;
      const width = rightX - leftX;
      const topY = cy - r;

      // Cylindrical metallic core base
      const coreGrad = ctx.createLinearGradient(0, topY, 0, cy + r);
      coreGrad.addColorStop(0, this._colors.COPPER_SHADOW);
      coreGrad.addColorStop(0.22, this._colors.COPPER_MID);
      coreGrad.addColorStop(0.42, this._colors.COPPER_HIGHLIGHT);
      coreGrad.addColorStop(0.75, this._colors.COPPER_MID);
      coreGrad.addColorStop(1, this._colors.COPPER_SHADOW);

      ctx.fillStyle = coreGrad;
      ctx.fillRect(leftX, topY, width, r * 2);

      // Wound thread layers (clipped to cylindrical spool bounds)
      ctx.save();
      ctx.beginPath();
      ctx.rect(leftX + 2, topY + 2, width - 4, r * 2 - 4);
      ctx.clip();

      const coils = this._dim.threadCoils;
      const coilWidth = (width - 4) / coils;

      for (let i = 0; i < coils; i++) {
        const x = leftX + 2 + i * coilWidth;

        // Individual thread strand cylindrical shading
        const strandGrad = ctx.createLinearGradient(x, 0, x + coilWidth, 0);
        strandGrad.addColorStop(0, this._colors.THREAD_SHADOW);
        strandGrad.addColorStop(0.45, this._colors.THREAD_MID);
        strandGrad.addColorStop(0.75, this._colors.THREAD_HIGHLIGHT);
        strandGrad.addColorStop(1, this._colors.THREAD_SHADOW);

        ctx.fillStyle = strandGrad;
        ctx.fillRect(x, topY + 2, coilWidth + 0.5, r * 2 - 4);

        // Subtle diagonal twist line that shifts smoothly with rotationAngle
        const phase = ((this._rotationAngle / (Math.PI * 2)) * r * 2) % (r * 0.55);
        ctx.strokeStyle = 'rgba(255, 226, 188, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let yOff = -r; yOff <= r * 2; yOff += r * 0.55) {
          const yPos = topY + yOff + phase;
          ctx.moveTo(x + 1, yPos);
          ctx.lineTo(x + coilWidth - 1, yPos + 5);
        }
        ctx.stroke();
      }

      // Cylindrical top-to-bottom lighting overlay across all thread layers
      const cylShade = ctx.createLinearGradient(0, topY, 0, cy + r);
      cylShade.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
      cylShade.addColorStop(0.24, 'rgba(255, 232, 200, 0.22)');
      cylShade.addColorStop(0.42, 'rgba(255, 255, 255, 0.08)');
      cylShade.addColorStop(0.78, 'rgba(0, 0, 0, 0.35)');
      cylShade.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
      ctx.fillStyle = cylShade;
      ctx.fillRect(leftX, topY, width, r * 2);

      // Specular metallic sheen band near upper-third of spool
      ctx.fillStyle = 'rgba(255, 236, 209, 0.18)';
      ctx.fillRect(leftX, cy - r * 0.54, width, 6);

      ctx.restore();

      // Top & bottom spool outline edges
      ctx.strokeStyle = this._colors.COPPER_SHADOW;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(leftX, topY);
      ctx.lineTo(rightX, topY);
      ctx.moveTo(leftX, cy + r);
      ctx.lineTo(rightX, cy + r);
      ctx.stroke();
    }

    /** @private */
    _drawCircularFlange(ctx, x, cy, isFront) {
      const outerR = this._dim.flangeRadius;
      const thickness = this._dim.flangeThickness;
      const perspectiveRx = outerR * 0.42;

      ctx.save();

      // Flange cylindrical rim thickness
      const rimGrad = ctx.createLinearGradient(0, cy - outerR, 0, cy + outerR);
      rimGrad.addColorStop(0, this._colors.BRASS_SHADOW);
      rimGrad.addColorStop(0.25, this._colors.BRASS_HIGHLIGHT);
      rimGrad.addColorStop(0.55, this._colors.BRASS_MID);
      rimGrad.addColorStop(1, this._colors.BRASS_SHADOW);

      const dir = isFront ? 1 : -1;
      const rimX = isFront ? x : x - thickness;

      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.ellipse(x + dir * thickness * 0.5, cy, perspectiveRx, outerR, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillRect(rimX, cy - outerR, thickness, outerR * 2);

      // Outer circular/elliptical face
      const faceX = isFront ? x + thickness : x;
      const faceGrad = ctx.createRadialGradient(
        faceX - perspectiveRx * 0.25,
        cy - outerR * 0.3,
        6,
        faceX,
        cy,
        outerR
      );
      faceGrad.addColorStop(0, this._colors.COPPER_HIGHLIGHT);
      faceGrad.addColorStop(0.55, this._colors.COPPER_MID);
      faceGrad.addColorStop(1, this._colors.COPPER_SHADOW);

      ctx.beginPath();
      ctx.ellipse(faceX, cy, perspectiveRx, outerR, 0, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Polished brass beveled edge
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = this._colors.BRASS_MID;
      ctx.stroke();

      // Inner recessed ring
      ctx.beginPath();
      ctx.ellipse(faceX, cy, perspectiveRx * 0.74, outerR * 0.74, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = this._colors.BRASS_HIGHLIGHT;
      ctx.stroke();

      // Rotating mechanical spokes & brass rivets on flange face
      const spokeCount = 6;
      for (let i = 0; i < spokeCount; i++) {
        const angle = this._rotationAngle + (i * Math.PI * 2) / spokeCount;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        const rInner = outerR * 0.28;
        const rOuter = outerR * 0.66;

        ctx.strokeStyle = this._colors.BRASS_SHADOW;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(faceX + cosA * rInner * 0.42, cy + sinA * rInner);
        ctx.lineTo(faceX + cosA * rOuter * 0.42, cy + sinA * rOuter);
        ctx.stroke();

        // Brass rivet near rim
        const rivetX = faceX + cosA * (perspectiveRx * 0.84);
        const rivetY = cy + sinA * (outerR * 0.84);
        ctx.beginPath();
        ctx.arc(rivetX, rivetY, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = this._colors.BRASS_HIGHLIGHT;
        ctx.fill();
      }

      // Inner steel hub collar
      ctx.beginPath();
      ctx.ellipse(faceX, cy, perspectiveRx * 0.34, outerR * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = this._colors.STEEL_DARK || '#252a33';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = this._colors.STEEL_HIGHLIGHT;
      ctx.stroke();

      ctx.restore();
    }

    /** @private */
    _drawCentralAxle(ctx, leftFlangeX, rightFlangeX, cy) {
      const r = this._dim.axleRadius;
      const overhang = this._dim.axleOverhang;
      const startX = leftFlangeX - overhang;
      const endX = rightFlangeX + this._dim.flangeThickness + overhang;
      const totalWidth = endX - startX;

      ctx.save();

      // Machined steel shaft gradient
      const shaftGrad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      shaftGrad.addColorStop(0, this._colors.STEEL_SHADOW);
      shaftGrad.addColorStop(0.28, this._colors.STEEL_HIGHLIGHT);
      shaftGrad.addColorStop(0.55, this._colors.STEEL_MID);
      shaftGrad.addColorStop(1, this._colors.STEEL_SHADOW);

      // Left & right protruding axle ends (drawn cleanly outside/across flanges)
      const leftEndWidth = leftFlangeX - startX;
      ctx.fillStyle = shaftGrad;
      ctx.fillRect(startX, cy - r, leftEndWidth, r * 2);
      ctx.strokeStyle = '#14171d';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(startX, cy - r, leftEndWidth, r * 2);

      const rightStart = rightFlangeX + this._dim.flangeThickness;
      const rightEndWidth = endX - rightStart;
      ctx.fillStyle = shaftGrad;
      ctx.fillRect(rightStart, cy - r, rightEndWidth, r * 2);
      ctx.strokeRect(rightStart, cy - r, rightEndWidth, r * 2);

      // Chamfered brass end-caps on both axle tips
      const capWidth = 8;
      ctx.fillStyle = this._colors.BRASS_MID;
      ctx.fillRect(startX - capWidth, cy - r * 0.78, capWidth, r * 1.56);
      ctx.strokeStyle = this._colors.BRASS_HIGHLIGHT;
      ctx.strokeRect(startX - capWidth, cy - r * 0.78, capWidth, r * 1.56);

      ctx.fillRect(endX, cy - r * 0.78, capWidth, r * 1.56);
      ctx.strokeRect(endX, cy - r * 0.78, capWidth, r * 1.56);

      // Rotating keyway notch on right axle tip to reinforce rotation
      const notchY = cy + Math.sin(this._rotationAngle) * (r * 0.45);
      ctx.fillStyle = this._colors.STEEL_SHADOW;
      ctx.fillRect(rightStart + 6, notchY - 1.5, Math.max(8, totalWidth * 0.04), 3);

      ctx.restore();
    }

    /** @private */
    _drawMotionFeedbackArc(ctx, faceX, cy) {
      const speedNorm = this.normalizedSpeed;
      if (speedNorm < 0.03) {
        return;
      }

      const dir = this.direction;
      if (dir === 0) {
        return;
      }

      const arcRadius = this._dim.flangeRadius + 14;
      const sweep = (0.35 + speedNorm * 0.95) * dir;
      const startAngle = this._rotationAngle - sweep;
      const endAngle = this._rotationAngle;

      ctx.save();
      ctx.beginPath();
      ctx.arc(faceX, cy, arcRadius, startAngle, endAngle, dir < 0);
      ctx.strokeStyle = `rgba(243, 170, 110, ${0.25 + speedNorm * 0.55})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Arrowhead at leading tip of motion arc
      const tipX = faceX + Math.cos(endAngle) * arcRadius;
      const tipY = cy + Math.sin(endAngle) * arcRadius;
      const tangent = endAngle + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);

      ctx.fillStyle = this._colors.COPPER_HIGHLIGHT;
      ctx.beginPath();
      ctx.moveTo(tipX + Math.cos(tangent) * 6, tipY + Math.sin(tangent) * 6);
      ctx.lineTo(tipX + Math.cos(tangent + 2.4) * 5, tipY + Math.sin(tangent + 2.4) * 5);
      ctx.lineTo(tipX + Math.cos(tangent - 2.4) * 5, tipY + Math.sin(tangent - 2.4) * 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /** @private */
    _drawCrankHandle(ctx, faceX, cy) {
      const armLen = this._physics.CRANK_ARM_LENGTH;
      const handleR = this._physics.CRANK_HANDLE_RADIUS;
      const pivotX = faceX + this._dim.axleOverhang + 2;
      const handleX = pivotX + Math.cos(this._rotationAngle) * armLen * 0.55;
      const handleY = cy + Math.sin(this._rotationAngle) * armLen;

      ctx.save();

      // Steel crank arm
      ctx.beginPath();
      ctx.moveTo(pivotX, cy);
      ctx.lineTo(handleX, handleY);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.strokeStyle = this._colors.STEEL_SHADOW;
      ctx.stroke();

      ctx.lineWidth = 4;
      ctx.strokeStyle = this._colors.STEEL_HIGHLIGHT;
      ctx.stroke();

      // Pivot collar
      ctx.beginPath();
      ctx.arc(pivotX, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = this._colors.BRASS_MID;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = this._colors.BRASS_HIGHLIGHT;
      ctx.stroke();

      // Copper/brass crank grip knob (highlights when driven, dragged, or carrying momentum)
      const speedNorm = this.normalizedSpeed;
      const isActive = this._isDraggingCrank || this._activeInputDir !== 0;
      if (isActive || speedNorm > 0.2) {
        ctx.shadowColor = this._colors.COPPER_HIGHLIGHT;
        ctx.shadowBlur = isActive ? 14 : 6 + speedNorm * 10;
      }

      const knobGrad = ctx.createRadialGradient(
        handleX - 2,
        handleY - 2,
        1,
        handleX,
        handleY,
        handleR
      );
      knobGrad.addColorStop(0, this._colors.COPPER_HIGHLIGHT);
      knobGrad.addColorStop(0.6, this._colors.COPPER_MID);
      knobGrad.addColorStop(1, this._colors.COPPER_SHADOW);

      ctx.beginPath();
      ctx.arc(handleX, handleY, handleR, 0, Math.PI * 2);
      ctx.fillStyle = knobGrad;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = isActive ? this._colors.BRASS_HIGHLIGHT : this._colors.BRASS_MID;
      ctx.stroke();

      ctx.restore();
    }
  }

  ns.Bobbin = Bobbin;
})(window.KineticBobbin = window.KineticBobbin || {});
