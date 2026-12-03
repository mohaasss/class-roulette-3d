import { Camera, Play, Shuffle, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { TOTAL_SLOTS } from '../constants/wheel';
import type { LiveBallTelemetry } from '../hooks/useClassRoulette';
import type {
  CameraPreset,
  CandidatePair,
  DayConfig,
  SpinPhase,
  SpinPlan,
} from '../types/roulette';

interface SpinStageOverlayProps {
  activeDayConfig: DayConfig;
  currentSlotNumber: number | null;
  totalAssignedSlots: number;
  remainingSlots: number;
  completionPercent: number;
  allSlotsCompleted: boolean;
  participantsCount: number;
  availableCount: number;
  eligibleCount: number;
  spinPhase: SpinPhase;
  isSpinning: boolean;
  activePlan: SpinPlan | null;
  pendingPair: CandidatePair | null;
  lastResultPlan: SpinPlan | null;
  liveBall: LiveBallTelemetry;
  cameraPreset: CameraPreset;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  onShufflePair: () => void;
  onStartSpin: () => void;
  onNextDraw: () => void;
  onOpenSetup: () => void;
  onOpenSummary: () => void;
}

function getPhaseLabel(phase: SpinPhase): string {
  switch (phase) {
    case 'spinning':
      return 'Lancio ad alta velocità sulla pista...';
    case 'dropping':
      return 'Caduta verso le losanghe dorate...';
    case 'settling':
      return 'Rimbalzi tra i settori...';
    case 'respin-notice':
      return '0 Verde! Nuova estrazione automatica...';
    case 'result':
      return 'Pallina ferma nel settore vincente';
    case 'day-transition':
      return 'Passaggio automatico al giorno successivo...';
    default:
      return 'Pronto per il prossimo giro';
  }
}

export function SpinStageOverlay({
  activeDayConfig,
  currentSlotNumber,
  totalAssignedSlots,
  remainingSlots,
  completionPercent,
  allSlotsCompleted,
  participantsCount,
  availableCount,
  eligibleCount,
  spinPhase,
  isSpinning,
  activePlan,
  pendingPair,
  lastResultPlan,
  liveBall,
  cameraPreset,
  onChangeCameraPreset,
  onShufflePair,
  onStartSpin,
  onNextDraw,
  onOpenSetup,
  onOpenSummary,
}: SpinStageOverlayProps) {
  const displayPlan = activePlan ?? lastResultPlan;
  const duelPair: CandidatePair | null =
    displayPlan ?? (spinPhase === 'idle' && !allSlotsCompleted ? pendingPair : null);
  const isPreSpinPreview = !displayPlan && duelPair !== null;

  const ballColorDot =
    liveBall.color === 'green'
      ? 'bg-[#087443] border-[#34D399]'
      : liveBall.color === 'red'
        ? 'bg-[#C8102E] border-[#F87171]'
        : 'bg-[#111114] border-[#D4AF37]';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Stage HUD: Active Chronological Day/Slot + Progress + Camera Angles */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0D]/85 px-4 py-2 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2 w-2 rounded-full ${
                allSlotsCompleted
                  ? 'bg-[#10B981] shadow-[0_0_8px_#10B981]'
                  : 'bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]'
              }`}
            />
            {allSlotsCompleted ? (
              <span className="font-mono text-xs font-bold tracking-wider text-[#6EE7B7]">
                ALL DRAWS COMPLETED • {TOTAL_SLOTS}/{TOTAL_SLOTS} (100%)
              </span>
            ) : (
              <span className="font-mono text-xs font-semibold tracking-wider text-[#F7F3E9]">
                ATTIVO:{' '}
                <span className="text-[#F3E5AB]">
                  {activeDayConfig.label} ({activeDayConfig.title})
                </span>
                <span className="mx-2 text-[#D4AF37]/50">•</span>
                SLOT{' '}
                <span className="text-[#F3E5AB]">
                  {currentSlotNumber ?? activeDayConfig.totalSlots}/
                  {activeDayConfig.totalSlots}
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[10px] font-mono text-[#F7F3E9]/65">
            <span>Completati: {totalAssignedSlots}/{TOTAL_SLOTS}</span>
            <span>•</span>
            <span>Disponibili: {remainingSlots}</span>
            <span>•</span>
            <span className="font-bold text-[#D4AF37]">{completionPercent}%</span>
          </div>
        </div>

        {/* Camera Angle Controls */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#D4AF37]/25 bg-[#0A0A0D]/80 p-1 backdrop-blur-md">
          <Camera className="ml-2 mr-1 h-3.5 w-3.5 text-[#D4AF37]/80" />
          {(
            [
              { id: 'classic', label: 'Classica' },
              { id: 'overhead', label: 'Alto' },
              { id: 'closeup', label: 'Vicino' },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onChangeCameraPreset(cam.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                cameraPreset === cam.id
                  ? 'bg-[#D4AF37] text-[#080808]'
                  : 'text-[#F7F3E9]/70 hover:text-[#F7F3E9]'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Stage HUD: Candidates Duel + Live Ball Indicator + Primary CTA */}
      <div className="flex flex-col items-center gap-3">
        {/* Candidates at stake before, during, or right after spin */}
        {duelPair && (
          <div className="pointer-events-auto grid w-full max-w-2xl grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0D]/88 px-3 py-2.5 backdrop-blur-md shadow-[0_14px_40px_rgba(0,0,0,0.8)] sm:gap-4 sm:px-5">
            {/* Red Candidate */}
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 transition ${
                spinPhase === 'result' && displayPlan?.winningColor === 'red'
                  ? 'border-[#F3E5AB] bg-[#C8102E]/35 shadow-[0_0_24px_rgba(200,16,46,0.45)]'
                  : 'border-[#C8102E]/45 bg-[#C8102E]/15'
              }`}
            >
              <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40 bg-[#C8102E]" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FCA5A5]">
                  Rosso
                </div>
                <div className="truncate text-xs font-bold text-[#F7F3E9] sm:text-sm">
                  {duelPair.redCandidate}
                </div>
              </div>
            </div>

            {/* Center Live Ball Indicator or Pre-Spin VS + Shuffle */}
            <div className="flex flex-col items-center px-1 text-center">
              {isPreSpinPreview ? (
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border border-[#D4AF37]/45 bg-[#141318] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#F3E5AB]">
                    VS
                  </span>
                  {eligibleCount >= 2 && (
                    <button
                      id="btn-shuffle-pair"
                      type="button"
                      onClick={onShufflePair}
                      title="Cambia coppia Rosso/Nero"
                      aria-label="Cambia coppia Rosso/Nero"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#18161C] text-[#F3E5AB] transition hover:border-[#D4AF37] hover:bg-[#242018]"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div
                  id="live-ball-indicator"
                  className="flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#141318] px-3 py-1"
                >
                  <span className={`h-3 w-3 rounded-full border ${ballColorDot}`} />
                  <span className="font-mono text-sm font-bold tabular-nums text-[#F3E5AB]">
                    {liveBall.number}
                  </span>
                </div>
              )}
              <span className="mt-1 hidden text-[10px] font-medium tracking-wide text-[#F7F3E9]/65 sm:block">
                {getPhaseLabel(spinPhase)}
              </span>
            </div>

            {/* Black Candidate */}
            <div
              className={`flex items-center justify-end gap-2.5 rounded-xl border px-3 py-2 text-right transition ${
                spinPhase === 'result' && displayPlan?.winningColor === 'black'
                  ? 'border-[#F3E5AB] bg-[#24242C]/90 shadow-[0_0_24px_rgba(212,175,55,0.35)]'
                  : 'border-white/15 bg-[#16161B]/80'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F7F3E9]/65">
                  Nero
                </div>
                <div className="truncate text-xs font-bold text-[#F7F3E9] sm:text-sm">
                  {duelPair.blackCandidate}
                </div>
              </div>
              <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#D4AF37]/60 bg-[#0B0B0E]" />
            </div>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          {participantsCount === 0 ? (
            <button
              id="btn-stage-setup"
              type="button"
              onClick={onOpenSetup}
              className="gold-cta inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 font-display text-sm font-extrabold tracking-[0.14em] sm:text-base"
            >
              <UserPlus className="h-5 w-5" />
              <span>INSERISCI STUDENTI PER INIZIARE</span>
            </button>
          ) : allSlotsCompleted && !lastResultPlan ? (
            <button
              id="btn-stage-summary"
              type="button"
              onClick={onOpenSummary}
              className="gold-cta inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 font-display text-sm font-extrabold tracking-[0.14em] sm:text-base"
            >
              <Trophy className="h-5 w-5" />
              <span>ALL DRAWS COMPLETED — RIEPILOGO</span>
            </button>
          ) : spinPhase === 'result' && lastResultPlan ? (
            <button
              id="btn-stage-next-draw"
              type="button"
              onClick={onNextDraw}
              className="gold-cta inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 font-display text-sm font-extrabold tracking-[0.15em] sm:text-base"
            >
              <Sparkles className="h-5 w-5" />
              <span>NEXT DRAW</span>
            </button>
          ) : (
            <button
              id="btn-start-spin"
              type="button"
              onClick={onStartSpin}
              disabled={
                isSpinning ||
                availableCount === 0 ||
                eligibleCount === 0 ||
                allSlotsCompleted
              }
              className="gold-cta inline-flex items-center gap-3 rounded-full px-9 py-3.5 font-display text-sm font-extrabold tracking-[0.18em] sm:text-base"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                {spinPhase === 'respin-notice'
                  ? '0 VERDE — NUOVO GIRO...'
                  : spinPhase === 'day-transition'
                    ? 'CAMBIO DATA IN CORSO...'
                    : isSpinning
                      ? 'ROULETTE IN CORSO...'
                      : availableCount === 0
                        ? 'NESSUN PARTECIPANTE RIMASTO'
                        : eligibleCount === 0
                          ? `TUTTI ASSENTI IL ${activeDayConfig.label}`
                          : 'START SPIN'}
              </span>
            </button>
          )}
        </div>

        {/* Helpful subtle rule hint when idle & participants ready */}
        {!displayPlan && participantsCount > 0 && !allSlotsCompleted && (
          <p className="rounded-full bg-[#080808]/75 px-3.5 py-1 text-[11px] text-[#F7F3E9]/60 backdrop-blur-sm">
            Rosso = 1° estratto • Nero = 2° estratto •{' '}
            <span className="font-semibold text-[#34D399]">0 Verde</span> = Giro
            automatico gratuito
          </p>
        )}
      </div>
    </div>
  );
}
