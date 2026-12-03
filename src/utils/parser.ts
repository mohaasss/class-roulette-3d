export interface ParseParticipantsResult {
  names: string[];
  totalNonEmpty: number;
  duplicatesRemoved: number;
  emptyLinesIgnored: number;
}

const HEADER_KEYWORDS = new Set([
  'nome',
  'name',
  'nomi',
  'names',
  'studente',
  'student',
  'studenti',
  'students',
  'alunno',
  'alunna',
  'alunni',
  'partecipante',
  'partecipanti',
  'participant',
  'participants',
  'cognome',
  'surname',
  'elenco',
  'lista',
  'id',
  '#',
  'n',
  'n.',
  'num',
  'numero',
]);

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function deduplicateNames(rawEntries: readonly string[]): {
  names: string[];
  duplicatesRemoved: number;
  emptyLinesIgnored: number;
  totalNonEmpty: number;
} {
  const seen = new Set<string>();
  const names: string[] = [];
  let duplicatesRemoved = 0;
  let emptyLinesIgnored = 0;
  let totalNonEmpty = 0;

  for (const raw of rawEntries) {
    const cleaned = normalizeWhitespace(raw);
    if (!cleaned) {
      emptyLinesIgnored += 1;
      continue;
    }
    totalNonEmpty += 1;
    const key = cleaned.toLocaleLowerCase('it-IT');
    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(key);
    names.push(cleaned);
  }

  return { names, duplicatesRemoved, emptyLinesIgnored, totalNonEmpty };
}

/**
 * Mode A: Manual textarea parsing (one name per line).
 */
export function parseManualNames(text: string): ParseParticipantsResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  return deduplicateNames(lines);
}

function splitCsvRow(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((c) => normalizeWhitespace(c));
}

function detectCsvDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 10).join('\n');
  const semicolons = (sample.match(/;/g) || []).length;
  const commas = (sample.match(/,/g) || []).length;
  const tabs = (sample.match(/\t/g) || []).length;

  if (tabs > semicolons && tabs > commas) return '\t';
  if (semicolons >= commas && semicolons > 0) return ';';
  if (commas > 0) return ',';
  return ',';
}

function looksLikeHeaderRow(cells: string[]): boolean {
  if (cells.length === 0) return false;
  let matches = 0;
  for (const cell of cells) {
    const lower = cell.toLocaleLowerCase('it-IT').replace(/[:_-]/g, ' ').trim();
    const parts = lower.split(/\s+/);
    if (parts.some((p) => HEADER_KEYWORDS.has(p))) {
      matches += 1;
    }
  }
  return matches > 0;
}

function isPureNumeric(val: string): boolean {
  return /^\d+$/.test(val.trim());
}

/**
 * Mode B: Smart TXT / CSV import parser.
 */
export function parseImportedFileContent(
  content: string,
  fileName: string,
): ParseParticipantsResult {
  const cleanContent = content.replace(/^\uFEFF/, '');
  const rawLines = cleanContent.split(/\r?\n/);
  const lowerExt = fileName.toLocaleLowerCase();

  // If TXT and only 1 non-empty line containing delimiters, split by delimiter
  if (!lowerExt.endsWith('.csv')) {
    const nonEmpty = rawLines.filter((l) => l.trim().length > 0);
    if (nonEmpty.length === 1 && /[;,\t]/.test(nonEmpty[0])) {
      const delim = nonEmpty[0].includes(';')
        ? ';'
        : nonEmpty[0].includes('\t')
          ? '\t'
          : ',';
      return deduplicateNames(nonEmpty[0].split(delim));
    }
    // Also strip optional leading numbering like "1. Mario Rossi" or "- Mario Rossi"
    const cleanedTxtLines = rawLines.map((line) =>
      line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''),
    );
    return deduplicateNames(cleanedTxtLines);
  }

  // CSV mode
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0);
  if (nonEmptyLines.length === 0) {
    return deduplicateNames([]);
  }

  const delimiter = detectCsvDelimiter(nonEmptyLines);
  const parsedRows = nonEmptyLines.map((line) => splitCsvRow(line, delimiter));

  let startIndex = 0;
  let nomeCol = -1;
  let cognomeCol = -1;

  if (parsedRows.length > 1 && looksLikeHeaderRow(parsedRows[0])) {
    startIndex = 1;
    parsedRows[0].forEach((headerCell, idx) => {
      const h = headerCell.toLocaleLowerCase('it-IT');
      if (
        nomeCol === -1 &&
        (h.includes('nome') || h.includes('first') || h.includes('studente') || h.includes('partecipante')) &&
        !h.includes('cognome')
      ) {
        nomeCol = idx;
      } else if (
        cognomeCol === -1 &&
        (h.includes('cognome') || h.includes('last') || h.includes('surname'))
      ) {
        cognomeCol = idx;
      }
    });
  }

  const extractedEntries: string[] = [];
  let emptyCount = rawLines.length - nonEmptyLines.length;

  for (let r = startIndex; r < parsedRows.length; r += 1) {
    const row = parsedRows[r];
    if (nomeCol !== -1 && cognomeCol !== -1) {
      const full = `${row[nomeCol] ?? ''} ${row[cognomeCol] ?? ''}`.trim();
      if (!full) {
        emptyCount += 1;
      } else {
        extractedEntries.push(full);
      }
      continue;
    }

    if (nomeCol !== -1) {
      const val = row[nomeCol] ?? '';
      if (!val) emptyCount += 1;
      else extractedEntries.push(val);
      continue;
    }

    const meaningfulCells = row.filter((c) => c.length > 0 && !isPureNumeric(c));
    if (meaningfulCells.length === 0) {
      emptyCount += 1;
    } else if (meaningfulCells.length === 1) {
      extractedEntries.push(meaningfulCells[0]);
    } else {
      // Combine first two text columns (e.g., Nome, Cognome)
      extractedEntries.push(`${meaningfulCells[0]} ${meaningfulCells[1]}`);
    }
  }

  const dedup = deduplicateNames(extractedEntries);
  return {
    ...dedup,
    emptyLinesIgnored: dedup.emptyLinesIgnored + emptyCount,
  };
}
