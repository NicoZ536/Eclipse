import type { World } from '../../sim/World';
import type * as registry from '../../sim/registry';
import type { Applier, Finding, SimHost } from '../section';
import { NODES, OWN_CLIP, type Port, SIM_LISTS, fits } from '../scripting/nodes';
import { applies, forget, furnish, register, runScripts, stateOf } from '../scripting/run';
import { resting } from '../scripting/rest';
import { type Script, type ScriptsData, shape } from '../shape/scripts';

/** Skripte des laufenden Spiels: Sie hängen sich an den Schritt jeder Welt, in der eines gilt. */
let scripts: readonly Script[] = [], own: readonly Script[] = [], /** aus Gesprächen und Aufträgen übersetzt (./story) */ told: readonly Script[] = [];
/** Skripte, die ein anderer Abschnitt beisteuert. Sie laufen im selben Takt und hören dieselben Signale. */
export function lend(list: readonly Script[], world: World | null): void { told = list; swap(own, world); }
function swap(mine: readonly Script[], world: World | null): void {
  own = mine; const before = scripts; scripts = [...own, ...told]; register(() => scripts); if (!world) return; hook(world);
  // Geänderte Skripte beginnen neu; bloß verschobene Bausteine und Rahmen stören keinen laufenden Ablauf.
  for (const s of before) { const now = scripts.find((x) => x.id === s.id); if (!now || (now !== s && meaning(now) !== meaning(s))) forget(world, s.id); }
}
const hooked = new WeakSet<World>();
export function hook(w: World): void {
  furnish(w, scripts); if (hooked.has(w) || !scripts.some((s) => applies(s, w))) return; hooked.add(w);
  const step = w.step.bind(w), catchUp = w.catchUp.bind(w); w.step = (dt = 1 / 60) => { if (resting(w, stateOf(w), dt)) return; step(dt); runScripts(w, scripts, dt); };
  /* Eingaben während der Ruhe sind verbraucht, bewirken aber nichts */ w.catchUp = (a, dt) => { if (!stateOf(w).rest) catchUp(a, dt); };
}
const applier: Applier<ScriptsData, SimHost> = {
  shape,
  mount() {
    register(() => scripts);
    return {
      set: (data, world) => swap(data.scripts, world),
      world: hook,
    };
  },
  verify: (data, { registry: r }) => data.scripts.flatMap((s) => checkLinks(s, r).map((f) => ({ level: f.level, text: `„${s.name}“: ${f.text}` }))),
};
export default applier;
/** Alles, was das Verhalten bestimmt, ohne Lage und Kommentare */
const meaning = (s: Script) => JSON.stringify([s.on, s.scope, s.vars, s.places, s.wires, s.nodes.map((n) => [n.id, n.type, n.values])]);
export const scriptState = (w: World) => stateOf(w).state;

