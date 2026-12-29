/**
 * Misst alle Handlungen einer Figur (Angriffe, Zauber, Fähigkeiten) und nennt, wo sie steif, ruckig oder ohne Gewicht wirken:
 *   node tools/modelle/schwung.mjs <kennung …> [--nur <handlung,…>] [--auffaellig] [--json ziel.json] [--phase 2]
 * Helden: guardian shade arcanist soulcaller (alle Waffen). Spalten siehe schwung.ts. Vorher und nachher vergleichen, dann im Bild ansehen (bewegung.mjs, figures.html?act=…).
 */
import { writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), take = (key, or) => { const i = args.indexOf(key); return i < 0 ? or : args.splice(i, 2)[1]; }, only = take('--nur', '').split(',').filter(Boolean), json = take('--json', ''), phase = +take('--phase', '1'), odd = args.includes('--auffaellig'), ids = args.filter((a) => !a.startsWith('--'));
if (!ids.length) { console.error('Aufruf: node tools/modelle/schwung.mjs <kennung …>'); process.exit(1); }
process.chdir(ROOT); const all = [];
await withTools(async (load) => {
  await (await load('posen.ts')).loadFigures(); const { actsOf, swing, doubts } = await load('schwung.ts'), { Vector3 } = await import('three');
  for (const id of ids) {
    const acts = actsOf(id).filter((a) => !only.length || only.includes(a.def.id)); console.log(`\n${id}: ${acts.length} Handlungen\n${'Handlung'.padEnd(26)} Zeiten         Ausholen Waffe m/s  Höchsttempo Hüfte/Brust/Hand/Waffe  starr  Ruck Gleiten Ausklang`);
    for (const { def, look } of acts) {
      const s = await swing(id, def, look, Vector3, phase), why = doubts(s); all.push({ ...s, why }); if (odd && !why.length) continue;
      console.log(`${s.act.padEnd(26)} ${s.time.map((t) => t.toFixed(2)).join('/')} ${(s.load * 100).toFixed(0).padStart(6)} % ${s.peak.toFixed(1).padStart(8)}   ${s.chain.map((t) => t.toFixed(0).padStart(5)).join(' ')} ms ${s.still.toFixed(0).padStart(12)} ${s.jolt.toFixed(0).padStart(5)} ${s.slide.toFixed(0).padStart(5)} ${s.ring.toFixed(2).padStart(8)}  ${why.join(', ')}`);
    }
  }
});
console.log(`\n${all.filter((s) => s.why.length).length} von ${all.length} auffällig`); if (json) writeFileSync(json, JSON.stringify(all)); process.exit(0);
