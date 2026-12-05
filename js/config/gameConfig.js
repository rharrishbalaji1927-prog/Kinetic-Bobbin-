(function (ns) {
  'use strict';

  /**
   * Centralized gameplay settings and level definitions (supports up to 5 levels).
   */
  const GAME_CONFIG = Object.freeze({
    MAX_LEVELS: 5,

    GAMEPLAY: Object.freeze({
      DEFAULT_TENSION_LIMIT: 100,
      BASE_GEAR_SPEED_MULTIPLIER: 1.0,
      INPUT_REPEAT_DELAY: 0.18
    }),

    LEVELS: Object.freeze([
      Object.freeze({
        id: 1,
        name: 'Brass Ignition',
        difficultyTier: 'APPRENTICE',
        subtitle: 'Calibrate the primary copper spool.',
        visualTheme: Object.freeze({
          bgTop: '#11151b',
          bgBottom: '#090b0f',
          wallTrim: '#262d38',
          lampColor: 'rgba(245, 185, 98, 0.24)',
          warmGlow: 'rgba(227, 145, 79, 0.16)',
          moteColor: 'rgba(240, 204, 150, 0.36)',
          steamAlpha: 0.12
        }),
        targetSpools: 3,
        timeLimit: 60,
        gearSpeedMultiplier: 1.0,
        ambientIntensity: 0.24,
        spoolCapacity: 140,
        wind: Object.freeze({
          maxStrength: 0.45,
          gustDuration: 5.0,
          lullDuration: 4.0,
          alternateDirection: false
        }),
        receiver: Object.freeze({ x: 940, y: 220 }),
        mirrors: Object.freeze([
          Object.freeze({ id: 'M1', x: 640, y: 220, initialStep: 2, switchKey: '1' })
        ]),
        seamPattern: Object.freeze({
          id: 'running-stitch',
          name: 'Running Stitch',
          targets: Object.freeze([25, 55, 85])
        })
      }),
      Object.freeze({
        id: 2,
        name: 'High-Pressure Finale',
        difficultyTier: 'HIGH PRESSURE',
        subtitle: 'Route 3 mirrors, resist fierce gusts, and finish before pressure peaks.',
        visualTheme: Object.freeze({
          bgTop: '#171113',
          bgBottom: '#0b0809',
          wallTrim: '#3a2524',
          lampColor: 'rgba(235, 122, 82, 0.25)',
          warmGlow: 'rgba(218, 88, 56, 0.18)',
          moteColor: 'rgba(245, 166, 120, 0.42)',
          steamAlpha: 0.2
        }),
        targetSpools: 4,
        timeLimit: 48,
        gearSpeedMultiplier: 1.35,
        ambientIntensity: 0.3,
        spoolCapacity: 122,
        highPressure: Object.freeze({
          enabled: true,
          timeLimit: 48,
          warningThreshold: 12,
          criticalThreshold: 6
        }),
        wind: Object.freeze({
          maxStrength: 1.05,
          gustDuration: 6.2,
          lullDuration: 2.4,
          alternateDirection: true
        }),
        receiver: Object.freeze({ x: 380, y: 150 }),
        mirrors: Object.freeze([
          Object.freeze({ id: 'M1', x: 640, y: 290, initialStep: 0, switchKey: '1' }),
          Object.freeze({ id: 'M2', x: 920, y: 290, initialStep: 2, switchKey: '2' }),
          Object.freeze({ id: 'M3', x: 920, y: 150, initialStep: 0, switchKey: '3' })
        ]),
        seamPattern: Object.freeze({
          id: 'crossover-stitch',
          name: 'Cross-Over Finale',
          targets: Object.freeze([18, 42, 68, 94])
        })
      }),
      Object.freeze({
        id: 3,
        name: 'Copper Conduit',
        difficultyTier: 'ARTISAN',
        subtitle: 'Route 3 mirrors through alternating crosswinds with 5 lockstitches.',
        visualTheme: Object.freeze({
          bgTop: '#151310',
          bgBottom: '#0a0907',
          wallTrim: '#382c22',
          lampColor: 'rgba(232, 162, 92, 0.25)',
          warmGlow: 'rgba(214, 128, 62, 0.18)',
          moteColor: 'rgba(242, 194, 138, 0.38)',
          steamAlpha: 0.15
        }),
        targetSpools: 5,
        timeLimit: 70,
        gearSpeedMultiplier: 1.35,
        ambientIntensity: 0.28,
        spoolCapacity: 126,
        wind: Object.freeze({
          maxStrength: 0.9,
          gustDuration: 6.0,
          lullDuration: 2.8,
          alternateDirection: true
        }),
        receiver: Object.freeze({ x: 940, y: 150 }),
        mirrors: Object.freeze([
          Object.freeze({ id: 'M1', x: 640, y: 290, initialStep: 2, switchKey: '1' }),
          Object.freeze({ id: 'M2', x: 360, y: 290, initialStep: 0, switchKey: '2' }),
          Object.freeze({ id: 'M3', x: 360, y: 150, initialStep: 2, switchKey: '3' })
        ]),
        seamPattern: Object.freeze({
          id: 'triple-lockstitch',
          name: 'Triple Lockstitch',
          targets: Object.freeze([18, 36, 56, 76, 94])
        })
      }),
      Object.freeze({
        id: 4,
        name: 'Flywheel Overdrive',
        difficultyTier: 'ENGINEER',
        subtitle: 'Align 4 mirrors around the perimeter under high-torque gusts.',
        visualTheme: Object.freeze({
          bgTop: '#0f141c',
          bgBottom: '#080b10',
          wallTrim: '#273445',
          lampColor: 'rgba(212, 198, 162, 0.22)',
          warmGlow: 'rgba(130, 162, 198, 0.14)',
          moteColor: 'rgba(205, 222, 240, 0.36)',
          steamAlpha: 0.17
        }),
        targetSpools: 6,
        timeLimit: 75,
        gearSpeedMultiplier: 1.5,
        ambientIntensity: 0.31,
        spoolCapacity: 120,
        wind: Object.freeze({
          maxStrength: 1.08,
          gustDuration: 6.5,
          lullDuration: 2.3,
          alternateDirection: true
        }),
        receiver: Object.freeze({ x: 340, y: 290 }),
        mirrors: Object.freeze([
          Object.freeze({ id: 'M1', x: 640, y: 310, initialStep: 0, switchKey: '1' }),
          Object.freeze({ id: 'M2', x: 940, y: 310, initialStep: 2, switchKey: '2' }),
          Object.freeze({ id: 'M3', x: 940, y: 140, initialStep: 0, switchKey: '3' }),
          Object.freeze({ id: 'M4', x: 340, y: 140, initialStep: 2, switchKey: '4' })
        ]),
        seamPattern: Object.freeze({
          id: 'spiral-overlock',
          name: 'Spiral Overlock',
          targets: Object.freeze([15, 31, 48, 65, 82, 96])
        })
      }),
      Object.freeze({
        id: 5,
        name: 'Master Loom',
        difficultyTier: 'MASTER',
        subtitle: 'Complete all 7 stitches across 4 mirrors with tight spool discipline.',
        visualTheme: Object.freeze({
          bgTop: '#131017',
          bgBottom: '#08070b',
          wallTrim: '#3a3022',
          lampColor: 'rgba(246, 206, 118, 0.28)',
          warmGlow: 'rgba(212, 166, 86, 0.2)',
          moteColor: 'rgba(250, 224, 155, 0.44)',
          steamAlpha: 0.18
        }),
        targetSpools: 7,
        timeLimit: 80,
        gearSpeedMultiplier: 1.65,
        ambientIntensity: 0.35,
        spoolCapacity: 116,
        wind: Object.freeze({
          maxStrength: 1.18,
          gustDuration: 7.0,
          lullDuration: 2.2,
          alternateDirection: true
        }),
        receiver: Object.freeze({ x: 940, y: 290 }),
        mirrors: Object.freeze([
          Object.freeze({ id: 'M1', x: 640, y: 310, initialStep: 2, switchKey: '1' }),
          Object.freeze({ id: 'M2', x: 340, y: 310, initialStep: 0, switchKey: '2' }),
          Object.freeze({ id: 'M3', x: 340, y: 140, initialStep: 2, switchKey: '3' }),
          Object.freeze({ id: 'M4', x: 940, y: 140, initialStep: 0, switchKey: '4' })
        ]),
        seamPattern: Object.freeze({
          id: 'master-clockwork',
          name: 'Master Clockwork',
          targets: Object.freeze([14, 28, 42, 56, 70, 84, 97])
        })
      })
    ])
  });

  ns.GAME_CONFIG = GAME_CONFIG;
})(window.KineticBobbin = window.KineticBobbin || {});
