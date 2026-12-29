/** Höhepunkte des Kapitels im Land im Morgen, eine Zeile je Auftrag steht in docs/MISSIONEN.md. Fast alle spielen mit dem, was das Tageslicht mit Verlorenen macht: Sie erinnern sich und schlafen ein. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { canRest, covers, layToRest, raiseSun, setCover } from '../../../sim/world/light';
import { endRoom, markRooms, markThing, questOf } from '../../../sim/world/quests';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
import '../../../film/morning'; // der Schlussfilm
import { morningCamp, openGarden } from '../../../sim/world/morningEnd';
import { addMoment, addStep, type MomentMem } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush } from '../beats/kit';
import { band, bearerOf, brighten, glowOf, lastLeg } from '../dawn';

type At = { x: number; z: number }; type Room = At & { id: number; r: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const up = (w: World): Actor[] => w.players.filter((h) => w.isAlive(h) && !h.mem.absent);
const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
const third = (w: World): Room => markRooms(w)[2]!;
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
const xz = (p: At): [number, number] => [p.x, p.z];
const around = (r: At, a: number, d: number): At => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
const thing = (w: World, at: At, look: string, o: Record<string, unknown> = {}, rot = 0): Interactable => w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'moment', look, ...o } });
const npc = (w: World, id: string, at: At, to: At): Interactable => w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: id, n: 0 } });
const byId = (w: World, id: number | undefined) => w.state.interactables.find((i) => i.id === id);
const zoneOf = (w: World, id: number | undefined): Zone | undefined => w.state.zones.find((z) => z.id === id);
const daylight = (w: World, at: At, r: number, look: string, life: number) => w.spawnZone({ look, element: 'fire', team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r }, life, tags: ['mark', 'daylight'] }).id;
/** Bis zu `n` von ihnen legen sich schlafen, die Zähen taumeln nur */
function doze(w: World, l: Actor[], n: number) { let k = 0; for (const e of l) { if (canRest(e)) { if (k++ < n) layToRest(w, e); } else { w.status(e, 'stun', 1.2); w.status(e, 'vulnerable', 3); } } return k; }
/** Die Beute im letzten Raum, sobald sie nur noch so viel Leben hat */
const cornered = (w: World, share: number): Actor | null => { const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null, r = third(w); return a && !a.dead && a.hp <= a.stats.maxHp * share && dist(a.x, a.z, r.x, r.z) < r.r + 2 ? a : null; };
/** Erst die Meldung davor lesen lassen, s */ const HUSH = 2.5;
interface Show { room(w: World): Room; text: string; begin?(w: World, r: Room, m: MomentMem): void; tick?(w: World, r: Room, dt: number, m: MomentMem): void; end?(w: World, m: MomentMem): void }
/** Läuft während des letzten Kampfs in diesem Raum */
const show = (quest: string, d: Show) => addMoment(quest, { always(w, dt, m) {
  const r = d.room(w), q = questOf(w), on = (q.done >= q.need || !!w.mem.dawn?.last) && !!fightIn(w, r.id)?.active; if (m.show) { if (!on) { m.show = false; d.end?.(w, m); } else d.tick?.(w, r, dt, m); return; }
  if (!on || m.show === false || !swamped(w, r) || (m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.show = true; m.n = 0; say(w, d.text); d.begin?.(w, r, m);
} });
const gone = (w: World, ids: number[]) => { w.state.interactables = w.state.interactables.filter((i) => !ids.includes(i.id)); };

// ------------------------------------------------------------ Geschichte
/** Wohin gehen sie alle: Der Morgen läuft wie eine Welle über das Feld, und mitten im Kampf legt sich einer nach dem anderen schlafen. */
show('morning_trail', {
  room: third, text: 'Der Morgen läuft über das ganze Feld! Wen das Licht erreicht, der wird müde und legt sich einfach hin.',
  begin(w, r, m) { m.at = markThing(w, 2) ?? r; m.zone = daylight(w, m.at, 2, 'daylight_pool', 1e5); fx(w, m.at, 'steward_kneels', 'fire', 9); },
  tick(w, r, dt, m) { const z = zoneOf(w, m.zone); m.wide = Math.min(r.r + 3, (m.wide ?? 2) + dt * 2.2); if (z && every(m, 'grow', dt, 0.2)) z.shape = { k: 'circle', r: m.wide }; if (every(m, 'nap', dt, 2.4, 2) && m.n < 5 + w.players.length) { const l = foes(w, m.at, m.wide).filter((e) => e.mem.alert).sort((a, b) => a.hp / a.stats.maxHp - b.hp / b.stats.maxHp); m.n += doze(w, l.slice(0, 1), 1); } },
});

/** Zweihundertzwölf Tücher: Auf der Flucht fallen die Tücher von allen Leinen. */
addMoment('morning_looms', { always(w, dt, m) {
  if (w.mem.chase === undefined || questOf(w).complete) return; const lead = up(w)[0]; if (!lead) return;
  if (!m.told) { m.told = true; say(w, 'Mechthilds Faden ist gerissen! Von allen Leinen fallen die Tücher, und zwar euren Verfolgern über den Kopf.'); }
  if (!every(m, 'fall', dt, 1.7, 1.2)) return; for (const e of foes(w, lead, 15).filter((o) => o.mem.alert && !w.has(o, 'stun')).slice(0, 2 + w.players.length)) { fx(w, e, 'cloth_torn', 'fire', 2); crush(w, e, 0.16, 'physical', 0.04); w.status(e, 'stun', big(e) ? 1 : 2.6); w.status(e, 'vulnerable', 3); }
} });

/** Drei, die sich erinnern: Jost pfeift, und drei alte Kutschpferde galoppieren als Lichter durch die Diener. */
const HORSES = 3, GALLOP = 13;
show('morning_witness', {
  room: endRoom, text: 'Henner pfeift auf zwei Fingern, und seine drei Kutschpferde kommen! Sie rennen nur die Diener um.',
  tick(w, r, dt, m) {
    if (!m.herd?.length && m.n < 5 && every(m, 'whistle', dt, 5, 0.2)) { // jedes Mal aus einer anderen Richtung, dorthin, wo die meisten stehen
      const l = foes(w, r, r.r + 2).filter((e) => e.mem.alert), mid = l.length ? { x: l.reduce((n, e) => n + e.x, 0) / l.length, z: l.reduce((n, e) => n + e.z, 0) / l.length } : r, a = m.n++ * 2.2 + 0.7, side = { x: exact.cos(a), z: -exact.sin(a) }; m.dir = a + Math.PI; m.left = (r.r * 2 + 4) / GALLOP; m.hit = {}; shake(w, r, 0.5);
      m.herd = Array.from({ length: HORSES }, (_, k) => { const p = around(mid, a, r.r + 1 + k * 1.3), o = (k - 1) * 2.3; return thing(w, { x: p.x + side.x * o, z: p.z + side.z * o }, 'i_horse', { scale: 1 }, m.dir).id; });
    }
    if (!m.herd?.length) return; m.left -= dt;
    for (const id of m.herd as number[]) { const i = byId(w, id); if (!i) continue; i.x += exact.sin(m.dir) * GALLOP * dt; i.z += exact.cos(m.dir) * GALLOP * dt; i.data.high = Math.round(Math.abs(exact.sin(m.left * 9 + id)) * 4) / 10; for (const e of foes(w, i, 1.9)) if (!m.hit[e.id]) { m.hit[e.id] = true; crush(w, e, 0.26, 'spirit', 0.05); w.push(e, m.dir + 0.5, 6); w.status(e, 'stun', big(e) ? 0.8 : 2); } }
    if (m.left <= 0) { for (const id of m.herd as number[]) { const i = byId(w, id); if (i) fx(w, i, 'soul_release', 'spirit', 1.6); } gone(w, m.herd); m.herd = []; }
  },
  end(w, m) { gone(w, m.herd ?? []); m.herd = []; },
});

/** Die Morgenglocke: Bei jedem Schlag nehmen die Angreifer den Hut ab. Früher gab es danach Frühstück. */
addMoment('morning_bell', { always(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, i = markThing(w, 2), r = third(w); if (!h?.lit || !i || questOf(w).complete || !swamped(w, r, 1) || !every(m, 'toll', dt, 6.5, 3)) return;
  if (!m.told) { m.told = true; say(w, 'Bei jedem Glockenschlag bleiben die Angreifer stehen und nehmen den Hut ab. Früher gab es danach nämlich Frühstück!'); } fx(w, i, 'home_bell', 'physical', 6); shake(w, i, 0.3);
  const l = foes(w, i, r.r + 6).filter((e) => e.mem.alert); for (const e of l) { w.status(e, 'stun', big(e) ? 0.9 : 2.2); w.status(e, 'vulnerable', 3); } const old = l.find((e) => canRest(e) && e.hp < e.stats.maxHp * 0.5); if (old) layToRest(w, old);
} });

/** Linns Laterne geht nach Hause: Halvar und Edda fassen mit an, das Licht wächst, und die Verfolger legen sich darin hin. */
addMoment('morning_lantern', { always(w, dt, m) {
  const a = bearerOf(w), l = laneOf(w); if (!a || !lastLeg(w) || w.mem.dawn?.veil) return;
  if (!m.told) { if ((m.wait = (m.wait ?? 3) - dt) > 0) return; m.told = true; say(w, 'Halvar und Edda fassen die Laterne mit an. So hell war sie noch nie! Bleibt in ihrem Licht.'); fx(w, a, 'steward_kneels', 'fire', 8); m.lit = l ? nearestOn(l, a) : 0; }
  brighten(w, dt * 0.25, 3.2); if (l) { const s = nearestOn(l, a, Math.max(0, m.lit - 6)); if (s > m.lit + 5) { m.lit = s; const p = along(l, s + 7), q = w.freeSpot(p.x + (m.side = -(m.side ?? 1)) * 2.8, p.z, 0.4, p); thing(w, q, 'candles', { lit: true }); fx(w, q, 'bowl_lit', 'fire', 1.6); } }
  if (every(m, 'nap', dt, 2.2, 1)) doze(w, foes(w, a, glowOf(w)).filter((e) => e.mem.alert).slice(0, 1), 1);
} });

/**
 * Albrecht. Im Haus übt man zuerst seine Regel: Ist in einem Saal alles hell, sinken auch seine Diener auf die Knie. Im Kampf selbst reißen Halvar, Edda und Berta zuletzt von draußen die Läden auf.
 * Was danach geschieht, steht in sim/world/morningEnd.
 */
addMoment('morning_albrecht', { always(w, dt, m) {
  const a = w.actor(w.state.run.bossId ?? 0);
  if (!a) for (const r of w.map.rooms) { // die beiden Säle auf dem Weg
    if (r.type !== 'combat') continue; const l = covers(w).filter((i) => i.roomId === r.id), f = fightIn(w, r.id), done = (m.bright ??= {}) as Record<number, boolean>; if (!l.length || !f?.active) continue;
    if (!m.told && up(w).some((p) => dist(p.x, p.z, r.x, r.z) < r.r)) { m.told = true; say(w, 'Macht den ganzen Saal hell, dann sinken Albrechts Diener auf die Knie. Merkt euch das für ihn!', 'info'); }
    if (done[r.id] || l.some((i) => i.state !== 1)) continue; done[r.id] = true; fx(w, r, 'steward_kneels', 'fire', r.r); shake(w, r, 0.6); for (const e of foes(w, r, r.r + 3)) { crush(w, e, 0.35, 'fire', 0.08); w.status(e, 'stun', big(e) ? 2 : 4); w.status(e, 'vulnerable', 5); }
  }
  if (!a || a.dead || !a.boss || m.open) return; if (a.hp > a.stats.maxHp * 0.22 || a.boss.transition || a.boss.phase < 3 || w.has(a, 'invulnerable')) return; m.open = true;
  say(w, '„Albrecht, komm heraus!“ Halvar, Edda und Berta reißen von draußen die letzten Läden auf. Er steht mitten in der Sonne!'); const c = w.map.arena ?? { x: a.x, z: a.z, r: 17 }, panes = covers(w).filter((i) => i.data.arena && i.kind === 'sun_shutter');
  for (const i of covers(w)) if (i.data.arena) setCover(w, i, true); raiseSun(w, 0.7); w.mem.morningCast = (['snow_warden', 'frost_nurse', 'berta'] as const).map((id, k) => { const i = panes[k % panes.length] ?? around(c, k * 2, c.r * 0.8), p = w.freeSpot(i.x + (c.x - i.x) * 0.1, i.z + (c.z - i.z) * 0.1, 0.6); return npc(w, id, p, a).id; });
  shake(w, a, 0.8); a.action = null; w.status(a, 'stun', 2.6); w.status(a, 'vulnerable', 8);
} });

// ------------------------------------------------------------ Freie Aufträge
/** Die Vogelscheuche: Ihre Krähen rupfen ihr das Stroh aus, und sie schrumpft. */
addMoment('morning_scarecrow', { tick(w, dt, m) {
  if (m.id === undefined) { const a = cornered(w, 0.5); if (!a) return; m.id = a.id; m.n = 0; a.action = null; w.status(a, 'stun', 1.6); say(w, 'Ihre eigenen Krähen haben genug! Sie rupfen ihr das Stroh aus, und sie wird immer kleiner.'); fx(w, a, 'scarecrow_wakes', 'physical', 3); return; }
  const a = w.actor(m.id); if (!a || a.dead || m.n >= 12 || !every(m, 'peck', dt, 1.1, 0.8)) return; m.n++; fx(w, a, 'impact_crow', 'physical', 1.6); crush(w, a, 0.02, 'physical', 0.02); a.scale = Math.round(a.scale * 95) / 100; a.stats.power *= 0.95; if (m.n % 3 === 0) w.status(a, 'stun', 0.8);
} });

/** Äpfel für alle: Der Karren rempelt gegen die Bäume, und es hagelt Äpfel. */
show('morning_apples', {
  room: endRoom, text: 'Das Maultier rempelt gegen die alten Bäume, und es hagelt Äpfel! Hundert Jahre alte Äpfel sind sehr hart.',
  tick(w, r, dt, m) {
    for (const d of [...((m.drops ??= []) as { id: number; t: number; to: number }[])]) { const i = byId(w, d.id); d.t += dt; if (i) i.data.high = Math.round(Math.max(0, 6 - d.t * d.t * 26) * 10) / 10; if (d.t < 0.48 || !i) continue; m.drops = m.drops.filter((o: unknown) => o !== d); fx(w, i, 'dirt_burst', 'physical', 1.8); for (const e of foes(w, i, 1.9)) { crush(w, e, 0.22, 'physical', 0.04); w.status(e, 'stun', big(e) ? 0.8 : 1.8); } (m.heaps ??= []).push(d.id); if (m.heaps.length > 6) gone(w, [m.heaps.shift()]); }
    if (!every(m, 'hail', dt, 2.4, 0.6)) return; shake(w, r, 0.35); const l = foes(w, r, r.r + 1).filter((e) => e.mem.alert); for (let k = 0; k < 2 + w.players.length && l.length; k++) { const e = l[w.rng.int(0, l.length - 1)]!; m.drops.push({ id: thing(w, { x: e.x + w.rng.range(-0.5, 0.5), z: e.z + w.rng.range(-0.5, 0.5) }, 'i_apples', { scale: 1, high: 6 }, k).id, t: -k * 0.12, to: e.id }); }
  },
});

/** Drei Stellen ohne Morgen: Glühwürmchen tragen den Helden ein Stück Tageslicht hinterher. */
const FIREFLY = 48;
addMoment('morning_dark', {
  mark(w, _n, m) { const l = (m.swarms ??= {}) as Record<number, { zone: number; left: number }>; for (const h of up(w)) { const old = l[h.id]; if (old && zoneOf(w, old.zone)) { old.left = FIREFLY; continue; } l[h.id] = { zone: daylight(w, h, 3.6, 'dawn_lantern', 1e5), left: FIREFLY }; fx(w, h, 'soul_release', 'spirit', 3); } if (!m.told) { m.told = true; say(w, 'Aus dem Riss kommen Hunderte Glühwürmchen geflogen! Sie machen euch Licht, wohin ihr auch geht.', 'good'); } },
  always(w, dt, m) { for (const [id, s] of Object.entries((m.swarms ?? {}) as Record<number, { zone: number; left: number }>)) { const h = w.actor(Number(id)), z = zoneOf(w, s.zone); s.left -= dt; if (!z) continue; if (!h || h.dead || s.left <= 0) { w.state.zones = w.state.zones.filter((o) => o !== z); continue; } z.x = h.x; z.z = h.z; } },
});

/** Drei, die nicht schlafen können: Wenzel ruft „Feierabend!“, und die Angreifer hören auf ihn. */
show('morning_sleepless', {
  room: endRoom, text: 'Wenzel holt tief Luft und ruft: „Feierabend! Alle dürfen schlafen!“ Und die Verlorenen hören auf ihn, wie immer.',
  tick(w, r, dt, m) { if (m.n >= 6 + w.players.length || !every(m, 'call', dt, 3.4, 0.2)) return; const i = band(w).find((o) => o.data.npc === 'town_crier') ?? r; fx(w, i, 'crier_call', 'spirit', 6); m.n += doze(w, foes(w, r, r.r + 4).filter((e) => e.mem.alert).sort((a, b) => a.hp - b.hp).slice(0, 3), 1); },
});

/** Ein Feuer auf dem Hügel: Funken brennen ein Tuch nach dem anderen weg. */
addMoment('morning_beacon', { always(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, r = third(w), i = markThing(w, 2); if (!h?.lit || !i || questOf(w).complete || !swamped(w, r, 1) || !every(m, 'spark', dt, 9, 4)) return; const c = covers(w).filter((o) => o.state !== 1 && dist(o.x, o.z, r.x, r.z) < r.r + 14).sort((a, b) => dist(a.x, a.z, r.x, r.z) - dist(b.x, b.z, r.x, r.z))[0];
  if (c) { if (!m.told) { m.told = true; say(w, 'Die Funken fliegen in die Tücher, und eines nach dem anderen brennt weg. Der ganze Gipfel wird hell!'); } fx(w, c, 'bowl_lit', 'fire', 3); setCover(w, c, true); return; } fx(w, i, 'bowl_lit', 'fire', 5); doze(w, foes(w, i, 8).filter((e) => e.mem.alert).slice(0, 1), 1);
} });

/** Wer läutet da: Sobald alle Klingeln still sind, schlafen die Diener im Rennen ein. */
addMoment('morning_bells', { always(w, dt, m) {
  if (w.mem.chase === undefined || questOf(w).complete) return; const lead = up(w)[0]; if (!lead) return; if (!m.told) { m.told = true; say(w, 'Hundert Jahre lang hat das Läuten sie wach gehalten. Jetzt ist es still, und die Diener schlafen mitten im Rennen ein!'); }
  if (!every(m, 'nap', dt, 1.8, 2)) return; const l = foes(w, lead, 16).filter((e) => e.mem.alert).sort((a, b) => dist(b.x, b.z, lead.x, lead.z) - dist(a.x, a.z, lead.x, lead.z)); doze(w, l.slice(0, 1 + Math.ceil(w.players.length / 2)), 1 + Math.ceil(w.players.length / 2));
} });

/** Die Namen auf den Steinen: Ruprecht ruft seinen Namen, und alle anderen grübeln über den eigenen. */
const WHO = ['Wie hieß ich noch gleich? Irgendwas mit G …', 'Gustav? Nein. Gerda?', 'Ich war doch auch einmal jemand!', 'Mein Name fing mit einem M an. Glaube ich.', 'Den Namen meiner Katze weiß ich noch.'];
show('morning_names', {
  room: third, text: 'Der alte Mann ruft: „Ruprecht! Ich bin Ruprecht, der Dachdecker!“ Alle Angreifer bleiben stehen und überlegen, wie sie selbst heißen.',
  tick(w, r, dt, m) {
    if (!every(m, 'shout', dt, 7, 0.1)) return; const a = w.state.actors.find((o) => o.defId === 'beat_friend' && !o.dead), l = foes(w, r, r.r + 4).filter((e) => e.mem.alert); fx(w, a ?? r, 'crier_call', 'spirit', 7); if (a && m.n === 1) w.emit({ type: 'bark', actorId: a.id, text: 'Ruprecht heiße ich! Ruprecht!', voice: 'woodcutter', tone: 'triumph' }); if (a) a.name = 'Ruprecht';
    for (const e of l) { w.status(e, 'stun', big(e) ? 1.4 : 3.2); w.status(e, 'vulnerable', 4); } const e = l[w.rng.int(0, Math.max(0, l.length - 1))]; if (e && WHO[m.n]) w.emit({ type: 'bark', actorId: e.id, text: WHO[m.n]!, voice: 'lost', tone: 'think' }); m.n++;
  },
});

/** Maera schläft aus: Sie schlafwandelt zum Frühstück und verteilt dabei Kissenhiebe. */
addMoment('morning_nap', { always(w, dt, m) {
  const q = questOf(w), a = w.actor((w.mem.escort as { id: number } | undefined)?.id ?? 0); if (q.complete || q.done < q.need || !a || a.dead) return; if (!m.told) { m.told = true; say(w, 'Maera schlafwandelt! Kommt ihr jemand zu nah, haut sie ihm im Schlaf ein Kissen um die Ohren.'); }
  if (every(m, 'snore', dt, 2.2, 0.5)) fx(w, a, 'lullaby_note', 'spirit', 1); if ((m.next = (m.next ?? 0) - dt) > 0) return; const l = foes(w, a, 3.4).filter((e) => e.mem.alert); if (!l.length) return; m.next = 1.5; fx(w, l[0]!, 'cloth_torn', 'fire', 2); for (const e of l) { crush(w, e, 0.3, 'physical', 0.06); w.push(e, angleTo(a.x, a.z, e.x, e.z), 6); w.status(e, 'stun', big(e) ? 1 : 2.4); }
} });

// ------------------------------------------------------------ Rückwege
/** Das Glas für Linns Zimmer: Die Angreifer sehen sich im Spiegel und richten sich den Kragen. */
show('morning_glass', {
  room: endRoom, text: 'Ein Kistendeckel ist aufgesprungen! Die Angreifer sehen sich zum ersten Mal seit hundert Jahren im Spiegel und richten sich den Kragen.',
  begin(w, r, m) { const p = w.freeSpot(r.x + 2.6, r.z - 1.6, 0.8); m.at = p; thing(w, p, 'blind_mirror', { scale: 0.9 }, angleTo(p.x, p.z, r.x, r.z)); },
  tick(w, r, dt, m) { if (!every(m, 'look', dt, 5.5, 0.3)) return; fx(w, m.at, 'mirror_catch', 'fire', 3); for (const e of foes(w, r, r.r + 1).filter((o) => o.mem.alert).slice(0, 4 + w.players.length)) { e.facing = angleTo(e.x, e.z, m.at.x, m.at.z); w.status(e, 'stun', big(e) ? 1.2 : 2.8); w.status(e, 'vulnerable', 3.4); } },
});

/** Rosen für den Garten: Zwei Dornenbestien riechen die Rosen und werden zahm. */
show('morning_roses', {
  room: third, text: 'Zwei Dornenbestien haben die Rosen gerochen! Sie wedeln, legen den Kopf schief und jagen dann eure Angreifer.',
  begin(w, r, m) { m.pets = [0.9, 2.6].map((a) => { const p = w.freeSpot(...xz(around(r, a, r.r * 0.8)), 0.8), i = npc(w, 'thorn_beast', p, r); fx(w, p, 'soul_release', 'poison', 2); return { id: i.id, wait: 0.6 }; }); },
  tick(w, r, dt, m) {
    const l = foes(w, r, r.r + 3).filter((e) => e.mem.alert); (m.pets as { id: number; wait: number }[]).forEach((p, k) => {
      const i = byId(w, p.id), e = i && [...l].sort((a, b) => dist(a.x, a.z, i.x, i.z) - dist(b.x, b.z, i.x, i.z))[k % Math.max(1, l.length)]; if (!i || !e) return; const d = dist(i.x, i.z, e.x, e.z); i.rot = angleTo(i.x, i.z, e.x, e.z); if (d > 1.7) { const s = Math.min(d, 6.4 * dt); i.x += exact.sin(i.rot) * s; i.z += exact.cos(i.rot) * s; }
      if ((p.wait -= dt) > 0 || d > 2) return; p.wait = 1.6; fx(w, e, 'slam', 'poison', 1.6); crush(w, e, 0.2, 'poison', 0.04); w.push(e, i.rot, 4); w.status(e, 'stun', big(e) ? 0.6 : 1.4);
    });
  },
});

/** Schlussszene und Rastplatz am Start */ addStep((w, dt) => { morningCamp(w); openGarden(w, dt); });
