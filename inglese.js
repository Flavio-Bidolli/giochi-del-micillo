// Traduzione in inglese della pagina, attiva solo con ?lang=en nel link.
// Traduce i testi già mostrati (nodi di testo, segnaposto, etichette), senza toccare la logica dell'app.

const N = '([\\d.,]+)';          // numero (con separatori)
const T = '(\\d{1,2}:\\d{2})';   // ora
const X = '(.+?)';               // nome o testo libero

// testi esatti
const ESATTI = {
  // messaggi e pulsanti
  'Proposta inviata: attendi gli altri.': 'Proposal sent: wait for the others.',
  'Era già stata fatta la stessa proposta: vale come tua accettazione.': 'The same proposal had already been made: it counts as your acceptance.',
  'Hai già accettato questa proposta.': 'You have already accepted this proposal.',
  'La proposta precedente è stata respinta e sostituita dalla tua: ora gli altri devono accettarla.': 'The previous proposal was rejected and replaced by yours: now the others must accept it.',
  'Era già stata fatta la stessa proposta: con la tua accettazione la partita è chiusa e i punti assegnati.': 'The same proposal had already been made: with your acceptance the game is closed and the points awarded.',
  'Era già stata fatta la stessa proposta: con la tua accettazione la partita è annullata.': 'The same proposal had already been made: with your acceptance the game is cancelled.',
  'Proposta inviata.': 'Proposal sent.',
  'Configurazione mancante': 'Configuration missing',
  'Manca il collegamento al server.': 'The server connection is missing.',
  'Serve il tuo link personale': 'You need your personal link',
  'Questa applicazione si apre solo dal link personale che hai ricevuto. Riaprilo da lì.': 'This app only opens from the personal link you received. Please open it again from there.',
  'Connessione ristabilita.': 'Connection restored.',
  'Link non valido': 'Invalid link',
  'Il link non corrisponde a nessun invitato. Riapri quello che ti è stato consegnato.': 'This link does not match any guest. Please open the one you were given.',
  'Connessione non riuscita': 'Connection failed',
  'Non riesco a raggiungere il server. Controlla la connessione e ricarica la pagina.': 'Cannot reach the server. Check your connection and reload the page.',
  'Connessione persa: riprovo…': 'Connection lost: retrying…',
  'Operazione non riuscita: riprova.': 'Something went wrong: please try again.',
  'Qualcosa non va': 'Something went wrong',
  'Ricarica la pagina. Se il problema resta, avvisa Flavio.': 'Reload the page. If the problem persists, tell Flavio.',
  'Classifica': 'Leaderboard',
  'Classifica finale': 'Final leaderboard',
  'modalità prova': 'test mode',
  'punti': 'points',
  'Nuova partita': 'New game',
  'Hai una partita in corso: concludila prima di iniziarne un\'altra.': 'You have a game in progress: finish it before starting another one.',
  'Sospetto passaggio di punti fraudolento': 'Suspected fraudulent transfer of points',
  'Inviti da accettare': 'Invitations to accept',
  'Le tue partite': 'Your games',
  'Ultime partite': 'Recent games',
  'Come funziona': 'How it works',
  'Ogni tavolo ha una posta (punti da pagare per partecipare). Un giocatore crea la partita e invita gli altri partecipanti: quando ciascuno accetta l\'invito, verserà la rispettiva posta.':
    'Each table has a stake (points you pay to take part). One player creates the game and invites the others: when each of them accepts the invitation, they pay their stake.',
  'A fine partita un giocatore propone la classifica (stesso posto = pari merito) e tutti i giocatori devono accettarla (se la condividono). Se qualcuno rifiuta, se ne propone un\'altra. Il monte premi è diviso fra i primi (dipende dal gioco e dal numero di partecipanti, tipicamente ricevono punti solo i primi 2 o 3).':
    'At the end of the game one player proposes the ranking (same place = tie) and all players must accept it (if they agree). If someone rejects it, another one is proposed. The prize pot is shared among the top players (it depends on the game and the number of players; usually only the top 2 or 3 receive points).',
  'Due regole di ripartizione, a seconda del gioco: «tutto ai vincitori» (i vincitori a pari merito si dividono tutte le poste) e «piazzati» (da 3 giocatori il 2° riprende la posta, da 5 anche il 3°; il 1° prende il resto). A Risiko si entra versando metà dei propri punti: il 2° riprende la sua posta, il 1° prende tutto il resto.':
    'Two ways of sharing, depending on the game: «winner takes all» (tied winners share all the stakes) and «placings» (from 3 players the 2nd gets their stake back, from 5 players the 3rd too; the 1st takes the rest). In Risiko (Risk) you join by paying half of your points: the 2nd gets their stake back, the 1st takes all the rest.',
  'Per i giochi meno conosciuti c\'è il regolamento: pulsante «📖 Regolamento» quando scegli il gioco e sulla partita.':
    'Less familiar games have their rulebook (in Italian): «📖» button when you choose the game and on the game card.',
  'annullata': 'cancelled',
  'in attesa': 'waiting',
  'in corso': 'in progress',
  'Come si gioca': 'How to play',
  '✓ pronto': '✓ ready',
  'attende risposta': 'waiting for reply',
  'Partita iniziata. Buon divertimento!': 'Game started. Have fun!',
  'Posta versata.': 'Stake paid.',
  'Invito rifiutato: partita annullata.': 'Invitation declined: game cancelled.',
  'Rifiuto': 'Decline',
  'Partita annullata: poste restituite.': 'Game cancelled: stakes returned.',
  'Annulla la partita': 'Cancel the game',
  ': annullare la partita e restituire le poste.': ': cancel the game and return the stakes.',
  'vince': 'wins',
  'perde': 'loses',
  'Punti assegnati.': 'Points awarded.',
  'Accettato: attendiamo gli altri.': 'Accepted: waiting for the others.',
  'Accetto': 'Accept',
  'Proposta respinta: se ne può fare un\'altra.': 'Proposal rejected: another one can be made.',
  'Ritira la mia accettazione e respingi': 'Withdraw my acceptance and reject',
  'Respingo': 'Reject',
  'Hai rifiutato la proposta di annullamento.': 'You rejected the cancellation proposal.',
  'Hai rifiutato l\'esito proposto.': 'You rejected the proposed result.',
  'Hai rifiutato la classifica.': 'You rejected the ranking.',
  'Proponetene un\'altra qui sotto.': 'Propose another one below.',
  'A fine partita indica chi ha vinto (anche più di uno, se a pari merito o in squadra) e proponi l\'esito: tutti dovranno accettarlo.':
    'At the end of the game, mark who won (more than one if tied or in a team) and propose the result: everyone must accept it.',
  'A fine partita indica il 1° e il 2° (uno solo per posto); agli altri dai un posto dal 3° in giù. Tutti dovranno accettare la classifica.':
    'At the end of the game, mark the 1st and the 2nd (only one each); give the others a place from 3rd down. Everyone must accept the ranking.',
  'A fine partita assegna un posto a ciascuno (stesso posto = pari merito) e proponi la classifica: tutti dovranno accettarla.':
    'At the end of the game, give everyone a place (same place = tie) and propose the ranking: everyone must accept it.',
  'esito…': 'result…',
  'posto…': 'place…',
  'Proponi l\'esito': 'Propose the result',
  'Proponi la classifica': 'Propose the ranking',
  'Proposta di annullamento inviata.': 'Cancellation proposal sent.',
  'Proponi di annullare': 'Propose to cancel',
  '← Indietro': '← Back',
  'Scegli il tavolo:': 'Choose the table:',
  'Quale gioco?': 'Which game?',
  'Cerca un nome…': 'Search a name…',
  'Nessun nome trovato.': 'No name found.',
  'Partita creata: la tua posta è versata. Aspetta che gli altri accettino.': 'Game created: your stake is paid. Wait for the others to accept.',
  'posta: metà dei tuoi punti': 'stake: half of your points',
  ' · 📖 regolamento': ' · 📖 rules',
  'tutto ai vincitori': 'winner takes all',
  'piazzati': 'placings',
  '1° e 2°': '1st and 2nd',
  '📖 Regolamento': '📖 Rules (Italian)',
  '📖 Regolamento gioco classico': '📖 Classic rules (Italian)',
  '📖 Regolamento Bang di Flavio': '📖 Flavio\'s Bang rules (Italian)',
  ':': ':',
  // regole di ripartizione (logica.js)
  'Ognuno versa metà dei suoi punti. Il 2° riprende la sua posta, il 1° prende tutto il resto; gli altri perdono la posta.':
    'Everyone pays half of their points. The 2nd gets their stake back, the 1st takes all the rest; the others lose their stake.',
  // messaggi del server
  'Codice di regia non valido.': 'Invalid control-room code.',
  'Ci deve essere almeno un giocatore al primo posto.': 'At least one player must be in first place.',
  'Devi partecipare alla partita.': 'You must take part in the game.',
  'Giocatore sconosciuto.': 'Unknown player.',
  'La partita non è in corso.': 'The game is not in progress.',
  'La partita non è più in attesa.': 'The game is no longer waiting.',
  'Link non valido.': 'Invalid link.',
  'Non c\'è nessuna proposta da valutare.': 'There is no proposal to review.',
  'Non partecipi a questa partita.': 'You are not part of this game.',
  'Non sei invitato a questa partita.': 'You are not invited to this game.',
  'Non si può creare una partita con un solo partecipante.': 'A game cannot be created with only one player.',
  'Numero di giocatori non ammesso per questo gioco.': 'Number of players not allowed for this game.',
  'Partita inesistente.': 'Game not found.',
  'Saldo insufficiente per la posta.': 'Not enough points for the stake.',
  'Scegli il gioco.': 'Choose the game.',
  'Sei già in un\'altra partita: concludila prima.': 'You are already in another game: finish it first.',
  'Sei già in una partita: concludila prima.': 'You are already in a game: finish it first.',
  'Serve esattamente un 1° e un 2° classificato (niente pari merito per i primi due posti).': 'You need exactly one 1st and one 2nd place (no ties for the first two places).',
  'Stato incoerente: operazione annullata.': 'Inconsistent state: operation cancelled.',
  'Tavolo inesistente.': 'Table not found.',
  'Tempo massimo scaduto.': 'Time limit expired.',
  'Nessun accordo entro il tempo massimo: poste perse da tutti.': 'No agreement within the time limit: everyone lost their stake.',
  'Annullata di comune accordo: poste restituite.': 'Cancelled by agreement: stakes returned.',
  'Annullata prima dell\'inizio: poste restituite.': 'Cancelled before the start: stakes returned.',
  'Giochi finiti: invito annullato, poste restituite.': 'Games are over: invitation cancelled, stakes returned.',
  'Invito scaduto: poste restituite.': 'Invitation expired: stakes returned.',
  'È la quarta partita di fila che fate l\'uno contro l\'altro e le ultime tre hanno avuto lo stesso esito: siccome si sospetta un passaggio di punti fraudolento, per 15 minuti non potrete mettere in palio punti fra voi due.':
    'This is your fourth game in a row against each other and the last three had the same result: since a fraudulent transfer of points is suspected, for 15 minutes you cannot put points at stake between the two of you.',
  'I minigiochi di Dobble durano poco, quindi la posta vale per un\'intera sessione, ovvero una serie di minigiochi uno dopo l\'altro (vedete: libretto di istruzioni del gioco). Decidete voi quanti minigiochi fare: vince la sessione chi ne vince di più. Se un minigioco finisce in parità, la vittoria conta per tutti i giocatori a pari merito (quindi se in 2 vincete un minigioco aumentate di uno entrambi il numero di minigiochi che avete vinto). Se alla fine della sessione siete in parità, giocate un minigioco di spareggio (e così via, finché qualcuno vince).':
    'Dobble mini-games are short, so the stake covers a whole session, i.e. a series of mini-games one after another (see the game\'s rulebook). You decide how many mini-games to play: whoever wins the most wins the session. If a mini-game ends in a tie, the win counts for all tied players (so if 2 of you win a mini-game, both add one to your count of mini-games won). If the session ends in a tie, play a tie-break mini-game (and so on, until someone wins).',
  'Scacchi e dama': 'Chess and draughts',
  'Scacchi': 'Chess',
  'Dama': 'Draughts',
  'Freccette': 'Darts',
  'Biliardino': 'Table football',
};

