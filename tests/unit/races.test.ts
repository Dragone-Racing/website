import { describe, it, expect } from 'vitest';
import {
  ContentError,
  activeGroups,
  isPodium,
  latestYear,
  palmares,
  refKey,
  resolveRaces,
  resolveTitles,
  resultRows,
  sortByDateDesc,
  surnames,
  teamStats,
  tickerItems,
  type Championship,
  type Driver,
  type Race,
  type RawRace,
  type Title,
} from '../../src/lib/races';

const wec: Championship = { key: 'wec', name: { it: 'WEC' }, group: 'wec' };
const elms: Championship = { key: 'elms-world-tour', name: { it: 'ELMS World Tour' }, group: 'elms' };
const dragone: Driver = { key: 'stefano-dragone', firstName: 'Stefano', lastName: 'Dragone' };
const magnani: Driver = { key: 'danilo-magnani', firstName: 'Danilo', lastName: 'Magnani' };

function mk(id: string, date: string, opts: Partial<Race> = {}): Race {
  return { id, name: id, date: new Date(date), carClass: 'LMGT3', dnf: false, drivers: [], ...opts };
}

function title(id: string, date: string): Title {
  return { id, championship: elms, season: 'S11', category: { it: 'Squadre italiane' }, drivers: [], date: new Date(date) };
}

const rawRace = (over: Partial<RawRace> = {}): RawRace => ({
  nome: '6 Ore di Daytona',
  data: new Date('2026-12-15'),
  campionato: 'src/content/campionati/wec.yaml',
  stagione: 'S13',
  classe: 'LMGT3',
  numero: '#305 Platinum',
  vettura: 'Porsche 911 GT3 R EVO',
  risultato: { position: 2, dnf: false },
  piloti: ['src/content/piloti/stefano-dragone.yaml', 'danilo-magnani'],
  ...over,
});

const drivers = new Map([dragone, magnani].map((d) => [d.key, d]));
const champs = new Map([wec, elms].map((c) => [c.key, c]));

describe('refKey', () => {
  it('reduces a path or a bare key to the file name', () => {
    expect(refKey('src/content/piloti/stefano-dragone.yaml')).toBe('stefano-dragone');
    expect(refKey('stefano-dragone')).toBe('stefano-dragone');
    expect(refKey('a/b.yml')).toBe('b');
  });
});

describe('resolveRaces', () => {
  it('maps the content fields and resolves references by path or key', () => {
    const [race] = resolveRaces([{ id: '2026-12-daytona-305', data: rawRace() }], drivers, champs);
    expect(race).toEqual({
      id: '2026-12-daytona-305',
      name: '6 Ore di Daytona',
      date: new Date('2026-12-15'),
      championship: wec,
      season: 'S13',
      carClass: 'LMGT3',
      entry: '#305 Platinum',
      car: 'Porsche 911 GT3 R EVO',
      position: 2,
      dnf: false,
      drivers: [dragone, magnani],
    });
  });

  it('maps a retirement', () => {
    const [race] = resolveRaces(
      [{ id: '2026-08-2-4h-le-mans', data: rawRace({ risultato: { position: undefined, dnf: true } }) }],
      drivers,
      champs,
    );
    expect(race).toMatchObject({ position: undefined, dnf: true });
  });

  it('fails on a missing driver and says how to hide one instead', () => {
    const raw = [{ id: '2026-12-daytona-305', data: rawRace({ piloti: ['src/content/piloti/nessuno.yaml'] }) }];
    expect(() => resolveRaces(raw, drivers, champs)).toThrow(ContentError);
    expect(() => resolveRaces(raw, drivers, champs)).toThrow(
      'Gara "2026-12-daytona-305": pilota "nessuno" non trovato. Per togliere un pilota dal sito usa "Attivo: no".',
    );
  });

  it('fails on a missing championship', () => {
    const raw = [{ id: 'x', data: rawRace({ campionato: 'boh' }) }];
    expect(() => resolveRaces(raw, drivers, champs)).toThrow('Gara "x": campionato "boh" non trovato.');
  });

  it('keeps a race without championship', () => {
    const [race] = resolveRaces([{ id: 'x', data: rawRace({ campionato: undefined }) }], drivers, champs);
    expect(race.championship).toBeUndefined();
  });
});

describe('resolveTitles', () => {
  it('fails on a missing championship', () => {
    const raw = [
      {
        id: 't',
        data: { campionato: 'boh', stagione: 'S11', categoria: { it: 'x' }, piloti: [], data: new Date('2026-06-15') },
      },
    ];
    expect(() => resolveTitles(raw, drivers, champs)).toThrow('Titolo "t": campionato "boh" non trovato.');
  });
});

