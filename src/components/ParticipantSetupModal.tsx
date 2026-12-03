import {
  Check,
  Edit2,
  FileText,
  Lock,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { TOTAL_SLOTS } from '../constants/wheel';
import {
  parseImportedFileContent,
  parseManualNames,
  type ParseParticipantsResult,
} from '../utils/parser';

interface ParticipantSetupModalProps {
  isOpen: boolean;
  participants: readonly string[];
  canEditParticipants: boolean;
  onClose: () => void;
  onConfirmList: (names: string[]) => void;
  onAddSingle: (name: string) => { ok: boolean; error?: string };
  onRenameSingle: (index: number, newName: string) => { ok: boolean; error?: string };
  onRemoveSingle: (index: number) => void;
}

type SetupTab = 'manual' | 'import' | 'roster';

export function ParticipantSetupModal({
  isOpen,
  participants,
  canEditParticipants,
  onClose,
  onConfirmList,
  onAddSingle,
  onRenameSingle,
  onRemoveSingle,
}: ParticipantSetupModalProps) {
  const [activeTab, setActiveTab] = useState<SetupTab>(() =>
    participants.length > 0 ? 'roster' : 'manual',
  );
  const [manualText, setManualText] = useState(() => participants.join('\n'));
  const [importPreview, setImportPreview] =
    useState<ParseParticipantsResult | null>(null);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Roster inline add/edit state
  const [newNameInput, setNewNameInput] = useState('');
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const manualStats = useMemo(() => parseManualNames(manualText), [manualText]);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    try {
      const content = await file.text();
      const parsed = parseImportedFileContent(content, file.name);
      setImportPreview(parsed);
      setImportedFileName(file.name);
      setRosterError(null);
    } catch {
      setRosterError('Impossibile leggere il file selezionato.');
    }
  };

  const handleConfirmManual = () => {
    onConfirmList(manualStats.names);
  };

  const handleConfirmImport = (mode: 'replace' | 'merge') => {
    if (!importPreview) return;
    if (mode === 'replace') {
      onConfirmList(importPreview.names);
    } else {
      onConfirmList([...participants, ...importPreview.names]);
    }
  };

  const handleAddInline = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddSingle(newNameInput);
    if (res.ok) {
      setNewNameInput('');
      setRosterError(null);
    } else {
      setRosterError(res.error ?? 'Errore durante l’aggiunta.');
    }
  };

  const handleSaveRename = (idx: number) => {
    const res = onRenameSingle(idx, editingValue);
    if (res.ok) {
      setEditingIndex(null);
      setRosterError(null);
    } else {
      setRosterError(res.error ?? 'Errore durante la modifica.');
    }
  };

  return (
    <div
      id="participant-setup-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="casino-panel-elevated flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15">
              <Users className="h-4 w-4 text-[#D4AF37]" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-[0.1em] text-[#F3E5AB] sm:text-lg">
                GESTIONE PARTECIPANTI
              </h2>
              <p className="text-xs text-[#F7F3E9]/60">
                Inserisci gli studenti della classe (consigliati almeno{' '}
                {TOTAL_SLOTS} nomi)
              </p>
            </div>
          </div>

          <button
            id="btn-close-setup"
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-1.5 text-[#F7F3E9]/70 transition hover:border-[#D4AF37]/50 hover:text-[#F7F3E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lock Notice if draws already started */}
        {!canEditParticipants && (
          <div className="flex items-center gap-2.5 border-b border-amber-500/25 bg-amber-500/10 px-6 py-2.5 text-xs text-amber-200">
            <Lock className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Estrazioni già avviate: la lista è bloccata per garantire l’equità.
              Annulla le estrazioni o esegui un reset per modificarla.
            </span>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="flex border-b border-[#D4AF37]/20 bg-[#0B0B0E] px-5 pt-3 sm:px-6">
          {(
            [
              {
                id: 'manual',
                label: 'Modalità A • Manuale',
                disabled: !canEditParticipants,
              },
              {
                id: 'import',
                label: 'Modalità B • Importa TXT / CSV',
                disabled: !canEditParticipants,
              },
              {
                id: 'roster',
                label: `Lista Confermata (${participants.length})`,
                disabled: false,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3.5 pb-2.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === tab.id
                  ? 'border-[#D4AF37] text-[#F3E5AB]'
                  : 'border-transparent text-[#F7F3E9]/55 hover:text-[#F7F3E9]/85'
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="casino-scroll flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === 'manual' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="manual-names-textarea"
                  className="mb-1.5 block text-xs font-semibold text-[#F3E5AB]"
                >
                  Inserisci un nome per riga (puoi anche incollare un elenco):
                </label>
                <textarea
                  id="manual-names-textarea"
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  rows={10}
                  placeholder={`Es:\nMarco Rossi\nGiulia Bianchi\nLuca Verdi\n...`}
                  className="w-full rounded-2xl border border-[#D4AF37]/30 bg-[#0A0A0D] p-3.5 text-sm leading-relaxed text-[#F7F3E9] placeholder-[#F7F3E9]/30 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {/* Validation & Dedup Stats */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/20 bg-[#111115] px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-[#F3E5AB]">
                    Nomi validi: <span className="font-mono">{manualStats.names.length}</span>
                  </span>
                  {manualStats.duplicatesRemoved > 0 && (
                    <span className="text-amber-300">
                      • {manualStats.duplicatesRemoved} duplicati rimossi
                    </span>
                  )}
                  {manualStats.emptyLinesIgnored > 0 && (
                    <span className="text-[#F7F3E9]/50">
                      • {manualStats.emptyLinesIgnored} righe vuote ignorate
                    </span>
                  )}
                </div>

                {manualStats.names.length > 0 && manualStats.names.length < TOTAL_SLOTS && (
                  <span className="text-amber-300">
                    Min. consigliato: {TOTAL_SLOTS}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                {manualText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setManualText('')}
                    className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-[#F7F3E9]/70 transition hover:border-white/30 hover:text-[#F7F3E9]"
                  >
                    Svuota testo
                  </button>
                )}
                <button
                  id="btn-confirm-manual-list"
                  type="button"
                  onClick={handleConfirmManual}
                  disabled={manualStats.names.length === 0}
                  className="gold-cta rounded-xl px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider"
                >
                  Conferma {manualStats.names.length} Partecipanti
                </button>
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  isDragging
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                    : 'border-[#D4AF37]/35 bg-[#0A0A0D] hover:border-[#D4AF37]/70'
                }`}
              >
                <Upload className="mb-3 h-8 w-8 text-[#D4AF37]" />
                <p className="text-sm font-semibold text-[#F3E5AB]">
                  Trascina qui un file TXT o CSV, oppure clicca per scegliere
                </p>
                <p className="mt-1 text-xs text-[#F7F3E9]/55">
                  Riconoscimento automatico di nomi per riga, colonne CSV (Nome,
                  Cognome), rimozione duplicati e intestazioni.
                </p>
                <input
                  ref={fileInputRef}
                  id="file-import-input"
                  type="file"
                  accept=".txt,.csv,text/plain,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFile(file);
                  }}
                />
              </div>

              {importPreview && (
                <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#111116] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#D4AF37]" />
                      <span className="text-xs font-bold text-[#F3E5AB]">
                        {importedFileName}
                      </span>
                    </div>
                    <div className="text-xs text-[#F7F3E9]/70">
                      <strong className="font-mono text-[#6EE7B7]">
                        {importPreview.names.length}
                      </strong>{' '}
                      nomi riconosciuti
                      {importPreview.duplicatesRemoved > 0 && (
                        <span className="ml-2 text-amber-300">
                          ({importPreview.duplicatesRemoved} duplicati rimossi)
                        </span>
                      )}
                    </div>
                  </div>

                  {importPreview.names.length === 0 ? (
                    <p className="py-4 text-center text-xs text-amber-300">
                      Nessun nome valido rilevato in questo file.
                    </p>
                  ) : (
                    <>
                      <div className="casino-scroll mt-3 grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                        {importPreview.names.map((name, i) => (
                          <div
                            key={`${name}-${i}`}
                            className="truncate rounded-lg border border-white/10 bg-[#0A0A0D] px-2.5 py-1.5 text-xs text-[#F7F3E9]"
                          >
                            {i + 1}. {name}
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap justify-end gap-2.5">
                        {participants.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleConfirmImport('merge')}
                            className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2 text-xs font-bold text-[#F3E5AB] transition hover:bg-[#D4AF37]/25"
                          >
                            Aggiungi alla lista attuale
                          </button>
                        )}
                        <button
                          id="btn-confirm-import"
                          type="button"
                          onClick={() => handleConfirmImport('replace')}
                          className="gold-cta rounded-xl px-5 py-2 text-xs font-extrabold uppercase tracking-wider"
                        >
                          Importa {importPreview.names.length} Nomi
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'roster' && (
            <div className="space-y-4">
              {canEditParticipants && (
                <form onSubmit={handleAddInline} className="flex gap-2">
                  <input
                    id="input-add-single-student"
                    type="text"
                    value={newNameInput}
                    onChange={(e) => setNewNameInput(e.target.value)}
                    placeholder="Aggiungi un nuovo partecipante..."
                    className="flex-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0D] px-3.5 py-2 text-sm text-[#F7F3E9] placeholder-[#F7F3E9]/35 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="gold-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold uppercase"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Aggiungi</span>
                  </button>
                </form>
              )}

              {rosterError && (
                <p className="rounded-lg border border-[#C8102E]/40 bg-[#C8102E]/15 px-3 py-2 text-xs text-[#FCA5A5]">
                  {rosterError}
                </p>
              )}

              {participants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 py-10 text-center text-sm text-[#F7F3E9]/60">
                  Nessun partecipante confermato. Usa la Modalità A o B per
                  inserire gli studenti.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {participants.map((name, idx) => (
                    <div
                      key={`${name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#121216] px-3.5 py-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="font-mono text-xs text-[#D4AF37]/70">
                          {idx + 1}.
                        </span>
                        {editingIndex === idx ? (
                          <input
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(idx);
                              if (e.key === 'Escape') setEditingIndex(null);
                            }}
                            autoFocus
                            className="w-full rounded-lg border border-[#D4AF37] bg-[#080808] px-2.5 py-1 text-sm text-[#F7F3E9] focus:outline-none"
                          />
                        ) : (
                          <span className="truncate text-sm font-medium text-[#F7F3E9]">
                            {name}
                          </span>
                        )}
                      </div>

                      {canEditParticipants && (
                        <div className="flex shrink-0 items-center gap-1">
                          {editingIndex === idx ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveRename(idx)}
                                className="rounded-lg bg-[#087443]/30 p-1.5 text-[#6EE7B7] hover:bg-[#087443]/50"
                                title="Salva"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingIndex(null)}
                                className="rounded-lg bg-white/10 p-1.5 text-[#F7F3E9]/70 hover:bg-white/20"
                                title="Annulla"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingIndex(idx);
                                  setEditingValue(name);
                                  setRosterError(null);
                                }}
                                className="rounded-lg p-1.5 text-[#F7F3E9]/55 transition hover:bg-white/10 hover:text-[#F3E5AB]"
                                title="Modifica nome"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveSingle(idx)}
                                className="rounded-lg p-1.5 text-[#F7F3E9]/55 transition hover:bg-[#C8102E]/20 hover:text-[#FCA5A5]"
                                title="Rimuovi"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#D4AF37]/20 bg-[#0A0A0D] px-5 py-3 sm:px-6">
          <span className="font-mono text-xs text-[#F7F3E9]/65">
            Totale confermati: <strong className="text-[#F3E5AB]">{participants.length}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D4AF37]/35 bg-[#161519] px-5 py-2 text-xs font-bold text-[#F3E5AB] transition hover:border-[#D4AF37]"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
