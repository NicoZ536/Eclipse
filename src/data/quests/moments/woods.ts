/** Höhepunkte der Wälder: zu jedem Auftrag einer, den es nur dort gibt. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { StatusApply } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, MapRoom, Zone } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { solidAt } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { inRoom } from '../../../sim/world/encounters';
import { endRoom, markRooms, questOf, tell } from '../../../sim/world/quests';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';

type At = { x: number; z: number };
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
const foes = (w: World, at: At, r: number): Actor[] => w.query(at.x, at.z, r, (a) => a.team === 'foes' && !a.dead);
const last = (w: World): MapRoom => markRooms(w).at(-1)!;
const once = (m: MomentMem, key: string): boolean => !m[key] && (m[key] = true);
/** wahr, sooft ein Zeitraum voll ist; der erste kommt nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap): boolean => { m[key] ??= first; if ((m[key] -= dt) > 0) return false; m[key] = gap; return true; };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const fx = (w: World, at: At, name: string, element: Element, r: number) => w.emit({ type: 'fx', fx: name, x: at.x, z: at.z, r, element });
/** Beute einer Jagd im letzten Raum mit höchstens diesem Anteil ihres Lebens */
const cornered = (w: World, share: number): Actor | null => { const a = w.actor(w.state.run.bossId ?? 0); return a && !a.dead && w.mem.hunt?.at === markRooms(w).length - 1 && a.hp <= a.stats.maxHp * share ? a : null; };
/** Steht die letzte Welle dieses Raums schon da? */
const lastWave = (w: World, roomId: number): boolean => { const f = fightIn(w, roomId); return !!f && f.active && f.wave >= f.waves.length - 1 && !f.waiting.length && f.ids.filter((i) => { const a = w.actor(i); return !!a && !a.dead; }).length > 1; };
/** Trifft Gegner mit einem Anteil ihres höchsten Lebens, Starke nur zu einem Bruchteil */
const hurt = (w: World, a: Actor, k: number, element: Element) => { const tough = !!a.boss || !!a.midboss || !!a.mem.named; w.damage(null, a, { amount: a.stats.maxHp * k * (tough ? 0.12 : a.elite.length ? 0.4 : 1), flat: true, element, canCrit: false, secondary: true }); };
/** Welle aus Ringen, die nur Gegner trifft */
function rings(w: World, at: At, look: string, element: Element, o: { n?: number; hit?: number; push?: number; status?: StatusApply[] } = {}) {
  const p = up(w)[0]; if (!p) return; for (let i = 0; i < (o.n ?? 5); i++) w.spawnZone({ look, element, team: 'heroes', ownerId: p.id, x: at.x, z: at.z, shape: { k: 'ring', inner: i * 3, r: i * 3 + 3 }, arm: 0.2 + i * 0.16, life: 0.35, mem: { spec: { amount: o.hit ?? 0.01, element, knockback: o.push, status: o.status, canCrit: false, secondary: true } } });
}
/** Etwas läuft oder rollt quer durch den Raum und nimmt Gegner mit */
function sweep(w: World, r: At & { r: number }, dir: number, look: string, element: Element, k: number, speed = 9, wide = 0.8) {
  const sx = exact.sin(dir), sz = exact.cos(dir), seen = new Set<number>();
  w.spawnZone({ look, element, team: 'heroes', ownerId: 0, x: r.x - sx * (r.r + 2), z: r.z - sz * (r.r + 2), rot: dir, shape: { k: 'rect', l: 2.4, w: r.r * 2 * wide }, arm: 0.8, life: (2 * r.r + 4) / speed, mem: { onTick: (v: World, z: Zone, dt: number) => {
    z.x += sx * speed * dt; z.z += sz * speed * dt; for (const a of foes(v, r, r.r + 4)) { const on = (a.x - z.x) * sx + (a.z - z.z) * sz, off = Math.abs((a.x - z.x) * sz - (a.z - z.z) * sx); if (seen.has(a.id) || on < -1.4 || on > 1.8 || off > r.r * wide) continue; seen.add(a.id); hurt(v, a, k, element); if (!a.dead) v.push(a, dir, a.boss || a.midboss ? 1 : 4); }
  } } });
}
/** Lichtfleck, in dem sich Verbündete erholen */
const glow = (w: World, at: At, r: number, life: number, look: string, heal: number) => { const p = up(w)[0]; if (p) w.spawnZone({ look, element: 'spirit', team: 'heroes', ownerId: p.id, x: at.x, z: at.z, shape: { k: 'circle', r }, life, mem: { allies: (v: World, _z: Zone, a: Actor, dt: number) => { if (heal && a.hp < a.stats.maxHp) v.heal(null, a, a.stats.maxHp * heal * dt); } } }); };
/** Punkt hinter den Helden, auf dem Weg, den sie gerade verlassen haben */
function behind(w: World, near: number, farther: number): At | null { const p = up(w)[0]; if (!p) return null; const e = endRoom(w), a = exact.atan2(p.x - e.x, p.z - e.z) + w.rng.range(-0.4, 0.4), d = w.rng.range(near, farther), q = { x: p.x + exact.sin(a) * d, z: p.z + exact.cos(a) * d }; return solidAt(w.map, q.x, q.z) ? null : q; }
/** Fläche hinter den Helden, die nur Verfolger trifft */
const trap = (w: World, q: At, look: string, element: Element, r: number, hit: number, status: StatusApply[]) => { const p = up(w)[0]; if (p) w.spawnZone({ look, element, team: 'heroes', ownerId: p.id, x: q.x, z: q.z, shape: { k: 'circle', r }, arm: 0.5, life: 0.6, mem: { spec: { amount: hit, element, status, canCrit: false, secondary: true } } }); };

