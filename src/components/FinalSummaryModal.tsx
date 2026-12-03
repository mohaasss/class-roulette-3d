import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DAY_SCHEDULE, TOTAL_SLOTS } from '../constants/wheel';
import type { AssignmentsByDay } from '../types/roulette';

interface FinalSummaryModalProps {
  isOpen: boolean;
  assignments: AssignmentsByDay;
  totalAssignedSlots: number;
  allSlotsCompleted: boolean;
  onClose: () => void;
  onExportCsv: () => void;
  onRequestReset: () => void;
}

export function FinalSummaryModal({
  isOpen,
  assignments,
  totalAssignedSlots,
  allSlotsCompleted,
  onClose,
  onExportCsv,
  onRequestReset,
}: FinalSummaryModalProps) {
  const [copied, setCopied] = useState(false);

  const duplicateCheck = useMemo(() => {
    const names: string[] = [];
    for (const day of DAY_SCHEDULE) {
      for (const s of assignments[day.id]) {
        names.push(s.studentName);
      }
    }
    const unique = new Set(names.map((n) => n.toLocaleLowerCase('it-IT')));
    return {
      total: names.length,
      hasDuplicates: unique.size !== names.length,
    };
  }, [assignments]);

  if (!isOpen) return null;

  const handleCopySummary = async () => {
    const lines: string[] = [
      'CLASS ROULETTE 3D — RIEPILOGO ESTRAZIONI',
      '',
    ];
    for (const day of DAY_SCHEDULE) {
      lines.push(`${day.label} (${day.title}) – ${day.totalSlots} partecipanti`);
      const list = assignments[day.id];
      for (let slot = 1; slot <= day.totalSlots; slot += 1) {
        const found = list.find((s) => s.slotNumber === slot);
        lines.push(
          `  Slot ${slot}: ${found ? `${found.studentName} (#${found.winningNumber} ${found.winningColor === 'red' ? 'Rosso' : 'Nero'})` : '— Non assegnato —'}`,
        );
      }
      lines.push('');
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <div
      id="final-summary-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/85 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="casino-panel-elevated flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D4AF37]/50 bg-gradient-to-b from-[#33270D] to-[#151005] shadow-[0_0_20px_rgba(212,175,55,0.28)]">
              <Trophy className="h-5 w-5 text-[#F3E5AB]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-[0.12em] text-[#F3E5AB] sm:text-xl">
                {allSlotsCompleted
                  ? 'ALL DRAWS COMPLETED'
                  : 'RIEPILOGO ASSEGNAZIONI'}
              </h2>
              <p className="text-xs text-[#F7F3E9]/70">
                {allSlotsCompleted
                  ? `Tutti i ${TOTAL_SLOTS} slot sono stati assegnati nelle quattro date previste.`
                  : `Progresso attuale: ${totalAssignedSlots} su ${TOTAL_SLOTS} slot assegnati.`}
              </p>
            </div>
          </div>

          <button
            id="btn-close-summary"
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-1.5 text-[#F7F3E9]/70 transition hover:border-[#D4AF37]/50 hover:text-[#F7F3E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Integrity Verification Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/15 bg-[#0B0B0F] px-5 py-2.5 text-xs sm:px-7">
          <div className="flex items-center gap-2 text-[#6EE7B7]">
            <ShieldCheck className="h-4 w-4" />
            <span>
              Verifica integrità:{' '}
              <strong>
                {duplicateCheck.hasDuplicates
                  ? 'Rilevati duplicati'
                  : '0 ripetizioni tra i giorni'}
              </strong>
            </span>
          </div>

          <span className="font-mono text-xs font-bold text-[#F3E5AB]">
            {totalAssignedSlots} / {TOTAL_SLOTS} SLOT COMPLETATI
          </span>
        </div>

        {/* 4-Day Grid */}
        <div className="casino-scroll flex-1 overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DAY_SCHEDULE.map((day) => {
              const slots = assignments[day.id];
              const isFull = slots.length >= day.totalSlots;

              return (
                <div
                  key={day.id}
                  className="rounded-2xl border border-[#D4AF37]/30 bg-[#101014] p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div>
                      <h3 className="font-display text-base font-bold tracking-wider text-[#F3E5AB]">
                        {day.label} – {day.totalSlots} partecipanti
                      </h3>
                      <p className="text-[11px] text-[#F7F3E9]/55">
                        {day.title}
                      </p>
                    </div>
                    {isFull ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#087443]/30 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#6EE7B7]">
                        <CheckCircle2 className="h-3 w-3" />
                        COMPLETATO
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#F3E5AB]">
                        {slots.length}/{day.totalSlots}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {Array.from(
                      { length: day.totalSlots },
                      (_, idx) => idx + 1,
                    ).map((slotNum) => {
                      const found = slots.find((s) => s.slotNumber === slotNum);
                      return (
                        <div
                          key={slotNum}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                            found
                              ? 'border-[#D4AF37]/25 bg-[#16151B]'
                              : 'border-white/5 bg-white/[0.02]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono text-[11px] font-bold text-[#D4AF37]">
                              Slot {slotNum}
                            </span>
                            {found ? (
                              <span className="truncate font-semibold text-[#F7F3E9]">
                                {found.studentName}
                              </span>
                            ) : (
                              <span className="italic text-[#F7F3E9]/35">
                                Da assegnare
                              </span>
                            )}
                          </div>

                          {found && (
                            <span
                              className={`ml-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                                found.isManualChoice
                                  ? 'border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F3E5AB]'
                                  : found.winningColor === 'red'
                                    ? 'bg-[#C8102E]/30 text-[#FECACA]'
                                    : 'border border-[#D4AF37]/40 bg-[#080808] text-[#F3E5AB]'
                              }`}
                            >
                              {found.isManualChoice
                                ? 'SCELTA DATA'
                                : `#${found.winningNumber} ${found.winningColor === 'red' ? 'ROSSO' : 'NERO'}`}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#D4AF37]/20 bg-[#0A0A0D] px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-summary-export-csv"
              type="button"
              onClick={onExportCsv}
              disabled={totalAssignedSlots === 0}
              className="gold-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider"
            >
              <Download className="h-4 w-4" />
              <span>Esporta CSV</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              disabled={totalAssignedSlots === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#161519] px-4 py-2.5 text-xs font-semibold text-[#F3E5AB] transition hover:border-[#D4AF37] disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  <span>Copiato!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copia elenco</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRequestReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8102E]/50 bg-[#C8102E]/15 px-4 py-2.5 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#C8102E]/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ricomincia da zero</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-[#161519] px-5 py-2.5 text-xs font-bold text-[#F7F3E9] transition hover:border-[#D4AF37]"
            >
              Chiudi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