// testi con parti variabili: [espressione, sostituzione]
const MODELLI = [
  [`^alle ${T}$`, 'at $1'],
  [`^delle ${T} · la finale arriva quando finiscono le partite in corso \\((\\d+)\\)$`, 'as of $1 · the final one comes when the games in progress end ($2)'],
  [`^aggiornata alle ${T} · prossima alle ${T}$`, 'updated at $1 · next at $2'],
  [`^La prima classifica comparirà alle ${T}\\.$`, 'The first leaderboard will appear at $1.'],
  [`^Ciao ${X}$`, 'Hi $1'],
  [`^${N} punti messi in gioco nella partita in corso$`, '$1 points at stake in the current game'],
  [`^I giochi sono finiti alle ${T}: non si possono più creare né accettare partite\\. Chiudete quelle in corso\\.$`, 'The games ended at $1: no new games can be created or accepted. Close the ones in progress.'],
  [`^Fino alle ${T} tu e ${X} non potete mettere in palio punti fra voi due\\.$`, 'Until $1 you and $2 cannot put points at stake between the two of you.'],
  [`^Se non vi mettete d'accordo entro il tempo massimo del tavolo \\(indicato sulla partita\\), le poste vanno perse per tutti: nessuno le riavrà indietro\\. Un invito non accettato entro (\\d+) minuti decade con rimborso\\.$`,
    'If you do not agree within the table\'s time limit (shown on the game), everyone loses their stake: nobody gets it back. An invitation not accepted within $1 minutes expires with a refund.'],
  [`^La classifica mostra i primi 3 e si aggiorna a ogni quarto d'ora\\. I giochi finiscono alle ${T}: da quel momento non si possono più creare né accettare partite \\(gli inviti in attesa si annullano\\), ma quelle in corso vanno chiuse come sempre\\. Vince chi è primo nella classifica finale, calcolata appena si chiude l'ultima partita ancora in corso alle ${T}\\.$`,
    'The leaderboard shows the top 3 and updates every quarter of an hour. The games end at $1: from then on no games can be created or accepted (waiting invitations are cancelled), but the ones in progress must be closed as usual. The winner is whoever is first in the final leaderboard, computed as soon as the last game still in progress at $2 is closed.'],
  [`^La classifica mostra i primi 3 e si aggiorna a ogni quarto d'ora\\.$`, 'The leaderboard shows the top 3 and updates every quarter of an hour.'],
  [`^Posta: metà dei punti di ciascuno \\(in palio ${N}( finora)?\\) · (\\d+) giocatori · ${X}$`, (m, a, f, n, r) => `Stake: half of each player's points (${a} at stake${f ? ' so far' : ''}) · ${n} players · ${tr(r)}`],
  [`^Posta ${N} · (\\d+) giocatori · ${X}$`, (m, a, n, r) => `Stake ${a} · ${n} players · ${tr(r)}`],
  [`^${X} \\(tu\\)$`, '$1 (you)'],
  [`^✓ ha versato ${N}$`, '✓ paid $1'],
  [`^L'invito scade alle ${T}; poi le poste tornano a chi ha già versato\\.$`, 'The invitation expires at $1; then the stakes go back to whoever already paid.'],
  [`^Accetto e verso ${N}$`, 'Accept and pay $1'],
  [`^Senza accordo entro le ${T} le poste andranno perse per tutti\\.$`, 'Without agreement by $1, everyone will lose their stake.'],
  [`^${X} propone$`, '$1 proposes'],
  [`^(vince|perde|\\d+°) · ${X}$`, (m, p, n) => `${p === 'vince' ? 'wins' : p === 'perde' ? 'loses' : p.replace('°', '')} · ${tr(n)}`],
  [`^Hanno accettato: ${X} \\((\\d+)/(\\d+)\\)\\.$`, 'Accepted by: $1 ($2/$3).'],
  [`^${X} ha rifiutato la proposta di annullamento\\.$`, '$1 rejected the cancellation proposal.'],
  [`^${X} ha rifiutato l'esito proposto\\.$`, '$1 rejected the proposed result.'],
  [`^${X} ha rifiutato la classifica\\.$`, '$1 rejected the ranking.'],
  [`^(\\d+)°$`, '$1°'],
  [`^posta ${N}$`, 'stake $1'],
  [`^posta ${N} · 📖 regolamento$`, 'stake $1 · 📖 rules'],
  [`^posta: metà dei tuoi punti · 📖 regolamento$`, 'stake: half of your points · 📖 rules'],
  [`^${X} giocatori$`, (m, d) => `${d.replace(' o ', ' or ')} players`],
  [`^Come si gioca a ${X}$`, 'How to play $1'],
  [`^${X}: contro chi giochi\\?$`, (m, g) => `${tr(g)}: who do you play against?`],
  [`^${X}: con chi giochi\\?$`, (m, g) => `${tr(g)}: who do you play with?`],
  [`^Appena scegli l'avversario la partita è creata e versi la posta \\(${N}\\); l'altro dovrà accettarla\\. Se sbagli nome, annulla la partita: ti torna la posta\\.$`,
    'As soon as you pick your opponent the game is created and you pay the stake ($1); the other player must accept it. If you pick the wrong name, cancel the game: you get your stake back.'],
  [`^${X}: al massimo (\\d+) giocatori\\. Togli prima un nome con la ×\\.$`, (m, g, n) => `${tr(g)}: at most ${n} players. First remove a name with the ×.`],
  [`^Crea e verso ${N}$`, 'Create and pay $1'],
  [`^Togli ${X}$`, 'Remove $1'],
  [`^Giocatori: (\\d+) \\(con te(?:: ${X})?\\)\\. Ammessi: ${X}\\.$`, (m, n, s, a) => `Players: ${n} (including you${s ? ': ' + s : ''}). Allowed: ${a.replace(' o ', ' or ')}.`],
  [`^Chi vince prende tutte le poste \\(${N} punti\\); i vincitori a pari merito se le dividono\\.$`, 'The winner takes all the stakes ($1 points); tied winners share them.'],
  [`^(.*); gli altri perdono la posta\\.$`, (m, p) => p.replace(/riprende la posta/g, 'gets the stake back') + '; the others lose their stake.'],
  [`^${X} in (\\d+): i vincitori devono essere ${X}\\.$`, (m, g, n, v) => `${tr(g)} with ${n}: there must be ${v.replace(' o ', ' or ')} winner(s).`],
  [`^I giochi sono finiti alle ${T}: non si possono più (creare|accettare) partite\\.$`, (m, t, c) => `The games ended at ${t}: no more games can be ${c === 'creare' ? 'created' : 'accepted'}.`],
  [`^I giochi iniziano alle ${T}\\.$`, 'The games start at $1.'],
  [`^Assegna un posto \\(da 1 a (\\d+)\\) a ogni giocatore\\.$`, 'Give every player a place (from 1 to $1).'],
  [`^Tu e ${X} non potete mettere in palio punti fra voi due ancora per (\\d+) min \\(sospetto passaggio di punti fraudolento\\)\\.$`,
    'You and $1 cannot put points at stake between the two of you for another $2 min (suspected fraudulent transfer of points).'],
].map(([e, s]) => [new RegExp(e, 's'), s]);

