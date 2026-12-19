# dizionario-fabbriano
Dizionario di Dario Fabbri

## Chiedi all'analista

La pagina `/analista/` ospita una chatbox: un'AI (Cloudflare Workers AI) risponde nello stile di Dario Fabbri. È un omaggio, non è Dario Fabbri.

- **Sito statico:** resta su GitHub Pages (tutte le pagine HTML).
- **API:** `api/chiedi.js` è una funzione serverless sul progetto Vercel `dizionario-fabbriano` (`https://dizionario-fabbriano.vercel.app/api/chiedi`). `.vercelignore` esclude le pagine HTML, quindi Vercel serve solo l'API.
- **Variabili su Vercel** (mai nel repo in chiaro): `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` sono obbligatorie. `ALLOWED_ORIGINS` elenca i domini autorizzati a chiamare l'API (di default solo `https://fabriziomartini.github.io`). Opzionali: `AI_MODELS`, `RATE_PER_IP`, `RATE_PER_DAY`, `MAX_TOKENS`. Dettagli in `lib/analista-core.js`.
- **Stile:** la scheda di stile è in `analista/scheda-stile.md`.
- **Test:** `npm test` (14 test su limiti, origini e filtri della risposta).
- **Segreti:** il file `.env` è cifrato con git-crypt (`git-crypt unlock` per leggerlo).
