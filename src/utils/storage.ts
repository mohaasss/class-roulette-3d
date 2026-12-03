import { DAY_ORDER } from '../constants/wheel';
import type {
  AssignmentsByDay,
  PersistedAppState,
  UnavailableByDay,
} from '../types/roulette';

const STORAGE_KEY = 'class_roulette_3d_las_vegas_v1';
const CURRENT_VERSION = 1;

export function createEmptyAssignments(): AssignmentsByDay {
  return {
    '11/12': [],
    '14/12': [],
    '18/12': [],
    '21/12': [],
  };
}

export function createEmptyUnavailableByDay(): UnavailableByDay {
  return {
    '11/12': [],
    '14/12': [],
    '18/12': [],
    '21/12': [],
  };
}

export function createInitialAppState(): PersistedAppState {
  return {
    version: CURRENT_VERSION,
    participants: [],
    availableParticipants: [],
    assignments: createEmptyAssignments(),
    unavailableByDay: createEmptyUnavailableByDay(),
    history: [],
    selectedDay: '11/12',
    soundEnabled: true,
    cameraPreset: 'classic',
  };
}

export function loadPersistedState(): PersistedAppState {
  const fallback = createInitialAppState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== CURRENT_VERSION) {
      return fallback;
    }

    const participants = Array.isArray(parsed.participants)
      ? parsed.participants.filter((p): p is string => typeof p === 'string')
      : [];
    const availableParticipants = Array.isArray(parsed.availableParticipants)
      ? parsed.availableParticipants.filter((p): p is string => typeof p === 'string')
      : [...participants];

    const assignments = createEmptyAssignments();
    if (parsed.assignments && typeof parsed.assignments === 'object') {
      for (const dayId of DAY_ORDER) {
        const list = parsed.assignments[dayId];
        if (Array.isArray(list)) {
          assignments[dayId] = list;
        }
      }
    }

    const unavailableByDay = createEmptyUnavailableByDay();
    if (parsed.unavailableByDay && typeof parsed.unavailableByDay === 'object') {
      for (const dayId of DAY_ORDER) {
        const list = parsed.unavailableByDay[dayId];
        if (Array.isArray(list)) {
          unavailableByDay[dayId] = list.filter(
            (p): p is string => typeof p === 'string',
          );
        }
      }
    }

    const history = Array.isArray(parsed.history) ? parsed.history : [];
    const selectedDay =
      parsed.selectedDay && DAY_ORDER.includes(parsed.selectedDay)
        ? parsed.selectedDay
        : '11/12';

    const soundEnabled =
      typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true;

    const cameraPreset =
      parsed.cameraPreset === 'classic' ||
      parsed.cameraPreset === 'overhead' ||
      parsed.cameraPreset === 'closeup'
        ? parsed.cameraPreset
        : 'classic';

    return {
      version: CURRENT_VERSION,
      participants,
      availableParticipants,
      assignments,
      unavailableByDay,
      history,
      selectedDay,
      soundEnabled,
      cameraPreset,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode errors gracefully
  }
}