// ------------------------------------------------------------ Kapitel 1: Geschichte
/** Jeder Wegstein wirft einen Lichtkreis. Leuchten alle drei, antworten sie einander und werfen die Verlorenen zurück. */
addMoment('woods_fog', { mark(w, n) { const g = questOf(w).marks[n]!; glow(w, g, 4.4, 60, 'signal_light', 0.03); rings(w, g, 'sound_ring', 'spirit', { n: 3, push: 3 }); }, tick(w, _dt, m) { const r = last(w); if (!questOf(w).marks[2]?.done || !lastWave(w, r.id) || !once(m, 'ring')) return; tell(w, 'Die drei Wegsteine antworten einander! Ihr Licht wirft die Verlorenen zurück.', 'good'); shake(w, r, 0.7); rings(w, questOf(w).marks[2]!, 'sound_ring', 'spirit', { n: 6, hit: 1.6, push: 5, status: [{ id: 'stun', dur: 2.5 }] }); } });
/** Am Sägeplatz schlagen die Holzfäller die Keile weg, und ein ganzer Holzstapel rollt durch die Angreifer. */
addMoment('woods_cutters', { tick(w, _dt, m) { const r = endRoom(w); if (questOf(w).done < questOf(w).need || !lastWave(w, r.id) || !once(m, 'roll')) return; tell(w, '„Baum fällt!“ Die Holzfäller lassen einen ganzen Holzstapel losrollen!', 'good'); shake(w, r, 0.9); sweep(w, r, Math.PI / 4, 'barrel_run', 'physical', 0.6); } });
/** Im letzten Raum tritt der Rabenjäger in seine eigene Falle. */
addMoment('woods_hunter', { tick(w, _dt, m) { const a = cornered(w, 0.18); if (!a || !once(m, 'snap')) return; tell(w, 'Er ist in seine eigene Falle getreten! Jetzt!', 'good'); fx(w, a, 'chain_break', 'physical', 2.4); shake(w, a, 0.6); w.status(a, 'stun', 3.2); w.status(a, 'vulnerable', 6); } });
/** Die sterbende Hecke greift nach den Verfolgern. */
addMoment('woods_thorns', {
  mark(w, n) { if (n !== 2) return; const r = last(w); tell(w, 'Die Hecke stirbt und greift nach allem, was euch verfolgt!', 'good'); shake(w, r, 0.9); rings(w, r, 'thorn_ring', 'poison', { n: 5, hit: 1, status: [{ id: 'root', dur: 2.5 }] }); },
  tick(w, dt, m) { if (w.mem.chase === undefined || questOf(w).complete || !every(m, 'grab', dt, 2.2, 1.2)) return; const q = behind(w, 4, 8); if (q) trap(w, q, 'thorn_ring', 'poison', 3, 1.2, [{ id: 'root', dur: 2.5 }]); },
});
/** Der Weg teilt sich wie ein Geweih: links schützt der Wald, rechts macht er stark. */
addMoment('woods_stag', {
  tick(w, _dt, m) {
    for (const p of up(w)) for (const [name, id, dur, text] of [['Die linke Stange', 'fortify', 150, 'Auf dem linken Weg schützt euch der Wald. Ihr haltet mehr aus!'], ['Die rechte Stange', 'empower', 150, 'Auf dem rechten Weg gibt euch der Wald Kraft. Ihr schlagt härter zu!']] as const) {
      const r = w.map.rooms.find((o) => o.name === name); if (!r || !inRoom(r, p, -2) || m.way && m.way !== name) continue; const first = !m.way; m.way = name; if (first) { tell(w, text, 'good'); fx(w, p, 'howl', 'spirit', 6); shake(w, p, 0.5); for (const o of up(w)) { w.status(o, id, dur); fx(w, o, 'shrine_bless', 'spirit', 3); } }
    }
  },
});

