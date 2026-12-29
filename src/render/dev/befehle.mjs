/**
 * Zeichenbefehle, Dreiecke, Netzspeicher und Rechenzeit der Umgebung je Karte, ohne Browser und Grafikkarte, siehe befehle.ts.
 * Je Karte ein eigener Prozess, drei zugleich.
 * node src/render/dev/befehle.mjs [--karten woods,hub3,quest:woods_fog] [--seed 7] [--q medium] [--hoch] [--json datei] [--teile]      hub0 bis hub3 = Ausbaustufen der Zuflucht; alle = jedes Gebiet, --auftraege dazu jeder Auftragsabschnitt
 */
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => a.includes('--' + n);
const ALL = 'woods,valtheris,sanctum,ashlands,citadel,frostcrown,lightsands,skychain,mistsea,undercity,morningland,hub0,hub3', maps = take('karten', ALL).split(','), seed = +take('seed', '7'), tier = take('q', 'medium'), json = take('json', '');
const say = (n, t) => `${n} ${String(Math.round(t.cmds)).padStart(5)} Befehle ${String(Math.round(t.items)).padStart(5)} Dinge ${String(Math.round(t.kinds)).padStart(5)} Listen ${String(Math.round(t.tris / 1000)).padStart(4)}k  draußen ${Math.round(t.outItems)} (${Math.round(t.outTris / 1000)}k)`;
if (flag('eine')) { // Kindprozess
  const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), { countMap } = await server.ssrLoadModule('/src/render/dev/befehle.ts');
  const n = maps[0], k = /^hub(\d)$/.exec(n), b = k ? +k[1] : 0, r = countMap(n, { regionId: k ? 'hub' : n, seed, difficulty: 'wanderer', buildings: { smithy: b, archive: b, sanctuary: b, market: b, training: b, portal: b } }, tier, flag('hoch') ? 393 / 852 : 852 / 393);
  process.stdout.write('\n#' + JSON.stringify(r), () => process.exit(0));
} else {
  const rows = new Array(maps.length), queue = maps.map((n, i) => [n, i]), self = process.argv[1];
  const one = ([n, i]) => new Promise((done) => { const c = spawn(process.execPath, [self, '--eine', '--karten', n, '--seed', String(seed), '--q', tier, ...(flag('hoch') ? ['--hoch'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let text = ''; c.stdout.on('data', (d) => (text += d)); c.on('close', () => { const at = text.lastIndexOf('\n#'); if (at < 0) console.log(`${n}: kein Ergebnis`); else rows[i] = JSON.parse(text.slice(at + 2)); done(); }); });
  await Promise.all([0, 1, 2].map(async () => { for (let q; (q = queue.shift()); ) await one(q); }));
  const ok = rows.filter(Boolean), sum = (f) => ok.reduce((s, r) => s + f(r), 0) / ok.length;
  for (const r of ok) { console.log(`${r.name.padEnd(12)} ${say('Bild', r.image)} | ${say('Schatten', r.shadow)} | höchstens ${r.maxCmds}, ${Math.round(r.maxTris / 1000)}k | ${r.mb.toFixed(1)} MB | ${r.cpuMs} ms`); if (flag('teile')) console.log('   ' + Object.entries(r.parts).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')); }
  console.log(`Mittel: ${sum((r) => r.image.cmds).toFixed(1)} + ${sum((r) => r.shadow.cmds).toFixed(1)} Befehle, ${Math.round(sum((r) => r.image.tris))} + ${Math.round(sum((r) => r.shadow.tris))} Dreiecke, ${sum((r) => r.mb).toFixed(1)} MB, ${sum((r) => r.cpuMs).toFixed(4)} ms`);
  if (json) writeFileSync(json, JSON.stringify(ok, null, 1)); process.exit(ok.length === maps.length ? 0 : 1);
}
