import { SECTOR_ANGLE, WHEEL_SECTORS } from '../constants/wheel';
import type { SpinPhase, SpinPlan } from '../types/roulette';

/**
 * Shared exact geometry metrics (in Three.js scene units) used identically by
 * both the 3D Roulette mesh builder and the continuous physics solver.
 */
export const WHEEL_METRICS = {
  outerRimRadius: 4.18,
  trackWallRadius: 3.68,
  trackBallRadius: 3.50,
  trackY: 0.90,
  deflectorRadius: 3.04,
  deflectorCount: 8,
  apronInnerRadius: 2.68,
  apronInnerY: 0.27,
  rotorOuterRadius: 2.64,
  numberRingInnerRadius: 2.08,
  pocketOuterRadius: 2.06,
  pocketRestRadius: 1.77,
  pocketInnerRadius: 1.46,
  pocketFloorY: 0.04,
  fretHeight: 0.145,
  turretRadius: 0.88,
  ballRadius: 0.095,
} as const;

export interface PhysicsSimulation {
  plan: SpinPlan;
  durationSec: number;
  evaluate: (elapsedSec: number) => BallWheelSample;
  audioCues: AudioCue[];
}

export interface AudioCue {
  timeSec: number;
  kind: 'deflector' | 'fret';
  intensity: number;
}

export interface BallWheelSample {
  wheelAngle: number;
  wheelOmega: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballAngle: number;
  ballRadius: number;
  ballSpeedRatio: number;
  onTrack: boolean;
  phase: SpinPhase;
  currentSectorIndex: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - ((-2 * c + 2) ** 2) / 2;
}

function wrapToNegativeTwoPi(angle: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = ((angle % twoPi) + twoPi) % twoPi; // [0, 2pi)
  if (wrapped > 0) wrapped -= twoPi; // (-2pi, 0]
  return wrapped;
}

/**
 * Computes sloped cone floor height `y` for a given radius `r` on the stationary apron / rotor.
 */
export function getSurfaceHeightAtRadius(r: number): number {
  const M = WHEEL_METRICS;
  if (r >= M.trackBallRadius) {
    // Banked outer track curve
    const t = clamp01((r - M.trackBallRadius) / (M.trackWallRadius - M.trackBallRadius));
    return M.trackY + t * t * 0.14;
  }
  if (r >= M.apronInnerRadius) {
    // Stationary mahogany ball drop apron
    const t = clamp01((r - M.apronInnerRadius) / (M.trackBallRadius - M.apronInnerRadius));
    return M.apronInnerY + Math.pow(t, 1.15) * (M.trackY - M.apronInnerY);
  }
  if (r >= M.pocketOuterRadius) {
    // Rotor number ring sloping gently down toward pockets
    const t = clamp01((r - M.pocketOuterRadius) / (M.rotorOuterRadius - M.pocketOuterRadius));
    return M.pocketFloorY + 0.06 + t * 0.15;
  }
  if (r >= M.pocketInnerRadius) {
    return M.pocketFloorY;
  }
  // Inner cone rising to turret
  const t = clamp01((M.pocketInnerRadius - r) / (M.pocketInnerRadius - M.turretRadius));
  return M.pocketFloorY + t * 0.22;
}

/**
 * Creates a deterministic, physically continuous trajectory from t=0 to t=durationSec
 * that lands inside `plan.winningSectorIndex` without teleporting or abrupt steering.
 */
