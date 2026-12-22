// Logica pura dei "Giochi del Micillo" e configurazione dei tavoli.
// Da questo file si genera anche il file SQL del server (genera_sql.mjs): è la fonte unica.

export const PUNTI_INIZIALI = 8000;
export const SCADENZA_ATTESA_MIN = 10;     // tempo per accettare un invito, poi rimborso automatico

// 22 dicembre 2026, ore 20:30 a Roma (UTC+1) = 19:30 UTC
export const INIZIO_FESTA = Date.UTC(2026, 11, 22, 19, 40, 0);   // 20:40 a Roma: prima non si creano partite
export const FINE_GIOCHI = Date.UTC(2026, 11, 22, 21, 55, 0);    // 22:55 a Roma: niente più partite nuove; poi classifica finale
export const CICLO_CLASSIFICA_MIN = 15;   // classifica aggiornata a ogni quarto d'ora
export const VISIBILE_CLASSIFICA_MIN = 5;

// Regole di ripartizione:
//  "vincitori": chi vince (anche a pari merito) si divide tutte le poste;
//  "piazzati":  da 3 giocatori il 2° riprende la posta, da 5 anche il 3°; il 1° prende il resto;
//  "primo_secondo": un solo 1° e un solo 2°; il 2° riprende la propria posta, il 1° prende tutto il resto.
// posta: "meta" (facoltativo) = ciascuno versa metà dei propri punti al momento di entrare.
// vincitori (facoltativo): numero di vincitori ammesso per numero di giocatori.
// durataMin: tempo massimo di una partita senza accordo, poi poste restituite.
const V = 'vincitori', P = 'piazzati', PS = 'primo_secondo';
export const TAVOLI = [
  { id: 'risiko', nome: 'Risiko', posta: 1000, durataMin: 240, giochi: [
    { id: 'risiko', nome: 'Risiko', regola: PS, giocatori: [4, 5, 6], posta: 'meta' }] },
  { id: 'biliardino', nome: 'Biliardino', posta: 300, durataMin: 60, giochi: [
    { id: 'biliardino', nome: 'Biliardino', regola: V, giocatori: [2, 4], vincitori: { 2: [1], 4: [2] } }] },
  { id: 'wii', nome: 'Wii', posta: 300, durataMin: 60, giochi: [
    { id: 'mariokart', nome: 'Mario Kart', regola: P, giocatori: [2, 3, 4] },
    { id: 'justdance', nome: 'Just Dance', regola: P, giocatori: [2, 3, 4] }] },
  { id: 'scacchi', nome: 'Scacchi e dama', posta: 500, durataMin: 60, giochi: [
    { id: 'scacchi', nome: 'Scacchi', regola: V, giocatori: [2] },
    { id: 'dama', nome: 'Dama', regola: V, giocatori: [2] }] },
  { id: 'onitama', nome: 'Onitama', posta: 500, durataMin: 60, giochi: [
    { id: 'onitama', nome: 'Onitama', regola: V, giocatori: [2] }] },
  { id: 'kittens', nome: 'Exploding Kittens', posta: 500, durataMin: 60, giochi: [
    { id: 'kittens', nome: 'Exploding Kittens', regola: P, giocatori: [3, 4, 5] }] },
  { id: 'fastfriends', nome: 'Fast Friends', posta: 500, durataMin: 60, giochi: [
    { id: 'fastfriends', nome: 'Fast Friends', regola: V, giocatori: [4], vincitori: { 4: [1, 2] } }] },
  { id: 'freccette', nome: 'Freccette', posta: 500, durataMin: 60, giochi: [
    { id: 'freccette', nome: 'Freccette', regola: P, giocatori: [3] }] },
  { id: 'bang', nome: 'Bang', posta: 500, durataMin: 90, giochi: [
    { id: 'bang', nome: 'Bang', regola: V, giocatori: [4, 5, 6, 7] }] },
  { id: 'perudo', nome: 'Perudo', posta: 500, durataMin: 60, giochi: [
    { id: 'perudo', nome: 'Perudo', regola: V, giocatori: [3, 4, 5, 6] }] },
  { id: 'dobble', nome: 'Dobble', posta: 200, durataMin: 60, giochi: [
    { id: 'dobble', nome: 'Dobble', regola: V, giocatori: [2, 3, 4, 5, 6, 7],
      nota: "I minigiochi di Dobble durano poco, quindi la posta vale per un'intera sessione, ovvero una serie di minigiochi uno dopo l'altro (vedete: libretto di istruzioni del gioco). " +
        'Decidete voi quanti minigiochi fare: vince la sessione chi ne vince di più. ' +
        'Se un minigioco finisce in parità, la vittoria conta per tutti i giocatori a pari merito (quindi se in 2 vincete un minigioco aumentate di uno entrambi il numero di minigiochi che avete vinto). ' +
        'Se alla fine della sessione siete in parità, giocate un minigioco di spareggio (e così via, finché qualcuno vince).' }] },
];

