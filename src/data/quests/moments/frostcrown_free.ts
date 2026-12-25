/** Höhepunkte der freien Aufträge und des Wunsches in der Frostkrone. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Element } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { endRoom, markRooms, questOf } from '../../../sim/world/quests';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { addMoment } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush, strike } from '../beats/kit';

type At = { x: number; z: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'good') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.6) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const hit = (w: World, at: At, r: number, share: number, element: Element) => { for (const e of foes(w, at, r)) crush(w, e, share, element, 0.04); };
/** Kämpfen im Raum schon mindestens `n` Gegner? */
const busy = (w: World, r: At & { r: number }, n: number) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
const thing = (w: World, id: number) => w.state.interactables.find((i) => i.id === id);

/** Die drei Boten machen sich endlich nützlich: Oben auf der Mauer treten sie eine Schneewehe los. */
addMoment('frost_heralds', { tick(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need) return; if (m.slide === undefined) { if (busy(w, r, 3)) { m.slide = 0; say(w, 'Die drei Boten treten oben auf der Mauer eine Schneewehe los!'); } return; } if (m.slide > 5) return;
  const from = m.slide as number; m.slide += dt * 2; if (Math.floor(from) === Math.floor(m.slide)) return; const k = Math.floor(m.slide) - 1; // vier Lagen Schnee, von hinten nach vorn
  if (k < 0 || k > 3) return; const d = (k - 1.5) * r.r * 0.5; for (const side of [-1, 0, 1]) fx(w, { x: r.x + d + side * 4, z: r.z + d - side * 4 }, 'snow_burst', 'ice', 4); if (k === 1) { hit(w, r, r.r + 2, 0.4, 'ice'); for (const e of foes(w, r, r.r + 2)) w.status(e, 'chill', 4); } shake(w, r, 0.7);
} });

/** Nach jeder Welle findet ein Schaufler mit seiner Laterne aus dem Sturm zum Feuer. */
const NAMES = ['Der erste Schaufler ist zurück!', 'Zwei Schaufler sind zurück!', 'Drei Schaufler sind zurück!', 'Vier Schaufler sind zurück!', 'Alle fünf Schaufler sitzen am Feuer. Jetzt nur noch durchhalten!'];
addMoment('frost_shovels', { always(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, l = laneOf(w); if (!h?.lit || !l) return; const team = (m.team ??= []) as { id: number; s: number; k: number; home: boolean }[], fire = markRooms(w)[2]!;
  if (team.length < Math.min(5, h.wave - 1)) { const s = l.length - 34, p = along(l, s); team.push({ id: w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: 0, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'woodcutter', n: team.length } }).id, s, k: team.length, home: false }); }
  for (const t of team) {
    const i = thing(w, t.id); if (!i || t.home) continue; const an = -2.4 + t.k * 0.42, seat = { x: fire.x + exact.sin(an) * 4.4, z: fire.z + exact.cos(an) * 4.4 }, close = t.s >= l.length - fire.r, n = close ? seat : along(l, (t.s += dt * 3.4)), d = dist(i.x, i.z, n.x, n.z); if (d > 0.05) i.rot = exact.atan2(n.x - i.x, n.z - i.z);
    const step = close ? Math.min(1, (dt * 3.4) / Math.max(0.01, d)) : 1; i.x += (n.x - i.x) * step; i.z += (n.z - i.z) * step; if (!close || d > 0.2) continue;
    t.home = true; i.rot = exact.atan2(fire.x - i.x, fire.z - i.z); fx(w, i, 'bowl_lit', 'fire', 1.6); say(w, NAMES[t.k]!);
  }
} });

/** Kegeln im Brunnenhof: Eine leere Kiste rutscht über das blanke Eis und räumt die Burgwache ab. */
addMoment('frost_ice', { tick(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need) return;
  if (!m.id) { if (!busy(w, r, 3)) return; const f = foes(w, r, r.r), c = f.reduce((a, e) => ({ x: a.x + e.x / f.length, z: a.z + e.z / f.length }), { x: 0, z: 0 }), a = exact.atan2(c.x - r.x, c.z - r.z); m.dir = a; m.at = -r.r * 0.8; m.got = []; m.id = w.addInteractable({ kind: 'beat', x: r.x + exact.sin(a) * m.at, z: r.z + exact.cos(a) * m.at, rot: a, radius: 0.4, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'crate', scale: 1.4 } }).id; say(w, 'Eine Kiste rutscht über das Eis. Achtung, Burgwache!'); return; }
  const i = thing(w, m.id); if (!i) return; m.at += dt * 11; i.x = r.x + exact.sin(m.dir) * m.at; i.z = r.z + exact.cos(m.dir) * m.at; i.rot += dt * 7;
  for (const e of foes(w, i, 2.6)) if (!m.got.includes(e.id)) { m.got.push(e.id); crush(w, e, 0.5, 'physical', 0.05); w.status(e, 'stun', e.elite.length ? 1 : 2); fx(w, e, 'wall_crash', 'physical', 1.8); shake(w, e, 0.4); }
  if (m.at < r.r * 0.85) return; w.state.interactables = w.state.interactables.filter((o) => o !== i); m.id = -1; fx(w, i, 'ice_break', 'ice', 4); if (m.got.length > 2) say(w, `${m.got.length} auf einen Streich!`);
} });

