/**
 * Gemeinsamer Aufbruch mit vier echten Browsern (drei Telefone quer, ein PC) und echten Tipps: Die Wartetafel nennt, auf wen gewartet wird und womit er beschäftigt ist.
 * Gefragt wird auch in der eigenen Mission, im Gespräch und im Film. Geprüft werden Absagen, sofortiger Aufbruch, Rücknahme und die Anzeige, wer noch lädt.
 * node e2e/aufbruch.mjs [--fertig: vorhandenen Bau benutzen] [--bilder ordner]
 */
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, devices, game, inside, launch, steps, together, until, wait } from './spielserver.mjs';
const at = process.argv.indexOf('--bilder'), dir = at > 0 ? process.argv[at + 1] : '', { ok } = steps(600, () => {}), PHONE = { width: 852, height: 393, touch: true };
await buildAll(process.argv.includes('--fertig')); const g = await game('/'); await g.start(); const browser = await launch(), d = devices(browser, g, '/', dir || null);
const make = async (name, cls, view) => { const p = await d.device(name, '', view), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(([n, k]) => window.__app.createCharacter(n, k), [name, cls]); return p; };
const shot = async (p, name) => { if (!dir) return; await p.evaluate(() => { window.__alle = true; }); await wait(700); await p.screenshot({ path: `${dir}/${name}.png` }); await p.evaluate(() => { window.__alle = false; }); };
/** Ein Finger, am PC die Maus. Frische Karten nehmen einen Augenblick lang nichts an. Lädt nebenan ein Gerät seine Karte, bestätigt der Browser ohne Grafikkarte einen Tipp erst nach vielen Sekunden. */
const press = async (p, sel) => { await p.locator(sel).first().waitFor({ timeout: 30_000 }); await wait(700); const l = p.locator(sel).first(); if (p === D) await l.click({ timeout: 30_000 }); else await l.tap({ timeout: 30_000 }); };
const board = (p, want) => until(p, (w) => new RegExp(w).test((document.querySelector('.muster')?.innerText ?? '').replace(/\s+/g, ' ')), want, 30_000), gone = (p) => until(p, () => !document.querySelector('.muster'), null, 60_000), YES = '.soc-card .btn.primary';
const go = (p) => p.evaluate(() => { const r = window.__app.startExpedition('woods', 'wanderer'); if (!r.ok) throw new Error(r.message); });
let code = 0, D;
try {
  const A = await make('Astra', 'guardian', PHONE), B = await make('Mira', 'guardian', PHONE), C = await make('Tarn', 'shade', PHONE); D = await make('Runa', 'soulcaller', { width: 1280, height: 720 }); const all = [A, B, C, D]; await together(all); await until(A, () => window.__app.social.party.members.every((m) => m.where === 'hub')); ok('Zu viert in der Zuflucht');

  await go(A); await board(A, 'Warte auf Mira, Tarn und Runa.*Allein aufbrechen'); await press(B, YES); await board(A, 'Mira kommt mit.*Jetzt aufbrechen'); await board(B, 'Du kommst mit.*Doch hierbleiben'); await shot(A, 'tafel'); await press(B, '[data-fk=muster-stay]'); await board(A, 'Mira bleibt hier'); await gone(B); ok('Zugesagt und zurückgenommen, die Tafel zeigt beides');
  await press(A, '[data-fk=muster-off]'); for (const p of all) await until(p, () => !window.__app.social.embark && !window.__app.social.muster); assert.equal(await A.evaluate(() => window.__app.departing), null); assert.ok(await C.evaluate(() => window.__said.includes('Astra bricht doch nicht auf.'))); ok('Abgebrochen: Alle bleiben, wer gefragt war, erfährt es');

  // Beschäftigt: eigene Mission, Gespräch, Film
  await B.evaluate(() => window.__app.quitToTitle()); await B.evaluate(() => window.__app.begin('woods', 'wanderer')); await inside(B, 'woods');
  await C.evaluate(() => { const w = window.__app.session.world, i = w.state.interactables.find((q) => q.data.npc === 'veyra'), me = w.actor(window.__app.session.localId); me.x = me.px = i.x + 1; me.z = me.pz = i.z + 1; }); await press(C, '.t-pill'); await until(C, () => !!document.querySelector('.dialog-veil'));
  await D.evaluate(() => window.__app.prolog.watch()); await until(D, () => window.__app.screen === 'film'); await go(A); await board(A, 'Mira noch auf Mission.*Tarn ist im Gespräch.*Runa sieht einen Film'); await shot(A, 'beschaeftigt'); await shot(C, 'gespraech'); ok('Die Tafel nennt, womit jeder beschäftigt ist');
  await press(D, YES); await press(C, YES); await press(B, YES); await press(B, '.ask .btn.primary'); await until(A, () => window.__app.social.muster?.phase === 'load', null, 60_000); for (const p of all) await inside(p, 'woods', 4); for (const p of all) await gone(p); ok('Alle sagen aus Film, Gespräch und eigener Mission zu und stehen zusammen im Wald');

  // Ein Gerät lädt langsamer
  await g.act({ do: 'end', victory: true }); for (const p of all) await until(p, () => window.__app.screen === 'result' && !!window.__app.summary); for (const p of [A, B, C]) await p.evaluate(() => window.__app.returnToHub()); for (const p of [A, B, C]) await inside(p, 'hub');
  await B.evaluate(() => { const l = window.__app.loader, run = l.run.bind(l); l.run = (...x) => setTimeout(() => run(...x), 9000); }); await go(A); await press(B, YES); await board(A, 'Mira kommt mit'); await press(A, '[data-fk=muster-go]'); await inside(A, 'woods', 2); await board(A, 'Mira lädt noch'); await shot(A, 'laedt'); assert.ok(await C.evaluate(() => window.__said.some((t) => t.startsWith('Astra ist schon aufgebrochen')))); await inside(B, 'woods', 2); await gone(A); ok('Jetzt aufgebrochen, ohne auf die übrigen zu warten; Astra sieht, dass Mira noch lädt');
  assert.deepEqual(d.errors, []); ok('Keine Fehler');
} catch (e) { code = 1; console.error(e); await d.report(); } finally { await browser.close(); await g.close(); }
process.exit(code);
