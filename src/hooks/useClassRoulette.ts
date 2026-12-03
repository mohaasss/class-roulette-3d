import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DAY_ORDER, DAY_SCHEDULE, TOTAL_SLOTS } from '../constants/wheel';
import {
  createPhysicsSimulation,
  type PhysicsSimulation,
} from '../engine/roulettePhysics';
import type {
  AssignmentsByDay,
  CameraPreset,
  CandidatePair,
  DayConfig,
  DayId,
  DayTransitionInfo,
  DrawHistoryEntry,
  PersistedAppState,
  SectorColor,
  SpinPhase,
  SpinPlan,
} from '../types/roulette';
import { exportResultsToCsv } from '../utils/csvExport';
import { deduplicateNames } from '../utils/parser';
import { createSpinPlan, pickTwoCandidates } from '../utils/rng';
import {
  createEmptyAssignments,
  createEmptyUnavailableByDay,
  loadPersistedState,
  savePersistedState,
} from '../utils/storage';

export interface LiveBallTelemetry {
  number: number;
  color: SectorColor;
}

function getDayConfigById(dayId: DayId): DayConfig {
  return DAY_SCHEDULE.find((d) => d.id === dayId) ?? DAY_SCHEDULE[0];
}

function deriveFirstOpenDay(assignments: AssignmentsByDay): DayId | null {
  for (const id of DAY_ORDER) {
    const cfg = getDayConfigById(id);
    if (assignments[id].length < cfg.totalSlots) {
      return id;
    }
  }
  return null;
}

function isPairValidForPool(
  pair: CandidatePair | null,
  eligible: readonly string[],
): boolean {
  if (!pair || eligible.length === 0) return false;
  if (!eligible.includes(pair.redCandidate) || !eligible.includes(pair.blackCandidate)) {
    return false;
  }
  if (eligible.length >= 2 && pair.redCandidate === pair.blackCandidate) {
    return false;
  }
  return true;
}

