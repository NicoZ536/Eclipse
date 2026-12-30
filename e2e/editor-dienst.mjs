// Gemeinsames für die Browserläufe des Editors: Browser, nachgestellter Spielserver, kurze Helfer.
import { RUHIG } from './editor-adresse.mjs';
import { createRequire } from 'node:module'; import { gunzipSync } from 'node:zlib'; const { chromium } = createRequire(import.meta.url)('playwright');
export const ADDRESS = RUHIG;
export const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** Spielserver im Speicher. Dokumente des Editors lassen sich lesen und schreiben, der echte Spielstand kennt nur GET; alles andere steht danach in `wrongs`. */
export async function serve(context, real = { text: '' }) {
  const docs = new Map(), wrongs = [], /** Antwortzeit des Servers in ms */ slow = { ms: 0 };
  await context.route(/\/api\//, async (r) => {
    const q = r.request(), u = new URL(q.url()), path = u.pathname.split('/api/')[1], id = u.searchParams.get('id'); if (slow.ms) await new Promise((ok) => { setTimeout(ok, slow.ms); }); const d = docs.get(id);
    const json = (v, status = 200, headers = {}) => r.fulfill({ status, contentType: 'application/json', headers, body: typeof v === 'string' ? v : JSON.stringify(v) }), head = (x, n = x.revs.length) => ({ id: x.id, rev: n, kind: x.kind, name: x.name, bytes: x.revs[n - 1].text.length, savedAt: x.revs[n - 1].at });
    if (path === 'dev') return json({ name: 'Pruefer', build: 'pruefung', limits: { docBytes: 4e6, totalBytes: 48e6, revs: 20, nameMax: 80 } });
    if (path === 'dev/docs') return json(id ? (d ? d.revs.map((_x, i) => head(d, i + 1)).reverse() : []) : [...docs.values()].map((x) => head(x)));
    if (path === 'dev/doc' && q.method() === 'DELETE') { docs.delete(id); return r.fulfill({ status: 204 }); }
    if (path === 'dev/doc' && q.method() === 'PUT') {
      const x = d ?? { id, revs: [] }; if (Number(/\d+/.exec(q.headers()['if-match'])[0]) !== x.revs.length) return json({ message: 'Konflikt' }, 409);
      Object.assign(x, { kind: u.searchParams.get('kind'), name: decodeURIComponent(q.headers()['x-doc-name']) }); x.revs.push({ at: Date.now(), text: gunzipSync(q.postDataBuffer()).toString() }); docs.set(id, x); return json(head(x));
    }
    if (path === 'dev/doc') { const n = Number(u.searchParams.get('rev') ?? d?.revs.length); return d?.revs[n - 1] ? json(d.revs[n - 1].text, 200, { etag: `"${n}"` }) : json({ message: 'fehlt' }, 404); }
    if (q.method() === 'GET' && path === 'dev/saves') return json(real.text ? [{ rev: 7, savedAt: 1.79e12, bytes: 1, current: true, characters: [{ name: 'Echt', level: 1 }] }] : []);
    if (q.method() === 'GET' && path === 'dev/save') return r.fulfill({ status: 200, contentType: 'text/plain', body: real.text });
    /* nur lesen: Womit beginnt ein neues Projekt? Hier ist nichts veröffentlicht */ if (q.method() === 'GET' && path === 'dev/release') return json({ active: null, before: null, effect: 'on', probe: null, plan: null, build: 'pruefung', list: [], log: [], stored: 0, checking: null });
    wrongs.push(`${q.method()} ${path}`); return json({ message: 'fehlt' }, 404);
  });
  return { docs, wrongs, real, slow, /** Dokumente einer Art mit ihrem neuesten Inhalt */ of: (kind) => [...docs.values()].filter((x) => x.kind === kind).map((x) => ({ id: x.id, name: x.name, revs: x.revs.length, body: JSON.parse(x.revs.at(-1).text) })) };
}

