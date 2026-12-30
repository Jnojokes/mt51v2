// Accesso al pannello /admin con una sola password: chi scrive le storie non ha bisogno di GitHub.
// Variabili su Vercel:
//   PANNELLO_PASSWORD      la password da dare a chi pubblica (almeno 12 caratteri)
//   PANNELLO_GITHUB_TOKEN  chiave GitHub «fine-grained», limitata a questo repository, permesso Contents: Read and write
// Con la password giusta il pannello riceve la chiave e salva le storie nel repository.
const crypto = require('crypto');

const REPO = 'Jnojokes/mt51v2';
const MINIMO = 12;
const FINESTRA = 15 * 60 * 1000, TENTATIVI = 10;
const errori = new Map(); // tentativi sbagliati per indirizzo, finché vive questa istanza

const json = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
const impronta = s => crypto.createHash('sha256').update(s, 'utf8').digest();
const attendi = ms => new Promise(r => setTimeout(r, ms));

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { errore: 'Apri il pannello da /admin.' }); }
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  if (!req.headers.origin || !req.headers.origin.endsWith('//' + host)) return json(res, 403, { errore: 'Richiesta non valida.' });

  const giusta = (process.env.PANNELLO_PASSWORD || '').trim();
  const token = (process.env.PANNELLO_GITHUB_TOKEN || '').trim();
  if (!giusta || !token) return json(res, 503, { errore: 'Il pannello non è ancora attivo: mancano le variabili su Vercel.' });
  if (giusta.length < MINIMO) return json(res, 503, { errore: `La password impostata su Vercel è troppo corta: servono almeno ${MINIMO} caratteri.` });

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ora = Date.now();
  for (const [k, v] of errori) if (ora - v.da > FINESTRA) errori.delete(k);
  const e = errori.get(ip) || { n: 0, da: ora };
  if (e.n >= TENTATIVI) return json(res, 429, { errore: 'Troppi tentativi. Riprova tra un quarto d’ora.' });

  let d; try { d = await body(req); } catch (x) { return json(res, 400, { errore: 'Richiesta non leggibile.' }); }
  const scritta = typeof d?.password === 'string' ? d.password.slice(0, 500).trim() : '';
  if (!crypto.timingSafeEqual(impronta(scritta), impronta(giusta))) {
    errori.set(ip, { n: e.n + 1, da: e.da });
    await attendi(800);
    return json(res, 401, { errore: 'Password non corretta. Controlla maiuscole e minuscole.' });
  }
  errori.delete(ip);

  // la chiave è ancora valida? Meglio dirlo qui che lasciare un pannello che non salva
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'pannello-storie' } });
    if (r.status === 401) return json(res, 503, { errore: 'La password è giusta, ma la chiave di pubblicazione è scaduta: va rinnovata su Vercel.' });
    if (!r.ok) return json(res, 502, { errore: 'La password è giusta, ma il servizio di pubblicazione non risponde. Riprova tra poco.' });
    const { permissions } = await r.json();
    if (!permissions?.push) return json(res, 503, { errore: 'La password è giusta, ma la chiave di pubblicazione non può scrivere sul sito.' });
  } catch (x) {
    return json(res, 502, { errore: 'La password è giusta, ma il servizio di pubblicazione non risponde. Riprova tra poco.' });
  }
  return json(res, 200, { token });
};
