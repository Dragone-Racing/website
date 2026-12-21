import { getCollection } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { loc, type Lang } from '../i18n/ui';
import {
  ContentError,
  activeGroups,
  latestYear,
  palmares,
  refKey,
  resolveRaces,
  resolveTitles,
  resultRows,
  teamStats,
  tickerItems,
  type Championship,
  type Driver,
  type FilterGroup,
  type Honour,
  type Race,
  type ResultRow,
  type Title,
} from './races';
import { instagramHandle, withBase, youtubeId } from './url';

export interface Photo {
  image: ImageMetadata;
  caption: string;
  alt: string;
}

export type Reel = { kind: 'youtube'; id: string } | { kind: 'video'; src: string };

export type DriverCategory = 'Hypercar' | 'LMP2' | 'GT3';

export interface DriverCard {
  key: string;
  firstName: string;
  lastName: string;
  role: string;
  categories: DriverCategory[];
  portrait: ImageMetadata;
}

export interface PartnerItem {
  name: string;
  link?: string;
  logo: ImageMetadata;
}

export interface SiteData {
  lang: Lang;
  slogan: string;
  about: { title: string; titleAccent: string; intro: string; paragraphs: string[]; photo: Photo };
  email: string;
  instagram: string;
  instagramHandle: string;
  heroSlides: Photo[];
  joinPhoto: ImageMetadata;
  openSeat: boolean;
  drivers: DriverCard[];
  rows: ResultRow[];
  groups: FilterGroup[];
  latestYear?: number;
  wins: Honour[];
  podiums: Race[];
  stats: { podiums: number; wins: number; titles: number };
  titles: Title[];
  ticker: Honour[];
  partners: PartnerItem[];
  gallery: Photo[];
  reel?: Reel;
}

/** Key used by references: the file name without extension, as Pages CMS stores the path. */
function entryKey(entry: { id: string; filePath?: string }): string {
  return refKey(entry.filePath ?? entry.id);
}

function single<T>(entries: T[], name: string): T {
  if (entries.length !== 1) throw new ContentError(`Manca il file "${name}".`);
  return entries[0];
}

export async function loadSite(lang: Lang): Promise<SiteData> {
  const [campionati, piloti, gare, titoli, partner, galleria, impostazioni] = await Promise.all([
    getCollection('campionati'),
    getCollection('piloti'),
    getCollection('gare'),
    getCollection('titoli'),
    getCollection('partner'),
    getCollection('galleria'),
    getCollection('impostazioni'),
  ]);
  const settings = single(impostazioni, 'impostazioni').data;
  const gallery = single(galleria, 'galleria').data;

  const champs = new Map<string, Championship>(
    campionati.map((e) => [entryKey(e), { key: entryKey(e), name: e.data.nome, group: e.data.filtro }]),
  );
  // Inactive drivers stay resolvable: past races keep their crew.
  const driverMap = new Map<string, Driver>(
    piloti.map((e) => [entryKey(e), { key: entryKey(e), firstName: e.data.nome, lastName: e.data.cognome }]),
  );
  const races = resolveRaces(
    gare.map((e) => ({ id: e.id, data: e.data })),
    driverMap,
    champs,
  );
  const titles = resolveTitles(
    titoli.map((e) => ({ id: e.id, data: e.data })),
    driverMap,
    champs,
  );
  const rows = resultRows(races);
  const { wins, podiums } = palmares(races, titles);

  const photo = (p: { immagine: ImageMetadata; didascalia: string; alt: { it: string; en?: string } }): Photo => ({
    image: p.immagine,
    caption: p.didascalia,
    alt: loc(p.alt, lang),
  });

  let reel: Reel | undefined;
  if (gallery.reel_youtube) reel = { kind: 'youtube', id: youtubeId(gallery.reel_youtube)! };
  else if (gallery.reel_video) reel = { kind: 'video', src: withBase(gallery.reel_video, import.meta.env.BASE_URL) };

  return {
    lang,
    slogan: loc(settings.slogan, lang),
    about: {
      title: loc(settings.chi_siamo.titolo, lang),
      titleAccent: loc(settings.chi_siamo.titolo_evidenza, lang),
      intro: loc(settings.chi_siamo.intro, lang),
      paragraphs: settings.chi_siamo.paragrafi.map((p) => loc(p, lang)),
      photo: photo(settings.foto_chi_siamo),
    },
    email: settings.email,
    instagram: settings.instagram,
    instagramHandle: instagramHandle(settings.instagram),
    heroSlides: settings.foto_apertura.map(photo),
    joinPhoto: settings.foto_unisciti.immagine,
    openSeat: settings.posto_libero,
    drivers: piloti
      .filter((e) => e.data.attivo)
      .sort((a, b) => a.data.ordine - b.data.ordine)
      .map((e) => ({
        key: entryKey(e),
        firstName: e.data.nome,
        lastName: e.data.cognome,
        role: loc(e.data.ruolo, lang),
        categories: e.data.categorie,
        portrait: e.data.ritratto,
      })),
    rows,
    groups: activeGroups(rows),
    latestYear: latestYear(races),
    wins,
    podiums,
    stats: teamStats(races, titles),
    titles,
    ticker: tickerItems(races, titles),
    partners: partner
      .sort((a, b) => a.data.ordine - b.data.ordine)
      .map((e) => ({ name: e.data.nome, link: e.data.link, logo: e.data.logo })),
    gallery: gallery.foto.map(photo),
    reel,
  };
}
