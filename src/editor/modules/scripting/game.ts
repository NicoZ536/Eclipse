import { MANIFEST } from '../../../audio/manifest';
import { LATE_FILMS } from '../../../contracts/film';
import { ELEMENTS, RESOURCE_IDS } from '../../../contracts/ids';
import { NPCS } from '../../../data/npcs';
import { GROUPS, LISTS, NODES, portsOf, toText, type Group, type ListId, type ListItem, type Port, type Ports } from '../../../pack/scripting/nodes';
import { inherit, planOf } from '../../../pack/scripting/plan';
import { OUTLINES } from '../../../data/outlines';
import { propCategory, propName } from '../scene/names';
import { applies, debug, fire, forget, peek, resumeScript, stateOf, stepScript, type Task } from '../../../pack/scripting/run';
import { GATE_LOOKS, SWITCH_LOOKS } from '../../../pack/scripting/furnish';
import { nameOfRef, spotOf } from '../../../pack/scripting/refs';
import { startable } from '../../../pack/scripting/owners';
import { checkForeign } from '../../../pack/scripting/links';
import { stageOf } from '../../../pack/sim/scene/place';
import { MADE } from '../../../pack/shape/scene';
import { checkLinks, type NodeFinding } from '../../../pack/sim/scripts';
import type { OwnerKindId, Script, ScriptFn, ScriptNode, ScriptPlace, ScriptsData } from '../../../pack/shape/scripts';
import { recipeIds } from '../../../render/fx/recipes/named';
import { effectsView } from '../../../pack/view/effects';
import type { Kit } from '../../game/kit';
import { ALLTAG } from './alltag';
import type { ViewPointer } from '../../game/view';

