export type DayId = '11/12' | '14/12' | '18/12' | '21/12';

export type SectorColor = 'red' | 'black' | 'green';

export interface WheelSector {
  /** Position index on the European wheel (0..36) */
  index: number;
  /** Printed roulette number (0..36) */
  number: number;
  /** Sector color */
  color: SectorColor;
  /** Local polar angle in radians from +X (CCW from above) */
  angle: number;
}

export interface DayConfig {
  id: DayId;
  label: string;
  title: string;
  totalSlots: number;
}

export interface SlotAssignment {
  slotNumber: number;
  studentName: string;
  winningNumber: number;
  winningColor: 'red' | 'black';
  drawId: string;
  timestamp: string;
  isManualChoice?: boolean;
}

export interface DrawHistoryEntry {
  id: string;
  sequence: number;
  dayId: DayId;
  slotNumber: number | null;
  redCandidate: string;
  blackCandidate: string;
  winningNumber: number;
  winningColor: SectorColor;
  winnerName: string | null;
  isRespin: boolean;
  timestamp: string;
}

export interface SpinPlan {
  spinId: string;
  dayId: DayId;
  slotNumber: number;
  redCandidate: string;
  blackCandidate: string;
  winningSectorIndex: number;
  winningNumber: number;
  winningColor: SectorColor;
  winnerName: string | null;
  isRespin: boolean;
  durationSec: number;
  wheelStartAngle: number;
  ballStartAngle: number;
  seed: number;
}

export type CameraPreset = 'classic' | 'overhead' | 'closeup';

export type SpinPhase =
  | 'idle'
  | 'spinning'
  | 'dropping'
  | 'settling'
  | 'result'
  | 'respin-notice'
  | 'day-transition';

export interface DayTransitionInfo {
  completedDay: DayConfig;
  nextDay: DayConfig;
}

export type AssignmentsByDay = Record<DayId, SlotAssignment[]>;

export type UnavailableByDay = Record<DayId, string[]>;

export interface CandidatePair {
  redCandidate: string;
  blackCandidate: string;
}

export interface PersistedAppState {
  version: number;
  participants: string[];
  availableParticipants: string[];
  assignments: AssignmentsByDay;
  unavailableByDay: UnavailableByDay;
  history: DrawHistoryEntry[];
  selectedDay: DayId;
  soundEnabled: boolean;
  cameraPreset: CameraPreset;
}
