/** Der Hohle Hirsch: Geweih, Hufe und Sturmläufe. Der Nebel nimmt ihm die Gestalt, die Dornen am Ende das Maß. */
import { halt } from '../enemies/abilities';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, hypot } from '../../core/math';
import { promised, shapeHits } from '../../sim/combat/actions';
import { area, callMinions, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { bossDef, heavy } from './kit';

export const THORNS = 'thorns';
/** Reichweite des Arenarands; in Phase 3 schließt sich davor der Dornenring (mem.rim, gesetzt vom Bosshirn). */
const edge = (w: World, a: Actor) => { const c = w.map.arena ?? { x: a.mem.homeX as number, z: a.mem.homeZ as number, r: 13 }; return { x: c.x, z: c.z, r: (a.mem.rim as number | undefined) ?? c.r }; };
const slow = [{ id: 'slow' as const, dur: 0.8 }];

/** Hinter dem Hirsch bricht Gestrüpp auf. Es braucht seine Zeit zum Blühen, danach verfängt sich auch er darin. */
function layThorns(w: World, a: Actor, dir: number) {
  const old = w.state.zones.filter((z) => z.ownerId === a.id && z.tags.includes(THORNS)); if (old.length >= 21) wither(old[0]!);
  area(w, a, { x: a.x - Math.sin(dir) * 1.5, z: a.z - Math.cos(dir) * 1.5, rot: dir, shape: { k: 'rect', l: 3, w: 1.8 }, look: 'thorn_trail', element: 'poison', arm: 3.2, life: 14, every: 0.7, dmg: 0.32, status: slow, tags: [THORNS] });
}
export const wither = (z: Zone) => { z.mem = {}; z.t = z.arm + z.life; };

/** So weit reicht ein Lauf über die Laufstrecke hinaus; die angekündigte Bahn schließt es ein. */
const SNOUT = 2.3;
interface RushOpts { dmg: number; width: number; knockback: number; /** am Rand im Nebel verschwinden statt anzuprallen */ fade?: boolean; /** Dornenspur hinterlassen */ sow?: boolean }
/**
 * Sturmlauf: jeder Held in der Bahn wird einmal getroffen. Endet am Rand, an Hindernissen oder in den eigenen reifen Dornen;
 * mem.crash ('wall' | 'thorns') meldet dem Bosshirn den Sturz, mem.rush.hits die getroffenen Spieler (auch durch Schilde hindurch).
 */
const rush = (o: RushOpts): NonNullable<AbilityDef['onTick']> => ({ w, a, def, aim }, t, dt) => {
  const m = a.mem, fx = Math.sin(aim), fz = Math.cos(aim), ripe = (z: Zone) => z.ownerId === a.id && z.t >= z.arm && z.tags.includes(THORNS);
  if (m.rush?.seq !== a.anim.seq) m.rush = { seq: a.anim.seq, seen: [], hits: 0, x: a.x, z: a.z, still: 0, way: 0, run: 0, skip: w.state.zones.filter((z) => ripe(z) && shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius)).map((z) => z.id) };
  const r = m.rush, step = hypot(a.x - r.x, a.z - r.z), c = edge(w, a), px = a.x + fx * a.radius, pz = a.z + fz * a.radius; r.x = a.x; r.z = a.z; r.run += step;
  for (const b of w.enemiesOf(a, a.x + fx * a.radius * 0.6, a.z + fz * a.radius * 0.6, o.width)) {
    // Auch abgedrängt trifft er nur, wer in der angekündigten Bahn steht.
    if (r.seen.includes(b.id) || !promised(a, def, aim, b)) continue; r.seen.push(b.id);
    const shield = b.shield, hurt = w.damage(a, b, { amount: o.dmg, element: def.element, heavy: true, knockback: o.knockback, tags: def.tags }) > 0; if ((hurt || b.shield < shield) && b.kind === 'player') r.hits++;
  }
  if (o.sow && (r.way += step) >= 2.8) { r.way = 0; layThorns(w, a, aim); }
  const far = hypot(px - c.x, pz - c.z), out = far > c.r - 0.3 && (t > 0.12 || far > c.r + 1) && (px - c.x) * fx + (pz - c.z) * fz > 0;
  r.still = t > dt * 2.5 && step < (def.lunge! / def.active) * dt * 0.3 ? r.still + 1 : 0;
  const snared = !o.fade && t > 0.1 && w.state.zones.some((z) => ripe(z) && !r.skip.includes(z.id) && shapeHits(z.shape, z.x, z.z, z.rot, px, pz, 0.15)), stuck = r.still >= 3;
  // Frost dehnt die Laufzeit, nicht das Tempo: Weiter als angekündigt trägt ihn kein Lauf.
  if (!out && !snared && !stuck && r.run < def.lunge!) return;
  const act = a.action!; act.phase = 'recover'; act.t = act.windup + act.active; a.vx = a.vz = 0; if (!out && !snared && !stuck) return;
  // Im Nebel vergeht er am Rand, in der Sturmkette wirft er sich dort herum; erst der letzte Lauf prallt an.
  if (!snared && (o.fade || m.chain?.left > 0) && (out || far > c.r - 2.5)) return;
  m.crash = snared ? THORNS : 'wall'; w.emit({ type: 'fx', fx: snared ? 'thorn_snare' : 'wall_crash', x: px, z: pz, r: a.radius + 0.8, element: snared ? 'poison' : 'physical', dir: aim }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 });
};

