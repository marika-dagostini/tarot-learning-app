(() => {
'use strict';

/* ---------- Dati ---------- */
const CONTESTI = ['Generico', 'Amore', 'Lavoro', 'Soldi', 'Famiglia', 'Amici'];
const SEMI = {
  maggiori: { nome: 'Arcani maggiori' },
  bastoni: { nome: 'Bastoni', elemento: 'Fuoco', tema: 'azione, energia, desiderio', segni: 'Ariete, Leone, Sagittario' },
  coppe: { nome: 'Coppe', elemento: 'Acqua', tema: 'emozioni, amore, immaginazione', segni: 'Cancro, Scorpione, Pesci' },
  spade: { nome: 'Spade', elemento: 'Aria', tema: 'pensiero, parole, verità', segni: 'Gemelli, Bilancia, Acquario' },
  denari: { nome: 'Denari', elemento: 'Terra', tema: 'lavoro, corpo, vita materiale', segni: 'Toro, Vergine, Capricorno' },
};
const NUMERI = {
  1: 'origine e potenziale', 2: 'incontro, scelta, equilibrio', 3: 'crescita, primi risultati', 4: 'stabilità, sosta',
  5: 'crisi, giro di boa', 6: 'armonia, dare e ricevere', 7: 'prova, ricerca', 8: 'movimento, riorganizzazione',
  9: 'maturazione', 10: 'culmine e passaggio', 11: 'Fante: imparo', 12: 'Cavaliere: agisco', 13: 'Regina: comprendo', 14: 'Re: dirigo',
};
const ROMANI = '0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');

const CARTE = [];
for (const seme of Object.keys(SEMI)) {
  for (const blocco of window.TAROT_RAW[seme].trim().split('\n\n')) {
    const r = blocco.split('\n');
    const [num, nome, k1, k2] = r[0].split('|');
    CARTE.push({
      id: CARTE.length, seme, num: +num, nome,
      parole: [k1.split(',').map(s => s.trim()), k2.split(',').map(s => s.trim())],
      senso: [r[1], r[2]], domanda: r[3], esempi: [r.slice(4, 10), r.slice(10, 16)],
    });
  }
}
for (const blocco of window.TAROT_IMG.join('\n').trim().split(/\n\s*\n/)) {
  const r = blocco.trim().split('\n');
  CARTE[+r[0]].img = { scena: r[1], punti: r.slice(2, 6).map(x => x.split('|')), rov: r[6] };
}

/* ---------- Utilità ---------- */
const $ = (s, e = document) => e.querySelector(s);
const vista = $('#vista');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const file = (c, dir) => `img/${dir}/${String(c.id).padStart(2, '0')}.webp`;
const immagine = (c, dir, attr = '') => `<img src="${file(c, dir)}" alt="${esc(c.nome)}" width="${dir === 'mini' ? 320 : 720}" height="${dir === 'mini' ? 548 : 1234}" ${attr}>`;
const chips = (lista, attivo, dato) => lista.map((t, i) => `<button type="button" data-${dato}="${i}" aria-pressed="${i === attivo}">${t}</button>`).join('');
const ICONE = {
  cerca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>',
  elenco: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 6H21M8.500 12H21M8.500 18H21M3.500 6h.01M3.500 12h.01M3.500 18h.01"/></svg>',
  griglia: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.500" height="6.500"/><rect x="13.500" y="4" width="6.500" height="6.500"/><rect x="4" y="13.500" width="6.500" height="6.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500"/></svg>',
  indietro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>',
};

/* ---------- Stato ---------- */
const CHIAVE = 'tarocchi-lettura';
const st = { filtro: 'tutte', testo: '', cerca: false, elenco: false, selezione: null, rov: false, ctx: 0, scroll: 0 };
let lettura = { carte: [] };
try {
  const s = JSON.parse(localStorage.getItem(CHIAVE));
  if (s && Array.isArray(s.carte)) {
    lettura = {
      carte: s.carte.filter(x => x && CARTE[x.id]).map(x => ({ id: x.id, rov: !!x.rov })),
    };
  }
} catch { /* archivio non disponibile: la lettura resta in memoria */ }
function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(lettura)); } catch { /* vedi sopra */ }
  const c = $('#conta');
  c.textContent = lettura.carte.length;
  c.hidden = !lettura.carte.length;
}

