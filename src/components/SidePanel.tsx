import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Plus,
  Search,
  Sparkles,
  Undo2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DAY_ORDER, DAY_SCHEDULE, TOTAL_SLOTS } from '../constants/wheel';
import type {
  AssignmentsByDay,
  DayConfig,
  DayId,
  UnavailableByDay,
} from '../types/roulette';

interface SidePanelProps {
  activeDay: DayId;
  activeDayConfig: DayConfig;
  currentSlotNumber: number | null;
  viewedDay: DayId;
  assignments: AssignmentsByDay;
  unavailableByDay: UnavailableByDay;
  totalAssignedSlots: number;
  remainingSlots: number;
  completionPercent: number;
  allSlotsCompleted: boolean;
  participants: readonly string[];
  availableParticipants: readonly string[];
  canEditParticipants: boolean;
  isSpinning: boolean;
  historyCount: number;
  onInspectDay: (dayId: DayId) => void;
  onToggleAbsence: (dayId: DayId, studentName: string) => void;
  onAssignToDay: (dayId: DayId, studentName: string) => void;
  onRemoveManualAssignment: (dayId: DayId, drawId: string) => void;
  onOpenSetup: () => void;
  onUndoLastDraw: () => void;
}

export function SidePanel({
  activeDay,
  activeDayConfig,
  currentSlotNumber,
  viewedDay,
  assignments,
  unavailableByDay,
  totalAssignedSlots,
  remainingSlots,
  completionPercent,
  allSlotsCompleted,
  participants,
  availableParticipants,
  canEditParticipants,
  isSpinning,
  historyCount,
  onInspectDay,
  onToggleAbsence,
  onAssignToDay,
  onRemoveManualAssignment,
  onOpenSetup,
  onUndoLastDraw,
}: SidePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentForDay, setSelectedStudentForDay] = useState('');

  const viewedConfig = useMemo(
    () => DAY_SCHEDULE.find((d) => d.id === viewedDay) ?? DAY_SCHEDULE[0],
    [viewedDay],
  );

  const absentForViewedDay = useMemo(
    () => new Set(unavailableByDay[viewedDay] ?? []),
    [unavailableByDay, viewedDay],
  );

  const absentRemainingCount = useMemo(
    () => availableParticipants.filter((name) => absentForViewedDay.has(name)).length,
    [absentForViewedDay, availableParticipants],
  );

  const filteredRemaining = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('it-IT');
    if (!q) return availableParticipants;
    return availableParticipants.filter((name) =>
      name.toLocaleLowerCase('it-IT').includes(q),
    );
  }, [availableParticipants, searchQuery]);

  const activeDayIndex = DAY_ORDER.indexOf(activeDay);

  return (
    <aside className="flex flex-col gap-4">
      {/* Progress & Chronological Days Card */}
      <section className="casino-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-display text-sm font-bold tracking-[0.12em] text-[#F3E5AB]">
              AVANZAMENTO & GIORNI
            </h2>
          </div>
          {historyCount > 0 && (
            <button
              id="btn-undo-last"
              type="button"
              onClick={onUndoLastDraw}
              disabled={isSpinning}
              title="Annulla ultima estrazione"
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#1A1712] px-2.5 py-1 text-[11px] font-semibold text-[#F3E5AB] transition hover:border-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-3 w-3" />
              <span>Annulla ultima</span>
            </button>
          )}
        </div>

        {/* Overall Progress Telemetry */}
        <div
          id="overall-progress-panel"
          className="mb-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B0B0F] p-3"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F7F3E9]">
              {allSlotsCompleted ? (
                <span className="text-[#6EE7B7]">ALL DRAWS COMPLETED</span>
              ) : (
                <>
                  Giorno attivo:{' '}
                  <span className="font-mono font-bold text-[#F3E5AB]">
                    {activeDayConfig.label}
                  </span>{' '}
                  <span className="text-[#F7F3E9]/60">
                    (Slot {currentSlotNumber}/{activeDayConfig.totalSlots})
                  </span>
                </>
              )}
            </span>
            <span className="font-mono text-xs font-bold text-[#D4AF37]">
              {completionPercent}%
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-all duration-500 ${
                allSlotsCompleted
                  ? 'bg-gradient-to-r from-[#087443] to-[#34D399]'
                  : 'bg-gradient-to-r from-[#8A6D1B] via-[#D4AF37] to-[#F3E5AB]'
              }`}
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#F7F3E9]/65">
            <span>
              Completati: <strong className="text-[#F7F3E9]">{totalAssignedSlots}/{TOTAL_SLOTS}</strong>
            </span>
            <span>
              Disponibili: <strong className="text-[#F3E5AB]">{remainingSlots}</strong>
            </span>
          </div>
        </div>

        {/* Chronological Day Cards */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          {DAY_SCHEDULE.map((day, idx) => {
            const assignedList = assignments[day.id];
            const assignedCount = assignedList.length;
            const isFull = assignedCount >= day.totalSlots;
            const isChronoActive = !allSlotsCompleted && activeDay === day.id;
            const isViewed = viewedDay === day.id;
            const isQueued = !isFull && !isChronoActive && idx > activeDayIndex;

            return (
              <button
                key={day.id}
                id={`day-card-${day.id.replace('/', '-')}`}
                type="button"
                disabled={isSpinning}
                onClick={() => onInspectDay(day.id)}
                className={`group relative rounded-xl border p-2.5 text-left transition ${
                  isChronoActive
                    ? 'border-[#D4AF37] bg-gradient-to-br from-[#272010] to-[#13110D] shadow-[0_0_20px_rgba(212,175,55,0.20)]'
                    : isViewed
                      ? 'border-[#D4AF37]/55 bg-[#19181D]'
                      : 'border-[#D4AF37]/20 bg-[#121216]/85 hover:border-[#D4AF37]/45 hover:bg-[#19181D]'
                } disabled:cursor-not-allowed`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-sm font-bold text-[#F3E5AB]">
                    {day.label}
                  </span>
                  {isFull ? (
                    <span className="inline-flex items-center gap-1 rounded bg-[#087443]/30 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Completato
                    </span>
                  ) : isChronoActive ? (
                    <span className="inline-flex items-center gap-1 rounded bg-[#D4AF37]/25 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F3E5AB]">
                      <Sparkles className="h-2.5 w-2.5" />
                      Attivo
                    </span>
                  ) : isQueued ? (
                    <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#F7F3E9]/45">
                      <Clock className="h-2.5 w-2.5" />
                      In coda
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#F7F3E9]/65">
                  <span>{day.title}</span>
                  <span className="font-mono font-semibold text-[#F7F3E9]/90">
                    {assignedCount}/{day.totalSlots}
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isFull ? 'bg-[#10B981]' : 'bg-[#D4AF37]'
                    }`}
                    style={{
                      width: `${(assignedCount / day.totalSlots) * 100}%`,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Inspected Day Slots Breakdown */}
        {(() => {
          const viewedConfig =
            DAY_SCHEDULE.find((d) => d.id === viewedDay) ?? DAY_SCHEDULE[0];
          const daySlots = assignments[viewedDay];
          const isViewedFull = daySlots.length >= viewedConfig.totalSlots;
          const isViewedActive = !allSlotsCompleted && viewedDay === activeDay;

          return (
            <div className="mt-3.5 rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0E]/85 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-[#F3E5AB]">
                  Slot del {viewedConfig.title}
                </span>
                <span className="font-mono text-[11px] text-[#F7F3E9]/60">
                  {daySlots.length} assegnati •{' '}
                  {viewedConfig.totalSlots - daySlots.length} disponibili
                </span>
              </div>

              {!isViewedActive && !allSlotsCompleted && (
                <div className="mb-2 rounded-lg border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-2.5 py-1.5 text-[11px] text-[#F3E5AB]/90">
                  {isViewedFull
                    ? `Data completata. La prossima estrazione avverrà automaticamente per il ${activeDayConfig.label}.`
                    : `In attesa dell’ordine cronologico: prima verrà completato il ${activeDayConfig.label}.`}
                </div>
              )}

              <div className="space-y-1.5">
                {Array.from(
                  { length: viewedConfig.totalSlots },
                  (_, idx) => idx + 1,
                ).map((slotNum) => {
                  const found = daySlots.find((s) => s.slotNumber === slotNum);
                  const isCurrentTarget =
                    isViewedActive &&
                    !found &&
                    slotNum === daySlots.length + 1;

                  return (
                    <div
                      key={slotNum}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition ${
                        found
                          ? 'border-[#D4AF37]/30 bg-[#151419]'
                          : isCurrentTarget
                            ? 'border-[#D4AF37]/65 bg-[#D4AF37]/12'
                            : 'border-white/5 bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                            found
                              ? 'bg-[#D4AF37] text-[#080808]'
                              : isCurrentTarget
                                ? 'border border-[#D4AF37] text-[#F3E5AB]'
                                : 'border border-white/15 text-[#F7F3E9]/40'
                          }`}
                        >
                          {slotNum}
                        </span>
                        {found ? (
                          <span className="truncate font-semibold text-[#F7F3E9]">
                            {found.studentName}
                          </span>
                        ) : (
                          <span
                            className={`italic ${
                              isCurrentTarget
                                ? 'text-[#F3E5AB]'
                                : 'text-[#F7F3E9]/35'
                            }`}
                          >
                            {isCurrentTarget
                              ? 'Prossimo slot da estrarre'
                              : isViewedActive
                                ? 'Slot disponibile'
                                : 'In attesa'}
                          </span>
                        )}
                      </div>

                      {found && (
                        <div className="ml-2 flex shrink-0 items-center gap-1.5">
                          {found.isManualChoice ? (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F3E5AB]">
                                <CalendarCheck className="h-3 w-3" />
                                Scelta
                              </span>
                              <button
                                type="button"
                                disabled={isSpinning}
                                onClick={() =>
                                  onRemoveManualAssignment(viewedDay, found.drawId)
                                }
                                title="Rimuovi assegnazione manuale"
                                className="rounded p-0.5 text-[#F7F3E9]/50 transition hover:bg-[#C8102E]/25 hover:text-[#FCA5A5] disabled:opacity-40"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <div className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#080808] px-2 py-0.5">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  found.winningColor === 'red'
                                    ? 'bg-[#C8102E]'
                                    : 'border border-[#D4AF37]/70 bg-[#111114]'
                                }`}
                              />
                              <span className="font-mono text-[11px] font-bold text-[#F3E5AB]">
                                {found.winningNumber}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!isViewedFull && availableParticipants.length > 0 && (
                <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2.5">
                  <select
                    aria-label={`Assegna manualmente al ${viewedConfig.label}`}
                    value={
                      availableParticipants.includes(selectedStudentForDay)
                        ? selectedStudentForDay
                        : ''
                    }
                    disabled={isSpinning}
                    onChange={(e) => setSelectedStudentForDay(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0D] px-2.5 py-1.5 text-xs text-[#F7F3E9] focus:border-[#D4AF37] focus:outline-none disabled:opacity-40"
                  >
                    <option value="">
                      + Chi sceglie il {viewedConfig.label}...
                    </option>
                    {availableParticipants.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={
                      isSpinning ||
                      !availableParticipants.includes(selectedStudentForDay)
                    }
                    onClick={() => {
                      if (!selectedStudentForDay) return;
                      onAssignToDay(viewedDay, selectedStudentForDay);
                      setSelectedStudentForDay('');
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#F3E5AB] transition hover:bg-[#D4AF37]/30 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Assegna</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Remaining Participants Panel */}
      <section className="casino-panel flex flex-1 flex-col rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-display text-sm font-bold tracking-[0.1em] text-[#F3E5AB]">
              PARTECIPANTI RIMANENTI
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenSetup}
            disabled={isSpinning}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#17151A] px-2.5 py-1 text-[11px] font-semibold text-[#F3E5AB] transition hover:border-[#D4AF37] disabled:opacity-40"
          >
            {canEditParticipants ? (
              <>
                <Edit3 className="h-3 w-3" />
                <span>Modifica</span>
              </>
            ) : (
              <>
                <Lock className="h-3 w-3 text-[#D4AF37]/70" />
                <span>Elenco</span>
              </>
            )}
          </button>
        </div>

        {participants.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#D4AF37]/30 bg-[#0B0B0E]/60 px-4 py-7 text-center">
            <p className="text-sm font-medium text-[#F7F3E9]/85">
              Nessuno studente inserito
            </p>
            <p className="mt-1 text-xs text-[#F7F3E9]/50">
              Inserisci manualmente i nomi o importa un file TXT/CSV per iniziare
              le estrazioni.
            </p>
            <button
              type="button"
              onClick={onOpenSetup}
              className="mt-3.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2 text-xs font-bold text-[#F3E5AB] transition hover:bg-[#D4AF37]/25"
            >
              Inserisci Nomi
            </button>
          </div>
        ) : (
          <>
            {participants.length < 20 && (
              <div className="mb-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                Hai inserito {participants.length} studenti. Per assegnare tutti i
                20 slot senza ripetizioni servono almeno 20 nomi.
              </div>
            )}

            {availableParticipants.length > 6 && (
              <div className="relative mb-2.5">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D4AF37]/60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca partecipante..."
                  className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0D] py-1.5 pl-8 pr-3 text-xs text-[#F7F3E9] placeholder-[#F7F3E9]/35 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            )}

            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#F7F3E9]/65">
                <span>
                  Disponibilità per{' '}
                  <strong className="font-mono text-[#F3E5AB]">
                    {viewedConfig.label}
                  </strong>
                </span>
                {absentRemainingCount > 0 && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                    {absentRemainingCount} assenti
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#F7F3E9]/40">
                Clicca per segnare assenza
              </span>
            </div>

            <div className="casino-scroll max-h-[250px] space-y-1.5 overflow-y-auto pr-1">
              {filteredRemaining.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#F7F3E9]/50">
                  {availableParticipants.length === 0
                    ? 'Tutti i partecipanti sono già stati estratti.'
                    : 'Nessun risultato trovato.'}
                </p>
              ) : (
                filteredRemaining.map((name, idx) => {
                  const isAbsent = absentForViewedDay.has(name);
                  return (
                    <div
                      key={name}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                        isAbsent
                          ? 'border-amber-500/30 bg-amber-500/8'
                          : 'border-white/8 bg-[#121216]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[10px] text-[#D4AF37]/60">
                          #{idx + 1}
                        </span>
                        <span
                          className={`truncate font-medium ${
                            isAbsent
                              ? 'text-[#F7F3E9]/45 line-through'
                              : 'text-[#F7F3E9]/90'
                          }`}
                        >
                          {name}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={isSpinning}
                        onClick={() => onToggleAbsence(viewedDay, name)}
                        title={
                          isAbsent
                            ? `Segna presente il ${viewedConfig.label}`
                            : `Segna assente il ${viewedConfig.label}`
                        }
                        className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isAbsent
                            ? 'border-amber-500/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                            : 'border-white/10 bg-white/[0.03] text-[#F7F3E9]/60 hover:border-[#D4AF37]/45 hover:text-[#F3E5AB]'
                        }`}
                      >
                        {isAbsent ? (
                          <>
                            <UserX className="h-3 w-3" />
                            <span>Assente</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3 w-3" />
                            <span>Presente</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </section>
    </aside>
  );
}