/** Der Satz zurück führt nicht aus der Arena hinaus. */
const stayInside: NonNullable<AbilityDef['onTick']> = ({ w, a, aim }) => { const c = edge(w, a), x = a.x - Math.sin(aim) * a.radius - c.x, z = a.z - Math.cos(aim) * a.radius - c.z; if (hypot(x, z) > c.r - 0.3 && x * Math.sin(aim) + z * Math.cos(aim) < 0) { const act = a.action!; act.phase = 'recover'; act.t = act.windup + act.active; a.vx = a.vz = 0; } };

/** Eine Reihe Geweihranken, die von (x, z) in Richtung `dir` aufbricht und kurz festhält. Fugen in Heldenbreite: je Reihe höchstens ein Treffer. */
function rootRow(w: World, a: Actor, x: number, z: number, dir: number, len: number, arm: number) {
  const nav = navOf(w), step = 2.4; for (let d = 0; d < len; d += step) {
    const px = x + Math.sin(dir) * d, pz = z + Math.cos(dir) * d; if (nav.clearance(px, pz) < 0) break;
    area(w, a, { x: px, z: pz, rot: dir, shape: { k: 'rect', l: step - 0.94, w: 1.3, offset: 0.47 }, look: 'antler_roots', element: 'poison', arm: arm + d / 10, dmg: 0.65, status: [{ id: 'root', dur: 0.8 }] });
  }
}
const quake = (w: World, a: Actor, power: number) => w.emit({ type: 'shake', x: a.x, z: a.z, power });