// ------------------------------------------------------------ Kapitel 1: freie Aufträge
/** Im letzten Kampf bricht der Biberdamm, und eine Welle spült die Verfolger aus dem Bachbett. */
addMoment('woods_letters', { tick(w, _dt, m) { const r = last(w); if (!questOf(w).marks[2]?.done || !lastWave(w, r.id) || !once(m, 'wave')) return; tell(w, 'Der Biberdamm bricht! Die Welle spült die Verfolger weg!', 'good'); shake(w, r, 0.8); sweep(w, r, Math.PI * 0.8, 'tidal_wave', 'ice', 0.6); } });
/** Maera wirft ein Büschel Schlafkraut ins Feuer, und die Angreifer gähnen mit ihr um die Wette. */
addMoment('woods_herbs', { tick(w, _dt, m) { const q = questOf(w), a = w.actor(w.mem.escort?.id); if (q.done < q.need || !a || a.dead || foes(w, a, 9).length < 3 || !once(m, 'yawn')) return; tell(w, 'Maera gähnt und wirft Schlafkraut in die Luft. Alle Gegner gähnen mit!', 'good'); fx(w, a, 'lullaby_note', 'spirit', 6); rings(w, a, 'shade_mist', 'spirit', { n: 4, status: [{ id: 'stun', dur: 4.5 }, { id: 'vulnerable', dur: 6 }] }); } });
/** Der Fuhrmann pfeift, und sein Maultier galoppiert mitten durch die Gegner. */
addMoment('woods_wagon', { tick(w, _dt, m) { const r = endRoom(w); if (questOf(w).done < questOf(w).need || !lastWave(w, r.id) || !once(m, 'mule')) return; tell(w, 'Der Fuhrmann pfeift, und sein Maultier galoppiert mitten durch die Gegner!', 'good'); shake(w, r, 0.6); sweep(w, r, -Math.PI / 4, 'crowd_run', 'physical', 0.5, 11, 0.6); } });
/** Beim Angriff auf den Karren platzt ein Mehlsack: Die Angreifer sehen nichts mehr. */
addMoment('woods_flour', { tick(w, _dt, m) { const r = endRoom(w), cart = w.mem.salvage?.last ? r : null; if (!cart || !lastWave(w, r.id) || !once(m, 'dust')) return; tell(w, 'Ein Mehlsack platzt! Die Angreifer sehen nur noch Weiß.', 'good'); shake(w, r, 0.4); rings(w, r, 'smoke', 'physical', { n: 4, status: [{ id: 'stun', dur: 3 }, { id: 'slow', dur: 7 }] }); } });
/** Die Signalfeuer sind gesehen worden: Vom Nachbarturm fliegen Pfeile auf die Angreifer. */
addMoment('woods_scouts', { tick(w, dt, m) { const r = endRoom(w), q = questOf(w); if (q.done < q.need || !fightIn(w, r.id) || !every(m, 'bow', dt, 5, 2)) return; if (once(m, 'told')) tell(w, 'Jemand hat die Signalfeuer gesehen! Vom Nachbarturm fliegen Pfeile auf eure Gegner.', 'good'); for (const a of foes(w, r, r.r + 3).slice(0, 3)) trap(w, a, 'arrow_rain', 'physical', 2.2, 1.8, [{ id: 'slow', dur: 1.5 }]); } });
/** Mit jeder zweiten Welle bricht ein Grabhügel auf. */
addMoment('woods_graves', { tick(w, _dt, m) {
  const h = w.mem.hold as { lit?: boolean; wave?: number } | undefined, r = last(w); if (!h?.lit || !h.wave || h.wave % 2 || m.hill === h.wave) return; m.hill = h.wave; const n = h.wave / 2, a = Math.PI * 1.25 + (n - 2) * 0.9, p = w.freeSpot(r.x + exact.sin(a) * r.r * 0.6, r.z + exact.cos(a) * r.r * 0.6, 0.6), f = fightIn(w, r.id);
  tell(w, n === 1 ? 'Der erste Grabhügel bricht auf!' : n === 2 ? 'Der zweite Grabhügel bricht auf!' : 'Der letzte Grabhügel bricht auf. Danach ist Ruhe!', 'bad'); shake(w, p, 0.8); fx(w, p, 'wall_crumble', 'physical', 4); for (let i = 0; i < 2; i++) { const s = w.freeSpot(p.x + i, p.z + i, 0.4), e = w.spawnEnemy('shadeling', s.x, s.z, { level: w.mem.level, look: 'emerge', roomId: r.id }); e.mem.alert = true; f?.ids.push(e.id); }
} });
/** Das Wasser aus dem Wehr läuft den Helden nach und reißt die Verfolger mit. */
addMoment('woods_roots', { tick(w, dt, m) { if (w.mem.chase === undefined || questOf(w).complete || !every(m, 'wash', dt, 3, 1.4)) return; if (once(m, 'told')) tell(w, 'Das Wasser aus dem Wehr reißt eure Verfolger mit!', 'good'); const q = behind(w, 4, 9); if (q) trap(w, q, 'geyser', 'ice', 3.2, 1.6, [{ id: 'slow', dur: 3 }]); } });
/** Das Getöse schreckt eine Schafherde auf, und sie rennt über die letzte Weide. */
addMoment('woods_greymaw', { tick(w, _dt, m) { const a = cornered(w, 0.2); if (!a || !once(m, 'herd')) return; const r = last(w); tell(w, 'Eine ganze Schafherde rennt über die Weide und Graumähne einfach um!', 'good'); shake(w, r, 0.8); sweep(w, r, Math.PI / 2, 'crowd_run', 'physical', 0.5, 9, 0.9); w.status(a, 'stun', 3); w.status(a, 'vulnerable', 5); } });
/** Ihr Lied verliert die Kraft: Wen sie ins Moor gelockt hat, der wacht auf und hilft. */
addMoment('woods_piper', { tick(w, _dt, m) { const a = cornered(w, 0.2), lead = up(w)[0]; if (!a || !lead || !once(m, 'wake')) return; const r = last(w); tell(w, 'Ihr Lied verstummt! Die Schlafwandler wachen auf und helfen euch.', 'good'); for (let i = 0; i < 3; i++) { const an = (i / 3) * TAU, p = w.freeSpot(r.x + exact.sin(an) * r.r * 0.6, r.z + exact.cos(an) * r.r * 0.6, 0.5), s = w.spawnSummon('spirit_guard', lead, p.x, p.z, 16); s.name = 'Schlafwandler'; s.npc = 'woodcutter'; fx(w, p, 'soul_rise', 'spirit', 1.6); } } });

