export type Lang = 'it' | 'en';
export const LANGS: readonly Lang[] = ['it', 'en'];

/** A text written by the team: Italian required, English optional. */
export interface Localized {
  it: string;
  en?: string | null;
}

/** The text in the requested language; English falls back to Italian. */
export function loc(value: Localized, lang: Lang): string {
  if (lang === 'en' && value.en && value.en.trim() !== '') return value.en;
  return value.it;
}

const it = {
  'nav.about': 'Chi siamo',
  'nav.drivers': 'Piloti',
  'nav.results': 'Risultati',
  'nav.palmares': 'Palmarès',
  'nav.media': 'Media',
  'nav.partners': 'Partner',
  'nav.join': 'Unisciti',
  'nav.mainLabel': 'Principale',
  'nav.mobileLabel': 'Menu mobile',
  'nav.menuOpen': 'Apri il menu',
  'nav.menuClose': 'Chiudi il menu',
  'hero.kicker': 'Endurance team · Le Mans Ultimate · dal 2025',
  'hero.cta': 'Unisciti al team →',
  'hero.reel': 'Guarda il reel',
  'hero.reelClose': 'Chiudi il video',
  'about.kicker': '01 — Chi siamo',
  'about.platform': 'Piattaforma',
  'about.number': 'Numero di gara',
  'about.specialty': 'Specialità',
  'stats.podiums': 'Podi in endurance',
  'stats.wins': 'Vittorie',
  'stats.titleOne': 'Titolo {championship}',
  'stats.titles': 'Titoli',
  'stats.number': 'Il nostro numero di gara',
  'drivers.kicker': '02 — Piloti',
  'drivers.title': 'Il talento dietro',
  'drivers.titleAccent': 'il #305.',
  'drivers.lead':
    'Piloti, strateghi e academy: la squadra che porta in pista Dragone Racing tra Hypercar, LMP2 e GT3.',
  'drivers.ghost': 'PILOTI',
  'drivers.openSeat': 'Posto libero',
  'drivers.apply': 'Candidati →',
  'drivers.hint': 'Passa sopra un nome per vedere il pilota.',
  'drivers.portraitAlt': 'Ritratto illustrato di {name}',
  'results.kicker': '03 — Risultati',
  'results.title': 'Risultati',
  'results.titleAccent': 'recenti.',
  'results.lead': 'Le ultime gare del team nei campionati endurance di Le Mans Ultimate.',
  'results.filterLabel': 'Filtra per campionato',
  'results.all': 'Tutte',
  'results.group.wec': 'WEC',
  'results.group.elms': 'ELMS',
  'results.group.speciali': 'Eventi speciali',
  'results.live': 'Live timing · stagione {year}',
  'results.col.pos': 'Pos',
  'results.col.race': 'Gara',
  'results.col.championship': 'Campionato',
  'results.col.class': 'Classe',
  'results.col.entry': 'Numero',
  'results.col.drivers': 'Piloti',
  'palmares.kicker': '04 — Hall of Fame',
  'palmares.title': 'Palmarès',
  'palmares.titleAccent': 'e trofei.',
  'palmares.lead': '{wins}, {titles} e {podiums} dal 2025.',
  'palmares.winners': 'Vincitori',
  'palmares.champions': 'Campioni',
  'palmares.ghost': 'TROFEI',
  'plural.win.one': 'vittoria',
  'plural.win.many': 'vittorie',
  'plural.title.one': 'titolo',
  'plural.title.many': 'titoli',
  'plural.podium.one': 'podio',
  'plural.podium.many': 'podi',
  'media.kicker': '05 — Media',
  'media.title': 'Azione',
  'media.titleAccent': 'in pista.',
  'media.lead': 'Gli scatti dalle nostre gare.',
  'media.instagram': 'Seguici su Instagram',
  'partners.kicker': '06 — Partner & sponsor',
  'partners.title': 'I nostri',
  'partners.titleAccent': 'partner.',
  'partners.lead': 'I marchi che fanno muovere la nostra passione.',
  'partners.ctaText': 'Vuoi legare il tuo marchio a Dragone Racing e al #305?',
  'partners.ctaLink': 'Diventa partner →',
  'partners.mailSubject': 'Partnership Dragone Racing',
  'join.kicker': '07 — Entra nel paddock',
  'join.title': 'Pronto a correre',
  'join.titleAccent': 'con noi?',
  'join.lead':
    "Trova la tua prossima griglia, segui l'azione o parla con il team. Il server è sempre aperto.",
  'join.write': 'Scrivici',
  'join.mailSubject': 'Voglio correre con Dragone Racing',
  'footer.claim':
    'Team italiano di simracing endurance su Le Mans Ultimate. Dal 2025, sempre con il #305.',
  'footer.explore': 'Esplora',
  'footer.contacts': 'Contatti',
  'footer.partners': 'Partner',
  'footer.joinTeam': 'Unisciti al team',
  'footer.top': 'Torna su ↑',
  'meta.title': 'Dragone Racing · Team italiano di simracing endurance',
  'meta.description':
    'Dragone Racing è un team italiano di simracing endurance su Le Mans Ultimate, con il #305 dal 2025.',
};

export type UiKey = keyof typeof it;