/** Linns alte Schlittenhunde hören die drei Schellen. Als Lichter laufen sie um den Hof und jagen die wilde Meute. */
addMoment('frost_bells', { tick(w, dt, m) {
  const r = markRooms(w)[2]!; if (questOf(w).done < 3) return; if (m.run === undefined) { if (busy(w, r, 2)) { m.run = 0; m.next = 0; say(w, 'Linns alte Schlittenhunde haben die Schellen gehört. Sie helfen euch!', 'epic'); fx(w, r, 'howl', 'spirit', 8); } return; }
  if (m.run > 8) return; m.run += dt; if (m.run < m.next) return; m.next += 0.35; const a = m.run * 1.7;
  for (let k = 0; k < 4; k++) { const an = a - k * 0.3, d = r.r * 0.62, p = { x: r.x + exact.sin(an) * d, z: r.z + exact.cos(an) * d }; fx(w, p, 'soul_release', 'spirit', 1.4); if (k === 0) { hit(w, p, 3, 0.16, 'spirit'); for (const e of foes(w, p, 3)) w.status(e, 'slow', 2); } }
} });

/** In seiner Höhle wirft er Schneebälle, so groß wie Kühe. Der größte rollt zu ihm zurück. */
addMoment('frost_giant', { tick(w, dt, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null, r = markRooms(w)[2]!; if (!a || a.dead || dist(a.x, a.z, r.x, r.z) > r.r + 2) return; m.wait = (m.wait ?? 5) - dt;
  if (!m.back && a.hp < a.stats.maxHp * 0.24) { m.back = true; fx(w, a, 'snow_burst', 'ice', 6); shake(w, a, 1); crush(w, a, 0.08, 'ice', 0.08); a.action = null; w.status(a, 'stun', 4); w.status(a, 'vulnerable', 5); say(w, 'Der größte Schneeball ist zurückgerollt und hat ihn selbst getroffen!', 'epic'); m.wait = 9; return; }
  if (m.wait > 0 || w.has(a, 'stun')) return; m.wait = 11; const h = w.players.filter((p) => w.isAlive(p) && !p.mem.absent); if (!h.length) return; const p = w.rng.pick(h);
  if (!m.told) { m.told = true; say(w, 'Schneebälle, so groß wie Kühe! Lauft aus den Kreisen.', 'bad'); } strike(w, { x: p.x, z: p.z }, { look: 'snow_mound', element: 'ice', r: 3.2, arm: 1.6, hurt: 0.08, foes: 0.4 });
} });

/** Wo ein Riss zugeht, kommt die Mittagssonne durch. Ihr Lichtfleck wandert vor den Helden her zum nächsten Riss, wärmt sie und brennt den Schatten. */
addMoment('frost_dark', {
  mark(w, n, m) { const l = laneOf(w), r = markRooms(w)[n]!; fx(w, r, 'dawn_burst', 'fire', 9); shake(w, r, 0.4); if (!l || n > 1) return; m.s = l.stops[n + 1] ?? 0; m.to = l.stops[n + 2] ?? l.length; m.burn = 0; m.zone = w.spawnZone({ look: 'sun_patch', element: 'fire', team: 'heroes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: 4 }, life: 240, tags: ['warmth'] }).id; say(w, 'Ein Sonnenstrahl zeigt euch den Weg. In ihm ist es warm!'); },
  tick(w, dt, m) {
    const l = laneOf(w), z = m.zone && w.state.zones.find((o) => o.id === m.zone); if (!l || !z) return; let ahead = 0; for (const p of w.players) if (w.isAlive(p) && !p.mem.absent) ahead = Math.max(ahead, nearestOn(l, p, Math.max(0, m.s - 40), Math.min(l.length, m.s + 12)));
    const goal = Math.min(m.to - 1, ahead + 5); if (goal > m.s) m.s = Math.min(goal, m.s + dt * 6); const p = along(l, m.s); z.x = p.x; z.z = p.z; if ((m.burn += dt) < 1) return; m.burn = 0; hit(w, z, 4, 0.06, 'fire');
  },
});

/** Ysolde liest die Gästeliste vor. Bei jedem Namen leuchtet am Weg ein erfrorener Gast auf, und Verlorene in seiner Nähe erstarren. */
const GUESTS = ['„Graf Ulrich. Blieb drei Tage und aß vier Gänse.“', '„Tante Hedwig. Brachte neun Katzen mit.“', '„Der Glöckner von Valtheris. Hat geschnarcht wie ein Bär.“', '„Und hier, der letzte Eintrag: ein Platz für Linn, mit warmer Milch.“'];
addMoment('frost_guestbook', { always(w, _dt, m) {
  const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need) return; const from = l.stops[3] ?? 0, p = w.players.find((o) => w.isAlive(o) && !o.mem.absent); if (!p) return; const n = (m.read ??= 0) as number; if (n >= GUESTS.length || m.t < (m.next ?? 0)) return;
  const at = Math.min(l.length - 2, from + 4 + n * ((l.length - from) * 0.2)); if (nearestOn(l, p, from, l.length) < at - 7) return; m.read = n + 1; m.next = m.t + 2.6; const a = along(l, at), b = along(l, at + 1), h = exact.atan2(b.x - a.x, b.z - a.z) + ((n % 2 ? 1 : -1) * TAU) / 4, s = w.freeSpot(a.x + exact.sin(h) * 2.6, a.z + exact.cos(h) * 2.6, 0.5, a);
  w.addInteractable({ kind: 'beat', x: s.x, z: s.z, rot: h + Math.PI, radius: 0.4, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'frozen_traveler', goal: true, ...(n === 3 ? { scale: 0.7 } : null) } }); fx(w, s, 'soul_release', 'spirit', 3); for (const e of foes(w, s, 8)) w.status(e, 'freeze', e.elite.length ? 1 : 2.5); say(w, `Ysolde liest: ${GUESTS[n]}`, 'info');
} });
