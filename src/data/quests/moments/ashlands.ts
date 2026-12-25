/** Höhepunkte der Aufträge in den Aschelanden. Die Liste steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Element, PropKind } from '../../../contracts/ids';
import type { Actor, Interactable } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { dropForAll } from '../../../sim/world/api';
import { endRoom, markRooms, markThing, questOf } from '../../../sim/world/quests';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { REGION_RESOURCE } from '../../../contracts/ids';
import { fx } from '../../events/kit';

interface Climax { /** gleich nachdem das `done`-te Ziel (ab 1) erledigt ist */ mark?(w: World, done: number, m: Record<string, any>): void; /** jeder Takt; `t` = Sekunden seit dem letzten erledigten Ziel */ update?(w: World, dt: number, t: number, m: Record<string, any>): void }
/** Eigene Merker liegen in `own`: So stören sie die Felder des Moduls nicht. */
const addClimax = (quest: string, c: Climax) => { const own = (m: MomentMem) => (m.own ??= {}) as Record<string, any>; addMoment(quest, { mark(w, _n, m) { m.since = m.t; c.mark?.(w, questOf(w).done, own(m)); }, always(w, dt, m) { c.update?.(w, dt, m.t - (m.since ?? 0), own(m)); } }); };

const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: { x: number; z: number }, power = 0.6) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
/** Ding ohne Aufgabe, das leuchtet */
const show = (w: World, look: PropKind, x: number, z: number, scale = 1): Interactable => w.addInteractable({ kind: 'beat', x, z, rot: 0, radius: 0.4, state: 1, prompt: '', hold: 0, roomId: -1, data: { look, goal: true, ...(scale !== 1 ? { scale } : null) } });
const foes = (w: World, at: { x: number; z: number }, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
/** trifft alle Gegner im Raum; Benannte verlieren nur wenig */
const crush = (w: World, at: { x: number; z: number }, r: number, share: number, element: Element) => { for (const e of foes(w, at, r)) w.damage(null, e, { amount: e.stats.maxHp * (e.mem.named ? 0.04 : share), flat: true, element, heavy: true }); };
/** Einmal je Lauf */
const once = (m: Record<string, any>, key: string, fn: () => void) => { if (!m[key]) { m[key] = true; fn(); } };
/** letzte Welle im Raum des letzten Ziels */
const lastWave = (w: World) => { const r = markRooms(w).at(-1); return r ? (w.mem.fights ?? []).find((f: { roomId: number; done: boolean; wave: number; waves: unknown[] }) => f.roomId === r.id && !f.done && f.wave >= f.waves.length && f.waves.length > 1) : undefined; };

/** Eine Reihe von Effekten den Hauptweg entlang, von Strecke `from` bis `to`, `v` Meter je Sekunde */
function sweep(w: World, m: Record<string, any>, key: string, dt: number, o: { from: number; to: number; v: number; gap: number; fx: string; element: Element; r?: number; each?(x: number, z: number, k: number): void }) {
  const l = laneOf(w); if (!l) return; const s = (m[key] ??= { s: o.from, k: 0 }), dir = Math.sign(o.to - o.from) || 1; if ((o.to - s.s) * dir <= 0) return; s.s += dir * o.v * dt;
  while ((s.s - (o.from + dir * s.k * o.gap)) * dir >= 0 && (o.to - (o.from + dir * s.k * o.gap)) * dir >= 0) { const p = along(l, o.from + dir * s.k * o.gap); fx(w, p, o.fx, o.element, o.r ?? 2); o.each?.(p.x, p.z, s.k); s.k++; }
}
/** Lichter gehen am Weg nach vorn an, immer ein Stück vor den Helden, höchstens `max` */
function lights(w: World, m: Record<string, any>, look: PropKind, max: number, o: { gap?: number; scale?: number; element?: Element } = {}) {
  const l = laneOf(w), gap = o.gap ?? 9; if (!l) return; const p = w.players.find((a) => w.isAlive(a) && !a.mem.absent); if (!p) return; m.from ??= nearestOn(l, p); const here = nearestOn(l, p, m.from, l.length); m.lit ??= 0;
  while (m.lit < max && m.from + (m.lit + 1) * gap < Math.min(l.length - 2, here + 22)) {
    const s = m.from + ++m.lit * gap, a = along(l, s), b = along(l, s + 0.8), d = dist(a.x, a.z, b.x, b.z) || 1, side = m.lit % 2 ? 2.4 : -2.4, q = w.freeSpot(a.x + ((b.z - a.z) / d) * side, a.z - ((b.x - a.x) / d) * side, 0.4, a);
    show(w, look, q.x, q.z, o.scale); fx(w, q, 'ember_ring', o.element ?? 'fire', 1.6);
  }
}
const lit = (look: PropKind, max: number, o?: Parameters<typeof lights>[4]) => (w: World, _dt: number, _t: number, m: Record<string, any>) => { const q = questOf(w); if (q.done >= q.need) lights(w, m, look, max, o); };

// ------------------------------------------------------------ Geschichte
addClimax('ash_couriers', { mark(w, n) { if (n < 3) return; const e = endRoom(w); shake(w, e, 0.8); fx(w, e, 'gate_slam', 'physical', 6); } });
addClimax('ash_sled', { update: lit('lantern', 5) });
addClimax('ash_smith', { update(w, dt, _t, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null; if (!a || a.dead) return;
  once(m, 'hot', () => { a.stats.power *= 1.1; fx(w, a, 'forge_slam', 'fire', 5); shake(w, a); say(w, 'Er taucht seinen Hammer in die Esse. Jetzt glüht er!', 'bad'); }); if ((m.t = (m.t ?? 0) - dt) <= 0) { m.t = 1.1; fx(w, a, 'forge_strike', 'fire', 1.6); }
} });
addClimax('ash_links', { update(w, dt, _t, m) { const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need) return; sweep(w, m, 'chain', dt, { from: 4, to: l.length - 14, v: 9, gap: 8, fx: 'chain_break', element: 'fire', r: 3.4 }); } });
addClimax('ash_fires', { update(w, dt, t, m) { const l = laneOf(w), n = questOf(w).done; if (!l || !n || t > 12) return; sweep(w, m, `ring${n}`, dt, { from: l.stops[n - 1] ?? 0, to: l.stops[n] ?? l.length, v: 12, gap: 7, fx: 'bowl_out', element: 'physical', r: 3 }); } });
/** Drei Tore, drei Bilder: Was dort zu sehen ist, sagt eine Zeile */
const GATES: Record<string, string> = {
  'Das Tor der Sonne': 'Auf dem Tor ist ein Bild: Karhaz hält Linn an der Hand, und die Sonne scheint.', 'Das Tor der Kette': 'Das zweite Bild: Linn liegt im Schnee. Dahinter schmieden Leute eine riesige Kette.', 'Das Tor der Asche': 'Das dritte Bild: Karhaz zieht die Sonne an der Kette herunter, und das Land verbrennt.',
};
addClimax('ash_karhaz', { update(w, _dt, _t, m) { const r = w.map.rooms.find((o) => o.id === w.mem.here), text = r && GATES[r.name]; if (r && text) once(m, r.name, () => say(w, text, 'info')); } });

