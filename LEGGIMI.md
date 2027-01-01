# Il sito di Mauro Testatonda

Sito statico pubblicato da Vercel. A ogni modifica su GitHub (ramo `main`) Vercel esegue
`node build.mjs`, che prepara la cartella `dist/` e la mette online da sola. Non serve installare nulla:
la build usa solo Node.

## Pubblicare una storia (il pannello)

1. Apri **`https://<dominio>/admin`** e scrivi la **password**. Non serve un account GitHub.
2. **Storie di Scarpe → Nuova storia**: titolo, rubrica, copertina, testo, foto della galleria.
3. **Salva**. Dopo circa un minuto la storia è sul sito, in home, nella sitemap e nel feed RSS.

Se la copertina è una locandina o un'immagine verticale accendi **Copertina verticale, senza ritaglio**:
si vede intera nell'articolo, in home e nell'archivio.

Per tenerla come bozza spegni **Visibile sul sito**. In **Dati del sito** si compilano titolare,
partita IVA e sede: compaiono nel footer di ogni pagina e nell'informativa privacy.

## Configurazione una tantum

### 1. Accesso al pannello (password)

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - Repository access: **Only select repositories** → questo repository
   - Permissions → Repository → **Contents: Read and write**
2. Vercel → Project → **Settings → Environment Variables**, ambiente Production:

| Variabile | Valore |
|---|---|
| `PANNELLO_PASSWORD` | la password per chi pubblica, almeno 12 caratteri |
| `PANNELLO_GITHUB_TOKEN` | la chiave appena creata |

3. **Redeploy**.

Chi conosce la password può modificare il sito: il browser da cui entra riceve la chiave e la conserva
finché si esce dal pannello. Per togliere l'accesso a tutti cambia la password **e** rigenera la chiave.
Quando la chiave scade il pannello lo dice: creane una nuova, aggiorna la variabile e fai Redeploy.

### 2. Invio del modulo contatti (Resend)

1. Crea un account su resend.com e una **API key**.
2. In **Domains** aggiungi il dominio del sito e inserisci i record DNS che Resend indica.
   Senza dominio verificato, `onboarding@resend.dev` recapita solo all'email dell'account Resend.
3. Variabili su Vercel:

| Variabile | Valore |
|---|---|
| `RESEND_API_KEY` | la chiave |
| `CONTATTI_DA` | per esempio `Sito Mauro Testatonda <sito@<dominio>>` |
| `CONTATTI_A` | facoltativo, predefinito `mauro.testatonda@gmail.com` |

Finché la chiave manca, il modulo non perde nulla: propone di inviare lo stesso testo via email o WhatsApp.
Dopo aver aggiunto le variabili fai **Redeploy**.

### 3. Indirizzo e indicizzazione

- `SITE_URL` (es. `https://maurotestatonda.it`): rende assoluti canonical, sitemap e feed.
  Su Vercel, se manca, si usa da solo l'indirizzo di produzione del progetto.
- `ANTEPRIMA=1`: tiene il sito fuori da Google (`noindex` su ogni pagina, `robots.txt` chiuso).
  Senza questa variabile il sito è **indicizzabile**.
- Dopo il lancio: aggiungi il dominio a Google Search Console e invia `https://<dominio>/sitemap.xml`.

## Prova in locale

```
node build.mjs        # crea dist/
npx serve dist        # oppure qualsiasi server statico
```

Il modulo e l'accesso al pannello funzionano solo su Vercel (`vercel dev` in locale).

## Cosa c'è dentro

| File | A cosa serve |
|---|---|
| `index.html` | la home |
| `privacy.html` | l'informativa privacy (`/privacy`) |
| `content/storie/*.json` | le storie, scritte dal pannello |
| `content/sito.json` | titolare, P.IVA e sede |
| `build.mjs` | genera pagine delle storie, archivio, sitemap, feed RSS, robots.txt |
| `css/storie.css`, `js/storie.js` | stile e script delle pagine storie e privacy |
| `admin/` | il pannello (Sveltia CMS) |
| `api/accesso.js` | controlla la password del pannello |
| `api/contatto.js` | invio delle richieste del modulo |
| `fonts/`, `js/vendor/` | caratteri e librerie serviti dal sito: nessuna chiamata a servizi esterni |
| `img/`, `img/partner/`, `img/storie/` | immagini del sito, loghi dei partner, foto caricate dal pannello |
| `vercel.json` | build, header di sicurezza, cache |

## Prima di aprirlo a tutti

- Compila partita IVA e sede in **Dati del sito**: sono obbligatorie nel footer.
- Consenso scritto di Mauro per le immagini AI che lo ritraggono.
- Rileggi le tre storie di esempio: sono bozze da completare con la sua voce.
