import gsap from 'gsap';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { DayTransitionInfo } from '../types/roulette';

interface DayTransitionOverlayProps {
  transition: DayTransitionInfo | null;
  onDismiss: () => void;
}

export function DayTransitionOverlay({
  transition,
  onDismiss,
}: DayTransitionOverlayProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!transition || !cardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0.5, scale: 0.94, y: 14 },
        { opacity: 1, scale: 1, y: 0, duration: 0.36, ease: 'power3.out' },
      );
    }, cardRef);
    return () => ctx.revert();
  }, [transition]);

  if (!transition) return null;

  return (
    <div
      id="day-transition-overlay"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060608]/80 p-4 backdrop-blur-md"
    >
      <div
        ref={cardRef}
        className="casino-panel-elevated relative w-full max-w-lg overflow-hidden rounded-3xl p-7 text-center sm:p-9"
      >
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#D4AF37]/20 blur-3xl" />

        <div className="relative flex flex-col items-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#10B981]/60 bg-[#087443]/30 shadow-[0_0_24px_rgba(8,116,67,0.45)]">
            <CheckCircle2 className="h-7 w-7 text-[#6EE7B7]" />
          </div>

          <p className="font-mono text-xs font-bold uppercase tracking-[0.26em] text-[#6EE7B7]">
            GIORNO COMPLETATO
          </p>

          <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[0.1em] text-[#F3E5AB] sm:text-3xl">
            {transition.completedDay.title.toUpperCase()} COMPLETATO
          </h2>

          <div className="my-5 h-px w-48 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />

          <div className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/45 bg-[#12100C] px-5 py-3.5 shadow-inner">
            <ArrowRight className="h-5 w-5 text-[#D4AF37]" />
            <div className="text-left">
              <div className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F3E5AB]">
                PROSSIMA DATA: {transition.nextDay.title.toUpperCase()}
              </div>
              <div className="mt-0.5 text-xs text-[#F7F3E9]/70">
                {transition.nextDay.label} • {transition.nextDay.totalSlots} slot
                pronti per l’estrazione
              </div>
            </div>
          </div>

          <button
            id="btn-dismiss-day-transition"
            type="button"
            onClick={onDismiss}
            className="mt-6 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-6 py-2 text-xs font-bold uppercase tracking-widest text-[#F3E5AB] transition hover:bg-[#D4AF37]/25"
          >
            Continua subito
          </button>
        </div>
      </div>
    </div>
  );
}
