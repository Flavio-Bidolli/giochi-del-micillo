import { rpc, configurato, ErroreServer } from './api.js';
import { calcolaPremi, descriviGiocatori, descriviRegola } from './logica.js';
import { attivaInglese } from './inglese.js';

// ---------- utilità ----------
const PROVA = new URLSearchParams(location.search).has('prova'); // prima della festa: classifica sempre visibile
const INTERVALLO_MS = 3000;
let EN = false;            // pagina in inglese (link con ?lang=en)
const fmt = n => Number(n).toLocaleString(EN ? 'en-US' : 'it-IT', { useGrouping: 'always' });
const hhmm = ms => new Date(ms).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function h(tag, props, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const f of figli.flat(Infinity)) {
    if (f == null || f === false) continue;
    e.append(f.nodeType ? f : document.createTextNode(String(f)));
  }
  return e;
}

let avvisoTimer;
function avviso(testo, errore = false, durata = null) {
  const a = document.getElementById('avviso');
  a.textContent = testo;
  a.className = 'mostra' + (errore ? ' errore' : '');
  clearTimeout(avvisoTimer);
  avvisoTimer = setTimeout(() => { a.className = ''; }, durata || (errore ? 6000 : 3500));
}

function schermataErrore(titolo, testo) {
  fermo = true;
  document.getElementById('app').replaceChildren(
    h('div', { class: 'errore-pagina' }, h('h2', {}, titolo), h('p', {}, testo)));
}

// ---------- stato ----------
let K = null;              // codice personale
let dati = null;           // ultima risposta del server
let firma = '';            // per ridisegnare solo quando qualcosa cambia
let scarto = 0;            // orologio del server − orologio del telefono
let vista = 'home';
let nuova = { tavolo: null, gioco: null, sel: new Set(), filtro: '' };
const semplifica = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const bozze = {};          // classifica in compilazione: bozze[idPartita][pid] = posto
let renderPendente = false;
let fermo = false;
let inCorso = null;        // richiesta di aggiornamento in volo
let connessionePersa = false;
let fineVista = false;
let inizioVisto = false;

const ora = () => Date.now() + scarto;
const io = () => dati.io;
const nome = pid => dati?.nomi?.[pid] ?? '?';
const tavoli = () => dati.tavoli;
const trovaTavolo = id => dati.tavoli.find(t => t.id === id) || null;
const trovaGioco = (t, id) => t?.giochi.find(g => g.id === id) || null;
const esitoProposta = r => ({
  proposta: 'Proposta inviata: attendi gli altri.',
  registrata: 'Era già stata fatta la stessa proposta: vale come tua accettazione.',
  gia: 'Hai già accettato questa proposta.',
  sostituita: 'La proposta precedente è stata respinta e sostituita dalla tua: ora gli altri devono accettarla.',
  liquidata: 'Era già stata fatta la stessa proposta: con la tua accettazione la partita è chiusa e i punti assegnati.',
  annullata: 'Era già stata fatta la stessa proposta: con la tua accettazione la partita è annullata.',
}[r] || 'Proposta inviata.');
// regolamenti consultabili (PDF accanto alla pagina), per id del gioco
const REGOLAMENTI = {
  risiko: [['Regolamento', 'regole-risiko.pdf']],
  bang: [['Regolamento gioco classico', 'regole-bang.pdf'], ['Regolamento Bang di Flavio', 'regole-bangflavio.pdf']],
  onitama: [['Regolamento', 'regole-onitama.pdf']],
  dobble: [['Regolamento', 'regole-dobble.pdf']],
  kittens: [['Regolamento', 'regole-kittens.pdf']],
  fastfriends: [['Regolamento', 'regole-fastfriends.pdf']],
  perudo: [['Regolamento', 'regole-perudo.pdf']],
};
const bottoniRegole = gid => {
  const r = REGOLAMENTI[gid];
  return r ? h('div', { class: 'regole' }, r.map(([testo, file]) =>
    h('a', { class: 'btn regola', href: file, target: '_blank', rel: 'noopener' }, `📖 ${testo}`))) : null;
};
const postaDi = (m, pid) => m.poste?.[pid] ?? m.posta;          // posta versata da un giocatore
const aMeta = g => g?.posta === 'meta';                           // posta = metà dei propri punti
const mezzoSaldo = () => Math.floor(io().saldo / 2);
const nomeRegola = r => ({ vincitori: 'tutto ai vincitori', piazzati: 'piazzati', primo_secondo: '1° e 2°' }[r] || r);
const titolo = m => { const t = trovaTavolo(m.tavolo); const g = trovaGioco(t, m.gioco);
  return t && g && t.giochi.length > 1 ? `${t.nome} · ${g.nome}` : (g?.nome ?? t?.nome ?? m.tavolo); };