// ------------------------------------------------------------ Freie Aufträge
addClimax('ash_wells', { update(w, dt, _t, m) { const l = laneOf(w); if (!l || !questOf(w).complete) return; once(m, 'jet', () => { const i = markThing(w, 2) ?? endRoom(w); fx(w, i, 'flood_burst', 'ice', 6); shake(w, i); }); sweep(w, m, 'water', dt, { from: l.length, to: 6, v: 14, gap: 6, fx: 'flood_burst', element: 'ice', r: 2.2 }); } });
addClimax('ash_glass', { update(w, _dt, _t, m) { if (lastWave(w)) once(m, 'wall', () => { const r = markRooms(w).at(-1)!; crush(w, r, r.r + 3, 0.4, 'physical'); for (const d of [-4, 0, 4]) fx(w, { x: r.x + d, z: r.z - d }, 'mirror_burst', 'arcane', 4); shake(w, r, 0.9); say(w, 'Die Glaswand zerspringt und trifft die Verlorenen!'); }); } });
addClimax('ash_signal', { update(w, dt, _t, m) {
  const h = w.mem.hold as { wave: number; won: boolean } | undefined, l = laneOf(w); if (!l || !h || h.wave < 5) return;
  const kin = (m.kin ??= [0, 1, 2, 3].map((k) => { const p = along(l, l.length - 46 - k * 1.6); return w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: 0, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'woodcutter', n: k } }).id; })) as number[];
  once(m, 'seen', () => say(w, 'Da unten kommen Leute den Hang herauf! Haltet noch ein bisschen durch.', 'good')); m.s = Math.min(h.won ? l.length - 5 : l.length - 17, (m.s ?? l.length - 46) + dt * (h.won ? 4 : 1.2));
  kin.forEach((id, k) => { const i = w.state.interactables.find((o) => o.id === id); if (!i) return; const p = along(l, m.s - k * 1.6), n = along(l, m.s - k * 1.6 + 0.6); i.rot = exact.atan2(n.x - p.x, n.z - p.z) || i.rot; i.x = p.x; i.z = p.z; if (h.won && m.s >= l.length - 5) i.state = 1; });
} });
addClimax('ash_pay', { mark(w, n) { if (n === 3) say(w, 'Die Lore hat die Sperre durchbrochen. Der Weg zur Endstation ist frei!', 'good'); } });
addClimax('ash_glaziers', { update: lit('glass_orbs', 5, { gap: 10 }) });
addClimax('ash_siblings', { update(w, dt, _t, m) { const q = questOf(w); if (q.done < q.need) return; const e = endRoom(w); once(m, 'smoke', () => say(w, 'Aus dem alten Schornstein steigt Rauch. Dort steht das Wohnhaus!', 'good')); if ((m.t = (m.t ?? 0) - dt) <= 0) { m.t = 2.4; fx(w, { x: e.x - 6, z: e.z - 6 }, 'kettle_smoke', 'physical', 5); } } });
addClimax('ash_blessing', { update: lit('candles', 9, { gap: 6, scale: 1.5, element: 'spirit' }) });
addClimax('ash_dark', { mark(w, n) { const c = { x: w.map.w / 2, z: w.map.h / 2 }; fx(w, c, 'dawn_burst', 'fire', 8 + n * 4); shake(w, c, 0.4); say(w, n < 3 ? 'Unten im Schlund wird es heller.' : 'Aus dem Schlund scheint Licht!', 'good'); } });
addClimax('ash_arsenal', { update(w, _dt, _t, m) { const q = questOf(w); if (q.done < q.need) return; once(m, 'fists', () => say(w, 'Ohne Schwerter schlagen die Soldaten viel schwächer zu. Lauft!', 'good')); for (const e of w.state.actors) if (e.team === 'foes' && !e.dead && !e.mem.fists) { e.mem.fists = true; e.stats.power *= 0.6; } } });
addClimax('ash_vents', { mark(w, n) { if (n < 3) return; const l = laneOf(w), at = l ? along(l, (l.stops[3]! + l.length) / 2) : endRoom(w); fx(w, at, 'wall_crumble', 'physical', 7); shake(w, at, 1); } });
addClimax('ash_urns', { update: lit('candles', 8, { gap: 7, scale: 1.6, element: 'spirit' }) });
addClimax('ash_tusk', { mark(w, n) { if (n !== 2) return; const r = markRooms(w)[1]!; shake(w, r, 1); fx(w, r, 'wall_crash', 'physical', 6); say(w, 'Rostzahn ist durch die Mauer gerannt. Jetzt ist der Weg zu seinem Bau offen!', 'good'); } });
addClimax('ash_caller', { update(w, _dt, _t, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null; if (!a || a.dead) return;
  once(m, 'smoke', () => { m.ids = [-1, 1].map((k) => { const p = w.freeSpot(a.x + k * 5, a.z + 2, 0.6), e = w.spawnEnemy('ash_shaman', p.x, p.z, { level: w.mem.level as number, look: 'emerge', roomId: markRooms(w)[2]!.id }); e.name = 'Rauchbild'; e.scale = a.scale; e.stats.maxHp = e.hp = 1; e.stats.power *= 0.15; fx(w, p, 'mist_step', 'fire', 2.4); return e.id; }); say(w, 'Drei Glutrufer! Zwei davon sind nur Rauch und platzen beim ersten Treffer.', 'bad'); });
} });
addClimax('ash_giant', { update(w, _dt, _t, m) { if (!(w.mem.hunt as { slain?: boolean } | undefined)?.slain && !questOf(w).complete) return; once(m, 'ore', () => { const r = markRooms(w).at(-1)!, res = REGION_RESOURCE[w.state.spec.regionId as 'ashlands']; fx(w, r, 'dirt_burst', 'physical', 6); shake(w, r, 1); dropForAll(w, res, 6, r.x, r.z); say(w, 'Der Riese zerbricht. Er war voller Erz!', 'good'); }); } });
addClimax('ash_hammer', { update(w, _dt, _t, m) { if (lastWave(w)) once(m, 'ring', () => { const r = markRooms(w).at(-1)!, i = markThing(w, 2) ?? r; fx(w, i, 'anvil_strike', 'physical', 8); shake(w, i, 0.8); for (const e of foes(w, r, r.r + 3)) w.status(e, 'stun', e.elite?.length ? 1.5 : 3); say(w, 'Der Hammer klingt auf dem Amboss, und alle Gegner taumeln!', 'good'); }); } });
addClimax('cit_beast', { mark(w, n) { if (n !== 2) return; const r = markRooms(w).at(-1)!; shake(w, r, 0.7); fx(w, r, 'howl', 'fire', 6); say(w, 'Sie flieht in den Schädel des Urtiers. Dort kommt sie nicht mehr weg!', 'good'); } });
addClimax('cit_coal', { update(w, _dt, _t, m) { if (lastWave(w)) once(m, 'tower', () => { const r = markRooms(w).at(-1)!; crush(w, r, r.r + 3, 0.4, 'fire'); for (const d of [-3.5, 0, 3.5]) fx(w, { x: r.x + d, z: r.z - d }, 'coal_spill', 'fire', 4); shake(w, r, 1); say(w, 'Der Kohleturm kippt auf die Verlorenen!'); }); } });

