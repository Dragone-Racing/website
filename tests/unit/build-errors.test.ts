import { describe, expect, it } from 'vitest';
import { buildErrors } from '../../scripts/build-errors';

const esc = '\u001b';

describe('buildErrors', () => {
  it('keeps the message of a missing driver once, without timestamps, colours or stack trace', () => {
    const log = [
      `22:06:28 ${esc}[31m[ERROR]${esc}[39m [build] Caught error rendering /: ContentError: Gara "2026-12-daytona-305": pilota "nessuno" non trovato. Per togliere un pilota dal sito usa "Attivo: no".`,
      'Gara "2026-12-daytona-305": pilota "nessuno" non trovato. Per togliere un pilota dal sito usa "Attivo: no".',
      '  Stack trace:',
      '    at resolveDrivers (file:///home/runner/work/website/website/dist/.prerender/chunks/Home.mjs:2894:14)',
      `22:06:28 ${esc}[31m[ERROR]${esc}[39m [build] Caught error rendering /en: ContentError: Gara "2026-12-daytona-305": pilota "nessuno" non trovato. Per togliere un pilota dal sito usa "Attivo: no".`,
    ].join('\n');
    expect(buildErrors(log)).toBe(
      'Gara "2026-12-daytona-305": pilota "nessuno" non trovato. Per togliere un pilota dal sito usa "Attivo: no".',
    );
  });

  it('names the content file and the rule it breaks', () => {
    const log = [
      '22:06:30 [content] Syncing content',
      `${esc}[31m[InvalidContentEntryDataError]${esc}[39m gare → 2026-11-imola data does not match collection schema.`,
      '',
      '  **risultato**: Scegli il risultato: una posizione oppure Ritirato (DNF)',
      '  ****: Regola sull\'intera scheda',
      '',
      '  Hint:',
      '    See https://docs.astro.build/en/guides/content-collections/ for more information on content schemas.',
      '  Location:',
      '    /home/runner/work/website/website/src/content/gare/2026-11-imola.yaml:0:0',
    ].join('\n');
    expect(buildErrors(log)).toBe(
      [
        'La gara «2026-11-imola» non è valida:',
        'risultato: Scegli il risultato: una posizione oppure Ritirato (DNF)',
        "Regola sull'intera scheda",
      ].join('\n'),
    );
  });

  it('names every kind of content in Italian', () => {
    const line = (collection: string) => `[InvalidContentEntryDataError] ${collection} → x data does not match collection schema.`;
    expect(['piloti', 'titoli', 'partner', 'campionati', 'galleria', 'impostazioni', 'altro'].map((c) => buildErrors(line(c)))).toEqual([
      'Il pilota «x» non è valido:',
      'Il titolo «x» non è valido:',
      'Il partner «x» non è valido:',
      'Il campionato «x» non è valido:',
      'La galleria non è valida:',
      'Le impostazioni non sono valide:',
      'Il contenuto «altro/x» non è valido:',
    ]);
  });

  it('names a missing image', () => {
    const log = [
      '22:06:40 [ERROR] [vite] ✗ Build failed in 143ms',
      '[ImageNotFound] Could not find requested image `../../assets/media/logo-manca.png`. Does it exist?',
      '  Hint:',
      '    This is often caused by a typo in the image path.',
    ].join('\n');
    expect(buildErrors(log)).toBe('Could not find requested image `../../assets/media/logo-manca.png`. Does it exist?');
  });

  it('shows a failed check with what it received', () => {
    const log = [
      ' ❯ |unit| tests/unit/pages-config.test.ts (8 tests | 1 failed) 119ms',
      '⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯',
      '',
      ' FAIL  |unit| tests/unit/pages-config.test.ts > .pages.yml > every key of every content file is a declared field',
      'AssertionError: expected [ Array(1) ] to deeply equal []',
      '',
      '+ [',
      '+   "src/content/partner/puff.yaml: colore",',
      '+ ]',
      '',
      ' ❯ tests/unit/pages-config.test.ts:133:22',
      '    133|     expect(problems).toEqual([]);',
    ].join('\n');
    expect(buildErrors(log)).toBe(
      [
        'FAIL  |unit| tests/unit/pages-config.test.ts > .pages.yml > every key of every content file is a declared field',
        'AssertionError: expected [ Array(1) ] to deeply equal []',
        '+ [',
        '+   "src/content/partner/puff.yaml: colore",',
        '+ ]',
      ].join('\n'),
    );
  });

  it('shows a type error from the check', () => {
    const log = 'src/components/Hero.astro:12:3 - error ts(2322): Type \'number\' is not assignable to type \'string\'.\n\nResult (40 files):\n- 1 error';
    expect(buildErrors(log)).toBe(
      "src/components/Hero.astro:12:3 - error ts(2322): Type 'number' is not assignable to type 'string'.",
    );
  });

  it('falls back to the end of the log when it recognises nothing', () => {
    const log = Array.from({ length: 30 }, (_, i) => `riga ${i + 1}`).join('\n') + '\n\n';
    expect(buildErrors(log).split('\n')).toEqual(Array.from({ length: 15 }, (_, i) => `riga ${i + 16}`));
  });
});
