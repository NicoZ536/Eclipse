/** Höhepunkte der jüngeren Aufträge von Valtheris: je Auftrag einer, den es nur dort gibt. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { StatusApply } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import { bark } from '../../../sim/ai/kit';
import { solidAt } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { endRoom, markRooms, questOf, tell } from '../../../sim/world/quests';
import { beatAt } from '../../../sim/world/quests/beats';
import { along, laneOf } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';

type At = { x: number; z: number };
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
const foes = (w: World, at: At, r: number): Actor[] => w.query(at.x, at.z, r, (a) => a.team === 'foes' && !a.dead);
const once = (m: MomentMem, key: string): boolean => !m[key] && (m[key] = true);
/** wahr, sooft ein Zeitraum voll ist; der erste kommt nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap): boolean => { m[key] ??= first; if ((m[key] -= dt) > 0) return false; m[key] = gap; return true; };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const fx = (w: World, at: At, name: string, element: Element, r: number) => w.emit({ type: 'fx', fx: name, x: at.x, z: at.z, r, element });
/** Steht die letzte Welle dieses Raums schon da? */
const lastWave = (w: World, roomId: number): boolean => { const f = fightIn(w, roomId); return !!f && f.active && f.wave >= f.waves.length - 1 && !f.waiting.length && f.ids.filter((i) => { const a = w.actor(i); return !!a && !a.dead; }).length > 1; };
const tough = (a: Actor) => !!a.boss || !!a.midboss || !!a.mem.named;
/** Trifft Gegner mit einem Anteil ihres höchsten Lebens, Starke nur zu einem Bruchteil */
const hurt = (w: World, a: Actor, k: number, element: Element) => { w.damage(null, a, { amount: a.stats.maxHp * k * (tough(a) ? 0.12 : a.elite.length ? 0.4 : 1), flat: true, element, canCrit: false, secondary: true }); };
/** Fläche, die nur Gegner trifft */
const splash = (w: World, q: At, look: string, element: Element, r: number, hit: number, status: StatusApply[], push = 0) => { const p = up(w)[0]; if (p) w.spawnZone({ look, element, team: 'heroes', ownerId: p.id, x: q.x, z: q.z, shape: { k: 'circle', r }, arm: 0.6, life: 0.6, mem: { spec: { amount: hit, element, status, knockback: push, canCrit: false, secondary: true } } }); };
/** Etwas rollt oder strömt quer über `at` hinweg; `on` geschieht jedem Gegner im Weg genau einmal */
function sweep(w: World, at: At & { r: number }, dir: number, look: string, element: Element, speed: number, on: (w: World, a: Actor) => void) {
  const sx = exact.sin(dir), sz = exact.cos(dir), seen = new Set<number>();
  w.spawnZone({ look, element, team: 'heroes', ownerId: 0, x: at.x - sx * (at.r + 2), z: at.z - sz * (at.r + 2), rot: dir, shape: { k: 'rect', l: 2.4, w: at.r * 1.7 }, arm: 0.8, life: (2 * at.r + 4) / speed, mem: { onTick: (v: World, z: Zone, dt: number) => {
    z.x += sx * speed * dt; z.z += sz * speed * dt;
    for (const a of foes(v, at, at.r + 4)) { const ahead = (a.x - z.x) * sx + (a.z - z.z) * sz, off = Math.abs((a.x - z.x) * sz - (a.z - z.z) * sx); if (seen.has(a.id) || ahead < -1.4 || ahead > 1.8 || off > at.r * 0.85) continue; seen.add(a.id); on(v, a); }
  } } });
}