/* ---------- Carte ---------- */
function trovate() {
  const q = norm(st.testo.trim());
  return CARTE.filter(c => (st.filtro === 'tutte' || c.seme === st.filtro) &&
    (!q || norm([c.nome, ...c.parole[0], ...c.parole[1]].join(' ')).includes(q)));
}
function disegnaGriglia() {
  const lista = trovate();
  $('#griglia').innerHTML = lista.length ? `<ul class="griglia${st.elenco ? ' elenco' : ''}">${lista.map(c => {
    const dentro = `${immagine(c, 'mini', 'loading="lazy"')}<span class="nome">${esc(c.nome)}</span><small>${esc(c.parole[0].join(', '))}</small>`;
    return '<li>' + (st.selezione
      ? `<button type="button" class="carta" data-scegli="${c.id}" aria-pressed="${st.selezione.includes(c.id)}">${dentro}</button>`
      : `<a class="carta" href="#/carta/${c.id}">${dentro}</a>`) + '</li>';
  }).join('')}</ul>` : '<p class="vuoto">Nessuna carta trovata. Prova con un nome, come "Luna", o un tema, come "scelta".</p>';
}
function disegnaAzioni() {
  const n = st.selezione ? st.selezione.length : 0;
  $('#azioni').innerHTML = st.selezione ? `<div class="azioni"><div><button type="button" class="bottone lieve" data-az="annulla">Annulla</button>
    <button type="button" class="bottone pieno" data-az="confronta" ${n ? '' : 'disabled'}>${n ? `Leggi ${n} cart${n === 1 ? 'a' : 'e'}` : 'Scegli le carte'}</button></div></div>` : '';
}
function vistaCarte() {
  vista.innerHTML = `<header class="testata"><h1>Mazzo</h1>
    <button type="button" class="tondo" data-az="cerca" aria-expanded="${st.cerca}" aria-label="Cerca una carta">${ICONE.cerca}</button>
    <button type="button" class="tondo" data-az="elenco" aria-label="${st.elenco ? 'Vista a griglia' : 'Vista a elenco'}">${st.elenco ? ICONE.griglia : ICONE.elenco}</button></header>
    <div class="cerca" ${st.cerca ? '' : 'hidden'}><input type="search" id="cerca" aria-label="Cerca per nome o parola chiave" placeholder="Nome o parola chiave" value="${esc(st.testo)}"></div>
    <div class="schede" role="group" aria-label="Filtra le carte">${[['tutte', 'Tutte'], ...Object.entries(SEMI).map(([k, v]) => [k, v.nome])]
      .map(([k, n]) => `<button type="button" data-filtro="${k}" aria-pressed="${st.filtro === k}">${n}</button>`).join('')}</div>
    <div class="invito"><p>Seleziona più carte per vedere i loro significati uno accanto all'altro → </p>
    <button type="button" class="bottone" data-az="seleziona" ${st.selezione ? 'hidden' : ''}>Seleziona</button></div>
    <div id="griglia"></div><div id="azioni"></div>`;
  disegnaGriglia();
  disegnaAzioni();
}

/* ---------- Dettaglio ---------- */
function vistaCarta(id) {
  const c = CARTE[id], v = st.rov ? 1 : 0, s = SEMI[c.seme];
  const nella = lettura.carte.some(x => x.id === id);
  const prop = c.seme === 'maggiori'
    ? [['Gruppo', s.nome], ['Numero', ROMANI[c.num]], ['Nel viaggio', c.num === 0 ? 'Il viaggiatore, prima della partenza' : c.num <= 7 ? 'Prima tappa: il mondo esterno' : c.num <= 14 ? 'Seconda tappa: la ricerca interiore' : 'Terza tappa: la trasformazione']]
    : [['Seme', s.nome], ['Elemento', s.elemento], ['Parla di', s.tema], [c.num > 10 ? 'Figura' : 'Numero', c.num > 10 ? NUMERI[c.num] : `${c.num}, ${NUMERI[c.num]}`], ['Segni', s.segni]];
  vista.innerHTML = `<header class="testata"><a class="tondo" href="#/carte" aria-label="Torna alle carte">${ICONE.indietro}</a><h1>${esc(c.nome)}</h1></header>
  <article class="dettaglio${v ? ' rov' : ''}">
    <div class="figura">
      <div class="verso" role="group" aria-label="Verso della carta"><button type="button" data-verso="0" aria-pressed="${!v}">Dritta ↑</button><button type="button" data-verso="1" aria-pressed="${!!v}">Rovesciata ↓</button></div>
      <div class="cornice">${immagine(c, 'carte', 'class="gira"')}<button type="button" class="tondo" data-az="zoom" aria-label="Ingrandisci la carta">${ICONE.zoom}</button></div>
      <ul class="parole">${c.parole[v].map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <button type="button" class="bottone" data-az="aggiungi" ${nella ? 'disabled' : ''}>${nella ? 'Già nella lettura' : 'Aggiungi alla lettura'}</button>
    </div>
    <div class="testi">
      <section><h2>Significato generale</h2><div class="sensi">
        <div class="senso${v ? '' : ' attivo'}"><h3>Dritta</h3><p>${esc(c.senso[0])}</p></div>
        <div class="senso${v ? ' attivo' : ''}"><h3>Rovesciata</h3><p>${esc(c.senso[1])}</p></div></div></section>
      <section><h2>Esempi nel contesto</h2><div class="chips" role="group" aria-label="Contesto">${chips(CONTESTI, st.ctx, 'ctx')}</div>
        <div class="esempio" aria-live="polite"><b>${CONTESTI[st.ctx]}, carta ${v ? 'rovesciata' : 'dritta'}</b><p>${esc(c.esempi[v][st.ctx])}</p></div></section>
      <section><h2>Leggere l'immagine</h2><p>${esc(c.img.scena)}</p>
        <dl class="dettagli">${c.img.punti.map(([d, t]) => `<div><dt>${esc(d)}</dt><dd>${esc(t)}</dd></div>`).join('')}
        <div><dt>Quando è rovesciata</dt><dd>${esc(c.img.rov)}</dd></div></dl></section>
      <section><h2>Domande per te</h2><p class="domanda">${esc(c.domanda)}</p></section>
      <section><h2>Proprietà della carta</h2><dl class="proprieta">${prop.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>
      <div class="vicine"><a class="bottone lieve" href="#/carta/${(id + 77) % 78}">← ${esc(CARTE[(id + 77) % 78].nome)}</a><a class="bottone lieve" href="#/carta/${(id + 1) % 78}">${esc(CARTE[(id + 1) % 78].nome)} →</a></div>
    </div></article>`;
}