/** Beschreibung eines Bausteins ohne sein Verhalten: genug, um ihn zu zeichnen */
export interface NodeMeta { type: string; title: string; group: Group; hint: string; words: string; in: Port[]; out: Port[]; event: boolean; pure: boolean; /** als Satz mit Lücken `{anschluss}` */ say: string; example: string; owners?: readonly string[]; /** Anschlüsse hängen von den Werten ab */ dynamic: boolean }
/** Laufendes Exemplar einer Blaupause */ export interface Running { key: string; label: string; dead: string | null }
export interface Choice { value: string; label: string }
/** Objekt des Szenen-Editors in der laufenden Szene */ export interface SceneChoice extends Choice { kind: string; note: string }
/** `graph`: Funktion, Baum oder leer für den Hauptablauf */
export type Trace = { kind: 'wire'; /** Baustein oder Ast, bei dem sie ankommt */ to: string; script: string; wire: number; graph: string; key: string } | { kind: 'halt'; script: string; node: string; graph: string; flat: string; key: string } | { kind: 'note'; script: string; key: string; node: string; graph: string; text: string; time: number } | { kind: 'step'; script: string; graph: string; node: string; key: string } | { kind: 'fault'; script: string; node: string; text: string };
export interface ScriptStatus { /** gilt in dieser Welt */ here: boolean; running: boolean; dead: string | null; /** steht vor diesem Baustein */ at: string | null; /** wartende Abläufe */ waiting: number; vars: Record<string, string> }
export interface ScriptingPart {
  /** Beginnt eine Blaupause für diese Art Besitzer von selbst? */ startable(kind: OwnerKindId): boolean;
  readonly nodes: readonly NodeMeta[]; readonly groups: Record<string, string>; readonly gateLooks: readonly (readonly [string, string])[]; readonly switchLooks: readonly (readonly [string, string])[];
  list(id: ListId): Choice[]; /** `sections`: der übrige Inhalt des Projekts, für Verweise dorthin */ check(s: Script, sections: Record<string, unknown>, data?: ScriptsData): NodeFinding[];
  /** Anschlüsse eines Bausteins, auch veränderliche; `fn` = Funktion, in der er steht */ ports(n: Pick<ScriptNode, 'type' | 'values'>, s: Script, data: ScriptsData, fn?: ScriptFn): Ports | null; /** Liste eines Pakets oder dieser Blaupause */ choices(id: string, s: Script, data: ScriptsData): ListItem[] | null;
  /** laufende Exemplare in dieser Welt */ instances(s: Script): Running[]; /** Rechenzeit je Blaupause seit der letzten Frage: Millisekunden und Bausteine je Schritt */ costs(): Record<string, { ms: number; nodes: number; most: number }>; /** Wert eines Anschlusses jetzt; `flat` = Kennung im aufgeklappten Ablauf */ valueAt(s: Script, flat: string, port: string, key?: string): string;
  /** Kennungen im aufgeklappten Ablauf zu einem gezeichneten Baustein */ flats(s: Script, graph: string, node: string): string[]; /** laufende Zustände der Automaten */ machines(s: Script, key?: string): Record<string, string>; /** wer bei „zeige jeden Baustein“ mithört */ trail: boolean; /** eigene Objekte dieser Karte aus dem Szenen-Editor */ scene(): SceneChoice[];
  /** hört mit, solange das Fenster offen ist; null = niemand */ listen(fn: ((t: Trace) => void) | null): void; /** Haltepunkte: `skript/baustein` */ readonly stops: Set<string>;
  status(s: Script, key?: string): ScriptStatus; peek(s: Script, node: string, key?: string): { in: Record<string, string>; out: Record<string, string> } | null; step(s: Script, key?: string): string | null; resume(s: Script, key?: string): void; fire(s: Script, node: string, key?: string): void; restart(s: Script): void;
  /** Zeichnet die Orte eines Skripts ins Bild; `null` = nichts */ show(s: Script | null, chosen: string | null): void;
  /** Klicken und Ziehen im Bild; `null` schaltet ab */ grab(h: { /** Ort unter dem Zeiger angefasst */ pick(id: string): void; move(id: string, x: number, z: number, done: boolean): void; /** neuer Ort: Mitte, Zug nach außen (Länge und Richtung in Grad) */ place: ((x: number, z: number, r: number, done: boolean, rot: number) => void) | null } | null): void;
  /** Wo der Spieler steht, wohin er sieht, und was in seiner Nähe ist */ here(): { x: number; z: number; facing: number; region: string; quest?: string; seed: number; start: { x: number; z: number }; arena: { x: number; z: number } | null } | null;
  /** Verweis des Editors (`actor:5`, `thing:7`) als dauerhafte Angabe im Skript */ literal(ref: string): Choice | null; /** Name einer dauerhaften Angabe */ nameOf(text: string): string; gates(): Choice[]; things(): Choice[];
}

