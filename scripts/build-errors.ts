// Pulls the readable error out of a failed test/check/build log, for the "not published" issue.
// Usage: node scripts/build-errors.ts build.log
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ANSI = /\u001b\[[0-9;]*m/g;
const TIMESTAMP = /^\d{2}:\d{2}:\d{2} /;
/** Astro errors start with their name in brackets, e.g. [InvalidContentEntryDataError]; [ERROR] and [build] are tags. */
const ASTRO_ERROR = /^\[[A-Z][a-z][A-Za-z]*\] (.+)$/;
const ASTRO_DETAIL_END = /^\s*(Hint|Error reference|Location|Stack trace):/;
const CONTENT_ERROR = /ContentError: (.+)$/;
const TYPE_ERROR = / - error /;
const TEST_FAILED = /^\s*FAIL\s/;
const FALLBACK_LINES = 15;
const SCHEMA_MISMATCH = /^(\S+) → (\S+) data does not match collection schema\.$/;

/** Astro's "gare → 2026-11-imola data does not match collection schema." in the panel's words. */
const INVALID: Record<string, (id: string) => string> = {
  gare: (id) => `La gara «${id}» non è valida:`,
  piloti: (id) => `Il pilota «${id}» non è valido:`,
  titoli: (id) => `Il titolo «${id}» non è valido:`,
  partner: (id) => `Il partner «${id}» non è valido:`,
  campionati: (id) => `Il campionato «${id}» non è valido:`,
  galleria: () => 'La galleria non è valida:',
  impostazioni: () => 'Le impostazioni non sono valide:',
};

function astroMessage(message: string): string {
  const mismatch = message.match(SCHEMA_MISMATCH);
  if (!mismatch) return message;
  const [, collection, id] = mismatch;
  return INVALID[collection]?.(id) ?? `Il contenuto «${collection}/${id}» non è valido:`;
}

export function buildErrors(log: string): string {
  const lines = log.split('\n').map((line) => line.replace(ANSI, '').replace(TIMESTAMP, '').trimEnd());
  const found: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const astro = line.match(ASTRO_ERROR);
    if (astro) {
      found.push(astroMessage(astro[1]));
      for (let j = i + 1; j < lines.length && !ASTRO_DETAIL_END.test(lines[j]); j++) {
        if (lines[j].trim() === '') continue;
        if (!/^\s/.test(lines[j])) break;
        // Zod paths come as **field**:, and as ****: for a rule on the whole entry.
        found.push(lines[j].trim().replace(/^\*\*\*\*: /, '').replace(/^\*\*(.+?)\*\*:/, '$1:'));
      }
      continue;
    }
    const content = line.match(CONTENT_ERROR);
    if (content) {
      found.push(content[1]);
      continue;
    }
    if (TYPE_ERROR.test(line)) {
      found.push(line.trim());
      continue;
    }
    if (TEST_FAILED.test(line)) {
      for (let j = i; j < lines.length && !lines[j].trimStart().startsWith('❯'); j++) {
        if (lines[j].trim() !== '') found.push(j === i ? lines[j].trim() : lines[j]);
      }
    }
  }

  const unique = [...new Set(found)];
  if (unique.length > 0) return unique.join('\n');
  return lines.filter((line) => line.trim() !== '').slice(-FALLBACK_LINES).join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  process.stdout.write(file && existsSync(file) ? buildErrors(readFileSync(file, 'utf8')) : '');
}
