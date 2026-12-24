/**
 * Was ist von einer Etappe zu sehen? Öffnet alle Fenster in drei Stellungen und vergleicht ihre Texte: alles aus, nur Etappe 1, alle Etappen.
 * node e2e/etappen.mjs <ordner> [--ohne-kapitel]
 * Je Stellung `<name>.txt`, dazu die Zeilen, die gegenüber „aus“ neu sind. Fehler, wenn „aus“ die Frostkrone nennt oder „e1“ eine Tür oder die Jagd.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const dir = process.argv[2], plain = process.argv.includes('--ohne-kapitel'); mkdirSync(dir, { recursive: true });
/** setzt die Schalter in src/data/stages.ts nur für diesen Server */
const flip = (on) => ({ name: 'etappen', enforce: 'pre', transform(code, id) { if (!/data\/stages\.ts/.test(id)) return; const next = code.replace(/const ON = \{[^}]*\};/, `const ON = { frost: ${on > 0}, doors: ${on > 1}, hunts: ${on > 2} };`); if (next === code) throw new Error('Schalter nicht gefunden'); return next; } });
const PANELS = ['guide', 'archive', 'character', 'inventory', 'portal', 'smithy', 'market', 'sanctuary', 'training', 'pause', 'news'], LATER = /vereiste(n|r)? Tür|Jagdbrett|Hauptleute|Kettenglied|\bJorid\b|undefined/i, FROST = /Frostkrone|Winterburg|\bEdda\b|Halvar|Wintersilber|Linns Laterne|Aufgewärmt/i;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), seen = {}; let bad = 0;
for (const [name, on] of [['aus', 0], ['e1', 1], ['alle', 3]]) {
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent', plugins: [flip(on)] }); await server.listen();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errors = [], lines = new Set(); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?${plain ? '' : 'kapitel'}`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 180000 });
  // Stand direkt nach Kapitel 5, wie ihn ein Spieler der heutigen Fassung mitbringt: durch das echte Laden geschickt
  await page.evaluate(async () => {
    const app = window.__app, { repairProfile } = await import('/src/meta/saving/repair.ts'); app.createCharacter('Probe', 'guardian'); app.updateSettings((s) => { s.quality = 'low'; }); const p = app.profile; app.character.level = 21; p.story.flags.prolog_done = 1; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
    for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { p.story.bosses[b] = 'wanderer'; p.story.flags[`boss_${b}`] = 1; } for (const b in p.hub.buildings) p.hub.buildings[b] = 3;
    const next = repairProfile(JSON.parse(JSON.stringify(p))).profile; Object.assign(p.story, next.story); app.enterHub();
  });
  await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000 }); await page.waitForTimeout(1500);
  const read = async (where) => { for (const l of (await page.evaluate(() => document.body.innerText)).split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 3)) lines.add(`${where}: ${l}`); };
  const open = await page.evaluate(() => window.__app.profile.story.unlockedRegions.join()); console.log(`${name}: offen ${open}`); if (open.includes('frostcrown') !== on > 0) { bad++; console.log('  ✗ Freischaltung falsch'); }
  for (const p of PANELS) {
    await page.evaluate((x) => window.__app.emit('panel', x), p); await page.waitForTimeout(500); await read(p);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('[data-fk^="tab-"],[data-fk^="page-"],[role="tab"],[data-fk^="rg-"]')].map((_, i) => i));
    for (const i of tabs) { await page.evaluate((k) => [...document.querySelectorAll('[data-fk^="tab-"],[data-fk^="page-"],[role="tab"],[data-fk^="rg-"]')][k]?.click(), i); await page.waitForTimeout(250); await read(p); }
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); if (!(await page.evaluate(() => !!document.querySelector('.window')))) break; }
  }
  // Alle Gespräche nacheinander, wie sie in der Zuflucht anstehen
  for (const l of await page.evaluate(async () => { const { npcById } = await import('/src/data/npcs/index.ts'), out = []; for (const id of ['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla']) { const n = npcById(id); for (const t of n.talks) out.push(`${id} ${t.id}: ${JSON.stringify(t)}`); for (const i of n.idle) out.push(`${id} beiläufig: ${i.text}`); } return out; })) lines.add(`Gespräch ${l}`);
  seen[name] = [...lines]; writeFileSync(`${dir}/${name}.txt`, seen[name].join('\n')); const base = new Set(seen.aus), fresh = seen[name].filter((l) => !base.has(l)); if (on) writeFileSync(`${dir}/${name}-neu.txt`, fresh.join('\n'));
  const hits = seen[name].filter((l) => (on === 0 && FROST.test(l)) || (on < 2 && LATER.test(l))); bad += hits.length; console.log(`  ${lines.size} Zeilen, ${on ? `${fresh.length} neu, ` : ''}${hits.length} falsche`); for (const l of hits.slice(0, 20)) console.log(`  ✗ ${l.slice(0, 260)}`); if (errors.length) { bad += errors.length; console.log('  Fehler', errors); } await page.close(); await server.close();
}
await browser.close(); process.exit(bad ? 1 : 0);
