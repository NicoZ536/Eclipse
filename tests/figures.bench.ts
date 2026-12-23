/**
 * Messstand für die Rechenzeit der Bewegung: 30 Figuren im Gefecht (laufen, wenden, schlagen, einstecken), ohne Grafik und ohne Simulation, immer derselbe Ablauf.
 * npx rolldown tests/figures.bench.ts --platform node --format esm --file /tmp/bewegung.mjs && node /tmp/bewegung.mjs [Bilder je Sekunde] [Figur]
 * Zeigt Millisekunden je Bild und die Summe aller Knochenlagen: Bleibt sie gleich, hat ein Umbau am Bild nichts geändert. Zum Vergleich zwei Fassungen abwechselnd laufen lassen, einzelne Läufe schwanken um einige Prozent.
 */
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const FOES = ['lost', 'cursed_knight', 'shadow_hunter', 'mist_witch', 'soul_eater', 'colossus', 'shadeling', 'thorn_beast', 'ruin_archer', 'drowned', 'ash_fiend', 'eclipse_knight'], HEROES = [['guardian', 'sword_shield'], ['shade', 'daggers'], ['arcanist', 'staff'], ['soulcaller', 'soulstaff']] as const, ACTS = ['attack1', 'attack2', 'heavy', 'thrust', 'cast'];
const args = (globalThis as unknown as { process: { argv: string[] } }).process.argv, fps = +(args[2] ?? 60), only = args[3], dt = 1 / fps;
const cast = Array.from({ length: 30 }, (_, i) => {
  const hero = only ? HEROES.find(([id]) => id === only) : HEROES[i], id = only ?? hero?.[0] ?? FOES[i % FOES.length]!;
  const a: any = { ...IDLE_ACTOR, id: i, kind: hero ? 'player' : 'enemy', team: hero ? 'heroes' : 'foes', defId: id, look: hero ? { weapon: hero[1], armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 1e6, stamina: 100, statuses: [], elite: [], intent: { targetId: 1, aimX: 0, aimZ: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } };
  return { a, f: createFigure(a as Actor, qualityFor('medium')) as any, x: i, z: 0, yaw: 0, dir: i, next: i * 0.11, end: 0, seq: 1 };
});
let now = 0;
function frame() {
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
}
const run = (sec: number) => { for (let k = 0; k < sec * fps; k++) frame(); }, times: number[] = [];
run(8); for (let r = 0; r < 12; r++) { const t = performance.now(); run(4); times.push((performance.now() - t) / (4 * fps)); } times.sort((a, b) => a - b);
let sum = 0; for (const { f: { S } } of cast) for (let i = 0; i < S.n; i++) sum += S.p[i].x + S.p[i].y * 3 + S.p[i].z * 7 + S.q[i].x + S.q[i].w;
console.log(`${fps} Bilder, ${only ?? 'gemischt'}: ${times[1]!.toFixed(3)} ms je Bild (Median ${times[6]!.toFixed(3)}), Lagen ${sum.toFixed(5)}`);