/* ---------- Lettura ---------- */
function insieme() {
  const L = lettura.carte.map(x => ({ ...CARTE[x.id], rov: x.rov })), n = L.length, note = [];
  if (n < 2) return '';
  const magg = L.filter(c => c.seme === 'maggiori').length;
  if (magg * 2 > n) note.push('Prevalgono gli arcani maggiori: la domanda tocca un passaggio importante, più che un dettaglio quotidiano.');
  else if (!magg) note.push('Ci sono solo arcani minori: la situazione si gioca nelle scelte di ogni giorno, e molto dipende da te.');
  for (const [k, s] of Object.entries(SEMI)) {
    const q = L.filter(c => c.seme === k).length;
    if (k !== 'maggiori' && q > 1) note.push(`${s.nome} si ripete ${q} volte: al centro ci sono ${s.tema}.`);
  }
  const min = L.filter(c => c.seme !== 'maggiori');
  for (const x of new Set(min.map(c => c.num))) {
    const q = min.filter(c => c.num === x).length;
    if (q > 1) note.push(`${q} carte hanno lo stesso ${x > 10 ? 'ruolo' : 'numero'} (${NUMERI[x]}): il tema è sottolineato.`);
  }
  const rov = L.filter(c => c.rov).length;
  if (rov * 2 > n) note.push('Molte carte sono rovesciate: l\'energia è trattenuta, in ritardo o in trasformazione.');
  else if (!rov) note.push('Tutte le carte sono dritte: l\'energia scorre in modo visibile.');
  return `<section><h2>Uno sguardo d'insieme</h2><ul class="insieme">${note.map(t => `<li>${t}</li>`).join('')}</ul></section>`;
}
function vistaLettura() {
  vista.innerHTML = `<header class="testata"><h1>La tua lettura</h1></header>
  ${lettura.carte.length ? `<h2>Leggi le carte in questo contesto</h2><div class="chips" style="margin-top:12px" role="group" aria-label="Contesto">${chips(CONTESTI, st.ctx, 'ctx')}</div>
  <div class="stesa${lettura.carte.length === 1 ? ' una' : ''}">${lettura.carte.map((x, i) => {
    const c = CARTE[x.id], v = x.rov ? 1 : 0;
    return `<article class="posata${v ? ' rov' : ''}"><a href="#/carta/${c.id}" data-apri="${v}">${immagine(c, 'mini', 'class="gira"')}</a>
      <div><h3>${esc(c.nome)}</h3><div class="stato">${v ? 'Rovesciata' : 'Dritta'}</div>
      <div class="riga"><button type="button" class="bottone" data-gira="${i}">Capovolgi</button><button type="button" class="bottone lieve" data-togli="${i}" aria-label="Togli ${esc(c.nome)}">Togli</button></div></div>
      <div class="corpo"><p class="tenue">${esc(c.parole[v].join(', '))}</p><p>${esc(c.senso[v])}</p><div class="esempio"><b>${CONTESTI[st.ctx]}</b><p>${esc(c.esempi[v][st.ctx])}</p></div></div></article>`;
  }).join('')}</div>${insieme()}<p style="margin-top:26px"><button type="button" class="bottone" data-az="svuota">Svuota la lettura</button></p>`
    : '<p class="vuoto">Nessuna carta selezionata.</p><button type="button" class="bottone" data-az="scegli">Seleziona le carte</button>'}`;
}