// ------------------------------------------------------------ Lazarett, Theater, Weinkeller, Irrgarten, Sternwarte, Salzsee, Ziegelei
/** im Raum hinter dem letzten Ziel läuft die letzte Welle oder schon die `from`-te */
const lastStand = (w: World, from = Infinity) => { const e = endRoom(w); return (w.mem.fights ?? []).some((f: { roomId: number; done: boolean; wave: number; waves: unknown[] }) => f.roomId === e.id && !f.done && f.wave >= Math.min(from, f.waves.length) && f.waves.length > 1); };
const plain = (a: Actor) => !a.elite.length && !a.boss && !a.midboss && !a.mem.named;
/** Hält Gegner fest: Gewöhnliche ganz, Starke nur halb so lange */
const bind = (w: World, l: Actor[], status: 'root' | 'stun', sec: number) => { for (const e of l) { w.status(e, status, plain(e) ? sec : sec / 2); w.status(e, 'vulnerable', plain(e) ? sec : sec / 2); } };
/** Beim ersten Betreten dieses Raums eine Zeile zu dem, was man dort sieht */
const sight = (w: World, m: Record<string, any>, room: string, text: string) => { if (!m.sight && w.map.rooms.find((r) => r.id === w.mem.here)?.name === room) { m.sight = true; say(w, text, 'info'); } };
const leader = (w: World) => w.players.find((p) => w.isAlive(p) && !p.mem.absent);

