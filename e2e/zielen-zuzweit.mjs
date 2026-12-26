/**
 * Zielen mit dem Daumen zu zweit: zwei echte Browser (Handy quer und hoch) gegen den echten Dienst, nur echte Berührungen.
 * Der Gast zieht, läuft dabei und lässt los; geprüft wird die Schlagrichtung, wie sie der Dienst dem ANDEREN Gerät meldet. Dazu Abbruch, Dauerangriff und eine gezogene Bodenfähigkeit.
 * node e2e/zielen-zuzweit.mjs [--fertig: vorhandenen Bau benutzen]
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, depart, devices, game, launch, soon, steps, together, until, wait } from './spielserver.mjs';
const s = steps(600, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; await buildAll(process.argv.includes('--fertig')); const g = await game('/'); await g.start(); const browser = await launch(), d = devices(browser, g, '/', null);
const mk = async (name, cls, view) => { const p = await d.device(name, '', view), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(([n, k]) => window.__app.createCharacter(n, k), [name, cls]); return p; };
const fingers = async (p) => { const c = await p.context().newCDPSession(p), on = new Map(), pts = () => [...on].map(([id, [x, y]]) => ({ id, x, y, radiusX: 8, radiusY: 8, force: 1 })), send = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints }); return { put: (id, x, y) => { const type = on.has(id) ? 'touchMove' : 'touchStart'; on.set(id, [x, y]); return send(type, pts()); }, up: (id) => { const [x, y] = on.get(id); on.delete(id); return send('touchEnd', on.size ? [{ id, x, y }] : []); } }; };
const mid = async (p, q) => { const b = await p.locator(q).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
/** Weltrichtung eines Zugs auf dem Glas */ const want = (dx, dy, yaw) => Math.atan2(Math.sin(yaw) * -dy - Math.cos(yaw) * dx, Math.cos(yaw) * -dy + Math.sin(yaw) * dx), apart = (a, b) => Math.abs(((a - b + Math.PI * 5) % (Math.PI * 2)) - Math.PI);
let code = 0;
try {
  const A = await mk('Astra', 'guardian', { width: 852, height: 393, touch: true }), B = await mk('Boreas', 'arcanist', { width: 393, height: 852, touch: true }), all = [A, B]; await together(all); await depart(all); ok('Zu zweit im Wald');
  /* Dialoge und Karte stehen niemandem im Weg */ for (const p of all) await until(p, () => !document.querySelector('.dialog-veil') && !window.__app.curtain?.up && !window.__app.session.cinematic);
  // Was der andere vom Schlag sieht: jede neue Aktion mit Richtung und Ort
  const watch = (p, name) => p.evaluate((n) => { window.__acts = []; let was = ''; const o = window.__app.session.update.bind(window.__app.session); window.__app.session.update = (dt, i) => { o(dt, i); const a = window.__app.session.state.actors.find((x) => x.name === n), k = a?.action ? `${a.action.id}:${a.anim.seq}` : ''; if (k && k !== was) window.__acts.push({ id: a.action.id, aim: a.action.aim, far: Math.hypot(a.action.aimX - a.x, a.action.aimZ - a.z) }); was = k; }; }, name);
  await watch(A, 'Boreas'); await watch(B, 'Astra'); const acts = (p) => p.evaluate(() => window.__acts), clear = (p) => p.evaluate(() => { window.__acts = []; });
  for (const [me, other, name, stick] of [[B, A, 'Gast hochkant', [80, 700]], [A, B, 'Gastgeber quer', [150, 290]]]) {
    const f = await fingers(me), [x, y] = await mid(me, '.t-attack'), yaw = await me.evaluate(() => window.__app.render.yaw); await clear(other);
    await f.put(1, ...stick); await f.put(1, stick[0], stick[1] - 30); await f.put(2, x, y); for (let i = 1; i <= 4; i++) await f.put(2, x - 13 * i, y - 6 * i); await wait(900);
    assert.ok(await me.evaluate(() => !!window.__app.input.aiming && !window.__app.input.aiming.cancel), 'Zielanzeige beim Zielenden'); assert.equal(await other.evaluate(() => window.__app.input.aiming ?? null), null, 'der andere sieht sie nicht'); assert.deepEqual((await acts(other)).filter((a) => /_[lh]\d?$/.test(a.id)), []); await f.up(2);
    const hit = await soon('gezielter Angriff beim anderen', async () => (await acts(other)).find((a) => /_[lh]\d?$/.test(a.id)), 20_000), off = apart(hit.aim, want(-52, -24, yaw)); assert.ok(off < (me === B ? 0.06 : 0.62 /* Nahkampfhilfe */), `Richtung weicht ab: ${off}`); await f.up(1); ok(`${name}: läuft und zielt zugleich, der andere sieht den Angriff in dieser Richtung (Abweichung ${off.toFixed(3)})`);
    await wait(1200); await clear(other); await f.put(2, x, y); await f.put(2, x - 50, y); await wait(200); await f.put(2, x + 2, y + 1); await wait(200); await f.up(2); await wait(1000); assert.deepEqual((await acts(other)).filter((a) => /_[lh]\d?$/.test(a.id)), []); ok(`${name}: Abbruch in der Mitte greift nicht an`);
    await f.put(2, x, y); await f.put(2, x - 60, y - 40); await f.put(2, x - 95, y - 60); await soon('Dauerangriff', async () => (await acts(other)).filter((a) => /_l\d$/.test(a.id)).length >= 3, 30_000); await f.up(2); ok(`${name}: weit hinausgezogen greift fortlaufend an`); await wait(1200);
  }
  // Bodenfähigkeit des Gasts: Abstand wie gezeigt
  const f = await fingers(B), slot = await B.evaluate(() => { const { abilities } = window.__app.character.loadout; return abilities.indexOf('void_rift') + 1; }); assert.ok(slot > 0, 'Riss der Leere ist belegt'); const [x, y] = await mid(B, `.t-a${slot}`); await clear(A); await f.put(2, x, y); await f.put(2, x - 50, y - 20); await wait(500); const shown = await B.evaluate(() => ({ ...window.__app.input.aiming })); await f.up(2);
  const rift = await soon('Riss beim anderen', async () => (await acts(A)).find((a) => a.id === 'void_rift'), 20_000); assert.ok(apart(rift.aim, shown.dir) < 0.05 && Math.abs(rift.far - shown.far) < 0.6, JSON.stringify([rift, shown])); ok(`Bodenfähigkeit landet, wo die Anzeige lag (${shown.far.toFixed(1)} m)`);
  assert.deepEqual(d.errors, []);
} catch (e) { code = 1; console.error(e); await d.report(); } finally { await browser.close(); await g.close(); }
process.exit(code);
