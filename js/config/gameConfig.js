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
        targetSpools: 4,
        timeLimit: 45,
        gearSpeedMultiplier: 1.35,
        ambientIntensity: 0.3,
        spoolCapacity: 118,
        highPressure: Object.freeze({
          enabled: true,
          timeLimit: 45,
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
        targetSpools: 6,
        timeLimit: 75,
        gearSpeedMultiplier: 1.5,
        ambientIntensity: 0.31,
        spoolCapacity: 118,
        wind: Object.freeze({
          maxStrength: 1.12,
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
        targetSpools: 7,
        timeLimit: 80,
        gearSpeedMultiplier: 1.65,
        ambientIntensity: 0.35,
        spoolCapacity: 112,
        wind: Object.freeze({
          maxStrength: 1.25,
          gustDuration: 7.0,
          lullDuration: 2.0,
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