// ---------- avvio e aggiornamento ----------
function leggiToken() {
  const m = location.hash.match(/k=([A-Za-z0-9]+)/);
  if (m) return m[1];
  try { return localStorage.getItem('micillo_k'); } catch { return null; }
}

async function avvia() {
  if (!configurato()) return schermataErrore('Configurazione mancante', 'Manca il collegamento al server.');
  K = leggiToken();
  if (K) {
    const q = new URLSearchParams(location.search).get('lang');
    try {
      if (q === 'en') localStorage.setItem('micillo_en', K); else if (q) localStorage.removeItem('micillo_en');
      EN = q === 'en' || localStorage.getItem('micillo_en') === K;
    } catch { EN = q === 'en'; }
    if (EN) attivaInglese();
  }
  if (!K) return schermataErrore('Serve il tuo link personale', 'Questa applicazione si apre solo dal link personale che hai ricevuto. Riaprilo da lì.');
  await aggiorna(true);
  if (fermo) return;
  try { localStorage.setItem('micillo_k', K); } catch { /* facoltativo */ }
  // aprendo un altro link personale nella stessa scheda il browser non ricarica la pagina: lo facciamo noi
  addEventListener('hashchange', () => {
    const m = location.hash.match(/k=([A-Za-z0-9]+)/);
    if (m && m[1] !== K) location.reload();
  });
  setInterval(() => { if (!document.hidden) aggiorna(); }, INTERVALLO_MS);
  setInterval(ticchetta, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(); });
}

function aggiorna(primo = false) {
  if (fermo) return Promise.resolve();
  if (inCorso) return inCorso;
  const t0 = Date.now();
  inCorso = rpc('stato', { p_k: K, p_prova: PROVA }).then(d => {
    scarto = d.ora - Math.round((t0 + Date.now()) / 2);
    if (connessionePersa) { connessionePersa = false; avviso('Connessione ristabilita.'); }
    const { ora: _o, classifica, ...resto } = d;
    const nuovaFirma = JSON.stringify(resto) + classifica.visibile + classifica.quando + JSON.stringify(classifica.righe);
    dati = d;
    if (nuovaFirma !== firma) { firma = nuovaFirma; render(); }
  }).catch(e => {
    if (e instanceof ErroreServer && e.daUtente && /Link non valido/.test(e.message)) {
      try { localStorage.removeItem('micillo_k'); } catch { /* facoltativo */ }
      return schermataErrore('Link non valido', 'Il link non corrisponde a nessun invitato. Riapri quello che ti è stato consegnato.');
    }
    if (primo && !dati) return schermataErrore('Connessione non riuscita', 'Non riesco a raggiungere il server. Controlla la connessione e ricarica la pagina.');
    if (!connessionePersa) { connessionePersa = true; avviso('Connessione persa: riprovo…', true); }
  }).finally(() => { inCorso = null; });
  return inCorso;
}

async function esegui(btn, fn, dopo) {
  if (btn) btn.disabled = true;
  try {
    const r = await fn();
    const msg = dopo ? dopo(r) : null;
    if (msg) avviso(msg);
  } catch (e) {
    avviso(e instanceof ErroreServer ? e.message : 'Operazione non riuscita: riprova.', true);
  } finally {
    if (btn) btn.disabled = false;
    firma = '';             // forza il ridisegno con i dati nuovi
    await aggiorna();
  }
}