/** Mitten im letzten Kampf fällt der Vorhang, und der Schauspieler kann nicht anders: Er verbeugt sich. */
addMoment('valtheris_theatre', { tick(w, _dt, m) {
  const a = w.actor(w.state.run.bossId ?? 0), r = markRooms(w).at(-1)!; if (!a || a.dead || w.mem.hunt?.at !== 2) return;
  if (once(m, 'hello')) bark(w, a, 'Willkommen zum dritten Akt! Heute sterbt ihr, und zwar laut und deutlich, bitte!', 0, undefined, 'threat');
  if (a.hp > a.stats.maxHp * 0.18 || !once(m, 'curtain')) return;
  tell(w, 'Der Vorhang fällt zu früh! Er verbeugt sich vor dem Publikum. Jetzt!', 'good'); bark(w, a, 'Danke! Danke! Ihr wart ein wunderbares Publikum!', 0, undefined, 'triumph'); fx(w, a, 'cloth_slam', 'shadow', 5); w.spawnZone({ look: 'shade_cloth', element: 'shadow', team: 'heroes', ownerId: 0, x: a.x, z: a.z, shape: { k: 'circle', r: 4.5 }, arm: 0, life: 4.5, mem: {} }); shake(w, r, 0.7); a.action = null; w.status(a, 'stun', 4.5); w.status(a, 'vulnerable', 7);
  for (const e of foes(w, r, r.r + 3)) if (e !== a) w.status(e, 'stun', 3); // sein Gefolge klatscht
} });
/** Beim letzten Überfall fallen die nassen Druckbögen von den Leinen und wickeln die Verlorenen ein. */
addMoment('valtheris_printers', { tick(w, dt, m) {
  const a = w.actor(w.mem.escort?.id); if (!w.mem.escort?.ambush || !a || a.dead) return; m.wait = (m.wait ?? 0) + dt; const near = foes(w, a, 10); if (m.wait < 1.5 || !near.length || !once(m, 'sheets')) return;
  tell(w, 'Riesige nasse Druckbögen fallen von den Leinen und wickeln die Verlorenen ein!', 'good'); shake(w, a, 0.6); bark(w, a, 'Das schöne Papier!', 0, 'ysolde', 'surprised');
  for (const e of near.slice(0, 6)) { splash(w, e, 'falling_cloth', 'physical', 2.2, 1.6, [{ id: 'vulnerable', dur: 6 }]); w.status(e, 'root', 5); }
} });
/** Das Riesenfass platzt. Der Wein wirft die Angreifer um, und danach torkeln sie. */
addMoment('valtheris_wine', { tick(w, dt, m) {
  const r = endRoom(w); if (!w.mem.salvage?.last || !fightIn(w, r.id)) return;
  if (!m.burst) { if (!lastWave(w, r.id)) return; m.burst = true; const from = { x: r.x - 6, z: r.z - 7 }; tell(w, 'Das Riesenfass ist geplatzt! Der Wein reißt die Angreifer um, und jetzt torkeln sie.', 'good'); shake(w, r, 0.9); fx(w, from, 'break_crate', 'physical', 5); sweep(w, r, angleTo(from.x, from.z, r.x, r.z), 'tidal_wave', 'shadow', 9, (v, b) => { hurt(v, b, 0.4, 'physical'); if (!b.dead) v.status(b, 'stun', 1.5); }); return; }
  if (every(m, 'sway', dt, 2.2, 3)) for (const b of foes(w, r, r.r + 3)) if (!tough(b) && w.rng.chance(0.4)) { w.status(b, 'stun', 0.8); w.push(b, w.rng.range(0, TAU), 1.6); } else w.status(b, 'slow', 2.4);
} });

/** Eine Seifenkiste fällt in den Waschzuber. Der ganze Hof schäumt, und wer angreift, rutscht aus und schlittert davon. */
addMoment('valtheris_soap', { tick(w, dt, m) {
  const r = endRoom(w); if (!w.mem.salvage?.last || !fightIn(w, r.id)?.active) return;
  if (once(m, 'told')) { tell(w, 'Eine Kiste Seife ist in den Waschzuber gefallen! Der Hof schäumt, und die Angreifer rutschen aus.', 'good'); fx(w, r, 'water_burst', 'ice', 6); shake(w, r, 0.5); }
  if (every(m, 'foam', dt, 5, 0)) for (let i = 0; i < 3; i++) { const a = w.rng.range(0, TAU), d = w.rng.range(2, r.r - 3); w.spawnZone({ look: 'cold_spring', element: 'ice', team: 'heroes', ownerId: 0, x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d, shape: { k: 'circle', r: 2.6 }, arm: 0, life: 6, tags: ['foam'], mem: {} }); }
  if (every(m, 'slip', dt, 0.9)) for (const z of w.state.zones) if (z.tags.includes('foam')) for (const b of foes(w, z, 2.6)) { fx(w, b, 'splash', 'ice', 1); hurt(w, b, 0.08, 'physical'); if (b.dead) continue; w.push(b, w.rng.range(0, TAU), tough(b) ? 1 : 3.4); if (!tough(b)) w.status(b, 'stun', 0.8); }
} });

