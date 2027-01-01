/* Configurazione del pannello «Storie di Scarpe» (Sveltia CMS).
   Si entra con la password (admin/accesso.js e api/accesso.js): chi scrive non usa GitHub.
   È qui e non in config.yml perché site_url dev'essere quello del sito da cui apri il pannello. */
window.CMS_CONFIG = {
  load_config_file: false,
  locale: 'it',
  app_title: 'Storie di Scarpe · Pannello',
  logo: { src: '/favicon.svg' },
  site_url: location.origin,
  display_url: location.origin,
  backend: {
    name: 'github',
    repo: 'Jnojokes/mt51v2',
    branch: 'main',
    commit_messages: {
      create: 'Nuova storia: {{slug}}',
      update: 'Storia aggiornata: {{slug}}',
      delete: 'Storia eliminata: {{slug}}',
      uploadMedia: 'Foto caricata: {{path}}',
      deleteMedia: 'Foto eliminata: {{path}}'
    }
  },
  media_folder: 'img/storie',
  public_folder: '/img/storie',
  /* le foto caricate diventano WebP leggere, al massimo 2000 px per lato: niente da preparare prima */
  media_libraries: { all: { transformations: { raster_image: { format: 'webp', quality: 82, width: 2000, height: 2000 } } } },
  slug: { encoding: 'ascii', clean_accents: true },
  collections: [
    {
      name: 'storie',
      label: 'Storie di Scarpe',
      label_singular: 'Storia',
      description: 'Ogni storia diventa una pagina del sito. Le ultime tre compaiono in home. Dopo «Salva», il sito si aggiorna da solo in circa un minuto.',
      folder: 'content/storie',
      format: 'json',
      extension: 'json',
      create: true,
      delete: true,
      identifier_field: 'titolo',
      slug: '{{slug}}',
      summary: "{{titolo}} · {{data | date('DD/MM/YYYY')}}",
      sortable_fields: ['data', 'titolo'],
      preview_path: 'storie/{{slug}}',
      fields: [
        { name: 'titolo', label: 'Titolo', widget: 'string', hint: 'Breve e concreto, come lo diresti a voce. Diventa anche l’indirizzo della pagina.' },
        { name: 'data', label: 'Data di pubblicazione', widget: 'datetime', type: 'date', format: 'YYYY-MM-DD', default: '{{now}}' },
        { name: 'rubrica', label: 'Rubrica', widget: 'select', default: 'Anatomia del sapere', options: ['Anatomia del sapere', 'Memorie di fabbrica', 'Conversazioni da filiera', 'Fiere e trasferte'] },
        { name: 'sommario', label: 'Sommario', widget: 'text', maxlength: 240, hint: 'Due righe che invogliano a leggere. Compaiono nell’elenco e nell’anteprima su WhatsApp.' },
        { name: 'copertina', label: 'Foto di copertina', widget: 'image', hint: 'Trascina qui la foto (va bene anche dal telefono). Orizzontale rende meglio.' },
        { name: 'copertina_alt', label: 'Cosa si vede nella foto', widget: 'string', required: false, hint: 'Una frase per chi non vede l’immagine. Esempio: «Suola in cuoio con la cucitura del guardolo».' },
        {
          name: 'corpo', label: 'Testo', widget: 'richtext',
          buttons: ['bold', 'italic', 'link', 'heading-two', 'heading-three', 'bulleted-list', 'numbered-list', 'quote'],
          editor_components: ['image'],
          hint: 'Scrivi come in un documento. Con il tasto «+» o «Immagine» inserisci una foto nel testo.'
        },
        {
          name: 'galleria', label: 'Galleria di foto', label_singular: 'foto', widget: 'list', required: false,
          hint: 'Facoltativa: le foto compaiono in fondo alla storia e si aprono a tutto schermo.',
          summary: '{{didascalia}}', thumbnail: 'foto',
          fields: [
            { name: 'foto', label: 'Foto', widget: 'image' },
            { name: 'didascalia', label: 'Didascalia', widget: 'string', required: false }
          ]
        },
        {
          name: 'firma', label: 'Firma in fondo all’articolo', widget: 'object', required: false,
          hint: 'Facoltativa. Compare dopo il testo: prima il nome, sotto la foto. Se la lasci vuota l’articolo finisce come prima.',
          fields: [
            { name: 'nome', label: 'Nome', widget: 'string', required: false, default: 'Mauro Testatonda' },
            { name: 'foto', label: 'Foto della firma', widget: 'image', required: false, hint: 'Verticale, viso ravvicinato. Compare sotto il nome, larga 168 pixel.' },
            { name: 'alt', label: 'Cosa si vede nella foto', widget: 'string', required: false, hint: 'Una frase per chi non vede l’immagine.' }
          ]
        },
        { name: 'copertina_verticale', label: 'Copertina verticale', widget: 'boolean', required: false, default: false, hint: 'Accendilo se la copertina è in verticale (più alta che larga): così si vede tutta, senza tagli. Per le copertine orizzontali lascialo spento.' },
        { name: 'pubblicata', label: 'Visibile sul sito', widget: 'boolean', default: true, hint: 'Spegni per tenerla come bozza: resta qui ma non compare sul sito.' }
      ]
    },
    {
      name: 'impostazioni',
      label: 'Dati del sito',
      description: 'Dati obbligatori per legge: compaiono nel footer di ogni pagina e nell’informativa privacy.',
      editor: { preview: false },
      files: [
        {
          name: 'sito', label: 'Titolare, P.IVA e sede', file: 'content/sito.json', format: 'json',
          fields: [
            { name: 'titolare', label: 'Titolare', widget: 'string', default: 'Mauro Testatonda', hint: 'Il nome della ditta o della persona, come in visura camerale.' },
            { name: 'partita_iva', label: 'Partita IVA', widget: 'string', required: false, pattern: ['^(IT)?\\d{11}$', 'Sono 11 cifre, eventualmente precedute da IT.'], hint: 'Obbligatoria sul sito di chi ha partita IVA.' },
            { name: 'indirizzo', label: 'Sede', widget: 'string', required: false, hint: 'Via, numero, CAP, città e provincia. Esempio: Via Roma 1, 63900 Fermo (FM).' }
          ]
        }
      ]
    }
  ]
};
