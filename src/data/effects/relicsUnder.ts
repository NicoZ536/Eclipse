/** Verhalten der Einzelstücke, Teil 4: Unterstadt. Alle drei leben von der Regel Stille: still stehen, laut sein, einsperren. Helfer in relics.ts. */
import { burst } from '../../sim/combat/kit';
import { UNDERCITY_READY } from '../stages';
import { effect } from './build';
import { announce, gate, performed, spendCharge } from './procs';
import { arm, isSkill, more, stillFor } from './relics';

/** So lange (s) muss man stehen, so weit (m) hallt der Ruf */ const HUSH = 1, CALL = 6;
if (UNDERCITY_READY) effect(
  { id: 'lg_felt_soles', // die leisen Schritte selbst: sim/world/noise
    onTick: ({ w, a }) => { stillFor(w, a); },
    onCast: ({ w, a, ability }) => { if (stillFor(w, a) >= HUSH) arm(w, a, 'lgHush', ability); else a.mem.lgHush = undefined; },
    outgoing: ({ w, a, value, tags }) => (spendCharge(w, a, 'lgHush', tags) ? more(value) : 1) },
  { id: 'lg_crier_hat', // zählt ausgeführte Fähigkeiten; ein Abbruch ruft nichts
    onCast: ({ a, ability }) => { if (isSkill(ability)) announce(a, 'lgCall', ability); },
    onTick: ({ w, a, value }) => { if (performed(a, 'lgCall') && gate(w, a, 'lgCallT', 6)) burst(w, a, a.x, a.z, CALL, { amount: value / 100, element: 'spirit', secondary: true, poise: 25, status: [{ id: 'silence', dur: 2 }] }, 'crier_call'); } },
  { id: 'lg_key_ring', // Bosse lassen sich nicht einsperren, der Schaden trifft sie trotzdem
    onHit: ({ w, a, value, target, heavy }) => {
      if (!heavy || !gate(w, a, 'lgLock', 6)) return; w.emit({ type: 'fx', fx: 'key_lock', x: target.x, z: target.z, r: 1.6, element: 'physical' });
      w.damage(a, target, { amount: value / 100, element: 'physical', secondary: true, poise: 30, status: [{ id: 'root', dur: 2 }] });
    } },
);
