/**
 * Was ist von einer Etappe zu sehen? Öffnet alle Fenster in drei Stellungen und vergleicht ihre Texte: alles aus, nur Etappe 1, alle Etappen.
 * node e2e/etappen.mjs <ordner> [--ohne-kapitel] [--neu | --mitte]
 * `--neu` nimmt ein neues Spiel, `--mitte` eines in Kapitel 3, beide nur mit Etappe 1: Dort darf noch niemand von der Frostkrone erfahren.
 * `--bis 7` prüft nur eine Stellung: Bis zu dieser Etappe ist alles offen, von den Gebieten danach darf nichts zu sehen sein.
 * Je Stellung `<name>.txt`, dazu die Zeilen, die gegenüber „aus“ neu sind. Fehler, wenn „aus“ die Frostkrone nennt oder „e1“ irgendetwas aus den Etappen 2 bis 8:
 * Gesucht wird nach festen Wörtern und nach den Namen aller Orte, Gegner, Gegenstände, Sets, Rohstoffe und Zustände, die erst später kommen.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const dir = process.argv[2], plain = process.argv.includes('--ohne-kapitel'), young = process.argv.includes('--neu') ? 0 : process.argv.includes('--mitte') ? 2 : null; mkdirSync(dir, { recursive: true });
const PANELS = ['map', 'settings', 'guide', 'archive', 'character', 'inventory', 'portal', 'smithy', 'market', 'sanctuary', 'training', 'pause', 'news'], LATER = /vereiste(n|r)? Tür|Jagdbrett|Hauptleute|Kettenglied|\bJorid\b|Leuchtturm|Nebelmeer|Unterstadt|Land im Morgen|Kette hinauf|Kette des Tages|frühe[rn] Morgen|\bRuna\b|Swantje|Kasimir|undefined/i, FROST = /Frostkrone|Winterburg|\bEdda\b|Halvar|Wintersilber|Linns Laterne|Aufgewärmt/i;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), seen = {}; let bad = 0;
const UPTO = +(process.argv[process.argv.indexOf('--bis') + 1] ?? 0) || 0, STAGE = { frostcrown: 1, lightsands: 4, skychain: 5, mistsea: 6, undercity: 7, morningland: 8 }, LAST = { 5: /Nebelmeer|Unterstadt|Land im Morgen|\bOsric\b|\bGreta\b/, 6: /Unterstadt|Land im Morgen|\bOsric\b|\bGreta\b/, 7: /Land im Morgen/ }[UPTO];
for (const [name, on] of UPTO ? [[`bis${UPTO}`, UPTO]] : young === null ? [['aus', 0], ['e1', 1], ['alle', 8]] : [[young ? 'mitte' : 'neu', 1]]) {
  process.env.VITE_ETAPPEN = String(on);
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errors = [], lines = new Set(); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?${plain ? '' : 'kapitel'}`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 180000 });
  // Stand direkt nach Kapitel 5, wie ihn ein Spieler der heutigen Fassung mitbringt: durch das echte Laden geschickt
  await page.evaluate(async (young) => {
    const app = window.__app, { repairProfile } = await import('/src/meta/saving/repair.ts'); app.createCharacter('Probe', 'guardian'); app.updateSettings((s) => { s.quality = 'low'; }); const p = app.profile; app.character.level = 21; p.story.flags.prolog_done = 1; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'].slice(0, (young ?? 4) + 1); if (young !== null) app.character.level = 1 + young * 4;
    for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'].slice(0, young ?? 5)) { p.story.bosses[b] = 'wanderer'; p.story.flags[`boss_${b}`] = 1; } for (const b in p.hub.buildings) p.hub.buildings[b] = 3;
    const next = repairProfile(JSON.parse(JSON.stringify(p))).profile; Object.assign(p.story, next.story); app.enterHub();
  }, young);
  await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000 }); await page.waitForTimeout(1500);
  const read = async (where) => { for (const l of (await page.evaluate(() => document.body.innerText)).split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 3)) lines.add(`${where}: ${l}`); };
  const open = await page.evaluate(() => window.__app.profile.story.unlockedRegions.join()); console.log(`${name}: offen ${open}`); if (open.includes('frostcrown') !== (on > 0 && young === null)) { bad++; console.log('  ✗ Freischaltung falsch'); }
  for (const p of PANELS) {
    await page.evaluate((x) => window.__app.emit('panel', x), p); await page.waitForTimeout(500); await read(p);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('[data-fk^="tab-"],[data-fk^="page-"],[role="tab"],[data-fk^="rg-"]')].map((_, i) => i));
    for (const i of tabs) { await page.evaluate((k) => [...document.querySelectorAll('[data-fk^="tab-"],[data-fk^="page-"],[role="tab"],[data-fk^="rg-"]')][k]?.click(), i); await page.waitForTimeout(250); await read(p); }
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); if (!(await page.evaluate(() => !!document.querySelector('.window')))) break; }
  }
  // Alle Gespräche nacheinander, wie sie in der Zuflucht anstehen
  for (const l of await page.evaluate(async () => { const { npcById } = await import('/src/data/npcs/index.ts'), out = []; for (const id of ['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla']) { const n = npcById(id); for (const t of n.talks) out.push(`${id} ${t.id}: ${JSON.stringify(t)}`); for (const i of n.idle) out.push(`${id} beiläufig: ${i.text}`); } return out; })) lines.add(`Gespräch ${l}`);
  const names = on > 1 && !UPTO ? [] : await page.evaluate(async ([upTo, stage]) => {
    const [{ Enemies, Regions, Statuses }, ids, { ITEM_BASES }, { LEGENDARIES }, { SETS }] = await Promise.all(['sim/registry.ts', 'contracts/ids.ts', 'data/items/index.ts', 'data/legendaryIds.ts', 'data/legendaries.ts'].map((f) => import(`/src/${f}`)));
    const first = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', ...Object.keys(stage).filter((r) => stage[r] <= (upTo || 1))], foes = (r) => [...r.enemies.map((e) => e.id), r.mini, r.boss].filter(Boolean), all = Regions.all().filter((r) => r.id !== 'hub'), early = new Set(all.filter((r) => first.includes(r.id)).flatMap(foes)), later = all.filter((r) => !first.includes(r.id));
    const src = new Set([...later.flatMap((r) => [r.id, r.boss]), ...(upTo > 1 ? [] : ['doors', 'fleet_captain', 'light_keeper', 'councilman']), 'house_steward']), foe = [...later.flatMap(foes), ...(upTo > 1 ? [] : [...ids.WARDEN_IDS, ...ids.CAPTAIN_IDS, ...ids.SOLDIER_IDS]), ...(upTo > 5 ? [] : ids.SEA_BOSS_IDS), ...(upTo > 4 ? [] : ids.SMITH_IDS)].filter((id) => !early.has(id));
    return [...new Set([...later.map((r) => r.name), ...foe.map((id) => Enemies.find(id)?.name), ...ITEM_BASES.filter((b) => src.has(b.from)).map((b) => b.name), ...LEGENDARIES.filter((l) => src.has(l.from)).map((l) => l.item), ...SETS.filter((l) => src.has(l.from)).map((l) => l.name), ...['sunglass', 'seaamber', 'bellbrass', 'dawnamber'].slice(upTo > 6 ? 3 : upTo > 5 ? 2 : upTo > 3 ? 1 : 0).map((r) => ids.RESOURCE_NAME[r]), ...(upTo > 6 ? ['daylit'] : upTo > 5 ? ['loud', 'daylit'] : upTo > 3 ? ['aboard', 'loud', 'daylit'] : ['heat', 'dazzled', 'aboard', 'sunstruck', 'shaded', 'loud', 'daylit']).map((x) => Statuses.find(x)?.name)])].filter((x) => x && x.length > 4 && !/^(Hitze|Fangeisen|Handschuhe)$/.test(x) /* gewöhnliche Wörter */);
  }, [UPTO, STAGE]);
  if (names.length) console.log(`  gesucht: ${names.length} Namen späterer Etappen`); const named = (l) => names.find((x) => new RegExp(`(^|[^\\p{L}])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(l));
  seen[name] = [...lines]; writeFileSync(`${dir}/${name}.txt`, seen[name].join('\n')); const base = new Set(seen.aus ?? []), fresh = seen[name].filter((l) => !base.has(l)); if (on) writeFileSync(`${dir}/${name}-neu.txt`, fresh.join('\n'));
  const notes = await page.evaluate(async () => (await import('/src/data/patchnotes.ts')).PATCH_NOTES.flatMap((n) => n.lines)); // Patchnotes dürfen ein neues Kapitel ankündigen
  const hits = seen[name].filter((l) => !notes.some((n) => l.endsWith(`: ${n}`)) && ((on === 0 || (young !== null && !l.startsWith('Gespräch'))) && FROST.test(l)) || (on < 2 && LATER.test(l)) || (UPTO && LAST?.test(l)) || !!named(l)); bad += hits.length; console.log(`  ${lines.size} Zeilen, ${on ? `${fresh.length} neu, ` : ''}${hits.length} falsche`); for (const l of hits.slice(0, 20)) console.log(`  ✗ ${named(l) ?? ''} · ${l.slice(0, 260)}`); if (errors.length) { bad += errors.length; console.log('  Fehler', errors); } await page.close(); await server.close();
}
await browser.close(); process.exit(bad ? 1 : 0);