/** Öffnet den Editor und gibt Helfer zurück. `failed` sammelt, was nicht stimmt. */
export async function openEditor(context, name, failed, size = { width: 1600, height: 950 }) {
  const p = await context.newPage(), noise = [], begun = Date.now(); await p.setViewportSize(size); p.setDefaultTimeout(9000);
  /* DROSSEL=4: viermal so langsamer Rechner */ if (process.env.DROSSEL) await (await context.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.DROSSEL });
  p.on('pageerror', (e) => noise.push((e.stack ?? e.message).slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|50\d|404|409|^Probemeldung$/.test(m.text())) noise.push(m.text().slice(0, 300)); });
  /** `e` ist der Ctx, `k` das Kit, `w` die Welt, `me` der eigene Held */
  const ask = (fn, arg) => p.evaluate(([s, a]) => { const e = window.__editor, k = e.game.kit, w = k?.world, me = w?.actor(k.session?.localId); return (0, eval)(`(${s})`)({ e, k, w, me, app: k?.app, a }); }, [fn.toString(), arg]);
  const ok = (what, good, more = '') => { console.log(`${String(Math.round((Date.now() - begun) / 1000)).padStart(3)}s ${good ? '✓' : '✗'} ${name}: ${what}${good || more === '' ? '' : ` → ${JSON.stringify(more).slice(0, 500)}`}`); if (!good) failed.push(`${name}: ${what}`); return good; };
  const until = async (what, fn, arg, ms = 12_000) => { for (const end = Date.now() + ms; ;) { const v = await ask(fn, arg).catch((x) => String(x)); if (v === true) return ok(what, true); if (Date.now() > end) { if (process.env.BILDER) await p.screenshot({ path: `${process.env.BILDER}/${name}-fehl.png` }); return ok(what, false, v); } await p.waitForTimeout(80); } };
  // Ohne Grafikkarte kostet ein Bild fast eine Sekunde. Gezeichnet wird darum nur jedes 40., die Simulation läuft unverändert.
  const thin = () => ask(({ k }) => { const r = k.render; if (r.thinned) return; r.thinned = true; const draw = r.frame.bind(r); let n = 0; r.frame = (s, dt) => { if (window.__draw || n++ % 40 === 0) draw(s, dt); }; });
  const ready = async () => { await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 90_000 }); await thin(); };
  // Ohne Startseite und Rundgang; die prüft der Lauf zur Bedienung.
  await p.addInitScript(() => { const k = 'eclipse-editor-vorlieben'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ welcome: false, toured: true })); });
  await p.goto(ADDRESS); await ready();
  const run = (line) => p.evaluate((l) => window.__editor.commands.line(l).then(() => true, (e) => `FEHLER ${e.message}`), line), panel = (id) => p.locator(`[data-panel="${id}"]`), blur = () => p.evaluate(() => document.activeElement?.blur?.());
  const shots = process.env.BILDER, pic = async (id) => { if (!shots) return; await ask(({ e }) => { window.__draw = true; return new Promise((r) => { let n = 0; const off = e.game.on('frame', () => { if (++n > 2) { off(); r(); } }); setTimeout(r, 6000); }); }); await p.screenshot({ path: `${shots}/${name}-${id}.png` }); await ask(() => { window.__draw = false; }); };
  return {
    p, ask, ok, until, ready, run, panel, blur, pic, noise,
    /** Szene starten und anhalten */ scene: async (line = 'scene.start woods "" wanderer 7', pause = true) => { const r = await run(line); if (r !== true) throw new Error(`${line}: ${r}`); await p.waitForFunction(() => window.__editor.game.kit?.world?.state.tick > 3, null, { timeout: 60_000 }); if (pause) await run('game.pause'); },
    open: async (...ids) => { await p.evaluate((l) => { const { dock } = window.__editor; dock.use({ root: { type: 'split', dir: 'row', sizes: [0.36, ...l.map(() => 0.64 / l.length)], kids: [{ type: 'tabs', tabs: ['viewport'], active: 'viewport' }, ...l.map((id) => ({ type: 'tabs', tabs: [id], active: id }))] }, floats: [] }); }, ids); for (const id of ids) await panel(id).waitFor(); },
    number: async (box, label, v) => { const i = box.getByLabel(label, { exact: true }).first(); await i.fill(String(v)); await i.press('Enter'); },
    toast: (text, ms = 8000) => p.locator('.ed-toast', { hasText: text }).first().waitFor({ timeout: ms }).then(() => true, () => false),
    /** sum der ganzen Welt samt Zufall */ sum: () => ask(({ k }) => k.part('states').sum()),
    done: async () => { ok('keine Fehler auf der Seite', !noise.length, noise.slice(0, 4)); await p.close(); },
  };
}
