(function (ns) {
  'use strict';

  /**
   * Shared immutable configuration and constants for Kinetic Bobbin.
   */
  const CONFIG = Object.freeze({
    TITLE: 'Kinetic Bobbin',

    CANVAS: Object.freeze({
      LOGICAL_WIDTH: 1280,
      LOGICAL_HEIGHT: 720,
      ASPECT_RATIO: 16 / 9,
      MAX_DPR: 2
    }),

    LOOP: Object.freeze({
      TARGET_FPS: 60,
      MAX_DELTA_TIME: 0.05
    }),

    STATES: Object.freeze({
      MENU: 'MENU',
      PLAYING: 'PLAYING',
      PAUSED: 'PAUSED',
      WIN: 'WIN',
      LOSE: 'LOSE'
    }),

    PALETTE: Object.freeze({
      BG_TOP: '#111419',
      BG_BOTTOM: '#0a0c10',
      WALL_PANEL: '#171b22',
      WALL_TRIM: '#252b36',
      GRID_LINE: 'rgba(141, 151, 165, 0.05)',
      WORKBENCH_TOP: '#2a221c',
      WORKBENCH_BODY: '#181412',
      COPPER_BRIGHT: '#e3914f',
      COPPER_MID: '#b8682f',
      COPPER_DARK: '#6b3918',
      BRASS_GOLD: '#d4a656',
      BRASS_DARK: '#7a5c28',
      STEEL_LIGHT: '#7b8594',
      STEEL_DARK: '#2d333d',
      WARM_GLOW: 'rgba(227, 145, 79, 0.18)',
      AMBER_LAMP: 'rgba(245, 185, 98, 0.24)',
      DUST_MOTE: 'rgba(240, 204, 150, 0.35)'
    }),

    WORKSHOP: Object.freeze({
      DUST_MOTE_COUNT: 28,
      GEARS: Object.freeze([
        { x: 170, y: 165, radius: 74, teeth: 14, speed: 0.35, color: 'COPPER_MID', innerColor: 'COPPER_DARK' },
        { x: 268, y: 242, radius: 52, teeth: 10, speed: -0.49, color: 'BRASS_GOLD', innerColor: 'BRASS_DARK' },
        { x: 1110, y: 185, radius: 84, teeth: 16, speed: -0.28, color: 'STEEL_LIGHT', innerColor: 'STEEL_DARK' },
        { x: 1005, y: 278, radius: 48, teeth: 10, speed: 0.49, color: 'COPPER_BRIGHT', innerColor: 'COPPER_DARK' },
        { x: 1158, y: 315, radius: 42, teeth: 9, speed: 0.56, color: 'BRASS_GOLD', innerColor: 'BRASS_DARK' }
      ])
    })
  });

  ns.CONFIG = CONFIG;
})(window.KineticBobbin = window.KineticBobbin || {});
