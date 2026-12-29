/**
 * Schnellprüfung der freien Expeditionen über viele Startwerte: Wege, Umwege, Dichtheit, Wahrzeichen im Bild, Reihenfolge der Orte, Bauzeit.
 * `GEBIET=sanctum VON=1 BIS=60 npx vite-node tests/karten.frei.ts`
 */
import './helpers';
import type { RegionId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { bareLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { blockedRoads, spec } from './helpers';

const region = process.env.GEBIET as RegionId, from = Number(process.env.VON ?? 1), to = Number(process.env.BIS ?? 40), maps: LevelMap[] = [], names = new Map<string, number>(), bad: string[] = []; let ms = 0, slow = 0;
for (let seed = from; seed <= to; seed++) {
  const t = performance.now(), m = bareLevel(spec(region, seed)), d = performance.now() - t; ms += d; slow = Math.max(slow, d); maps.push(m); const mask = walkMask(m, 0.55), seen = flood(mask, m.w, m.spawn.x, m.spawn.z); for (const l of m.sea?.landings ?? []) flood(mask, m.w, l.x, l.z).forEach((v, i) => { if (v) (seen as Uint8Array)[i] = v; });
  for (const r of m.rooms) { names.set(r.name, (names.get(r.name) ?? 0) + 1); if (!reached(seen, m.w, r.x, r.z, 6)) bad.push(`${seed} ${r.name} nicht erreichbar`); if (r.tags.includes('leaky') && (r.type === 'boss' || r.type === 'elite')) bad.push(`${seed} ${r.name} undicht`); }
  for (const i of m.interactables) if (i.kind !== 'flotsam' && i.kind !== 'boat' && !reached(seen, m.w, i.x, i.z, i.radius + 1.3)) bad.push(`${seed} ${i.kind} in ${m.rooms.find((r) => r.id === i.roomId)?.name} nicht erreichbar`);
  if (!m.sea) for (const b of blockedRoads(m)) bad.push(`${seed} ${JSON.stringify(b)}`); const twice = m.rooms.map((r) => r.name).filter((n, i, l) => l.indexOf(n) !== i); if (twice.length) bad.push(`${seed} doppelt: ${twice.join(', ')}`);
}
/** Anteil gleicher Orte an gleicher Stelle des Wegs, zwei Startwerte nebeneinander */
let same = 0, all = 0; const order = (m: LevelMap) => [...m.rooms].sort((a, b) => a.depth - b.depth).map((r) => r.name); for (let i = 1; i < maps.length; i++) { const a = order(maps[i - 1]!), b = order(maps[i]!); a.forEach((n, k) => { if (/^(Das Orakelbecken|Der Schlittenhof|Vor dem Herzen|Halvars Pass|Deck der|Steg an der Küste|Die Geweihlichtung|Der Königshof|Saal vor der Kellertür)/.test(n)) return; all++; if (b[k] === n) same++; }); }
console.log(`${region}: ${maps.length} Karten, ${names.size} verschiedene Orte, gleicher Ort an gleicher Stelle ${((same / all) * 100).toFixed(1)} %, Bau Ø ${(ms / maps.length).toFixed(0)} ms, höchstens ${slow.toFixed(0)} ms`); console.log(bad.length ? bad.slice(0, 25).join('\n') : 'keine Fehler', bad.length);