/** Quante poste spettano a ciascun posto (1°, 2°, ...). La somma è sempre n. */
export function quote(regola, n) {
  if (regola === 'vincitori') return [n];
  return { 2: [2], 3: [2, 1], 4: [3, 1], 5: [3, 1, 1], 6: [4, 1, 1] }[n] || [n - 2, 1, 1];
}

/**
 * Premi (punti accreditati, posta già versata) secondo la classifica.
 * I pari merito si dividono le quote dei posti che occupano; resti di 1 punto ai primi del gruppo.
 */
export function calcolaPremi(regola, giocatori, posizioni, posta, poste = null) {
  const di = p => (poste && poste[p] != null ? poste[p] : posta);
  if (regola === 'primo_secondo') {
    const monte = giocatori.reduce((a, p) => a + di(p), 0);
    const primo = giocatori.find(p => posizioni[p] === 1), secondo = giocatori.find(p => posizioni[p] === 2);
    return Object.fromEntries(giocatori.map(p => [p, p === primo ? monte - di(secondo) : p === secondo ? di(secondo) : 0]));
  }
  const q = quote(regola, giocatori.length);
  const somma = (a, b) => q.slice(a, b).reduce((x, y) => x + y, 0);
  const valori = [...new Set(giocatori.map(p => posizioni[p]))].sort((a, b) => a - b);
  const premi = {};
  let occupati = 0;
  for (const v of valori) {
    const gruppo = giocatori.filter(p => posizioni[p] === v).sort();
    const m = gruppo.length;
    const totale = posta * somma(occupati, occupati + m);
    occupati += m;
    const base = Math.floor(totale / m);
    const resto = totale - base * m;
    gruppo.forEach((p, i) => { premi[p] = base + (i < resto ? 1 : 0); });
  }
  return premi;
}

/** Descrizione breve della ripartizione per n giocatori, in poste nette. */
export function descriviRegola(regola, n, posta) {
  if (regola === 'primo_secondo') return 'Ognuno versa metà dei suoi punti. Il 2° riprende la sua posta, il 1° prende tutto il resto; gli altri perdono la posta.';
  if (regola === 'vincitori') return `Chi vince prende tutte le poste (${(n * posta).toLocaleString('it-IT', { useGrouping: 'always' })} punti); i vincitori a pari merito se le dividono.`;
  const q = quote(regola, n);
  const parti = q.map((x, i) => {
    const netto = (x - 1) * posta;
    return `${i + 1}° ${netto > 0 ? '+' + netto.toLocaleString('it-IT', { useGrouping: 'always' }) : 'riprende la posta'}`;
  });
  return parti.join(', ') + '; gli altri perdono la posta.';
}

/** Descrive i numeri ammessi, es. "2 o 4", "4–6". */
export function descriviGiocatori(lista) {
  if (lista.length === 1) return String(lista[0]);
  const consecutivi = lista.every((v, i) => i === 0 || v === lista[i - 1] + 1);
  if (consecutivi) return `${lista[0]}–${lista[lista.length - 1]}`;
  return lista.slice(0, -1).join(', ') + ' o ' + lista[lista.length - 1];
}