export function useClassRoulette() {
  const [persisted, setPersisted] = useState<PersistedAppState>(() => {
    const loaded = loadPersistedState();
    // Always resume strictly at the chronological active day on reload
    const chronologicalDay = deriveFirstOpenDay(loaded.assignments) ?? '21/12';
    return {
      ...loaded,
      selectedDay: chronologicalDay,
    };
  });

  const [activeSimulation, setActiveSimulation] =
    useState<PhysicsSimulation | null>(null);
  const [activePlan, setActivePlan] = useState<SpinPlan | null>(null);
  const [pendingPair, setPendingPair] = useState<CandidatePair | null>(null);
  const [spinPhase, setSpinPhase] = useState<SpinPhase>('idle');
  const [lastResultPlan, setLastResultPlan] = useState<SpinPlan | null>(null);
  const [dayTransition, setDayTransition] = useState<DayTransitionInfo | null>(
    null,
  );
  const [liveBall, setLiveBall] = useState<LiveBallTelemetry>({
    number: 0,
    color: 'green',
  });
  const [lastWinningSectorIndex, setLastWinningSectorIndex] = useState<
    number | null
  >(null);

  const [isSetupOpen, setIsSetupOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const wheelAngleRef = useRef<number>(0);
  const respinTimerRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const transitionedDaysRef = useRef<Set<DayId>>(new Set());
  const persistedRef = useRef<PersistedAppState>(persisted);

  // Sync ref, audio preference & auto-save LocalStorage
  useEffect(() => {
    persistedRef.current = persisted;
    soundEngine.setEnabled(persisted.soundEnabled);
    savePersistedState(persisted);
  }, [persisted]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (respinTimerRef.current !== null) {
        window.clearTimeout(respinTimerRef.current);
      }
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      soundEngine.stopBallRoll();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Strict chronological active day & slot
  const activeDay: DayId = useMemo(() => {
    return deriveFirstOpenDay(persisted.assignments) ?? '21/12';
  }, [persisted.assignments]);

  const activeDayConfig = useMemo(() => getDayConfigById(activeDay), [activeDay]);

  const totalAssignedSlots = useMemo(() => {
    return DAY_ORDER.reduce(
      (sum, id) => sum + persisted.assignments[id].length,
      0,
    );
  }, [persisted.assignments]);

  const remainingSlots = Math.max(0, TOTAL_SLOTS - totalAssignedSlots);
  const completionPercent = Math.round((totalAssignedSlots / TOTAL_SLOTS) * 100);
  const allSlotsCompleted = totalAssignedSlots >= TOTAL_SLOTS;

  const currentSlotNumber: number | null = useMemo(() => {
    if (allSlotsCompleted) return null;
    const count = persisted.assignments[activeDay].length;
    return count < activeDayConfig.totalSlots ? count + 1 : null;
  }, [activeDay, activeDayConfig.totalSlots, allSlotsCompleted, persisted.assignments]);

  const isSpinning =
    spinPhase === 'spinning' ||
    spinPhase === 'dropping' ||
    spinPhase === 'settling' ||
    spinPhase === 'respin-notice' ||
    spinPhase === 'day-transition';

  const canEditParticipants =
    persisted.history.length === 0 &&
    totalAssignedSlots === 0 &&
    !isSpinning &&
    lastResultPlan === null;

  const eligibleParticipants = useMemo(() => {
    const absentSet = new Set(persisted.unavailableByDay[activeDay] ?? []);
    return persisted.availableParticipants.filter((name) => !absentSet.has(name));
  }, [activeDay, persisted.availableParticipants, persisted.unavailableByDay]);

  // Keep a valid pre-drawn Rosso vs Nero pair ready before START SPIN
  useEffect(() => {
    if (allSlotsCompleted || eligibleParticipants.length === 0) {
      setPendingPair((prev) => (prev === null ? null : null));
      return;
    }
    setPendingPair((prev) =>
      isPairValidForPool(prev, eligibleParticipants)
        ? prev
        : pickTwoCandidates(eligibleParticipants),
    );
  }, [allSlotsCompleted, eligibleParticipants]);

  const shufflePendingPair = useCallback(() => {
    if (
      isSpinning ||
      lastResultPlan !== null ||
      dayTransition !== null ||
      allSlotsCompleted ||
      eligibleParticipants.length < 2
    ) {
      return;
    }
    soundEngine.playUiClick();
    setPendingPair(pickTwoCandidates(eligibleParticipants));
  }, [
    allSlotsCompleted,
    dayTransition,
    eligibleParticipants,
    isSpinning,
    lastResultPlan,
  ]);

  const toggleParticipantAbsence = useCallback(
    (dayId: DayId, studentName: string) => {
      if (isSpinning) return;
      soundEngine.playUiClick();
      setPersisted((prev) => {
        const current = prev.unavailableByDay[dayId] ?? [];
        const exists = current.includes(studentName);
        const nextForDay = exists
          ? current.filter((n) => n !== studentName)
          : [...current, studentName];
        return {
          ...prev,
          unavailableByDay: {
            ...prev.unavailableByDay,
            [dayId]: nextForDay,
          },
        };
      });
    },
    [isSpinning],
  );

  const assignParticipantToDay = useCallback(
    (dayId: DayId, studentName: string) => {
      if (isSpinning || lastResultPlan !== null || dayTransition !== null) return;
      const dayCfg = getDayConfigById(dayId);
      const currentDaySlots = persisted.assignments[dayId];
      if (currentDaySlots.length >= dayCfg.totalSlots) {
        showToast(`Il ${dayCfg.label} ha già tutti gli slot occupati.`);
        return;
      }
      if (!persisted.availableParticipants.includes(studentName)) {
        showToast('Partecipante non disponibile.');
        return;
      }

      soundEngine.playUiClick();
      const nowIso = new Date().toISOString();
      const nextSlotNumber = currentDaySlots.length + 1;

      setPersisted((prev) => {
        const existing = prev.assignments[dayId];
        if (
          existing.length >= dayCfg.totalSlots ||
          !prev.availableParticipants.includes(studentName)
        ) {
          return prev;
        }
        const nextAssignments: AssignmentsByDay = {
          ...prev.assignments,
          [dayId]: [
            ...existing,
            {
              slotNumber: nextSlotNumber,
              studentName,
              winningNumber: 0,
              winningColor: 'red',
              drawId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: nowIso,
              isManualChoice: true,
            },
          ],
        };
        const nextAvailable = prev.availableParticipants.filter(
          (n) => n !== studentName,
        );
        return {
          ...prev,
          assignments: nextAssignments,
          availableParticipants: nextAvailable,
        };
      });

      showToast(
        `${studentName} assegnato al ${dayCfg.label} (Slot ${nextSlotNumber}/${dayCfg.totalSlots}).`,
      );
    },
    [
      dayTransition,
      isSpinning,
      lastResultPlan,
      persisted.assignments,
      persisted.availableParticipants,
      showToast,
    ],
  );

  const removeManualAssignment = useCallback(
    (dayId: DayId, drawId: string) => {
      if (isSpinning || lastResultPlan !== null || dayTransition !== null) return;
      soundEngine.playUiClick();

      setPersisted((prev) => {
        const target = prev.assignments[dayId].find(
          (s) => s.drawId === drawId && s.isManualChoice,
        );
        if (!target) return prev;

        const remainingDaySlots = prev.assignments[dayId]
          .filter((s) => s.drawId !== drawId)
          .map((s, idx) => ({ ...s, slotNumber: idx + 1 }));

        const nextAssignments: AssignmentsByDay = {
          ...prev.assignments,
          [dayId]: remainingDaySlots,
        };

        const restoredPool = prev.availableParticipants.includes(
          target.studentName,
        )
          ? prev.availableParticipants
          : [...prev.availableParticipants, target.studentName];
        const orderedAvailable = prev.participants.filter((p) =>
          restoredPool.includes(p),
        );

        return {
          ...prev,
          assignments: nextAssignments,
          availableParticipants: orderedAvailable,
        };
      });

      showToast('Assegnazione manuale rimossa.');
    },
    [dayTransition, isSpinning, lastResultPlan, showToast],
  );

  // Inspection tab in SidePanel (allows viewing any day's slots without altering chronological draw order)
  const inspectDay = useCallback(
    (dayId: DayId) => {
      if (isSpinning) return;
      soundEngine.playUiClick();
      setPersisted((prev) => ({ ...prev, selectedDay: dayId }));
    },
    [isSpinning],
  );

  const toggleSound = useCallback(() => {
    setPersisted((prev) => {
      const next = !prev.soundEnabled;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
        soundEngine.playUiClick();
      }
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const setCameraPreset = useCallback((preset: CameraPreset) => {
    soundEngine.playUiClick();
    setPersisted((prev) => ({ ...prev, cameraPreset: preset }));
  }, []);

  // Participant editing (before draws begin)
  const confirmParticipantList = useCallback(
    (names: string[]) => {
      if (!canEditParticipants) {
        showToast('Lista bloccata: annulla o resetta le estrazioni per modificare.');
        return;
      }
      const { names: cleaned } = deduplicateNames(names);
      const validSet = new Set(cleaned);
      setPersisted((prev) => ({
        ...prev,
        participants: cleaned,
        availableParticipants: cleaned,
        unavailableByDay: {
          '11/12': (prev.unavailableByDay['11/12'] ?? []).filter((n) => validSet.has(n)),
          '14/12': (prev.unavailableByDay['14/12'] ?? []).filter((n) => validSet.has(n)),
          '18/12': (prev.unavailableByDay['18/12'] ?? []).filter((n) => validSet.has(n)),
          '21/12': (prev.unavailableByDay['21/12'] ?? []).filter((n) => validSet.has(n)),
        },
      }));
      setIsSetupOpen(false);
      showToast(
        cleaned.length > 0
          ? `Lista confermata: ${cleaned.length} partecipanti pronti.`
          : 'Lista partecipanti svuotata.',
      );
    },
    [canEditParticipants, showToast],
  );

  const addSingleParticipant = useCallback(
    (rawName: string): { ok: boolean; error?: string } => {
      if (!canEditParticipants) {
        return {
          ok: false,
          error: 'Impossibile modificare la lista dopo l’inizio delle estrazioni.',
        };
      }
      const cleaned = rawName.replace(/\s+/g, ' ').trim();
      if (!cleaned) return { ok: false, error: 'Inserisci un nome valido.' };

      const exists = persisted.participants.some(
        (p) => p.toLocaleLowerCase('it-IT') === cleaned.toLocaleLowerCase('it-IT'),
      );
      if (exists) {
        return { ok: false, error: 'Questo partecipante è già presente in lista.' };
      }

      setPersisted((prev) => {
        const nextList = [...prev.participants, cleaned];
        return {
          ...prev,
          participants: nextList,
          availableParticipants: nextList,
        };
      });
      return { ok: true };
    },
    [canEditParticipants, persisted.participants],
  );

  const renameParticipant = useCallback(
    (index: number, newName: string): { ok: boolean; error?: string } => {
      if (!canEditParticipants) {
        return { ok: false, error: 'Lista bloccata durante le estrazioni.' };
      }
      const cleaned = newName.replace(/\s+/g, ' ').trim();
      if (!cleaned) return { ok: false, error: 'Il nome non può essere vuoto.' };

      const duplicate = persisted.participants.some(
        (p, idx) =>
          idx !== index &&
          p.toLocaleLowerCase('it-IT') === cleaned.toLocaleLowerCase('it-IT'),
      );
      if (duplicate) {
        return { ok: false, error: 'Nome già presente in lista.' };
      }

      setPersisted((prev) => {
        const oldName = prev.participants[index];
        const nextList = prev.participants.map((p, idx) =>
          idx === index ? cleaned : p,
        );
        const replaceName = (list: readonly string[]) =>
          list.map((n) => (n === oldName ? cleaned : n));
        return {
          ...prev,
          participants: nextList,
          availableParticipants: nextList,
          unavailableByDay: {
            '11/12': replaceName(prev.unavailableByDay['11/12'] ?? []),
            '14/12': replaceName(prev.unavailableByDay['14/12'] ?? []),
            '18/12': replaceName(prev.unavailableByDay['18/12'] ?? []),
            '21/12': replaceName(prev.unavailableByDay['21/12'] ?? []),
          },
        };
      });
      return { ok: true };
    },
    [canEditParticipants, persisted.participants],
  );

  const removeParticipant = useCallback(
    (index: number) => {
      if (!canEditParticipants) return;
      setPersisted((prev) => {
        const removedName = prev.participants[index];
        const nextList = prev.participants.filter((_, idx) => idx !== index);
        const dropName = (list: readonly string[]) =>
          list.filter((n) => n !== removedName);
        return {
          ...prev,
          participants: nextList,
          availableParticipants: nextList,
          unavailableByDay: {
            '11/12': dropName(prev.unavailableByDay['11/12'] ?? []),
            '14/12': dropName(prev.unavailableByDay['14/12'] ?? []),
            '18/12': dropName(prev.unavailableByDay['18/12'] ?? []),
            '21/12': dropName(prev.unavailableByDay['21/12'] ?? []),
          },
        };
      });
    },
    [canEditParticipants],
  );

  // Launch a spin for an explicit chronological day/slot
  const launchSpinInternal = useCallback(
    (
      dayId: DayId,
      slotNumber: number,
      eligible: readonly string[],
      candidates?: CandidatePair | null,
    ) => {
      const plan = createSpinPlan({
        availableParticipants: eligible,
        dayId,
        slotNumber,
        wheelStartAngle: wheelAngleRef.current,
        ballStartAngle: wheelAngleRef.current + Math.PI * 0.72,
        candidates,
      });

      const sim = createPhysicsSimulation(plan);
      setActivePlan(plan);
      setActiveSimulation(sim);
      setLastResultPlan(null);
      setDayTransition(null);
      setSpinPhase('spinning');
      // Ensure SidePanel focuses the active chronological day while spinning
      setPersisted((prev) =>
        prev.selectedDay === dayId ? prev : { ...prev, selectedDay: dayId },
      );
    },
    [],
  );

  const startSpin = useCallback(() => {
    // Safety rules: prevent spinning while active, pending result confirmation, or day transitioning
    if (isSpinning || lastResultPlan !== null || dayTransition !== null) return;
    soundEngine.unlock();
    soundEngine.playUiClick();

    if (persisted.participants.length === 0) {
      setIsSetupOpen(true);
      showToast('Inserisci prima i nomi degli studenti per iniziare.');
      return;
    }

    const chronologicalDay = deriveFirstOpenDay(persisted.assignments);
    if (!chronologicalDay) {
      setIsSummaryOpen(true);
      showToast('Tutti i 20 slot sono già stati assegnati!');
      return;
    }

    if (persisted.availableParticipants.length === 0) {
      showToast('Tutti i partecipanti inseriti sono già stati estratti.');
      return;
    }

    if (eligibleParticipants.length === 0) {
      showToast(
        `Nessun partecipante disponibile per il ${chronologicalDay} (controlla le assenze).`,
      );
      return;
    }

    const cfg = getDayConfigById(chronologicalDay);
    const assignedCount = persisted.assignments[chronologicalDay].length;
    if (assignedCount >= cfg.totalSlots) {
      showToast('Questo giorno è già stato completato.');
      return;
    }

    const nextSlot = assignedCount + 1;
    launchSpinInternal(chronologicalDay, nextSlot, eligibleParticipants, pendingPair);
  }, [
    dayTransition,
    eligibleParticipants,
    isSpinning,
    lastResultPlan,
    launchSpinInternal,
    pendingPair,
    persisted.assignments,
    persisted.availableParticipants.length,
    persisted.participants.length,
    showToast,
  ]);

  const handleSpinProgress = useCallback(
    (info: {
      phase: SpinPhase;
      currentNumber: number;
      currentColor: SectorColor;
    }) => {
      setSpinPhase(info.phase);
      setLiveBall({
        number: info.currentNumber,
        color: info.currentColor,
      });
    },
    [],
  );

  const handleSpinComplete = useCallback(
    (plan: SpinPlan) => {
      setActiveSimulation(null);
      setLastWinningSectorIndex(plan.winningSectorIndex);
      setLiveBall({
        number: plan.winningNumber,
        color: plan.winningColor,
      });

      const nowIso = new Date().toISOString();

      if (plan.isRespin) {
        // 0 Verde: special event -> record spin, do NOT consume slot or participant, auto-respin!
        soundEngine.playZeroRespinChime();
        setSpinPhase('respin-notice');
        setLastResultPlan(plan);

        setPersisted((prev) => {
          const entry: DrawHistoryEntry = {
            id: plan.spinId,
            sequence: prev.history.length + 1,
            dayId: plan.dayId,
            slotNumber: null,
            redCandidate: plan.redCandidate,
            blackCandidate: plan.blackCandidate,
            winningNumber: plan.winningNumber,
            winningColor: plan.winningColor,
            winnerName: null,
            isRespin: true,
            timestamp: nowIso,
          };
          return {
            ...prev,
            history: [...prev.history, entry],
          };
        });

        if (respinTimerRef.current !== null) {
          window.clearTimeout(respinTimerRef.current);
        }
        respinTimerRef.current = window.setTimeout(() => {
          const latest = persistedRef.current;
          const chronologicalDay = deriveFirstOpenDay(latest.assignments);
          if (!chronologicalDay) return;
          const absentSet = new Set(latest.unavailableByDay[chronologicalDay] ?? []);
          const eligible = latest.availableParticipants.filter(
            (name) => !absentSet.has(name),
          );
          if (eligible.length === 0) {
            setLastResultPlan(null);
            setSpinPhase('idle');
            return;
          }
          const slotNum = latest.assignments[chronologicalDay].length + 1;
          launchSpinInternal(chronologicalDay, slotNum, eligible);
        }, 2300);
        return;
      }

      // Valid Red or Black draw! Save immediately and prevent duplicate slot overwrite.
      const winColor = plan.winningColor as 'red' | 'black';
      const winnerName = plan.winnerName!;
      soundEngine.playWinChime(winColor);

      setSpinPhase('result');
      setLastResultPlan(plan);

      setPersisted((prev) => {
        const dayCfg = getDayConfigById(plan.dayId);
        const existingDaySlots = prev.assignments[plan.dayId];
        const chronologicalCheck = deriveFirstOpenDay(prev.assignments);

        // Safety guard: never overlap days, never exceed day's slots, never duplicate a slot
        if (
          chronologicalCheck !== plan.dayId ||
          existingDaySlots.length >= dayCfg.totalSlots ||
          existingDaySlots.some((s) => s.slotNumber === plan.slotNumber)
        ) {
          return prev;
        }

        const nextDaySlots = [
          ...existingDaySlots,
          {
            slotNumber: plan.slotNumber,
            studentName: winnerName,
            winningNumber: plan.winningNumber,
            winningColor: winColor,
            drawId: plan.spinId,
            timestamp: nowIso,
          },
        ];

        const nextAssignments: AssignmentsByDay = {
          ...prev.assignments,
          [plan.dayId]: nextDaySlots,
        };

        const nextAvailable = prev.availableParticipants.filter(
          (name) => name !== winnerName,
        );

        const entry: DrawHistoryEntry = {
          id: plan.spinId,
          sequence: prev.history.length + 1,
          dayId: plan.dayId,
          slotNumber: plan.slotNumber,
          redCandidate: plan.redCandidate,
          blackCandidate: plan.blackCandidate,
          winningNumber: plan.winningNumber,
          winningColor: plan.winningColor,
          winnerName,
          isRespin: false,
          timestamp: nowIso,
        };

        const nextActiveDay = deriveFirstOpenDay(nextAssignments) ?? '21/12';

        const nextState: PersistedAppState = {
          ...prev,
          assignments: nextAssignments,
          availableParticipants: nextAvailable,
          history: [...prev.history, entry],
          selectedDay: nextActiveDay,
        };
        // Persist synchronously right away before allowing next draw
        savePersistedState(nextState);
        return nextState;
      });
    },
    [launchSpinInternal],
  );

  const dismissDayTransition = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setDayTransition(null);
    setSpinPhase('idle');
  }, []);

  const nextDraw = useCallback(() => {
    soundEngine.playUiClick();
    const completedPlan = lastResultPlan;
    setLastResultPlan(null);
    setActivePlan(null);

    const latest = persistedRef.current;
    const nextOpenDay = deriveFirstOpenDay(latest.assignments);

    // All 20 slots assigned -> show ALL DRAWS COMPLETED final summary screen!
    if (!nextOpenDay) {
      setSpinPhase('idle');
      setIsSummaryOpen(true);
      return;
    }

    // Check if the draw we just confirmed completed its day, triggering the single animated day transition!
    if (completedPlan && !completedPlan.isRespin) {
      const completedCfg = getDayConfigById(completedPlan.dayId);
      const isNowComplete =
        latest.assignments[completedPlan.dayId].length >= completedCfg.totalSlots;

      if (
        isNowComplete &&
        completedPlan.dayId !== nextOpenDay &&
        !transitionedDaysRef.current.has(completedPlan.dayId)
      ) {
        transitionedDaysRef.current.add(completedPlan.dayId);
        const nextCfg = getDayConfigById(nextOpenDay);
        setDayTransition({
          completedDay: completedCfg,
          nextDay: nextCfg,
        });
        setSpinPhase('day-transition');
        setPersisted((prev) => ({ ...prev, selectedDay: nextOpenDay }));

        if (transitionTimerRef.current !== null) {
          window.clearTimeout(transitionTimerRef.current);
        }
        transitionTimerRef.current = window.setTimeout(() => {
          setDayTransition(null);
          setSpinPhase('idle');
          transitionTimerRef.current = null;
        }, 3100);
        return;
      }
    }

    setPersisted((prev) => ({ ...prev, selectedDay: nextOpenDay }));
    setSpinPhase('idle');
  }, [lastResultPlan]);

  const undoLastDraw = useCallback(() => {
    if (isSpinning || persisted.history.length === 0) return;
    soundEngine.playUiClick();

    if (respinTimerRef.current !== null) {
      window.clearTimeout(respinTimerRef.current);
      respinTimerRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }

    setLastResultPlan(null);
    setActivePlan(null);
    setDayTransition(null);
    setSpinPhase('idle');
    setLastWinningSectorIndex(null);

    setPersisted((prev) => {
      if (prev.history.length === 0) return prev;
      const lastEntry = prev.history[prev.history.length - 1];
      const nextHistory = prev.history.slice(0, -1);

      if (lastEntry.isRespin || !lastEntry.winnerName) {
        return {
          ...prev,
          history: nextHistory,
        };
      }

      // Allow day transition again if we undid the final slot of that day
      transitionedDaysRef.current.delete(lastEntry.dayId);

      const daySlots = prev.assignments[lastEntry.dayId].filter(
        (s) => s.drawId !== lastEntry.id,
      );

      const nextAssignments: AssignmentsByDay = {
        ...prev.assignments,
        [lastEntry.dayId]: daySlots,
      };

      const restoredAvailable = prev.availableParticipants.includes(
        lastEntry.winnerName,
      )
        ? prev.availableParticipants
        : [...prev.availableParticipants, lastEntry.winnerName];

      const orderedAvailable = prev.participants.filter((p) =>
        restoredAvailable.includes(p),
      );

      const restoredActiveDay = deriveFirstOpenDay(nextAssignments) ?? '21/12';

      return {
        ...prev,
        assignments: nextAssignments,
        availableParticipants: orderedAvailable,
        history: nextHistory,
        selectedDay: restoredActiveDay,
      };
    });

    showToast('Ultima estrazione annullata e slot ripristinato.');
  }, [isSpinning, persisted.history.length, showToast]);

  const resetDrawsOnly = useCallback(() => {
    if (respinTimerRef.current !== null) {
      window.clearTimeout(respinTimerRef.current);
      respinTimerRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    transitionedDaysRef.current.clear();
    soundEngine.stopBallRoll();
    soundEngine.playUiClick();

    setActiveSimulation(null);
    setActivePlan(null);
    setLastResultPlan(null);
    setDayTransition(null);
    setSpinPhase('idle');
    setLastWinningSectorIndex(null);
    setIsSummaryOpen(false);

    setPersisted((prev) => ({
      ...prev,
      availableParticipants: [...prev.participants],
      assignments: createEmptyAssignments(),
      history: [],
      selectedDay: '11/12',
    }));

    showToast('Estrazioni azzerate. Ripartenza automatica dall’11/12.');
  }, [showToast]);

  const resetAll = useCallback(() => {
    if (respinTimerRef.current !== null) {
      window.clearTimeout(respinTimerRef.current);
      respinTimerRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    transitionedDaysRef.current.clear();
    soundEngine.stopBallRoll();
    soundEngine.playUiClick();

    setActiveSimulation(null);
    setActivePlan(null);
    setLastResultPlan(null);
    setDayTransition(null);
    setSpinPhase('idle');
    setLastWinningSectorIndex(null);
    setIsSummaryOpen(false);
    setIsHistoryOpen(false);

    setPersisted((prev) => ({
      ...prev,
      participants: [],
      availableParticipants: [],
      assignments: createEmptyAssignments(),
      unavailableByDay: createEmptyUnavailableByDay(),
      history: [],
      selectedDay: '11/12',
    }));

    showToast('Applicazione resettata completamente.');
  }, [showToast]);

  const handleExportCsv = useCallback(() => {
    soundEngine.playUiClick();
    exportResultsToCsv(persisted.assignments);
    showToast('Risultati esportati in CSV.');
  }, [persisted.assignments, showToast]);

  return {
    state: persisted,
    activeDay,
    activeDayConfig,
    currentSlotNumber,
    activeSimulation,
    activePlan,
    pendingPair,
    eligibleParticipants,
    spinPhase,
    lastResultPlan,
    dayTransition,
    liveBall,
    lastWinningSectorIndex,
    isSpinning,
    canEditParticipants,
    totalAssignedSlots,
    remainingSlots,
    completionPercent,
    allSlotsCompleted,
    wheelAngleRef,
    isSetupOpen,
    setIsSetupOpen,
    isHistoryOpen,
    setIsHistoryOpen,
    isSummaryOpen,
    setIsSummaryOpen,
    toastMessage,
    showToast,
    inspectDay,
    toggleSound,
    setCameraPreset,
    confirmParticipantList,
    addSingleParticipant,
    renameParticipant,
    removeParticipant,
    shufflePendingPair,
    toggleParticipantAbsence,
    assignParticipantToDay,
    removeManualAssignment,
    startSpin,
    handleSpinProgress,
    handleSpinComplete,
    nextDraw,
    dismissDayTransition,
    undoLastDraw,
    resetDrawsOnly,
    resetAll,
    handleExportCsv,
  };
}
