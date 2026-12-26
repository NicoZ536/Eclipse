/**
 * Mehrspieler auf schlechter Leitung: zwei bis vier echte Browser am echten Dienst, dazwischen einstellbare Verzögerung, Schwankung und Aussetzer. Gemessen wird, was der Spieler merkt:
 * Zurückspringen der eigenen Figur, Glätte der anderen, Zeit bis zum bestätigten Treffer, Bytes je Sekunde.
 * node e2e/netzprobe.mjs [--fertig: vorhandenen Bau benutzen] [--zahl 2] [--lagen 0/0/0,80/20/0,150/40/1,250/60/2 (Hin und zurück ms/Schwankung ms/Aussetzer %)] [--sek 6] [--gegner 14] [--gebiet woods] [--bilder ordner] [--inhalt: was die Nachrichten füllt] [--json datei]
 * Die Leitung ist geordnet und verlustfrei (WebSocket über TCP): Ein verlorenes Paket hält alles auf, bis es wiederholt ist. Genau so ist es hier nachgestellt.
 * Zeichenaufrufe sind ohne `--bilder` stillgelegt; Bildraten sagen hier nichts über ein Gerät.
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { PASSWORD, buildAll, depart, devices, game, launch, steer, steps, together, until, wait } from './spielserver.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, count = +opt('zahl', '2'), sec = +opt('sek', '6'), shots = opt('bilder', ''), region = opt('gebiet', 'woods');
const lines = opt('lagen', '0/0/0,80/20/0,150/40/1,250/60/2').split(',').map((l) => l.split('/').map(Number));

/** Läuft in der Seite vor dem Spiel: Leitung mit Verzögerung in beide Richtungen, geordnet; zählt Bytes */
function lag() {
  const Real = window.WebSocket, N = (window.__netz = { ms: 0, jitter: 0, loss: 0, in: 0, out: 0, nin: 0, nout: 0, bin: 0, text: null });
  const pipe = () => { let last = 0; return (run) => { const now = performance.now(), slow = Math.random() * 100 < N.loss ? 200 + N.ms : 0, at = Math.max(last, now + N.ms / 2 + Math.random() * N.jitter + slow); last = at; at - now < 1 ? run() : setTimeout(run, at - now); }; };
  window.WebSocket = class { static OPEN = 1; constructor(url) { const ws = (this.ws = new Real(url)); this.up = pipe(); const down = pipe(); ws.onopen = (e) => this.onopen?.(e); ws.onclose = (e) => this.onclose?.(e); ws.onerror = (e) => this.onerror?.(e); ws.onmessage = (e) => { const s = typeof e.data === 'string', n = s ? e.data.length : e.data.byteLength; N.in += n; N.nin++; if (!s) N.bin += n; else N.text?.push(e.data); down(() => this.onmessage?.(e)); }; }
    set binaryType(v) { this.ws.binaryType = v; } get readyState() { return this.ws.readyState; } get bufferedAmount() { return this.ws.bufferedAmount; } send(d) { N.out += d.length ?? d.byteLength; N.nout++; const c = typeof d === 'string' ? d : d.slice(); this.up(() => this.ws.readyState === 1 && this.ws.send(c)); } close(...x) { this.ws.close(...x); } };
}
/** Läuft in der Seite, sobald die Mission steht: schreibt je Bild mit, wo alle zu sehen sind */
function watch() {
  const app = window.__app, s = app.session, P = (window.__probe = { on: false, rows: [], fix: [], hits: [], cast: [], lagT: [] }), up = s.update.bind(s), rec = s.reconcile.bind(s), at = (q) => [q.px + (q.x - q.px) * s.alpha, q.pz + (q.z - q.pz) * s.alpha];
  s.reconcile = (n) => { const x = s.offX, z = s.offZ, mx = s.me.x, mz = s.me.z; rec(n); if (P.on) { const e = Math.hypot(s.me.x - mx, s.me.z - mz); if (e > 0.03) P.fix.push(+e.toFixed(3)); } };
  s.update = (dt, i) => { up(dt, i); if (!P.on) return; const row = { t: performance.now(), dt, me: null, o: {} }; for (const q of s.state.actors) { if (q.dead) continue; if (q.id === s.localId) row.me = [...at(q), q.vx, q.vz]; else if (q.kind === 'player' || (q.kind === 'enemy' && !q.downed)) row.o[q.id] = [...at(q), q.kind === 'player' ? 1 : 0, q.action ? 1 : 0]; } P.rows.push(row); P.lagT.push(s.clock + (s.offset ?? 0) - s.state.time); };
  const drain = s.drain.bind(s); s.drain = () => { const l = drain(); if (P.on) for (const e of l) { if (e.type === 'cast' && e.actorId === s.localId && e.phase === 'active') P.cast.push(performance.now()); if (e.type === 'hit' && e.srcId === s.localId && !e.dot) P.hits.push(performance.now()); } return l; };
}
/** Auswertung in der Seite */
function sum(sec) {
  const P = window.__probe, N = window.__netz, r = P.rows, pct = (l, p) => (l.length ? +[...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(3) : null); P.on = false; let back = 0, jump = 0; const steps = [];
  for (let i = 1; i < r.length; i++) { const p = r[i - 1], n = r[i]; if (!p.me || !n.me) continue; const dx = n.me[0] - p.me[0], dz = n.me[1] - p.me[1], v = Math.hypot(n.me[2], n.me[3]), d = Math.hypot(dx, dz); jump = Math.max(jump, d - Math.max(v, Math.hypot(p.me[2], p.me[3])) * n.dt); if (v > 2 && dx * n.me[2] + dz * n.me[3] < -0.02 * v) back++; }
  const smooth = (kind) => { const wild = []; let stop = 0, move = 0, leap = 0; for (const id of new Set(r.flatMap((x) => Object.keys(x.o)))) for (let i = 2; i < r.length; i++) { const q = r.slice(i - 2, i + 1).map((x) => x.o[id]); if (q.some((x) => !x) || q[2][2] !== kind) continue; const u = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / r[i - 1].dt, v = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) / r[i].dt; if (u < 1.5) continue; move++; if (v < u * 0.15) stop++; if (v * r[i].dt > 1) leap++; wild.push(Math.abs(v - u) / u); } return { bilder: move, stockt: move ? +((stop / move) * 100).toFixed(1) : 0, spruenge: leap, unruhe50: pct(wild, 0.5), unruhe95: pct(wild, 0.95) }; };
  const wait = []; for (const t of P.cast) { const h = P.hits.find((x) => x >= t && x < t + 700); if (h) wait.push(h - t); }
  return { bilderJeS: +(r.length / sec).toFixed(0), eigen: { korrekturen: P.fix.length, groesste: Math.max(0, ...P.fix), summe: +P.fix.reduce((x, y) => x + y, 0).toFixed(2), sprung: +jump.toFixed(2), zurueck: back }, mitspieler: smooth(1), gegner: smooth(0), trefferNachSchlag: { n: wait.length, p50: pct(wait, 0.5), p90: pct(wait, 0.9) }, rueckstand: pct(P.lagT, 0.5), kBjeS: { ein: +(N.in / sec / 1000).toFixed(1), davonBilder: +(N.bin / sec / 1000).toFixed(1), aus: +(N.out / sec / 1000).toFixed(1) }, nachrichten: [Math.round(N.nin / sec), Math.round(N.nout / sec)] };
}
/** Womit sich die Textnachrichten füllen: Bytes je Feld */
function content(list) {
  const n = {}, add = (k, v) => { n[k] = (n[k] ?? 0) + (JSON.stringify(v)?.length ?? 0); };
  for (const j of list) { const m = JSON.parse(j); if (m.t !== 'tick') { add('andere:' + m.t, m); continue; } for (const e of m.ev) add('ev:' + e.type, e); for (const [who, p] of [['alle', m.all], ['eigen', m.patch]]) if (p) for (const k in p) if (k === 'set') { for (const key in p.set) for (const o of p.set[key]) for (const f in o) add(`${who}:${key}.${f}`, o[f]); } else add(`${who}:${k}`, p[k]); } return Object.entries(n).sort((x, y) => y[1] - x[1]).slice(0, 25);
}
const s = steps(420, () => {}), out = []; await buildAll(a.includes('--fertig')); const g = await game(); await g.start(); const browser = await launch(), make = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await make(o); await c.addInitScript(lag); return c; };
const d = devices(browser, g, '/', shots), names = ['Astra', 'Boreas', 'Cyra', 'Doran'].slice(0, count), cls = ['guardian', 'shade', 'arcanist', 'soulcaller'], VIEW = [{ width: 852, height: 393, touch: true }, { width: 393, height: 852, touch: true }, { width: 1280, height: 720 }, { width: 852, height: 393, touch: true }]; let code = 0;
try {
  const all = await Promise.all(names.map(async (n, i) => { const p = await d.device(n, '', shots ? VIEW[i] : undefined), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [n, PASSWORD]); if (!r.ok) throw new Error(r.message); await p.evaluate(([n, c]) => { const x = window.__app; x.createCharacter(n, c); Object.assign(x.profile.story.flags, { prolog_done: 1, film_seen: 1 }); }, [n, cls[i]]); return p; }));
  await together(all); await depart(all, region); await g.act({ do: 'calm' }); s.ok(`${count} Browser in einer Mission`); for (const p of all) { await steer(p); await p.evaluate(watch); }
  const run = async (what, act) => { for (const [i, p] of all.entries()) await p.evaluate(([f, i, more]) => { const N = window.__netz, P = window.__probe; window.__act = new Function('i', 's', 'n', 'k', f).bind(null); const go = window.__act; window.__act = (x, y, n) => go(x, y, n, i); Object.assign(P, { rows: [], fix: [], hits: [], cast: [], lagT: [] }); Object.assign(N, { in: 0, out: 0, nin: 0, nout: 0, bin: 0, text: more ? [] : null }); P.on = true; }, [act, i, a.includes('--inhalt')]);
    await wait(sec * 1000); if (shots) for (const [i, p] of all.entries()) await p.screenshot({ path: `${shots}/${what.replace(/\W+/g, '-')}-${names[i]}.png` }); const l = await Promise.all(all.map((p) => p.evaluate(sum, sec))); if (a.includes('--inhalt')) console.log(what, JSON.stringify(await all[1].evaluate(`(${content})(window.__netz.text)`))); out.push({ was: what, spieler: l }); for (const [i, r] of l.entries()) console.log(what.padEnd(26), names[i].padEnd(7), JSON.stringify(r)); };
  // Laufen im Achteck, alle anderthalb Sekunden eine Rolle
  const WALK = 'const t=performance.now()/1000,w=t*1.3+k;i.mx=Math.sin(w);i.mz=Math.cos(w);i.buttons=Math.floor(t*10+k*4)%15===0?BTN_DODGE:0;', FIGHT = "const me=s.state.actors.find(q=>q.id===s.localId);let b=null,bd=1e9;for(const q of s.state.actors)if(q.kind==='enemy'&&!q.dead){const d=Math.hypot(q.x-me.x,q.z-me.z);if(d<bd){bd=d;b=q}}if(b){i.aimX=b.x;i.aimZ=b.z;const far=bd>2.2;i.mx=far?(b.x-me.x)/bd:0;i.mz=far?(b.z-me.z)/bd:0;const t=performance.now()/1000;i.buttons=(!far&&n%8<4?1:0)|(Math.floor(t*10+k*7)%23===0?BTN_DODGE:0)|(Math.floor(t*10+k*5)%31===0?16<<(Math.floor(t)%4):0)}";
  for (const [ms, jitter, loss] of lines) { for (const p of all) await p.evaluate(([ms, jitter, loss]) => Object.assign(window.__netz, { ms, jitter, loss }), [ms, jitter, loss]); await wait(1500); const tag = `${ms}/${jitter}/${loss}`; await run(`${tag} laufen`, WALK.replaceAll('BTN_DODGE', opt('rolle', '4'))); await g.act({ do: 'horde', count: +opt('gegner', '14') }); await wait(800); await run(`${tag} kampf`, FIGHT.replaceAll('BTN_DODGE', opt('rolle', '4'))); await g.act({ do: 'calm' }); s.ok(tag); }
  const mem = () => { try { const pid = execSync(`pgrep -P ${process.pid} -f dienst.mjs`).toString().trim().split('\n')[0]; return Math.round(+/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1] / 1024); } catch { return null; } }; console.log('Dienst belegt', mem(), 'MiB');
  if (d.errors.length) { code = 1; console.log('Fehler:', d.errors); }
} catch (e) { code = 1; console.error('✗ nach:', s.last, e); await d.report(); }
if (opt('json', '')) writeFileSync(opt('json', ''), JSON.stringify(out, null, 1)); await browser.close(); await g.close(); process.exit(code);
