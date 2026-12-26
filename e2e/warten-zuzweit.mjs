/**
 * Gemeinsam weiter, mit zwei echten Browsern am echten Dienst: Der verschlossene Kampf wartet auf den Zweiten, beide lesen warum, und solange jemand einen Segen wählt, beginnt nichts.
 * node e2e/warten-zuzweit.mjs [--fertig: vorhandenen Bau benutzen] [--bilder ordner]
 */
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, depart, devices, game, launch, steps, together, until, wait } from './spielserver.mjs';
const at = process.argv.indexOf('--bilder'), dir = at > 0 ? process.argv[at + 1] : '', { ok } = steps(420, () => {});
await buildAll(process.argv.includes('--fertig')); const g = await game('/'); await g.start(); const browser = await launch(), d = devices(browser, g, '/', null);
const make = async (name, cls, view) => { const p = await d.device(name, '', view), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(([n, k]) => window.__app.createCharacter(n, k), [name, cls]); return p; };
const js = async (code) => (await g.act({ do: 'js', code })).got;
const shot = async (p, name) => { if (dir) { await p.evaluate(() => { window.__alle = true; }); await wait(2500); await p.screenshot({ path: `${dir}/${name}.png` }); } };
const text = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
/** Der hinterste Kampfraum wird zur verschlossenen Arena: Nicht jeder Auftrag hat eine, die Regel ist dieselbe. */
const KEY = `const key = w.map.rooms.find((r) => r.tags.includes('lock')) ?? w.map.rooms.filter((r) => r.type === 'combat').sort((a, b) => b.depth - a.depth)[0]; if (!key.tags.includes('lock')) { key.tags = ['lock']; delete w.mem.spawned[key.id]; } const by = (n) => w.players.find((p) => p.name === n); const put = (p, x, z) => { p.x = x; p.z = z; }; const shut = () => (w.mem.fights ?? []).some((f) => f.roomId === key.id);`;
let code = 0;
try {
  const A = await make('Astra', 'guardian', { width: 852, height: 393, touch: true }), B = await make('Mira', 'arcanist', { width: 393, height: 852, touch: true }), all = [A, B];
  await together(all); await depart(all); for (const p of all) await until(p, () => !document.querySelector('.dialog-veil') && !window.__app.curtain?.up && !window.__app.session.cinematic); ok('Zu zweit im Wald');
  await js(`${KEY} for (const p of w.players) p.hp = p.stats.maxHp = 1e7; put(by('Astra'), key.x, key.z); return 1;`);
  await until(A, () => /Warte auf Mira/.test(document.body.innerText), null, 12_000); await until(B, () => /wartet auf dich/.test(document.body.innerText), null, 12_000);
  assert.match(await text(A), /1\/2 da/); assert.equal(await js(`${KEY} return shut();`), false); ok('Der Kampf wartet; Astra liest „Warte auf Mira“, Mira „wartet auf dich“'); await shot(A, 'warten_astra'); await shot(B, 'warten_mira');
  const clash = await B.evaluate(() => { const [p, o] = ['.hud-ping', '.objective'].map((q) => document.querySelector(q).getBoundingClientRect()); return p.width > 0 && p.right > o.left && p.left < o.right && p.bottom > o.top && p.top < o.bottom; }); assert.equal(clash, false, 'Antwortzeit liegt über der Auftragszeile');
  // Mira wählt noch: auch wenn beide da sind, beginnt nichts
  const pick = async (p) => { for (let i = 0; i < 6 && await p.locator('.dialog-veil').count(); i++) { const c = p.locator('.dialog-veil button').first(); if (await c.count()) await c.tap({ timeout: 3000 }).catch(() => {}); await wait(900); } };
  await g.act({ do: 'boon', name: 'Mira' }); await until(B, () => !!document.querySelector('.dialog-veil'), null, 15_000); await js(`${KEY} put(by('Mira'), key.x + 1.5, key.z); return 1;`);
  await until(A, () => /Mira wählt noch/.test(document.body.innerText), null, 8_000); await wait(2500); assert.equal(await js(`${KEY} return shut();`), false); ok('Beide da, aber Mira wählt noch: Der Kampf beginnt nicht, Astra liest es'); await shot(A, 'waehlt_noch'); await shot(B, 'waehlt_mira');
  await pick(B); await until(B, () => !document.querySelector('.dialog-veil'), null, 15_000);
  for (let i = 0; !(await js(`${KEY} return shut();`)); i++) { if (i > 30) throw new Error('Kampf beginnt nicht'); await wait(400); } ok('Alle fertig: Der Kampf beginnt'); await shot(A, 'kampf');
  assert.deepEqual(d.errors, []); ok('Keine Fehler');
} catch (e) { code = 1; console.error(e); await d.report(); for (const [i, p] of (await browser.contexts()).flatMap((c) => c.pages()).entries()) if (dir) await p.screenshot({ path: `${dir}/fehler${i}.png` }).catch(() => {}); } finally { await browser.close(); await g.close(); }
process.exit(code);
