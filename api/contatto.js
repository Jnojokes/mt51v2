// Modulo «Scheda progetto» della home: riceve la richiesta e la manda per email a Mauro.
// Invio con Resend (resend.com). Variabili su Vercel:
//   RESEND_API_KEY  obbligatoria
//   CONTATTI_A      destinatario (predefinito: mauro.testatonda@gmail.com)
//   CONTATTI_DA     mittente verificato, es. "Sito Mauro Testatonda <sito@maurotestatonda.it>"
//                   (senza dominio verificato Resend permette solo onboarding@resend.dev verso l'email dell'account)
// Nessun dato viene salvato: la richiesta passa e arriva in casella.

const A = process.env.CONTATTI_A || 'mauro.testatonda@gmail.com';
const DA = process.env.CONTATTI_DA || 'Sito Mauro Testatonda <onboarding@resend.dev>';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}
const json = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { ok: false, errore: 'Usa il modulo del sito.' }); }
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const origin = req.headers.origin || '';
  if (origin && !origin.endsWith('//' + host)) return json(res, 403, { ok: false, errore: 'Richiesta non valida.' });

  let d; try { d = await body(req); } catch (e) { return json(res, 400, { ok: false, errore: 'Richiesta non leggibile.' }); }

  // trappole per i robot: campo nascosto compilato o modulo inviato in meno di 3 secondi → fingiamo che sia andata
  if (clip(d.sito, 200) || (+d.t > 0 && +d.t < 3000)) return json(res, 200, { ok: true });

  const r = {
    nome: clip(d.nome, 120), azienda: clip(d.azienda, 160), email: clip(d.email, 200).toLowerCase(), telefono: clip(d.telefono, 40),
    servizi: (Array.isArray(d.servizi) ? d.servizi : []).slice(0, 8).map(s => clip(s, 60)).filter(Boolean),
    quando: clip(d.quando, 60), preferenza: clip(d.preferenza, 30), messaggio: clip(d.messaggio, 5000)
  };
  const errori = {};
  if (r.nome.length < 2) errori.nome = 'Scrivi nome e cognome.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(r.email)) errori.email = 'Serve un’email valida, per esempio nome@azienda.it.';
  if ((r.preferenza === 'Telefono' || r.preferenza === 'WhatsApp') && r.telefono.replace(/\D/g, '').length < 6) errori.telefono = 'Per richiamarti serve il numero.';
  if (d.privacy !== true) errori.privacy = 'Serve il consenso per poterti rispondere.';
  if (Object.keys(errori).length) return json(res, 422, { ok: false, errori });

  if (!process.env.RESEND_API_KEY) return json(res, 503, { ok: false, codice: 'non-configurato', errore: 'L’invio diretto non è ancora attivo.' });

  const righe = [
    ['Nome', r.nome], ['Azienda', r.azienda], ['Email', r.email], ['Telefono', r.telefono],
    ['Di cosa ha bisogno', r.servizi.join(', ')], ['Tempi', r.quando], ['Preferisce essere ricontattato via', r.preferenza]
  ].filter(([, v]) => v);
  const text = righe.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nProgetto:\n${r.messaggio || '(nessun messaggio)'}\n\n— Inviato dal modulo del sito. Rispondi a questa email per scrivere direttamente a ${r.nome}.`;
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1A1714;max-width:620px">
<p style="font-size:20px;margin:0 0 16px">Nuova richiesta dal sito</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%">${righe.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e5ded2;color:#5B544B;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e5ded2">${esc(v)}</td></tr>`).join('')}</table>
<p style="margin:20px 0 6px;color:#5B544B">Il progetto</p>
<p style="margin:0;white-space:pre-wrap">${esc(r.messaggio || '(nessun messaggio)')}</p>
<p style="margin:24px 0 0;font-size:13px;color:#8C8479">Rispondi a questa email per scrivere direttamente a ${esc(r.nome)}.</p></div>`;

  try {
    const s = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: DA, to: [A], reply_to: r.email, subject: `Richiesta dal sito · ${r.nome}${r.azienda ? ' (' + r.azienda + ')' : ''}`, text, html })
    });
    if (!s.ok) { console.error('Resend', s.status, await s.text()); return json(res, 502, { ok: false, codice: 'invio', errore: 'Il messaggio non è partito.' }); }
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error('Resend', e);
    return json(res, 502, { ok: false, codice: 'invio', errore: 'Il messaggio non è partito.' });
  }
};