// ------------------------------------------------------------ Vierzig Leute gehen durch das Tor
/** So viele sind nach jeder Welle in Sicherheit */ const SAFE = [7, 13, 20, 27, 33, 40] as const, WORD = ['Sieben', 'Dreizehn', 'Zwanzig', 'Siebenundzwanzig', 'Dreiunddreißig', 'Alle vierzig'];
/** Mit jeder Welle kommt eine Gruppe durch das offene Tor und läuft am Torwerk vorbei nach hinten in den Zwinger. */
addMoment('valtheris_gate', { always(w, dt, m) {
  const h = w.mem.hold as { lit?: boolean; wave: number; won: boolean } | undefined, l = laneOf(w); if (!l || !h?.lit) return; const r = markRooms(w).at(-1)!, gate = w.freeSpot(r.x - r.r * 0.72, r.z, 0.5);
  const folk = (m.folk ??= []) as { id: number; at: number; k: number }[], join = l.length - 9, far = join - 26, way = (s: number): At => { const j = along(l, join), first = dist(gate.x, gate.z, j.x, j.z); return s < first ? { x: gate.x + ((j.x - gate.x) * s) / first, z: gate.z + ((j.z - gate.z) * s) / first } : along(l, join - (s - first)); }, full = dist(gate.x, gate.z, along(l, join).x, along(l, join).z) + join - far;
  m.sent ??= h.wave - 1; // nach einem Umzug: Wer schon durch ist, kommt nicht noch einmal
  if (h.wave > m.sent && m.sent < SAFE.length && every(m, 'next', dt, 4, 1.5)) { const k = m.sent++; fx(w, gate, 'gate_slam', 'physical', 2.4); for (let n = 0; n < 3; n++) folk.push({ k, at: -n * 1.7, id: w.addInteractable({ kind: 'npc', x: gate.x, z: gate.z, rot: Math.PI / 2, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'woodcutter', n } }).id }); }
  for (const f of [...folk]) {
    const i = w.state.interactables.find((o) => o.id === f.id); f.at += dt * 3.4; if (i && f.at < full) { const p = way(Math.max(0, f.at)), q = way(Math.max(0, f.at) + 0.5); if (f.at > 0) i.rot = exact.atan2(q.x - p.x, q.z - p.z); i.x = p.x; i.z = p.z; continue; }
    folk.splice(folk.indexOf(f), 1); w.state.interactables = w.state.interactables.filter((o) => o.id !== f.id); if (!folk.some((o) => o.k === f.k)) tell(w, f.k === SAFE.length - 1 ? 'Alle vierzig Leute sind durch das Tor!' : `${WORD[f.k]} Leute sind schon durch das Tor.`, 'good');
  }
} });
/** Jeder geschlossene Riss gibt einem Wasserspeier sein Wasser zurück. Er spuckt es auf alles, was die Helden angreift. */
addMoment('valtheris_aqueduct', {
  mark(w, n) { const g = questOf(w).marks[n]!; fx(w, g, 'water_burst', 'ice', 5); shake(w, g, 0.4); tell(w, n ? 'Noch ein Wasserspeier läuft. Jetzt spucken sie gemeinsam auf die Verlorenen!' : 'Das Wasser läuft wieder! Der erste Wasserspeier spuckt es auf eure Gegner.', 'good'); },
  tick(w, dt, m) { const n = questOf(w).done, p = up(w)[0]; if (!n || !p) return; const l = foes(w, p, 13).filter((a) => a.mem.alert); if (!l.length || !every(m, 'spit', dt, 5.5 - n, 1)) return; for (let k = 0; k < n; k++) { const a = l[Math.min(l.length - 1, k * 2)]!; splash(w, a, 'geyser', 'ice', 2.4, 1.3, [{ id: 'slow', dur: 3 }], 2.5); } },
});
/** In der letzten Kiste waren auch Brummkreisel. Drei Riesen davon tanzen durch das Lager und werfen die Verlorenen um. */
addMoment('valtheris_toys', { always(w, dt, m) {
  const r = markRooms(w).at(-1)!, tops = () => (m.tops ?? []).map((id: number) => w.state.interactables.find((i) => i.id === id)).filter((i: Interactable | undefined): i is Interactable => !!i);
  if (!m.tops) { if (w.mem.lastTrace === undefined || !lastWave(w, r.id)) return; m.spin = 0; m.hit = {}; m.tops = [0, 1, 2].map((k) => w.addInteractable({ kind: 'beat', x: r.x, z: r.z, rot: k, radius: 0.4, state: 1, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'top', k, look: 'urn', scale: 1.7 } }).id); tell(w, 'Drei Riesenkreisel brummen durch das Lager und werfen die Verlorenen um!', 'good'); shake(w, r, 0.5); }
  if (m.spin > 16) return; m.spin += dt; const done = m.spin > 16;
  for (const i of tops()) {
    if (done) { fx(w, i, 'break_crate', 'physical', 1.4); w.state.interactables = w.state.interactables.filter((o) => o !== i); continue; }
    const k = i.data.k as number, a = m.spin * (1.1 + k * 0.25) + (k * TAU) / 3, d = r.r * (0.45 + 0.22 * exact.sin(m.spin * 0.9 + k * 2)), x = r.x + exact.sin(a) * d, z = r.z + exact.cos(a) * d; i.rot += dt * 14; if (!solidAt(w.map, x, z)) { i.x = x; i.z = z; }
    for (const e of foes(w, i, 1.9)) { if ((m.hit[e.id] ?? -9) > m.spin - 1.2) continue; m.hit[e.id] = m.spin; hurt(w, e, 0.14, 'physical'); fx(w, i, 'break_crate', 'physical', 0.8); if (!e.dead && !tough(e)) { w.push(e, angleTo(i.x, i.z, e.x, e.z), 3); w.status(e, 'stun', 0.7); } }
  }
} });

