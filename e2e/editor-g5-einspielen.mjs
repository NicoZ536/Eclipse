/**
 * Inhalt aus Paket G5 im normalen Spiel: eigener Effekt, Fähigkeit, Waffe, Vorlage, Raumstimmung, Gespräch und Auftrag. In drei kurzen Teilen:
 *   node e2e/editor-g5-einspielen.mjs paket <datei.eclipse.json>   im Editor zusammenstellen (braucht `npm run dev`)
 *   node e2e/editor-g5-einspielen.mjs bau <datei> <leerer ordner>  in einer Wegwerf-Kopie einspielen und Spiel und Server bauen
 *   node e2e/editor-g5-einspielen.mjs spiel <ordner>               allein und zu zweit spielen, danach --leeren
 */
import { execFileSync, spawnSync } from 'node:child_process'; import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync } from 'node:fs'; import { dirname, join, resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), [teil, ...a] = process.argv.slice(2), pfad = a.map((x) => resolve(x)); let fehler = 0; const ok = (was, gut, mehr = '') => { console.log(`${gut ? '  ✓' : '  ✗ FEHLER'} ${was}${gut || !mehr ? '' : `: ${typeof mehr === 'string' ? mehr : JSON.stringify(mehr)}`}`); if (!gut) fehler++; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cwd, cmd, args) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' }); if (r.status) console.error(r.stdout?.slice(-2500), r.stderr?.slice(-2500)); return r; };

