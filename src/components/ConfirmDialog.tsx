import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  hasParticipants: boolean;
  onCancel: () => void;
  onResetDrawsOnly: () => void;
  onResetAll: () => void;
}

export function ConfirmDialog({
  isOpen,
  hasParticipants,
  onCancel,
  onResetDrawsOnly,
  onResetAll,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      id="confirm-reset-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/85 p-4 backdrop-blur-md"
    >
      <div className="casino-panel-elevated w-full max-w-md rounded-3xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C8102E]/50 bg-[#C8102E]/20">
              <AlertTriangle className="h-5 w-5 text-[#FCA5A5]" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-wider text-[#F3E5AB]">
                CONFERMA RESET
              </h2>
              <p className="text-xs text-[#F7F3E9]/65">
                Scegli come ripristinare la sessione corrente
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/10 p-1 text-[#F7F3E9]/60 hover:text-[#F7F3E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#F7F3E9]/75">
          Questa azione eliminerà le assegnazioni e la cronologia salvata in
          locale. Puoi scegliere se mantenere l’elenco degli studenti o
          cancellare tutto completamente.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          {hasParticipants && (
            <button
              id="btn-confirm-reset-draws"
              type="button"
              onClick={onResetDrawsOnly}
              className="w-full rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2.5 text-xs font-bold text-[#F3E5AB] transition hover:bg-[#D4AF37]/25"
            >
              Azzera solo le estrazioni (mantieni elenco studenti)
            </button>
          )}

          <button
            id="btn-confirm-reset-all"
            type="button"
            onClick={onResetAll}
            className="w-full rounded-xl border border-[#C8102E]/70 bg-[#C8102E]/25 px-4 py-2.5 text-xs font-bold text-[#FECACA] transition hover:bg-[#C8102E]/40"
          >
            Reset All — Cancella tutto e ricomincia da zero
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-white/15 bg-[#151418] px-4 py-2.5 text-xs font-semibold text-[#F7F3E9]/80 transition hover:border-white/30"
          >
            Annulla
          </button>
        </div>
      </div>
    </div>
  );
}
