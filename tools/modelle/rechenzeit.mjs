/**
 * Rechenzeit der Bewegung je Figur und Bild mit den Modelldateien des Spiels, ohne Grafik: immer derselbe Ablauf aus Laufen, Wenden, Schlagen und Einstecken.
 *   node tools/modelle/rechenzeit.mjs [kennung …] [--bilder 60] [--sekunden 3] [--zahl 12] [--waffe hammer] [--stufe 3]
 * Ohne Kennung: die vier Helden. Zeigt µs je Figur und Bild (bestes Achtel und Mitte vieler kurzer Durchgänge: Störungen von außen fallen so heraus) und die Summe aller Knochenlagen: Bleibt sie gleich, hat ein Umbau am Bild nichts geändert.
 * Nichts anderes daneben laufen lassen; zwei Fassungen abwechselnd messen.
 */
import { withTools } from './start.mjs';

const args = process.argv.slice(2), take = (key, or) => { const i = args.indexOf(key); return i < 0 ? or : args.splice(i, 2)[1]; };
const fps = +take('--bilder', 60), seconds = +take('--sekunden', 3), count = +take('--zahl', 12), weapon = take('--waffe', ''), tier = +take('--stufe', 3), ids = args.length ? args : ['guardian', 'shade', 'arcanist', 'soulcaller'];
const WEAPONS = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' }, ACTS = ['attack1', 'attack2', 'heavy', 'thrust', 'cast'], dt = 1 / fps;
await withTools(async (load) => {
  await (await load('posen.ts')).loadFigures(); const { createFigure } = await load('/../../src/render/figures/index.ts'), { IDLE_ACTOR } = await load('/../../src/render/figures/figure.ts'), { qualityFor } = await load('/../../src/render/quality.ts');
  for (const id of ids) {
    let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const hero = id in WEAPONS;
    const cast = Array.from({ length: count }, (_, i) => {
      const a = { ...IDLE_ACTOR, id: i, kind: hero ? 'player' : 'enemy', team: hero ? 'heroes' : 'foes', defId: id, look: hero ? { weapon: weapon || WEAPONS[id], armorTier: tier, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 1e6, stamina: 100, statuses: [], elite: [], intent: { targetId: 1, aimX: 0, aimZ: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } };
      return { a, f: createFigure(a, qualityFor('medium')), x: i, z: 0, yaw: 0, dir: i, next: i * 0.11, end: 0, seq: 1 };
    });
    let now = 0;
    const frame = () => {
      now += dt;
      for (const o of cast) {
        const { a, f } = o; a.anim.t += dt; if (a.action && (a.action.t += dt) > o.end) a.action = null;
        if (now > o.next) {
          const r = Math.random(); o.next = now + 0.9 + Math.random() * 0.8;
          if (r < 0.55) { a.action = { id: 't', phase: 'windup', t: 0, windup: 0.4, active: 0.12, recover: 0.35, aim: o.yaw, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; o.end = 0.87; a.anim = { clip: ACTS[(Math.random() * ACTS.length) | 0], t: 0, dur: 0.87, seq: ++o.seq }; } else o.dir += (Math.random() - 0.5) * 2;
          if (Math.random() < 0.5) { a.hp -= 5; f.jolt(Math.random() * 6, 1); }
        }
        const v = a.action ? 0 : 3; if (!a.action && a.anim.clip !== 'run') a.anim = { clip: 'run', t: 0, dur: 0, seq: ++o.seq };
        o.yaw += Math.atan2(Math.sin(o.dir - o.yaw), Math.cos(o.dir - o.yaw)) * 0.15; o.x += Math.sin(o.dir) * v * dt; o.z += Math.cos(o.dir) * v * dt; f.root.position.set(o.x, 0, o.z); f.root.rotation.y = o.yaw; f.update(a, dt, null);
      }
    };
    const run = (sec) => { for (let k = 0; k < sec * fps; k++) frame(); }, times = [];
    run(6); for (let r = 0; r < seconds * 40; r++) { const t = performance.now(); run(0.2); times.push(((performance.now() - t) * 1000) / (Math.ceil(0.2 * fps) * count)); } times.sort((a, b) => a - b);
    let sum = 0; for (const { f: { S } } of cast) for (let i = 0; i < S.n; i++) sum += S.p[i].x + S.p[i].y * 3 + S.p[i].z * 7 + S.q[i].x + S.q[i].w;
    console.log(`${id}: ${times[times.length >> 3].toFixed(1)} µs je Figur und Bild (Mitte ${times[times.length >> 1].toFixed(1)}), Lagen ${sum.toFixed(5)}`); for (const o of cast) o.f.dispose();
  }
});
process.exit(0);
