import { MANIFEST } from '../../../audio/manifest';
import { LATE_FILMS } from '../../../contracts/film';
import { ELEMENTS, RESOURCE_IDS } from '../../../contracts/ids';
import { NPCS } from '../../../data/npcs';
import { GROUPS, NODES, type Group, type ListId, type Port } from '../../../pack/scripting/nodes';
import { applies, debug, fire, forget, GATE_LOOKS, peek, resumeScript, stateOf, stepScript, SWITCH_LOOKS, type Task } from '../../../pack/scripting/run';
import { nameOfRef, spotOf } from '../../../pack/scripting/refs';
import { checkForeign } from '../../../pack/scripting/links';
import { stageOf } from '../../../pack/sim/scene/place';
import { MADE } from '../../../pack/shape/scene';
import { checkLinks, type NodeFinding } from '../../../pack/sim/scripts';
import type { Script, ScriptPlace } from '../../../pack/shape/scripts';
import { recipeIds } from '../../../render/fx/recipes/named';
import { effectsView } from '../../../pack/view/effects';
import type { Kit } from '../../game/kit';
import type { ViewPointer } from '../../game/view';

/** Beschreibung eines Bausteins ohne sein Verhalten: genug, um ihn zu zeichnen */
export interface NodeMeta { type: string; title: string; group: Group; hint: string; words: string; in: Port[]; out: Port[]; event: boolean; pure: boolean }
export interface Choice { value: string; label: string }
/** Objekt des Szenen-Editors in der laufenden Szene */ export interface SceneChoice extends Choice { kind: string; note: string }
export type Trace = { kind: 'wire'; script: string; wire: number } | { kind: 'halt'; script: string; node: string } | { kind: 'fault'; script: string; node: string; text: string };
export interface ScriptStatus { /** gilt in dieser Welt */ here: boolean; running: boolean; dead: string | null; /** steht vor diesem Baustein */ at: string | null; /** wartende Abläufe */ waiting: number; vars: Record<string, string> }
export interface ScriptingPart {
  readonly nodes: readonly NodeMeta[]; readonly groups: Record<Group, string>; readonly gateLooks: readonly (readonly [string, string])[]; readonly switchLooks: readonly (readonly [string, string])[];
  list(id: ListId): Choice[]; /** `sections`: der übrige Inhalt des Projekts, für Verweise dorthin */ check(s: Script, sections: Record<string, unknown>): NodeFinding[]; /** eigene Objekte dieser Karte aus dem Szenen-Editor */ scene(): SceneChoice[];
  /** hört mit, solange das Fenster offen ist; null = niemand */ listen(fn: ((t: Trace) => void) | null): void; /** Haltepunkte: `skript/baustein` */ readonly stops: Set<string>;
  status(s: Script): ScriptStatus; peek(s: Script, node: string): { in: Record<string, string>; out: Record<string, string> } | null; step(s: Script): string | null; resume(s: Script): void; fire(s: Script, node: string): void; restart(s: Script): void;
  /** Zeichnet die Orte eines Skripts ins Bild; `null` = nichts */ show(s: Script | null, chosen: string | null): void;
  /** Klicken und Ziehen im Bild; `null` schaltet ab */ grab(h: { /** Ort unter dem Zeiger angefasst */ pick(id: string): void; move(id: string, x: number, z: number, done: boolean): void; /** neuer Ort: Mitte, Zug nach außen (Länge und Richtung in Grad) */ place: ((x: number, z: number, r: number, done: boolean, rot: number) => void) | null } | null): void;
  /** Wo der Spieler steht, wohin er sieht, und was in seiner Nähe ist */ here(): { x: number; z: number; facing: number; region: string; quest?: string; seed: number; start: { x: number; z: number }; arena: { x: number; z: number } | null } | null;
  /** Verweis des Editors (`actor:5`, `thing:7`) als dauerhafte Angabe im Skript */ literal(ref: string): Choice | null; /** Name einer dauerhaften Angabe */ nameOf(text: string): string; gates(): Choice[]; things(): Choice[];
}

