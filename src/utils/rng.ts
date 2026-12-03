import { SECTOR_COUNT, WHEEL_SECTORS } from '../constants/wheel';
import type { CandidatePair, DayId, SpinPlan } from '../types/roulette';

/**
 * Unbiased cryptographic uniform integer in [0, maxExclusive).
 */
export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0 || !Number.isInteger(maxExclusive)) {
    throw new Error(`Invalid maxExclusive: ${maxExclusive}`);
  }
  if (maxExclusive === 1) return 0;

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    return Math.floor(Math.random() * maxExclusive);
  }

  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - ((maxUint32 + 1) % maxExclusive);
  const buffer = new Uint32Array(1);

  while (true) {
    cryptoObj.getRandomValues(buffer);
    const val = buffer[0];
    if (val <= limit) {
      return val % maxExclusive;
    }
  }
}

/**
 * Cryptographic uniform float in [0, 1).
 */
export function cryptoRandomFloat(): number {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    return Math.random();
  }
  const buffer = new Uint32Array(1);
  cryptoObj.getRandomValues(buffer);
  return buffer[0] / 4294967296;
}

/**
 * Selects two distinct candidates uniformly without replacement from available participants.
 * If only 1 participant remains, both colors map to that final participant.
 */
export function pickTwoCandidates(available: readonly string[]): {
  redCandidate: string;
  blackCandidate: string;
} {
  if (available.length === 0) {
    throw new Error('Nessun partecipante disponibile per l’estrazione.');
  }
  if (available.length === 1) {
    return {
      redCandidate: available[0],
      blackCandidate: available[0],
    };
  }

  const firstIdx = cryptoRandomInt(available.length);
  const redCandidate = available[firstIdx];

  const remaining: string[] = [];
  for (let i = 0; i < available.length; i += 1) {
    if (i !== firstIdx) remaining.push(available[i]);
  }
  const secondIdx = cryptoRandomInt(remaining.length);
  const blackCandidate = remaining[secondIdx];

  return { redCandidate, blackCandidate };
}

/**
 * Creates a fair, immutable SpinPlan BEFORE any 3D animation starts.
 * - Red sector => redCandidate
 * - Black sector => blackCandidate
 * - Green 0 sector => automatic re-spin without consuming a slot
 */
export function createSpinPlan(params: {
  availableParticipants: readonly string[];
  dayId: DayId;
  slotNumber: number;
  wheelStartAngle: number;
  ballStartAngle: number;
  candidates?: CandidatePair | null;
}): SpinPlan {
  const {
    availableParticipants,
    dayId,
    slotNumber,
    wheelStartAngle,
    ballStartAngle,
    candidates,
  } = params;

  const { redCandidate, blackCandidate } =
    candidates ?? pickTwoCandidates(availableParticipants);
  const winningSectorIndex = cryptoRandomInt(SECTOR_COUNT);
  const sector = WHEEL_SECTORS[winningSectorIndex];

  const isRespin = sector.color === 'green';
  const winnerName = isRespin
    ? null
    : sector.color === 'red'
      ? redCandidate
      : blackCandidate;

  // Natural casino spin duration: 8.8s to 11.2s (strictly within 8–12s target)
  const durationSec = 9.0 + cryptoRandomFloat() * 2.0;

  return {
    spinId: `${Date.now()}-${cryptoRandomInt(1_000_000)}`,
    dayId,
    slotNumber,
    redCandidate,
    blackCandidate,
    winningSectorIndex,
    winningNumber: sector.number,
    winningColor: sector.color,
    winnerName,
    isRespin,
    durationSec,
    wheelStartAngle,
    ballStartAngle,
    seed: cryptoRandomInt(1_000_000_000),
  };
}