function ticchetta() {
  if (!dati) return;
  aggiornaClassifica();
  if (dati.classifica.cambio && ora() >= dati.classifica.cambio + 500) aggiorna();
  if (dati.fine && !fineVista && ora() >= dati.fine) { fineVista = true; firma = ''; aggiorna(); }
  if (dati.inizio && !inizioVisto && ora() >= dati.inizio) { inizioVisto = true; firma = ''; aggiorna(); }
}

// ---------- classifica ----------
function aggiornaClassifica() {
  const box = document.getElementById('classifica');
  if (!box || !dati) return;
  const c = dati.classifica;
  const corpo = [];
  if (c.visibile && c.righe) {
    corpo.push(h('div', { class: 'riga' }, h('h3', {}, c.finale ? 'Classifica finale' : 'Classifica'),
      h('span', { class: 'nota' }, c.primaDellInizio ? 'modalità prova'
        : c.finale ? `alle ${hhmm(c.quando)}`
        : c.inAttesa ? `delle ${hhmm(c.quando)} · la finale arriva quando finiscono le partite in corso (${c.inAttesa})`
        : `aggiornata alle ${hhmm(c.quando)} · prossima alle ${hhmm(c.cambio)}`)));
    corpo.push(h('ol', {}, c.righe.map((r, i) => h('li', {},
      h('span', { class: 'pos' }, `${i + 1}°`), h('span', {}, r.nome), h('span', { class: 'pt' }, fmt(r.punti))))));
  } else {
    corpo.push(h('h3', {}, 'Classifica'));
    corpo.push(h('p', { class: 'nascosta nota' }, `La prima classifica comparirà alle ${hhmm(c.cambio)}.`));
  }
  box.replaceChildren(...corpo);
}

// ---------- schermate ----------
function render() {
  if (!dati || fermo) return;
  const a = document.activeElement;
  if (a && (a.tagName === 'SELECT' || a.tagName === 'INPUT')) { renderPendente = true; return; }
  renderPendente = false;
  document.getElementById('app').replaceChildren(vista === 'nuova' ? schermataNuova() : schermataHome());
  aggiornaClassifica();
  if (vista === 'nuova') aggiornaFondoNuova();
}
document.addEventListener('focusout', () => { if (renderPendente) setTimeout(render, 80); });

