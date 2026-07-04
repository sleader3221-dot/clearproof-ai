import { artifactContentToString, stableStringify } from './artifactHasher';
import { makeCheck, type ModuleCheck, type VerificationRequest } from './schemaVerifier';

interface ParsedData {
  rows: Array<Record<string, unknown>>;
  format: 'json' | 'csv' | 'none';
}

export function verifyData(request: VerificationRequest): ModuleCheck {
  if (!['data', 'json', 'mixed'].includes(request.deliverable_type)) {
    return makeCheck('data', 100, ['Data checks skipped for non-data deliverable.'], { skipped: true }, 'info', 'skip');
  }

  const parsed = parseData(request);
  if (parsed.format === 'none') {
    return makeCheck('data', 55, ['No parseable JSON or CSV table found in artifact.'], { format: 'none' });
  }

  const rowCount = parsed.rows.length;
  const nullCells = parsed.rows.reduce((count, row) => count + Object.values(row).filter((value) => value === null || value === '').length, 0);
  const hashes = parsed.rows.map((row) => stableStringify(row));
  const duplicateRows = hashes.length - new Set(hashes).size;
  const keySets = parsed.rows.map((row) => Object.keys(row).sort().join('|'));
  const schemaDriftRows = keySets.filter((keys) => keys !== keySets[0]).length;
  const metrics = {
    format: parsed.format,
    row_count: rowCount,
    null_cells: nullCells,
    duplicate_rows: duplicateRows,
    schema_drift_rows: schemaDriftRows
  };

  let score = 100;
  const messages: string[] = [`Parsed ${rowCount} row(s) as ${parsed.format}.`];

  if (rowCount === 0) {
    score -= 55;
    messages.push('Dataset is empty.');
  }
  if (nullCells > 0) {
    score -= Math.min(25, nullCells * 3);
    messages.push(`Found ${nullCells} null or empty cell(s).`);
  }
  if (duplicateRows > 0) {
    score -= Math.min(20, duplicateRows * 5);
    messages.push(`Found ${duplicateRows} duplicate row(s).`);
  }
  if (schemaDriftRows > 0) {
    score -= Math.min(30, schemaDriftRows * 8);
    messages.push(`Found ${schemaDriftRows} row(s) with schema drift.`);
  }
  if (messages.length === 1) {
    messages.push('No null, duplicate, or schema drift issues detected.');
  }

  return makeCheck('data', score, messages, metrics);
}

function parseData(request: VerificationRequest): ParsedData {
  const raw = request.artifact.content;

  if (Array.isArray(raw)) {
    return { rows: normalizeRows(raw), format: 'json' };
  }

  if (raw && typeof raw === 'object') {
    return { rows: normalizeRows([raw]), format: 'json' };
  }

  const text = artifactContentToString(request.artifact).trim();
  if (!text) {
    return { rows: [], format: 'none' };
  }

  try {
    const json = JSON.parse(text);
    return { rows: normalizeRows(Array.isArray(json) ? json : [json]), format: 'json' };
  } catch {
    // Continue to CSV parsing.
  }

  if (text.includes(',') && text.includes('\n')) {
    return { rows: parseCsv(text), format: 'csv' };
  }

  return { rows: [], format: 'none' };
}

function normalizeRows(values: unknown[]): Array<Record<string, unknown>> {
  return values.map((value, index) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }

    return { index, value };
  });
}

function parseCsv(text: string): Array<Record<string, unknown>> {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    return [];
  }

  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    return headers.reduce<Record<string, unknown>>((row, header, index) => {
      row[header] = cells[index] ?? '';
      return row;
    }, {});
  });
}

function splitCsvLine(line: string): string[] {
  return line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
}
