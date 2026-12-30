/**
 * Inhalt aus Paket G5 im normalen Spiel: eigener Effekt an einer Fähigkeit, verbundene Vorlage in der Szene, Raumstimmung. In drei kurzen Teilen:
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
    await t.cmd('effects.create sparks'); await t.js((e, k) => k.part('effects').close()); 
    const sections = await t.js((e) => {
      const fx = Object.keys(e.project.raw('effects').own)[0], skill = e.game.kit.registry.Classes.get('arcanist').startAbilities[0];
      e.project.edit('effects', 'Einsatz', (d) => { d.abilities[skill] = { active: fx }; }); e.project.edit('environment', 'Startraum', (d) => { d.rooms = { ...d.rooms, woods: { 'type:start': { fogNear: 3, fogFar: 26 } } }; });
      return { fx, skill };
    });
    const file = await t.js((e) => e.project.toJSON()); ok('Projekt zusammengestellt', Object.keys(file.sections).length >= 2, Object.keys(file.sections)); console.log('    ', JSON.stringify(sections));
    await t.cmd('project.settings export').catch(() => {}); await t.page.getByText('Bereit zum Einspielen').waitFor({ timeout: 15000 }).then(() => ok('Der Prüfbericht hat keine Einwände', true), async () => ok('Der Prüfbericht hat keine Einwände', false, await t.page.locator('dialog[open]').innerText().catch(() => '')));
    const [d] = await Promise.all([t.page.waitForEvent('download', { timeout: 15000 }), t.page.getByRole('button', { name: 'Inhaltspaket sichern' }).click()]); await d.saveAs(pfad[0]); ok('Inhaltspaket gesichert', existsSync(pfad[0])); ok('Keine Fehler in der Browserkonsole', !t.log.length, t.log.slice(0, 3).join('\n'));
  } finally { await t.b.close(); }
}
function bau() {
  const [file, to] = pfad; if (existsSync(to) && readdirSync(to).length) throw new Error('Der Ordner ist nicht leer.'); mkdirSync(to, { recursive: true });
  for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean)) if (existsSync(join(root, f))) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(root, f), join(to, f)); } symlinkSync(join(root, 'node_modules'), join(to, 'node_modules'));
  const said = run(to, 'npm', ['run', '-s', 'editor:einspielen', file]); console.log(said.stdout); ok('Einspielen', said.status === 0 && /Effekte/.test(said.stdout) && /Umgebung/.test(said.stdout)); if (said.status) return;
  ok('Spiel und Server lassen sich mit dem Inhalt bauen', run(to, 'npx', ['vite', 'build', '--logLevel', 'error']).status === 0 && run(to, 'npm', ['run', '-s', 'server:build']).status === 0);
}
async function spiel() {
  const copy = pfad[0]; process.chdir(copy); const { PASSWORD, buildAll, depart, devices, game, inside, launch, steer, together, until } = await import(pathToFileURL(join(copy, 'e2e/spielserver.mjs')).href); await buildAll(true); const g = await game('/', { E2E_KAPITEL: '0' }); await g.start();
  const effekte = JSON.parse(readFileSync(join(copy, 'src/pack/content/effects.json'), 'utf8')), fx = Object.keys(effekte.own)[0], skill = Object.keys(effekte.abilities)[0], browser = await launch(), d = devices(browser, g, '/', process.env.BILDER ?? true);
  try {
    const mk = async (name, cls) => { const p = await d.device(name, '&kapitel=0', { width: 960, height: 540 }), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); if (!r.ok) throw new Error(r.message); await p.evaluate(([n, c]) => { const a = window.__app; a.createCharacter(n, c); a.act((q) => { q.story.flags.prolog_done = 1; return { ok: true }; }); }, [name, cls]); return p; };
    /** Lebende Teilchen kurz nach einem Ereignis und eine Weile davor */ const teilchen = (p, ereignis) => p.evaluate(async ([ereignis, skill, fx]) => { window.__alle = true; const app = window.__app, s = app.session, me = s.state.actors.find((a) => a.id === s.localId), kids = []; app.render.scene.traverse((o) => { if (o.geometry?.attributes?.a5 && o.geometry.attributes.a0?.data?.stride === 24) kids.push(o); }); const leb = () => kids.reduce((n, m) => { const a = m.geometry.attributes.a0.data.array; for (let i = 0; i < m.geometry.instanceCount; i++) if (a[i * 24 + 3] > 0) n++; return n; }, 0), warte = (ms) => new Promise((r) => setTimeout(r, ms)); await warte(1200); const vor = leb(); let most = 0; app.render.handle(ereignis === 'fx' ? { type: 'fx', fx, x: me.x, z: me.z, r: 2, element: 'fire', dir: 0 } : { type: 'cast', actorId: me.id, ability: skill, phase: 'active' }, s); for (let i = 0; i < 12; i++) { await warte(60); most = Math.max(most, leb()); } return { vor, most, schichten: kids.length }; }, [ereignis, skill, fx]);
    const S = await mk('Cassia', 'arcanist'); ok('Das Spiel lädt nichts aus dem Editor', !(await S.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/editor\//.test(r.name)))));
    await S.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await inside(S, 'woods');
    /* sie blendet ein */ await until(S, () => window.__app.render.u.uFogP.value.y < 28, null, 15000).catch(() => {}); const nebel = await S.evaluate(() => { const u = window.__app.render.u; return u.uFogP.value.y; }); ok('Raumstimmung im Startraum', Math.abs(nebel - 26) < 3, String(nebel)); if (process.env.BILDER) await S.screenshot({ path: join(process.env.BILDER, 'g5-spiel.png') });
    const eigen = await teilchen(S, 'fx'), kampf = await teilchen(S, 'cast'); ok('Der eigene Effekt erscheint', eigen.most > eigen.vor + 5, eigen); ok('Er erscheint auch an der Fähigkeit', kampf.most > kampf.vor + 5, kampf); await d.close('Cassia');
    const A = await mk('Astra', 'guardian'), B = await mk('Boreas', 'guardian'); await together([A, B]); await depart([A, B], 'woods'); for (const p of [A, B]) await steer(p);
    const l = [await teilchen(A, 'fx'), await teilchen(B, 'fx')]; ok('Zu zweit: Beide Geräte zeigen ihn', l.every((x) => x.most > x.vor + 5), l); ok('Keine Fehler auf den Seiten', !d.errors.length, d.errors.slice(0, 4).join('\n'));
  } catch (e) { ok('Spiel läuft durch', false, e.stack?.slice(0, 900)); } finally { await browser.close(); await g.close(); process.chdir(root); }
  const said = run(copy, 'npm', ['run', '-s', 'editor:einspielen', '--', '--leeren']); ok('--leeren nimmt alles spurlos zurück', said.status === 0 && spawnSync('diff', ['-r', join(root, 'src/pack/content'), join(copy, 'src/pack/content')]).status === 0, said.stdout);
}
await ({ paket, bau, spiel })[teil]?.(); if (!teil) console.log('Teile: paket, bau, spiel'); console.log(fehler ? `${fehler} Fehler` : 'Alles bestanden'); process.exit(fehler ? 1 : 0);
