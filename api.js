// Chiamate alle funzioni pubbliche del server Supabase (le uniche consentite alla pagina).
import { SUPABASE_URL, SUPABASE_CHIAVE } from './config.js';

export const configurato = () => /^https?:\/\//.test(SUPABASE_URL) && SUPABASE_CHIAVE && !SUPABASE_CHIAVE.startsWith('INCOLLA');

export class ErroreServer extends Error {
  constructor(msg, daUtente) { super(msg); this.daUtente = daUtente; }
}

export async function rpc(funzione, argomenti) {
  const intestazioni = { 'Content-Type': 'application/json', apikey: SUPABASE_CHIAVE };
  // le chiavi "anon" classiche sono gettoni JWT e vanno anche in Authorization; le nuove "sb_publishable_" no
  if (!SUPABASE_CHIAVE.startsWith('sb_')) intestazioni.Authorization = `Bearer ${SUPABASE_CHIAVE}`;
  let r;
  try {
    r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${funzione}`, {
      method: 'POST', headers: intestazioni, body: JSON.stringify(argomenti), cache: 'no-store',
    });
  } catch {
    throw new ErroreServer('Connessione assente: riprova fra poco.', false);
  }
  const testo = await r.text();
  let dati = null;
  try { dati = testo ? JSON.parse(testo) : null; } catch { /* risposta non JSON */ }
  if (!r.ok) {
    // gli errori sollevati dalle funzioni (codice P0001) sono messaggi pensati per il giocatore
    if (dati && dati.code === 'P0001' && dati.message) throw new ErroreServer(dati.message, true);
    throw new ErroreServer('Il server non risponde correttamente: riprova fra poco.', false);
  }
  return dati;
}
