// Login del pannello /admin con GitHub (passo 2 di 2): GitHub torna qui con un codice,
// lo scambiamo con il token e lo passiamo al pannello che ha aperto la finestra (protocollo Decap/Sveltia).
// Facoltativo: CMS_UTENTI_AMMESSI = "utente1,utente2" limita l'accesso a quegli account GitHub.

const page = (origin, status, content) => `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Accesso al pannello</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0B0B0A;color:#F0EEE8;font:300 16px/1.6 "Helvetica Neue",Arial,sans-serif;text-align:center;padding:24px}</style></head>
<body><p id="m">${status === 'success' ? 'Accesso riuscito, torno al pannello…' : 'Accesso non riuscito: ' + String(content.error || '').replace(/[<>&"]/g, '')}</p>
<script>
(function () {
  var origin = ${JSON.stringify(origin)};
  var msg = 'authorization:github:${status}:' + ${JSON.stringify(JSON.stringify(content)).replace(/</g, '\\u003c')};
  if (!window.opener) { document.getElementById('m').textContent = 'Chiudi questa finestra e riprova dal pannello.'; return; }
  function receive(e) {
    if (e.origin !== origin) return;
    window.removeEventListener('message', receive);
    window.opener.postMessage(msg, origin);
    ${status === 'success' ? 'setTimeout(function () { window.close(); }, 400);' : ''}
  }
  window.addEventListener('message', receive);
  window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`;

const cookie = (req, name) => {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
};

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;
  const send = (status, content) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', 'cms_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    res.end(page(origin, status, content));
  };
  const url = new URL(req.url, origin);
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  if (!code || !state || state !== cookie(req, 'cms_oauth_state')) return send('error', { error: 'richiesta scaduta o non valida, riprova.' });

  try {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: process.env.OAUTH_GITHUB_CLIENT_ID, client_secret: process.env.OAUTH_GITHUB_CLIENT_SECRET, code, redirect_uri: `${origin}/api/callback` })
    });
    const data = await r.json();
    if (!data.access_token) return send('error', { error: data.error_description || 'GitHub non ha restituito il token.' });

    const ammessi = (process.env.CMS_UTENTI_AMMESSI || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (ammessi.length) {
      const u = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${data.access_token}`, 'User-Agent': 'pannello-storie' } }).then(x => x.json());
      if (!u.login || !ammessi.includes(u.login.toLowerCase())) return send('error', { error: 'questo account GitHub non è autorizzato.' });
    }
    return send('success', { token: data.access_token, provider: 'github' });
  } catch (e) {
    return send('error', { error: 'GitHub non risponde, riprova tra poco.' });
  }
};
