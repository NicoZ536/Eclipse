/** Höhepunkte der Zitadelle: zu jedem Auftrag einer. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { StatusApply } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, MapRoom, Shape, Zone } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { solidAt } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { stalk } from '../../events/kit';
import { fightIn, healOrb } from '../../../sim/world/api';
import { inRoom } from '../../../sim/world/encounters';
import { endRoom, markRooms, questOf, tell } from '../../../sim/world/quests';
import { laneOf } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';

export const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
export const foes = (w: World, x: number, z: number, r: number): Actor[] => w.query(x, z, r, (a) => a.team === 'foes' && !a.dead);
export const boss = (w: World): Actor | null => { const a = w.actor(w.state.run.bossId ?? 0); return a && !a.dead ? a : null; };
/** Steht ein Held im letzten Raum? */
export const atEnd = (w: World) => up(w).some((p) => inRoom(endRoom(w), p, -1));
export interface Blow { x: number; z: number; shape: Shape; look: string; element?: Element; arm?: number; rot?: number; /** Schaden als Vielfaches der Kraft */ hit?: number; life?: number; every?: number; status?: StatusApply[]; push?: number }
/** Hilft den Helden: trifft nur Gegner, die Kraft kommt vom ersten Helden. */
export function aid(w: World, o: Blow): Zone | null {
  const p = up(w)[0]; if (!p) return null; const spec = o.hit || o.status ? { amount: o.hit ?? 0.01, element: o.element ?? 'fire', heavy: (o.hit ?? 0) > 1, knockback: o.push, status: o.status, canCrit: false, secondary: true } : undefined;
  return w.spawnZone({ look: o.look, element: o.element ?? 'fire', team: 'heroes', ownerId: p.id, x: o.x, z: o.z, rot: o.rot ?? 0, shape: o.shape, arm: o.arm ?? 0, life: o.life ?? 0.35, mem: { ...(spec ? { spec } : {}), ...(o.every ? { every: o.every } : {}) } });
}
/** Trifft beide Seiten: Wer die Fläche sieht, geht heraus und lockt Gegner hinein. Den Helden kostet sie einen festen Teil des Lebens. */
function crash(w: World, o: Blow & { hit: number }) {
  aid(w, o); w.spawnZone({ look: o.look, element: o.element ?? 'physical', team: 'foes', ownerId: 0, x: o.x, z: o.z, rot: o.rot ?? 0, shape: o.shape, arm: o.arm ?? 1, life: 0.35, mem: { onArm(v: World, z: Zone) { for (const p of up(v)) if (z.shape.k === 'circle' && dist(p.x, p.z, z.x, z.z) < z.shape.r + p.radius) v.damage(null, p, { amount: p.stats.maxHp * 0.16, flat: true, element: z.element, x: z.x, z: z.z, unblockable: true, secondary: true, canCrit: false }); } } });
}
/** Lichtfleck, in dem Verbündete sich erholen */
export const glow = (w: World, x: number, z: number, r: number, life: number, look = 'sun_patch', heal = 0.02) => { const p = up(w)[0]; if (p) w.spawnZone({ look, element: 'spirit', team: 'heroes', ownerId: p.id, x, z, shape: { k: 'circle', r }, life, mem: { allies: (v: World, _z: Zone, a: Actor, dt: number) => { if (heal && a.hp < a.stats.maxHp) v.heal(null, a, a.stats.maxHp * heal * dt); } } }); };
export const ringOut = (w: World, x: number, z: number, look: string, element: Element, n: number, step: number, gap: number, o: Partial<Blow> = {}) => { for (let i = 0; i < n; i++) aid(w, { x, z, shape: { k: 'ring', inner: i * step, r: (i + 1) * step }, look, element, arm: 0.35 + i * gap, ...o }); };
export const shake = (w: World, x: number, z: number, power = 0.6) => w.emit({ type: 'shake', x, z, power });
export const fx = (w: World, fx: string, x: number, z: number, r: number, element: Element) => w.emit({ type: 'fx', fx, x, z, r, element });
/** wahr, sooft ein Zeitraum voll ist; der erste kommt nach `first` */
export const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap): boolean => { m[key] ??= first; if ((m[key] -= dt) > 0) return false; m[key] = gap; return true; };
export const once = (m: MomentMem, key: string): boolean => !m[key] && (m[key] = true);
export const goal = (w: World, n: number) => questOf(w).marks[n]!;
export const mid = (w: World, n: number): MapRoom => markRooms(w)[n]!;

