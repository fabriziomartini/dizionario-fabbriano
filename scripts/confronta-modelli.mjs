#!/usr/bin/env node
// Confronta modelli di fornitori diversi sulle stesse domande, con il prompt vero del bot (scheda + esempi + fonti).
// Il fornitore si capisce dal nome del modello: «@cf/...» Cloudflare, «claude-...» Anthropic, «deepseek-...» DeepSeek.
// Le chiavi si passano solo come variabili d'ambiente (mai nel repo), e servono solo per i fornitori che usi:
//   CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN, ANTHROPIC_API_KEY, DEEPSEEK_API_KEY.
//
// Elenco dei modelli di testo Cloudflare del tuo account:
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/confronta-modelli.mjs --lista
// Confronto (modelli separati da virgola, domande opzionali dopo --):
//   ... node scripts/confronta-modelli.mjs @cf/meta/llama-3.3-70b-instruct-fp8-fast,claude-haiku-5-5,deepseek-flash [-- "domanda 1" "domanda 2"]
// Ogni chiamata consuma quota o credito: meno modelli e domande, meno consumo (5 domande x 3 modelli = 15 risposte brevi).
import fs from 'node:fs';
import path from 'node:path';
import { buildSystem, buildUser, tidy, outputProblem } from '../lib/analista-core.js';
import { loadFonti, searchFonti, fallbackPassages } from '../lib/fonti.js';

const E = process.env;
const args = process.argv.slice(2);
const cf = () => {
  if (!E.CLOUDFLARE_ACCOUNT_ID || !E.CLOUDFLARE_API_TOKEN) throw new Error('mancano CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN');
  return { base: `https://api.cloudflare.com/client/v4/accounts/${E.CLOUDFLARE_ACCOUNT_ID}/ai`, head: { Authorization: `Bearer ${E.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' } };
};

if (args[0] === '--lista') {
  const { base, head } = cf();
  const r = await fetch(`${base}/models/search?task=Text%20Generation&per_page=100`, { headers: head });
  const j = await r.json();
  if (!r.ok) { console.error('Errore', r.status, JSON.stringify(j.errors || j).slice(0, 300)); process.exit(1); }
  for (const m of j.result || []) console.log(m.name);
  process.exit(0);
}

/** Una chiamata a un modello: restituisce il testo. Lancia un errore con messaggio leggibile. */
async function chiedi(model, system, user) {
  const chat = async (url, headers, extra = {}) => {
    const r = await fetch(url, { method: 'POST', headers, signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: 300, temperature: 0.9, ...extra }) });
    const j = await r.json();
    if (!r.ok) throw new Error(`errore ${r.status} ${JSON.stringify(j.errors || j.error || j).slice(0, 200)}`);
    return String(j?.choices?.[0]?.message?.content ?? '');
  };
  if (model.startsWith('claude-')) {
    if (!E.ANTHROPIC_API_KEY) throw new Error('manca ANTHROPIC_API_KEY');
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(60_000),
      headers: { 'x-api-key': E.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 300, temperature: 0.9, system, messages: [{ role: 'user', content: user }] }) });
    const j = await r.json();
    if (!r.ok) throw new Error(`errore ${r.status} ${JSON.stringify(j.error || j).slice(0, 200)}`);
    return (j.content || []).map((b) => b.text || '').join('');
  }
  if (model.startsWith('deepseek-')) {
    if (!E.DEEPSEEK_API_KEY) throw new Error('manca DEEPSEEK_API_KEY');
    return chat(E.DEEPSEEK_API_URL || 'https://api.deepseek.com/chat/completions', { Authorization: `Bearer ${E.DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' }, { thinking: { type: 'disabled' } });
  }
  const { base, head } = cf();
  return chat(`${base}/v1/chat/completions`, head);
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
      const text = tidy(await chiedi(model, system, user));
      const parole = text.split(/\s+/).filter(Boolean).length;
      console.log(`\n> ${q}  (${parole} parole, ${((Date.now() - t0) / 1000).toFixed(1)}s, filtro: ${outputProblem(text, ispirazione) || 'ok'})\n${text}`);
    } catch (e) { console.log(`\n> ${q}\n[${e.message}]`); }
  }
}
