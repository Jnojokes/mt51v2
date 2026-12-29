// Login del pannello /admin con GitHub (passo 1 di 2): manda a GitHub chi vuole entrare.
// Su Vercel servono le variabili OAUTH_GITHUB_CLIENT_ID e OAUTH_GITHUB_CLIENT_SECRET (vedi LEGGIMI.md).
const crypto = require('crypto');

module.exports = (req, res) => {
  const id = process.env.OAUTH_GITHUB_CLIENT_ID;
  if (!id) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Login non configurato: manca OAUTH_GITHUB_CLIENT_ID nelle variabili di Vercel.');
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const state = crypto.randomBytes(16).toString('hex');
  const redirect = `${proto}://${host}/api/callback`;
  res.setHeader('Set-Cookie', `cms_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = 302;
  res.setHeader('Location', `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(id)}&redirect_uri=${encodeURIComponent(redirect)}&scope=repo&state=${state}`);
  res.end();
};