const label = (s: string) => s.replaceAll('_', ' ');
export default (kit: Kit): ScriptingPart => {
  const { registry: r, THREE } = kit, stops = new Set<string>(); let ear: ((t: Trace) => void) | null = null, shown: Script | null = null, chosen: string | null = null, grabbed: Parameters<ScriptingPart['grab']>[0] = null, drawn = '';
  const nodes: NodeMeta[] = [...NODES.values()].map((d) => ({ type: d.type, title: d.title, group: d.group, hint: d.hint, words: `${d.words ?? ''} ${ALLTAG[d.type] ?? ''}`.trim(), in: d.in, out: d.out, event: !!d.when, pure: !!d.value, say: d.say ?? '', example: d.example ?? '', dynamic: !!d.ports, ...(d.owners ? { owners: d.owners } : {}) }));
  const spent = new Map<string, { ms: number; nodes: number; most: number; steps: number }>(); let trail = false, costAt = 0, /** übriger Inhalt des Projekts, wie ihn die letzte Prüfung sah: Listen eigener Werte, Fenster und Aktionen stehen dort */ known: Record<string, unknown> = {};
  /** Exemplar, um das es geht: das verlangte, sonst das erste */ const keyOf = (s: Script, key?: string): string => (key !== undefined && kit.world && key in stateOf(kit.world).state ? key : running(s)[0]?.key ?? s.id);
  const running = (s: Script): Running[] => { const w = kit.world; if (!w) return []; return Object.entries(stateOf(w).state).filter(([key, st]) => (st.of ?? key) === s.id).map(([key, st]) => ({ key, dead: st.dead ?? null, label: st.nr === undefined ? 'läuft einmal' : `Nr. ${st.nr}${st.self ? ` · ${nameOfRef(w, st.self)}` : st.pos ? ` bei ${Math.round(st.pos.x)} | ${Math.round(st.pos.z)}` : ''}` })); };
  const named = (l: readonly { id: string; name: string }[]): Choice[] => l.map((d) => ({ value: d.id, label: d.name })).sort((a, b) => a.label.localeCompare(b.label, 'de')), plain = (l: readonly string[]): Choice[] => [...l].sort().map((v) => ({ value: v, label: label(v) }));
  const ELEMENT: Record<string, string> = { physical: 'Körperlich', fire: 'Feuer', ice: 'Eis', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist' }, RARITY: Record<string, string> = { common: 'gewöhnlich', uncommon: 'ungewöhnlich', rare: 'selten', epic: 'episch', legendary: 'legendär', mythic: 'mythisch' }, RESOURCE: Record<string, string> = { gold: 'Gold', essence: 'Essenz', shards: 'Splitter', moonwood: 'Mondholz', valtherite: 'Valtherit', tidepearl: 'Gezeitenperle', emberglass: 'Glutglas', voidcore: 'Leerenkern', wintersilver: 'Wintersilber', sunglass: 'Sonnenglas', seaamber: 'Seebernstein', bellbrass: 'Glockenmessing' };
  const FILMS: Choice[] = [['kette', 'Anfangsfilm'], ['laterne', 'Rettung mit der Laterne'], ['k_woods', 'Ende der Wälder'], ['k_valtheris', 'Ende von Valtheris'], ['k_sanctum', 'Ende des Heiligtums'], ['k_ashlands', 'Ende der Aschelande'], ['k_citadel', 'Schlussfilm'], ['f_open', 'Auftakt der Frostkrone'], ['f_close', 'Abschluss der Frostkrone'], ['f_sands', 'Ende der Wüste'], ['u_close', 'Abschluss der Unterstadt'], ['m_close', 'Schlussbild im Morgen'], ...LATE_FILMS.map((f) => [f, `Zwischenfilm ${f}`] as const)].map(([value, text]) => ({ value: value!, label: text! }));
  /** Eigene Effekte des Projekts; sie ändern sich, während der Editor läuft */ const ownFx = (): Choice[] => (effectsView.now?.list() ?? []).map((e) => ({ value: e.id, label: e.name }));
  const cache = new Map<ListId, Choice[]>(), make = (id: ListId): Choice[] => { switch (id) { case 'enemies': return named(r.Enemies.all()); case 'elites': return named(r.EliteMods.all()); case 'statuses': return named(r.Statuses.all()); case 'abilities': return named(r.Abilities.all()); case 'regions': return [{ value: 'hub', label: 'Zuflucht' }, ...named(r.Regions.all())]; case 'elements': return ELEMENTS.map((e) => ({ value: e, label: ELEMENT[e] ?? e })); case 'resources': return RESOURCE_IDS.map((e) => ({ value: e, label: RESOURCE[e] ?? label(e) })); case 'rarities': return Object.entries(RARITY).map(([value, text]) => ({ value, label: text })); case 'sounds': return plain(Object.keys(MANIFEST.sfx)); case 'music': return plain(Object.keys(MANIFEST.music)); case 'fx': return plain(recipeIds()); case 'films': return FILMS; case 'speakers': return NPCS.map((n) => ({ value: n.id, label: n.name })); default: return []; } };
  const listen = () => { debug.watch = ear || stops.size ? { before(script, t: Task, place, key) { if (trail) ear?.({ kind: 'step', script: place.script || script, graph: place.graph, node: place.node, key }); if (!stops.has(`${place.script || script}/${place.node}`)) return false; kit.clock.paused = true; ear?.({ kind: 'halt', script, node: place.node, graph: place.graph, flat: t.n, key }); return true; },
    passed(script, _wire, place, key, to) { ear?.({ kind: 'wire', to, script: place.script || script, wire: place.wire, graph: place.graph, key }); }, fault(script, node, text) { ear?.({ kind: 'fault', script, node, text }); },
    note(script, key, place, text) { ear?.({ kind: 'note', script, key, node: place.node, graph: place.graph, text, time: kit.world?.state.time ?? 0 }); },
    spent(script, _key, ms, nodes) { let c = spent.get(script); if (!c) spent.set(script, (c = { ms: 0, nodes: 0, most: 0, steps: 0 })); c.ms += ms; c.nodes += nodes; c.most = Math.max(c.most, nodes); } } : null; };
  /** Bei angehaltener Uhr holt niemand die Ereignisse ab: Was ein Einzelschritt auslöst, soll trotzdem gleich zu sehen und zu hören sein. */ const deliver = () => (kit.session as unknown as { collect(): void } | null)?.collect();
  const world = () => { if (!kit.world) throw new Error('Dafür muss eine Szene laufen.'); return kit.world; }, must = (s: Script) => { if (!applies(s, world())) throw new Error('Dieses Skript gilt nicht in der laufenden Szene.'); return kit.world!; };

  // ---- Orte im Bild
  const COLOR = { zone: 0x7fb98a, point: 0x9ec7ff, gate: 0xe0705f, switch: 0xf2c766 }, LAYER = 'skript-orte';
  /** Breiter Ring am Boden mit dunklem Rand: Eine Linie von einem Bildpunkt ginge auf hellem Grund unter. */
  const flat = (geo: ConstructorParameters<typeof THREE.Mesh>[0], color: number, opacity: number, y: number) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const ring = (rad: number, color: number, y = 0.06) => { const g = new THREE.Group(); g.add(flat(new THREE.RingGeometry(Math.max(0.02, rad - 0.11), rad + 0.05, 56), 0x14121a, 0.75, y), flat(new THREE.RingGeometry(Math.max(0.01, rad - 0.08), rad + 0.02, 56), color, 1, y + 0.01)); return g; };
  const post = (color: number, high = 1.8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, high, 8), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })); m.position.y = high / 2; const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })); top.position.y = high; const g = new THREE.Group(); g.add(m, top); return g; };
  const draw = () => {
    const w = kit.world, key = JSON.stringify([shown?.places, chosen, w?.map.seed, w?.map.regionId]); if (key === drawn) return; drawn = key; kit.view.clear(LAYER); if (!w || !shown) return; const g = kit.view.layer(LAYER);
    for (const p of shown.places) {
      const s = spotOf(w.map, p); if (!s) continue; const color = p.id === chosen ? 0xffffff : COLOR[p.kind], box = new THREE.Group(); box.position.set(s.x, 0, s.z);
      if (p.kind === 'zone') box.add(ring(s.r, color), flat(new THREE.CircleGeometry(s.r, 48), color, 0.22, 0.05));
      if (p.kind === 'gate') { const m = new THREE.Mesh(new THREE.BoxGeometry(p.len ?? 4, 0.12, 0.28), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 })); m.position.y = 0.1; m.rotation.y = ((p.rot ?? 0) * Math.PI) / 180; box.add(m); }
      box.add(post(color)); g.add(box);
    }
  };
  kit.on('frame', draw);
  let hold: { id: string | null; x: number; z: number } | null = null;
  const at = (p: ViewPointer): ScriptPlace | null => { const w = kit.world; if (!w || !shown || !p.ground) return null; let best: ScriptPlace | null = null, bd = Infinity; for (const q of shown.places) { const s = spotOf(w.map, q); if (!s) continue; const top = kit.view.project(s.x, 0.9, s.z), foot = kit.view.project(s.x, 0, s.z), d = Math.min(Math.hypot(top.x - p.x, top.y - p.y), Math.hypot(foot.x - p.x, foot.y - p.y)); if (d < 22 && d < bd) { bd = d; best = q; } } return best; };
  const turn = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.round((Math.atan2(a.z - b.z, b.x - a.x) * 180) / Math.PI / 5) * 5;
  const tool = {
    /* Orte liegen unter der Maus. Ohne das wirkte die Empfindlichkeit der Anfasser: Zonen und Tore gerieten zu klein, Verschobenes blieb zurück. */ exact: true,
    down(p: ViewPointer) { if (!grabbed || !p.ground) return false; if (grabbed.place) { hold = { id: null, x: p.ground.x, z: p.ground.z }; grabbed.place(hold.x, hold.z, 0, false, 0); return true; } const q = at(p); if (!q) return false; hold = { id: q.id, x: p.ground.x, z: p.ground.z }; grabbed.pick(q.id); return true; },
    move(p: ViewPointer, dragging: boolean) { if (!dragging || !hold || !p.ground || !grabbed) return; if (hold.id) grabbed.move(hold.id, p.ground.x, p.ground.z, false); else grabbed.place?.(hold.x, hold.z, Math.hypot(p.ground.x - hold.x, p.ground.z - hold.z), false, turn(hold, p.ground)); },
    up(p: ViewPointer) { const o = hold; hold = null; if (!o || !grabbed) return; if (o.id) { if (p.ground && Math.hypot(p.ground.x - o.x, p.ground.z - o.z) > 0.1) grabbed.move(o.id, p.ground.x, p.ground.z, true); } else grabbed.place?.(o.x, o.z, p.ground ? Math.hypot(p.ground.x - o.x, p.ground.z - o.z) : 0, true, p.ground ? turn(o, p.ground) : 0); }, cancel() { hold = null; },
  };
  const cm = (v: number) => Math.round(v * 100) / 100, LOOK = new Map(GATE_LOOKS);
  const FIXED: Record<string, string> = { '': 'niemand', trigger: 'Auslöser', self: 'dieses hier (ich)', owner: 'mein Besitzer', players: 'alle Spieler', companions: 'Begleiter', enemies: 'alle Gegner', boss: 'der Boss', near_enemy: 'nächster Gegner', near_player: 'nächster anderer Spieler', near_gate: 'nächstes Tor', near_thing: 'nächstes Objekt', start: 'Startplatz', arena: 'Bossarena', goal: 'Ziel des Wegweisers' };
  return {
    startable, nodes, groups: GROUPS, gateLooks: GATE_LOOKS, switchLooks: SWITCH_LOOKS, stops,
    list(id) { /* Gespräche, Läden und eigene Gebiete ändern sich beim Arbeiten */ const own = LISTS.get(id); if (own) return own.items({ registry: r, script: { id: '', name: '', on: true, scope: {}, nodes: [], wires: [], frames: [], vars: [], places: [] }, data: { scripts: [] }, sections: {} }).map((x) => ({ value: x.id, label: x.name })); if (id === 'regions') return make(id); let l = cache.get(id); if (!l) cache.set(id, (l = make(id))); return id === 'fx' ? [...ownFx(), ...l] : l; }, ports: (n, s, data, fn) => portsOf(n, { script: inherit(s, data.scripts), data, ...(fn ? { fn } : {}) }),
    choices(id, own, data) {
      const s = inherit(own, data.scripts), fns = (l: readonly ScriptFn[] | undefined, group: string) => (l ?? []).map((f) => ({ id: f.id, name: f.name, group, ...(f.hint ? { note: f.hint } : {}) })); switch (id) {
        case 'functions': return [...fns(s.functions, 'Dieser Blaupause'), ...fns(data.library, 'Bausteinsammlung')]; case 'types': return data.scripts.flatMap((x) => (x.owner?.kind === 'type' ? [{ id: x.owner.id, name: x.name }] : [])); case 'structs': return (data.structs ?? []).map((x) => ({ id: x.id, name: x.name })); case 'enums': return (data.enums ?? []).flatMap((e) => e.options.map((o) => ({ id: `${e.id}/${o.id}`, name: o.name, group: e.name })));
        case 'timelines': return s.timelines ?? []; case 'trees': return s.trees ?? []; case 'machines': return s.machines ?? []; case 'states': return (s.machines ?? []).flatMap((m) => m.states.map((x) => ({ id: `${m.id}/${x.id}`, name: x.name, group: m.name }))); case 'props': return Object.keys(OUTLINES).map((k) => ({ id: k, name: propName(k), group: propCategory(k) }));
        default: { const l = LISTS.get(id); return l ? [...l.items({ registry: r, script: s, data, sections: known })] : null; }
      }
    },
    instances: running, get trail() { return trail; }, set trail(v) { trail = v; },
    costs() { const steps = Math.max(1, (kit.world?.state.tick ?? 0) - costAt); costAt = kit.world?.state.tick ?? 0; const out = Object.fromEntries([...spent].map(([k, c]) => [k, { ms: c.ms / steps, nodes: c.nodes / steps, most: c.most }])); spent.clear(); return out; },
    valueAt(s, flat, port, key) { const v = kit.world ? peek(kit.world, s, flat, keyOf(s, key)) : null; return v?.out[port] ?? v?.in[port] ?? ''; },
    flats: (s, graph, node) => [...planOf(s).nodes.values()].filter((n) => n.place.graph === graph && n.place.node === node).map((n) => n.id),
    machines(s, key) { const st = kit.world ? stateOf(kit.world).state[keyOf(s, key)] : undefined; return Object.fromEntries(Object.entries(st?.machines ?? {}).map(([m, x]) => [m, x.s])); },
    check: (s, sections, data = { scripts: [s] }) => (known = sections, checkLinks)(s, r, data).concat(checkForeign(s, sections)).concat(s.nodes.flatMap((n): NodeFinding[] => { const d = NODES.get(n.type); return (d?.in ?? []).flatMap((p): NodeFinding[] => { const v = n.values?.[p.id] ?? p.value, show = p.list === 'fx' || p.list === 'films'; return show && v && !(p.list === 'films' && String(v).startsWith('x_')) && !s.wires.some((w) => w.b === n.id && w.bp === p.id) && !(p.list === 'fx' ? [...ownFx(), ...make('fx')] : make(p.list!)).some((c) => c.value === v) ? [{ level: 'error', node: n.id, text: `${d!.title}, ${p.label}: „${v}“ gibt es nicht.` }] : []; }); })),
    listen(fn) { ear = fn; listen(); },
    status(s, key) { const w = kit.world, here = !!w && applies(s, w), st = w && here ? stateOf(w).state[keyOf(s, key)] : undefined; return { here, running: !!st, dead: st?.dead ?? (w && here ? stateOf(w).faults?.[s.id] : undefined) ?? null, at: st?.halt ? st.stack[st.stack.length - 1]?.n ?? null : null, waiting: st ? st.later.length + st.jobs.length : 0, vars: Object.fromEntries(s.vars.map((v) => { const x = st?.vars[v.name] ?? v.value; return [v.name, Array.isArray(x) && !x.length ? 'niemand' : w ? toText(w, x) : '']; })) }; },
    peek: (s, n, key) => (kit.world ? peek(kit.world, s, n, keyOf(s, key)) : null), step: (s, key) => { listen(); const next = stepScript(must(s), s, keyOf(s, key))?.n ?? null; deliver(); /* War das der letzte Baustein, geht das Spiel weiter: Es gäbe sonst nichts mehr, womit man es fortsetzt */ if (next === null && kit.world && !Object.values(stateOf(kit.world).state).some((x) => x.halt)) kit.clock.paused = false; return next; }, resume: (s, key) => { const k = keyOf(s, key); if (kit.world) { resumeScript(kit.world, s, k); deliver(); } kit.clock.paused = !!kit.world && !!stateOf(kit.world).state[k]?.halt; },
    fire(s, n, key) { const w = must(s), p = w.players[0]; fire(w, s, n, p ? `a:${p.id}` : '', keyOf(s, key)); }, restart: (s) => forget(must(s), s.id),
    show(s, c) { shown = s; chosen = c; drawn = ''; draw(); }, grab(g) { grabbed = g; const l = kit.view.tools, i = l.indexOf(tool); if (g && i < 0) l.unshift(tool); else if (!g && i >= 0) l.splice(i, 1); hold = null; listen(); },
    here() { const w = kit.world, p = w?.players[0]; return w ? { x: cm(p?.x ?? w.map.spawn.x), z: cm(p?.z ?? w.map.spawn.z), facing: p?.facing ?? 0, region: w.state.spec.regionId, quest: w.state.spec.quest?.id, seed: w.state.spec.seed, start: { x: w.map.spawn.x, z: w.map.spawn.z }, arena: w.map.arena } : null; },
    scene: () => (kit.world ? stageOf(kit.world.map).things.map((t) => ({ value: `scene:${t.ref}`, kind: t.kind, label: t.name || `${MADE[t.kind].title} bei ${Math.round(t.at[0])} | ${Math.round(t.at[2])}`, note: MADE[t.kind].title })).sort((a, b) => a.label.localeCompare(b.label, 'de')) : []),
    literal(ref) { const [kind, id] = ref.split(':'), w = kit.world; if (!w) return null; const own = this.scene().find((x) => x.value === `scene:${ref.slice(ref.indexOf('made:'))}`); if (ref.includes('made:') && own) return own; if (kind === 'actor') { const a = w.actor(Number(id)); return !a ? null : a.kind === 'player' ? { value: 'players', label: FIXED.players! } : a.kind === 'enemy' ? { value: `enemy:${a.defId}`, label: a.name } : { value: 'companions', label: FIXED.companions! }; } if (kind === 'thing') { const t = w.state.interactables.find((i) => i.id === Number(id)); return t ? { value: `thing:${t.kind}@${cm(t.x)},${cm(t.z)}`, label: t.prompt || t.kind } : null; } return null; },
    nameOf(text) { if (text in FIXED) return FIXED[text]!; const [head, rest = ''] = text.split(/[:@](.*)/s); if (head === 'scene') return this.scene().find((x) => x.value === text)?.label ?? 'Objekt einer anderen Karte'; if (head === 'type') return `alle Exemplare: ${rest}`; if (head === 'enemy') return `alle: ${r.Enemies.find(rest)?.name ?? rest}`; if (head === 'thing') { const [k, p] = rest.split('@'), [x, z] = (p ?? '').split(',').map(Number); const t = kit.world?.state.interactables.find((i) => i.kind === k && Math.hypot(i.x - x!, i.z - z!) < 1); return t?.prompt || label(k!); } if (head === 'gate') return `Tor bei ${rest.split(',').map((v) => Math.round(Number(v))).join(' | ')}`; return text; },
    gates: () => (kit.world?.state.gates ?? []).filter((g) => g.look !== 'hidden' && /* Tore von Skripten stehen schon unter ihren Orten */ !Object.values(stateOf(kit.world!).made).includes(g.id)).map((g) => ({ value: `gate@${cm(g.x)},${cm(g.z)}`, label: `${LOOK.get(g.look) ?? 'Tor'} bei ${Math.round(g.x)} | ${Math.round(g.z)}` })), things: () => (kit.world?.state.interactables ?? []).filter((i) => i.prompt && i.data.event !== 'skript').map((i) => ({ value: `thing:${i.kind}@${cm(i.x)},${cm(i.z)}`, label: i.prompt })),
  };
};
