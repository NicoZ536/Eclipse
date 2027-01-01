/**
 * Was kostet LAUFEN mehr als STEHEN? Derselbe Weg, ohne Gegner: abwechselnd anderthalb Sekunden laufen und stehen bleiben, am gebauten Spiel, in WebKit (Kern von Safari) und Chromium.
 *
 *   npx vite build --minify false --outDir <bau>
 *   node e2e/laufen.mjs <bau> [andererBau …] [--kern webkit|chromium] [--gebiet woods,hub] [--runden 20] [--warm 600] [--art zeit|zahl] [--weg hin|quer|kehrt|rolle] [--ohne-finger] [--dichte 1] [--spitzen 12] [--spur ordner] [--json datei]
 *
 * --art zeit: Rechenzeit je Bild und Teil, Mittel und Spitzen, dazu angelegter Speicher (Chromium). Mehrere Bauten laufen nebeneinander und wechseln sich je Abschnitt ab.
 * --art zahl: was an WebGL und an 2D-Leinwände geht, gezählt je Bild (bildlast/zaehler.js), dazu die Schreibzugriffe auf Stile. Zeiten stimmen dann nicht.
 * --spur: nur mit einem Bau. Stichprobenmesser von JavaScriptCore oder V8 läuft mit und nennt zu jeder Spitze, welche Funktionen darin rechneten. Die Zeiten sind dann nicht vergleichbar.
 * --weg: hin = durch die Räume mit Pausen (Standard); quer = ohne Pause durch die ganze Karte; kehrt = alle 20 Bilder umkehren; rolle = quer, dazu alle 50 Bilder ausweichen. Bei den letzten dreien fehlt das Stehen.
 * Ein Finger liegt beim Laufen am Joystick und meldet sich zweimal je Bild (120-mal je Sekunde, wie am iPhone); --ohne-finger lässt ihn weg.
 * Gezeichnet wird nicht: Die Zeit der Grafikkarte misst dieses Werkzeug nicht.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path';
import { closeStage, FINISHED, openTitle } from './hauptfaden/buehne.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1); };
const core = take('kern', 'webkit'), AREAS = take('gebiet', 'woods').split(','), ROUNDS = +take('runden', 20), WARM = +take('warm', 600), KIND = take('art', 'zeit'), WAY = take('weg', 'hin'), SCALE = +take('dichte', 1), TOP = +take('spitzen', 12), OUT = take('json', ''), TRAIL = take('spur', ''), FINGER = !flag('ohne-finger'), builds = args.map((p) => resolve(p)); if (!builds.length) builds.push(resolve('dist'));
const WALK = 90, REST = 75, SETTLE = 30, f = (v, n = 2) => (v ?? 0).toFixed(n), sum = (l) => l.reduce((a, b) => a + b, 0), q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? 0; };
const counter = readFileSync(new URL('./bildlast/zaehler.js', import.meta.url), 'utf8');

/** Läuft in der Seite vor dem Spiel (nur --art zahl): 2D-Leinwände und Stile */
function surfaces() {
  const S = (window.__flaechen = { on: false, now: {}, ids: new Map() }), add = (k, v = 1) => { if (S.on) S.now[k] = (S.now[k] ?? 0) + v; }, C = CanvasRenderingContext2D.prototype;
  const name = (c) => { let n = S.ids.get(c); if (!n) S.ids.set(c, (n = `${c.closest?.('.minimap') ? 'Kleine Karte' : c.className || 'lose'} ${c.width}x${c.height}`)); return n; };
  for (const k of ['drawImage', 'fill', 'stroke', 'fillRect', 'clearRect', 'clip', 'putImageData', 'getImageData', 'fillText']) { const g = C[k]; C[k] = function (...a) { add(`2D ${name(this.canvas)} ${k}`); return g.apply(this, a); }; }
  const style = CSSStyleDeclaration.prototype, set = style.setProperty; style.setProperty = function (k, v, p) { add(`Stil ${k}`); return set.call(this, k, v, p); };
  const who = (e) => `${e?.nodeName?.toLowerCase() ?? '?'}.${String(e?.getAttribute?.('class') ?? '').split(' ').slice(0, 2).join('.')}`; window.__beobachte = () => new MutationObserver((l) => { for (const m of l) add(`DOM ${m.type === 'attributes' ? m.attributeName : m.type} ${who(m.type === 'characterData' ? m.target.parentElement : m.target)}`); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  for (const [o, k] of [[Element.prototype, 'getBoundingClientRect']]) { const g = o[k]; o[k] = function (...a) { add(`Messen ${k}`); return g.apply(this, a); }; } const cs = window.getComputedStyle; window.getComputedStyle = (...a) => { add('Messen getComputedStyle'); return cs(...a); };
}

/** Läuft in der Seite, sobald die Welt steht: Weg suchen und die Hauptschleife in feste Schritte zwingen */
function stage({ finger, way, count }) {
  const app = __app, s = app.session, w = s.world, r = app.render, me = w.actor(s.localId), H = (window.__lauf = {}), map = s.map, hub = w.state.run.phase === 'hub'; delete s.update; app.arriving = 0; r.gov.frame = () => 'none'; r.gov.idle = () => 'none'; r.meter.after = () => {}; window.__seed(11);
  const W = map.w, free = Uint8Array.from(map.solid, (_, i) => { const x = i % W, z = (i / W) | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (x + a < 0 || x + a >= W || z + b < 0 || z + b >= map.h || map.solid[(z + b) * W + x + a] === 1) return 0; return 1; }), open = (i) => free[i] === 1; for (const p of map.props) if (p.collide) { const r = p.collide * (p.scale || 1) + 0.7; for (let z = Math.floor(p.z - r); z <= p.z + r; z++) for (let x = Math.floor(p.x - r); x <= p.x + r; x++) if (x >= 0 && z >= 0 && x < W && z < map.h && Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < r) free[z * W + x] = 0; }
  /** Breitensuche von a nach b über freie Zellen */
  const route = (a, b) => { const from = new Int32Array(free.length).fill(-1), list = [a]; from[a] = a; for (let k = 0; k < list.length && from[b] < 0; k++) { const i = list[k]; for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const j = i + d; if (j < 0 || j >= free.length || from[j] >= 0 || !open(j) || (Math.abs(d) > 1 && Math.abs(d) !== W && !(open(i + Math.sign(d) * W) && open(j - Math.sign(d) * W)))) continue; from[j] = i; list.push(j); } } if (from[b] < 0) return []; const out = []; for (let i = b; i !== a; i = from[i]) out.push(i); return out.reverse(); };
  const near = (x, z) => { let best = -1, bd = 1e9; for (let i = 0; i < free.length; i++) if (open(i)) { const d = (i % W + 0.5 - x) ** 2 + (((i / W) | 0) + 0.5 - z) ** 2; if (d < bd) { bd = d; best = i; } } return best; };
  const stops = hub ? [[12, 0], [0, 12], [-12, 0], [0, -12]].map(([x, z]) => near(map.spawn.x + x, map.spawn.z + z)) : map.rooms.map((q) => near(q.x ?? q.cx, q.z ?? q.cz)), start = near(me.x, me.z); let path = [], at = start; for (let lap = 0; lap < (hub ? 12 : 3); lap++) for (const b of lap % 2 && !hub ? [...stops].reverse() : stops) { const p = route(at, b); if (p.length) { path.push(...p); at = b; } }
  const points = path.map((i) => [i % W + 0.5, ((i / W) | 0) + 0.5]); H.weite = points.length; let k = 0, n = 0, mode = 'stehen', dir = [0, 0], back = 1, stuck = 0, lx = me.x, lz = me.z;
  const steer = (i) => {
    i.mx = i.mz = 0; i.buttons = 0; i.targetId = 0; if (mode !== 'laufen' || !points.length) return; if (way === 'kehrt' && n % 20 === 0) back = -back;
    const on = k; while (Math.hypot(points[k][0] - me.x, points[k][1] - me.z) < 1.2) { k = (k + back + points.length) % points.length; if (k === on) break; }
    if (Math.hypot(me.x - lx, me.z - lz) < 0.02) stuck++; else stuck = 0; lx = me.x; lz = me.z; if (stuck > 30) { me.x = me.px = points[k][0]; me.z = me.pz = points[k][1]; stuck = 0; H.gesetzt = (H.gesetzt ?? 0) + 1; }
    const dx = points[k][0] - me.x, dz = points[k][1] - me.z, d = Math.hypot(dx, dz) || 1, t = 0.25; dir = [dir[0] + (dx / d - dir[0]) * t, dir[1] + (dz / d - dir[1]) * t]; const l = Math.hypot(...dir) || 1; i.mx = dir[0] / l; i.mz = dir[1] / l; if (way === 'rolle' && n % 50 === 10) { i.buttons = 4; me.stamina = me.stats.maxStamina; }
  };
  const sample = app.input.sample.bind(app.input); app.input.sample = (a, b) => { const i = sample(a, b); steer(i); return i; };
  // Finger am Joystick: 120 Meldungen je Sekunde, der Daumen zittert um Bruchteile eines Punkts
  const canvas = document.getElementById('game'), X = 120, Y = innerHeight - 110; let held = false; const say = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y }));
  const thumb = () => { if (!finger) return; if (mode !== 'laufen') { if (held) { say('pointerup', X, Y); held = false; } return; } if (!held) { say('pointerdown', X, Y); held = true; } const a = Math.atan2(dir[1], dir[0]) + 0.785; for (let j = 0; j < 2; j++) { const e = (n * 2 + j) * 0.37; say('pointermove', X + Math.cos(a) * 50 + Math.sin(e) * 0.7, Y + Math.sin(a) * 50 + Math.cos(e * 1.3) * 0.7); } };
  let inner = 0, cur = {}; const timed = (o, name, part) => { const g = o?.[name]; if (!g) return; o[name] = function (...x) { const outer = inner, t = performance.now(); inner = 0; try { return g.apply(this, x); } finally { const d = performance.now() - t; cur[part] = (cur[part] ?? 0) + d - inner; inner = outer + d; } }; };
  if (!count) { timed(w, 'step', 'sim'); timed(r, 'frame', 'bild'); timed(r, 'handle', 'effekte'); timed(r.stage, 'sync', 'figuren'); timed(r.env, 'update', 'umgebung'); timed(r.fx, 'update', 'effekte'); timed(r.post, 'render', 'zeichnen'); timed(r.sight.it, 'update', 'fenster'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app, 'emit', 'anzeige'); }
  const frame = app.frame.bind(app); app.frame = () => {}; const hop = new MessageChannel(), next = () => new Promise((ok) => { hop.port1.onmessage = ok; hop.port2.postMessage(0); }), F = window.__flaechen; window.__beobachte?.(); const heap = () => performance.memory?.usedJSHeapSize ?? 0;
  H.run = async (todo, kind) => {
    mode = kind; const out = [], L = window.__last; if (count) L.start(); for (let i = 0; i < todo; i++) {
      n++; const foes = w.state.actors; for (let j = foes.length; j--; ) if (foes[j].team === 'foes' && !foes[j].boss) foes.splice(j, 1); for (const g of w.state.gates) g.closed = false; me.hp = me.stats.maxHp; w.state.mood.danger = 0;
      cur = {}; inner = 0; if (F) { F.now = {}; F.on = true; } const h = heap(), t = performance.now(); thumb(); const t1 = performance.now(); frame(1 / 60); const m = performance.now(); document.body.offsetHeight; document.getElementById('ui')?.getBoundingClientRect(); const e = performance.now(); if (count) L.frame(); await next(); if (F) F.on = false;
      const o = { ms: e - t, um: performance.timeOrigin + t, x: me.x, z: me.z }; if (!count) { cur.finger = t1 - t; cur.rest = m - t1 - inner; cur.stil = e - m; o.teile = cur; o.kb = (heap() - h) / 1024; } else o.flaechen = F.now; out.push(o);
    } if (count) { L.stop(); const g = L.einzeln([r.scene]); out.forEach((o, i) => { o.gl = g[i]; }); } return out;
  };
}
const until = (b, code, what) => b.until(code, what, 180);
/** Stichproben [Zeit in ms seit 1970, Rufkette von innen nach außen] */
async function samples(b) {
  if (core === 'webkit') { const old = new Set(readdirSync(TRAIL)); await b.run('__dumpAndClearSamplingProfilerSamples()'); const n = readdirSync(TRAIL).find((x) => !old.has(x)), p = JSON.parse(readFileSync(join(TRAIL, n), 'utf8')); /* Uhr seit dem Start des Rechners */ const off = performance.timeOrigin + performance.now() - Number(process.hrtime.bigint()) / 1e6; return p.traces.map((t) => [t.timestamp * 1000 + off, t.frames.map((x) => x.name || '(ohne Namen)')]); }
  const { profile: p } = await b.cdp.send('Profiler.stop'), by = new Map(p.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id); const chain = (id) => { const l = []; for (let i = id; i !== undefined; i = up.get(i)) l.push(by.get(i).callFrame.functionName || '(ohne Namen)'); return l; };
  let t = p.startTime; const raw = p.samples.map((id, i) => [(t += p.timeDeltas[i]) / 1000, chain(id)]), mark = raw.find(([, l]) => l.includes('__marke')); return raw.map(([at, l]) => [at - mark[0] + b.marke, l]);
}
/** Je Spitze: Anteil der Funktionen samt Gerufenem, ohne die Hülle */
function explain(list, from, ms) { const l = list.filter(([t]) => t >= from && t <= from + ms), n = new Map(); for (const [, f] of l) { const end = f.lastIndexOf('frame'); for (const x of new Set(end < 0 ? f : f.slice(0, end))) n.set(x, (n.get(x) ?? 0) + 1); } return [...n].filter(([, v]) => v >= l.length * 0.12).sort((x, y) => y[1] - x[1]).slice(0, 26).map(([k, v]) => `${k} ${Math.round((v / l.length) * ms * 10) / 10}`).join(' · '); }
async function open(root, area, k) {
  const b = await openTitle(root, 1, { core, scale: SCALE, k, profile: TRAIL, extra: KIND === 'zahl' ? `${counter};(${surfaces})();` : '', exact: true }); const hub = area === 'hub';
  await b.run(`const app = __app; app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); app.createCharacter('Torvald', 'guardian'); app.profile.characters[0].level = 16; (${FINISHED})(); const g = app.specOf; app.specOf = (a, b, _s, d) => g.call(app, a, b, 4711, d); const f = app.frame.bind(app); app.frame = (dt) => { const early = app.session && !window.__lauf; if (early) app.session.update = () => {}; f(early ? 0 : dt); }; if (args[0]) app.enterHub(); else app.begin(args[1], 'wanderer');`, hub, area);
  await until(b, `__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy`, 'Welt'); await b.run(`(${stage})(args[0])`, { finger: FINGER, way: WAY, count: KIND === 'zahl' }); return b;
}
const stat = (l) => ({ mittel: sum(l) / l.length, p50: q(l, 0.5), p95: q(l, 0.95), p99: q(l, 0.99), max: q(l, 1) }), line = (o, n = 2) => `Mittel ${f(o.mittel, n)} p50 ${f(o.p50, n)} p95 ${f(o.p95, n)} p99 ${f(o.p99, n)} max ${f(o.max, n)}`;
const mean = (rows, pick) => { const o = {}; for (const r of rows) for (const [k, v] of Object.entries(pick(r) ?? {})) if (typeof v === 'number') o[k] = (o[k] ?? 0) + v / rows.length; return o; }, all = {};
for (const area of AREAS) {
  if (TRAIL) mkdirSync(TRAIL, { recursive: true }); const pages = []; for (const [k, root] of builds.entries()) pages.push(await open(root, area, k));
  try {
    for (const b of pages) { b.laufen = []; b.stehen = []; await b.run('await __lauf.run(args[0], "laufen")', WARM / 2); await b.run('await __lauf.run(args[0], "stehen")', 60); await b.run('await __lauf.run(args[0], "laufen")', WARM / 2); }
    if (TRAIL) for (const b of pages) { if (core === 'webkit') await b.run('__enableSamplingProfiler()'); else { b.cdp = await b.page.context().newCDPSession(b.page); await b.cdp.send('Profiler.enable'); await b.cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await b.cdp.send('Profiler.start'); b.marke = await b.run('const __marke = function __marke() { const t = performance.now(); while (performance.now() - t < 5); }; const t = performance.timeOrigin + performance.now(); __marke(); return t'); } }
    for (let n = 0; n < ROUNDS; n++) for (const b of n % 2 ? [...pages].reverse() : pages) { b.laufen.push(...await b.run('return __lauf.run(args[0], "laufen")', WALK)); if (WAY === 'hin') b.stehen.push(...(await b.run('return __lauf.run(args[0], "stehen")', REST)).slice(SETTLE)); }
    console.log(`\n== ${area} (${core}, ${KIND}, Weg ${WAY}${FINGER ? '' : ', ohne Finger'})`); all[area] = {};
    for (const [i, b] of pages.entries()) {
      const name = `${builds[i].split('/').pop()}${builds.indexOf(builds[i]) < i ? ' (2)' : ''}`, set = [['stehen', b.stehen], ['laufen', b.laufen]].filter(([, l]) => l.length), metres = sum(b.laufen.slice(1).map((o, j) => Math.min(1, Math.hypot(o.x - b.laufen[j].x, o.z - b.laufen[j].z)))); console.log(`-- ${name}: ${f(metres, 0)} m gelaufen${(await b.run('return __lauf.gesetzt ?? 0')) ? ', festgesteckt ' + (await b.run('return __lauf.gesetzt')) : ''}`);
      if (KIND === 'zeit') {
        for (const [k, l] of set) { const t = mean(l, (o) => o.teile), kb = l.map((o) => o.kb), grown = sum(kb.filter((v) => v > 0)) / l.length; console.log(`${k}: ${line(stat(l.map((o) => o.ms)))} | über 8 ms ${l.filter((o) => o.ms > 8).length} von ${l.length}${grown ? ` | angelegt ${f(grown, 1)} KB je Bild, Abfuhr in ${kb.filter((v) => v < -200).length} Bildern` : ''}\n        ${Object.entries(t).sort((x, y) => y[1] - x[1]).map(([p, v]) => `${p} ${f(v)}`).join('  ')}\n   p99  ${Object.keys(t).map((p) => [p, q(l.map((o) => o.teile[p] ?? 0), 0.99)]).sort((x, y) => y[1] - x[1]).map(([p, v]) => `${p} ${f(v)}`).join('  ')}`); all[area][`${name} ${k}`] = { ...stat(l.map((o) => o.ms)), teile: t, kb: grown }; }
        if (b.stehen.length) console.log(`Laufen kostet ${f(sum(b.laufen.map((o) => o.ms)) / b.laufen.length - sum(b.stehen.map((o) => o.ms)) / b.stehen.length)} ms je Bild mehr`);
        const trail = TRAIL ? await samples(b) : null; for (const j of [...b.laufen.keys()].sort((x, y) => b.laufen[y].ms - b.laufen[x].ms).slice(0, TOP)) { const o = b.laufen[j]; console.log(`   Bild ${String(j).padStart(5)} bei ${f(o.x, 1)}|${f(o.z, 1)}: ${f(o.ms, 1)} ms  ${Object.entries(o.teile).filter(([, v]) => v > 0.6).sort((x, y) => y[1] - x[1]).map(([p, v]) => `${p} ${f(v, 1)}`).join('  ')}`); if (trail) console.log('         ' + explain(trail, o.um, o.ms)); }
      } else {
        const kinds = { ...mean(b.stehen, (o) => o.gl.n), ...mean(b.laufen, (o) => o.gl.n) }, cell = (l, k) => l.map((o) => o.gl.n[k] ?? 0), rows = []; for (const k in kinds) { const s = b.stehen.length ? stat(cell(b.stehen, k)) : null, l = stat(cell(b.laufen, k)); rows.push({ was: k, stehen: s && +f(s.mittel), laufen: +f(l.mittel), 'laufen p95': l.p95, 'laufen max': l.max }); } console.table(rows); all[area][name] = { zahlen: rows };
        const ups = new Map(); for (const [k, l] of set) for (const o of l) for (const u of o.gl.hoch) { const e = ups.get(u.was) ?? { was: u.was.slice(0, 70) }; e[`${k} mal`] = (e[`${k} mal`] ?? 0) + u.n / l.length; e[`${k} KB`] = (e[`${k} KB`] ?? 0) + u.kb / l.length; e[`${k} max KB`] = Math.max(e[`${k} max KB`] ?? 0, u.kb); e.mitten = (e.mitten ?? 0) + u.mitten / l.length; ups.set(u.was, e); } const table = [...ups.values()].map((e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'number' ? +f(v) : v]))).sort((x, y) => (y['laufen KB'] ?? 0) - (x['laufen KB'] ?? 0)); console.table(table.slice(0, 30)); all[area][name].hoch = table;
        for (const j of [...b.laufen.keys()].sort((x, y) => b.laufen[y].gl.n.hochKB - b.laufen[x].gl.n.hochKB).slice(0, 4)) { const o = b.laufen[j]; console.log(`   Bild ${String(j).padStart(5)} bei ${f(o.x, 1)}|${f(o.z, 1)}: ${f(o.gl.n.hochKB, 0)} KB hochgeladen, ${o.gl.n.createBuffer} neue Puffer, davon mitten im Durchgang ${o.gl.n.mittendrin}: ${[...o.gl.hoch].sort((x, y) => y.kb - x.kb).slice(0, 7).map((u) => `${u.was.slice(0, 44)} ${f(u.kb, 0)}${u.mitten ? '!' : ''}`).join(' · ')}`); }
        const a = mean(b.stehen, (o) => o.flaechen), z = mean(b.laufen, (o) => o.flaechen), list = [...new Set([...Object.keys(a), ...Object.keys(z)])].map((k) => ({ was: k, stehen: +f(a[k] ?? 0, 3), laufen: +f(z[k] ?? 0, 3) })).filter((x) => x.laufen > 0.004 || x.stehen > 0.004).sort((x, y) => y.laufen - x.laufen); console.table(list.slice(0, 60)); all[area][name].flaechen = list;
      }
    }
  } finally { for (const b of pages) { const e = await b.run('return [...new Set(__err)].slice(0, 4)').catch(() => []); if (e.length) console.log('Seitenfehler', JSON.stringify(e)); await b.end(); b.server.close(); } }
}
if (OUT) writeFileSync(OUT, JSON.stringify(all, null, 1)); await closeStage(); process.exit(0);
