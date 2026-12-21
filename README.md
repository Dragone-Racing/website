# Dragone Racing · sito

Il sito del team Dragone Racing: italiano su `/`, inglese su `/en/`.
È un sito statico costruito con [Astro](https://astro.build). I contenuti stanno in file YAML dentro `src/content/` e si modificano da un pannello.

## Come aggiornare il sito

1. Apri [app.pagescms.org](https://app.pagescms.org) e accedi. Chi è stato invitato via email non ha bisogno di un account GitHub.
2. Scegli il progetto **Dragone-Racing/website**.
3. Modifica e premi **Salva**.

Sezioni del pannello:

| Sezione | Cosa contiene |
|---|---|
| Gare | Ogni gara: data, campionato, stagione, classe, numero, vettura, risultato (posizione o ritiro), piloti. La tabella Risultati mostra le ultime 10; vittorie e podi finiscono anche nel Palmarès. |
| Piloti | Nome, ruolo, categorie, ritratto e ordine nell'elenco. |
| Titoli | I campionati vinti, mostrati nel Palmarès. |
| Partner | Nome, sito, logo e ordine nella striscia dei partner. |
| Galleria e video | Le 6 foto della sezione Media e il reel del team. |
| Impostazioni del sito | Slogan, testi di "Chi siamo", email, Instagram, foto dell'apertura, di "Chi siamo" e di "Unisciti", "Posto libero". |
| Campionati | I campionati e la linguetta della tabella Risultati in cui compaiono. |

Dopo il salvataggio il sito si aggiorna in circa 3 minuti. Lo stato si vede dal link **Stato della pubblicazione** in cima a ogni scheda del pannello, oppure nella pagina [Actions](https://github.com/Dragone-Racing/website/actions): pallino verde, pubblicato; rosso, non pubblicato.

Se un salvataggio contiene un errore, il sito resta com'era e su GitHub si apre la issue **Ultimo aggiornamento non pubblicato**. La issue (e l'email che arriva a chi segue il repository) riporta il messaggio d'errore, per esempio `Gara "2026-12-daytona-305": pilota "…" non trovato`; lo stesso messaggio compare nella pagina della pubblicazione su GitHub. Correggi il contenuto indicato e salva di nuovo: alla prima pubblicazione riuscita la issue si chiude da sola. Se la issue dice che il problema non riguarda i contenuti, basta riprovare con **Re-run jobs** dalla pagina dei dettagli.

## Regole sui contenuti

- **Loghi dei partner:** PNG, SVG o WebP con sfondo trasparente. Sul sito i loghi diventano bianchi.
- **Togliere un pilota:** spegni **Attivo**, non cancellare la scheda. Le gare passate continuano a citarlo; se una gara cita un pilota cancellato, la pubblicazione si ferma.
- **Campionati e immagini usati altrove:** non cancellare un campionato citato da gare o titoli, né un'immagine usata in una scheda: la pubblicazione si ferma e la segnalazione dice quale manca.
- **Indirizzi:** il pannello controlla numero della vettura (`#305 …`), sito dei partner, Instagram, email e link YouTube prima di salvare, con le stesse regole della pubblicazione.
- **Ordine:** piloti e partner si ordinano per numero; vanno bene anche i decimali (1.5 per mettere qualcosa tra 1 e 2).
- **Galleria:** esattamente 6 foto orizzontali. La 1ª, la 2ª e la 5ª sono le più grandi.
- **Apertura:** esattamente 3 foto.
- **Reel:** un link YouTube oppure un file MP4/WebM caricato nel pannello; se ci sono entrambi vale YouTube. Senza reel il bottone non compare.
- **Inglese:** se un testo inglese resta vuoto, il sito inglese mostra quello italiano.
- **Gare:** il **Risultato** è obbligatorio: scegli la posizione (da 1° a 60°) oppure **Ritirato (DNF)**. La stagione puoi scriverla anche in minuscolo (s14): sul sito è sempre S14. Se non sai il giorno esatto, usa il 1° del mese: il sito mostra solo mese e anno.

## Sviluppo locale

Serve Node 24 (vedi `.nvmrc`).

```sh
nvm use
npm ci
npm run dev          # sito su http://localhost:4321
npm test             # test unitari
npm run test:guard   # la build fallisce con contenuti non validi
npm run test:e2e     # test nel browser (la prima volta: npx playwright install chromium)
npm run check        # controllo dei tipi
```

Variabili usate dalla build: `SITE_URL` (dominio), `SITE_BASE` (percorso di base, es. `/website/`), `PUBLIC_NOINDEX` (`true` per non farsi indicizzare: ogni pagina ha `noindex` e non si pubblica la sitemap; la pubblicazione su GitHub Pages lo usa finché il sito resta all'indirizzo provvisorio).

## Struttura del progetto

| Cartella | Contenuto |
|---|---|
| `src/content/` | I contenuti del sito, un file YAML per gara, pilota, titolo, partner e campionato |
| `src/content.config.ts` | Gli schemi che validano i contenuti a ogni build |
| `src/assets/` | Foto, ritratti e loghi, ottimizzati durante la build |
| `src/components/` | Le sezioni della pagina |
| `src/i18n/` | I testi fissi dell'interfaccia in italiano e inglese |
| `src/lib/` | La logica: risultati, palmarès, statistiche, URL, caricamento dei dati |
| `src/styles/` | Gli stili, uno per sezione |
| `src/scripts/` | Il codice che gira nel browser: menu, piloti, filtri, reel |
| `scripts/build-errors.ts` | Estrae il messaggio d'errore leggibile per la issue di pubblicazione non riuscita |
| `src/pages/` | Le pagine: `/`, `/en/`, il reindirizzamento da `/it/` e `robots.txt` |
| `public/` | File pubblicati così come sono, compresi i video del reel |
| `tests/` | Test unitari, di build e nel browser |
| `.pages.yml` | La configurazione del pannello |
| `.github/workflows/` | La pubblicazione automatica su GitHub Pages |
