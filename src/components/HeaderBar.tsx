import {
  ClipboardList,
  Download,
  History,
  Maximize2,
  Minimize2,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TOTAL_SLOTS } from '../constants/wheel';

interface HeaderBarProps {
  totalParticipants: number;
  remainingParticipants: number;
  totalAssignedSlots: number;
  historyCount: number;
  soundEnabled: boolean;
  isFullscreen: boolean;
  isSpinning: boolean;
  allSlotsCompleted: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onOpenSetup: () => void;
  onOpenHistory: () => void;
  onOpenSummary: () => void;
  onExportCsv: () => void;
  onRequestReset: () => void;
}

export function HeaderBar({
  totalParticipants,
  remainingParticipants,
  totalAssignedSlots,
  historyCount,
  soundEnabled,
  isFullscreen,
  isSpinning,
  allSlotsCompleted,
  onToggleSound,
  onToggleFullscreen,
  onOpenSetup,
  onOpenHistory,
  onOpenSummary,
  onExportCsv,
  onRequestReset,
}: HeaderBarProps) {
  return (
    <header className="relative z-20 border-b border-[#D4AF37]/25 bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        {/* Brand Title */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-gradient-to-b from-[#2A1F0A] to-[#0D0A04] shadow-[0_0_20px_rgba(212,175,55,0.22)]">
            <span className="h-6 w-6 rounded-full border-2 border-[#D4AF37] bg-[#C8102E] shadow-inner" />
            <span className="absolute h-2 w-2 rounded-full bg-[#F3E5AB]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-xl font-extrabold tracking-[0.14em] text-[#F3E5AB] sm:text-2xl">
                CLASS ROULETTE
              </h1>
              <span className="hidden rounded border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37] sm:inline-block">
                Las Vegas 3D
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <p className="text-xs font-medium tracking-[0.06em] text-[#F7F3E9]/70">
                The Ultimate Class Draw
              </p>
              <span className="hidden text-[#D4AF37]/40 sm:inline">•</span>
              <span className="hidden text-[11px] text-[#F7F3E9]/45 sm:inline">
                Uso educativo • Nessuna scommessa reale
              </span>
            </div>
          </div>
        </div>

        {/* Status Metrics + Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Remaining Participants Indicator */}
          <div
            id="remaining-participants-indicator"
            className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#121216] px-3 py-1.5"
          >
            <Users className="h-4 w-4 text-[#D4AF37]" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#F7F3E9]/60">
                Rimasti
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-[#F3E5AB]">
                {remainingParticipants}
              </span>
              {totalParticipants > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#F7F3E9]/40">
                  /{totalParticipants}
                </span>
              )}
            </div>
          </div>

          {/* Slots Assigned Indicator */}
          <div className="hidden items-center gap-2 rounded-lg border border-[#D4AF37]/20 bg-[#121216] px-3 py-1.5 md:flex">
            <ClipboardList className="h-4 w-4 text-[#087443]" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#F7F3E9]/60">
                Slot
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-[#F7F3E9]">
                {totalAssignedSlots}/{TOTAL_SLOTS}
              </span>
            </div>
          </div>

          <div className="mx-0.5 hidden h-6 w-px bg-[#D4AF37]/20 sm:block" />

          {/* Setup / Participants Button */}
          <button
            id="btn-open-setup"
            type="button"
            onClick={onOpenSetup}
            disabled={isSpinning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#161418] px-3 py-1.5 text-xs font-semibold text-[#F7F3E9] transition hover:border-[#D4AF37] hover:bg-[#1F1C22] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Studenti</span>
          </button>

          {/* History Button */}
          <button
            id="btn-open-history"
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/25 bg-[#161418] px-3 py-1.5 text-xs font-semibold text-[#F7F3E9]/90 transition hover:border-[#D4AF37]/70 hover:bg-[#1F1C22]"
          >
            <History className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">Cronologia</span>
            {historyCount > 0 && (
              <span className="rounded-full bg-[#D4AF37]/20 px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#F3E5AB]">
                {historyCount}
              </span>
            )}
          </button>

          {/* Summary Button */}
          <button
            id="btn-open-summary"
            type="button"
            onClick={onOpenSummary}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              allSlotsCompleted
                ? 'border-[#F3E5AB] bg-[#D4AF37]/20 text-[#F3E5AB] shadow-[0_0_18px_rgba(212,175,55,0.28)] hover:bg-[#D4AF37]/30'
                : 'border-[#D4AF37]/25 bg-[#161418] text-[#F7F3E9]/90 hover:border-[#D4AF37]/70 hover:bg-[#1F1C22]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">Riepilogo</span>
          </button>

          {/* Export CSV Button */}
          <button
            id="btn-export-csv"
            type="button"
            onClick={onExportCsv}
            disabled={totalAssignedSlots === 0}
            title="Esporta risultati in CSV"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#087443]/60 bg-[#087443]/20 px-3 py-1.5 text-xs font-semibold text-[#A7F3D0] transition hover:border-[#0B9A59] hover:bg-[#087443]/35 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Esporta CSV</span>
          </button>

          {/* Sound Toggle */}
          <button
            id="btn-toggle-sound"
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Disattiva audio' : 'Attiva audio'}
            aria-label={soundEnabled ? 'Disattiva audio' : 'Attiva audio'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#161418] text-[#F3E5AB] transition hover:border-[#D4AF37]/70 hover:bg-[#1F1C22]"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#D4AF37]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#F7F3E9]/45" />
            )}
          </button>

          {/* Fullscreen Toggle */}
          <button
            id="btn-toggle-fullscreen"
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Esci da schermo intero' : 'Schermo intero'}
            aria-label={isFullscreen ? 'Esci da schermo intero' : 'Schermo intero'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#161418] text-[#F3E5AB] transition hover:border-[#D4AF37]/70 hover:bg-[#1F1C22]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-[#D4AF37]" />
            ) : (
              <Maximize2 className="h-4 w-4 text-[#F7F3E9]/80" />
            )}
          </button>

          {/* Reset All Button */}
          <button
            id="btn-reset-all"
            type="button"
            onClick={onRequestReset}
            disabled={isSpinning}
            title="Reset completo"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8102E]/50 bg-[#C8102E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#FCA5A5] transition hover:border-[#C8102E] hover:bg-[#C8102E]/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Reset All</span>
          </button>
        </div>
      </div>
    </header>
  );
}
