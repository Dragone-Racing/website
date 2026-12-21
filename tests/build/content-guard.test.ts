import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, edit, firstFile } from './project-copy';

describe('content guard', () => {
  it('builds the content as it is', () => {
    const { code, output } = build();
    expect(code, output).toBe(0);
  });

  it('accepts optional fields emptied in the panel', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        race.numero = '';
        race.vettura = '';
        race.campionato = '';
      }),
    );
    expect(code, output).toBe(0);
  });

  it('stops a race that names a driver who does not exist', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        race.piloti = ['src/content/piloti/nessuno.yaml'];
      }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('pilota "nessuno" non trovato');
  });

  it('stops a race saved without a result and says what to choose', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        delete race.risultato;
      }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('Scegli il risultato: una posizione oppure Ritirato (DNF)');
  });

  it('shows a season typed in lowercase in capitals', () => {
    const { code, output } = build((dir) => {
      edit(firstFile(dir, 'gare'), (race) => {
        race.stagione = 's99';
      });
      edit(firstFile(dir, 'titoli'), (title) => {
        title.stagione = 's98';
      });
    }, (out) => {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      return [html.includes('S99'), html.includes('s99'), html.includes('Stagione 98')].join();
    });
    expect(code, output).toBe(0);
    expect(output).toContain('seen: true,false,true');
  });

  it('with both reel fields filled, publishes and plays the YouTube one', () => {
    const { code, output } = build(
      (dir) =>
        edit(join(dir, 'src/content/galleria/galleria.yaml'), (gallery) => {
          gallery.reel_youtube = 'https://youtu.be/dQw4w9WgXcQ';
          gallery.reel_video = '/media/video/reel.mp4';
        }),
      (out) => {
        const html = readFileSync(join(out, 'index.html'), 'utf8');
        return [html.includes('data-kind="youtube"'), html.includes('dQw4w9WgXcQ'), html.includes('reel.mp4')].join();
      },
    );
    expect(code, output).toBe(0);
    expect(output).toContain('seen: true,true,false');
  });

  it('stops a partner whose logo file is missing', () => {
    const { code } = build((dir) =>
      edit(firstFile(dir, 'partner'), (p) => {
        p.logo = '../../assets/media/manca.png';
      }),
    );
    expect(code).not.toBe(0);
  });
});
