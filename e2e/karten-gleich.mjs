/** Baut jede Karte einmal hier (wie der Dienst) und einmal im Browser und vergleicht sie Bit für Bit: node e2e/karten-gleich.mjs [--start 7,11,23]. Im Zusammenspiel baut jedes Gerät die Karte selbst (tests/world.same.test.ts). */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const i = process.argv.indexOf('--start'), seeds = (i < 0 ? '7,11,23' : process.argv[i + 1]).split(',').map(Number);
process.env.VITE_ETAPPEN ??= 'alle'; // auch die Karten noch nicht freigegebener Etappen
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/LICENSE`).catch(() => {});
const build = async ([gen, maps, list]) => {
  const { generateLevel } = await import(/* @vite-ignore */ gen), m = await import(/* @vite-ignore */ maps), sum = (t) => { let h = 2166136261; for (let k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619) >>> 0; return h; };
  return [...m.hubCases(), ...m.prologCases(), ...m.regionCases(list), ...m.doorCases(), ...m.earlyCases(), ...list.flatMap((s) => m.questCases(s).map((c) => ({ ...c, name: `${c.name} ${s}` })))].map((c) => { const l = generateLevel(c.spec); return [c.name, sum(JSON.stringify(l)), l.props.length, l.interactables.length]; });
};
const paths = ['/src/sim/world/generator.ts', '/tests/overlap.maps.ts'], m = await Promise.all(paths.map((p) => server.ssrLoadModule(p))); globalThis.__maps = m;
const here = await (async () => { const { generateLevel } = m[0], k = m[1], sum = (t) => { let h = 2166136261; for (let n = 0; n < t.length; n++) h = Math.imul(h ^ t.charCodeAt(n), 16777619) >>> 0; return h; }; return [...k.hubCases(), ...k.prologCases(), ...k.regionCases(seeds), ...k.doorCases(), ...k.earlyCases(), ...seeds.flatMap((s) => k.questCases(s).map((c) => ({ ...c, name: `${c.name} ${s}` })))].map((c) => { const l = generateLevel(c.spec); return [c.name, sum(JSON.stringify(l)), l.props.length, l.interactables.length]; }); })();
const there = await page.evaluate(build, [...paths, seeds]), bad = here.filter((h, k) => h[1] !== there[k][1]).map((h) => { const t = there.find((o) => o[0] === h[0]); return `${h[0]}: Requisiten ${h[2]}/${t[2]}, Gegenstände ${h[3]}/${t[3]}`; });
console.log(`${here.length} Karten, ${bad.length} verschieden, davon ${bad.filter((b) => { const [, a, c, d, e] = b.match(/ (\d+)\/(\d+), \D*(\d+)\/(\d+)$/); return a !== c || d !== e; }).length} mit anderer Zahl an Dingen`); if (bad.length) console.log(bad.slice(0, 15).join('\n'));
await browser.close(); await server.close(); process.exit(bad.length ? 1 : 0);