addClimax('ash_bandages', { update(w, _dt, _t, m) { if (lastWave(w)) once(m, 'tent', () => {
  const r = markRooms(w).at(-1)!, l = foes(w, r, r.r + 3); say(w, 'Die große Zeltplane reißt los und fällt auf die Verlorenen. Schlagt auf die Beulen!'); shake(w, r, 0.8); for (const d of [-4, 0, 4]) fx(w, { x: r.x + d, z: r.z - d }, 'wall_crumble', 'physical', 4); crush(w, r, r.r + 3, 0.3, 'physical'); bind(w, l.filter((e) => !e.dead), 'stun', 5);
}); } });
/** Lacht er, ist er schnell; weint er, ist er langsam und verwundbar. Sein Name sagt, welche Maske er trägt. */
const MASK = 7;
addClimax('ash_jester', { update(w, dt, _t, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null; if (!a || a.dead) return; if ((m.left = (m.left ?? 0) - dt) > 0) return; m.left = MASK; m.sad = m.sad === undefined ? false : !m.sad;
  a.name = m.sad ? 'Der weinende Hofnarr' : 'Der lachende Hofnarr'; fx(w, a, 'mist_step', m.sad ? 'ice' : 'fire', 2.4); w.status(a, m.sad ? 'slow' : 'haste', MASK); if (m.sad) w.status(a, 'vulnerable', MASK);
  once(m, m.sad ? 'cry' : 'laugh', () => say(w, m.sad ? 'Jetzt trägt er die weinende Maske. Schlagt zu, solange er langsam und verwundbar ist!' : 'Er setzt die lachende Maske auf und wird schneller. Haltet Abstand!', m.sad ? 'good' : 'bad'));
  w.emit({ type: 'bark', actorId: a.id, text: m.sad ? 'Keiner lacht mehr über mich.' : 'Applaus! Ich will Applaus!', tone: m.sad ? 'sad' : 'laugh' });
} });
/** Betrunkene Verlorene torkeln zum Nächsten und treffen, wer neben ihnen steht */
const TIPSY = 11, REEL = 0.9;
addClimax('ash_cellar', { update(w, dt, _t, m) {
  if (lastStand(w, 2)) once(m, 'burst', () => { const e = endRoom(w), i = w.map.props.filter((p) => p.kind === 'cask').sort((p, q) => dist(p.x, p.z, e.x, e.z) - dist(q.x, q.z, e.x, e.z))[0] ?? e; m.drunk = TIPSY; m.reel = 0; fx(w, i, 'flood_burst', 'fire', 6); fx(w, e, 'flood_burst', 'fire', 5); shake(w, i, 0.9); say(w, 'Ein Riesenfass platzt! Die Verlorenen sind betrunken und schlagen aufeinander ein.'); });
  if (!(m.drunk > 0)) return; m.drunk -= dt; if ((m.reel -= dt) > 0) return; m.reel = REEL; const e = endRoom(w), l = foes(w, e, e.r + 4);
  for (const a of l) {
    if (a.dead) continue; w.status(a, 'slow', REEL + 0.2); const b = l.filter((o) => o !== a && !o.dead).sort((o, q) => dist(o.x, o.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0]; if (!b) continue;
    // sie torkeln aufeinander zu
    w.push(a, exact.atan2(b.x - a.x, b.z - a.z) + w.rng.range(-0.6, 0.6), plain(a) ? 1.6 : 0.5); if (dist(b.x, b.z, a.x, a.z) > 3.4) continue; w.damage(null, b, { amount: b.stats.maxHp * (plain(b) ? 0.1 : 0.03), flat: true, element: 'physical', secondary: true }); fx(w, b, 'slam', 'physical', 1.2);
  }
} });
addClimax('ash_treasure', { update(w, dt, _t, m) {
  const q = questOf(w), c = w.actor(w.mem.escort?.id ?? 0); if (q.done < q.need || q.complete || !c || c.dead) return; const l = foes(w, c, 9); if (l.length < 2 || (m.near = (m.near ?? 0) + dt) < 1.5) return;
  once(m, 'coins', () => { say(w, 'Corvin wirft mit Blechmünzen, und die Verlorenen bücken sich danach!', 'good'); w.emit({ type: 'bark', actorId: c.id, text: 'Gold! Echtes Gold! Hebt es auf!', voice: 'corvin', tone: 'laugh' }); for (const e of l) fx(w, e, 'ember_ring', 'fire', 1.6); bind(w, l, 'stun', 5); });
} });
/** Ab der vierten Welle fällt alle paar Schritte eine Sternschnuppe auf einen Angreifer */
addClimax('ash_telescope', { update(w, dt, _t, m) {
  sight(w, m, 'Der Aussichtsplatz', 'Oben auf dem Berg seht ihr schon das große Fernrohr. Ohne Linsen ist es nur ein langes Rohr.');
  const h = w.mem.hold as { wave: number; won: boolean } | undefined; if (!h || h.won || h.wave < 4) return; const r = markRooms(w).at(-1)!; once(m, 'sky', () => say(w, 'Die Aschewolken reißen auf, und man sieht Sterne! Sternschnuppen fallen auf die Angreifer.', 'good'));
  if ((m.next = (m.next ?? 1.5) - dt) > 0) return; m.next = 1.5; const l = foes(w, r, r.r + 5); if (!l.length) return; const e = w.rng.pick(l);
  w.spawnZone({ look: 'meteor', element: 'arcane', team: 'heroes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: 2.4 }, arm: 0.8, life: 0.1, tags: ['star'], mem: { onArm: (w2: World, z: { x: number; z: number }) => crush(w2, z, 2.6, 0.24, 'arcane') } });
} });
addClimax('ash_salt', { update(w, _dt, _t, m) { if (lastStand(w)) once(m, 'crust', () => {
  const r = endRoom(w), l = foes(w, r, r.r + 4); say(w, 'Die Salzkruste bricht! Die Wachen stecken bis zum Bauch fest.'); shake(w, r, 0.9); for (const e of l) { fx(w, e, 'ice_break', 'ice', 1.8); w.spawnZone({ look: 'cold_spring', element: 'ice', team: 'heroes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: 1.5 }, arm: 0, life: 7, tags: ['crust'], mem: {} }); } crush(w, r, r.r + 4, 0.2, 'physical'); bind(w, l.filter((e) => !e.dead), 'root', 7);
}); } });
/** Regen: Hinter den Helden wird der Lehm weich, und wer ihnen folgt, kommt kaum noch vom Fleck */
addClimax('ash_bricks', { update(w, dt, _t, m) {
  sight(w, m, 'Der Formplatz', 'Auf den Tischen trocknen frische Ziegel. Sie sind noch so weich, dass ein Regen sie wieder zu Schlamm machen würde.');
  if (w.mem.chase === undefined || questOf(w).complete) return; const p = leader(w); if (!p) return; once(m, 'rain', () => say(w, 'Es regnet, und die frischen Ziegel werden zu Schlamm. Eure Verfolger bleiben darin stecken!', 'good'));
  if ((m.drop = (m.drop ?? 0) - dt) <= 0) { m.drop = 0.16; fx(w, { x: p.x + w.rng.range(-11, 11), z: p.z + w.rng.range(-11, 11) }, 'splash', 'ice', 0.7); }
  if ((m.mud = (m.mud ?? 0) - dt) <= 0) { m.mud = 0.8; w.spawnZone({ look: 'mud_flat', element: 'physical', team: 'heroes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 2.4 }, arm: 0, life: 9, tags: ['mud'], mem: {} }); }
  for (const z of w.state.zones) if (z.tags.includes('mud') && z.life - z.t < 8.4) for (const e of foes(w, z, 2.4)) if (!w.has(e, 'root')) { w.status(e, 'root', plain(e) ? 0.9 : 0.3); w.status(e, 'wet', 3); }
} });
/** Der Aschesturm kommt in Böen über die Mauer. Er wirft nur um, wer die Helden angreift: Sie wissen von der Karawane, wann man sich duckt. */
addClimax('ash_caravan', { update(w, dt, _t, m) {
  sight(w, m, 'Der Brunnenhof', 'Im Sand sind Hufspuren. Die Esel sind bis hierher gekommen und dann wieder umgekehrt.');
  const p = leader(w), r = p && w.map.rooms.find((o) => dist(o.x, o.z, p.x, p.z) < o.r + 2); if (!p || !r || !questOf(w).done || !(w.mem.dark as { busy?: boolean } | undefined)?.busy) return; if ((m.gust = (m.gust ?? 2.5) - dt) > 0) return; m.gust = 8;
  once(m, 'storm', () => say(w, 'Ein Aschesturm fegt über die Mauer und wirft eure Gegner um! Duckt euch.', 'good')); const dir = w.rng.range(0, Math.PI * 2), sx = exact.sin(dir), sz = exact.cos(dir); shake(w, r, 0.6);
  for (let i = -2; i <= 2; i++) fx(w, { x: r.x + sx * i * 4, z: r.z + sz * i * 4 }, 'dirt_burst', 'physical', 3.4);
  const l = foes(w, r, r.r + 4); for (const e of l) { w.push(e, dir, plain(e) ? 5 : 1.4); w.status(e, 'dazzled', 4); } crush(w, r, r.r + 4, 0.14, 'physical'); bind(w, l.filter((e) => !e.dead), 'stun', 1.6);
} });