describe('sortByDateDesc', () => {
  it('orders by date, then by id on the same date, without touching the input', () => {
    const input = [
      mk('2026-12-daytona-522', '2026-12-15'),
      mk('2026-07-fuji', '2026-07-25'),
      mk('2026-12-daytona-305', '2026-12-15'),
    ];
    const copy = [...input];
    expect(sortByDateDesc(input).map((r) => r.id)).toEqual([
      '2026-12-daytona-305',
      '2026-12-daytona-522',
      '2026-07-fuji',
    ]);
    expect(input).toEqual(copy);
  });

  it('puts the lower car number first on the same date, whatever the file names', () => {
    // Files created from the panel are named after the day they were entered, with -1, -2 on clashes.
    const input = [
      mk('2026-12-20-6-ore-di-daytona', '2026-12-15', { entry: '#522 Gold' }),
      mk('2026-12-20-6-ore-di-daytona-1', '2026-12-15', { entry: '#305 Platinum' }),
      mk('2026-12-19-6-ore-di-daytona', '2026-12-15'),
    ];
    expect(sortByDateDesc(input).map((r) => r.entry ?? '—')).toEqual(['#305 Platinum', '#522 Gold', '—']);
  });
});

describe('resultRows and activeGroups', () => {
  const recentWec = Array.from({ length: 12 }, (_, i) =>
    mk(`wec-${String(i).padStart(2, '0')}`, `2026-11-${String(28 - i).padStart(2, '0')}`, { championship: wec }),
  );
  const noChamp = mk('senza-campionato', '2026-11-29');
  const oldElms = [
    mk('elms-a', '2025-03-01', { championship: elms }),
    mk('elms-b', '2025-02-01', { championship: elms }),
  ];
  const rows = resultRows([...oldElms, noChamp, ...recentWec]);

  it('marks the 10 most recent races for "all"', () => {
    const all = rows.filter((r) => r.inAll).map((r) => r.race.id);
    expect(all).toHaveLength(10);
    expect(all[0]).toBe('senza-campionato');
    expect(all[9]).toBe('wec-08');
  });

  it('adds older races that are among the latest 10 of their group', () => {
    const elmsRows = rows.filter((r) => r.race.championship?.group === 'elms');
    expect(elmsRows.map((r) => [r.race.id, r.inAll, r.inGroup])).toEqual([
      ['elms-a', false, true],
      ['elms-b', false, true],
    ]);
  });

  it('never puts a race without championship in a group', () => {
    expect(rows.find((r) => r.race.id === 'senza-campionato')?.inGroup).toBe(false);
  });

  it('has no duplicates and is ordered by date', () => {
    const ids = rows.map((r) => r.race.id);
    expect(new Set(ids).size).toBe(ids.length);
    const times = rows.map((r) => r.race.date.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(ids).not.toContain('wec-11');
    expect(ids).toContain('wec-09');
  });

  it('lists only groups that have rows, in fixed order', () => {
    expect(activeGroups(rows)).toEqual(['wec', 'elms']);
  });
});

describe('palmares, stats and ticker', () => {
  const races = [
    mk('p1', '2026-06-20', { position: 1 }),
    mk('p2', '2026-12-15', { position: 2 }),
    mk('p3', '2026-07-20', { position: 3 }),
    mk('p5', '2026-11-05', { position: 5 }),
    mk('dnf', '2026-08-15', { dnf: true }),
  ];
  const titles = [title('elms-s11', '2026-06-15')];

  it('isPodium is P1-P3 and never a DNF', () => {
    expect(races.map(isPodium)).toEqual([true, true, true, false, false]);
  });

  it('wins hold P1 races and titles by date; podiums hold P2-P3', () => {
    const { wins, podiums } = palmares(races, titles);
    expect(wins.map((h) => (h.kind === 'race' ? h.race.id : h.title.id))).toEqual(['p1', 'elms-s11']);
    expect(podiums.map((r) => r.id)).toEqual(['p2', 'p3']);
  });

  it('counts podiums including wins', () => {
    expect(teamStats(races, titles)).toEqual({ podiums: 3, wins: 1, titles: 1 });
  });

  it('ticker keeps every title and fills with the latest podiums', () => {
    const podiums = Array.from({ length: 8 }, (_, i) =>
      mk(`pod-${i}`, `2026-0${i + 1}-10`, { position: 2 }),
    );
    const items = tickerItems(podiums, titles, 6);
    expect(items).toHaveLength(6);
    expect(items.map((h) => (h.kind === 'race' ? h.race.id : h.title.id))).toEqual([
      'pod-7',
      'pod-6',
      'elms-s11',
      'pod-5',
      'pod-4',
      'pod-3',
    ]);
  });

  it('ticker shows only the latest titles when there are more than n', () => {
    const many = Array.from({ length: 7 }, (_, i) => title(`t${i}`, `2026-0${i + 1}-01`));
    const items = tickerItems([], many, 6);
    expect(items.map((h) => (h.kind === 'title' ? h.title.id : ''))).toEqual(['t6', 't5', 't4', 't3', 't2', 't1']);
  });
});

describe('latestYear and surnames', () => {
  it('returns the UTC year of the latest race', () => {
    expect(latestYear([mk('a', '2025-08-15'), mk('b', '2026-01-15')])).toBe(2026);
    expect(latestYear([])).toBeUndefined();
  });

  it('joins surnames or shows a dash', () => {
    expect(surnames([])).toBe('—');
    expect(surnames([dragone, magnani])).toBe('Dragone · Magnani');
  });
});
