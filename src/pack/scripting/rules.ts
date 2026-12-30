/**
 * Spielregeln in Eclipse: Werte, Uhr, Runden, Ende und „Ohne Kampf“ für die Bausteine aus ./nodes/spiel. Der Stand steht beim Stand der Blaupausen und reist mit ihm um (./carry).
 * Werte mit „merken“ liegen im Spielstand jedes Mitspielers (meta/own); es gilt der höchste, den jemand mitbringt.
 */
import { BTN } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { ownName, type OwnValue } from '../../meta/own';
import { BUILT_IN, type GameData, type GameValue, shape } from '../shape/game';
import type { ScriptValue } from '../shape/scripts';
import { type Rules, RULES } from './nodes/spiel';
import { keepOwn, ownOf } from './nodes/speicher';
import { type RuleState, stateOf } from './state';

/** Abschnitt `game`, der gerade gilt (src/pack/sim/game.ts setzt ihn) */ export const frame: { data: Readonly<GameData>; /** Ein eigenes Spiel läuft auf seinem eigenen Kern: Fenster, Tasten und Texte gelten dann nicht in Eclipse. Bild und Ton hören hier mit. */ readonly heard: Set<() => void> } = { data: shape.empty(), heard: new Set() };
const FIGHT = BTN.attack | BTN.heavy | BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4 | BTN.ult | BTN.special, home = (w: World): RuleState => (stateOf(w).rules ??= { vals: {}, clock: 0 }), defOf = (n: string): GameValue | undefined => frame.data.values.find((v) => v.name === n);
const count = (v: ScriptValue | undefined): number => Number(v) || 0;

function get(w: World, n: string): ScriptValue {
  const { vals } = home(w); if (Object.hasOwn(vals, n)) return vals[n]!; const d = defOf(n); if (!d) return 0; if (!d.save || !ownName(n)) return d.value;
  const had = w.players.map((p) => ownOf(w, p.id)[n]).filter((v): v is OwnValue => typeof v === typeof d.value); return !had.length ? d.value : d.type === 'number' ? Math.max(...(had as number[])) : had[0]!;
}
const tell = (w: World, n: string, v: ScriptValue, by?: number, playerId?: number) => w.emit({ type: 'script', what: 'wert', name: n, ...(typeof v === 'number' ? { v } : { text: String(v) }), ...(by ? { actorId: by } : {}), ...(playerId === undefined ? {} : { playerId }) });
function set(w: World, n: string, v: ScriptValue, by?: number): void {
  const d = defOf(n); if (!d && !Object.hasOwn(BUILT_IN, n)) throw new Error(`Den Wert „${n}“ gibt es nicht. Lege ihn unter „Spielregeln“ an.`);
  const type = d?.type ?? 'number', to = type === 'number' ? Math.min(1e9, Math.max(-1e9, count(v))) : type === 'bool' ? !!v && v !== 'false' : String(v).slice(0, 200); if (get(w, n) === to) return; home(w).vals[n] = to; if (d?.save && ownName(n)) for (const p of w.players) keepOwn(w, p.id, n, to); tell(w, n, to, by);
}
const rulesFor = (w: World): Rules => ({
  get: (n) => get(w, n), set: (n, v, by) => set(w, n, v, by), clock: (way) => { home(w).clock = way; }, fight: (on) => { if (on) delete home(w).peace; else home(w).peace = true; },
  finish: (won, text) => { const s = home(w); if (s.over) return; s.over = true; s.clock = 0; w.emit({ type: 'script', what: 'ende', name: won ? 'won' : 'lost', text }); if (text) for (const p of w.players) w.toast(p.id, text, won ? 'epic' : 'bad'); w.endRun(won); },
  menu: (id, open, by) => { w.emit({ type: 'script', what: 'fenster', name: id, v: open ? 1 : 0, ...(by ? { actorId: by } : {}) }); },
  round: () => { const n = count(get(w, 'runde')) + 1; set(w, 'runde', n); w.emit({ type: 'script', what: 'runde', name: 'runde', v: n }); },
  // Eine laufende Mission baut ihre Karte nicht neu; die Werte beginnen von vorn, und alle stehen wieder am Startplatz.
  restart: () => { const s = home(w); for (const n of Object.keys(s.vals)) if (!defOf(n)?.save) { delete s.vals[n]; tell(w, n, get(w, n)); } s.clock = 0; delete s.over; const at = w.map.spawn; if (w.state.run.phase === 'active') for (const p of w.players) if (!p.dead && !p.downed) { p.x = at.x; p.z = at.z; p.hp = p.stats.maxHp; } },
});
const made = new WeakMap<World, Rules>();
RULES.of = (w) => { let r = made.get(w); if (!r) made.set(w, (r = rulesFor(w))); return r; };

/** Vor dem Schritt der Welt: Ohne Kampf gehen nur Laufen, Ausweichen, Benutzen und Trinken */
export function calm(w: World): void { if (!stateOf(w).rules?.peace) return; for (const p of w.players) { const i = w.inputs.get(p.id); if (i && i.buttons & FIGHT) w.inputs.set(p.id, { ...i, buttons: i.buttons & ~FIGHT }); } }
/** Nach dem Schritt der Welt: die Uhr, und alle Werte für jeden, der neu dazukommt */
export function tickRules(w: World, dt: number): void {
  const s = stateOf(w).rules; if (!s) return;
  if (s.clock && w.players.length && w.state.run.phase === 'active') { const was = count(get(w, 'zeit')), to = Math.max(0, was + s.clock * dt); s.vals.zeit = to; if (Math.ceil(to) !== Math.ceil(was)) tell(w, 'zeit', to); }
  const here = w.players.filter((p) => !p.mem.absent).map((p) => p.id); if (s.seen && s.seen.length === here.length && here.every((id) => s.seen!.includes(id))) return; if (s.seen) for (const id of here) if (!s.seen.includes(id)) for (const [n, v] of Object.entries(s.vals)) tell(w, n, v, undefined, id); s.seen = here;
}
/** Was ein Spieler über seine Taste oder einen Knopf meldet. Kommt ungeprüft vom Mitspieler. */
export function act(w: World, playerId: number, c: { what?: unknown; name?: unknown; down?: unknown }): void {
  if ((c.what !== 'taste' && c.what !== 'knopf') || typeof c.name !== 'string' || !/^[\w.äöüß-]{1,81}$/i.test(c.name)) return;
  const s = stateOf(w), t = w.state.time, m = ((w.mem.tasten ??= {}) as Record<number, { t: number; n: number }>), had = m[playerId]; if (!Object.keys(s.state).length) return; if (had && t - had.t < 1) { if (++had.n > 40) return; } else m[playerId] = { t, n: 1 };
  w.emit({ type: 'script', what: c.what === 'knopf' ? 'knopf' : c.down === false ? 'los' : 'taste', name: c.name, actorId: playerId });
}