// ------------------------------------------------------------ Der tote Richter
const CHARGES = ['Anklagepunkt eins: Ihr habt die Tür eingetreten, ohne zu klopfen!', 'Anklagepunkt zwei: Ihr seid im Wartesaal gerannt!', 'Anklagepunkt drei: Ihr habt zwei Schuldbücher zerstört. Auf dem dritten sitze ich!', 'Anklagepunkt vier: Euer Anwalt ist seit hundert Jahren tot!', 'Anklagepunkt fünf: Ihr hört mir nicht zu!'];
/** Der Richter liest die Anklage vor, der Anwalt ruft „Einspruch!“, und der Richter verliert den Faden. Auf der Flucht halten die Freigesprochenen die Verfolger fest. */
addMoment('valtheris_court', { tick(w, dt, m) {
  const b = beatAt(w, 2), judge = b?.phase === 'run' && b.mem.go ? w.actor(b.mem.id) : null, lawyer = w.actor(beatAt(w, 1)?.mem.id ?? 0);
  if (judge && !judge.dead) {
    if (m.object !== undefined && (m.object -= dt) <= 0) { m.object = undefined; const by = lawyer && !lawyer.dead ? lawyer : null; if (by) { bark(w, by, 'Einspruch!', 0, 'lost_soul', 'triumph'); fx(w, by, 'shrine_bless', 'spirit', 3); w.status(judge, 'stun', 1.8); w.status(judge, 'vulnerable', 4); fx(w, judge, 'shield_break', 'spirit', 1.6); if (once(m, 'told')) tell(w, 'Der tote Anwalt ruft „Einspruch!“, und der Richter verliert den Faden. Schlagt zu!', 'good'); } }
    if (every(m, 'read', dt, 11, 2.5)) { const n = (m.n = (m.n ?? -1) + 1); if (n < CHARGES.length) bark(w, judge, CHARGES[n]!, 0, undefined, 'angry'); m.object = 3; }
  }
  if (w.mem.chase === undefined) return; const p = up(w)[0]; if (!p) return;
  if (once(m, 'free')) { tell(w, 'Die freigesprochenen Seelen halten eure Verfolger an den Füßen fest. Lauft!', 'good'); fx(w, markRooms(w).at(-1)!, 'soul_rise', 'spirit', 6); }
  if (every(m, 'hold', dt, 2.4, 1)) for (const a of foes(w, p, 12).slice(0, 2)) splash(w, a, 'snare', 'spirit', 2.4, 0.8, [{ id: 'root', dur: 2.4 }]);
} });