/** Wer eine ruhige Station verlässt, wird unterwegs einmal angefallen: So liegen nie mehr als vierzig Meter ohne Ereignis dazwischen. */
function waylay(w: World, m: MomentMem, room: string, text: string) {
  const r = w.map.rooms.find((o) => o.name === room); if (!r || m.laid) return; if (!m.been) { m.been = up(w).some((p) => inRoom(r, p, -2)); return; }
  const p = up(w)[0]; if (!p || up(w).some((o) => inRoom(r, o, 3)) || foes(w, p.x, p.z, 16).some((a) => a.mem.alert)) return; m.laid = true; stalk(w, p, 'shadeling', 2 + w.players.length, 7); tell(w, text, 'bad');
}

// ------------------------------------------------------------ Geschichte
/** Mit jeder zweiten Welle geht das Tor ein Stück weiter auf, und ein Strahl Sonnenlicht fegt durch den Hof. */
addMoment('cit_gate', {
  tick(w, _dt, m) {
    waylay(w, m, 'Wachhof', 'Hinter euch kommen Schattlinge aus dem Wachhof!'); const h = w.mem.hold as { lit?: boolean; wave?: number } | undefined, r = mid(w, 2); if (!h?.lit || !h.wave || h.wave % 2 || m.beam === h.wave) return; m.beam = h.wave;
    const n = h.wave / 2; tell(w, n === 1 ? 'Das Tor steht einen Spalt offen. Die Splitter leuchten auf!' : n === 2 ? 'Das Tor ist halb offen, und ihr Licht wird stärker!' : 'Nur noch ein Stück! Das Licht der Splitter verbrennt sie!', 'good'); shake(w, r.x, r.z - 11, 0.5);
    for (let i = -n; i <= n; i++) aid(w, { x: r.x, z: r.z - 11.5, rot: i * 0.3, shape: { k: 'rect', l: 25, w: 2.6 }, look: 'prism_ray', arm: 1 + (i + n) * 0.22, hit: 2.6, status: [{ id: 'dazzled', dur: 5 }] });
  },
});
/** Schlägt Ysolde das Dienstbuch auf, leuchtet das Sonnenmosaik unter der Kuppel und hält die Verlorenen auf Abstand. */
addMoment('cit_diary', {
  mark(w, n) { if (n !== 2) return; const r = mid(w, 2); tell(w, 'Das Dienstbuch leuchtet, und die Sonne im Boden leuchtet mit!', 'good'); glow(w, r.x, r.z, 6.4, 25, 'sun_patch', 0.04); ringOut(w, r.x, r.z, 'sound_ring', 'spirit', 5, 2.8, 0.14, { push: 4, status: [{ id: 'stun', dur: 2.5 }] }); },
});
/** Im letzten Kampf reißt der Kettenmeister an der Sonnenkette. Glieder stürzen herab, auch auf ihn. */
addMoment('cit_master', {
  tick(w, dt, m) {
    const a = boss(w), r = mid(w, 2); if (!a || !inRoom(r, a)) return; if (once(m, 'told')) tell(w, 'Er reißt an der Sonnenkette! Lockt ihn unter die Glieder!', 'bad'); if (!every(m, 'fall', dt, 8, 4)) return;
    for (const p of up(w)) crash(w, { x: p.x, z: p.z, shape: { k: 'circle', r: 2.6 }, look: 'chain_link', element: 'physical', arm: 1.5, hit: 4, status: [{ id: 'vulnerable', dur: 4 }] }); shake(w, r.x, r.z, 0.3);
  },
});
/** Stehen alle Winden still, rasselt die große Kette durch den Schacht, und der ganze Turm bebt. */
addMoment('cit_tower', {
  mark(w, n) { if (n < 2) { const g = goal(w, n); shake(w, g.x, g.z, 0.4); fx(w, 'chain_break', g.x, g.z, 3, 'physical'); } },
  tick(w, _dt, m) {
    const q = questOf(w), e = endRoom(w); if (q.done < q.need || !up(w).some((p) => inRoom(e, p, 3)) || !once(m, 'fell')) return;
    tell(w, 'Die Sonnenkette ist locker! Sie rasselt durch den ganzen Turm!', 'good'); shake(w, e.x, e.z, 1); ringOut(w, e.x, e.z, 'ring_blow', 'physical', 5, 3, 0.2, { hit: 2, push: 3, status: [{ id: 'stun', dur: 3 }] });
  },
});
/** Der letzte Anker reißt sich los: Hinter den Helden schlagen Trümmer ein und treffen, wer sie verfolgt. */
addMoment('cit_anchors', {
  mark(w, n) { const g = goal(w, n); fx(w, 'chain_break', g.x, g.z, 4, 'physical'); if (n === 2) tell(w, 'Der Anker reißt sich los! Bleibt nicht stehen!', 'bad'); },
  tick(w, dt, m) {
    const q = questOf(w); if (q.done < q.need || !every(m, 'fall', dt, 1.3, 0.6)) return; const p = up(w)[0]; if (!p) return; const e = endRoom(w), a = exact.atan2(p.x - e.x, p.z - e.z), d = w.rng.range(5, 9), x = p.x + exact.sin(a) * d + w.rng.range(-2.5, 2.5), z = p.z + exact.cos(a) * d + w.rng.range(-2.5, 2.5);
    if (!solidAt(w.map, x, z)) aid(w, { x, z, shape: { k: 'circle', r: 2.8 }, look: 'anchor_fall', element: 'physical', arm: 0.8, hit: 4.5, push: 2 }); shake(w, x, z, 0.35);
  },
});
/** Auf dem Weg leuchtet an jeder Station ein Splitter auf. Mit allen vieren im Rücken betreten die Helden das Auge. */
const VOICES = ['„Bruder, hörst du das? Schritte!“', '„Siehst du das Leuchten? Das sind die Splitter. Alle vier!“', '„Kommt näher. Aber passt auf, die Kette zwingt uns zu kämpfen.“', '„Wir halten uns zurück, so lange wir können.“'];
addMoment('cit_heart', {
  tick(w, _dt, m) {
    waylay(w, m, 'Letzte Rast vor dem Herzen', 'Schattlinge! Sie wollen euch nicht zum Herzen lassen.');
    const b = w.map.rooms.find((r) => r.type === 'boss')!, on: Record<number, true> = (m.on ??= {});
    for (const r of w.map.rooms) { const n = Object.keys(on).length; if (r === b || on[r.id] || r.type === 'start' || n >= 4 || !up(w).some((p) => inRoom(r, p, -2)) || fightIn(w, r.id)) continue; on[r.id] = true; tell(w, VOICES[n], 'good'); glow(w, r.x, r.z, 4.4, 600, 'signal_light', 0.05); healOrb(w, r.x, r.z + 2, 0.25); ringOut(w, r.x, r.z, 'sound_ring', 'spirit', 3, 3, 0.2); }
    if (Object.keys(on).length > 3 && up(w).some((p) => inRoom(b, p, -1)) && once(m, 'four')) { tell(w, 'Alle vier Splitter leuchten. Die Sonne steht euch bei!', 'good'); for (const p of up(w)) { w.status(p, 'fortify', 12); w.status(p, 'empower', 30); fx(w, 'shrine_bless', p.x, p.z, 3, 'spirit'); } }
  },
});

