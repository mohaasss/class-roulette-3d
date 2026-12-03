import { History, Undo2, X } from 'lucide-react';
import type { DrawHistoryEntry } from '../types/roulette';

interface HistoryModalProps {
  isOpen: boolean;
  history: readonly DrawHistoryEntry[];
  isSpinning: boolean;
  onClose: () => void;
  onUndoLastDraw: () => void;
}

export function HistoryModal({
  isOpen,
  history,
  isSpinning,
  onClose,
  onUndoLastDraw,
}: HistoryModalProps) {
  if (!isOpen) return null;

  const reversed = [...history].reverse();

  return (
    <div
      id="history-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="casino-panel-elevated flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15">
              <History className="h-4 w-4 text-[#D4AF37]" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-[0.1em] text-[#F3E5AB] sm:text-lg">
                CRONOLOGIA ESTRAZIONI
              </h2>
              <p className="text-xs text-[#F7F3E9]/60">
                Registro completo di tutti i giri (inclusi eventuali 0 Verde)
              </p>
            </div>
          </div>

          <button
            id="btn-close-history"
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-1.5 text-[#F7F3E9]/70 transition hover:border-[#D4AF37]/50 hover:text-[#F7F3E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="casino-scroll flex-1 overflow-y-auto p-5 sm:p-6">
          {reversed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4AF37]/25 py-12 text-center text-sm text-[#F7F3E9]/55">
              Nessuna estrazione registrata finora.
            </div>
          ) : (
            <div className="space-y-2.5">
              {reversed.map((entry) => {
                const badgeClass =
                  entry.winningColor === 'green'
                    ? 'border-[#34D399]/60 bg-[#087443] text-[#ECFDF5]'
                    : entry.winningColor === 'red'
                      ? 'border-[#F87171]/60 bg-[#C8102E] text-[#FEF2F2]'
                      : 'border-[#D4AF37]/60 bg-[#141418] text-[#F3E5AB]';

                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#111115] px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold ${badgeClass}`}
                      >
                        {entry.winningNumber}
                      </div>

                      <div className="min-w-0">
                        {entry.isRespin ? (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#6EE7B7]">
                              0 Verde — Giro automatico
                            </span>
                            <span className="rounded bg-[#087443]/30 px-2 py-0.5 font-mono text-[10px] text-[#A7F3D0]">
                              Nessuno slot consumato
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-bold text-[#F3E5AB]">
                              {entry.winnerName}
                            </span>
                            <span className="rounded border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F3E5AB]">
                              {entry.dayId} • Slot {entry.slotNumber}
                            </span>
                          </div>
                        )}

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#F7F3E9]/55">
                          <span>Giro #{entry.sequence}</span>
                          <span>•</span>
                          <span>
                            Rosso: <strong className="text-[#FCA5A5]">{entry.redCandidate}</strong>
                          </span>
                          <span>vs</span>
                          <span>
                            Nero: <strong className="text-[#F7F3E9]/85">{entry.blackCandidate}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="font-mono text-[11px] text-[#F7F3E9]/45">
                      {new Date(entry.timestamp).toLocaleTimeString('it-IT', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#D4AF37]/20 bg-[#0A0A0D] px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={onUndoLastDraw}
            disabled={isSpinning || history.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#17151A] px-4 py-2 text-xs font-semibold text-[#F3E5AB] transition hover:border-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Annulla ultima estrazione</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-[#161519] px-5 py-2 text-xs font-bold text-[#F7F3E9] transition hover:border-[#D4AF37]"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
