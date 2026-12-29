# Il sito di Mauro Testatonda

Sito statico pubblicato da Vercel. A ogni modifica su GitHub (ramo `main`) Vercel esegue
`node build.mjs`, che prepara la cartella `dist/` e la mette online da sola. Non serve installare nulla:
la build usa solo Node.

## Pubblicare una storia (il pannello)

1. Apri **`https://<dominio>/admin`** e scegli **Accedi con GitHub**.
2. **Storie di Scarpe → Nuova storia**: titolo, rubrica, copertina, testo, foto della galleria.
3. **Pubblica**. Dopo circa un minuto la storia è sul sito, in home, nella sitemap e nel feed RSS.

Per tenerla come bozza spegni **Visibile sul sito**. In **Dati del sito** si compilano titolare,
partita IVA e sede: compaiono nel footer di ogni pagina e nell'informativa privacy.

## Configurazione una tantum

### 1. Accesso al pannello (GitHub OAuth)

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Homepage URL: `https://<dominio>`
   - Authorization callback URL: `https://<dominio>/api/callback`
2. Copia il **Client ID**, genera un **Client secret**.
3. Vercel → Project → **Settings → Environment Variables**:

| Variabile | Valore |
|---|---|
| `OAUTH_GITHUB_CLIENT_ID` | il Client ID |
| `OAUTH_GITHUB_CLIENT_SECRET` | il Client secret |
| `CMS_UTENTI_AMMESSI` | facoltativo: gli username GitHub ammessi, separati da virgola |

Chi entra nel pannello deve avere accesso in scrittura al repository.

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

Il modulo e il login del pannello funzionano solo su Vercel (`vercel dev` in locale).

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
| `api/auth.js`, `api/callback.js` | login GitHub per il pannello |
| `api/contatto.js` | invio delle richieste del modulo |
| `fonts/`, `js/vendor/` | caratteri e librerie serviti dal sito: nessuna chiamata a servizi esterni |
| `img/`, `img/partner/`, `img/storie/` | immagini del sito, loghi dei partner, foto caricate dal pannello |
| `vercel.json` | build, header di sicurezza, cache |

## Prima di aprirlo a tutti

- Compila partita IVA e sede in **Dati del sito**: sono obbligatorie nel footer.
- Consenso scritto di Mauro per le immagini AI che lo ritraggono.
- Rileggi le tre storie di esempio: sono bozze da completare con la sua voce.