const label = (s: string) => s.replaceAll('_', ' ');
export default (kit: Kit): ScriptingPart => {
  const { registry: r, THREE } = kit, stops = new Set<string>(); let ear: ((t: Trace) => void) | null = null, shown: Script | null = null, chosen: string | null = null, grabbed: Parameters<ScriptingPart['grab']>[0] = null, drawn = '';
  const nodes: NodeMeta[] = [...NODES.values()].map((d) => ({ type: d.type, title: d.title, group: d.group, hint: d.hint, words: d.words ?? '', in: d.in, out: d.out, event: !!d.when, pure: !!d.value }));
  const named = (l: readonly { id: string; name: string }[]): Choice[] => l.map((d) => ({ value: d.id, label: d.name })).sort((a, b) => a.label.localeCompare(b.label, 'de')), plain = (l: readonly string[]): Choice[] => [...l].sort().map((v) => ({ value: v, label: label(v) }));
  const ELEMENT: Record<string, string> = { physical: 'Körperlich', fire: 'Feuer', ice: 'Eis', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist' }, RARITY: Record<string, string> = { common: 'gewöhnlich', uncommon: 'ungewöhnlich', rare: 'selten', epic: 'episch', legendary: 'legendär', mythic: 'mythisch' }, RESOURCE: Record<string, string> = { gold: 'Gold', essence: 'Essenz', shards: 'Splitter', moonwood: 'Mondholz', valtherite: 'Valtherit', tidepearl: 'Gezeitenperle', emberglass: 'Glutglas', voidcore: 'Leerenkern', wintersilver: 'Wintersilber', sunglass: 'Sonnenglas', seaamber: 'Seebernstein', bellbrass: 'Glockenmessing' };
  const FILMS: Choice[] = [['kette', 'Anfangsfilm'], ['laterne', 'Rettung mit der Laterne'], ['k_woods', 'Ende der Wälder'], ['k_valtheris', 'Ende von Valtheris'], ['k_sanctum', 'Ende des Heiligtums'], ['k_ashlands', 'Ende der Aschelande'], ['k_citadel', 'Schlussfilm'], ['f_open', 'Auftakt der Frostkrone'], ['f_close', 'Abschluss der Frostkrone'], ['f_sands', 'Ende der Wüste'], ['u_close', 'Abschluss der Unterstadt'], ['m_close', 'Schlussbild im Morgen'], ...LATE_FILMS.map((f) => [f, `Zwischenfilm ${f}`] as const)].map(([value, text]) => ({ value: value!, label: text! }));
  /** Eigene Effekte des Projekts; sie ändern sich, während der Editor läuft */ const ownFx = (): Choice[] => (effectsView.now?.list() ?? []).map((e) => ({ value: e.id, label: e.name }));
  const cache = new Map<ListId, Choice[]>(), make = (id: ListId): Choice[] => { switch (id) { case 'enemies': return named(r.Enemies.all()); case 'elites': return named(r.EliteMods.all()); case 'statuses': return named(r.Statuses.all()); case 'abilities': return named(r.Abilities.all()); case 'regions': return [{ value: 'hub', label: 'Zuflucht' }, ...named(r.Regions.all())]; case 'elements': return ELEMENTS.map((e) => ({ value: e, label: ELEMENT[e] ?? e })); case 'resources': return RESOURCE_IDS.map((e) => ({ value: e, label: RESOURCE[e] ?? label(e) })); case 'rarities': return Object.entries(RARITY).map(([value, text]) => ({ value, label: text })); case 'sounds': return plain(Object.keys(MANIFEST.sfx)); case 'music': return plain(Object.keys(MANIFEST.music)); case 'fx': return plain(recipeIds()); case 'films': return FILMS; case 'speakers': return NPCS.map((n) => ({ value: n.id, label: n.name })); default: return []; } };
  const listen = () => { debug.watch = ear || stops.size ? { before(script, t: Task) { if (!stops.has(`${script}/${t.n}`)) return false; kit.clock.paused = true; ear?.({ kind: 'halt', script, node: t.n }); return true; }, passed(script, wire) { ear?.({ kind: 'wire', script, wire }); }, fault(script, node, text) { ear?.({ kind: 'fault', script, node, text }); } } : null; };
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
    down(p: ViewPointer) { if (!grabbed || !p.ground) return false; if (grabbed.place) { hold = { id: null, x: p.ground.x, z: p.ground.z }; grabbed.place(hold.x, hold.z, 0, false, 0); return true; } const q = at(p); if (!q) return false; hold = { id: q.id, x: p.ground.x, z: p.ground.z }; grabbed.pick(q.id); return true; },
    move(p: ViewPointer, dragging: boolean) { if (!dragging || !hold || !p.ground || !grabbed) return; if (hold.id) grabbed.move(hold.id, p.ground.x, p.ground.z, false); else grabbed.place?.(hold.x, hold.z, Math.hypot(p.ground.x - hold.x, p.ground.z - hold.z), false, turn(hold, p.ground)); },
    up(p: ViewPointer) { const o = hold; hold = null; if (!o || !grabbed) return; if (o.id) { if (p.ground && Math.hypot(p.ground.x - o.x, p.ground.z - o.z) > 0.1) grabbed.move(o.id, p.ground.x, p.ground.z, true); } else grabbed.place?.(o.x, o.z, p.ground ? Math.hypot(p.ground.x - o.x, p.ground.z - o.z) : 0, true, p.ground ? turn(o, p.ground) : 0); }, cancel() { hold = null; },
  };
  const cm = (v: number) => Math.round(v * 100) / 100, LOOK = new Map(GATE_LOOKS);
  const FIXED: Record<string, string> = { '': 'niemand', trigger: 'Auslöser', players: 'alle Spieler', companions: 'Begleiter', enemies: 'alle Gegner', boss: 'der Boss', near_enemy: 'nächster Gegner', near_player: 'nächster anderer Spieler', near_gate: 'nächstes Tor', near_thing: 'nächstes Objekt', start: 'Startplatz', arena: 'Bossarena', goal: 'Ziel des Wegweisers' };
  return {
    nodes, groups: GROUPS, gateLooks: GATE_LOOKS, switchLooks: SWITCH_LOOKS, stops,
    list(id) { let l = cache.get(id); if (!l) cache.set(id, (l = make(id))); return id === 'fx' ? [...ownFx(), ...l] : l; }, check: (s, sections) => checkLinks(s, r).concat(checkForeign(s, sections)).concat(s.nodes.flatMap((n): NodeFinding[] => { const d = NODES.get(n.type); return (d?.in ?? []).flatMap((p): NodeFinding[] => { const v = n.values?.[p.id] ?? p.value, show = p.list === 'fx' || p.list === 'films'; return show && v && !(p.list === 'films' && String(v).startsWith('x_')) && !s.wires.some((w) => w.b === n.id && w.bp === p.id) && !(p.list === 'fx' ? [...ownFx(), ...make('fx')] : make(p.list!)).some((c) => c.value === v) ? [{ level: 'error', node: n.id, text: `${d!.title}, ${p.label}: „${v}“ gibt es nicht.` }] : []; }); })),
    listen(fn) { ear = fn; listen(); },
    status(s) { const w = kit.world, here = !!w && applies(s, w), st = w && here ? stateOf(w).state[s.id] : undefined; return { here, running: !!st, dead: st?.dead ?? null, at: st?.halt ? st.stack[st.stack.length - 1]?.n ?? null : null, waiting: st ? st.later.length + st.jobs.length : 0, vars: Object.fromEntries(s.vars.map((v) => { const x = st?.vars[v.name] ?? v.value; return [v.name, Array.isArray(x) ? x.map((q) => (w ? nameOfRef(w, q) : q)).join(', ') || 'niemand' : typeof x === 'boolean' ? (x ? 'ja' : 'nein') : String(x)]; })) }; },
    peek: (s, n) => (kit.world ? peek(kit.world, s, n) : null), step: (s) => { listen(); const next = stepScript(must(s), s)?.n ?? null; deliver(); return next; }, resume: (s) => { if (kit.world) { resumeScript(kit.world, s); deliver(); } kit.clock.paused = !!kit.world && !!stateOf(kit.world).state[s.id]?.halt; },
    fire(s, n) { const w = must(s), p = w.players[0]; fire(w, s, n, p ? `a:${p.id}` : ''); }, restart: (s) => forget(must(s), s.id),
    show(s, c) { shown = s; chosen = c; drawn = ''; draw(); }, grab(g) { grabbed = g; const l = kit.view.tools, i = l.indexOf(tool); if (g && i < 0) l.unshift(tool); else if (!g && i >= 0) l.splice(i, 1); hold = null; listen(); },
    here() { const w = kit.world, p = w?.players[0]; return w ? { x: cm(p?.x ?? w.map.spawn.x), z: cm(p?.z ?? w.map.spawn.z), facing: p?.facing ?? 0, region: w.map.regionId, quest: w.state.spec.quest?.id, seed: w.state.spec.seed, start: { x: w.map.spawn.x, z: w.map.spawn.z }, arena: w.map.arena } : null; },
    scene: () => (kit.world ? stageOf(kit.world.map).things.map((t) => ({ value: `scene:${t.ref}`, kind: t.kind, label: t.name || `${MADE[t.kind].title} bei ${Math.round(t.at[0])} | ${Math.round(t.at[2])}`, note: MADE[t.kind].title })).sort((a, b) => a.label.localeCompare(b.label, 'de')) : []),
    literal(ref) { const [kind, id] = ref.split(':'), w = kit.world; if (!w) return null; const own = this.scene().find((x) => x.value === `scene:${ref.slice(ref.indexOf('made:'))}`); if (ref.includes('made:') && own) return own; if (kind === 'actor') { const a = w.actor(Number(id)); return !a ? null : a.kind === 'player' ? { value: 'players', label: FIXED.players! } : a.kind === 'enemy' ? { value: `enemy:${a.defId}`, label: a.name } : { value: 'companions', label: FIXED.companions! }; } if (kind === 'thing') { const t = w.state.interactables.find((i) => i.id === Number(id)); return t ? { value: `thing:${t.kind}@${cm(t.x)},${cm(t.z)}`, label: t.prompt || t.kind } : null; } return null; },
    nameOf(text) { if (text in FIXED) return FIXED[text]!; const [head, rest = ''] = text.split(/[:@](.*)/s); if (head === 'scene') return this.scene().find((x) => x.value === text)?.label ?? 'Objekt einer anderen Karte'; if (head === 'enemy') return `alle: ${r.Enemies.find(rest)?.name ?? rest}`; if (head === 'thing') { const [k, p] = rest.split('@'), [x, z] = (p ?? '').split(',').map(Number); const t = kit.world?.state.interactables.find((i) => i.kind === k && Math.hypot(i.x - x!, i.z - z!) < 1); return t?.prompt || label(k!); } if (head === 'gate') return `Tor bei ${rest.split(',').map((v) => Math.round(Number(v))).join(' | ')}`; return text; },
    gates: () => (kit.world?.state.gates ?? []).filter((g) => g.look !== 'hidden' && /* Tore von Skripten stehen schon unter ihren Orten */ !Object.values(stateOf(kit.world!).made).includes(g.id)).map((g) => ({ value: `gate@${cm(g.x)},${cm(g.z)}`, label: `${LOOK.get(g.look) ?? 'Tor'} bei ${Math.round(g.x)} | ${Math.round(g.z)}` })), things: () => (kit.world?.state.interactables ?? []).filter((i) => i.prompt && i.data.event !== 'skript').map((i) => ({ value: `thing:${i.kind}@${cm(i.x)},${cm(i.z)}`, label: i.prompt })),
  };
};