/* ---------- Navigazione ---------- */
let rotta = null;
function vai() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (rotta === 'carte') st.scroll = scrollY;
  let sez = p[0], y = 0;
  const id = Number(p[1]);
  if (sez === 'carta' && p[1] && Number.isInteger(id) && CARTE[id]) {
    if (rotta === 'carte') st.rov = false;
    vistaCarta(id);
  } else if (sez === 'lettura') vistaLettura();
  else if (sez === 'impara') vista.innerHTML = `<header class="testata"><h1>Impara a leggere le carte</h1></header><div class="prosa">${window.TAROT_IMPARA}</div>`;
  else { sez = 'carte'; vistaCarte(); y = st.scroll; }
  if (sez !== 'carte') st.selezione = null;
  document.querySelectorAll('.barra a').forEach(a => {
    if (a.dataset.sez === (sez === 'carta' ? 'carte' : sez)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.title = `${$('h1').textContent} · Tarocchi`;
  if (rotta !== null) vista.focus({ preventScroll: true });
  scrollTo(0, y);
  rotta = sez;
}
const idCorrente = () => +location.hash.split('/')[2];
/* Ridisegna la vista e riporta il focus sul comando appena usato */
function aggiorna(selettore) {
  if (rotta === 'carta') vistaCarta(idCorrente()); else vistaLettura();
  const e = selettore && $(selettore);
  if (e) e.focus({ preventScroll: true });
}

const zoom = $('#zoom');
zoom.addEventListener('click', () => zoom.close());

const AZIONI = {
  cerca() {
    st.cerca = !st.cerca;
    if (!st.cerca) st.testo = '';
    vistaCarte();
    (st.cerca ? $('#cerca') : $('[data-az=cerca]')).focus();
  },
  elenco() { st.elenco = !st.elenco; vistaCarte(); $('[data-az=elenco]').focus(); },
  seleziona() { st.selezione = []; vistaCarte(); },
  annulla() { st.selezione = null; vistaCarte(); $('[data-az=seleziona]').focus(); },
  confronta() {
    lettura.carte = st.selezione.map(id => lettura.carte.find(x => x.id === id) || { id, rov: false });
    salva();
    location.hash = '#/lettura';
  },
  scegli() { st.selezione = lettura.carte.map(x => x.id); st.scroll = 0; location.hash = '#/carte'; },
  aggiungi() {
    lettura.carte.push({ id: idCorrente(), rov: st.rov });
    salva();
    aggiorna();
  },
  svuota() { lettura = { carte: [] }; salva(); vistaLettura(); },
  zoom() {
    const c = CARTE[idCorrente()], im = $('img', zoom);
    im.src = file(c, 'carte');
    im.alt = c.nome;
    im.className = st.rov ? 'rov' : '';
    zoom.showModal();
  },
};
vista.addEventListener('click', e => {
  const b = e.target.closest('button, a');
  if (!b) return;
  const d = b.dataset;
  if (d.az) AZIONI[d.az]();
  else if (d.filtro) {
    st.filtro = d.filtro;
    vista.querySelectorAll('[data-filtro]').forEach(x => x.setAttribute('aria-pressed', x === b));
    b.scrollIntoView({ inline: 'center', block: 'nearest' });
    disegnaGriglia();
  } else if (d.scegli) {
    const id = +d.scegli, i = st.selezione.indexOf(id);
    if (i < 0) st.selezione.push(id); else st.selezione.splice(i, 1);
    b.setAttribute('aria-pressed', i < 0);
    disegnaAzioni();
  } else if (d.verso) { st.rov = d.verso === '1'; aggiorna(`[data-verso="${d.verso}"]`); }
  else if (d.ctx) { st.ctx = +d.ctx; aggiorna(`[data-ctx="${d.ctx}"]`); }
  else if (d.gira) { const x = lettura.carte[d.gira]; x.rov = !x.rov; salva(); aggiorna(`[data-gira="${d.gira}"]`); }
  else if (d.togli) { lettura.carte.splice(+d.togli, 1); salva(); vistaLettura(); }
  else if (d.apri) st.rov = d.apri === '1';
});
vista.addEventListener('input', e => {
  if (e.target.id === 'cerca') { st.testo = e.target.value; disegnaGriglia(); }
});
$('.salta').addEventListener('click', e => { e.preventDefault(); vista.focus(); });
addEventListener('hashchange', vai);
history.scrollRestoration = 'manual';
salva();
vai();
})();