function schermataHome() {
  const me = io();
  const partite = dati.partite;
  const daAccettare = partite.filter(m => m.stato === 'attesa' && !m.accettati.includes(me.pid));
  const attive = partite.filter(m => (m.stato === 'attesa' && m.accettati.includes(me.pid)) || m.stato === 'incorso');
  const concluse = partite.filter(m => m.stato === 'liquidata' || m.stato === 'annullata' || m.stato === 'scaduta')
    .sort((x, y) => (y.fine || 0) - (x.fine || 0)).slice(0, 8);

  const nodi = [];
  nodi.push(h('div', { class: 'testata' },
    h('div', { class: 'nome' }, `Ciao ${me.nome}`),
    h('div', { class: 'saldo' }, fmt(me.saldo), h('small', {}, 'punti')),
    me.inGioco ? h('div', { class: 'ingioco' }, `${fmt(me.inGioco)} punti messi in gioco nella partita in corso`) : null));
  nodi.push(h('div', { class: 'carta classifica', id: 'classifica' }));

  const finito = !!dati.fine && ora() >= dati.fine;
  const presto = !!dati.inizio && ora() < dati.inizio;
  const bloccato = !!me.attiva || finito || presto;
  nodi.push(h('button', {
    class: 'btn primario largo', disabled: bloccato,
    onclick: () => { nuova = { tavolo: null, gioco: null, sel: new Set(), filtro: '' }; vista = 'nuova'; render(); window.scrollTo(0, 0); },
  }, 'Nuova partita'));
  if (presto) nodi.push(h('p', { class: 'nota' }, `I giochi iniziano alle ${hhmm(dati.inizio)}.`));
  else if (finito) nodi.push(h('p', { class: 'nota' }, `I giochi sono finiti alle ${hhmm(dati.fine)}: non si possono più creare né accettare partite. Chiudete quelle in corso.`));
  else if (bloccato) nodi.push(h('p', { class: 'nota' }, 'Hai una partita in corso: concludila prima di iniziarne un\'altra.'));
  for (const b of dati.blocchi || []) {
    nodi.push(h('div', { class: 'proposta', style: 'border-left:4px solid var(--male)' },
      h('strong', {}, `Sospetto passaggio di punti fraudolento`),
      h('p', { style: 'margin:6px 0 0' }, `Fino alle ${hhmm(b.fino)} tu e ${nome(b.con)} non potete mettere in palio punti fra voi due.`)));
  }

  if (daAccettare.length) {
    nodi.push(h('h2', { style: 'margin:16px 0 8px' }, 'Inviti da accettare'));
    nodi.push(...daAccettare.map(cartaPartita));
  }
  if (attive.length) {
    nodi.push(h('h2', { style: 'margin:16px 0 8px' }, 'Le tue partite'));
    nodi.push(...attive.map(cartaPartita));
  }
  const sc = dati.scadenze;
  nodi.push(h('details', {},
    h('summary', {}, 'Come funziona'),
    h('p', {}, 'Ogni tavolo ha una posta (punti da pagare per partecipare). Un giocatore crea la partita e invita gli altri partecipanti: quando ciascuno accetta l\'invito, verserà la rispettiva posta.'),
    h('p', {}, 'A fine partita un giocatore propone la classifica (stesso posto = pari merito) e tutti i giocatori devono accettarla (se la condividono). Se qualcuno rifiuta, se ne propone un\'altra. Il monte premi è diviso fra i primi (dipende dal gioco e dal numero di partecipanti, tipicamente ricevono punti solo i primi 2 o 3).'),
    h('p', {}, 'Due regole di ripartizione, a seconda del gioco: «tutto ai vincitori» (i vincitori a pari merito si dividono tutte le poste) e «piazzati» (da 3 giocatori il 2° riprende la posta, da 5 anche il 3°; il 1° prende il resto). A Risiko si entra versando metà dei propri punti: il 2° riprende la sua posta, il 1° prende tutto il resto.'),
    h('p', {}, `Se non vi mettete d'accordo entro il tempo massimo del tavolo (indicato sulla partita), le poste vanno perse per tutti: nessuno le riavrà indietro. Un invito non accettato entro ${sc.attesa} minuti decade con rimborso.`),
    h('p', {}, 'Per i giochi meno conosciuti c\'è il regolamento: pulsante «📖 Regolamento» quando scegli il gioco e sulla partita.'),
    h('p', {}, `La classifica mostra i primi 3 e si aggiorna a ogni quarto d'ora.${dati.fine ? ` I giochi finiscono alle ${hhmm(dati.fine)}: da quel momento non si possono più creare né accettare partite (gli inviti in attesa si annullano), ma quelle in corso vanno chiuse come sempre. Vince chi è primo nella classifica finale, calcolata appena si chiude l'ultima partita ancora in corso alle ${hhmm(dati.fine)}.` : ''}`)));
  if (concluse.length) {
    nodi.push(h('h2', { style: 'margin:16px 0 8px' }, 'Ultime partite'));
    nodi.push(...concluse.map(cartaConclusa));
  }
  return h('div', {}, nodi);
}

function cartaConclusa(m) {
  let esito;
  if (m.stato === 'liquidata') {
    const netto = (m.esito?.premi?.[io().pid] ?? 0) - postaDi(m, io().pid);
    esito = h('strong', { style: `color:var(--${netto >= 0 ? 'ok' : 'male'})` }, `${netto >= 0 ? '+' : '−'}${fmt(Math.abs(netto))}`);
  } else if (m.stato === 'scaduta') {
    esito = h('strong', { style: 'color:var(--male)' }, `−${fmt(postaDi(m, io().pid))}`);
  } else {
    esito = h('span', { class: 'etichetta annullata' }, 'annullata');
  }
  return h('div', { class: 'carta' },
    h('div', { class: 'riga' }, h('div', {}, h('strong', {}, titolo(m)), h('div', { class: 'nota' }, m.giocatori.map(nome).join(', '))), esito),
    (m.stato === 'annullata' || m.stato === 'scaduta') && m.motivo ? h('div', { class: 'nota' }, m.motivo) : null);
}

function cartaPartita(m) {
  const me = io().pid;
  const n = m.giocatori.length;
  const ioAccettato = m.accettati.includes(me);
  const nodi = [];
  const gm = trovaGioco(trovaTavolo(m.tavolo), m.gioco);
  const nota = gm?.nota;
  const meta = aMeta(gm);
  const monte = m.giocatori.reduce((a, p) => a + (m.accettati.includes(p) ? postaDi(m, p) : 0), 0);
  nodi.push(h('div', { class: 'riga' },
    h('div', {}, h('strong', {}, titolo(m)), h('div', { class: 'nota' }, meta
      ? `Posta: metà dei punti di ciascuno (in palio ${fmt(monte)}${m.stato === 'attesa' ? ' finora' : ''}) · ${n} giocatori · ${nomeRegola(m.regola)}`
      : `Posta ${fmt(m.posta)} · ${n} giocatori · ${nomeRegola(m.regola)}`)),
    h('span', { class: `etichetta ${m.stato}` }, m.stato === 'attesa' ? 'in attesa' : 'in corso')));
  if (nota) nodi.push(h('details', { style: 'margin:8px 0 0' }, h('summary', {}, 'Come si gioca'), h('p', {}, nota)));
  nodi.push(bottoniRegole(m.gioco));

  if (m.stato === 'attesa') {
    nodi.push(h('ul', { class: 'giocatori' }, m.giocatori.map(p =>
      h('li', {}, h('span', {}, nome(p) + (p === me ? ' (tu)' : '')),
        m.accettati.includes(p) ? h('span', { class: 'si' }, meta ? `✓ ha versato ${fmt(postaDi(m, p))}` : '✓ pronto') : h('span', { class: 'no' }, 'attende risposta')))));
    nodi.push(h('p', { class: 'nota' }, `L'invito scade alle ${hhmm(m.scadenza)}; poi le poste tornano a chi ha già versato.`));
    const az = [];
    if (!ioAccettato) {
      az.push(h('button', { class: 'btn primario', onclick: ev => esegui(ev.currentTarget,
        () => rpc('accetta', { p_k: K, p_mid: m.id }),
        r => r === 'iniziata' ? 'Partita iniziata. Buon divertimento!' : 'Posta versata.') }, `Accetto e verso ${fmt(meta ? mezzoSaldo() : m.posta)}`));
      az.push(h('button', { class: 'btn pericolo', onclick: ev => esegui(ev.currentTarget,
        () => rpc('annulla', { p_k: K, p_mid: m.id }), () => 'Invito rifiutato: partita annullata.') }, 'Rifiuto'));
    } else {
      az.push(h('button', { class: 'btn pericolo', onclick: ev => esegui(ev.currentTarget,
        () => rpc('annulla', { p_k: K, p_mid: m.id }), () => 'Partita annullata: poste restituite.') }, 'Annulla la partita'));
    }
    nodi.push(h('div', { class: 'azioni' }, az));
  } else {
    nodi.push(h('p', { class: 'nota' }, `Senza accordo entro le ${hhmm(m.scadenza)} le poste andranno perse per tutti.`));
    nodi.push(...sezioneInCorso(m, n));
  }
  return h('div', { class: 'carta' + (m.stato === 'attesa' && !ioAccettato ? ' evidenza' : '') }, nodi);
}

function sezioneInCorso(m, n) {
  const me = io().pid;
  const out = [];
  const p = m.proposta;
  if (p) {
    const ioHoAccettato = p.accettata.includes(me);
    const blocco = [h('div', {}, h('strong', {}, `${nome(p.da)} propone`), p.tipo === 'annulla' ? ': annullare la partita e restituire le poste.' : ':')];
    if (p.tipo === 'classifica') {
      const premi = calcolaPremi(m.regola, m.giocatori, p.posizioni, m.posta, m.poste);
      const ordine = [...m.giocatori].sort((a, b) => p.posizioni[a] - p.posizioni[b] || nome(a).localeCompare(nome(b), 'it'));
      blocco.push(h('ul', {}, ordine.map(id => {
        const netto = premi[id] - postaDi(m, id);
        const posto = m.regola === 'vincitori' ? (p.posizioni[id] === 1 ? 'vince' : 'perde') : `${p.posizioni[id]}°`;
        return h('li', { class: 'riga' }, h('span', {}, `${posto} · ${nome(id)}${id === me ? ' (tu)' : ''}`),
          h('span', { class: netto >= 0 ? 'guad' : 'perd' }, `${netto >= 0 ? '+' : '−'}${fmt(Math.abs(netto))}`));
      })));
    }
    blocco.push(h('p', { class: 'nota' }, `Hanno accettato: ${p.accettata.map(nome).join(', ')} (${p.accettata.length}/${n}).`));
    out.push(h('div', { class: 'proposta' }, blocco));
    const az = [];
    if (!ioHoAccettato) {
      az.push(h('button', { class: 'btn primario', onclick: ev => esegui(ev.currentTarget,
        () => rpc('rispondi', { p_k: K, p_mid: m.id, p_accetta: true }),
        r => r === 'liquidata' ? 'Punti assegnati.' : r === 'annullata' ? 'Partita annullata: poste restituite.' : 'Accettato: attendiamo gli altri.') }, 'Accetto'));
    }
    az.push(h('button', { class: 'btn pericolo', onclick: ev => esegui(ev.currentTarget,
      () => rpc('rispondi', { p_k: K, p_mid: m.id, p_accetta: false }),
      () => 'Proposta respinta: se ne può fare un\'altra.') }, ioHoAccettato ? 'Ritira la mia accettazione e respingi' : 'Respingo'));
    out.push(h('div', { class: 'azioni' }, az));
    return out;
  }

  const bozza = bozze[m.id] || (bozze[m.id] = {});
  const vinc = m.regola === 'vincitori';
  if (m.rifiuto) {
    const cosa = m.rifiuto.tipo === 'annulla' ? 'la proposta di annullamento' : vinc ? 'l\'esito proposto' : 'la classifica';
    const chi = m.rifiuto.da === me ? 'Hai rifiutato' : `${nome(m.rifiuto.da)} ha rifiutato`;
    out.push(h('div', { class: 'proposta', style: 'border-left:4px solid var(--male)' },
      h('strong', {}, `${chi} ${cosa}.`), h('div', { class: 'nota' }, 'Proponetene un\'altra qui sotto.')));
  }
  out.push(h('p', { class: 'nota' }, vinc
    ? 'A fine partita indica chi ha vinto (anche più di uno, se a pari merito o in squadra) e proponi l\'esito: tutti dovranno accettarlo.'
    : m.regola === 'primo_secondo'
      ? 'A fine partita indica il 1° e il 2° (uno solo per posto); agli altri dai un posto dal 3° in giù. Tutti dovranno accettare la classifica.'
      : 'A fine partita assegna un posto a ciascuno (stesso posto = pari merito) e proponi la classifica: tutti dovranno accettarla.'));
  out.push(h('p', { class: 'nota' }, descriviRegola(m.regola, n, m.posta)));
  const opzioni = vinc ? [[1, 'vince'], [2, 'perde']] : Array.from({ length: n }, (_, i) => [i + 1, `${i + 1}°`]);
  out.push(h('div', { class: 'elenco' }, m.giocatori.map(id =>
    h('label', {}, h('span', { style: 'flex:1' }, nome(id) + (id === me ? ' (tu)' : '')),
      h('select', { onchange: ev => { bozza[id] = ev.target.value ? Number(ev.target.value) : undefined; } },
        h('option', { value: '', selected: !bozza[id] }, vinc ? 'esito…' : 'posto…'),
        opzioni.map(([v, et]) => h('option', { value: v, selected: bozza[id] === v }, et)))))));
  out.push(h('div', { class: 'azioni' },
    h('button', { class: 'btn primario', onclick: ev => esegui(ev.currentTarget,
      () => rpc('proponi', { p_k: K, p_mid: m.id, p_posizioni: { ...bozza } }),
      r => { delete bozze[m.id]; return esitoProposta(r); }) }, vinc ? 'Proponi l\'esito' : 'Proponi la classifica'),
    h('button', { class: 'btn', onclick: ev => esegui(ev.currentTarget,
      () => rpc('proponi', { p_k: K, p_mid: m.id, p_annulla: true }),
      r => r === 'proposta' ? 'Proposta di annullamento inviata.' : esitoProposta(r)) }, 'Proponi di annullare')));
  return out;
}

function schermataNuova() {
  const me = io().pid;
  const nodi = [];
  nodi.push(h('div', { class: 'barra' },
    h('button', { class: 'btn', onclick: () => { vista = 'home'; render(); } }, '← Indietro'),
    h('h2', {}, 'Nuova partita')));
  nodi.push(h('p', { class: 'nota' }, 'Scegli il tavolo:'));
  nodi.push(h('div', { class: 'griglia' }, tavoli().map(t =>
    h('button', { class: 'tavolo' + (nuova.tavolo === t.id ? ' scelto' : ''),
      onclick: () => { nuova = { tavolo: t.id, gioco: t.giochi.length === 1 ? t.giochi[0].id : null, sel: new Set(), filtro: '' }; render(); } },
      h('strong', {}, t.nome),
      t.giochi.length > 1 ? h('span', {}, t.giochi.map(g => g.nome).join(' · ')) : null,
      h('small', {}, `${t.giochi.every(aMeta) ? 'posta: metà dei tuoi punti' : 'posta ' + fmt(t.posta)}${t.giochi.some(g => REGOLAMENTI[g.id]) ? ' · 📖 regolamento' : ''}`)))));

  const t = nuova.tavolo && trovaTavolo(nuova.tavolo);
  if (t && t.giochi.length > 1) {
    nodi.push(h('h3', { style: 'margin:16px 0 6px' }, 'Quale gioco?'));
    nodi.push(h('div', { class: 'griglia' }, t.giochi.map(g =>
      h('button', { class: 'tavolo' + (nuova.gioco === g.id ? ' scelto' : ''), style: 'min-height:56px',
        onclick: () => { nuova.gioco = g.id; render(); } },
        h('strong', {}, g.nome), h('small', {}, `${descriviGiocatori(g.giocatori)} giocatori`)))));
  }
  const g = t && trovaGioco(t, nuova.gioco);
  if (g?.nota) nodi.push(h('div', { class: 'proposta', style: 'margin-top:12px' }, h('strong', {}, `Come si gioca a ${g.nome}`), h('p', { style: 'margin:6px 0 0' }, g.nota)));
  if (g) nodi.push(bottoniRegole(g.id));
  if (g) {
    const altri = Object.entries(dati.nomi).filter(([pid]) => pid !== me)
      .sort((a, b) => a[1].localeCompare(b[1], 'it'));
    const massimo = Math.max(...g.giocatori);
    const aDue = massimo === 2;
    nodi.push(h('h3', { style: 'margin:16px 0 4px' }, aDue ? `${g.nome}: contro chi giochi?` : `${g.nome}: con chi giochi?`));
    const mia = aMeta(g) ? mezzoSaldo() : t.posta;
    if (aDue) nodi.push(h('p', { class: 'nota' }, `Appena scegli l'avversario la partita è creata e versi la posta (${fmt(mia)}); l'altro dovrà accettarla. Se sbagli nome, annulla la partita: ti torna la posta.`));
    const cerca = h('input', { type: 'search', id: 'cerca', placeholder: 'Cerca un nome…', autocomplete: 'off',
      value: nuova.filtro, style: 'width:100%;font:inherit;padding:11px 12px;border-radius:12px;border:1px solid var(--linea);background:var(--carta);color:var(--testo);margin-bottom:8px',
      oninput: ev => { nuova.filtro = ev.target.value; filtraElenco(); } });
    nodi.push(cerca);
    nodi.push(h('div', { class: 'carta elenco', id: 'elenco-giocatori' }, altri.map(([pid, n]) =>
      h('label', { 'data-nome': semplifica(n) }, h('input', { type: 'checkbox', 'data-pid': pid, checked: nuova.sel.has(pid), onchange: ev => {
        if (ev.target.checked && aDue) {          // a due: scelto l'avversario la partita parte subito
          nuova.sel = new Set([pid]); ev.target.blur(); creaPartita(null, t, g); return;
        }
        if (ev.target.checked && nuova.sel.size + 1 >= massimo) {   // già al completo
          ev.target.checked = false;
          avviso(`${g.nome}: al massimo ${massimo} giocatori. Togli prima un nome con la ×.`, true);
          return;
        }
        if (ev.target.checked) nuova.sel.add(pid); else nuova.sel.delete(pid);
        if (ev.target.checked && nuova.filtro) {   // dopo una scelta fatta cercando: si riparte dalla ricerca vuota
          nuova.filtro = ''; const c = document.getElementById('cerca'); c.value = ''; filtraElenco(); c.focus();
        }
        aggiornaFondoNuova();
      } }), n)),
      h('p', { class: 'nota', id: 'nessuno', style: 'display:none;margin:8px 4px' }, 'Nessun nome trovato.')));
    setTimeout(filtraElenco, 0);
    if (!aDue) nodi.push(h('div', { class: 'fondo' },
      h('div', { id: 'scelti', class: 'scelti' }),
      h('p', { class: 'nota', id: 'nuova-conta' }),
      h('p', { class: 'nota', id: 'nuova-regola' }),
      h('button', { class: 'btn primario largo', id: 'nuova-vai', onclick: ev => creaPartita(ev.currentTarget, t, g) },
      `Crea e verso ${fmt(mia)}`)));
  }
  return h('div', {}, nodi);
}

function creaPartita(btn, t, g) {
  return esegui(btn,
    () => rpc('crea_partita', { p_k: K, p_tavolo: t.id, p_gioco: g.id, p_partecipanti: [io().pid, ...nuova.sel] }),
    r => {
      vista = 'home'; nuova = { tavolo: null, gioco: null, sel: new Set(), filtro: '' };
      window.scrollTo(0, 0);
      if (typeof r === 'string' && r.startsWith('bloccata:')) { avviso(r.slice(9), true, 12000); return null; }
      return 'Partita creata: la tua posta è versata. Aspetta che gli altri accettino.';
    });
}

function filtraElenco() {
  const f = semplifica(nuova.filtro || '');
  let visibili = 0;
  document.querySelectorAll('#elenco-giocatori label').forEach(l => {
    const mostra = !f || l.dataset.nome.includes(f);
    l.style.display = mostra ? '' : 'none';
    if (mostra) visibili++;
  });
  const v = document.getElementById('nessuno');
  if (v) v.style.display = visibili ? 'none' : '';
}

function aggiornaFondoNuova() {
  const t = nuova.tavolo && trovaTavolo(nuova.tavolo);
  const g = trovaGioco(t, nuova.gioco);
  const conta = document.getElementById('nuova-conta');
  const regola = document.getElementById('nuova-regola');
  const vai = document.getElementById('nuova-vai');
  const scelti0 = document.getElementById('scelti');
  if (scelti0) scelti0.replaceChildren(...[...nuova.sel].sort((a, b) => nome(a).localeCompare(nome(b), 'it')).map(pid =>
    h('button', { class: 'scelto-nome', type: 'button', 'aria-label': `Togli ${nome(pid)}`, onclick: () => {
      nuova.sel.delete(pid);
      const c = document.querySelector(`#elenco-giocatori input[data-pid="${pid}"]`); if (c) c.checked = false;
      aggiornaFondoNuova();
    } }, nome(pid), h('span', { class: 'x' }, '×'))));
  if (!g || !conta || !vai) return;
  const n = nuova.sel.size + 1;
  const ok = g.giocatori.includes(n);
  const scelti = [...nuova.sel].map(nome).sort((a, b) => a.localeCompare(b, 'it'));
  conta.textContent = `Giocatori: ${n} (con te${scelti.length ? ': ' + scelti.join(', ') : ''}). Ammessi: ${descriviGiocatori(g.giocatori)}.`;
  regola.textContent = ok ? descriviRegola(g.regola, n, t.posta) : '';
  vai.disabled = !ok && n !== 1;   // da soli il pulsante resta attivo: il server spiega che non si può
}

avvia().catch(e => { console.error(e); schermataErrore('Qualcosa non va', 'Ricarica la pagina. Se il problema resta, avvisa Flavio.'); });
