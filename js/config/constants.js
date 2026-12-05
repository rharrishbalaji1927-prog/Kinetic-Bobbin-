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
    }),

    BOBBIN: Object.freeze({
      POSITION: Object.freeze({
        x: 640,
        y: 504,
        pedestalTopY: 590
      }),
      DIMENSIONS: Object.freeze({
        spoolWidth: 136,
        spoolRadius: 52,
        flangeRadius: 74,
        flangeThickness: 13,
        axleRadius: 12,
        axleOverhang: 34,
        threadCoils: 18
      }),
      ANIMATION: Object.freeze({
        idleRotationSpeed: 0.45,
        idleBobAmplitude: 1.2,
        idleBobSpeed: 1.6,
        glowPulseSpeed: 2.2
      }),
      PHYSICS: Object.freeze({
        ACCELERATION: 16.0,
        FRICTION: 2.2,
        LINEAR_DRAG: 0.45,
        MAX_ANGULAR_SPEED: 12.0,
        STOP_THRESHOLD: 0.03,
        MOUSE_TORQUE_GAIN: 1.35,
        MAX_MOUSE_ANGULAR_STEP: 0.45,
        CRANK_ARM_LENGTH: 58,
        CRANK_HANDLE_RADIUS: 8
      }),
      COLORS: Object.freeze({
        COPPER_HIGHLIGHT: '#f3aa6e',
        COPPER_MID: '#c47236',
        COPPER_SHADOW: '#5e2f12',
        BRASS_HIGHLIGHT: '#f2cf83',
        BRASS_MID: '#c89744',
        BRASS_SHADOW: '#664a1a',
        STEEL_HIGHLIGHT: '#b8c2cf',
        STEEL_MID: '#6c7684',
        STEEL_SHADOW: '#252a33',
        THREAD_HIGHLIGHT: '#f6ba7d',
        THREAD_MID: '#b9652b',
        THREAD_SHADOW: '#4e250e',
        GLOW: 'rgba(227, 145, 79, 0.32)'
      })
    }),

    THREAD: Object.freeze({
      INITIAL_WINDING: 0,
      MIN_WINDING: 0,
      MAX_WINDING: 100,
      WINDING_PER_RADIAN: 2.8,
      INITIAL_LENGTH: 0,
      MIN_LENGTH: 0,
      MAX_LENGTH: 500,
      LENGTH_PER_RADIAN: 14.0,
      INITIAL_TENSION: 0,
      MIN_TENSION: 0,
      MAX_TENSION: 100,
      TENSION_SPEED_FACTOR: 7.5,
      TENSION_RESPONSE_RATE: 5.5,
      TENSION_RELAX_RATE: 3.2,
      HIGH_TENSION_THRESHOLD: 75,
      DEFAULT_SPOOL_CAPACITY: 135,
      SPOOL_CONSUMPTION_PER_RADIAN: 2.8,
      LOW_SPOOL_THRESHOLD: 0.25
    }),

    WIND: Object.freeze({
      TORQUE_MULTIPLIER: 6.5,
      TRANSITION_SMOOTHING: 3.5,
      LULL_WARNING_SECONDS: 2.0,
      INITIAL_LULL_SECONDS: 2.2,
      DEFAULT_LEVEL_WIND: Object.freeze({
        maxStrength: 0.65,
        gustDuration: 5.5,
        lullDuration: 3.5,
        alternateDirection: true
      })
    }),

    MIRRORS: Object.freeze({
      ROTATION_STEP_RAD: Math.PI / 4,
      ROTATION_SPEED: 14.0,
      MIRROR_HALF_LENGTH: 28,
      SWITCH_RADIUS: 14,
      SWITCH_OFFSET_Y: 42,
      RECEIVER_RADIUS: 18,
      MAX_BOUNCES: 6,
      THREAD_ORIGIN: Object.freeze({ x: 640, y: 428 })
    }),

    AUDIO: Object.freeze({
      DEFAULT_VOLUME: 0.5,
      MIN_COOLDOWN_SEC: 0.06,
      CRANK_TICK_INTERVAL_RAD: Math.PI / 3
    })
  });

  ns.CONFIG = CONFIG;
})(window.KineticBobbin = window.KineticBobbin || {});
