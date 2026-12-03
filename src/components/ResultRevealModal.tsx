import gsap from 'gsap';
import { RefreshCw, Sparkles, Trophy, Undo2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DAY_SCHEDULE } from '../constants/wheel';
import type { SpinPlan } from '../types/roulette';

interface ResultRevealModalProps {
  plan: SpinPlan | null;
  allSlotsCompleted: boolean;
  onNextDraw: () => void;
  onUndoLastDraw: () => void;
}

export function ResultRevealModal({
  plan,
  allSlotsCompleted,
  onNextDraw,
  onUndoLastDraw,
}: ResultRevealModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!plan || !cardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.86, y: 26 },
        { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(1.4)' },
      );
      if (nameRef.current) {
        gsap.fromTo(
          nameRef.current,
          { opacity: 0.4, y: 10, scale: 0.95 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            ease: 'back.out(1.3)',
          },
        );
      }
    }, cardRef);
    return () => ctx.revert();
  }, [plan]);

  if (!plan) return null;

  const dayCfg =
    DAY_SCHEDULE.find((d) => d.id === plan.dayId) ?? DAY_SCHEDULE[0];

  if (plan.isRespin) {
    return (
      <div
        id="zero-respin-overlay"
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#060608]/70 p-4 backdrop-blur-sm"
      >
        <div
          ref={cardRef}
          className="casino-panel-elevated relative w-full max-w-md overflow-hidden rounded-3xl border-[#087443]/70 p-7 text-center"
        >
          <div className="pointer-events-none absolute -top-20 left-1/2 h-44 w-64 -translate-x-1/2 rounded-full bg-[#087443]/30 blur-3xl" />

          <div className="relative flex flex-col items-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#34D399] bg-[#087443] font-display text-3xl font-extrabold text-[#F7F3E9] shadow-[0_0_28px_rgba(8,116,67,0.7)]">
              0
            </div>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#6EE7B7]">
              ZERO VERDE — EVENTO SPECIALE
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-wider text-[#F7F3E9]">
              NUOVA ESTRAZIONE AUTOMATICA
            </h2>
            <p className="mt-2.5 text-sm text-[#F7F3E9]/75">
              La pallina si è fermata sullo zero verde. Nessuno slot è stato
              consumato: la roulette sta avviando un nuovo giro automatico.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#34D399]/40 bg-[#087443]/25 px-4 py-1.5 text-xs font-semibold text-[#A7F3D0]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span>Preparazione nuovo lancio...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isRed = plan.winningColor === 'red';

  return (
    <div
      id="result-reveal-overlay"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060608]/75 p-4 backdrop-blur-sm"
    >
      <div
        ref={cardRef}
        className="casino-panel-elevated relative w-full max-w-lg overflow-hidden rounded-3xl p-6 text-center sm:p-8"
      >
        {/* Spotlight Ambient Glow matching winning color + gold */}
        <div
          className={`pointer-events-none absolute -top-24 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full blur-3xl ${
            isRed ? 'bg-[#C8102E]/30' : 'bg-[#D4AF37]/20'
          }`}
        />

        <div className="relative flex flex-col items-center">
          {/* Winning Roulette Chip */}
          <div className="mb-3 flex items-center gap-3">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-full border-2 font-display text-2xl font-extrabold text-[#F7F3E9] shadow-lg ${
                isRed
                  ? 'border-[#F3E5AB] bg-[#C8102E] shadow-[0_0_26px_rgba(200,16,46,0.6)]'
                  : 'border-[#D4AF37] bg-[#111114] shadow-[0_0_26px_rgba(212,175,55,0.35)]'
              }`}
            >
              {plan.winningNumber}
            </div>
          </div>

          {/* Winning Color Highlight Pill */}
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] ${
              isRed
                ? 'border-[#F87171]/50 bg-[#C8102E]/25 text-[#FECACA]'
                : 'border-[#D4AF37]/50 bg-[#1B1B20] text-[#F3E5AB]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isRed ? 'bg-[#EF4444]' : 'border border-[#D4AF37] bg-[#080808]'
              }`}
            />
            <span>COLORE VINCENTE: {isRed ? 'ROSSO' : 'NERO'}</span>
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Studente Estratto
          </p>

          {/* Extracted Student Name */}
          <div
            ref={nameRef}
            id="result-winner-name"
            className="mt-1.5 w-full rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-b from-[#1D1912] to-[#0D0C09] px-5 py-4 shadow-inner"
          >
            <div className="font-display text-2xl font-extrabold tracking-wide text-[#F3E5AB] sm:text-4xl">
              {plan.winnerName}
            </div>
          </div>

          {/* Duel Recap: Red vs Black */}
          <div className="mt-3 flex w-full items-center justify-center gap-2 text-xs text-[#F7F3E9]/70">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                isRed
                  ? 'border-[#F87171]/60 bg-[#C8102E]/25 font-bold text-[#FECACA]'
                  : 'border-white/10 bg-[#141418] text-[#F7F3E9]/55'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#C8102E]" />
              Rosso: {plan.redCandidate}
            </span>
            <span className="text-[#D4AF37]/60">vs</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                !isRed
                  ? 'border-[#D4AF37]/60 bg-[#22201A] font-bold text-[#F3E5AB]'
                  : 'border-white/10 bg-[#141418] text-[#F7F3E9]/55'
              }`}
            >
              <span className="h-2 w-2 rounded-full border border-[#D4AF37]/70 bg-[#080808]" />
              Nero: {plan.blackCandidate}
            </span>
          </div>

          {/* Assigned Day & Slot Details */}
          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#101014] px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#F7F3E9]/55">
                Giorno Assegnato
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#F3E5AB]">
                {dayCfg.label}
              </div>
              <div className="text-[11px] text-[#F7F3E9]/60">{dayCfg.title}</div>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#101014] px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#F7F3E9]/55">
                Slot Assegnato
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#F3E5AB]">
                Slot {plan.slotNumber} / {dayCfg.totalSlots}
              </div>
              <div className="text-[11px] text-[#F7F3E9]/60">
                Salvato automaticamente
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              id="btn-modal-next-draw"
              type="button"
              onClick={onNextDraw}
              className="gold-cta inline-flex flex-1 items-center justify-center gap-2 rounded-full px-7 py-3.5 font-display text-sm font-extrabold tracking-[0.16em]"
            >
              {allSlotsCompleted ? (
                <>
                  <Trophy className="h-4 w-4" />
                  <span>ALL DRAWS COMPLETED</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>NEXT DRAW</span>
                </>
              )}
            </button>

            <button
              id="btn-modal-undo"
              type="button"
              onClick={onUndoLastDraw}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#151418] px-5 py-3 text-xs font-semibold text-[#F7F3E9]/80 transition hover:border-[#D4AF37] hover:text-[#F7F3E9]"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Annulla</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
