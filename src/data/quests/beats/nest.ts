/** Brut: Drei Brutstellen rufen immer neue Gegner. Zerschlagt ihre leuchtenden Kerne, dann ist Ruhe. Bei der Jagd schützen zwei Kerne die Beute. */
import { exact } from '../../../core/exact';
import type { EnemyId } from '../../../contracts/ids';
import type { World } from '../../../sim/World';
import { Enemies, reg } from '../../../sim/registry';
import { thingDef } from '../../../sim/ai/bosses/captain';
import { foeRoom } from '../../../sim/party';
import { healOrb } from '../../../sim/world/api';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import { banish, fx } from '../../events/kit';
import { foesHere, say } from './kit';

reg(Enemies, { ...thingDef('beat_core', 'Brutkern', 'Ruft immer neue Gegner. Zerschlage ihn zuerst.', 780, 0.9), scale: 1.35, brain: 'beat_core' });
/** Abstand zwischen zwei Rufen desselben Kerns, s; so viele laufen höchstens herum */ const CALL = 7.5, MOST = 5; /** Danach ermüden die Kerne und rufen immer seltener, s: Wer allein und mit wenig Schaden kämpft, käme sonst nie zum Kern durch */ const TIRED = 120;
const pause = (t: number) => CALL * (1 + Math.max(0, t - TIRED) / 40);
const cores = (w: World, b: Beat) => ((b.mem.cores ?? []) as { id: number; k: number }[]).filter((c) => { const a = w.actor(c.id); return !!a && !a.dead; });
addBeat('nest', {
  near: 2, call: 'Zerschlagt die Brutkerne, sonst kommen immer mehr!',
  place(p) { spots(p, p.hunt ? 2 : Math.max(2, Math.min(4, p.opts.count ?? 3)), { from: 0.5, to: 0.78, gap: 7, clear: 1.6 }).forEach((at, k) => beatThing(p, 'nest', at, { look: p.opts.look ?? p.looks.nest, k, radius: 1.2 })); },
  start(w, b) {
    b.mem.cores = thingsOf(w, b, 'nest').map((i, n) => { const a = w.spawnEnemy('beat_core', i.x, i.z, { level: w.mem.level, look: 'emerge', roomId: b.room.id }); a.x = a.px = i.x; a.z = a.pz = i.z; a.mem.alert = a.mem.alarmed = true; b.mem[`c${i.data.k}`] = 1.5 + n * 2.2; return { id: a.id, k: i.data.k }; }); b.mem.brood = []; b.mem.all = b.mem.cores.length;
  },
  update(w, b) {
    const l = cores(w, b), q = b.quarry ? w.actor(b.quarry) : null; for (const i of thingsOf(w, b, 'nest')) if (i.state === 0 && !l.some((c) => c.k === i.data.k)) { i.state = 2; fx(w, i, 'wall_crumble', 'physical', 2.4); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.35 }); healOrb(w, i.x, i.z, 0.12); if (l.length) say(w, b.opts.line ? `Das war Nummer ${b.mem.all - l.length} von ${b.mem.all}!` /* Särge, Meiler, Zelte: nicht überall sind es Brutkerne */ : l.length === 1 ? 'Noch ein Brutkern!' : `Noch ${l.length} Brutkerne!`, 'info'); }
    if (q && l.length) w.status(q, 'fortify', 0.4);
    if (!l.length) { banish(w, b.mem.brood, 'shadow'); if (!b.quarry) endBeat(w, b); return; }
    for (const c of l) {
      if (b.t < (b.mem[`c${c.k}`] ?? 0)) continue; b.mem[`c${c.k}`] = b.t + pause(b.t); const brood = (b.mem.brood as number[]).filter((id) => { const o = w.actor(id); return !!o && !o.dead; }).length; /* auch wer den Helden aus dem Raum gefolgt ist: Sonst käme beim Zurückweichen endlos Nachschub */ if (Math.max(brood, foesHere(w, b).length - l.length) >= MOST + w.players.length || foeRoom(w) < 1) continue; const a = w.actor(c.id)!, n = w.players.length > 2 ? 3 : 2; fx(w, a, 'summon_circle', 'shadow', 1.6);
      for (let k = 0; k < n; k++) { const an = exact.atan2(b.room.x - a.x, b.room.z - a.z) + (k - (n - 1) / 2) * 0.8, e = w.spawnEnemy((b.opts.foe as EnemyId) ?? b.looks.brood, a.x + exact.sin(an) * 2, a.z + exact.cos(an) * 2, { level: w.mem.level, look: 'emerge', roomId: b.room.id }); e.mem.alert = true; if (b.looks.frail) { e.stats.maxHp = e.hp = Math.max(1, Math.round(e.stats.maxHp * b.looks.frail)); e.scale *= 0.85; } b.mem.brood.push(e.id); }
    }
  },
  aim(w, b) { if (b.quarry) return null; const l = cores(w, b), p = w.players.find((o) => w.isAlive(o)) ?? b.room, at = l.map((c) => w.actor(c.id)!).sort((x, y) => exact.hypot(x.x - p.x, x.z - p.z) - exact.hypot(y.x - p.x, y.z - p.z))[0]; return { text: `${b.opts.line ?? 'Zerschlagt die Brutkerne'} (${(b.mem.all ?? 3) - l.length}/${b.mem.all ?? 3})`, at: at ?? b.room }; },
  end(w, b) { for (const c of cores(w, b)) w.removeActor(c.id); banish(w, b.mem.brood ?? [], 'shadow'); },
});
