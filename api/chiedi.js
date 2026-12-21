// Funzione serverless (Vercel) per la chatbox di /analista/: risponde a una domanda nello stile dell'«Analista alla Fabbri»
// con un modello GRATUITO su Cloudflare Workers AI (piano Free: tetto giornaliero, oltre il quale le richieste falliscono senza addebiti).
// Le risposte si basano su analista/fonti/*.md (ricerca per parole chiave, lib/fonti.js); senza materiale specifico il bot risponde comunque da oracolo, con le fonti di metodo.
// Variabili (solo su Vercel, mai nel repo): CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN.
// Opzionali: AI_MODELS, RATE_PER_IP, RATE_PER_DAY, MAX_TOKENS, ALLOWED_ORIGINS. Vedi lib/analista-core.js.
// Privacy: nessuna cronologia salvata e nessun log del testo delle domande (si registrano solo codici di stato).
import fs from 'node:fs';
import path from 'node:path';
import {
  getConfig, corsHeaders, originAllowed, cleanQuestion, createLimiter,
  buildSystem, buildUser, trimToSentence, variaChiusura, tidy, outputProblem, SOFT, MAX_OUTPUT,
} from '../lib/analista-core.js';
import { loadFonti, searchFonti, fallbackPassages } from '../lib/fonti.js';

const limiter = createLimiter();
const fonti = loadFonti(path.join(process.cwd(), 'analista', 'fonti')); // caricate una volta per istanza
const read = (f) => fs.readFileSync(path.join(process.cwd(), 'analista', f), 'utf8');

const send = (res, code, obj, headers = {}) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
};

/**
 * Unico punto di contatto col modello: per passare a un altro provider (es. Claude Haiku) basta sostituire questa funzione.
 * Contratto: callModel({ system, user, cfg }) -> { text, truncated } oppure lancia un errore con .status (HTTP del provider, 504 se timeout).
 */
async function callModel({ system, user, cfg }) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${cfg.account}/ai/v1/chat/completions`;
  let lastStatus = 0;
  for (const model of cfg.models) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
          max_tokens: cfg.maxTokens,
          temperature: cfg.temperature,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      lastStatus = r.status;
      if (r.ok) {
        const j = await r.json();
        const choice = j?.choices?.[0];
        return { text: String(choice?.message?.content ?? ''), truncated: choice?.finish_reason === 'length' };
      }
      if (r.status !== 404 && r.status !== 429 && r.status < 500) break; // errore non recuperabile (token, richiesta): inutile provare altri modelli
    } catch { lastStatus = 504; }
  }
  throw Object.assign(new Error('model-failed'), { status: lastStatus || 502 });
}

export default async function handler(req, res) {
  const cfg = getConfig(process.env);
  const origin = req.headers.origin;
  const cors = corsHeaders(origin, cfg);

  if (req.method === 'OPTIONS') { // preflight del browser
    res.statusCode = originAllowed(origin, cfg) ? 204 : 403;
    for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
    return res.end();
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Metodo non consentito.' }, cors);
  if (!originAllowed(origin, cfg)) return send(res, 403, { error: 'Origine non consentita.' });
  if (!cfg.account || !cfg.token) return send(res, 501, { code: 'no-server-key', error: 'Servizio non configurato.' }, cors);

  let q;
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    q = cleanQuestion(b.domanda);
  } catch { return send(res, 400, { error: 'Richiesta non valida.' }, cors); }
  if (q.error) return send(res, 400, { code: q.code, error: q.error }, cors);

  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!limiter.allowIp(ip, cfg.perIp)) return send(res, 429, { code: 'quota-ip', error: 'Troppe domande in poco tempo: riprova tra qualche minuto.' }, cors);
  // Ricerca sul materiale interno; se non c'è nulla di specifico il bot risponde comunque da oracolo, con le fonti di metodo.
  const specific = searchFonti(q.text, fonti);
  const passages = specific.length ? specific : fallbackPassages(fonti);
  if (!limiter.dayOk(cfg.perDay)) return send(res, 429, { code: 'quota-day', error: 'Il limite gratuito di oggi è esaurito: riprova domani.' }, cors);

  let system;
  try { system = buildSystem(read('scheda-stile.md'), read('ispirazione.md')); } catch { return send(res, 500, { error: 'Servizio non disponibile.' }, cors); }

  try {
    limiter.countDay(); // si conta prima della chiamata: richieste in parallelo non possono sforare il tetto
    const user = buildUser(q.text, passages);
    const ispirazione = read('ispirazione.md');
    let text = '', problem = 'vuota', ultimaOk = '';
    for (let tentativo = 0; tentativo < 3 && problem; tentativo++) { // fino a 3 tentativi se il controllo scarta la risposta
      const out = await callModel({ system, user, cfg });
      text = tidy(out.text);
      if (out.truncated) text = trimToSentence(text);
      problem = outputProblem(text, ispirazione);
      if (problem && SOFT.has(problem)) ultimaOk = text; // difetto di stile, non di sicurezza: tenuta come ripiego
      if (problem) console.warn('chiedi: risposta scartata:', problem, 'tentativo', tentativo + 1);
    }
    if (problem && ultimaOk) { // dopo i tentativi meglio una risposta un po' imperfetta che un errore
      text = ultimaOk.length > MAX_OUTPUT ? trimToSentence(ultimaOk.slice(0, MAX_OUTPUT)) : ultimaOk;
      problem = null;
    }
    if (problem) return send(res, 502, { error: 'Risposta non valida: riprova.' }, cors);
    return send(res, 200, { risposta: variaChiusura(text) }, cors);
  } catch (e) {
    console.warn('chiedi: errore modello, stato', e.status); // solo il codice, mai il testo della domanda
    if (e.status === 429) return send(res, 429, { code: 'quota-model', error: 'Il limite gratuito del servizio è esaurito: riprova più tardi o domani.' }, cors);
    return send(res, 502, { error: 'Il servizio non risponde: riprova tra poco.' }, cors);
  }
}