const en = {
  'nav.about': 'About us',
  'nav.drivers': 'Drivers',
  'nav.results': 'Results',
  'nav.palmares': 'Hall of Fame',
  'nav.media': 'Media',
  'nav.partners': 'Partners',
  'nav.join': 'Join us',
  'nav.mainLabel': 'Main',
  'nav.mobileLabel': 'Mobile menu',
  'nav.menuOpen': 'Open menu',
  'nav.menuClose': 'Close menu',
  'hero.kicker': 'Endurance team · Le Mans Ultimate · since 2025',
  'hero.cta': 'Join the team →',
  'hero.reel': 'Watch the reel',
  'hero.reelClose': 'Close video',
  'about.kicker': '01 — About us',
  'about.platform': 'Platform',
  'about.number': 'Racing number',
  'about.specialty': 'Specialty',
  'stats.podiums': 'Endurance podiums',
  'stats.wins': 'Wins',
  'stats.titleOne': '{championship} title',
  'stats.titles': 'Titles',
  'stats.number': 'Our racing number',
  'drivers.kicker': '02 — Drivers',
  'drivers.title': 'The talent behind',
  'drivers.titleAccent': 'the #305.',
  'drivers.lead':
    'Drivers, strategists and academy: the squad that takes Dragone Racing on track across Hypercar, LMP2 and GT3.',
  'drivers.ghost': 'DRIVERS',
  'drivers.openSeat': 'Open seat',
  'drivers.apply': 'Apply →',
  'drivers.hint': 'Hover over a name to see the driver.',
  'drivers.portraitAlt': 'Illustrated portrait of {name}',
  'results.kicker': '03 — Results',
  'results.title': 'Recent',
  'results.titleAccent': 'results.',
  'results.lead': "The team's latest races in Le Mans Ultimate endurance championships.",
  'results.filterLabel': 'Filter by championship',
  'results.all': 'All',
  'results.group.wec': 'WEC',
  'results.group.elms': 'ELMS',
  'results.group.speciali': 'Special events',
  'results.live': 'Live timing · season {year}',
  'results.col.pos': 'Pos',
  'results.col.race': 'Race',
  'results.col.championship': 'Championship',
  'results.col.class': 'Class',
  'results.col.entry': 'Entry',
  'results.col.drivers': 'Drivers',
  'palmares.kicker': '04 — Hall of Fame',
  'palmares.title': 'Honours',
  'palmares.titleAccent': '& trophies.',
  'palmares.lead': '{wins}, {titles} and {podiums} since 2025.',
  'palmares.winners': 'Winners',
  'palmares.champions': 'Champions',
  'palmares.ghost': 'TROPHIES',
  'plural.win.one': 'win',
  'plural.win.many': 'wins',
  'plural.title.one': 'title',
  'plural.title.many': 'titles',
  'plural.podium.one': 'podium',
  'plural.podium.many': 'podiums',
  'media.kicker': '05 — Media',
  'media.title': 'On-track',
  'media.titleAccent': 'action.',
  'media.lead': 'Shots from our races.',
  'media.instagram': 'Follow us on Instagram',
  'partners.kicker': '06 — Partners & sponsors',
  'partners.title': 'Our',
  'partners.titleAccent': 'partners.',
  'partners.lead': 'The brands that keep our grid moving.',
  'partners.ctaText': 'Want to tie your brand to Dragone Racing and the #305?',
  'partners.ctaLink': 'Become a partner →',
  'partners.mailSubject': 'Partnership Dragone Racing',
  'join.kicker': '07 — Join the paddock',
  'join.title': 'Ready to race',
  'join.titleAccent': 'with us?',
  'join.lead':
    'Find your next grid, follow the action, or talk to the team. The server is always open.',
  'join.write': 'Write to us',
  'join.mailSubject': 'I want to race with Dragone Racing',
  'footer.claim':
    'Italian endurance simracing team on Le Mans Ultimate. Since 2025, always with the #305.',
  'footer.explore': 'Explore',
  'footer.contacts': 'Contacts',
  'footer.partners': 'Partners',
  'footer.joinTeam': 'Join the team',
  'footer.top': 'Back to top ↑',
  'meta.title': 'Dragone Racing · Italian endurance simracing team',
  'meta.description':
    'Dragone Racing is an Italian endurance simracing team on Le Mans Ultimate, racing the #305 since 2025.',
} satisfies Record<UiKey, string>;

export const ui: Record<Lang, Record<UiKey, string>> = { it, en };

/** Fixed interface text, with {name} placeholders filled from vars. */
export function t(lang: Lang, key: UiKey, vars?: Record<string, string | number>): string {
  const text = ui[lang][key];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** "MM.YYYY", read in UTC so content dates never shift by a day. */
export function formatMonth(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${month}.${date.getUTCFullYear()}`;
}

/** "S11" -> "Stagione 11" / "Season 11"; anything else unchanged. */
export function seasonLabel(season: string, lang: Lang): string {
  const match = /^S(\d+)$/i.exec(season.trim());
  if (!match) return season;
  return `${lang === 'it' ? 'Stagione' : 'Season'} ${match[1]}`;
}

export function plural(n: number, lang: Lang, key: 'win' | 'title' | 'podium'): string {
  const form = n === 1 ? 'one' : 'many';
  return `${n} ${ui[lang][`plural.${key}.${form}` as UiKey]}`;
}
