/**
 * Andere Spieler in der Zuflucht: Rechenzeit und Zeichenaufrufe mit und ohne 15 Besucher, dazu Bilder. Telefon quer, Stufe Mittel; keine halbe Minute Messung.
 * npx vite build && node e2e/besucher.mjs [--sek 3] [--bild ordner] [--nur-bild] [--schlicht: nur Grundausstattung, sonst trägt jeder andere Fundstücke mit eigener Gestalt]
 * Ohne Grafikkarte sind die Zeichenaufrufe beim Messen stillgelegt; gezählt werden sie trotzdem. Gemessen wird abwechselnd, damit fremde Last beide Seiten trifft; auf belegten Rechnern sagt P10 am meisten.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { launch, until, wait } from './spielserver.mjs';

const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, SEC = +opt('sek', '3'), shots = opt('bild', ''), PLAIN = a.includes('--schlicht'), dist = resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); try { const f = join(dist, p === '/' ? 'index.html' : p); if (!f.startsWith(dist)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
/** Sechzehn Menschen verschiedener Klasse und Ausrüstung laufen in ihrer Zuflucht umher; gemeldet wie vom Server, zehnmal je Sekunde. */
function crowd([n, plain]) {
  const SET = ['bark', 'stag', 'fernwitch', 'leaf', 'rampart', 'courier', 'court', 'mourner', 'shell', 'eel', 'coral', 'kelp', 'kiln', 'goad', 'tinder', 'cinder'], ARM = { greatsword: ['w_greatsword_briar', 'w_greatsword_judge'], hammer: ['w_hammer_rootmaul', 'w_hammer_anchor'], daggers: ['w_daggers_barkthorns', 'w_daggers_eelteeth'], shadowblades: ['w_shadowblades_moonsickles', 'w_shadowblades_undertow'], staff: ['w_staff_wispfork', 'w_staff_trident'], crystal: ['w_crystal_acorn', 'w_crystal_pearl'], soulstaff: ['w_soulstaff_crow', 'w_soulstaff_jelly'] };
  const gear = (i, w) => (plain ? {} : { gear: { weapon: ARM[w][(i >> 3) % 2], ...Object.fromEntries(['helm', 'chest', 'gloves', 'legs', 'boots'].map((s, k) => [s, `a_${s}_${SET[(i + k * (i % 3)) % SET.length]}`])) } });
  const app = window.__app, g = app.social.guests, me = app.session.world.actor(app.session.localId), CLS = ['guardian', 'shade', 'arcanist', 'soulcaller'], W = { guardian: ['greatsword', 'hammer'], shade: ['daggers', 'shadowblades'], arcanist: ['staff', 'crystal'], soulcaller: ['soulstaff', 'soulstaff'] }, T = ['#8a5cff', '#3f9ab8', '#b8503f', '#5f9a58', '#c09a3a'];
  clearInterval(window.__crowd); if (!n) { g.leave(); return; } const at = (i, t) => { const r = 2.2 + (i % 5) * 1.5, w = (i % 3 === 2 ? 0 : 0.9 / Math.sqrt(r)) * (i % 2 ? 1 : -1), b = i * 2.4 + t * w; return [me.x + Math.sin(b) * r, me.z + Math.cos(b) * r * 0.75, w ? b + (w > 0 ? Math.PI / 2 : -Math.PI / 2) : b + Math.PI]; };
  g.enter(1, Array.from({ length: n }, (_, i) => { const c = CLS[i % 4], [x, z, f] = at(i, 0); return { n: i + 1, id: `p${i}`, name: `Gast ${i}`, hero: { name: `Gast ${i}`, classId: c, level: 3 + i }, look: { weapon: W[c][(i >> 2) % 2], armorTier: 1 + ((i >> 2) % 3), weaponTier: 1 + ((i >> 2) % 3), tint: T[i % 5], ...gear(i, W[c][(i >> 2) % 2]) }, tint: i % 4, x, z, f, friend: i % 5 === 0, inParty: false }; }));
  const t0 = performance.now(); window.__crowd = setInterval(() => { const t = (performance.now() - t0) / 1000; g.move(Array.from({ length: n }, (_, i) => at(i, t)).map(([x, z, f], i) => [i + 1, Math.round(x * 100), Math.round(z * 100), Math.round(f * 100)])); }, 100);
}
const browser = await launch(), errors = []; let code = 0;
async function phone(blind) {
  const c = await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: blind ? 1 : 1.5, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message)); if (blind) await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await until(p, () => window.__app?.screen === 'title', null, 240000);
  await p.evaluate((blind) => { const r = window.__app.render; window.__app.updateSettings((s) => { s.quality = 'medium'; }); r.gov.frame = () => 'none'; r.gov.scale = blind ? 0.5 : 1; r.resize(); window.__app.createCharacter('Mira', 'guardian'); window.__app.enterHub(); }, blind); await until(p, () => window.__app.screen === 'game' && !window.__app.curtain?.up, null, 240000); return p;
}
/** Sind alle da? Die Modelle entstehen sonst in Scheiben von 2 ms je Bild; hier zählt nur das Ergebnis. */
const full = (n) => { const st = window.__app.render.stage; if (st.guests.figures.length === n) return true; st.run(400); return false; };
try {
  if (!a.includes('--nur-bild')) {
  const p = await phone(true); await wait(1500); const run = async (n) => { await p.evaluate(crowd, [n, PLAIN]); await until(p, full, n, 60000); await wait(700); return p.evaluate(async ([sec, n]) => {
    const r = window.__app.render, st = r.stage, draw = r.frame, sync = st.guests.sync, l = [], g = []; let calls = 0, tris = 0; r.frame = function (...x) { const t = performance.now(); draw.apply(r, x); l.push(performance.now() - t); calls = Math.max(calls, r.gl.info.render.calls); tris = Math.max(tris, r.gl.info.render.triangles); }; st.guests.sync = function (...x) { const t = performance.now(); try { return sync.apply(st.guests, x); } finally { g.push(performance.now() - t); } };
    const live = r.gl.info.reset; r.gl.info.reset = function () { calls = Math.max(calls, r.gl.info.render.calls); tris = Math.max(tris, r.gl.info.render.triangles); live.call(r.gl.info); };
    await new Promise((ok) => setTimeout(ok, sec * 1000)); r.frame = draw; st.guests.sync = sync; r.gl.info.reset = live; const m = (a, k) => +(a.sort((x, y) => x - y)[Math.floor(a.length * k)] ?? 0).toFixed(2); return { besucher: n, bilder: l.length, bildP10: m(l, 0.1), bildP50: m(l, 0.5), bildP95: m(l, 0.95), davonBesucherP10: m(g, 0.1), davonBesucherP50: m(g, 0.5), aufrufe: calls, dreiecke: tris, modelle: r.gl.info.memory.geometries };
  }, [SEC, n]); };
  for (const n of [0, 15, 0, 15]) console.log(JSON.stringify(await run(n))); await p.context().close();
  }
  if (shots) {
    const v = await phone(false); await v.evaluate(crowd, [15, PLAIN]); await until(v, full, 15, 240000); await wait(2500); await v.screenshot({ path: `${shots}/besucher-15.png` }); await v.addStyleTag({ content: '#ui { display: none !important; }' }); await wait(400); for (let i = 0; i < 3; i++) { await v.screenshot({ path: `${shots}/besucher-frei-${i}.png` }); await wait(300); }
    await v.evaluate(() => { const g = window.__app.social.guests; clearInterval(window.__crowd); for (let i = 1; i <= 8; i++) g.drop(i); window.__app.social.changed(); }); await wait(250); await v.screenshot({ path: `${shots}/besucher-gehen.png` });
  }
} catch (e) { code = 1; console.error(e); } finally { await browser.close(); server.close(); if (errors.length) console.log('Fehler:', errors); process.exit(code || (errors.length ? 1 : 0)); }
