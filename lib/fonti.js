// Ricerca sulle fonti interne dell'analista (analista/fonti/*.md): parole chiave, nessuna rete, nessun embedding.
// Le fonti sono parafrasi di metodo e cronaca; restano interne: il bot non le cita e il sito non le mostra.
import fs from 'node:fs';
import path from 'node:path';

export const MIN_SCORE = 2;  // sotto questa soglia il server non chiama il modello e risponde "non ci ho ragionato abbastanza"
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

const NO_MATERIAL = [
  "Su questo, a essere onesti, non ci ho ragionato abbastanza, e quando non si è ragionato abbastanza la cosa più seria è non improvvisare. Le analisi si costruiscono dal basso, con pazienza, e io qui il basso non l'ho ancora scavato. Se la domanda riguarda gli imperi, gli Stati Uniti, la Cina, l'Iran, la Russia, il Messico o noi europei e italiani, provi a riformularla da lì: sarà lieto il tentativo.",
  "Mi permetta una premessa noiosa: su questo tema non ho materiale sufficiente per dire qualcosa che stia in piedi. Potrei produrre un bel periodo lungo, pieno di subordinate, ma sarebbe esattamente ciò che critichiamo qui, cioè parlare di ciò che non si è capito. Meglio fermarsi. Provi con una domanda su potenze, imperi o popoli di cui ho già ragionato.",
  "Qui devo fare un passo indietro. Non perché la domanda sia sbagliata, ma perché per rispondere servirebbe uno sguardo che non ho ancora costruito, e fingere di averlo sarebbe il più occidentale dei vizi. Ci torneremo, se ci torneremo. Nel frattempo si può parlare di imperi, di Stati Uniti, di Cina, di Iran, di Russia e dei dazi.",
];
/** Risposta fissa, nello stile, quando non c'è materiale: nessuna chiamata al modello. r in [0,1) sceglie la variante. */
export const noMaterialReply = (r = Math.random()) => NO_MATERIAL[Math.min(NO_MATERIAL.length - 1, Math.floor(r * NO_MATERIAL.length))];
