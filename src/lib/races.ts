import type { Localized } from '../i18n/ui';

export type FilterGroup = 'wec' | 'elms' | 'speciali';
export const FILTER_GROUPS: readonly FilterGroup[] = ['wec', 'elms', 'speciali'];
export type CarClass = 'LMGT3' | 'LMP2' | 'Hypercar';

export interface Driver {
  key: string;
  firstName: string;
  lastName: string;
}

export interface Championship {
  key: string;
  name: Localized;
  group: FilterGroup;
}

export interface Race {
  id: string;
  name: string;
  date: Date;
  championship?: Championship;
  season?: string;
  carClass: CarClass;
  entry?: string;
  car?: string;
  position?: number;
  dnf: boolean;
  drivers: Driver[];
}

export interface Title {
  id: string;
  championship: Championship;
  season: string;
  category: Localized;
  car?: string;
  drivers: Driver[];
  date: Date;
}

/** A race file as validated by the content schema. */
export interface RawRace {
  nome: string;
  data: Date;
  campionato?: string;
  stagione?: string;
  classe: CarClass;
  numero?: string;
  vettura?: string;
  /** From the required "Risultato" field: a position, or a retirement. */
  risultato: { position: number; dnf: false } | { position: undefined; dnf: true };
  piloti: string[];
}

/** A title file as validated by the content schema. */
export interface RawTitle {
  campionato: string;
  stagione: string;
  categoria: Localized;
  vettura?: string;
  piloti: string[];
  data: Date;
}

/** Content that is valid on its own but inconsistent with the rest. Fails the build. */
export class ContentError extends Error {
  override name = 'ContentError';
}

/** "src/content/piloti/stefano-dragone.yaml" or "stefano-dragone" -> "stefano-dragone". */
export function refKey(ref: string): string {
  const file = ref.split('/').pop() ?? ref;
  return file.replace(/\.ya?ml$/, '');
}

function resolveDrivers(refs: string[], drivers: Map<string, Driver>, owner: string): Driver[] {
  return refs.map((ref) => {
    const driver = drivers.get(refKey(ref));
    if (!driver) {
      throw new ContentError(
        `${owner}: pilota "${refKey(ref)}" non trovato. Per togliere un pilota dal sito usa "Attivo: no".`,
      );
    }
    return driver;
  });
}

function resolveChampionship(ref: string, champs: Map<string, Championship>, owner: string): Championship {
  const champ = champs.get(refKey(ref));
  if (!champ) throw new ContentError(`${owner}: campionato "${refKey(ref)}" non trovato.`);
  return champ;
}

export function resolveRaces(
  raw: { id: string; data: RawRace }[],
  drivers: Map<string, Driver>,
  champs: Map<string, Championship>,
): Race[] {
  return raw.map(({ id, data }) => {
    const owner = `Gara "${id}"`;
    return {
      id,
      name: data.nome,
      date: data.data,
      championship: data.campionato ? resolveChampionship(data.campionato, champs, owner) : undefined,
      season: data.stagione,
      carClass: data.classe,
      entry: data.numero,
      car: data.vettura,
      position: data.risultato.position,
      dnf: data.risultato.dnf,
      drivers: resolveDrivers(data.piloti, drivers, owner),
    };
  });
}

export function resolveTitles(
  raw: { id: string; data: RawTitle }[],
  drivers: Map<string, Driver>,
  champs: Map<string, Championship>,
): Title[] {
  return raw.map(({ id, data }) => {
    const owner = `Titolo "${id}"`;
    return {
      id,
      championship: resolveChampionship(data.campionato, champs, owner),
      season: data.stagione,
      category: data.categoria,
      car: data.vettura,
      drivers: resolveDrivers(data.piloti, drivers, owner),
      date: data.data,
    };
  });
}

/** Newest first; on the same date, by id so two cars in one race keep a stable order. */
/** The car number in "#305 Platinum"; entries without one go last. */
function carNumber(entry: string | undefined): number {
  const match = entry?.match(/#(\d+)/);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

/** Newest first. On the same date the lower car number comes first (#305 before #522), then the file name. */
export function sortByDateDesc<T extends { date: Date; id: string; entry?: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      b.date.getTime() - a.date.getTime() ||
      (carNumber(a.entry) === carNumber(b.entry) ? 0 : carNumber(a.entry) < carNumber(b.entry) ? -1 : 1) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export interface ResultRow {
  race: Race;
  /** Among the latest n races overall: shown under "Tutte". */
  inAll: boolean;
  /** Among the latest n races of its filter group: shown under that filter. */
  inGroup: boolean;
}

export function resultRows(races: Race[], n = 10): ResultRow[] {
  const sorted = sortByDateDesc(races);
  const perGroup = new Map<FilterGroup, number>();
  return sorted
    .map((race, index) => {
      const group = race.championship?.group;
      let inGroup = false;
      if (group) {
        const seen = perGroup.get(group) ?? 0;
        inGroup = seen < n;
        perGroup.set(group, seen + 1);
      }
      return { race, inAll: index < n, inGroup };
    })
    .filter((row) => row.inAll || row.inGroup);
}

export function activeGroups(rows: ResultRow[]): FilterGroup[] {
  return FILTER_GROUPS.filter((group) =>
    rows.some((row) => row.inGroup && row.race.championship?.group === group),
  );
}

export function isPodium(r: Race): boolean {
  return !r.dnf && r.position !== undefined && r.position <= 3;
}

export type Honour = { kind: 'race'; race: Race } | { kind: 'title'; title: Title };

function honourDate(h: Honour): Date {
  return h.kind === 'race' ? h.race.date : h.title.date;
}

function honourId(h: Honour): string {
  return h.kind === 'race' ? h.race.id : h.title.id;
}

function sortHonours(items: Honour[]): Honour[] {
  return sortByDateDesc(items.map((h) => ({ h, date: honourDate(h), id: honourId(h) }))).map((x) => x.h);
}

export function palmares(races: Race[], titles: Title[]): { wins: Honour[]; podiums: Race[] } {
  const wins = sortHonours([
    ...races.filter((r) => isPodium(r) && r.position === 1).map((race) => ({ kind: 'race' as const, race })),
    ...titles.map((title) => ({ kind: 'title' as const, title })),
  ]);
  const podiums = sortByDateDesc(races.filter((r) => isPodium(r) && r.position !== 1));
  return { wins, podiums };
}

export function teamStats(races: Race[], titles: Title[]): { podiums: number; wins: number; titles: number } {
  return {
    podiums: races.filter(isPodium).length,
    wins: races.filter((r) => isPodium(r) && r.position === 1).length,
    titles: titles.length,
  };
}

/** Every title (latest n at most), filled up to n with the latest podiums; newest first. */
export function tickerItems(races: Race[], titles: Title[], n = 6): Honour[] {
  const latestTitles = sortByDateDesc(titles).slice(0, n);
  const latestPodiums = sortByDateDesc(races.filter(isPodium)).slice(0, n - latestTitles.length);
  return sortHonours([
    ...latestTitles.map((title) => ({ kind: 'title' as const, title })),
    ...latestPodiums.map((race) => ({ kind: 'race' as const, race })),
  ]);
}

export function latestYear(races: Race[]): number | undefined {
  const [latest] = sortByDateDesc(races);
  return latest?.date.getUTCFullYear();
}

export function surnames(drivers: Driver[]): string {
  return drivers.length ? drivers.map((d) => d.lastName).join(' · ') : '—';
}
