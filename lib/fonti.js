// Ricerca sulle fonti interne dell'analista (analista/fonti/*.md): parole chiave, nessuna rete, nessun embedding.
// Le fonti sono parafrasi di metodo e cronaca; restano interne: il bot non le cita e il sito non le mostra.
import fs from 'node:fs';
import path from 'node:path';

export const MIN_SCORE = 2;  // sotto questa soglia non ci sono passaggi specifici: il bot risponde comunque, con le fonti di metodo
export const MAX_PASSAGES = 3;

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Legge una fonte: frontmatter minimale (chiave: valore) + testo. Il campo "video" resta un metadato interno e non viene esposto. */
export function parseFonte(raw) {
  const m = String(raw).replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return {
    id: meta.id, tema: meta.tema, tipo: meta.tipo,
    parole: (meta.parole || '').split(',').map((s) => s.trim()).filter(Boolean),
    testo: m[2].trim(),
  };
}

export function loadFonti(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()
    .map((f) => parseFonte(fs.readFileSync(path.join(dir, f), 'utf8'))).filter((f) => f && f.id && f.testo);
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function hits(q, kw) {
  const k = norm(kw);
  if (!k) return false;
  // parole corte: corrispondenza esatta ("usa" non deve trovarsi in "causa"); lunghe: inizio parola (radici come "strateg")
  const re = new RegExp(`(^| )${escape(k)}${k.length <= 4 ? '( |$)' : ''}`);
  return re.test(q);
}

/** Restituisce i passaggi più pertinenti (max k) con punteggio >= soglia, dal più al meno rilevante. */
export function searchFonti(question, fonti, { k = MAX_PASSAGES, min = MIN_SCORE } = {}) {
  const q = norm(question);
  const out = [];
  for (const f of fonti) {
    let score = 0;
    for (const kw of f.parole) if (hits(q, kw)) score += kw.includes(' ') ? 3 : 2;
    if (score > 0) out.push({ id: f.id, tema: f.tema, tipo: f.tipo, testo: f.testo, score });
  }
  return out.filter((r) => r.score >= min).sort((a, b) => b.score - a.score).slice(0, k);
}

/** "Chi sei?", "sei Dario Fabbri?": vanno al modello anche senza materiale, perché le regole fisse dicono come rispondere. */
export function isIdentityQuestion(question) {
  return /\bchi\s+sei\b|\bsei\s+(proprio\s+)?(dario|fabbri)\b|\bsei\s+(un|una|il|lo)?\s*(bot|ai|ia|intelligenza|robot|persona|vero|umano)\b|\bcome\s+ti\s+chiami\b/.test(norm(question));
}

/** Senza passaggi pertinenti il bot risponde lo stesso, da oracolo: gli diamo le fonti di metodo come base di ragionamento. */
export const FALLBACK_IDS = ['metodo-geopolitica-umana', 'imperi-logica-gloria', 'occidente-cecita-antropologica'];
export const fallbackPassages = (fonti) => FALLBACK_IDS.map((id) => fonti.find((f) => f.id === id)).filter(Boolean).map((f) => ({ id: f.id, tema: f.tema, tipo: f.tipo, testo: f.testo, score: 0 }));