reg(Abilities,
  heavy('hs_gore', 'Geweihstoß', 4.4, 1, 2, { anim: 'thrust', lunge: 1.2, turn: 1.8, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.7, arc: 1.5 }, damage: 1.2, heavy: true, knockback: 1.8 }] }),
  heavy('hs_toss', 'Geweihschwung', 5, 0.9, 0, { anim: 'sweep', lunge: 0.6, turn: 2.6, recover: 0.9, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.8, arc: 2.7 }, damage: 1.05, heavy: true, knockback: 2.6 }] }),
  // Hufschlag; ab dem Nebel läuft eine zweite Erschütterung nach außen
  heavy('hs_hoof', 'Hufschlag', 3.6, 1, 5, { aim: 'self', turn: 0, recover: 0.9, tags: ['heavy', 'aoe'], hits: [{ at: 0, shape: { k: 'circle', r: 3.5 }, damage: 1.25, heavy: true, knockback: 1.8, fx: 'slam' }],
    onActive: ({ w, a }) => { quake(w, a, 0.6); if (a.boss!.phase > 1) ringWave(w, a, { look: 'hoof_ring', element: 'physical', arm: 0.8, radii: [4.4], width: 2, delay: 0, dmg: 0.8, heavy: true, knockback: 1 }); } }),
  // Wer sich hinter dem Tier sicher fühlt, lernt die Hinterläufe kennen.
  heavy('hs_kick', 'Auskeilen', 5, 0.8, 5, { aim: 'self', anim: 'heavy', turn: 0, recover: 0.5, hits: [{ at: 0, shape: { k: 'circle', r: 2.4, offset: -2.5 }, damage: 1, heavy: true, knockback: 3 }] }),
  heavy('hs_bound', 'Satz zurück', 5, 0.45, 9, { anim: 'leap', armored: false, active: 0.35, lunge: -7, recover: 0.15, turn: 3, telegraph: null, tags: ['move'], onTick: stayInside }),
  heavy('hs_charge', 'Sturmlauf', 15, 1.05, 6, { anim: 'dash', turn: 1.2, active: 1.3, lunge: 20, recover: 0.8, telegraph: { k: 'rect', l: 20 + SNOUT, w: 2.9 }, tags: ['heavy', 'charge'], onTick: rush({ dmg: 1.4, width: 1.3, knockback: 2.4 }), onEnd: halt }),
  heavy('hs_roots', 'Geweihranken', 12, 0.8, 9, { element: 'poison', anim: 'castGround', turn: 1.6, recover: 0.7, telegraph: null, tags: ['heavy', 'aoe', 'root'], onActive: ({ w, a, aim, target }) => {
    const p = a.boss!.phase; for (const o of p === 2 ? [-0.8, -0.4, 0, 0.4, 0.8] : [-0.45, 0, 0.45]) { const s = o ? 3.4 : a.radius; rootRow(w, a, a.x + Math.sin(aim + o) * s, a.z + Math.cos(aim + o) * s, aim + o, 13.3 - s, 0.8); } // Äußere Reihen erst, wo sie sich trennen
    if (p < 3) return; const t = target ?? a, c = edge(w, a); // Der Wald selbst greift zu: Ranken von den Seiten
    for (const o of [2, -2]) { const an = aim + Math.PI + o, x = c.x + Math.sin(an) * (c.r - 0.8), z = c.z + Math.cos(an) * (c.r - 0.8); rootRow(w, a, x, z, angleTo(x, z, t.x, t.z), 14, 1.1); }
  } }),
  heavy('hs_call', 'Ruf der Verlorenen', 30, 1.3, 32, { element: 'spirit', aim: 'self', anim: 'roar', turn: 0, telegraph: null, recover: 0.8, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length, n = h > 2 ? h - 1 : h; callMinions(w, a, 'thorn_beast', n, n, 3.2); quake(w, a, 0.4); w.emit({ type: 'fx', fx: 'stag_call', x: a.x, z: a.z, r: 7, element: 'spirit' }); } }),
  // Nebeljagd und Sturmkette (Ablauf in sim/ai/bosses/hollow_stag). Die Bahn steht fest, sobald sie erscheint.
  heavy('hs_vanish', 'Im Nebel vergehen', 99, 0.8, 0, { element: 'spirit', aim: 'self', anim: 'roar', turn: 0, telegraph: null, active: 0.1, recover: 0.1, tags: ['mechanic'], onActive: ({ w, a }) => w.emit({ type: 'fx', fx: 'mist_veil', x: a.x, z: a.z, r: 5, element: 'spirit' }) }),
  heavy('hs_mistrun', 'Nebelsturm', 99, 1.1, 0, { element: 'spirit', anim: 'dash', turn: 0, active: 1.6, lunge: 33, recover: 0.12, telegraph: { k: 'rect', l: 33 + SNOUT, w: 3 }, tags: ['heavy', 'charge', 'mechanic'], onTick: rush({ dmg: 1.1, width: 1.35, knockback: 2, fade: true }), onEnd: halt }),
  heavy('hs_stampede', 'Dornensturm', 99, 0.95, 0, { anim: 'dash', turn: 0, active: 1.2, lunge: 20.5, recover: 0.35, telegraph: { k: 'rect', l: 20.5 + SNOUT, w: 2.9 }, tags: ['heavy', 'charge', 'mechanic'], onTick: rush({ dmg: 1.2, width: 1.3, knockback: 2, sow: true }), onEnd: halt }),
);
/** Dornenring: verengt die Arena für den Rest des Kampfes. */
export const thornRing = (w: World, a: Actor, x: number, z: number, inner: number, r: number) => area(w, a, { x, z, shape: { k: 'ring', r, inner }, look: 'thorn_ring', element: 'poison', arm: 2.5, life: 9999, every: 0.6, dmg: 0.3, status: slow, tags: ['arena'] });
/**
 * Wen der nächste Lauf gilt: reihum, wen er sieht. Sind alle unsichtbar, stürmt er blind durch die Mitte.
 * Getrennte lässt er aus. In der Gruppe merkt er sich die Reihe über Jagden hinweg (drei Läufe erreichten den Vierten sonst nie).
 */
export function quarry(w: World, a: Actor, n: number): { x: number; z: number; id?: number } | null {
  const all = aliveHeroes(w), group = isGroup(w), l = all.filter((h) => !w.has(h, 'invisible') && !h.mem.absent); if (l.length || !all.length) return l.length ? (group ? inTurn(a, 'run', l, 1)[0]! : l[n % l.length]!) : null;
  const c = edge(w, a), an = w.rng.range(0, Math.PI * 2), d = w.rng.range(2, 5); return { x: c.x + Math.sin(an) * d, z: c.z + Math.cos(an) * d };
}

reg(Enemies, bossDef('hollow_stag', 'Der Hohle Hirsch', 'Früher Hüter des Waldes', 'Er hat einen Splitter der Sonne verschluckt, um ihn vor Karhaz zu verstecken. Davon ist er krank und wild geworden.', 'Der Splitter tut ihm nicht mehr weh. Wer sich im Wald verläuft, findet wieder hinaus.', {
  hp: 11900, power: 28, armor: 22, speed: 4, radius: 1.3, scale: 2.4, xp: 260, resist: { poison: 0.4, fire: -0.15 },
  abilities: ['hs_gore', 'hs_toss', 'hs_hoof', 'hs_kick', 'hs_bound', 'hs_charge', 'hs_roots', 'hs_call', 'hs_vanish', 'hs_mistrun', 'hs_stampede'],
}));
