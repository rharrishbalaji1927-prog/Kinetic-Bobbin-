(function (ns) {
  'use strict';

  const MAX_PARTICLES = 90;

  /**
   * Manages lightweight workshop particles, mirror sparks, wind phase banners,
   * and subtle screen shake for key gameplay events.
   */
  class EffectsSystem {
    constructor() {
      this._particles = [];
      this._shakeTime = 0;
      this._shakeDuration = 0;
      this._shakeIntensity = 0;

      this._windBannerTimer = 0;
      this._windBannerDuration = 1.4;
      this._windBannerText = '';
      this._windBannerIsGust = false;
    }

    /**
     * Clears all active particles, shake, and banners on reset or level transition.
     */
    reset() {
      this._particles.length = 0;
      this._shakeTime = 0;
      this._shakeDuration = 0;
      this._shakeIntensity = 0;
      this._windBannerTimer = 0;
      this._windBannerText = '';
      this._windBannerIsGust = false;
    }

    /**
     * Advances particles, wind transition banner, and screen shake decay.
     * @param {number} dt - Delta time in seconds.
     */
    update(dt) {
      if (dt <= 0) {
        return;
      }

      if (this._shakeTime > 0) {
        this._shakeTime = Math.max(0, this._shakeTime - dt);
      }

      if (this._windBannerTimer > 0) {
        this._windBannerTimer = Math.max(0, this._windBannerTimer - dt);
      }

      for (let i = this._particles.length - 1; i >= 0; i--) {
        const p = this._particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this._particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.vx *= Math.exp(-p.drag * dt);
      }
    }

    /**
     * Emits warm brass/copper particles when a stitch is completed.
     * @param {number} x
     * @param {number} y
     */
    emitStitchParticles(x, y) {
      const colors = ['#f2cf83', '#f3aa6e', '#fff0cf', '#d4a656'];
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
        const speed = 38 + Math.random() * 68;
        this._spawnParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          gravity: 55,
          drag: 2.2,
          radius: 2 + Math.random() * 2,
          maxLife: 0.45 + Math.random() * 0.25,
          color: colors[i % colors.length]
        });
      }
    }

    /**
     * Emits brief sparks when a mirror rotates or aligns with the loom receiver.
     * @param {number} x
     * @param {number} y
     * @param {boolean} [isAligned=false]
     */
    emitMirrorSparks(x, y, isAligned = false) {
      const count = isAligned ? 10 : 7;
      const colors = isAligned
        ? ['#fff0cf', '#f2cf83', '#f3aa6e']
        : ['#f3aa6e', '#dce4ee', '#d4a656'];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (isAligned ? 55 : 40) + Math.random() * 75;
        this._spawnParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 95,
          drag: 3.0,
          radius: 1.5 + Math.random() * 1.6,
          maxLife: 0.24 + Math.random() * 0.18,
          color: colors[i % colors.length]
        });
      }
    }

    /**
     * Triggers clear visual feedback when wind transitions between GUST and LULL.
     * @param {'GUST'|'LULL'} phase
     * @param {number} direction - -1 or 1
     */
    emitWindTransition(phase, direction) {
      this._windBannerTimer = this._windBannerDuration;
      this._windBannerIsGust = phase === 'GUST';

      if (phase === 'GUST') {
        const arrow = direction >= 0 ? 'CW ►' : '◄ CCW';
        this._windBannerText = `WIND GUST (${arrow})`;
      } else {
        this._windBannerText = 'WIND LULL — CALM AIR';
      }
    }

    /**
     * Triggers a lightweight decaying screen shake for important events only.
     * @param {number} intensity - Max pixel offset.
     * @param {number} duration - Duration in seconds.
     */
    triggerShake(intensity, duration) {
      this._shakeIntensity = Math.max(this._shakeIntensity, intensity);
      this._shakeDuration = Math.max(this._shakeDuration, duration);
      this._shakeTime = Math.max(this._shakeTime, duration);
    }

    /**
     * Computes current frame camera shake offset.
     * @returns {{x: number, y: number}}
     */
    getShakeOffset() {
      if (this._shakeTime <= 0 || this._shakeDuration <= 0) {
        return { x: 0, y: 0 };
      }
      const progress = this._shakeTime / this._shakeDuration;
      const mag = this._shakeIntensity * progress;
      return {
        x: (Math.random() * 2 - 1) * mag,
        y: (Math.random() * 2 - 1) * mag
      };
    }

    /**
     * Renders active particles onto the Canvas 2D context.
     * @param {CanvasRenderingContext2D} ctx
     */
    renderParticles(ctx) {
      if (this._particles.length === 0) {
        return;
      }

      ctx.save();
      for (let i = 0; i < this._particles.length; i++) {
        const p = this._particles[i];
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Renders the brief wind-phase transition indicator if active.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} w
     * @param {number} h
     */
    renderWindBanner(ctx, w, h) {
      if (this._windBannerTimer <= 0 || !this._windBannerText) {
        return;
      }

      const fadeOut = Math.min(1, this._windBannerTimer / 0.45);
      const fadeIn = Math.min(1, (this._windBannerDuration - this._windBannerTimer) / 0.15);
      const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

      const bannerW = 196;
      const bannerH = 26;
      const bannerX = (w - bannerW) / 2;
      const bannerY = h - 122;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(17, 20, 26, 0.9)';
      ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
      ctx.strokeStyle = this._windBannerIsGust
        ? 'rgba(227, 145, 79, 0.8)'
        : 'rgba(212, 166, 86, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bannerX, bannerY, bannerW, bannerH);

      ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this._windBannerIsGust ? '#f3aa6e' : '#d4a656';
      ctx.fillText(this._windBannerText, w / 2, bannerY + 16.5);
      ctx.restore();
    }

    /** @private */
    _spawnParticle(particle) {
      if (this._particles.length >= MAX_PARTICLES) {
        this._particles.shift();
      }
      this._particles.push(particle);
    }
  }

  ns.EffectsSystem = EffectsSystem;
})(window.KineticBobbin = window.KineticBobbin || {});