export function tr(testo) {
  if (!testo) return testo;
  const t = testo.trim();
  if (!t) return testo;
  let r = ESATTI[t];
  if (r === undefined) {
    for (const [e, s] of MODELLI) {
      if (e.test(t)) { r = t.replace(e, s); break; }
    }
  }
  if (r === undefined) return testo;
  return testo.replace(t, r);   // conserva gli spazi intorno
}

function traduciNodo(radice) {
  const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
  const nodi = [];
  if (radice.nodeType === Node.TEXT_NODE) nodi.push(radice);
  while (w.nextNode()) nodi.push(w.currentNode);
  for (const n of nodi) {
    const v = tr(n.data);
    if (v !== n.data) n.data = v;
  }
  if (radice.querySelectorAll) {
    for (const el of radice.querySelectorAll('[placeholder],[aria-label]')) {
      for (const a of ['placeholder', 'aria-label']) {
        const v = el.getAttribute(a);
        if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); }
      }
    }
  }
}

export function attivaInglese() {
  document.documentElement.lang = 'en';
  document.title = 'Micillo Games';
  traduciNodo(document.body);
  new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === 'characterData') { const v = tr(m.target.data); if (v !== m.target.data) m.target.data = v; }
      else for (const n of m.addedNodes) traduciNodo(n);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