// ------------------------------------------------------------ Freie Aufträge
/** Aus jedem verladenen Fass fallen ein paar Samen, und im Schein der Laterne am Karren gehen sie sofort auf. */
addMoment('cit_seeds', { mark(w, n) { const g = goal(w, n); if (!n) tell(w, 'Ein paar Samen sind herausgefallen und gehen sofort auf. Ruht euch kurz darin aus!', 'good'); glow(w, g.x, g.z, 3.6, 22, 'sun_patch', 0.05); fx(w, 'shrine_bless', g.x, g.z, 3.6, 'spirit'); } });
/** Jeder Hieb versetzt die Kette in Schwingung: Drei Wellen laufen durch das Glied und werfen die Gegner um. */
addMoment('cit_iron', { mark(w, n) { const r = mid(w, n); tell(w, n ? 'Die Kette schwingt wieder!' : 'Die ganze Kette schwingt! Das wirft die Gegner um.', 'good'); for (let i = 0; i < 3; i++) ringOut(w, r.x, r.z, 'ring_blow', 'physical', 4, 4, 0.16, { hit: 0.7, status: [{ id: 'stun', dur: 1.2 }] }); shake(w, r.x, r.z, 0.8); } });
/** Die große Uhr läuft wieder an. Bei jedem Schlag bleibt für die Gegner die Zeit stehen. */
addMoment('cit_clocks', {
  tick(w, dt, m) { const r = endRoom(w); if (questOf(w).done < questOf(w).need || !fightIn(w, r.id)) return; if (once(m, 'told')) tell(w, 'Die große Uhr läuft wieder! Wenn sie schlägt, bleiben die Gegner stehen.', 'good'); if (!every(m, 'toll', dt, 12, 3)) return; aid(w, { x: r.x, z: r.z, shape: { k: 'circle', r: r.r + 6 }, look: 'bell_toll', element: 'arcane', status: [{ id: 'stun', dur: 3 }] }); fx(w, 'bell_ring', r.x, r.z - 10, 8, 'physical'); shake(w, r.x, r.z, 0.4); },
});
/** Alle drei Boten rufen ihre Nachricht zugleich: „Die Sonne kommt zurück!“ So laut, dass es die Wachen umwirft. */
addMoment('cit_heralds', {
  tick(w, dt, m) {
    const q = questOf(w), e = endRoom(w); if (q.done < q.need || !atEnd(w) || !foes(w, e.x, e.z, e.r + 4).length || !every(m, 'cry', dt, 9, 1.5)) return; const p = up(w)[0]; if (!p) return;
    if (once(m, 'told')) tell(w, '„Auf zur Sonne!“, rufen alle drei Boten zugleich.', 'good'); for (let i = 0; i < 3; i++) aid(w, { x: p.x, z: p.z, shape: { k: 'ring', inner: i * 3, r: i * 3 + 3 }, look: 'sound_ring', element: 'physical', arm: 0.2 + i * 0.18, hit: 0.5, push: 4, status: [{ id: 'stun', dur: 1 }] });
  },
});
/** Mit jedem befreiten Musikanten kommt ein Instrument dazu: erst schneller laufen, dann heilen, zuletzt müssen die Verlorenen tanzen. */
const TUNES = ['Der Trommler schlägt den Takt. Ihr seid schneller auf den Beinen!', 'Die Flöte spielt mit. Ihr erholt euch beim Zuhören.', 'Die Geige auch! Jetzt können die Verlorenen nicht anders und müssen tanzen.'];
addMoment('cit_band', {
  mark(w) { const n = questOf(w).done; tell(w, TUNES[n - 1], 'good'); },
  tick(w, dt, m) {
    const n = questOf(w).done; if (!n || !every(m, 'beat', dt, 3, 0.5)) return; for (const p of up(w)) { w.status(p, 'haste', 3.4); if (n > 1) w.heal(null, p, p.stats.maxHp * 0.012); }
    if (n < 3 || !every(m, 'dance', 3, 12, 3)) return; const p = up(w)[0]!; if (p && foes(w, p.x, p.z, 11).length) aid(w, { x: p.x, z: p.z, shape: { k: 'circle', r: 11 }, look: 'bell_toll', element: 'spirit', status: [{ id: 'stun', dur: 2.6 }] });
  },
});
/** Das Tal antwortet: Mit jeder Welle geht unten ein weiteres Feuer an, und den Angreifern sinkt der Mut. */
const VALLEY = [[20, 104], [46, 112], [76, 100], [112, 24], [140, 98], [156, 84]] as const;
addMoment('cit_beacon', {
  tick(w, _dt, m) {
    const h = w.mem.hold as { lit?: boolean; wave?: number } | undefined, r = mid(w, 2); if (!h?.lit || !h.wave || h.wave < 2 || m.fires === h.wave) return; m.fires = h.wave; const n = h.wave - 2, [x, z] = VALLEY[n] ?? VALLEY[0];
    w.spawnZone({ look: 'signal_light', element: 'fire', team: 'heroes', ownerId: 0, x, z, shape: { k: 'circle', r: 3 }, life: 1e5 }); tell(w, n ? `Unten im Tal brennen jetzt ${['', 'zwei', 'drei', 'vier', 'fünf'][n]} Feuer!` : 'Unten im Tal zündet jemand ein Feuer an. Sie haben euch gesehen!', 'good');
    for (const a of foes(w, r.x, r.z, r.r + 10)) w.status(a, 'weaken', 10);
  },
});
/** Am letzten Riss geht alles Licht aus. Nur drei Kerzeninseln bleiben, und nur dort ist man stark. */
addMoment('cit_dark', {
  tick(w, dt, m) {
    const r = mid(w, 2); if (questOf(w).marks[2]!.done || !fightIn(w, r.id)) { if (m.lights) { w.state.zones = w.state.zones.filter((z) => !(m.lights as number[]).includes(z.id)); m.lights = undefined; } return; }
    w.state.mood.eclipse = 1; if (!m.lights) { tell(w, 'Das letzte Licht geht aus! Kämpft bei den Kerzen, dort seid ihr stärker.', 'bad'); m.lights = [0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.5, p = w.freeSpot(r.x + exact.sin(a) * 6.4, r.z + exact.cos(a) * 6.4, 0.6, r); return w.spawnZone({ look: 'lone_light', element: 'spirit', team: 'heroes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 3 }, life: 1e5 }).id; }); }
    if (!every(m, 'beat', dt, 0.5)) return; for (const id of m.lights as number[]) { const z = w.state.zones.find((o) => o.id === id); if (z) for (const p of up(w)) if (dist(p.x, p.z, z.x, z.z) < 3.2) { w.status(p, 'empower', 1); w.status(p, 'fortify', 1); w.heal(null, p, p.stats.maxHp * 0.012); } }
  },
});
/** Zerspringt ein Kristall, schießt das verschluckte Licht heraus und springt von Kristall zu Kristall. */
addMoment('cit_crystals', {
  mark(w, n) {
    const g = goal(w, n), near = w.map.props.filter((p) => /^crystal_/.test(p.kind) && p.scale > 0.8 && dist(p.x, p.z, g.x, g.z) < 20); let at: { x: number; z: number } = g; tell(w, n ? 'Wieder springt das Licht durch den Raum!' : 'Das verschluckte Licht schießt heraus und springt von Kristall zu Kristall!', 'good');
    for (let i = 0; i < 4 + n * 2 && near.length; i++) { near.sort((a, b) => dist(b.x, b.z, at.x, at.z) - dist(a.x, a.z, at.x, at.z)); const to = near.splice(i % 2 ? near.length - 1 : 0, 1)[0]!; aid(w, { x: at.x, z: at.z, rot: exact.atan2(to.x - at.x, to.z - at.z), shape: { k: 'rect', l: dist(to.x, to.z, at.x, at.z), w: 1.6 }, look: 'prism_ray', element: 'arcane', arm: 0.25 + i * 0.18, hit: 2.4, status: [{ id: 'dazzled', dur: 4 }] }); at = to; }
  },
});
/** Ist der letzte Krug zerschlagen, kocht der große Kessel über. Das Gift läuft hinter den Helden her und trifft ihre Verfolger. */
addMoment('cit_poison', {
  mark(w, n) { const g = goal(w, n); aid(w, { x: g.x, z: g.z, shape: { k: 'circle', r: 4 }, look: 'smoke_fill', element: 'poison', life: 5, every: 1, hit: 0.4, status: [{ id: 'poison', dur: 4 }] }); if (n === 2) { tell(w, 'Der große Kessel kocht über! Das Gift läuft hinter euch her!', 'bad'); shake(w, g.x, g.z, 0.7); } },
  tick(w, dt, m) { const q = questOf(w), l = laneOf(w); if (q.done < q.need || !l || !every(m, 'flow', dt, 1.1, 0.5)) return; m.s = Math.min(l.length - 9, (m.s ?? l.stops[3]! - 4) + 3); const i = l.far.findIndex((v) => v >= m.s), p = l.pts[Math.max(0, i)]!; aid(w, { x: p.x, z: p.z, shape: { k: 'circle', r: 3.6 }, look: 'smoke_fill', element: 'poison', life: 8, every: 1, hit: 0.5, status: [{ id: 'poison', dur: 4 }, { id: 'slow', dur: 1.5, value: 0.35 }] }); },
});
/** Mit jedem gefallenen Altar läutet die Kapellenglocke von selbst, und die Akolythen bringen kein Wort mehr heraus. */
addMoment('cit_altars', { mark(w, n, m) { const r = mid(w, n); tell(w, ['Die Glocke läutet von selbst. Die Akolythen bringen kein Wort mehr heraus!', 'Wieder läutet die Glocke, und das Gebet verstummt!', 'Die Glocke hört nicht mehr auf zu läuten. Hier betet niemand mehr!'][n], 'good'); fx(w, 'bell_ring', r.x, r.z, 9, 'spirit'); m.hush = w.state.time + 14 + n * 4; }, tick(w, dt, m) { const p = up(w)[0]; if (!p || w.state.time > (m.hush ?? 0) || !every(m, 'still', dt, 1, 0)) return; for (const a of foes(w, p.x, p.z, 26)) { w.status(a, 'silence', 1.4); w.status(a, 'weaken', 1.4); } } });
/** Auf der Tribüne sitzen Verlorene und feuern an, wer gewinnt: Bei jedem Viertel, das der Ritter verliert, werfen sie etwas in die Bahn. */
addMoment('cit_knight', {
  tick(w, _dt, m) { const a = boss(w), r = mid(w, 2); if (!a || !inRoom(r, a)) return; const k = Math.floor((1 - a.hp / a.stats.maxHp) * 8); if (once(m, 'told')) { tell(w, 'Auf der Tribüne sitzen Verlorene und schauen zu!', 'info'); m.k = k; } if (k <= m.k) return; m.k = k; if (once(m, 'cheer')) tell(w, 'Sie jubeln euch zu und werfen Seelenlichter in die Bahn!', 'good'); for (const x of [-5, 5]) healOrb(w, r.x + x, r.z - 6, 0.12); for (const p of up(w)) w.status(p, 'empower', 6); fx(w, 'warding_banner', r.x, r.z - 10, 4, 'spirit'); },
});
/** Dem Prediger gehen die Worte aus: Seine Zuhörer schlafen mitten im Kampf ein. */
addMoment('cit_preacher', {
  tick(w, dt, m) { const a = boss(w), r = mid(w, 2); if (!a || !inRoom(r, a) || !every(m, 'yawn', dt, 11, 5)) return; const l = foes(w, r.x, r.z, r.r + 4).filter((e) => e !== a); if (!l.length) return; if (once(m, 'told')) tell(w, 'Seine Predigt ist so lang, dass die Zuhörer einschlafen!', 'good'); for (const e of l) { w.status(e, 'stun', 4.5); fx(w, 'summon_fade', e.x, e.z, 1.2, 'spirit'); } },
});
/** Drei Laternen stehen auf dem Dach. In ihrem Licht hat der Schleicher keinen Schatten, in dem er sich verstecken kann. */
addMoment('cit_prowler', {
  tick(w, dt, m) {
    waylay(w, m, 'Dachgarten', 'Der Schleicher schickt euch Schattlinge entgegen!');
    const a = boss(w), r = mid(w, 2); if (!a || !inRoom(r, a)) return;
    if (once(m, 'lit')) { tell(w, 'Corvins Laternen brennen noch! Lockt den Schleicher in ihr Licht.', 'good'); m.at = [0, 1, 2].map((i) => { const t = (i / 3) * TAU + 0.9, p = w.freeSpot(r.x + exact.sin(t) * 7, r.z + exact.cos(t) * 7, 0.6, r); w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 3.2 }, life: 1e5 }); return p; }); }
    if (every(m, 'beat', dt, 0.4) && (m.at as { x: number; z: number }[]).some((p) => dist(p.x, p.z, a.x, a.z) < 3.4)) { w.clearStatus(a, 'invisible'); w.status(a, 'vulnerable', 1.2); w.status(a, 'dazzled', 1.2); }
  },
});
/** Brennt eine Laterne, läuft das Licht von selbst den Gang entlang, eine Laterne nach der anderen bis zum nächsten Ziel. */
addMoment('cit_lanterns', {
  mark(w, n, m) { (m.run ??= []).push({ s: null, n }); if (n === 2) { const g = goal(w, 2); glow(w, g.x, g.z, 4.6, 180, 'lamp_light', 0.05); tell(w, 'Bleibt im Schein der Laterne, dort erholt ihr euch!', 'good'); } },
  tick(w, dt, m) {
    const l = laneOf(w); if (!l || !m.run?.length || !every(m, 'step', dt, 0.45, 0)) return; const r = m.run[0] as { s: number | null; n: number }; r.s ??= l.stops[r.n + 1]!; const end = l.stops[r.n + 2] ?? l.length; r.s += 4.5; if (r.s > end) { m.run.shift(); return; }
    const p = l.pts[Math.max(0, l.far.findIndex((v) => v >= r.s!))]!; glow(w, p.x, p.z, 2.6, 60, 'lamp_light', 0.03); aid(w, { x: p.x, z: p.z, shape: { k: 'circle', r: 3 }, look: 'sound_ring', element: 'spirit', status: [{ id: 'dazzled', dur: 4 }] });
  },
});