async function paket() {
  const { openEditor } = await import('./editor-schritte.mjs'), t = await openEditor({ w: 1440, h: 820 });
  try {
    await t.cmd('scene.start woods'); await t.page.waitForFunction(() => window.__editor.game.kit?.world, null, { timeout: 40000 }); await t.page.waitForTimeout(800); await t.js((e) => { e.game.mode = 'edit'; });
    await t.cmd('effects.create sparks'); await t.js((e, k) => k.part('effects').close()); await t.cmd('skills.create fireball'); await t.cmd('skills.weapon'); await t.cmd('story.create job');
    const sections = await t.js((e) => {
      const fx = Object.keys(e.project.raw('effects').own)[0], skill = Object.keys(e.project.raw('skills').own)[0], talk = Object.keys(e.project.raw('story').talks)[0], quest = Object.keys(e.project.raw('story').quests)[0];
      e.project.edit('effects', 'Einsatz', (d) => { d.abilities[skill] = { active: fx }; }); e.project.edit('environment', 'Startraum', (d) => { d.rooms = { ...d.rooms, woods: { 'type:start': { fogNear: 3, fogFar: 26 } } }; });
      /* ohne Person: Das Gespräch beginnt durch ein Signal, der Auftrag gibt sofort Gold */ e.project.edit('story', 'Beginn', (d) => { d.talks[talk].start = 'start'; d.talks[talk].at = ''; d.quests[quest].steps[0].ways[0].n = 2; });
      return { fx, skill, talk, quest };
    });
    const file = await t.js((e) => e.project.toJSON()); ok('Projekt zusammengestellt', Object.keys(file.sections).length >= 4, Object.keys(file.sections)); console.log('    ', JSON.stringify(sections));
    await t.cmd('project.settings export').catch(() => {}); await t.page.getByText('Bereit zum Einspielen').waitFor({ timeout: 15000 }).then(() => ok('Der Prüfbericht hat keine Einwände', true), async () => ok('Der Prüfbericht hat keine Einwände', false, await t.page.locator('dialog[open]').innerText().catch(() => '')));
    const [d] = await Promise.all([t.page.waitForEvent('download', { timeout: 15000 }), t.page.getByRole('button', { name: 'Inhaltspaket sichern' }).click()]); await d.saveAs(pfad[0]); ok('Inhaltspaket gesichert', existsSync(pfad[0])); ok('Keine Fehler in der Browserkonsole', !t.log.length, t.log.slice(0, 3).join('\n'));
  } finally { await t.b.close(); }
}
function bau() {
  const [file, to] = pfad; if (existsSync(to) && readdirSync(to).length) throw new Error('Der Ordner ist nicht leer.'); mkdirSync(to, { recursive: true });
  for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean)) if (existsSync(join(root, f))) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(root, f), join(to, f)); } symlinkSync(join(root, 'node_modules'), join(to, 'node_modules'));
  const said = run(to, 'npm', ['run', '-s', 'editor:einspielen', file]); console.log(said.stdout); ok('Einspielen', said.status === 0 && /Effekte/.test(said.stdout) && /Gespräche und Aufträge: 2/.test(said.stdout) && /Fähigkeiten und Waffen: 2/.test(said.stdout)); if (said.status) return;
  ok('Spiel und Server lassen sich mit dem Inhalt bauen', run(to, 'npx', ['vite', 'build', '--logLevel', 'error']).status === 0 && run(to, 'npm', ['run', '-s', 'server:build']).status === 0);
}
async function spiel() {
  const copy = pfad[0]; process.chdir(copy); const { PASSWORD, buildAll, depart, devices, game, inside, launch, steer, together, until } = await import(pathToFileURL(join(copy, 'e2e/spielserver.mjs')).href); await buildAll(true); const g = await game('/', { E2E_KAPITEL: '0' }); await g.start();
  const inhalt = (n) => JSON.parse(readFileSync(join(copy, `src/pack/content/${n}.json`), 'utf8')), fx = Object.keys(inhalt('effects').own)[0], skill = Object.keys(inhalt('skills').own)[0], quest = Object.keys(inhalt('story').quests)[0], browser = await launch(), d = devices(browser, g, '/', process.env.BILDER ?? true);
  try {
    const mk = async (name, cls) => { const p = await d.device(name, '&kapitel=0', { width: 960, height: 540 }), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); if (!r.ok) throw new Error(r.message); await p.evaluate(([n, c]) => { const a = window.__app; a.createCharacter(n, c); a.act((q) => { q.story.flags.prolog_done = 1; return { ok: true }; }); }, [name, cls]); return p; };
    const hear = (p) => p.evaluate(() => { window.__got = []; const app = window.__app; app.on('sim', (e) => { if (e.type === 'dialog') window.__got.push(e.dialog.text); if (e.type === 'script' && e.what === 'task') window.__got.push(JSON.parse(e.name).text); }); }), answer = async (p) => { await p.locator('.talk-row[data-option=a]').waitFor({ timeout: 40000 }); await wait(400); await p.locator('.talk-row[data-option=a]').click(); }, line = (p) => p.locator('.board-lines[data-pack=story]').textContent({ timeout: 20000 }).catch(() => 'fehlt');
    const S = await mk('Cassia', 'arcanist'); ok('Das Spiel lädt nichts aus dem Editor', !(await S.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/editor\//.test(r.name)))));
    await S.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await inside(S, 'woods'); await answer(S); await answer(S); ok('Allein: Das Gespräch gibt den Auftrag, die Zeile steht im Bild', /\(0 von 2\)/.test(await line(S)), await line(S));
    const nebel = await S.evaluate(() => { const u = window.__app.render.u; return u.uFogP.value.y; }); ok('Raumstimmung im Startraum', Math.abs(nebel - 26) < 3, String(nebel)); if (process.env.BILDER) await S.screenshot({ path: join(process.env.BILDER, 'g5-spiel.png') });
    await S.evaluate(([id, f]) => { const app = window.__app, w = app.session.world, me = w.players[0], seen = []; app.on('sim', (e) => { if (e.type === 'cast' && e.ability === id) seen.push(e.phase); }); me.setup.abilities[0] = id; window.__seen = seen; me.energy = 100; app.render.handle({ type: 'fx', fx: f, x: me.x, z: me.z, r: 2, element: 'fire', dir: 0 }, app.session); }, [skill, fx]);
    await S.evaluate(() => { const c = document.querySelector('#ui'); c?.focus?.(); }); await S.keyboard.down('q'); await wait(900); await S.keyboard.up('q'); await until(S, () => window.__seen.includes('active'), null, 15000).catch(() => {}); ok('Die eigene Fähigkeit lässt sich mit der Taste einsetzen', (await S.evaluate(() => window.__seen)).includes('active'), await S.evaluate(() => window.__seen)); await d.close('Cassia');
    const A = await mk('Astra', 'guardian'), B = await mk('Boreas', 'guardian'); await together([A, B]); await depart([A, B], 'woods'); for (const p of [A, B]) { await steer(p); await hear(p); }
    const server = async () => (await g.act({ do: 'js', code: `return w.mem.skripte?.state?.story_woods?.vars[${JSON.stringify(`q:${quest}`)}]` })).got, erster = await Promise.any([A, B].map(async (p) => { await p.locator('.talk-row[data-option=a]').waitFor({ timeout: 40000 }); return p; })); await answer(erster); await answer(erster); await wait(1200);
    ok('Zu zweit: Der Spielserver führt den Auftrag', await server() === 's1', await server()); const l = [await line(A), await line(B)]; ok('Beide sehen dieselbe Auftragszeile', l[0] === l[1] && /0 von 2/.test(l[0]), l); ok('Keine Fehler auf den Seiten', !d.errors.length, d.errors.slice(0, 4).join('\n'));
  } catch (e) { ok('Spiel läuft durch', false, e.stack?.slice(0, 900)); } finally { await browser.close(); await g.close(); process.chdir(root); }
  const said = run(copy, 'npm', ['run', '-s', 'editor:einspielen', '--', '--leeren']); ok('--leeren nimmt alles spurlos zurück', said.status === 0 && spawnSync('diff', ['-r', join(root, 'src/pack/content'), join(copy, 'src/pack/content')]).status === 0, said.stdout);
}
await ({ paket, bau, spiel })[teil]?.(); if (!teil) console.log('Teile: paket, bau, spiel'); console.log(fehler ? `${fehler} Fehler` : 'Alles bestanden'); process.exit(fehler ? 1 : 0);
