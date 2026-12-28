/**
 * Schnellprüfung einzelner Aufträge beim Umbau ihrer Karte: nichts steckt ineinander, alle Regeln aus docs/MISSIONEN.md, dazu der Spielroboter.
 * `QUEST=chain_home,frost_pass npx vite-node tests/karten.pruefen.ts` · `BOT=1` spielt allein, `BOT=1,4` auch zu viert · `SEED=5`
 */
import './helpers';
import { readFileSync } from 'node:fs';
import { usePace } from '../src/data/pace';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { check } from './overlap.check';
import { questCases } from './overlap.maps';
import { flaws, mapFlaws, MISSIONS, specOf } from './missions.rules';
import { humanMinutes } from './human';
import { playRun } from './world.bot';
import type { World } from '../src/sim/World';

usePace(true); const ids = process.env.QUEST!.split(','), sizes = (process.env.BOT ?? '').split(',').filter(Boolean).map(Number), seed = Number(process.env.SEED ?? 5), text = readFileSync(new URL('../docs/MISSIONEN.md', import.meta.url), 'utf8'), lines = text.slice(text.indexOf('## Aufträge und ihr eigener Höhepunkt')), PARTY = ['guardian', 'shade', 'arcanist', 'soulcaller'] as const;
for (const id of ids) {
  const m = MISSIONS.find((o) => o.id === id)!, bad = flaws(m, lines);
  for (let n = 1; n <= 3; n++) { const map = generateLevel(specOf(m, n * 7919)), seen = flood(walkMask(map, 0.55), map.w, map.spawn.x, map.spawn.z); for (const i of map.interactables) if (!i.data?.trail && !reached(seen, map.w, i.x, i.z, i.radius + 1.2)) bad.push(`${i.kind} nicht erreichbar`); for (const r of map.rooms) { if (!reached(seen, map.w, r.x, r.z, 6)) bad.push(`Raum ${r.name} nicht erreichbar`); if (r.tags.includes('leaky')) bad.push(`Raum ${r.name} undicht`); } bad.push(...mapFlaws(m, map)); }
  try { check(questCases().filter((c) => c.name.startsWith(`${id}@`))); } catch (e) { bad.push(...((e as { actual?: string[] }).actual ?? [String(e)])); }
  console.log(`${id}: ${bad.length ? [...new Set(bad)].join('\n  ') : 'sauber'}`);
  for (const n of sizes) {
    /* Was länger als zwei Sekunden im Gesperrten liegt oder steht: Beute, Helden, Begleiter, Gegner */
    const since = new Map<string, number>(), sunk = new Set<string>(); let loot = 0;
    const watch = (w: World) => { if (w.state.tick % 15) return; for (const [k, q] of [...w.state.pickups.map((o) => [`Beute ${o.kind} ${o.id}`, o] as const), ...w.state.actors.filter((o) => !o.dead).map((o) => [`${o.team} ${o.kind} ${o.id}`, o] as const)]) { loot = Math.max(loot, w.state.pickups.length); if (!w.map.solid[Math.floor(q.z) * w.map.w + Math.floor(q.x)]) { since.delete(k); continue; } const t = since.get(k) ?? w.state.time; since.set(k, t); if (w.state.time - t > 2) sunk.add(`${k.replace(/ \d+$/, '')} bei ${q.x.toFixed(0)}/${q.z.toFixed(0)}`); } };
    const r = playRun({ watch, region: m.site.region, seed, ...(n > 1 ? { party: PARTY.slice(0, n) as never } : { cls: 'guardian', companion: 'c_healer' }), level: m.level + 3, maxMin: 25, quest: specOf(m, seed).quest }); console.log(`  zu ${n}: ${r.phase}, Bot ${r.minutes.toFixed(1)} min, Mensch ${humanMinutes(r).min.toFixed(1)} min, Stürze ${r.downs} ${r.stuck}, bis ${loot} Beutestücke, im Gesperrten: ${sunk.size ? [...sunk].join("; ") : "nichts"}`);
  }
}
