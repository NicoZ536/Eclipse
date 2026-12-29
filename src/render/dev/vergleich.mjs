/**
 * Bildvergleich vorher/nachher: feste Szenen je Region mit festem Zufall und fester Uhr, Pixel für Pixel wiederholbar.
 * node src/render/dev/vergleich.mjs <ordner> [--baum pfad] [--regions woods,hub] [--q medium] [--szenen ruhe,lauf,fahrt,dinge,kampf,boss,fenster] [--geraet quer|handy|iphone|pc|hd]   danach   python3 src/render/dev/vergleich.py <vorher> <nachher> [bogen.png]
 * fahrt: zwölf Bilder eines Laufs mit Zoomfahrt. Gleichen sie Bild für Bild der alten Fassung, taucht auch in Bewegung nichts auf oder ab.
 * dinge: neben jeder Art Interaktionsobjekt der Karte einmal gestanden (höchstens zwölf).
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { asPhone, VIEWS } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; };
const root = take('baum', process.cwd()), regions = take('regions', 'hub,woods,valtheris,sanctum,ashlands,citadel').split(','), device = take('geraet', 'quer'), size = VIEWS[device], q = take('q', size.q), want = take('szenen', 'ruhe,lauf,kampf,boss,fenster').split(','), out = a[0]; mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// Der Weg zur Szene wird nur gerechnet (`dry`), gezeichnet werden die letzten Bilder: zwei, damit auch die halbe Schattenrate frisch ist
const SCENES = {
  ruhe: () => { __dev.look('r1', 1, 0, 20); }, lauf: () => { const s = __dev.map.spawn; __dev.look([s.x, s.z], 1, 0, 6); for (let i = 1; i <= 40; i++) { __dev.go(s.x - i * 0.12, s.z - i * 0.05); __dev.step(1, 1 / 30); } },
  fenster: () => { const p = __dev.hidden(1)[0]; if (p) __dev.look([p[0], p[1]], 1, 0, 24); }, kampf: () => { __dev.partyLoad('crowd', { sec: 4, dry: true }); }, boss: () => { __dev.partyLoad('boss', { sec: 4, dry: true }); },
};
/** Abschnitt i des Laufs: rund 1,8 m vom Start auf den ersten Raum zu, dabei fährt der Zoom hinaus und zurück */
const DRIVE = (i) => { const s = __dev.map.spawn, q = __dev.map.rooms[1] ?? __dev.map.rooms[0], l = Math.hypot(q.x - s.x, q.z - s.z) || 1, at = (n) => [s.x + ((q.x - s.x) / l) * n * 0.18, s.z + ((q.z - s.z) / l) * n * 0.18]; if (!i) __dev.look(at(0), 1, 0, 6); for (let n = i * 10; n < i * 10 + 10; n++) { __dev.go(...at(n)); __dev.render.rig.zoom = 1 + 0.3 * Math.sin(n / 19); __dev.step(1, 1 / 30); } };
/** Neben dem i-ten Gegenstand; der Held steht zur Kamera hin davor */
const THING = (i) => { const seen = new Set(), l = __dev.map.interactables.filter((o) => { const k = o.kind + (o.kind === 'quest' ? o.data.look : ''); return !seen.has(k) && seen.add(k); }).slice(0, 12), o = l[i % l.length]; __dev.look([o.x + 1.3, o.z + 0.9], 1, 0, 24); };
for (const region of regions) for (const party of [false, true]) {
  const names = want.filter((n) => (n === 'kampf' || n === 'boss') === party && !(party && region === 'hub')); if (!names.length) continue;
  for (const part of party ? names.map((n) => [n]) : [names]) { // Kämpfe je auf frischer Seite
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', region, e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) { bad++; console.log('Fehler', region, m.text().slice(0, 600)); } });
    if (device === 'handy' || device === 'iphone') await asPhone(page);
    await page.addInitScript(() => { let s = 1, u = 1; Error.stackTraceLimit = 14; Math.random = () => { /* Kennungen neuer Three-Objekte, Probefiguren und Muster aus dem Laden dürfen den Zufall des Spiels nicht verschieben */ if (/generateUUID|warm\.ts|preload|createInteractables|createGates/.test(new Error().stack)) { u = (u * 16807) % 2147483647; return u / 2147483647; } s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let n = 0; performance.now = () => (n += 0.01); });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real${party ? '&party' : ''}&q=${q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
    for (const n of part.flatMap((n) => (n === 'fahrt' || n === 'dinge' ? Array.from({ length: 12 }, (_, i) => n + String(i).padStart(2, '0')) : [n]))) { await page.evaluate(() => { window.__post = __dev.render.post; __post.render = () => {}; }); if (n.startsWith('fahrt')) await page.evaluate(DRIVE, +n.slice(5)); else if (n.startsWith('dinge')) await page.evaluate(THING, +n.slice(5)); else await page.evaluate(SCENES[n]); /* im selben Zug lesen: ohne Umweg über die Seite, exakt das gezeichnete Bild */ const url = await page.evaluate(() => { delete __post.render; __dev.step(2, 1 / 30); return document.getElementById('game').toDataURL('image/png'); }); writeFileSync(`${out}/${region}-${n}.png`, Buffer.from(url.slice(22), 'base64')); } await page.close();
  }
}
console.log('Fehler:', bad); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
