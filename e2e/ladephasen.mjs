/**
 * Wohin geht die Ladezeit? Zerlegt den Weg in die Zuflucht, in eine Karte, weiter und zurück in Abschnitte: Beginn, Dauer, davon Rechnen, Warten (Helfer, Grafik), Atempausen. Dazu, wann Helfer antworten und die langen Aufgaben.
 *   node e2e/ladephasen.mjs <bau> [andererBau …] [--kern webkit|chromium] [--laeufe 3] [--titel 1] [--rast 3] [--wege hub,woods,hub,valtheris] [--lang 40] [--kurz] [--neu] [--vorrat] [--vorab code]
 * Fassungen im Wechsel, jeder Lauf eine frische Seite. Angegeben: Mitte (kleinster bis größter Wert). `--kurz`: nur die Gesamtzeiten. `--neu`: ohne Spielstand am Titel. `--vorrat`: Zuflucht und Gebiete waren an diesem Gerät schon einmal gebaut. Zeichenaufrufe sind stumm, Schattierer werden wirklich übersetzt.
 * Die Abschnitte sind ineinander geschachtelt: `raising` enthält alles vom Räumen bis zum Probebild. `rest` ist die Zeit vom fertigen Aufbau bis zum Aufgehen des Ladebilds.
 */
import { readdirSync, readFileSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { serve } from './hauptfaden/seite.mjs'; import { openPage } from './hauptfaden/fenster.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const CORE = take('kern', process.env.KERN || 'webkit'), RUNS = +take('laeufe', 3), TITLE = +take('titel', 1), REST = +take('rast', 3), LONG = +take('lang', 40), WAYS = take('wege', 'hub,woods,hub,valtheris').split(','), SHORT = flag('kurz'), BEFORE = take('vorab', ''), NEW = flag('neu'), STOCK = flag('vorrat'), builds = (args.length ? args : ['dist']).map((p) => resolve(p));
/** Ein Spieler mit Spielstand, der wiederkommt. Ohne Neuladen danach gälte er am Titel als neu, und der Requisitenhelfer bereitete den Wald der ersten Mission vor statt der Zuflucht. */
const PLAYER = "__app.updateSettings((s) => { s.quality = 'medium'; }); __app.createCharacter('Torvald', 'guardian'); __app.profile.story.unlockedRegions = ['woods', 'valtheris']; __app.profile.story.flags['prolog_done'] = 1; { const c = __app.character; c.level = 12; c.stats.runs = 4; } __app.touch(); __app.save(); await __app.flush?.(); await new Promise((ok) => setTimeout(ok, 400));";
/** Schon einmal da gewesen: Der Requisitenhelfer legte seinen Vorrat an (app/propStore.ts). Ältere Fassungen haben keinen. */
const FILL = `const has = async (r, ms) => { for (const end = performance.now() + ms; performance.now() < end && !(localStorage.getItem('rd-vorrat') ?? '').includes(r + '|');) await new Promise((ok) => setTimeout(ok, 50)); };
  await has('hub', 14000); __app.enterHub(); while (__app.screen !== 'game' || __app.curtain?.up) await new Promise((ok) => setTimeout(ok, 50)); for (const r of ['valtheris', 'woods']) { __app.head(r); await has(r, 14000); } await __app.flush();`;
/** vor dem Spiel: Helfer mitschreiben */
const early = () => {
  const L = (window.__weg = { marks: [], helper: [] }), Own = window.Worker;
  window.Worker = class extends Own { constructor(u, o) { super(u, o); const n = /\/([\w.]+?)(?:\.worker)?-[\w-]{8}\.js/.exec(String(u))?.[1] ?? 'helfer', at = performance.now(), post = this.postMessage.bind(this); L.helper.push([n, 'da', at]); this.postMessage = (...a) => { L.helper.push([n, 'auftrag', performance.now()]); post(...a); }; this.addEventListener('message', () => L.helper.push([n, 'antwort', performance.now()])); this.addEventListener('error', () => L.helper.push([n, 'AUSFALL', performance.now()])); } };
};
/** im Spiel: Schrittfolgen einpacken */
const wrap = () => {
  const app = window.__app, L = window.__weg, r = app.render;
  const pack = (o, k, name = k) => { const old = o?.[k]; if (typeof old !== 'function') return; o[k] = function (...a) {
    const g = old.apply(this, a), m = { name, from: performance.now(), to: 0, run: 0, wait: 0, air: 0, long: [] }; let left = 0, kind = ''; L.marks.push(m);
    const step = (how, v) => { const t = performance.now(); if (left) m[kind === 'wait' ? 'wait' : 'air'] += t - left; let q; try { q = g[how](v); return q; } finally { const e = performance.now(); m.run += e - t; if (e - t > L.LONG) m.long.push([Math.round(t), Math.round(e - t)]); left = e; kind = q?.value; m.to = e; } };
    return { next: (v) => step('next', v), return: (v) => step('return', v), throw: (v) => step('throw', v), [Symbol.iterator]() { return this; } }; }; };
  for (const k of ['charted', 'expecting', 'raise', 'draft']) pack(app, k); for (const k of ['prepare', 'raising', 'effects', 'arraying', 'dressing', 'warming']) pack(r, k); for (const k of ['arriving', 'casting', 'preloading']) pack(r.stage, k); pack(r.tex, 'floors');
  const c = app.curtain, up = c.raise.bind(c); c.raise = (v) => { const m = { name: 'vorhang', from: performance.now(), to: 0, run: 0, wait: 0, air: 0, long: [] }; L.marks.push(m); return up(v).then(() => { m.to = performance.now(); m.wait = m.to - m.from; }); };
  const f = app.frame.bind(app); app.frame = (dt) => { const t = performance.now(), busy = app.loader.busy; f(dt); if (!busy && L.open) L.frames.push([t, performance.now() - t]); };
};
/** Kennt diese Fassung einen Vorrat? */ const keeps = (root) => readdirSync(join(root, 'assets')).some((f) => f.startsWith('spiel-') && readFileSync(join(root, 'assets', f), 'utf8').includes('rd-vorrat'));
async function one(root) {
  const s = await serve(root, `(${early})(); __weg.LONG = ${LONG}; ${BEFORE}`), b = await openPage(CORE), out = [];
  const when = (code) => b.run(`for (let i = 0; i < 20000; i++) { try { if (${code}) return performance.now(); } catch { /* noch nicht da */ } await new Promise((ok) => setTimeout(ok, 3)); } throw new Error('wartet vergeblich: ' + args[0] + ' ' + __err.join());`, code);
  try {
    const url = `http://127.0.0.1:${s.address().port}/?debug`; await b.go(url); await when(`window.__app?.screen === 'title'`); if (!NEW) { await b.run(PLAYER); await b.go(url); await when(`window.__app?.screen === 'title' && !!__app.character`); if (STOCK && keeps(root)) { await b.run(FILL); await b.go(url); await when(`window.__app?.screen === 'title' && !!__app.character`); } }
    await new Promise((ok) => setTimeout(ok, TITLE * 1000)); await b.run(`(${wrap})(); ${NEW ? PLAYER : ''}`);
    for (const w of WAYS) {
      const from = await b.run(`__weg.marks.length = 0; __weg.frames = []; __weg.open = true; const t = performance.now(); ${w === 'hub' ? '__app.enterHub();' : `__app.begin('${w}', 'wanderer');`} return t;`), to = await when(`__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy && __app.session?.state.spec.regionId === '${w}'`);
      const l = await b.run('__weg.open = false; return { marks: __weg.marks, helper: __weg.helper, frames: __weg.frames }'); out.push({ from, to, ...l }); await new Promise((ok) => setTimeout(ok, REST * 1000));
    }
    const e = await b.run('return __err'); if (e.length) console.log('Seitenfehler', e.join(' | ').slice(0, 300));
  } finally { await b.end(); s.close(); } return out;
}
/** Je Helfer: Start, Zahl der Aufträge und Antworten, die letzte Antwort; vor dem Betreten höchstens so weit zurück wie die Rast */
const told = (o) => { const by = new Map(); for (const [h, a, t] of o.helper) { const at = Math.round(t - o.from); if (at < -1000 * Math.max(TITLE, REST) || t > o.to) continue; const e = by.get(h) ?? by.set(h, { da: '', auftrag: [], antwort: [] }).get(h); if (a === 'da') e.da += ` da@${at}`; else if (a === 'AUSFALL') e.da += ' AUSFALL'; else e[a].push(at); } return [...by].map(([h, e]) => `${h}${e.da} Aufträge ${e.auftrag.length}${e.auftrag.length ? `@${e.auftrag[0]}` : ''} Antworten ${e.antwort.length}${e.antwort.length ? `@${e.antwort[0]}…${e.antwort.at(-1)}` : ''}`).join('; '); };
const all = builds.map(() => []); for (let k = 0; k < RUNS; k++) for (let i = 0; i < builds.length; i++) { const at = k % 2 ? builds.length - 1 - i : i; all[at].push(await one(builds[at])); }
const span = (l) => { const s = l.map(Math.round).sort((a, b) => a - b); return s.length > 1 ? `${s[s.length >> 1]} (${s[0]}–${s.at(-1)})` : `${s[0]}`; };
for (const [i, runs] of all.entries()) {
  console.log(`\n${builds[i].split('/').pop()} (${CORE}, ${RUNS} Läufe)`);
  WAYS.forEach((w, n) => {
    const ways = runs.map((r) => r[n]); console.log(`  ${n + 1}. ${w.padEnd(12)} ${span(ways.map((o) => o.to - o.from))} ms`); if (SHORT) return;
    const mid = [...ways].sort((a, b) => (a.to - a.from) - (b.to - b.from))[ways.length >> 1], seen = {};
    for (const m of mid.marks) { const nr = (seen[m.name] = (seen[m.name] ?? 0) + 1), same = ways.map((o) => o.marks.filter((x) => x.name === m.name)[nr - 1]).filter(Boolean); console.log(`     ${m.name.padEnd(11)} ab ${String(Math.round(m.from - mid.from)).padStart(5)}  dauert ${span(same.map((x) => x.to - x.from)).padEnd(18)} rechnet ${span(same.map((x) => x.run)).padEnd(18)} wartet ${span(same.map((x) => x.wait)).padEnd(16)} atmet ${span(same.map((x) => x.air))}${m.long.length ? `  lang: ${m.long.map(([t, d]) => `${d}@${Math.round(t - mid.from)}`).join(' ')}` : ''}`); }
    const end = Math.max(...mid.marks.map((m) => m.to)); console.log(`     rest        ab ${String(Math.round(end - mid.from)).padStart(5)}  dauert ${Math.round(mid.to - end)}  Bilder: ${mid.frames.map(([t, d]) => `${Math.round(d)}@${Math.round(t - mid.from)}`).slice(0, 14).join(' ')}`);
    console.log(`     Helfer      ${told(mid)}`);
  });
}
process.exit(0);
