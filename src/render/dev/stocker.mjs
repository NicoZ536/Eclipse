/**
 * Ruckelsuche: führt je Region und Stufe alles vor, was die Registries der Simulation kennen, und meldet nach dem Laden jedes Bild, das stehen bleiben könnte.
 * node src/render/dev/stocker.mjs [--regions woods,hub] [--q medium,high] [--nur Weg,Boss] [--laeufe 2] [--grenze 8] [--baum pfad] [--bericht datei.json] [--wechsel] [--zeichnen]
 * Gemeldet werden: neue Programme und Zeichenzustände, neue Geometrien, Texturen und Bildpuffer, Uploads über 64 KB, Warten auf den Grafikprozess, Bilder mit JS-Zeit über
 * --grenze ms und dem Dreifachen der Mitte. Zeitfunde zählen nur, wenn sie in allen Läufen am selben Bild auftreten: Der Ablauf ist fest (Zufall, Schrittweite),
 * was nur einmal auftritt, ist Speicherbereinigung oder Last des Rechners und steht getrennt. Zeichenaufrufe werden sonst nur gezählt (--zeichnen führt sie aus).
 * --wechsel misst stattdessen Titelbild, Kartenwechsel, Rückkehr und Stufenwechsel. Ende mit 1 bei Funden.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
import { blame, spur } from './spur.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); return i >= 0 && !!a.splice(i, 1); };
const root = take('baum', process.cwd()), regions = take('regions', 'hub,woods,valtheris,sanctum,ashlands,citadel').split(','), tiers = take('q', 'medium,high').split(','), only = take('nur', ''), runs = +take('laeufe', '2'), limit = +take('grenze', '8'), file = take('bericht', ''), swap = flag('wechsel'), real = flag('zeichnen');
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), report = []; let bad = 0;
const seed = () => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; Error.stackTraceLimit = 16; };
const kb = (b) => (b ? ` ${(b / 1024).toFixed(0)} KB` : ''), who = (q) => [q.owner || (typeof q.who === 'string' ? q.who : ''), q.name ? `${q.name} ${q.len ?? ''}` : '', q.size ?? '', kb(q.kind === 'geometrie' ? q.sum : q.bytes).trim(), q.ms ? `${q.ms} ms` : '', q.stack?.length ? `← ${q.stack.join(' ← ')}` : ''].filter(Boolean).join(' · ');
/** gleiche Funde zusammenfassen, mit erstem Bild und Anzahl. Die Attribute einer Geometrie zählen als ein Fund. */
const bare = (q) => (q.owner || q.who || '').toString().replace(/ · [^·]*$/, ''), group = (l) => { const m = new Map(); for (const q of l) { const k = `${q.kind}|${q.kind === 'programm' ? `${q.name}${q.text}${q.who}` : q.kind === 'zeichenzustand' ? q.name + q.len + q.state : q.kind === 'geometrie' ? bare(q) || q.label : (q.owner || q.who || '') + (q.stack?.[0] ?? '')}`, e = m.get(k); if (e) { e.n++; e.bytes = Math.max(e.bytes ?? 0, q.bytes ?? 0); e.sum += q.bytes ?? 0; } else m.set(k, { ...q, ...(q.kind === 'geometrie' ? { owner: bare(q) } : {}), n: 1, sum: q.bytes ?? 0 }); } return [...m.values()]; };
const open = async (region, q) => {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: real ? 2 : 1 }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) console.log('Konsole', m.text().slice(0, 300)); });
  await page.addInitScript(seed); await page.addInitScript(spur, { draw: real }); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&party&q=${q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 }); return page;
};
for (const q of tiers) for (const region of regions) {
  if (swap) { const page = await open(region, q); console.log(`\n== Wechsel ${region} ${q}\n${(await page.evaluate(() => { __st = __dev.stocker(); return __st.switches(); })).join('\n')}`); await page.close(); continue; }
  const all = [];
  for (let k = 0; k < runs; k++) {
    const page = await open(region, q), cdp = await page.context().newCDPSession(page); await page.evaluate(() => { window.__st = __dev.stocker(); }); const acts = (await page.evaluate(() => __st.acts)).filter((n) => !only || only.split(',').includes(n) || n === 'Ankunft'); const first = await page.evaluate(() => __spur.list.length), slow = [], clock = {};
    for (const act of acts) { // je Abschnitt ein Profil, sonst werden sie zu groß
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
      const { anchor, times } = await page.evaluate((act) => { const t0 = performance.now(); (function __anker() { while (performance.now() - t0 < 25); })(); const n = __st.times.length; __st.play(act); return { anchor: t0, times: __st.times.slice(n) }; }, act), { profile } = await cdp.send('Profiler.stop');
      const ms = times.map((t) => t[2] - t[1]).sort((x, y) => x - y), mid = ms[ms.length >> 1] ?? 0, hot = times.filter((t) => t[2] - t[1] > Math.max(limit, mid * 3)), why = blame(profile, anchor, hot.map((t) => [t[1], t[2]]), clock); hot.forEach((t, i) => slow.push({ frame: t[0], ms: +(t[2] - t[1]).toFixed(1), mid: +mid.toFixed(1), label: t[3], parts: t[4], events: t[5], ...why[i] }));
      if (!k) all.mid = { ...(all.mid ?? {}), [act]: [times.length, +mid.toFixed(2), +(ms[Math.floor(ms.length * 0.99)] ?? 0).toFixed(1), +(ms.at(-1) ?? 0).toFixed(1)] };
    }
    // Die ersten beiden Bilder gehören noch zum Laden: Vorwärmbild und erstes echtes Bild
    const o = await page.evaluate((first) => ({ list: __spur.list.slice(first).filter((q) => q.frame > 2), cover: __st.cover(), frames: __spur.frame }), first); all.push({ ...o, slow }); await page.close();
  }
  const [one, ...rest] = all, mate = (r, s) => r.slow.find((x) => Math.abs(x.frame - s.frame) <= 1 && x.label === s.label), /* der schnellste Lauf zählt: Rechnerlast macht Bilder nur langsamer */ firm = one.slow.filter((s) => rest.every((r) => mate(r, s))).map((s) => rest.map((r) => mate(r, s)).reduce((b, x) => (x.ms < b.ms ? x : b), s)), loose = one.slow.length - firm.length, l = group(one.list), of = (k) => l.filter((q) => q.kind === k), late = of('programm').length + of('zeichenzustand').length;
  bad += l.filter((x) => x.kind !== 'geloescht').length + firm.length; report.push({ region, q, funde: l, langsam: firm, einmalig: loose, abdeckung: one.cover, zeiten: all.mid });
  console.log(`\n== ${region} ${q}: ${one.frames} Bilder, ${runs} Läufe\nZeit je Abschnitt (Bilder, Mitte, 99 %, größtes in ms): ${Object.entries(all.mid).map(([k, v]) => `${k} ${v.join('/')}`).join(' · ')}`); void late;
  for (const [k, t] of [['programm', 'Neue Programme'], ['geloescht', 'Verworfene Programme'], ['zeichenzustand', 'Neue Zeichenzustände'], ['geometrie', 'Neue Geometrien'], ['textur', 'Neue Texturen'], ['ziel', 'Neue Bildpuffer'], ['puffer', 'Puffer über 64 KB'], ['texturdaten', 'Texturdaten über 64 KB'], ['warten', 'Warten auf den Grafikprozess']]) { const m = of(k); if (!m.length) continue; console.log(`-- ${t}: ${m.length} (${m.reduce((s, x) => s + x.n, 0)}×${m.some((x) => x.sum) ? `, ${(m.reduce((s, x) => s + x.sum, 0) / 1048576).toFixed(1)} MB` : ''})`); for (const x of m.sort((p, r) => (r.sum || 0) - (p.sum || 0)).slice(0, 40)) console.log(`   Bild ${x.frame}${x.n > 1 ? ` ×${x.n}` : ''} [${x.label}] ${who(x)}${x.state ? `\n      ${x.state}` : ''}${x.defs ? `\n      ${[...new Set(x.defs.split(' '))].join(' ')}` : ''}`); }
  console.log(`-- Langsame Bilder: ${firm.length} wiederholbar, ${loose} einmalig (Speicherbereinigung, Rechnerlast)`); for (const s of [...firm].sort((x, y) => y.ms - x.ms).slice(0, 60)) console.log(`   Bild ${s.frame} ${s.ms} ms (Mitte ${s.mid}${s.gc ? `, Bereinigung ${s.gc}` : ''}) [${s.label}] ${s.parts} | ${s.events}\n      ${s.self?.join(' · ') ?? ''}\n      ${(s.all ?? []).filter((x) => /\.ts /.test(x) && !/stockplan|Renderer/.test(x)).slice(0, 12).join(' < ')}`);
  console.log('-- Abdeckung', JSON.stringify(one.cover, null, 1));
}
if (file) writeFileSync(file, JSON.stringify(report)); console.log(`\nFunde: ${bad}`); await browser.close(); await server.close(); rmSync(`${root}/${cacheDir}`, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
