/**
 * Baut jede Karte einmal hier (wie der Dienst) und einmal im Browser und vergleicht sie Bit für Bit: node e2e/karten-gleich.mjs [--start 7,11,23] [--nur mistsea] [--schalter --no-opt,…].
 * KERN=webkit baut im Kern von Safari.
 * Im Zusammenspiel baut jedes Gerät die Karte selbst (tests/world.same.test.ts). Bei einer Abweichung steht dabei, was genau anders ist und ob ein zweiter Bau am selben Ort sie wiederholt.
 */
import { cpus } from 'node:os';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const arg = (name, or) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]; };
const seeds = arg('--start', '7,11,23').split(',').map(Number), only = arg('--nur', ''), flags = arg('--schalter', '');
process.env.VITE_ETAPPEN ??= 'alle'; // auch die Karten noch nicht freigegebener Etappen
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch(flags ? { args: [`--js-flags=${flags.replaceAll(',', ' ')}`] } : {}), page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/LICENSE`).catch(() => {});

/** Läuft hier und im Browser: baut alle Karten, merkt sich ihren Text und gibt nur die Prüfsummen zurück. */
const build = ([generateLevel, m], [seeds, only]) => {
  const sum = (t) => { let h = 2166136261; for (let k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619) >>> 0; return h; };
  const cases = [...m.hubCases(), ...m.prologCases(), ...m.regionCases(seeds), ...m.doorCases(), ...m.earlyCases(), ...seeds.flatMap((s) => m.questCases(s).map((c) => ({ ...c, name: `${c.name} ${s}` })))].filter((c) => c.name.includes(only));
  const text = new Map(); globalThis.__karten = { text, again: (name) => JSON.stringify(generateLevel(cases.find((c) => c.name === name).spec)) };
  return cases.map((c) => { const l = generateLevel(c.spec), t = JSON.stringify(l); text.set(c.name, t); return { name: c.name, sum: sum(t), props: l.props.length, things: l.interactables.length }; });
};
const paths = ['/src/sim/world/generator.ts', '/tests/overlap.maps.ts'], [gen, maps] = await Promise.all(paths.map((p) => server.ssrLoadModule(p)));
const here = build([gen.generateLevel, maps], [seeds, only]);
const there = await page.evaluate(async ([code, paths, rest]) => { const [gen, maps] = [await import(/* @vite-ignore */ paths[0]), await import(/* @vite-ignore */ paths[1])]; return (0, eval)(`(${code})`)([gen.generateLevel, maps], rest); }, [build.toString(), paths, [seeds, only]]);

console.log(`${cpus()[0]?.model} · Node ${process.version} · ${process.env.KERN === 'webkit' ? 'WebKit' : 'Chromium'} ${browser.version()}`);
/** Was nur in einer der beiden Listen steht */
const missing = (a, b) => { const left = new Map(); for (const x of b) { const t = JSON.stringify(x); left.set(t, (left.get(t) ?? 0) + 1); } return a.filter((x) => { const t = JSON.stringify(x), n = left.get(t) ?? 0; if (n) left.set(t, n - 1); return !n; }); };
const show = (l) => l.slice(0, 6).map((x) => `      ${JSON.stringify(x)}`).join('\n') + (l.length > 6 ? `\n      … und ${l.length - 6} weitere` : '');
const bad = here.flatMap((h, k) => (h.sum === there[k].sum ? [] : [[h, there[k]]]));
console.log(`${here.length} Karten, ${bad.length} verschieden, davon ${bad.filter(([h, t]) => h.props !== t.props || h.things !== t.things).length} mit anderer Zahl an Dingen`);
for (const [h, t] of bad.slice(0, 15)) {
  console.log(`${h.name}: Requisiten ${h.props}/${t.props}, Gegenstände ${h.things}/${t.things}`);
  const mine = globalThis.__karten.text.get(h.name), [theirs, second] = await page.evaluate((n) => [globalThis.__karten.text.get(n), globalThis.__karten.again(n)], h.name), a = JSON.parse(mine), b = JSON.parse(theirs);
  console.log(`   zweiter Bau: Browser ${second === mine ? 'jetzt wie hier' : second === theirs ? 'wieder anders als hier' : 'noch einmal anders'}, hier ${globalThis.__karten.again(h.name) === mine ? 'unverändert' : 'VERÄNDERT'}`);
  for (const key of Object.keys(a)) if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) {
    if (!Array.isArray(a[key])) { const x = a[key] ?? {}, y = b[key] ?? {}, at = Object.keys(x).filter((i) => JSON.stringify(x[i]) !== JSON.stringify(y[i])); console.log(`   ${key}: ${at.length} Stellen, zuerst ${at.slice(0, 5).map((i) => `${i}: ${JSON.stringify(x[i])?.slice(0, 80)}/${JSON.stringify(y[i])?.slice(0, 80)}`).join(' · ')}`); continue; }
    const mineOnly = missing(a[key], b[key]), theirsOnly = missing(b[key], a[key]); console.log(`   ${key}: erste andere Stelle ${a[key].findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(b[key][i]))}`); if (mineOnly.length) console.log(`    nur hier (${mineOnly.length})\n${show(mineOnly)}`); if (theirsOnly.length) console.log(`    nur im Browser (${theirsOnly.length})\n${show(theirsOnly)}`);
  }
}
await browser.close(); await server.close(); process.exit(bad.length ? 1 : 0);
