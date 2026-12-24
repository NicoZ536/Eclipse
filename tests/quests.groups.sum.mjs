// Fasst die Zeilen aus tests/quests.groups.ts zusammen: `node tests/quests.groups.sum.mjs messung.csv [art|gebiet]`
import { readFileSync } from 'node:fs';
const [file, by = 'art'] = process.argv.slice(2), SIZES = ['1', '2', '3', '4', 'same'], cells = new Map(), rows = new Set();
for (const l of readFileSync(file, 'utf8').split('\n')) {
  const [kind, region, size, , , , , phase, min, , downs, heads, stuck, xp] = l.split(','); if (!heads) continue; const row = by === 'art' ? kind : `${kind} ${region}`; rows.add(row);
  const c = cells.get(`${row}|${size}`) ?? { n: 0, won: 0, min: 0, downs: 0, stuck: 0, xp: 0 }; cells.set(`${row}|${size}`, c); c.n++; c.xp += Number(xp ?? 0); c.downs += downs / heads; if (stuck || phase === 'active') c.stuck++; if (phase === 'victory') { c.won++; c.min += Number(min); }
}
console.log(`| ${by === 'art' ? 'Art' : 'Art und Gebiet'} | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |\n| --- | --- | --- | --- | --- | --- |`);
for (const r of [...rows].sort()) console.log(`| ${r} | ${SIZES.map((s) => { const c = cells.get(`${r}|${s}`); return c ? `${Math.round((c.won / c.n) * 100)} % (${c.won}/${c.n}), ${(c.min / Math.max(1, c.won)).toFixed(1)} min, ${(c.downs / c.n).toFixed(1)} Stürze${c.xp ? `, ${Math.round(c.xp / c.n)} EP` : ""}${c.stuck ? `, ${c.stuck} fest` : ''}` : '–'; }).join(' | ')} |`);
