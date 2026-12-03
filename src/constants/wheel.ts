import type { DayConfig, DayId, SectorColor, WheelSector } from '../types/roulette';

/**
 * Authentic single-zero European roulette wheel sequence (clockwise around wheel).
 * Starting at 0 (green), alternating Red and Black around the entire 37-pocket rotor.
 */
export const EUROPEAN_WHEEL_NUMBERS: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function getSectorColor(num: number): SectorColor {
  if (num === 0) return 'green';
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

export const SECTOR_COUNT = 37;
export const SECTOR_ANGLE = (Math.PI * 2) / SECTOR_COUNT;

/**
 * Wheel sectors indexed 0..36.
 * Note: In our Three.js convention, angle `phi` runs clockwise when viewed from above
 * if we place sector `i` at `-i * SECTOR_ANGLE` (so reading clockwise around the wheel matches
 * authentic European roulette order: 0, 32, 15, 19, ...).
 */
export const WHEEL_SECTORS: readonly WheelSector[] = EUROPEAN_WHEEL_NUMBERS.map(
  (num, index) => ({
    index,
    number: num,
    color: getSectorColor(num),
    angle: -index * SECTOR_ANGLE,
  }),
);

export const DAY_SCHEDULE: readonly DayConfig[] = [
  { id: '11/12', label: '11/12', title: '11 Dicembre', totalSlots: 4 },
  { id: '14/12', label: '14/12', title: '14 Dicembre', totalSlots: 6 },
  { id: '18/12', label: '18/12', title: '18 Dicembre', totalSlots: 4 },
  { id: '21/12', label: '21/12', title: '21 Dicembre', totalSlots: 6 },
] as const;

export const TOTAL_SLOTS = DAY_SCHEDULE.reduce((acc, day) => acc + day.totalSlots, 0);

export const DAY_ORDER: readonly DayId[] = ['11/12', '14/12', '18/12', '21/12'];

export const WHEEL_COLORS = {
  red: '#C8102E',
  redHighlight: '#E31B3C',
  black: '#111114',
  blackHighlight: '#24242A',
  green: '#087443',
  greenHighlight: '#0B9A59',
  gold: '#D4AF37',
  goldBright: '#F3E5AB',
  goldDark: '#7C5D16',
  mahogany: '#3B1510',
  mahoganyRich: '#561F18',
  warmWhite: '#F7F3E9',
} as const;