// ------------------------------------------------------------ Rückwege
/** Die Zimmerleute nageln vor dem Bootshaus eine Barrikade zusammen. Dahinter seid ihr besser geschützt. */
addMoment('valtheris_carpenters', { tick(w, dt, m) { const r = endRoom(w), q = questOf(w); if (q.done < q.need || !fightIn(w, r.id)) return; if (once(m, 'built')) { tell(w, 'Die Zimmerleute nageln eine Barrikade zusammen. Im Kreis seid ihr besser geschützt!', 'good'); fx(w, r, 'chain_strain', 'physical', 3); glow(w, r, 5, 90, 'bulwark', 0.02); } if (every(m, 'hold', dt, 0.5, 0)) for (const p of up(w)) if (dist(p.x, p.z, r.x, r.z) < 5) w.status(p, 'fortify', 0.8); } });
/** Der Höhepunkt ist der Ablauf `swarm`. Dazu tut jeder gefundene Topf gut. */
addMoment('valtheris_honey', { mark(w, n) { const g = questOf(w).marks[n]!; if (!n) tell(w, 'Ihr probiert den Honig. Er schmeckt nach Sommer und tut richtig gut!', 'good'); glow(w, g, 3.6, 20, 'sun_patch', 0.04); } });
/** Die neuen Leute kommen den Helden mit Fackeln entgegen, und die Verlorenen weichen zurück. */
addMoment('valtheris_ambush', { tick(w, _dt, m) { if (w.mem.chase === undefined) return; const e = endRoom(w), l = last(w), p = up(w)[0]; if (!p || dist(p.x, p.z, e.x, e.z) > dist(l.x, l.z, e.x, e.z) * 0.6 || !once(m, 'torches')) return; tell(w, 'Die neuen Leute kommen euch mit Fackeln entgegen! Die Verlorenen weichen zurück.', 'good'); fx(w, p, 'ignition', 'fire', 6); rings(w, p, 'burning_ground', 'fire', { n: 6, hit: 1.4, push: 6, status: [{ id: 'stun', dur: 2.5 }] }); } });
/** Die Kutsche ist oben: Hunderte Briefe wirbeln durch die Luft, und einer ist für die Helden. */
addMoment('valtheris_post', { mark(w, n) { if (n !== 2) return; tell(w, 'Hunderte Briefe wirbeln durch die Luft. Auf einem steht: „Danke für alles!“', 'good'); for (const p of up(w)) { fx(w, p, 'shrine_bless', 'spirit', 4); w.heal(null, p, p.stats.maxHp * 0.3); w.status(p, 'empower', 40); } } });
/** Seine Hunde wachen auf und haben genug von ihm. */
addMoment('valtheris_poacher', { tick(w, dt, m) { const a = cornered(w, 0.22); if (!a) return; if (once(m, 'dogs')) { tell(w, 'Seine Hunde sind aufgewacht und beißen ihm in die Beine!', 'good'); fx(w, a, 'howl', 'physical', 5); w.status(a, 'stun', 2); } if (every(m, 'bite', dt, 1.6, 0.4)) { hurt(w, a, 0.06, 'physical'); w.status(a, 'slow', 1.8); } } });
/** Aus der Decke des hohlen Stamms tropft Harz. Gegner bleiben darin kleben. */
addMoment('sanctum_resin', { tick(w, dt, m) { const r = last(w); if (!questOf(w).marks[2]?.done || !fightIn(w, r.id) || !every(m, 'drip', dt, 5, 2)) return; if (once(m, 'told')) tell(w, 'Von oben tropft Harz! Die Gegner bleiben darin kleben.', 'good'); for (const a of foes(w, r, r.r + 2).slice(0, 3)) trap(w, a, 'wax_pool', 'physical', 2.4, 0.3, [{ id: 'root', dur: 2.6 }, { id: 'vulnerable', dur: 3 }]); } });
/** Die Sammler werfen am Rand des Pilzgrunds ihre Körbe um: Schlafpilze für alle. */
addMoment('sanctum_mushrooms', { tick(w, _dt, m) { const r = endRoom(w); if (questOf(w).done < questOf(w).need || !lastWave(w, r.id) || !once(m, 'basket')) return; tell(w, 'Die Sammler werfen ihre Körbe um. Lauter Schlafpilze! Die Gegner fallen um.', 'good'); rings(w, r, 'shade_mist', 'spirit', { n: 5, status: [{ id: 'stun', dur: 4 }, { id: 'vulnerable', dur: 6 }] }); } });
/** Am Kohlenweg reißen die Köhler den letzten Meiler auf, und die Glut fegt über den Platz. */
addMoment('ash_colliers', { tick(w, _dt, m) { const r = endRoom(w); if (questOf(w).done < questOf(w).need || !lastWave(w, r.id) || !once(m, 'burst')) return; tell(w, 'Die Köhler reißen den letzten Meiler auf! Die Glut fegt die Gegner weg.', 'good'); shake(w, r, 0.9); fx(w, r, 'ignition', 'fire', 6); rings(w, r, 'burning_ground', 'fire', { n: 6, hit: 2.2, push: 4, status: [{ id: 'burn', dur: 4 }] }); } });
/** Wo ein Riss zugeht, steigt ein Stück Wald aus der Tiefe. Auf dem frischen Moos erholt man sich. */
addMoment('cit_forest', { mark(w, n) { const g = markRooms(w)[n]!; tell(w, n ? 'Noch ein Stück Wald steigt aus der Tiefe auf!' : 'Ein Stück Wald steigt aus der Tiefe auf! Auf dem frischen Moos erholt ihr euch.', 'good'); shake(w, g, 0.9); fx(w, g, 'wall_crumble', 'physical', 6); glow(w, g, 5, 24, 'sun_patch', 0.05); rings(w, g, 'ground_wave', 'physical', { n: 4, push: 4, status: [{ id: 'stun', dur: 1.5 }] }); } });
