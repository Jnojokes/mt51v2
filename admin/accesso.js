/* Ingresso nel pannello: una password, niente account GitHub.
   /api/accesso controlla la password e restituisce la chiave; la mettiamo dove Sveltia CMS
   tiene la sessione, così il pannello si apre già collegato. La versione di Sveltia è fissata
   in index.html perché dipendiamo da quel formato: prima di aggiornarla, riprova l'ingresso. */
(() => {
  const SESSIONE = 'sveltia-cms.user';
  const tag = document.currentScript;
  const $ = id => document.getElementById(id);
  const collegato = () => { try { return !!JSON.parse(localStorage.getItem(SESSIONE))?.token; } catch { return false; } };

  function apri() {
    $('accesso').hidden = true; $('attesa').hidden = false;
    const s = document.createElement('script');
    s.src = tag.dataset.cms; s.integrity = tag.dataset.integrity; s.crossOrigin = 'anonymous';
    s.onload = () => CMS.init({ config: window.CMS_CONFIG }).then(() => {
      $('attesa').remove();
      // uscita dal pannello o chiave scaduta: si torna alla password
      setInterval(() => { if (!collegato()) location.reload(); }, 400);
    });
    s.onerror = () => { $('attesa').querySelector('span').textContent = 'Il pannello non si è caricato. Controlla la connessione e ricarica la pagina.'; };
    document.head.append(s);
  }

  if (collegato()) return apri();

  $('accesso').hidden = false;
  const campo = $('password'), entra = document.querySelector('.entra');
  $('mostra').onclick = () => {
    const nascosta = campo.type === 'password';
    campo.type = nascosta ? 'text' : 'password';
    $('mostra').textContent = nascosta ? 'Nascondi' : 'Mostra';
    campo.focus();
  };
  document.querySelector('#accesso form').onsubmit = async ev => {
    ev.preventDefault();
    entra.disabled = true; entra.textContent = 'Controllo…'; $('errore').textContent = '';
    try {
      const r = await fetch('/api/accesso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: campo.value }) });
      const d = await r.json();
      if (r.ok && d.token) {
        localStorage.setItem(SESSIONE, JSON.stringify({ backendName: 'github', token: d.token }));
        return apri();
      }
      $('errore').textContent = d.errore || 'Non riesco a entrare. Riprova.';
    } catch {
      $('errore').textContent = 'Non c’è collegamento. Controlla internet e riprova.';
    }
    entra.disabled = false; entra.textContent = 'Entra'; campo.focus();
  };
})();
