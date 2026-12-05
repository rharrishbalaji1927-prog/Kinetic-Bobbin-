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
      this._colors = bobbinConfig.COLORS;

      this._rotationAngle = 0;
      this._idleTime = 0;
    }

    /**
     * Advances subtle idle rotation and mechanical glow animation (no momentum physics).
     * @param {number} dt - Delta time in seconds.
     * @param {number} [speedMultiplier=1] - Optional level speed multiplier.
     */
    update(dt, speedMultiplier = 1) {
      this._idleTime += dt;
      this._rotationAngle =
        (this._rotationAngle + this._anim.idleRotationSpeed * speedMultiplier * dt) % (Math.PI * 2);
    }

    /**
     * Resets idle animation timers.
     */
    reset() {
      this._rotationAngle = 0;
      this._idleTime = 0;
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
      const pulse = 0.75 + Math.sin(this._idleTime * this._anim.glowPulseSpeed) * 0.25;
      const radius = this._dim.flangeRadius * 1.45;

      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
      grad.addColorStop(0, this._colors.GLOW);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = pulse;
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
  }

  ns.Bobbin = Bobbin;
})(window.KineticBobbin = window.KineticBobbin || {});
