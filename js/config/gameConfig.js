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
        seamPattern: Object.freeze({
          id: 'running-stitch',
          name: 'Running Stitch',
          targets: Object.freeze([25, 55, 85])
        })
      }),
      Object.freeze({
        id: 2,
        name: 'Twin Escapement',
        subtitle: 'Synchronize opposing tension springs.',
        targetSpools: 4,
        timeLimit: 65,
        gearSpeedMultiplier: 1.15,
        ambientIntensity: 0.26,
        spoolCapacity: 135,
        wind: Object.freeze({
          maxStrength: 0.65,
          gustDuration: 5.5,
          lullDuration: 3.5,
          alternateDirection: true
        }),
        seamPattern: Object.freeze({
          id: 'crossover-stitch',
          name: 'Cross-Over Stitch',
          targets: Object.freeze([20, 45, 70, 92])
        })
      }),
      Object.freeze({
        id: 3,
        name: 'Copper Conduit',
        subtitle: 'Route kinetic torque past steam valves.',
        targetSpools: 5,
        timeLimit: 70,
        gearSpeedMultiplier: 1.3,
        ambientIntensity: 0.28,
        spoolCapacity: 130,
        wind: Object.freeze({
          maxStrength: 0.85,
          gustDuration: 6.0,
          lullDuration: 3.0,
          alternateDirection: true
        }),
        seamPattern: Object.freeze({
          id: 'triple-lockstitch',
          name: 'Triple Lockstitch',
          targets: Object.freeze([18, 36, 56, 76, 94])
        })
      }),
      Object.freeze({
        id: 4,
        name: 'Flywheel Overdrive',
        subtitle: 'Maintain balance under high-speed gears.',
        targetSpools: 6,
        timeLimit: 75,
        gearSpeedMultiplier: 1.45,
        ambientIntensity: 0.3,
        spoolCapacity: 125,
        wind: Object.freeze({
          maxStrength: 1.05,
          gustDuration: 6.5,
          lullDuration: 2.6,
          alternateDirection: true
        }),
        seamPattern: Object.freeze({
          id: 'spiral-overlock',
          name: 'Spiral Overlock',
          targets: Object.freeze([15, 30, 48, 65, 82, 96])
        })
      }),
      Object.freeze({
        id: 5,
        name: 'Master Loom',
        subtitle: 'Complete the final clockwork assembly.',
        targetSpools: 7,
        timeLimit: 80,
        gearSpeedMultiplier: 1.6,
        ambientIntensity: 0.34,
        spoolCapacity: 120,
        wind: Object.freeze({
          maxStrength: 1.25,
          gustDuration: 7.0,
          lullDuration: 2.2,
          alternateDirection: true
        }),
        seamPattern: Object.freeze({
          id: 'master-clockwork',
          name: 'Master Clockwork',
          targets: Object.freeze([14, 28, 42, 56, 70, 84, 98])
        })
      })
    ])
  });

  ns.GAME_CONFIG = GAME_CONFIG;
})(window.KineticBobbin = window.KineticBobbin || {});
