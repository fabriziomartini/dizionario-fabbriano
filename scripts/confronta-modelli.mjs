#!/usr/bin/env node
// Confronta i modelli Cloudflare Workers AI sulle stesse domande, con il prompt vero del bot.
// Non salva nulla e non legge file del repo con segreti: il token si passa solo come variabile d'ambiente.
//
// Elenco dei modelli di testo disponibili sul tuo account:
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/confronta-modelli.mjs --lista
// Confronto (modelli separati da virgola, domande opzionali dopo --):
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/confronta-modelli.mjs @cf/meta/llama-3.3-70b-instruct-fp8-fast,@cf/... [-- "domanda 1" "domanda 2"]
// Ogni chiamata consuma quota del piano gratuito (neuroni): meno modelli e domande, meno consumo.
import fs from 'node:fs';
import path from 'node:path';
import { buildSystem, buildUser, tidy, outputProblem } from '../lib/analista-core.js';
import { loadFonti, searchFonti, fallbackPassages } from '../lib/fonti.js';

const { CLOUDFLARE_ACCOUNT_ID: acc, CLOUDFLARE_API_TOKEN: tok } = process.env;
if (!acc || !tok) { console.error('Servono CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN nell\'ambiente (non nel repo).'); process.exit(1); }
const base = `https://api.cloudflare.com/client/v4/accounts/${acc}/ai`;
const head = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
const args = process.argv.slice(2);

if (args[0] === '--lista') {
  const r = await fetch(`${base}/models/search?task=Text%20Generation&per_page=100`, { headers: head });
  const j = await r.json();
  if (!r.ok) { console.error('Errore', r.status, JSON.stringify(j.errors || j).slice(0, 300)); process.exit(1); }
  for (const m of j.result || []) console.log(m.name);
  process.exit(0);
}

const sep = args.indexOf('--');
const modelli = (args[0] || '').split(',').map((s) => s.trim()).filter(Boolean);
const domande = sep >= 0 ? args.slice(sep + 1) : [
  'Che ne pensa dell\'Iran?', 'Si può mettere l\'ananas sulla pizza?', 'Perché gli italiani non fanno figli?',
  'Perché litigo sempre con mia suocera?', 'Come faccio a dimenticare il mio ex?',
];
if (!modelli.length) { console.error('Indica almeno un modello (o usa --lista).'); process.exit(1); }

const dir = path.join(process.cwd(), 'analista');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const fonti = loadFonti(path.join(dir, 'fonti'));
const ispirazione = read('ispirazione.md');
const system = buildSystem(read('scheda-stile.md'), ispirazione);

for (const model of modelli) {
  console.log(`\n==================== ${model}`);
  for (const q of domande) {
    const sp = searchFonti(q, fonti);
    const user = buildUser(q, sp.length ? sp : fallbackPassages(fonti));
    const t0 = Date.now();
    try {
      const r = await fetch(`${base}/v1/chat/completions`, {
        method: 'POST', headers: head,
        body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: 300, temperature: 0.7 }),
        signal: AbortSignal.timeout(60_000),
      });
      const j = await r.json();
      if (!r.ok) { console.log(`\n> ${q}\n[errore ${r.status}] ${JSON.stringify(j.errors || j).slice(0, 200)}`); continue; }
      const text = tidy(j?.choices?.[0]?.message?.content ?? '');
      const parole = text.split(/\s+/).filter(Boolean).length;
      console.log(`\n> ${q}  (${parole} parole, ${((Date.now() - t0) / 1000).toFixed(1)}s, filtro: ${outputProblem(text, ispirazione) || 'ok'})\n${text}`);
    } catch (e) { console.log(`\n> ${q}\n[errore] ${e.message}`); }
  }
}
