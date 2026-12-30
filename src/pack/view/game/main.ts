/** Einstieg des ausgegebenen Pakets: nimmt die Daten aus `daten.js` und spielt sie ab. Nichts vom Editor, nichts von Eclipse, keine Verbindung ins Netz. */
import { checkPack } from './pack';
import { Player } from './player';

const root = document.getElementById('spiel')!, data = (window as unknown as { SPIEL_DATEN?: unknown }).SPIEL_DATEN;
let store: Storage | null = null; try { store = localStorage; store.getItem('x'); } catch { store = null; }
try { const p = new Player(root, checkPack(data), { store }); /* für Prüfläufe im Browser */ (window as unknown as { spiel: Player }).spiel = p; document.getElementById('start')?.remove(); void p.start(); addEventListener('pagehide', () => p.save()); } catch (e) { console.error(e); const s = document.getElementById('start'); if (s) s.textContent = `Das Spiel startet nicht: ${e instanceof Error ? e.message : e}`; }