export function createPhysicsSimulation(plan: SpinPlan): PhysicsSimulation {
  const T = plan.durationSec;
  const M = WHEEL_METRICS;

  // Deterministic pseudo-random helper seeded from plan.seed
  let rngState = (plan.seed ^ 0x9e3779b9) >>> 0;
  const nextRand = (): number => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  // 1. Wheel rotation model: counter-clockwise (+), gradually coasting from ~1.9 to ~1.1 rad/s
  const wheelOmega0 = 1.72 + nextRand() * 0.35;
  const wheelDecay = 0.052;
  const wheelAngleAt = (t: number): number => {
    const clampedT = Math.max(0, t);
    return (
      plan.wheelStartAngle +
      (wheelOmega0 / wheelDecay) * (1 - Math.exp(-wheelDecay * clampedT))
    );
  };
  const wheelOmegaAt = (t: number): number =>
    wheelOmega0 * Math.exp(-wheelDecay * Math.max(0, t));

  // 2. Phase timestamps
  const tDrop = T * (0.40 + nextRand() * 0.05); // Leave outer track
  const tPocketEntry = T * (0.71 + nextRand() * 0.03); // Cross into pocket ring
  const tSettle = T * 0.90; // Reach target pocket center & begin in-pocket settle bounce

  // 3. Relative ball angular trajectory solving exact target pocket boundary condition
  const targetLocalAngle = WHEEL_SECTORS[plan.winningSectorIndex].angle;
  const relStart = plan.ballStartAngle - plan.wheelStartAngle;

  const fullRevs = 8 + Math.floor(nextRand() * 3); // 8..10 revolutions opposite wheel
  const totalRelTravel =
    wrapToNegativeTwoPi(targetLocalAngle - relStart) - fullRevs * Math.PI * 2;

  // Smooth friction exponent p so angular speed decays naturally from launch to capture
  const decayPower = 1.82;
  const relOmega0 = ((decayPower + 1) * totalRelTravel) / tSettle;

  // Relative angle & velocity at any t in [0, tSettle]
  const relAngleBase = (t: number): number => {
    if (t <= 0) return relStart;
    if (t >= tSettle) return relStart + totalRelTravel;
    const u = 1 - t / tSettle;
    return (
      relStart +
      totalRelTravel * (1 - Math.pow(u, decayPower + 1))
    );
  };

  const relOmegaBase = (t: number): number => {
    if (t <= 0) return relOmega0;
    if (t >= tSettle) return 0;
    const u = 1 - t / tSettle;
    return relOmega0 * Math.pow(u, decayPower);
  };

  // 4. Pre-compute deflector hits during [tDrop + 0.25s, tPocketEntry - 0.15s]
  const deflectorStart = tDrop + 0.25;
  const deflectorSpan = Math.max(0.8, tPocketEntry - 0.18 - deflectorStart);
  const deflectorBounces = [
    {
      t0: deflectorStart + deflectorSpan * 0.18,
      dur: 0.42,
      height: 0.24 + nextRand() * 0.06,
      radialKick: 0.16,
      angleKick: 0.045,
    },
    {
      t0: deflectorStart + deflectorSpan * 0.56,
      dur: 0.36,
      height: 0.17 + nextRand() * 0.05,
      radialKick: 0.12,
      angleKick: -0.038,
    },
    {
      t0: deflectorStart + deflectorSpan * 0.86,
      dur: 0.28,
      height: 0.11 + nextRand() * 0.04,
      radialKick: 0.08,
      angleKick: 0.022,
    },
  ];

  // 5. Generate audio cues synchronized to deflector impacts and pocket fret crossings
  const audioCues: AudioCue[] = [];
  deflectorBounces.forEach((b, i) => {
    audioCues.push({
      timeSec: b.t0,
      kind: 'deflector',
      intensity: Math.max(0.35, 0.9 - i * 0.2),
    });
  });

  // Sample fret crossings between tPocketEntry and tSettle for realistic audio clacks
  const sampleStep = 0.016;
  let prevFretIdx = Math.floor((relAngleBase(tPocketEntry) + SECTOR_ANGLE * 0.5) / SECTOR_ANGLE);
  for (let t = tPocketEntry + sampleStep; t <= tSettle; t += sampleStep) {
    const rel = relAngleBase(t);
    const fretIdx = Math.floor((rel + SECTOR_ANGLE * 0.5) / SECTOR_ANGLE);
    if (fretIdx !== prevFretIdx) {
      const progress = (t - tPocketEntry) / (tSettle - tPocketEntry);
      audioCues.push({
        timeSec: t,
        kind: 'fret',
        intensity: Math.max(0.22, 0.82 - progress * 0.52),
      });
      prevFretIdx = fretIdx;
    }
  }
  // Two gentle settle clacks inside the final pocket
  audioCues.push({ timeSec: tSettle + 0.04, kind: 'fret', intensity: 0.42 });
  audioCues.push({ timeSec: tSettle + 0.26, kind: 'fret', intensity: 0.2 });
  audioCues.sort((a, b) => a.timeSec - b.timeSec);

  const evaluate = (elapsedSec: number): BallWheelSample => {
    const t = Math.max(0, elapsedSec);
    const wAngle = wheelAngleAt(t);
    const wOmega = wheelOmegaAt(t);

    // Phase classification
    let phase: SpinPhase = 'spinning';
    if (t >= T) phase = 'result';
    else if (t >= tPocketEntry) phase = 'settling';
    else if (t >= tDrop) phase = 'dropping';

    // Base relative angle + bounded deflector flutter + final in-pocket damped oscillation
    let relAngle = relAngleBase(t);

    // Subtle deflector tangential kick (strictly zero outside deflector bounces)
    for (const b of deflectorBounces) {
      if (t >= b.t0 && t <= b.t0 + b.dur) {
        const u = (t - b.t0) / b.dur;
        relAngle += b.angleKick * Math.sin(Math.PI * u);
      }
    }

    // Radial progression
    let radius: number = M.trackBallRadius;
    let verticalHop = 0;

    if (t < tDrop) {
      // High on outer track with subtle rolling micro-vibration
      const speedNorm = clamp01(Math.abs(relOmegaBase(t)) / Math.abs(relOmega0));
      radius =
        M.trackBallRadius +
        speedNorm * 0.055 +
        Math.sin(t * 21) * 0.004 * speedNorm;
    } else if (t < tPocketEntry) {
      // Spiraling down sloped mahogany cone through deflectors
      const dropU = (t - tDrop) / (tPocketEntry - tDrop);
      const radialCurve = easeInOutQuad(dropU);
      radius =
        M.trackBallRadius -
        radialCurve * (M.trackBallRadius - M.pocketOuterRadius);

      // Deflector parabolic bounces & radial kicks
      for (const b of deflectorBounces) {
        if (t >= b.t0 && t <= b.t0 + b.dur) {
          const u = (t - b.t0) / b.dur;
          const arc = 4 * u * (1 - u); // 0 -> 1 -> 0 parabola
          verticalHop += b.height * arc;
          radius += b.radialKick * arc;
        }
      }
    } else if (t < tSettle) {
      // Skittering into pocket ring and hopping over raised gold frets
      const settleU = (t - tPocketEntry) / (tSettle - tPocketEntry);
      radius =
        M.pocketOuterRadius -
        smoothstep(0, 0.85, settleU) * (M.pocketOuterRadius - M.pocketRestRadius);

      // Fret hop height synchronized with proximity to fret lines
      const pocketPhase = ((relAngle / SECTOR_ANGLE) % 1 + 1) % 1; // 0.5 is fret edge
      const distFromFret = Math.abs(pocketPhase - 0.5); // 0 at fret, 0.5 at pocket center
      const fretBump = Math.max(0, 1 - distFromFret / 0.24);
      const hopEnvelope = 1 - settleU * 0.65;
      verticalHop += fretBump * 0.085 * hopEnvelope;

      // Radial rattle inside outer/inner pocket wall
      radius += Math.sin(t * 19) * 0.045 * (1 - settleU);
    } else if (t < T) {
      // Captured inside the winning pocket: natural damped elastic bounce against pocket walls
      const pU = (t - tSettle) / Math.max(0.05, T - tSettle);
      const decay = Math.exp(-5.8 * pU) * (1 - pU);

      // Tangential damped wiggle strictly contained within pocket clearance (< ±0.04 rad)
      relAngle += Math.sin(pU * Math.PI * 4.5) * 0.038 * decay;

      // Radial damped bounce inside pocket cavity
      radius = M.pocketRestRadius + Math.cos(pU * Math.PI * 3.5) * 0.055 * decay;

      // Vertical bounce damped to rest
      verticalHop += Math.abs(Math.sin(pU * Math.PI * 2.5)) * 0.05 * decay;
    } else {
      // Resting snugly at exact winning pocket center
      radius = M.pocketRestRadius;
      relAngle = relStart + totalRelTravel;
      verticalHop = 0;
    }

    const ballAngle = wAngle + relAngle;
    const baseHeight = getSurfaceHeightAtRadius(radius);
    const ballY = baseHeight + M.ballRadius + verticalHop;
    const ballX = radius * Math.cos(ballAngle);
    const ballZ = -radius * Math.sin(ballAngle);

    // Current pocket index directly beneath ball
    const wrappedLocal =
      (((-relAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    const currentSectorIndex =
      Math.round(wrappedLocal / SECTOR_ANGLE) % WHEEL_SECTORS.length;

    const ballSpeedRatio =
      t >= tSettle
        ? 0
        : clamp01(Math.abs(relOmegaBase(t)) / Math.abs(relOmega0));

    return {
      wheelAngle: wAngle,
      wheelOmega: wOmega,
      ballX,
      ballY,
      ballZ,
      ballAngle,
      ballRadius: radius,
      ballSpeedRatio,
      onTrack: t < tDrop,
      phase,
      currentSectorIndex,
    };
  };

  return {
    plan,
    durationSec: T,
    evaluate,
    audioCues,
  };
}
