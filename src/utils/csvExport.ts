import { DAY_SCHEDULE } from '../constants/wheel';
import type { AssignmentsByDay } from '../types/roulette';

function escapeCsvCell(value: string): string {
  if (/[",;\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportResultsToCsv(assignments: AssignmentsByDay): void {
  const header = [
    'Giorno',
    'Data Estesa',
    'Slot',
    'Studente',
    'Numero Roulette',
    'Colore',
    'Data e Ora Estrazione',
  ];

  const rows: string[][] = [header];

  for (const day of DAY_SCHEDULE) {
    const daySlots = assignments[day.id] ?? [];
    for (let slot = 1; slot <= day.totalSlots; slot += 1) {
      const found = daySlots.find((s) => s.slotNumber === slot);
      if (found) {
        rows.push([
          day.label,
          day.title,
          `${slot}/${day.totalSlots}`,
          found.studentName,
          found.isManualChoice ? '—' : String(found.winningNumber),
          found.isManualChoice
            ? 'Scelta data'
            : found.winningColor === 'red'
              ? 'Rosso'
              : 'Nero',
          new Date(found.timestamp).toLocaleString('it-IT'),
        ]);
      } else {
        rows.push([
          day.label,
          day.title,
          `${slot}/${day.totalSlots}`,
          '— Non assegnato —',
          '',
          '',
          '',
        ]);
      }
    }
  }

  // UTF-8 BOM for seamless Excel compatibility with Italian characters
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `class-roulette-risultati-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
