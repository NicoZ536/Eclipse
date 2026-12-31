/**
 * Die festen Szenen aus bildlast.mjs in WebKit. Zwei Läufe desselben Standes sind bildgleich, also lassen sich zwei Stände vergleichen. Braucht einen laufenden Entwicklungsserver.
 *
 *   [W=852 H=393 ZEIT=8] node e2e/webkit-szenen.mjs <port> <ordner> <zusatz zur Adresse oder -> <hub|woods|gefecht|boss:woods|gebiet:mistsea …>
 *
 * ZEIT: so oft 20 Bilder stoppen (Zeichnen je Bild und Prozessorzeit). Das Zeichnen selbst macht hier der Prozessor, darum dafür ein kleines Fenster nehmen.
 */
import http from 'node:http'; import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { webkit } from './webkit.mjs';
const [port, out, variant, ...names] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const src = readFileSync(new URL('./bildlast.mjs', import.meta.url), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const still = cut('const still = ', '/** iPhone 15 Pro, quer').replace('const still = ', '').trim().replace(/;$/, ''), late = cut('const late = ', 'const COUNT = 15').replace('const late = ', '').trim().replace(/;$/, ''), /* Bild des Holzschilds abwarten */ scenes = new Function(cut('const COUNT = 15', 'const sceneOf') + '; return SCENES;')();
const proxy = http.createServer((q, r) => { const h = { ...q.headers, host: `127.0.0.1:${port}`, 'accept-encoding': 'identity' }, p = http.request({ host: '127.0.0.1', port, path: q.url, method: q.method, headers: h }, (a) => { if (!/text\/html/.test(a.headers['content-type'] ?? '')) { r.writeHead(a.statusCode, a.headers); a.pipe(r); return; } const l = []; a.on('data', (b) => l.push(b)); a.on('end', () => { const t = Buffer.concat(l).toString().replace(/<head>/i, `<head><script>window.__now = performance.now.bind(performance); window.__err = []; addEventListener('error', (e) => __err.push(String(e.message))); for (const k of ['error', 'warn']) { const f = console[k]; console[k] = (...x) => { __err.push(k + ': ' + x.map(String).join(' ').slice(0, 300)); f.apply(console, x); }; } (${still})();</script>`); r.writeHead(a.statusCode, { 'content-type': 'text/html' }); r.end(t); }); }); p.on('error', () => { r.writeHead(502); r.end(); }); q.pipe(p); });
await new Promise((ok) => proxy.listen(0, '127.0.0.1', ok));
const cpu = () => { const o = {}; for (const p of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) { try { const s = readFileSync(`/proc/${p}/stat`, 'utf8'), n = /\((.*)\)/.exec(s)[1], f = s.slice(s.lastIndexOf(')') + 2).split(' '); if (/^WebKit(Web|GPU)Pro/.test(n)) o[n] = (o[n] ?? 0) + (+f[11] + +f[12]) * 10; } catch {} } return o; };
for (const name of names) {
  const [k, v] = name.split(':'), s = typeof scenes[k] === 'function' ? scenes[k](v) : scenes[k], b = await webkit({ port: 4480 + Math.floor(Math.random() * 400), width: +(process.env.W ?? 852), height: +(process.env.H ?? 393) });
  try {
    await b.go(`http://127.0.0.1:${proxy.address().port}/${s.url}&q=medium${variant === '-' ? '' : '&' + variant}`); for (let i = 0; i < 100 && !(await b.run('return !!window.__dev || window.__ready !== undefined')); i++) await b.wait(1000);
    await b.run(`(${s.set})(); await (${late})(); (${s.run})(4);`); await b.run(`(${s.run})(15);`);
    const png = await b.run(`${s.film ? '__still(12)' : '__dev.step(1, 1 / 30)'}; return document.getElementById('game').toDataURL('image/png')`); writeFileSync(`${out}/${name.replace(':', '-')}.png`, Buffer.from(png.split(',')[1], 'base64'));
    let t = ''; if (process.env.ZEIT) { const a = cpu(), r = await b.run(`const R = __dev.render, f = R.frame.bind(R), l = []; R.frame = (...x) => { const t = __now(); f(...x); l.push(__now() - t); }; for (let i = 0; i < ${+process.env.ZEIT}; i++) (${s.run})(20); l.sort((a, b) => a - b); return { n: l.length, mitte: l[l.length >> 1], zehn: l[Math.floor(l.length * 0.1)], summe: l.reduce((a, b) => a + b, 0) }`), z = cpu(); t = JSON.stringify(r) + ' CPU ms je Bild ' + Object.keys(z).map((k) => `${k} ${((z[k] - (a[k] ?? 0)) / r.n).toFixed(2)}`).join(', '); }
    console.log(name, variant, t, JSON.stringify((await b.run('return [...new Set(__err)].slice(0, 6)'))));
  } catch (e) { console.log(name, variant, 'FEHLER', String(e.message).slice(0, 600)); } finally { await b.end(); }
} proxy.close();
