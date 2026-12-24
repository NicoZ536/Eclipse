/**
 * Eigene Abläufe der Wälder.
 * `swarm`: Bienenkörbe stehen im Raum. Stößt ein Held einen um, fliegt der Schwarm von Gegner zu Gegner; Helden lässt er in Ruhe.
 * `spores`: Große Schlafpilze platzen, sobald jemand hineinläuft. Gegner schlafen ein, Helden werden nur langsam: Wer sie hineinlockt, hat leichtes Spiel.
 */
import type { Actor, Zone } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { battle, crush, running, say, troops } from './kit';

/** So lange jagt ein Schwarm, s; Stich alle … s; so weit fliegt er zum nächsten Gegner, m */ const BUZZ = 11, STING = 0.7, FLY = 14;
const prey = (w: World, x: number, z: number, but = 0): Actor | null => w.nearest(x, z, FLY, (a) => a.team === 'foes' && !a.dead && !!a.mem.alert && a.id !== but);
/** Hängt sich an einen Gegner und wechselt, sobald er fällt */
function swarm(w: World, by: Actor, at: { x: number; z: number }) {
  const first = prey(w, at.x, at.z); if (!first) return; let next = STING;
  w.spawnZone({ look: 'moth_dust', element: 'poison', team: 'heroes', ownerId: by.id, x: at.x, z: at.z, shape: { k: 'circle', r: 1.9 }, life: BUZZ, tags: ['beat'], mem: { goal: first.id, onTick: (v: World, z: Zone, dt: number) => {
    let a = v.actor(z.mem.goal); if (!a || a.dead) { a = prey(v, z.x, z.z) ?? undefined; if (!a) return; z.mem.goal = a.id; }
    const d = dist(a.x, a.z, z.x, z.z), step = Math.min(d, 7.5 * dt); if (d > 0.05) { z.x += ((a.x - z.x) / d) * step; z.z += ((a.z - z.z) / d) * step; }
    if ((next -= dt) > 0 || d > 2) return; next = STING; crush(v, a, 0.09, 'poison', 0.02); if (!a.dead) v.status(a, 'slow', 1);
  } } });
}
addBeat('swarm', {
  call: 'Stoßt die Bienenkörbe um! Die Bienen stechen nur die Gegner.',
  place(p) { spots(p, Math.max(3, Math.min(5, p.opts.count ?? 4)), { from: 0.4, to: 0.72, gap: 5 }).forEach((at, k) => beatThing(p, 'hive', at, { look: p.opts.look ?? 'beehive', k, prompt: p.opts.prompt ?? 'Bienenkorb umstoßen', hold: 0.4, body: true, scale: 1.3 })); },
  start(w, b) { battle(w, b, troops(w, b, 1, 0.95), { onSpawn: (_w, a) => { a.stats.maxHp = Math.round(a.stats.maxHp * 1.25); a.hp = a.stats.maxHp; } }); },
  update(w, b) { if (!b.quarry && !running(w, b)) endBeat(w, b); },
  can: (w, _b, i) => i.state === 0 && !!prey(w, i.x, i.z),
  use(w, _b, i, by) { i.state = 2; i.prompt = ''; fx(w, i, 'break_crate', 'physical', 1.4); swarm(w, by, i); },
  aim(w, b) { if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)) ?? b.room, i = thingsOf(w, b, 'hive').filter((o) => o.state === 0).sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0]; return { text: i ? b.opts.line ?? 'Stoßt die Bienenkörbe um' : 'Besiegt die Übrigen', at: i ?? b.room }; },
});

/** Auslöser und Wolke in m, Zündzeit, Schlaf der Gegner, Pause bis zum Nachwachsen in s */ const STEP = 1.5, CLOUD = 3.5, PUFF = 0.45, DOZE = 4, GROW = 13;
addBeat('spores', {
  call: 'Vorsicht, Schlafpilze! Lockt die Gegner hinein, dann schlafen sie ein.',
  place(p) { spots(p, Math.max(3, Math.min(6, p.opts.count ?? 5)), { from: 0.3, to: 0.72, gap: 4.6, clear: 1.2 }).forEach((at, k) => beatThing(p, 'cap', at, { look: p.opts.look ?? 'mushroom_glow', k, radius: 1, scale: 2.4, data: { ring: STEP } })); },
  start(w, b) { b.mem.naps = 0; battle(w, b, troops(w, b, 1, 1), { onSpawn: (_w, a) => { a.stats.maxHp = Math.round(a.stats.maxHp * 1.2); a.hp = a.stats.maxHp; } }); },
  update(w, b) {
    for (const i of thingsOf(w, b, 'cap')) {
      const key = `c${i.data.k}`; if (i.state === 1) { if (b.t > b.mem[key]) i.state = 0; continue; }
      if (b.t < 1 || !w.state.actors.some((a) => w.isAlive(a) && a.kind !== 'summon' && dist(a.x, a.z, i.x, i.z) < STEP + a.radius * 0.5)) continue; i.state = 1; b.mem[key] = b.t + GROW;
      w.spawnZone({ look: 'shade_mist', element: 'spirit', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r: CLOUD }, arm: PUFF, life: 1.6, tags: ['beat'], mem: { onArm: (v: World, z: Zone) => {
        let n = 0; for (const a of v.query(z.x, z.z, CLOUD, (o) => v.isAlive(o))) if (a.team === 'foes') { const tough = !!a.boss || !!a.midboss || a.elite.length > 0; v.status(a, 'stun', tough ? DOZE * 0.4 : DOZE); v.status(a, 'vulnerable', DOZE + 1); n++; } else if (a.kind !== 'summon' && a.action?.id !== 'dodge') v.status(a, 'slow', 2);
        if (n > 1 && b.mem.naps++ < 2) say(v, `${n} Gegner schlafen. Jetzt!`, 'good');
      } } });
    }
    if (!b.quarry && !running(w, b)) endBeat(w, b);
  },
  aim: (w, b) => { if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)) ?? b.room, i = thingsOf(w, b, 'cap').filter((o) => o.state === 0).sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0]; return { text: b.opts.line ?? 'Lockt die Gegner in die Schlafpilze', at: i ?? b.room }; },
});
