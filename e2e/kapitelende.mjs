/**
 * Kapitelende zu zweit, mit Kapiteln: Astra hat den Boss vor sich, Boreas steht noch auf der zweiten Etappe. Beide sehen denselben Film, einer überspringt, einer sieht zu Ende;
 * danach steht jeder in seiner Zuflucht, das Kapitel ist bei beiden zu Ende und erzählt wird nur, was jeder gespielt hat.
 * node e2e/kapitelende.mjs [--shots ordner] [--fertig: vorhandenen Bau benutzen]
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, depart, devices, game, inside, launch, soon, steps, together, until, wait } from './spielserver.mjs';
const args = process.argv.slice(2), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null, s = steps(1200, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
await buildAll(args.includes('--fertig')); const base = '/Eclipse/', g = await game(base, { E2E_KAPITEL: '1' }); await g.start(); const browser = await launch(), d = devices(browser, g, base, shots), { errors, outside } = d; let shot = 0, code = 0;
const snap = async (p, name) => { if (shots) await p.screenshot({ path: `${shots}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120_000 }); };
/** Konto, Held und ein Kapitelstand, wie er nach `stage` erledigten Etappen im Wald aussieht */
const mk = async (name, cls, stage, size) => {
  const p = await d.device(name, '&kapitel', size), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(() => { window.__sorry = []; window.__app.social.on('sorry', (e) => window.__sorry.push(e.code)); });
  await p.evaluate(([n, k, st]) => { const a = window.__app; a.createCharacter(n, k); a.act((q) => { q.story.chapters = { woods: { stage: st, free: 0, have: 0, fails: 0, n: 0, log: [] } }; q.story.flags.prolog = true; q.characters.at(-1).level = 6; return { ok: true }; }); }, [name, cls, stage]); await until(p, () => window.__app.social.status === 'online'); return p;
};
const chapter = (p) => p.evaluate(() => { const st = window.__app.profile.story; return { stage: st.chapters.woods.stage, boss: st.bosses.hollow_stag ?? null, next: st.unlockedRegions.includes('valtheris') }; }), filming = (p) => until(p, () => window.__app.screen === 'film' && !!document.querySelector('.film-skip'));
try {
  const A = await mk('Astra', 'guardian', 4, { width: 393, height: 852, touch: true }), B = await mk('Boreas', 'shade', 1, { width: 960, height: 540 }), both = [A, B]; await together(both); await depart(both, 'woods');
  for (const p of both) assert.deepEqual(await p.evaluate(() => { const q = window.__app.session.state.run.quest; return [q.id, q.step]; }), ['woods_stag', 'boss']); ok('Zu zweit zum Boss, den nur einer vor sich hat');
  await g.act({ do: 'calm' }); await g.act({ do: 'end', victory: true, boss: true }); for (const p of both) await until(p, () => window.__app.screen === 'result' && window.__app.summary?.victory); for (const p of both) await until(p, () => window.__app.account.state.sync === 'saved'); await wait(2500); await snap(A, 'ergebnis-hoch'); await snap(B, 'ergebnis-pc');
  assert.deepEqual(await chapter(A), { stage: 4, boss: 'wanderer', next: true }); assert.deepEqual(await chapter(B), { stage: 1, boss: 'wanderer', next: true }); ok('Beide haben den Boss verbucht, die Etappen bleiben, wie jeder sie gespielt hat');
  for (const p of both) await p.evaluate(() => { window.__alle = true; window.__texts = new Set(); window.__ear = setInterval(() => { const t = document.querySelector('.film-text')?.textContent; if (t) window.__texts.add(t); }, 100); });
  await Promise.all(both.map((p) => p.evaluate(() => window.__app.enterHub()))); await Promise.all(both.map(filming)); await soon('Film läuft bei beiden', async () => (await Promise.all(both.map((p) => p.evaluate(() => window.__texts.size)))).every((n) => n > 0)); await wait(2000); await snap(A, 'film-hoch'); await snap(B, 'film-pc'); ok('Beide sehen den Kapitelfilm');
  await B.evaluate(() => document.querySelector('.film-skip').click()); await inside(B, 'hub'); assert.equal(await A.evaluate(() => window.__app.screen), 'film'); await snap(B, 'uebersprungen-pc'); ok('Boreas überspringt und steht in der Zuflucht, bei Astra läuft der Film weiter');
  await until(A, () => window.__app.screen === 'game' && !document.querySelector('.film-skip'), null, 300_000); await inside(A, 'hub'); const heard = await A.evaluate(() => [...window.__texts].join(' ')); assert.match(heard, /Splitter des Hirsches/); assert.match(heard, /Valtheris/); ok('Astra sieht ihn bis zum letzten Satz');
  for (const p of both) await until(p, () => window.__app.social.visitors.length === 1 && window.__app.social.party?.members.length === 2 && window.__app.session.state.run.phase === 'hub'); await wait(2000); await snap(A, 'danach-hoch'); await snap(B, 'danach-pc'); ok('Danach jeder in seiner Zuflucht, sie sehen sich, die Gruppe bleibt');
  await depart(both, 'valtheris'); for (const p of both) assert.equal(await p.evaluate(() => window.__app.session.state.run.quest?.id.startsWith('val')), true); assert.equal(await B.evaluate(() => window.__app.screen), 'game'); ok('Gemeinsam weiter ins nächste Kapitel, ohne einen zweiten Film');
  assert.deepEqual(errors, []); assert.deepEqual(outside, []); for (const p of both) assert.deepEqual(await p.evaluate(() => window.__sorry), []); ok('Keine Fehler');
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e); if (errors.length) console.error('Seitenfehler', errors); await d.report().catch(() => {}); if (shots) for (const [n, p] of d.pages) await p.screenshot({ path: `${shots}/fehler-${n}.png`, timeout: 8000 }).catch(() => {}); } finally { await browser.close().catch(() => {}); await g.close(); process.exit(code); }
