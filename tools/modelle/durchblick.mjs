/**
 * Misst, wo man durch Figuren hindurchsieht (tools/durchblick.ts), in allen Netzstufen:
 *   node tools/modelle/durchblick.mjs [kennung …] [--ab 100] [--json ziel.json] [--teile 4] [--beute]     --ab: nur Stellen ab so vielen cm² nennen; --beute: getragene Gegenstände statt Figuren; Kennungen auch als Anfang (`guardian/`)
 */
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), take = (key, or) => { const i = args.indexOf(key); return i < 0 ? or : args.splice(i, 2)[1]; };
const from = +take('--ab', 100), json = take('--json', ''), parts = +take('--teile', 4), part = +take('--teil', -1), goods = args.includes('--beute'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
if (part < 0) {
  const self = fileURLToPath(import.meta.url), all = (await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((done, fail) => {
    const got = [], child = fork(self, [...args, '--teile', `${parts}`, '--teil', `${i}`]); child.on('message', (m) => got.push(m)); child.on('exit', (code) => (code ? fail(new Error(`Teil ${i} brach ab`)) : done(got)));
  })))).flat().sort((a, b) => b.area - a.area);
  for (const f of all) if (f.area >= from) console.log(`${f.area.toFixed(0).padStart(5)} cm² ${f.name} ${f.stage}, Blick ${f.yaw.toFixed(1)}/${f.el.toFixed(2)}, bei ${f.at.map((x) => x.toFixed(2)).join(' ')}, ${f.bone} #${f.color}${f.file ? ' (Datei)' : ''}`);
  console.log(`${all.length} Netze gemessen`); if (json) writeFileSync(json, JSON.stringify(all)); process.exit(0);
}
await withTools(async (load) => {
  await (await load('posen.ts')).loadFigures(); const { subjects, wares, measure } = await load('durchsicht.ts');
  const read = (name) => { const path = `src/render/imported/close/${name}.bin`; return existsSync(path) ? new Uint8Array(readFileSync(path)) : null; };
  const list = (goods ? wares() : subjects()).filter((s) => !names.length || names.some((a) => s.name === a || (a.endsWith('/') && s.name.startsWith(a)))).filter((_, i) => i % parts === part);
  for (const s of list) for (const f of measure(s, read, goods)) process.send(f);
});
process.disconnect(); process.exit(0);
