import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DayTransitionOverlay } from './components/DayTransitionOverlay';
import { FinalSummaryModal } from './components/FinalSummaryModal';
import { HeaderBar } from './components/HeaderBar';
import { HistoryModal } from './components/HistoryModal';
import { ParticipantSetupModal } from './components/ParticipantSetupModal';
import { ResultRevealModal } from './components/ResultRevealModal';
import { RouletteCanvas3D } from './components/RouletteCanvas3D';
import { SidePanel } from './components/SidePanel';
import { SpinStageOverlay } from './components/SpinStageOverlay';
import { useClassRoulette } from './hooks/useClassRoulette';

export default function App() {
  const roulette = useClassRoulette();
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded frames
    }
  }, []);

  return (
    <div className="vegas-backdrop flex min-h-screen flex-col text-[#F7F3E9]">
      <HeaderBar
        totalParticipants={roulette.state.participants.length}
        remainingParticipants={roulette.state.availableParticipants.length}
        totalAssignedSlots={roulette.totalAssignedSlots}
        historyCount={roulette.state.history.length}
        soundEnabled={roulette.state.soundEnabled}
        isFullscreen={isFullscreen}
        isSpinning={roulette.isSpinning}
        allSlotsCompleted={roulette.allSlotsCompleted}
        onToggleSound={roulette.toggleSound}
        onToggleFullscreen={() => void toggleFullscreen()}
        onOpenSetup={() => roulette.setIsSetupOpen(true)}
        onOpenHistory={() => roulette.setIsHistoryOpen(true)}
        onOpenSummary={() => roulette.setIsSummaryOpen(true)}
        onExportCsv={roulette.handleExportCsv}
        onRequestReset={() => setIsResetConfirmOpen(true)}
      />

      {/* Main Content: 3D Roulette Hero Stage + Side Control Panel */}
      <main className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col gap-4 p-3 sm:p-5 lg:flex-row lg:items-stretch">
        {/* Center 3D Roulette Stage */}
        <section
          aria-label="Roulette 3D Las Vegas"
          className="casino-panel relative flex h-[440px] flex-col overflow-hidden rounded-3xl sm:h-[540px] lg:h-[calc(100vh-116px)] lg:min-h-[580px] lg:flex-1"
        >
          {/* Ambient golden rim spotlight behind wheel */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(212,175,55,0.09)_0%,transparent_62%)]" />

          <div className="relative h-full w-full flex-1">
            <RouletteCanvas3D
              activeSimulation={roulette.activeSimulation}
              cameraPreset={roulette.state.cameraPreset}
              onSpinProgress={roulette.handleSpinProgress}
              onSpinComplete={roulette.handleSpinComplete}
              wheelAngleRef={roulette.wheelAngleRef}
              lastWinningSectorIndex={roulette.lastWinningSectorIndex}
            />

            <SpinStageOverlay
              activeDayConfig={roulette.activeDayConfig}
              currentSlotNumber={roulette.currentSlotNumber}
              totalAssignedSlots={roulette.totalAssignedSlots}
              remainingSlots={roulette.remainingSlots}
              completionPercent={roulette.completionPercent}
              allSlotsCompleted={roulette.allSlotsCompleted}
              participantsCount={roulette.state.participants.length}
              availableCount={roulette.state.availableParticipants.length}
              eligibleCount={roulette.eligibleParticipants.length}
              spinPhase={roulette.spinPhase}
              isSpinning={roulette.isSpinning}
              activePlan={roulette.activePlan}
              pendingPair={roulette.pendingPair}
              lastResultPlan={roulette.lastResultPlan}
              liveBall={roulette.liveBall}
              cameraPreset={roulette.state.cameraPreset}
              onChangeCameraPreset={roulette.setCameraPreset}
              onShufflePair={roulette.shufflePendingPair}
              onStartSpin={roulette.startSpin}
              onNextDraw={roulette.nextDraw}
              onOpenSetup={() => roulette.setIsSetupOpen(true)}
              onOpenSummary={() => roulette.setIsSummaryOpen(true)}
            />
          </div>
        </section>

        {/* Right Side Panel */}
        <div className="w-full shrink-0 lg:w-[390px] xl:w-[420px]">
          <SidePanel
            activeDay={roulette.activeDay}
            activeDayConfig={roulette.activeDayConfig}
            currentSlotNumber={roulette.currentSlotNumber}
            viewedDay={roulette.state.selectedDay}
            assignments={roulette.state.assignments}
            unavailableByDay={roulette.state.unavailableByDay}
            totalAssignedSlots={roulette.totalAssignedSlots}
            remainingSlots={roulette.remainingSlots}
            completionPercent={roulette.completionPercent}
            allSlotsCompleted={roulette.allSlotsCompleted}
            participants={roulette.state.participants}
            availableParticipants={roulette.state.availableParticipants}
            canEditParticipants={roulette.canEditParticipants}
            isSpinning={roulette.isSpinning}
            historyCount={roulette.state.history.length}
            onInspectDay={roulette.inspectDay}
            onToggleAbsence={roulette.toggleParticipantAbsence}
            onAssignToDay={roulette.assignParticipantToDay}
            onRemoveManualAssignment={roulette.removeManualAssignment}
            onOpenSetup={() => roulette.setIsSetupOpen(true)}
            onUndoLastDraw={roulette.undoLastDraw}
          />
        </div>
      </main>

      {/* Modals & Cinematic Overlays */}
      <ResultRevealModal
        plan={roulette.lastResultPlan}
        allSlotsCompleted={roulette.allSlotsCompleted}
        onNextDraw={roulette.nextDraw}
        onUndoLastDraw={roulette.undoLastDraw}
      />

      <DayTransitionOverlay
        transition={roulette.dayTransition}
        onDismiss={roulette.dismissDayTransition}
      />

      {roulette.isSetupOpen && (
        <ParticipantSetupModal
          isOpen={roulette.isSetupOpen}
          participants={roulette.state.participants}
          canEditParticipants={roulette.canEditParticipants}
          onClose={() => roulette.setIsSetupOpen(false)}
          onConfirmList={roulette.confirmParticipantList}
          onAddSingle={roulette.addSingleParticipant}
          onRenameSingle={roulette.renameParticipant}
          onRemoveSingle={roulette.removeParticipant}
        />
      )}

      <HistoryModal
        isOpen={roulette.isHistoryOpen}
        history={roulette.state.history}
        isSpinning={roulette.isSpinning}
        onClose={() => roulette.setIsHistoryOpen(false)}
        onUndoLastDraw={roulette.undoLastDraw}
      />

      <FinalSummaryModal
        isOpen={roulette.isSummaryOpen}
        assignments={roulette.state.assignments}
        totalAssignedSlots={roulette.totalAssignedSlots}
        allSlotsCompleted={roulette.allSlotsCompleted}
        onClose={() => roulette.setIsSummaryOpen(false)}
        onExportCsv={roulette.handleExportCsv}
        onRequestReset={() => setIsResetConfirmOpen(true)}
      />

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        hasParticipants={roulette.state.participants.length > 0}
        onCancel={() => setIsResetConfirmOpen(false)}
        onResetDrawsOnly={() => {
          setIsResetConfirmOpen(false);
          roulette.resetDrawsOnly();
        }}
        onResetAll={() => {
          setIsResetConfirmOpen(false);
          roulette.resetAll();
        }}
      />

      {/* Toast Notification */}
      {roulette.toastMessage && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#D4AF37]/60 bg-[#12100C]/95 px-5 py-2.5 text-xs font-semibold text-[#F3E5AB] shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          {roulette.toastMessage}
        </div>
      )}
    </div>
  );
}