/** Kennungen, die eine Liste zulässt; null = hier nicht bekannt (Klänge, Effekte, Filme) */
export function listIds(r: typeof registry, port: Port, s: Script): readonly string[] | null {
  switch (port.list) {
    case 'enemies': return r.Enemies.ids(); case 'elites': return r.EliteMods.ids(); case 'statuses': return r.Statuses.ids(); case 'abilities': return r.Abilities.ids(); case 'regions': return r.Regions.ids(); case 'elements': case 'resources': case 'rarities': return SIM_LISTS[port.list];
    case 'vars': return s.vars.map((v) => v.name); case 'zones': return s.places.filter((p) => p.kind === 'zone').map((p) => `place:${p.id}`); default: return port.options?.map(([v]) => v) ?? null;
  }
}
export interface NodeFinding extends Finding { node?: string }
/** Prüft Bausteine, Leitungen und Verweise eines Skripts. Der Editor zeigt die Befunde am Baustein, das Einspielen verweigert bei Fehlern. */
export function checkLinks(s: Script, r: typeof registry): NodeFinding[] {
  const out: NodeFinding[] = [], nodes = new Map(s.nodes.map((n) => [n.id, n])), fed = new Set(s.wires.map((w) => `${w.b}.${w.bp}`)), say = (level: Finding['level'], node: string, text: string) => out.push({ level, node, text });
  if (s.scope.region && !r.Regions.find(s.scope.region) && s.scope.region !== 'hub') out.push({ level: 'error', text: `Das Gebiet „${s.scope.region}“ gibt es nicht.` });
  // Expeditionen würfeln ihre Karte jedes Mal neu; nur die Zuflucht ist immer dieselbe.
  if (s.scope.region !== 'hub') { if (s.scope.seed !== undefined) out.push({ level: 'warn', text: `Gilt nur auf der Karte mit Startwert ${s.scope.seed}. Im normalen Spiel ist jede Karte neu gewürfelt, dort läuft es so gut wie nie. Wähle bei „gilt“ ein Gebiet oder einen Auftrag.` }); else for (const p of s.places) if (p.base === 'map') out.push({ level: 'warn', text: `Der Ort „${p.name}“ steht an einer festen Stelle der Karte, das Skript gilt aber auf verschiedenen Karten. Stelle seinen Bezug auf Startplatz oder Bossarena.` }); }
  for (const n of s.nodes) {
    const d = NODES.get(n.type); if (!d) { say('error', n.id, `Die Bausteinart „${n.type}“ gibt es nicht.`); continue; }
    if (!d.value && !d.when && !fed.has(`${n.id}.in`)) say('warn', n.id, `${d.title}: Hier kommt kein Ablauf an.`);
    if (d.when && !s.wires.some((w) => w.a === n.id && w.ap === 'out')) say('warn', n.id, `${d.title}: Auf dieses Ereignis folgt nichts.`);
    for (const p of d.in) {
      if (p.type === 'flow' || fed.has(`${n.id}.${p.id}`)) continue; const v = n.values?.[p.id] ?? p.value ?? '';
      if (typeof v === 'string' && v) { const ids = listIds(r, p, s); if (ids && !ids.includes(v) && !v.startsWith('scene:') && !(n.type === 'anim' && v.startsWith(OWN_CLIP))) say('error', n.id, `${d.title}, ${p.label || 'Auswahl'}: „${v}“ gibt es nicht.`); const m = /^place:(.*)$/.exec(v); if (m && !s.places.some((q) => q.id === m[1])) say('error', n.id, `${d.title}, ${p.label || 'Ort'}: Den Ort gibt es nicht mehr.`); if (v.startsWith('enemy:') && !r.Enemies.find(v.slice(6))) say('error', n.id, `${d.title}: Den Gegner „${v.slice(6)}“ gibt es nicht.`); }
      else if (v === '' && (p.list === 'vars' || p.list === 'zones' || p.list === 'scenes' || p.list === 'films')) say('error', n.id, `${d.title}: ${{ vars: 'Hier fehlt die Variable.', zones: 'Hier fehlt die Zone.', scenes: 'Hier fehlt die Angabe, was starten soll.', films: 'Hier fehlt die Angabe, welcher Film laufen soll.' }[p.list]}`);
      if (typeof v === 'number' && ((p.min !== undefined && v < p.min) || (p.max !== undefined && v > p.max))) say('error', n.id, `${d.title}, ${p.label}: ${v} liegt außerhalb von ${p.min ?? '−∞'} bis ${p.max ?? '∞'}.`);
    }
  }
  for (const w of s.wires) { const a = nodes.get(w.a), b = nodes.get(w.b), pa = a && NODES.get(a.type)?.out.find((p) => p.id === w.ap), pb = b && NODES.get(b.type)?.in.find((p) => p.id === w.bp); if (!pa || !pb) { if (a && b && NODES.has(a.type) && NODES.has(b.type)) say('error', w.b, 'Eine Leitung führt an einen Anschluss, den es nicht gibt.'); } else if (!fits(pa.type, pb.type)) say('error', w.b, `„${pa.label}“ passt nicht an „${pb.label}“.`); }
  return out;
}
