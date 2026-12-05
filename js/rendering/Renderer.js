(function (ns) {
  'use strict';

  /**
   * Renders the dark mechanical workshop background, lighting,
   * animated gears, pipes, workbench, and ambient dust motes via Canvas 2D.
   */
  class Renderer {
    /**
     * @param {ns.CanvasManager} canvasManager
     * @param {object} config - Shared CONFIG object.
     */
    constructor(canvasManager, config) {
      this._cm = canvasManager;
      this._config = config;
      this._palette = config.PALETTE;
      this._dustMotes = this._createDustMotes(config.WORKSHOP.DUST_MOTE_COUNT);
      this._steamPuffs = this._createSteamPuffs(10);
      this._gearTime = 0;
      this._displayedSpoolRatio = 1;
    }

    /**
     * Updates ambient visual animations (dust motes, steam puffs, gears, etc.).
     * @param {number} dt - Delta time in seconds.
     * @param {number} [speedMultiplier=1] - Optional gear speed multiplier.
     */
    update(dt, speedMultiplier = 1) {
      const w = this._cm.width;
      const h = this._cm.height;
      this._gearTime += dt * speedMultiplier;

      for (let i = 0; i < this._dustMotes.length; i++) {
        const mote = this._dustMotes[i];
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;

        if (mote.x < 0) mote.x = w;
        if (mote.x > w) mote.x = 0;
        if (mote.y < 0) mote.y = h;
        if (mote.y > h) mote.y = 0;
      }

      for (let i = 0; i < this._steamPuffs.length; i++) {
        const puff = this._steamPuffs[i];
        puff.life += dt;
        if (puff.life >= puff.maxLife) {
          puff.life = 0;
          puff.y = puff.originY;
          puff.x = puff.originX + (Math.random() - 0.5) * 8;
        } else {
          puff.y -= puff.vy * dt;
          puff.x += Math.sin(puff.life * 3 + i) * 6 * dt;
        }
      }
    }

    /**
     * Draws a full frame of the workshop environment.
     * @param {number} elapsedTime - Total elapsed seconds.
     * @param {ns.GameState} gameState - Current game state instance.
     * @param {object} [levelData] - Active level configuration.
     * @param {number} [totalLevels=5] - Total configured levels.
     * @param {ns.Bobbin} [bobbin=null] - Central bobbin instance.
     * @param {ns.SeamPatternSystem} [seamPattern=null] - Active seam pattern tracker.
     * @param {ns.ThreadSystem} [threadSystem=null] - Active thread & spool resource tracker.
     * @param {ns.WindSystem} [windSystem=null] - Active workshop wind system.
     * @param {ns.MirrorSystem} [mirrorSystem=null] - Active mirror & switch routing system.
     * @param {ns.TutorialSystem} [tutorialSystem=null] - Level 1 guided tutorial system.
     * @param {number|null} [pressureTimeRemaining=null] - High-pressure countdown seconds.
     * @param {number} [levelIntroTimer=0] - Remaining seconds for level intro banner.
     * @param {ns.EffectsSystem} [effectsSystem=null] - Active particle & shake effects system.
     */
    render(
      elapsedTime,
      gameState,
      levelData,
      totalLevels = 5,
      bobbin = null,
      seamPattern = null,
      threadSystem = null,
      windSystem = null,
      mirrorSystem = null,
      tutorialSystem = null,
      pressureTimeRemaining = null,
      levelIntroTimer = 0,
      effectsSystem = null
    ) {
      this._cm.clear();
      const ctx = this._cm.context;
      const w = this._cm.width;
      const h = this._cm.height;

      const theme = (levelData && levelData.visualTheme) || null;
      const shake = effectsSystem ? effectsSystem.getShakeOffset() : { x: 0, y: 0 };

      ctx.save();
      if (shake.x !== 0 || shake.y !== 0) {
        ctx.translate(shake.x, shake.y);
      }

      this._drawBackground(ctx, w, h, theme);
      this._drawWallPanelsAndGrid(ctx, w, h, theme, levelData);
      this._drawPipes(ctx, w, h, this._gearTime, levelData);
      this._drawGears(ctx, this._gearTime);
      this._drawSteamPuffs(ctx, theme);
      this._drawWorkbench(ctx, w, h);
      this._drawMirrorSystem(ctx, elapsedTime, gameState, mirrorSystem);
      if (bobbin) {
        bobbin.render(ctx);
      }
      if (effectsSystem) {
        effectsSystem.renderParticles(ctx);
      }
      this._drawWindStreaks(ctx, w, h, elapsedTime, gameState, windSystem);
      this._drawOverheadLampGlow(ctx, w, h, theme);
      this._drawDustMotes(ctx, theme);
      this._drawVignette(ctx, w, h);

      ctx.restore();

      this._drawStateTelemetry(ctx, w, gameState, levelData, totalLevels);
      this._drawSpoolTelemetry(ctx, w, elapsedTime, gameState, threadSystem);
      this._drawCrankTelemetry(ctx, h, gameState, bobbin);
      this._drawWindTelemetry(ctx, w, h, elapsedTime, gameState, windSystem);
      this._drawSeamPatternTelemetry(ctx, w, h, gameState, seamPattern, mirrorSystem);
      this._drawHighPressureTelemetry(
        ctx,
        elapsedTime,
        gameState,
        levelData,
        pressureTimeRemaining,
        threadSystem
      );
      this._drawTutorialOverlay(ctx, w, h, elapsedTime, gameState, tutorialSystem, mirrorSystem);
      if (
        effectsSystem &&
        (gameState.current === this._config.STATES.PLAYING ||
          gameState.current === this._config.STATES.PAUSED)
      ) {
        effectsSystem.renderWindBanner(ctx, w, h);
      }
      this._drawLevelIntroBanner(ctx, w, gameState, levelData, totalLevels, levelIntroTimer);
    }

    /**
     * Creates initial ambient dust mote particles.
     * @param {number} count
     * @returns {Array<object>}
     * @private
     */
    _createDustMotes(count) {
      const motes = [];
      const w = this._cm.width;
      const h = this._cm.height;

      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          radius: 1 + Math.random() * 1.8,
          vx: (Math.random() - 0.5) * 14,
          vy: -6 - Math.random() * 12,
          alpha: 0.2 + Math.random() * 0.45
        });
      }
      return motes;
    }

    /**
     * Creates subtle rising steam puffs near left & right riser valves.
     * @param {number} count
     * @returns {Array<object>}
     * @private
     */
    _createSteamPuffs(count) {
      const puffs = [];
      const w = this._cm.width;
      for (let i = 0; i < count; i++) {
        const isLeft = i % 2 === 0;
        const originX = isLeft ? 88 : w - 88;
        const originY = isLeft ? 245 : 330;
        puffs.push({
          originX,
          originY,
          x: originX,
          y: originY - Math.random() * 45,
          vy: 18 + Math.random() * 14,
          life: Math.random() * 2.4,
          maxLife: 2.2 + Math.random() * 0.8,
          baseRadius: 5 + Math.random() * 6
        });
      }
      return puffs;
    }

    /** @private */
    _drawBackground(ctx, w, h, theme) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, theme ? theme.bgTop : this._palette.BG_TOP);
      grad.addColorStop(1, theme ? theme.bgBottom : this._palette.BG_BOTTOM);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    /** @private */
    _drawWallPanelsAndGrid(ctx, w, h, theme, levelData) {
      // Subtle architectural blueprint grid
      ctx.strokeStyle = this._palette.GRID_LINE;
      ctx.lineWidth = 1;
      const gridSize = 40;

      ctx.beginPath();
      for (let x = gridSize; x < w; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = gridSize; y < h; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Recessed dark steel wall paneling
      ctx.strokeStyle = theme ? theme.wallTrim : this._palette.WALL_TRIM;
      ctx.lineWidth = 2;
      const panelWidth = 320;
      for (let x = 0; x < w; x += panelWidth) {
        ctx.strokeRect(x + 12, 16, panelWidth - 24, h - 150);
        this._drawRivet(ctx, x + 24, 28, 3);
        this._drawRivet(ctx, x + panelWidth - 24, 28, 3);
      }

      // Far-edge structural steel columns for layered workshop depth
      ctx.fillStyle = 'rgba(10, 12, 16, 0.55)';
      ctx.fillRect(0, 0, 36, h - 116);
      ctx.fillRect(w - 36, 0, 36, h - 116);
      ctx.strokeStyle = theme ? theme.wallTrim : this._palette.WALL_TRIM;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(36, h - 116);
      ctx.moveTo(w - 36, 0);
      ctx.lineTo(w - 36, h - 116);
      ctx.stroke();

      // Subtle Level 5 grand clockwork pendulum silhouette in deep background
      if (levelData && levelData.id === 5) {
        const swing = Math.sin(this._gearTime * 0.7) * 0.16;
        ctx.save();
        ctx.translate(w / 2, 72);
        ctx.rotate(swing);
        ctx.strokeStyle = 'rgba(212, 166, 86, 0.1)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 290);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 290, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 166, 86, 0.08)';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    /** @private */
    _drawPipes(ctx, w, h, animTime, levelData) {
      // Horizontal copper steam conduit near ceiling
      this._drawPipeSegment(ctx, 0, 72, w, 72, 14, this._palette.COPPER_DARK, this._palette.COPPER_MID);
      // Vertical left & right risers
      this._drawPipeSegment(ctx, 88, 72, 88, h - 110, 12, this._palette.STEEL_DARK, this._palette.STEEL_LIGHT);
      this._drawPipeSegment(ctx, w - 88, 72, w - 88, h - 110, 12, this._palette.STEEL_DARK, this._palette.STEEL_LIGHT);

      // Animated overhead drive cable / shuttle marker along top conduit
      const shuttleX = 120 + (((animTime * 48) % (w - 240) + (w - 240)) % (w - 240));
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fillRect(shuttleX - 6, 69, 12, 6);

      // Pipe joints / flanges
      const flangeXs = [88, 360, 640, 920, w - 88];
      for (let i = 0; i < flangeXs.length; i++) {
        this._drawFlange(ctx, flangeXs[i], 72, 10, 24);
      }

      // Pressure gauge on left riser with oscillating needle
      const isHighPressure = Boolean(levelData && levelData.highPressure && levelData.highPressure.enabled);
      this._drawPressureGauge(ctx, 88, 290, 22, animTime, isHighPressure);

      // Secondary steam valve wheel on right riser
      this._drawValveWheel(ctx, w - 88, 345, 16, animTime * 0.45);
    }

    /** @private */
    _drawPipeSegment(ctx, x1, y1, x2, y2, thickness, baseColor, highlightColor) {
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = Math.max(2, thickness * 0.25);
      ctx.beginPath();
      ctx.moveTo(x1, y1 - thickness * 0.18);
      ctx.lineTo(x2, y2 - thickness * 0.18);
      ctx.stroke();
      ctx.restore();
    }

    /** @private */
    _drawFlange(ctx, x, y, width, height) {
      ctx.fillStyle = this._palette.BRASS_DARK;
      ctx.fillRect(x - width / 2, y - height / 2, width, height);
      ctx.strokeStyle = this._palette.BRASS_GOLD;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - width / 2, y - height / 2, width, height);
    }

    /** @private */
    _drawPressureGauge(ctx, x, y, radius, animTime = 0, isHighPressure = false) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#12151b';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isHighPressure ? this._palette.COPPER_BRIGHT : this._palette.BRASS_GOLD;
      ctx.stroke();

      // Gauge needle with subtle mechanical tremor
      const baseAngle = isHighPressure ? -0.35 : -0.7;
      const tremor = Math.sin(animTime * (isHighPressure ? 12 : 3.2)) * (isHighPressure ? 0.16 : 0.05);
      const needleAngle = baseAngle + tremor;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(needleAngle) * radius * 0.68, y + Math.sin(needleAngle) * radius * 0.68);
      ctx.strokeStyle = this._palette.COPPER_BRIGHT;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fill();
      ctx.restore();
    }

    /** @private */
    _drawValveWheel(ctx, x, y, radius, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = this._palette.COPPER_MID;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-radius, 0);
      ctx.lineTo(radius, 0);
      ctx.moveTo(0, -radius);
      ctx.lineTo(0, radius);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fill();
      ctx.restore();
    }

    /** @private */
    _drawSteamPuffs(ctx, theme) {
      const baseAlpha = theme ? theme.steamAlpha : 0.14;
      ctx.save();
      for (let i = 0; i < this._steamPuffs.length; i++) {
        const p = this._steamPuffs[i];
        const progress = p.life / p.maxLife;
        const alpha = Math.sin(progress * Math.PI) * baseAlpha;
        if (alpha <= 0.005) {
          continue;
        }
        const radius = p.baseRadius + progress * 10;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#cfd8e3';
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /** @private */
    _drawGears(ctx, elapsedTime) {
      const gears = this._config.WORKSHOP.GEARS;
      for (let i = 0; i < gears.length; i++) {
        const g = gears[i];
        const angle = elapsedTime * g.speed;
        this._drawGear(
          ctx,
          g.x,
          g.y,
          g.radius,
          g.teeth,
          angle,
          this._palette[g.color],
          this._palette[g.innerColor]
        );
      }
    }

    /** @private */
    _drawGear(ctx, x, y, radius, teeth, angle, rimColor, innerColor) {
      const outerRadius = radius;
      const rootRadius = radius * 0.82;
      const holeRadius = radius * 0.24;
      const step = (Math.PI * 2) / teeth;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Gear teeth & rim
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.22;
        const a2 = a0 + step * 0.48;
        const a3 = a0 + step * 0.7;

        if (i === 0) {
          ctx.moveTo(Math.cos(a0) * rootRadius, Math.sin(a0) * rootRadius);
        } else {
          ctx.lineTo(Math.cos(a0) * rootRadius, Math.sin(a0) * rootRadius);
        }
        ctx.lineTo(Math.cos(a1) * outerRadius, Math.sin(a1) * outerRadius);
        ctx.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
        ctx.lineTo(Math.cos(a3) * rootRadius, Math.sin(a3) * rootRadius);
      }
      ctx.closePath();

      ctx.fillStyle = innerColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = rimColor;
      ctx.stroke();

      // Inner structural ring
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Four spokes
      ctx.beginPath();
      for (let s = 0; s < 4; s++) {
        const sa = (s * Math.PI) / 2;
        ctx.moveTo(Math.cos(sa) * holeRadius, Math.sin(sa) * holeRadius);
        ctx.lineTo(Math.cos(sa) * (radius * 0.56), Math.sin(sa) * (radius * 0.56));
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = rimColor;
      ctx.stroke();

      // Center axle hub
      ctx.beginPath();
      ctx.arc(0, 0, holeRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#0f1217';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = rimColor;
      ctx.stroke();

      ctx.restore();
    }

    /** @private */
    _drawWorkbench(ctx, w, h) {
      const benchY = h - 116;

      // Workbench surface
      ctx.fillStyle = this._palette.WORKBENCH_TOP;
      ctx.fillRect(0, benchY, w, 16);

      // Copper edge trim
      ctx.fillStyle = this._palette.COPPER_DARK;
      ctx.fillRect(0, benchY, w, 3);

      // Workbench base
      ctx.fillStyle = this._palette.WORKBENCH_BODY;
      ctx.fillRect(0, benchY + 16, w, h - (benchY + 16));

      // Central kinetic bobbin pedestal
      const cx = w / 2;
      const py = benchY;

      ctx.fillStyle = this._palette.STEEL_DARK;
      ctx.fillRect(cx - 130, py - 14, 260, 14);
      ctx.strokeStyle = this._palette.BRASS_GOLD;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 130, py - 14, 260, 14);
    }

    /** @private */
    _drawOverheadLampGlow(ctx, w, h, theme) {
      const cx = w / 2;
      const grad = ctx.createRadialGradient(cx, 60, 20, cx, h * 0.48, w * 0.54);
      grad.addColorStop(0, theme ? theme.lampColor : this._palette.AMBER_LAMP);
      grad.addColorStop(0.5, theme ? theme.warmGlow : this._palette.WARM_GLOW);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    /** @private */
    _drawDustMotes(ctx, theme) {
      ctx.fillStyle = theme ? theme.moteColor : this._palette.DUST_MOTE;
      for (let i = 0; i < this._dustMotes.length; i++) {
        const m = this._dustMotes[i];
        ctx.globalAlpha = m.alpha;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /** @private */
    _drawVignette(ctx, w, h) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, w * 0.72);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    /** @private */
    _drawRivet(ctx, x, y, r) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = this._palette.BRASS_DARK;
      ctx.fill();
    }

    /** @private */
    _drawStateTelemetry(ctx, w, gameState, levelData, totalLevels) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (gameState.current !== PLAYING && gameState.current !== PAUSED) {
        return;
      }

      const levelLabel = levelData
        ? `LEVEL ${levelData.id}/${totalLevels}: ${levelData.name.toUpperCase()}`
        : `STATE: ${gameState.current}`;

      ctx.save();
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(242, 235, 225, 0.78)';
      ctx.textAlign = 'left';
      ctx.fillText(levelLabel, 24, 34);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(212, 166, 86, 0.82)';
      ctx.fillText(
        gameState.current === PAUSED ? 'PAUSED // PRESS ESC TO RESUME' : 'PRESS ESC TO PAUSE',
        w - 24,
        34
      );
      ctx.restore();
    }

    /** @private */
    _drawSpoolTelemetry(ctx, w, elapsedTime, gameState, threadSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!threadSystem || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const panelW = 244;
      const panelH = 40;
      const panelX = (w - panelW) / 2;
      const panelY = 14;

      const remaining = Math.ceil(threadSystem.spoolRemaining);
      const capacity = Math.round(threadSystem.spoolCapacity);
      const targetRatio = threadSystem.normalizedSpool;
      this._displayedSpoolRatio += (targetRatio - this._displayedSpoolRatio) * 0.22;
      const ratio = Math.max(0, Math.min(1, this._displayedSpoolRatio));
      const isConsuming = this._displayedSpoolRatio - targetRatio > 0.004;
      const isLow = threadSystem.isLowSpool;
      const isEmpty = threadSystem.isSpoolExhausted;
      const lowPulse = isLow ? 0.5 + Math.sin(elapsedTime * 8) * 0.5 : 0;

      ctx.save();

      if (isLow) {
        ctx.shadowColor = `rgba(227, 118, 68, ${0.25 + lowPulse * 0.35})`;
        ctx.shadowBlur = 10;
      }

      ctx.fillStyle = 'rgba(17, 20, 26, 0.88)';
      ctx.fillRect(panelX, panelY, panelW, panelH);

      if (isEmpty) {
        ctx.strokeStyle = 'rgba(220, 82, 68, 0.85)';
      } else if (isLow) {
        ctx.strokeStyle = `rgba(227, 118, 68, ${0.45 + lowPulse * 0.45})`;
      } else if (isConsuming) {
        ctx.strokeStyle = 'rgba(243, 170, 110, 0.6)';
      } else {
        ctx.strokeStyle = 'rgba(212, 166, 86, 0.35)';
      }
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Header
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isEmpty
        ? '#e05a47'
        : isLow
          ? '#f09454'
          : this._palette.BRASS_GOLD;
      ctx.fillText(isEmpty ? 'SPOOL: EMPTY' : isLow ? 'SPOOL: LOW' : 'SPOOL SUPPLY', panelX + 12, panelY + 17);

      ctx.textAlign = 'right';
      ctx.fillStyle = isEmpty ? '#e05a47' : 'rgba(242, 235, 225, 0.88)';
      ctx.fillText(`${remaining}/${capacity}`, panelX + panelW - 12, panelY + 17);

      // Spool bar
      const barX = panelX + 12;
      const barY = panelY + 24;
      const barW = panelW - 24;
      const barH = 7;

      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#2d333d';
      ctx.strokeRect(barX, barY, barW, barH);

      if (ratio > 0.005) {
        const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        if (isLow) {
          fillGrad.addColorStop(0, '#9e3b28');
          fillGrad.addColorStop(1, '#e38047');
        } else {
          fillGrad.addColorStop(0, this._palette.COPPER_MID);
          fillGrad.addColorStop(1, this._palette.BRASS_GOLD);
        }
        ctx.fillStyle = fillGrad;
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * ratio, barH - 2);
      }

      ctx.restore();
    }

    /** @private */
    _drawCrankTelemetry(ctx, h, gameState, bobbin) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!bobbin || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const panelX = 24;
      const panelY = h - 88;
      const panelW = 244;
      const panelH = 64;

      const speedNorm = bobbin.normalizedSpeed;
      const dir = bobbin.direction;
      const rpm = Math.round((Math.abs(bobbin.angularVelocity) / (Math.PI * 2)) * 60);
      const dirLabel = dir > 0 ? 'CW  ►' : dir < 0 ? '◄  CCW' : 'IDLE';

      ctx.save();

      // Dark brushed metal panel
      ctx.fillStyle = 'rgba(17, 20, 26, 0.88)';
      ctx.fillRect(panelX, panelY, panelW, panelH);
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Direction & RPM header
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = dir !== 0 ? this._palette.COPPER_BRIGHT : this._palette.STEEL_LIGHT;
      ctx.fillText(`CRANK: ${dirLabel}`, panelX + 12, panelY + 20);

      ctx.textAlign = 'right';
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fillText(`${rpm} RPM`, panelX + panelW - 12, panelY + 20);

      // Speed meter track
      const barX = panelX + 12;
      const barY = panelY + 29;
      const barW = panelW - 24;
      const barH = 8;

      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#2d333d';
      ctx.strokeRect(barX, barY, barW, barH);

      if (speedNorm > 0.005) {
        const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        fillGrad.addColorStop(0, this._palette.COPPER_MID);
        fillGrad.addColorStop(0.65, this._palette.COPPER_BRIGHT);
        fillGrad.addColorStop(1, this._palette.BRASS_GOLD);
        ctx.fillStyle = fillGrad;
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * speedNorm, barH - 2);
      }

      // Control hint
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(179, 171, 160, 0.75)';
      ctx.fillText('A / D  •  ◄ / ►  •  DRAG CRANK', panelX + 12, panelY + 53);

      ctx.restore();
    }

    /** @private */
    _drawSeamPatternTelemetry(ctx, w, h, gameState, seamPattern, mirrorSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!seamPattern || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const panelW = 244;
      const panelH = 64;
      const panelX = w - panelW - 24;
      const panelY = h - 88;

      const targets = seamPattern.targets;
      const completed = seamPattern.completedCount;
      const total = seamPattern.totalCount;
      const maxWinding = this._config.THREAD.MAX_WINDING || 100;
      const windingRatio = Math.max(0, Math.min(1, seamPattern.currentWinding / maxWinding));
      const pulse = seamPattern.feedbackIntensity;

      ctx.save();

      // Dark brushed metal panel
      ctx.fillStyle = 'rgba(17, 20, 26, 0.88)';
      ctx.fillRect(panelX, panelY, panelW, panelH);

      if (seamPattern.isComplete || pulse > 0) {
        ctx.strokeStyle = `rgba(243, 170, 110, ${seamPattern.isComplete ? 0.75 : 0.35 + pulse * 0.5})`;
        ctx.lineWidth = 1.5;
      } else {
        ctx.strokeStyle = 'rgba(212, 166, 86, 0.35)';
        ctx.lineWidth = 1;
      }
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Header: Pattern Name & Stitch Count
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = seamPattern.isComplete ? this._palette.BRASS_GOLD : this._palette.COPPER_BRIGHT;
      ctx.fillText(`SEAM: ${seamPattern.patternName.toUpperCase()}`, panelX + 12, panelY + 20);

      ctx.textAlign = 'right';
      ctx.fillStyle = seamPattern.isComplete ? this._palette.BRASS_GOLD : this._palette.STEEL_LIGHT;
      ctx.fillText(
        seamPattern.isComplete ? 'COMPLETE' : `${completed}/${total}`,
        panelX + panelW - 12,
        panelY + 20
      );

      // Thread winding progress track
      const barX = panelX + 12;
      const barY = panelY + 31;
      const barW = panelW - 24;
      const barH = 6;

      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#2d333d';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      if (windingRatio > 0.005) {
        const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        fillGrad.addColorStop(0, this._palette.COPPER_MID);
        fillGrad.addColorStop(1, this._palette.BRASS_GOLD);
        ctx.fillStyle = fillGrad;
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * windingRatio, barH - 2);
      }

      // Stitch target checkpoint nodes along track
      for (let i = 0; i < targets.length; i++) {
        const ratio = Math.max(0, Math.min(1, targets[i] / maxWinding));
        const nodeX = barX + ratio * barW;
        const nodeY = barY + barH / 2;
        const isDone = i < completed;
        const isNext = i === completed && !seamPattern.isComplete;

        ctx.beginPath();
        ctx.arc(nodeX, nodeY, isNext ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = isDone
          ? this._palette.BRASS_GOLD
          : isNext
            ? this._palette.COPPER_BRIGHT
            : '#171b22';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isDone ? '#fff0cf' : this._palette.BRASS_GOLD;
        ctx.stroke();
      }

      // Footer feedback text
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      if (seamPattern.isComplete) {
        ctx.fillStyle = this._palette.BRASS_GOLD;
        ctx.fillText('PATTERN LOCKED // SEAM COMPLETE', panelX + 12, panelY + 53);
      } else if (!seamPattern.isPathAligned) {
        const count = mirrorSystem ? mirrorSystem.mirrors.length : 3;
        ctx.fillStyle = '#e08b55';
        ctx.fillText(
          count > 1 ? `ALIGN MIRRORS [1-${count}] TO STITCH` : 'ALIGN MIRROR [1] TO STITCH',
          panelX + 12,
          panelY + 53
        );
      } else if (pulse > 0.15) {
        ctx.fillStyle = this._palette.COPPER_BRIGHT;
        ctx.fillText('STITCH LOCKED!', panelX + 12, panelY + 53);
      } else {
        ctx.fillStyle = 'rgba(179, 171, 160, 0.75)';
        ctx.fillText(`NEXT TARGET: ${seamPattern.nextTarget}% WINDING`, panelX + 12, panelY + 53);
      }

      ctx.restore();
    }

    /** @private */
    _drawMirrorSystem(ctx, elapsedTime, gameState, mirrorSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!mirrorSystem || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const path = mirrorSystem.threadPath;
      const isAligned = mirrorSystem.isAligned;
      const mirrors = mirrorSystem.mirrors;
      const receiver = mirrorSystem.receiver;
      const mirrorCfg = this._config.MIRRORS;

      ctx.save();

      // 1. Redirected thread beam path
      if (path && path.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) {
          ctx.lineTo(path[i].x, path[i].y);
        }
        ctx.strokeStyle = isAligned ? 'rgba(242, 207, 131, 0.35)' : 'rgba(227, 145, 79, 0.2)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.strokeStyle = isAligned ? this._palette.BRASS_GOLD : this._palette.COPPER_MID;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Target seam loom receiver
      if (receiver) {
        const r = mirrorCfg.RECEIVER_RADIUS;
        const pulse = 0.5 + Math.sin(elapsedTime * 4) * 0.5;

        ctx.save();
        ctx.beginPath();
        ctx.arc(receiver.x, receiver.y, r + 5, 0, Math.PI * 2);
        ctx.fillStyle = isAligned
          ? 'rgba(212, 166, 86, 0.22)'
          : `rgba(227, 145, 79, ${0.08 + pulse * 0.1})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(receiver.x, receiver.y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#151920';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = isAligned ? this._palette.BRASS_GOLD : this._palette.COPPER_MID;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(receiver.x, receiver.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = isAligned ? '#fff0cf' : this._palette.COPPER_DARK;
        ctx.fill();

        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isAligned ? this._palette.BRASS_GOLD : 'rgba(179, 171, 160, 0.8)';
        ctx.fillText(isAligned ? 'LOOM LOCKED' : 'LOOM TARGET', receiver.x, receiver.y - r - 8);
        ctx.restore();
      }

      // 3. Rotating mirror panels & switches
      const halfLen = mirrorCfg.MIRROR_HALF_LENGTH;
      const switchR = mirrorCfg.SWITCH_RADIUS;

      for (let i = 0; i < mirrors.length; i++) {
        const m = mirrors[i];
        const angleDeg = m.step * 45;

        // Mounting bracket backplate
        ctx.beginPath();
        ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
        ctx.fillStyle = this._palette.STEEL_DARK;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = this._palette.BRASS_DARK;
        ctx.stroke();

        // Rotating mirror bar
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.displayAngle);

        // Brass backing
        ctx.fillStyle = this._palette.BRASS_MID;
        ctx.fillRect(-halfLen, -5, halfLen * 2, 10);
        ctx.strokeStyle = this._palette.BRASS_DARK;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-halfLen, -5, halfLen * 2, 10);

        // Reflective silvered steel face
        ctx.fillStyle = '#dce4ee';
        ctx.fillRect(-halfLen + 2, -2, halfLen * 2 - 4, 4);
        ctx.restore();

        // Angle readout badge
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(242, 235, 225, 0.82)';
        ctx.fillText(`${m.id} ${angleDeg}°`, m.x, m.y - 24);

        // Switch connector stem
        ctx.strokeStyle = this._palette.STEEL_DARK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y + 10);
        ctx.lineTo(m.switchX, m.switchY - switchR);
        ctx.stroke();

        // Interactive Switch Pad
        ctx.beginPath();
        ctx.arc(m.switchX, m.switchY, switchR, 0, Math.PI * 2);
        ctx.fillStyle = m.switchPulse > 0 ? this._palette.COPPER_BRIGHT : '#1b2028';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = m.switchPulse > 0 ? '#fff0cf' : this._palette.COPPER_BRIGHT;
        ctx.stroke();

        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = m.switchPulse > 0 ? '#14100c' : this._palette.BRASS_GOLD;
        ctx.fillText(m.switchKey, m.switchX, m.switchY + 0.5);
        ctx.textBaseline = 'alphabetic';
      }

      ctx.restore();
    }

    /** @private */
    _drawHighPressureTelemetry(
      ctx,
      elapsedTime,
      gameState,
      levelData,
      pressureTimeRemaining,
      threadSystem
    ) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (
        !levelData ||
        !levelData.highPressure ||
        !levelData.highPressure.enabled ||
        pressureTimeRemaining === null ||
        (gameState.current !== PLAYING && gameState.current !== PAUSED)
      ) {
        return;
      }

      const hp = levelData.highPressure;
      const panelX = 24;
      const panelY = 60;
      const panelW = 276;
      const panelH = 64;

      const isCritical = pressureTimeRemaining <= hp.criticalThreshold;
      const isWarning = pressureTimeRemaining <= hp.warningThreshold;
      const pressureRatio = Math.max(0, Math.min(1, 1 - pressureTimeRemaining / hp.timeLimit));
      const pulse = isCritical
        ? 0.5 + Math.sin(elapsedTime * 11) * 0.5
        : isWarning
          ? 0.5 + Math.sin(elapsedTime * 6) * 0.5
          : 0;

      ctx.save();

      ctx.fillStyle = 'rgba(17, 20, 26, 0.9)';
      ctx.fillRect(panelX, panelY, panelW, panelH);

      ctx.strokeStyle = isCritical
        ? `rgba(224, 90, 71, ${0.55 + pulse * 0.45})`
        : isWarning
          ? `rgba(227, 145, 79, ${0.45 + pulse * 0.4})`
          : 'rgba(212, 166, 86, 0.4)';
      ctx.lineWidth = isCritical ? 1.8 : 1.2;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Header
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isCritical
        ? '#e05a47'
        : isWarning
          ? this._palette.COPPER_BRIGHT
          : this._palette.BRASS_GOLD;
      ctx.fillText('HIGH-PRESSURE FINALE', panelX + 12, panelY + 20);

      ctx.textAlign = 'right';
      ctx.fillStyle = isCritical ? '#ff8a78' : 'rgba(242, 235, 225, 0.9)';
      ctx.fillText(`${pressureTimeRemaining.toFixed(1)}s`, panelX + panelW - 12, panelY + 20);

      // Pressure buildup bar
      const barX = panelX + 12;
      const barY = panelY + 29;
      const barW = panelW - 24;
      const barH = 7;

      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#2d333d';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      if (pressureRatio > 0.005) {
        const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        fillGrad.addColorStop(0, this._palette.BRASS_GOLD);
        fillGrad.addColorStop(0.6, this._palette.COPPER_BRIGHT);
        fillGrad.addColorStop(1, '#e05a47');
        ctx.fillStyle = fillGrad;
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * pressureRatio, barH - 2);
      }

      // Challenge / pressure warning footer
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      if (isCritical) {
        ctx.fillStyle = '#ff8a78';
        ctx.fillText('CRITICAL PRESSURE — FINISH SEAM NOW!', panelX + 12, panelY + 53);
      } else if (isWarning) {
        ctx.fillStyle = this._palette.COPPER_BRIGHT;
        ctx.fillText('PRESSURE RISING — WATCH SPOOL & WIND!', panelX + 12, panelY + 53);
      } else if (threadSystem && threadSystem.isHighTension) {
        ctx.fillStyle = this._palette.BRASS_GOLD;
        ctx.fillText('HIGH TENSION — CONTROL MOMENTUM', panelX + 12, panelY + 53);
      } else {
        ctx.fillStyle = 'rgba(179, 171, 160, 0.8)';
        ctx.fillText('ALIGN [1-3] & WIND AGAINST GUSTS', panelX + 12, panelY + 53);
      }

      ctx.restore();
    }

    /** @private */
    _drawTutorialOverlay(ctx, w, h, elapsedTime, gameState, tutorialSystem, mirrorSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!tutorialSystem || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      if (tutorialSystem.completionBannerTimer > 0 && !tutorialSystem.isActive) {
        ctx.save();
        const bannerW = 280;
        const bannerH = 38;
        const bannerX = 24;
        const bannerY = 60;

        ctx.fillStyle = 'rgba(17, 20, 26, 0.92)';
        ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
        ctx.strokeStyle = this._palette.BRASS_GOLD;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bannerX, bannerY, bannerW, bannerH);

        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = this._palette.BRASS_GOLD;
        ctx.fillText('TUTORIAL COMPLETE // WORKSHOP READY', bannerX + 14, bannerY + 23);
        ctx.restore();
        return;
      }

      const step = tutorialSystem.currentStep;
      if (!step) {
        return;
      }

      const pulse = 0.5 + Math.sin(elapsedTime * 5) * 0.5;
      const flash = tutorialSystem.stepFlashIntensity;

      // 1. Highlight relevant control/HUD region
      this._drawTutorialHighlight(ctx, w, h, pulse, step.highlight, mirrorSystem);

      // 2. Tutorial instruction card (upper-left, clear of all HUD panels & mirrors)
      const panelX = 24;
      const panelY = 60;
      const panelW = 336;
      const panelH = 74;

      ctx.save();
      ctx.fillStyle = 'rgba(17, 20, 26, 0.92)';
      ctx.fillRect(panelX, panelY, panelW, panelH);

      ctx.strokeStyle =
        flash > 0
          ? `rgba(242, 207, 131, ${0.5 + flash * 0.5})`
          : `rgba(227, 145, 79, ${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Step title
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fillText(step.title, panelX + 12, panelY + 21);

      // Skip button
      const skip = tutorialSystem.skipButtonBounds;
      ctx.fillStyle = 'rgba(45, 51, 61, 0.85)';
      ctx.fillRect(skip.x, skip.y, skip.w, skip.h);
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(skip.x, skip.y, skip.w, skip.h);

      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(242, 235, 225, 0.88)';
      ctx.fillText('SKIP [TAB]', skip.x + skip.w / 2, skip.y + 13.5);

      // Instruction copy
      ctx.font = '500 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(242, 235, 225, 0.92)';
      ctx.fillText(step.instruction, panelX + 12, panelY + 46);

      // Subtle step hint
      ctx.font = '600 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(179, 171, 160, 0.72)';
      ctx.fillText('COMPLETE TASK TO ADVANCE AUTOMATICALLY', panelX + 12, panelY + 63);

      ctx.restore();
    }

    /** @private */
    _drawTutorialHighlight(ctx, w, h, pulse, target, mirrorSystem) {
      if (!target) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = `rgba(242, 207, 131, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);

      if (target === 'CRANK') {
        ctx.strokeRect(20, h - 92, 252, 72);
        const bobPos = this._config.BOBBIN.POSITION;
        ctx.beginPath();
        ctx.arc(bobPos.x + 125, bobPos.y, 44, 0, Math.PI * 2);
        ctx.stroke();
      } else if (target === 'MIRROR' && mirrorSystem && mirrorSystem.mirrors.length > 0) {
        const m = mirrorSystem.mirrors[0];
        ctx.beginPath();
        ctx.arc(m.x, m.y + 18, 48, 0, Math.PI * 2);
        ctx.stroke();
      } else if (target === 'SEAM') {
        ctx.strokeRect(w - 272, h - 92, 252, 72);
      } else if (target === 'SPOOL') {
        ctx.strokeRect((w - 252) / 2, 10, 252, 48);
      } else if (target === 'WIND') {
        ctx.strokeRect((w - 248) / 2, h - 92, 248, 72);
      }

      ctx.restore();
    }

    /** @private */
    _drawWindStreaks(ctx, w, h, elapsedTime, gameState, windSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!windSystem || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const norm = windSystem.normalizedStrength;
      const dir = windSystem.direction;
      if (norm < 0.05 || dir === 0) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = `rgba(212, 182, 140, ${0.06 + norm * 0.14})`;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';

      const streakCount = 8;
      for (let i = 0; i < streakCount; i++) {
        const y = 135 + i * 52;
        const speed = (260 + (i % 3) * 80) * dir * (0.6 + norm * 0.6);
        const len = 48 + norm * 65;
        const rawX = ((elapsedTime * speed + i * 190) % (w + 160) + (w + 160)) % (w + 160) - 80;

        ctx.beginPath();
        ctx.moveTo(rawX, y);
        ctx.lineTo(rawX + len * dir, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    /** @private */
    _drawWindTelemetry(ctx, w, h, elapsedTime, gameState, windSystem) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (!windSystem || (gameState.current !== PLAYING && gameState.current !== PAUSED)) {
        return;
      }

      const panelW = 240;
      const panelH = 64;
      const panelX = (w - panelW) / 2;
      const panelY = h - 88;

      const norm = windSystem.normalizedStrength;
      const dir = windSystem.direction;
      const pct = Math.round(norm * 100);
      const isLullSoon = windSystem.isLullUpcoming;
      const isGustSoon = windSystem.isGustUpcoming;
      const warnPulse = isLullSoon || isGustSoon ? 0.5 + Math.sin(elapsedTime * 8) * 0.5 : 0;

      ctx.save();

      ctx.fillStyle = 'rgba(17, 20, 26, 0.88)';
      ctx.fillRect(panelX, panelY, panelW, panelH);
      ctx.strokeStyle = isGustSoon
        ? `rgba(227, 145, 79, ${0.45 + warnPulse * 0.45})`
        : isLullSoon
          ? `rgba(212, 166, 86, ${0.45 + warnPulse * 0.4})`
          : 'rgba(212, 166, 86, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // Header: Wind Direction & Strength
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      const dirLabel = dir > 0 ? 'WIND: CW ►' : dir < 0 ? 'WIND: ◄ CCW' : 'WIND: LULL';
      ctx.fillStyle = dir !== 0 ? this._palette.COPPER_BRIGHT : this._palette.STEEL_LIGHT;
      ctx.fillText(dirLabel, panelX + 12, panelY + 20);

      ctx.textAlign = 'right';
      ctx.fillStyle = dir !== 0 ? this._palette.BRASS_GOLD : 'rgba(179, 171, 160, 0.75)';
      ctx.fillText(dir !== 0 ? `${pct}%` : 'CALM', panelX + panelW - 12, panelY + 20);

      // Center-zero bi-directional wind strength bar
      const barX = panelX + 12;
      const barY = panelY + 29;
      const barW = panelW - 24;
      const barH = 8;
      const midX = barX + barW / 2;

      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#2d333d';
      ctx.strokeRect(barX, barY, barW, barH);

      if (norm > 0.01 && dir !== 0) {
        const halfW = (barW / 2 - 2) * norm;
        ctx.fillStyle = this._palette.COPPER_BRIGHT;
        if (dir > 0) {
          ctx.fillRect(midX, barY + 1, halfW, barH - 2);
        } else {
          ctx.fillRect(midX - halfW, barY + 1, halfW, barH - 2);
        }
      }

      // Center zero marker
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fillRect(midX - 1, barY - 1, 2, barH + 2);

      // Footer: Upcoming lull / gust warning
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      if (isLullSoon) {
        ctx.fillStyle = this._palette.BRASS_GOLD;
        ctx.fillText(`LULL IN ${windSystem.phaseRemaining.toFixed(1)}s`, panelX + 12, panelY + 53);
      } else if (isGustSoon) {
        const nextArrow = windSystem.upcomingDirection > 0 ? 'CW ►' : '◄ CCW';
        ctx.fillStyle = this._palette.COPPER_BRIGHT;
        ctx.fillText(
          `GUST (${nextArrow}) IN ${windSystem.phaseRemaining.toFixed(1)}s`,
          panelX + 12,
          panelY + 53
        );
      } else {
        ctx.fillStyle = 'rgba(179, 171, 160, 0.75)';
        ctx.fillText(
          windSystem.phase === 'GUST'
            ? `GUST ACTIVE (${windSystem.phaseRemaining.toFixed(1)}s)`
            : `CALM LULL (${windSystem.phaseRemaining.toFixed(1)}s)`,
          panelX + 12,
          panelY + 53
        );
      }

      ctx.restore();
    }

    /** @private */
    _drawLevelIntroBanner(ctx, w, gameState, levelData, totalLevels, levelIntroTimer) {
      const { PLAYING, PAUSED } = this._config.STATES;
      if (
        !levelData ||
        levelIntroTimer <= 0 ||
        (gameState.current !== PLAYING && gameState.current !== PAUSED)
      ) {
        return;
      }

      const duration = 3.2;
      const elapsed = duration - levelIntroTimer;
      const fadeIn = Math.min(1, elapsed / 0.25);
      const fadeOut = Math.min(1, levelIntroTimer / 0.55);
      const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

      const bannerW = 420;
      const bannerH = 62;
      const bannerX = (w - bannerW) / 2;
      const bannerY = 64;
      const tier = levelData.difficultyTier || 'CHALLENGE';

      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.fillStyle = 'rgba(15, 18, 24, 0.92)';
      ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bannerX, bannerY, bannerW, bannerH);

      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this._palette.BRASS_GOLD;
      ctx.fillText(`LEVEL ${levelData.id} OF ${totalLevels}  •  ${tier}`, w / 2, bannerY + 17);

      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#f2ebe1';
      ctx.fillText(levelData.name.toUpperCase(), w / 2, bannerY + 36);

      ctx.font = '500 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(205, 197, 186, 0.85)';
      ctx.fillText(levelData.subtitle, w / 2, bannerY + 52);

      ctx.restore();
    }
  }

  ns.Renderer = Renderer;
})(window.KineticBobbin = window.KineticBobbin || {});
