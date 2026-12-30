/**
 * Der ganze Weg eines Skripts: im Editor mit der Maus zusammensetzen, spielen, speichern, neu laden, Inhaltspaket sichern, in einer Wegwerf-Kopie des Repos einspielen, Spiel und Server bauen
 * und belegen, dass es im normalen Spiel ohne Editor läuft, allein und zu zweit auf beiden Geräten gleich.
 * node e2e/editor-einspielen.mjs [--nur-editor] [--paket datei.json: Editorteil überspringen] [--kopie ordner: vorhandene, schon gebaute Kopie] [--bilder ordner] [--behalten]
 * Der Editorteil braucht `npm run dev`; die Kopie liegt im Zwischenordner des Systems und verschwindet danach.
 */
import { execFileSync, spawnSync } from 'node:child_process'; import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { basename, dirname, join, resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), has = (n) => args.includes(n), arg = (n) => (has(n) ? resolve(args[args.indexOf(n) + 1]) : null), shots = arg('--bilder'); if (shots) mkdirSync(shots, { recursive: true });
let failed = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'FEHL'} ${what}${yes ? '' : ` ${typeof more === 'string' ? more : JSON.stringify(more)}`}`); if (!yes) failed++; return yes; }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), temp = mkdtempSync(join(tmpdir(), 'eclipse-einspielen-'));

// ---------------------------------------------------------------- im Editor
async function compose() {
  const { openEditor } = await import('./editor-schritte.mjs'), t = await openEditor({ w: 1600, h: 950 }), { page, js, cmd } = t; page.setDefaultTimeout(15_000);
  const until = async (fn, a, ms = 15_000) => { const end = Date.now() + ms; for (;;) { const v = await js(fn, a); if (v || Date.now() > end) return v; await wait(80); } }, mid = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const drag = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 }); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up(); await wait(150); };
  /** Stelle neben dem Helden auf dem Bildschirm */ const spot = (dx, dz) => js((_e, k, [dx, dz]) => { const p = k.world.players[0], f = document.querySelector('iframe').getBoundingClientRect(), s = f.width / k.window.innerWidth, q = k.view.project(p.x + dx, 0, p.z + dz); return { x: f.x + q.x * s, y: f.y + q.y * s }; }, [dx, dz]);
  /* Ohne Grafikkarte genügt jedes zehnte Bild, für ein Foto alle */ const thin = () => js((_e, k) => { k.app.updateSettings((s) => { s.quality = 'low'; }); const f = k.render.frame.bind(k.render); let n = 0; k.render.every = 10; k.render.frame = (s, dt) => { if (n++ % k.render.every === 0) f(s, dt); }; }), every = (v) => js((_e, k, v) => { k.render.every = v; }, v), shot = async (n) => { if (!shots) return; await every(1); await wait(700); await page.screenshot({ path: join(shots, `${n}.png`) }); await every(10); };
  try {
    await thin(); await cmd('scene.start woods "" wanderer 5'); await until((_e, k) => !!k.world?.players.length); await cmd('window.open scripting'); await page.click('[data-template=empty]'); await wait(300);
    const script = () => js((e) => e.project.raw('scripts').scripts.at(-1)), id = async (type) => (await script()).nodes.find((n) => n.type === type)?.id, find = async (words) => { await page.locator('.pk input').waitFor(); await page.keyboard.type(words); await wait(150); await page.keyboard.press('Enter'); await wait(250); };
    await page.locator(`[data-node=${await id('start')}] .gr-head`).click(); await page.keyboard.press('Delete'); const area = await page.locator('.gr').boundingBox(); await page.mouse.move(area.x + 60, area.y + 40); await page.keyboard.press('Tab'); await find('Trigger betreten');
    await page.locator(`[data-node=${await id('enter')}] [data-port="in.zone"] .pk-btn`).click(); await find('Neue Zone'); await drag(await spot(3.5, -3.5), await spot(5.5, -3.5)); ok('Zone im Bild aufgezogen und gleich eingetragen', /^place:/.test((await script()).nodes[0].values?.zone ?? ''), await script());
    await page.getByRole('button', { name: 'Tor im Bild setzen' }).click(); await drag(await spot(-4, -5), await spot(-2, -5)); await wait(150); ok('Tür im Bild gesetzt und in der Breite gezogen, sie steht in der Welt', await js((_e, k) => { const g = k.world.state.gates.at(-1); return g.closed && g.len === 4 && Math.abs(g.x - k.world.map.spawn.x + 4) < 0.1; }), await script());
    const chain = async (from, words) => { const o = await mid(page.locator(`[data-node=${from}] [data-port="out.out"] .gr-dot`)); await drag(o, { x: o.x + 70, y: o.y + 12 }); await find(words); };
    await chain(await id('enter'), 'Animation abspielen'); await chain(await id('anim'), 'Klang abspielen'); await chain(await id('sound'), 'Tür öffnen'); await page.locator(`[data-node=${await id('gate')}] [data-port="in.gate"] .pk-btn`).click(); await find('Tor 1');
    const s = await script(); ok('Vier Bausteine, drei Leitungen, auf jede Karte passend', s.nodes.map((n) => n.type).join() === 'enter,anim,sound,gate' && s.wires.length === 3 && s.scope.seed === undefined && s.places.every((p) => p.base === 'start'), s); ok('Prüfung ohne Befund', await page.locator('.sc-good').isVisible()); await shot('1-zusammengesetzt');
    // spielen
    await js((_e, k) => { window.__heard = []; k.on('sim', (e) => { if (e.type === 'script' || e.type === 'gate') window.__heard.push([e.type, e.name ?? e.closed]); }); }); const f = await page.locator('iframe').boundingBox(); await page.mouse.click(f.x + f.width / 2, f.y + 60); await page.keyboard.press('F5'); await page.keyboard.down('d'); const opened = await until((_e, k) => !k.world.state.gates.at(-1).closed, null, 25_000); await page.keyboard.up('d');
    ok('Mit der Tastatur hineingelaufen: Klang, dann Tür auf', opened && (await js(() => JSON.stringify(window.__heard))) === '[["script","lever"],["gate",false]]', await js((_e, k) => [window.__heard, k.world.players[0].x, k.world.map.spawn.x])); await shot('2-gespielt'); await page.keyboard.press('F5');
    // speichern, neu laden, sichern
    await cmd('project.settings project'); await page.getByLabel('Projektname').fill('Torprobe'); await page.keyboard.press('Tab'); await page.keyboard.press('Control+s'); await until((e) => !e.project.dirty); await page.reload({ waitUntil: 'commit' }); await page.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 60_000 }); await thin();
    ok('Nach Speichern und Neuladen unverändert da', await until((e, _k, was) => { const flat = (v) => (Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, flat(x)])) : v); return JSON.stringify(flat(e.project.raw('scripts').scripts.at(-1) ?? null)) === JSON.stringify(flat(was)); }, s, 20_000)); await cmd('project.settings export'); await page.getByText('Bereit zum Einspielen').waitFor(); await shot('3-pruefen');
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Inhaltspaket sichern' }).click()]), path = join(temp, file.suggestedFilename()); await file.saveAs(path); ok('Inhaltspaket gesichert', existsSync(path)); const log = [...new Set(t.log)]; ok('Keine Fehler in der Konsole', !log.length, log.slice(0, 5).join('\n')); return path;
  } finally { await t.b.close(); }
}

// ---------------------------------------------------------------- Wegwerf-Kopie
const run = (cwd, cmd, a) => { const r = spawnSync(cmd, a, { cwd, encoding: 'utf8' }); if (r.status) console.error(r.stdout?.slice(-2500), r.stderr?.slice(-2500)); return r; };
function copyRepo() { const to = join(temp, 'repo'); mkdirSync(to); for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean)) if (existsSync(join(root, f))) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(root, f), join(to, f)); } symlinkSync(join(root, 'node_modules'), join(to, 'node_modules')); return to; }

// ---------------------------------------------------------------- normales Spiel, allein und zu zweit
async function play(copy) {
  process.chdir(copy); const { PASSWORD, buildAll, depart, devices, game, inside, launch, steer, together, until } = await import(pathToFileURL(join(copy, 'e2e/spielserver.mjs')).href);
  await buildAll(true); const g = await game('/', { E2E_KAPITEL: '0' }); await g.start(); const browser = await launch(), d = devices(browser, g, '/', shots);
  try {
    const mk = async (name, cls) => { const p = await d.device(name, '&kapitel=0', { width: 640, height: 360 }), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); if (!r.ok) throw new Error(r.message); await p.evaluate(([n, c]) => { const a = window.__app; a.createCharacter(n, c); a.act((q) => { q.story.flags.prolog_done = 1; return { ok: true }; }); }, [name, cls]); return p; };
    /** Merkt sich, was das Skript an diesem Gerät auslöst */ const listen = (p) => p.evaluate(() => { window.__got = []; window.__moved = false; const app = window.__app; app.on('sim', (e) => { if (e.type === 'script' || e.type === 'gate') window.__got.push([e.type, e.name ?? e.closed]); }); app.on('frame', () => { window.__moved ||= app.session?.state.actors.some((x) => x.kind === 'player' && x.anim.clip === 'interact') ?? false; }); });
    const look = (p) => p.evaluate(() => { const s = window.__app.session, g = s.state.gates.at(-1), o = s.map.spawn; return { x: +(g.x - o.x).toFixed(2), z: +(g.z - o.z).toFixed(2), closed: g.closed, look: g.look, seed: s.state.run.seed }; });
    /** Läuft in die Zone des Skripts */ const walk = (p, at) => p.evaluate((q) => { window.__act = (i, s) => { const me = s.state.actors.find((a) => a.id === s.localId), dx = s.map.spawn.x + q.x - me.x, dz = s.map.spawn.z + q.z - me.z, l = Math.hypot(dx, dz); if (l > 0.4) { i.mx = dx / l; i.mz = dz / l; } }; }, at);
    const zone = JSON.parse(readFileSync(join(copy, 'src/pack/content/scripts.json'), 'utf8')).scripts[0].places[0], gate = JSON.parse(readFileSync(join(copy, 'src/pack/content/scripts.json'), 'utf8')).scripts[0].places[1], S = await mk('Cassia', 'shade');
    ok('Das Spiel lädt nichts aus dem Editor', !(await S.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/editor\//.test(r.name)))) && (await S.evaluate(() => fetch('editor.html').then((r) => r.status))) === 404);
    // allein
    await S.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await inside(S, 'woods'); await steer(S); await listen(S); const solo = await look(S); ok('Allein auf einer gewürfelten Karte: Die Tür steht an ihrer Stelle und ist zu', solo.closed && Math.abs(solo.x - gate.x) < 0.02 && Math.abs(solo.z - gate.z) < 0.02, solo); await wait(800); ok('Ohne Auslöser geschieht nichts', (await look(S)).closed);
    await walk(S, zone); await until(S, () => window.__app.session.state.gates.at(-1).closed === false, null, 40_000); await wait(300); const alone = await S.evaluate(() => [window.__moved, ...window.__got]); ok('Allein: Animation, Klang, Tür', JSON.stringify(alone) === '[true,["script","lever"],["gate",false]]', alone); if (shots) await S.screenshot({ path: join(shots, '4-allein.png') });
    await d.close('Cassia');
    // zu zweit, gerechnet vom Spielserver
    const A = await mk('Astra', 'guardian'), B = await mk('Boreas', 'arcanist'); await together([A, B]); await depart([A, B], 'woods'); for (const p of [A, B]) { await steer(p); await listen(p); await p.evaluate(() => { window.__act = null; }); } const both = [await look(A), await look(B)], home = await g.act({ do: 'js', code: "const q=w.state.gates.at(-1),o=w.map.spawn;return {x:+(q.x-o.x).toFixed(2),z:+(q.z-o.z).toFixed(2),closed:q.closed,look:q.look,seed:w.state.run.seed}" });
    ok('Zu zweit: Beide Geräte und der Spielserver haben dieselbe geschlossene Tür', JSON.stringify(both[0]) === JSON.stringify(both[1]) && JSON.stringify(both[0]) === JSON.stringify(home.got) && both[0].closed && both[0].seed !== solo.seed, [both, home]);
    /* Die Gegner der Karte sollen den Weg nicht verstellen */ await g.act({ do: 'calm' }); await walk(B, zone); for (const p of [A, B]) await until(p, () => window.__app.session.state.gates.at(-1).closed === false, null, 40_000); await wait(400); const got = await Promise.all([A, B].map((p) => p.evaluate(() => [window.__moved, ...window.__got])));
    ok('Boreas betritt die Zone: Beide sehen Animation, hören Klang, dann geht die Tür auf', got.every((l) => JSON.stringify(l) === '[true,["script","lever"],["gate",false]]'), got); ok('Der Spielserver steht genauso', (await g.act({ do: 'js', code: 'return w.state.gates.at(-1).closed' })).got === false); if (shots) for (const [i, p] of [A, B].entries()) await p.screenshot({ path: join(shots, `5-zuzweit-${i + 1}.png`) });
    ok('Keine Fehler auf den Seiten', !d.errors.length, d.errors.slice(0, 5).join('\n'));
  } catch (e) { ok('Spiel läuft durch', false, e.stack?.slice(0, 1200)); await d.report?.().catch(() => {}); } finally { await browser.close(); await g.close(); process.chdir(root); }
}

try {
  let file = arg('--paket'), copy = arg('--kopie'); if (!copy) {
    file ??= await compose(); if (!has('--nur-editor')) {
      copy = copyRepo(); const said = run(copy, 'npm', ['run', '-s', 'editor:einspielen', file]); ok(`npm run editor:einspielen „${basename(file)}“`, said.status === 0 && /Skripte: 1/.test(said.stdout), said.stdout + said.stderr);
      const t = Date.now(); ok('Spiel, Editor und Server lassen sich mit dem Inhalt bauen', run(copy, 'npm', ['run', '-s', 'build']).status === 0 && run(copy, 'npm', ['run', '-s', 'server:build']).status === 0); console.log(`     Bau in ${Math.round((Date.now() - t) / 1000)} s`);
    }
  }
  if (copy) { await play(copy); if (!arg('--kopie')) { const said = run(copy, 'npm', ['run', '-s', 'editor:einspielen', '--', '--leeren']); ok('--leeren nimmt alles spurlos zurück', said.status === 0 && spawnSync('diff', ['-r', join(root, 'src/pack/content'), join(copy, 'src/pack/content')]).status === 0, said.stdout); } }
} catch (e) { ok('läuft durch', false, e.stack?.slice(0, 1500)); } finally { if (has('--behalten')) console.log(temp); else rmSync(temp, { recursive: true, force: true }); }
console.log(failed ? `${failed} Prüfungen fehlgeschlagen` : 'Alles in Ordnung'); process.exit(failed ? 1 : 0);
