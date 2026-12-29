/**
 * Nebelmeer zu zweit über den Spieldienst: Einer hat Runa schon besiegt, der andere sieht das Meer zum ersten Mal. Allein ablegen, auf See dazukommen, gemeinsam rudern,
 * auf See abreißen und zurückkehren, an Land gehen, während der andere weg ist, zwei Signalfeuer, Runa, Heimfahrt und Abrechnung. Gespielt wird die freie Fahrt mit den Signalfeuern, die Aufträge des Kapitels prüft kapitel-gemeinsam. Die Etappen sind nur im eigenen Bau dieser Prüfung an.
 * node e2e/meer.mjs [--shots ordner] [--fertig: vorhandenen Bau benutzen]
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, devices, game, inside, launch, soon, steer, steps, until, wait } from './spielserver.mjs';
const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), shots = arg('--shots'), s = steps(3000, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
await buildAll(args.includes('--fertig'), 6); const base = '/Eclipse/', g = await game(base, {}, 6); await g.start();
const { act } = g, browser = await launch(), d = devices(browser, g, base, shots), { errors, outside } = d, SIZE = { quer: { width: 852, height: 393, touch: true }, hoch: { width: 852, height: 393, touch: true } }; let shot = 0;
const snap = async (p, name) => { if (!shots) return; const all = (on) => p.evaluate((x) => { window.__alle = x; }, on); await all(true); await wait(1500); await p.screenshot({ path: `${shots}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120_000 }); await all(false); };
const both = async (name) => { await snap(A, `${name}-quer`); await snap(B, `${name}-hoch`); };
/** Konto und Held; `won` = besiegte Bosse */
const mk = async (name, cls, size, won) => {
  const p = await d.device(name, '', SIZE[size]), r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(() => { window.__sorry = []; window.__app.social.on('sorry', (e) => window.__sorry.push(e.code)); });
  await p.evaluate(([n, k, b]) => { const a = window.__app; a.createCharacter(n, k); for (const id of b) { a.profile.story.bosses[id] = 'wanderer'; a.profile.story.flags[`boss_${id}`] = true; } a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'mistsea']; a.touch(); }, [name, cls, won]); await until(p, () => window.__app.social.status === 'online'); return p;
};
const HEART = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'], hub = (p) => p.evaluate(() => window.__app.enterHub()), id = (p) => p.evaluate(() => window.__app.account.id), sea = () => act({ do: 'sea' });
/** Was dieses Gerät vom Meer sieht */
const view = (p) => p.evaluate(() => { const q = window.__app.session, st = q.state, b = st.interactables.find((i) => i.kind === 'boat'), me = st.actors.find((a) => a.id === q.localId); return { x: b.x, z: b.z, hull: b.data.hull, sail: b.state === 1, lit: [...st.run.sea.lit], sunk: st.run.sea.sunk, flood: st.run.sea.flood, objective: st.run.objective, seats: Object.fromEntries(st.actors.filter((a) => a.kind === 'player').map((a) => [a.name, a.statuses.find((o) => o.id === 'aboard')?.value ?? null])), me: { x: me.x, z: me.z } }; });
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Rudern: der Bewegung nach zum Wegweiser. `null` = Hände weg */
const pull = (p, on, dock = false) => p.evaluate(([x, d]) => { window.__act = x ? (i, q, n) => { const r = q.state.run, b = q.state.interactables.find((o) => o.kind === 'boat'); if (!r.goal || b.state !== 1) return; const dx = r.goal.x - b.x, dz = r.goal.z - b.z, l = Math.hypot(dx, dz) || 1, k = l < 3 ? 0 : l < 8 ? 0.5 : 1; i.mx = (dx / l) * k; i.mz = (dz / l) * k; /* angelegt wird nur an der Insel, um die es geht: Das Ziel kann auch ein Wegpunkt sein */ if (d && n % 120 < 110 && q.map.sea.landings.some((o) => o.isle !== 'pier' && !r.sea.lit.includes(o.isle) && (r.sea.lit.length >= 2) === (o.isle === 'watch') && Math.hypot(o.bx - b.x, o.bz - b.z) < 3.6)) i.buttons |= 512; } : null; }, [on, dock]);
/** Aktion halten, bis `done` beim Dienst gilt */
const hold = async (p, what, done) => { await p.evaluate(() => { window.__act = (i) => { i.buttons |= 512; }; }); try { await soon(what, async () => done(await sea()), 60_000); } finally { await p.evaluate(() => { window.__act = null; }); } };
const spot = async (kind, find = () => true) => { const l = await A.evaluate((k) => window.__app.session.state.interactables.filter((i) => i.kind === k).map((i) => ({ x: i.x, z: i.z, state: i.state, data: i.data })), kind); return l.find(find); };
const nameOf = (p) => (p === A ? 'Astra' : 'Boreas');
/** Alle ans Boot, einer stößt ab */
const push = async (p) => { const q = await sea(), l = q.landings[q.boat.at]; await act({ do: 'strike' }); await act({ do: 'hop', name: nameOf(p), at: { x: l.x + (l.bx - l.x) * 0.3, z: l.z + (l.bz - l.z) * 0.3 } }); await wait(700);
  /* Der andere kann im Weg stehen: wie ein Mensch noch die letzten Schritte bis ans Boot gehen */ await p.evaluate(() => { window.__act = (i, q) => { const b = q.state.interactables.find((o) => o.kind === 'boat'), me = q.state.actors.find((a) => a.id === q.localId), dx = b.x - me.x, dz = b.z - me.z, l = Math.hypot(dx, dz) || 1; if (l > 3.2) { i.mx = dx / l; i.mz = dz / l; } }; }); await wait(1500);
  await hold(p, 'Boot legt ab', (x) => x.sail); };
/** Zum nächsten Anleger rudern und an Land gehen; liefert die Insel, `null` nach einem Kentern. `by` hält am Steg die Aktion und rudert weiter: Strudel und Seetiere schieben das Boot noch einmal fort. */
const land = async (crew, by = crew[0]) => {
  for (const p of crew) await pull(p, true, p === by); const near = (q) => q.landings.find((o) => o.isle !== 'pier' && !q.sea.lit.includes(o.isle) && (q.sea.lit.length >= 2) === (o.isle === 'watch') && Math.hypot(o.bx - q.boat.x, o.bz - q.boat.z) < 4.5)?.isle;
  let isle = null; await soon('Boot legt an', async () => { /* Gerudert wird geradeaus, ohne Felsen auszuweichen: Das Boot bleibt dicht, sonst entschiede das Glück */ await act({ do: 'js', code: "const b=w.state.interactables.find((i)=>i.kind==='boat');if(b.data.hull<60)b.data={...b.data,hull:90};return 1" }); const q = await sea(); if (q.sail) { isle = near(q) ?? null; return false; } isle = near(q) ?? isle; return true; }, 600_000); for (const p of crew) await pull(p, false); return isle;
};
/** Offene Karten beantworten: den ersten Segen nehmen, Gespräche schließen */
const cards = async () => { for (const p of [A, B]) for (let n = 0; n < 6; n++) { const open = await p.evaluate(() => { const v = document.querySelector('.dialog-veil'); if (!v) return false; (v.querySelector('.gift:not(.off)') ?? v.querySelector('button[data-option]'))?.click(); return true; }); if (!open) break; await wait(900); } };
/** Fahren, bis wirklich angelegt ist: Ein gekentertes Boot liegt wieder am letzten Anleger */
const sail = async (crew) => { for (let n = 0; n < 4; n++) { if (!(await sea()).sail) await push(crew[0]); const at = await land(crew); if (at) return at; console.log('  gekentert, neuer Anlauf'); } throw new Error('Viermal gekentert'); };
/** Insel gewinnen und das Feuer anzünden */
const fire = async (isle, by, look) => {
  const f = await spot('signal_fire', (i) => i.data.isle === isle), n = (await sea()).sea.lit.length; await act({ do: 'guard', count: 900 }); await act({ do: 'hop', at: f }); if (look) { await wait(4000); await both(`insel-${isle}`); }
  await soon(`Feuer ${isle} frei`, async () => { await act({ do: 'strike', share: 0.25 }); await wait(400); return (await spot('signal_fire', (i) => i.data.isle === isle)).state === 1; }, 240_000); await act({ do: 'hop', name: nameOf(by), at: { x: f.x + 1, z: f.z + 1 } }); await wait(600); await hold(by, `Feuer ${isle} brennt`, (q) => q.sea.lit.length > n);
  for (const p of (await sea()).crew.filter((c) => !c.away).map((c) => d.pages.get(c.name))) await until(p, (i) => window.__app.session.state.run.sea.lit.includes(i), isle);
};
let code = 0, A, B;
try {
  A = await mk('Astra', 'guardian', 'quer', [...HEART, 'fleet_captain']); B = await mk('Boreas', 'shade', 'hoch', HEART); const a = await id(A), b = await id(B); await hub(A); await hub(B); for (const p of [A, B]) await until(p, () => window.__app.social.visitors.length === 1);
  const port = (p) => p.evaluate(() => window.__app.session.state.interactables.filter((i) => i.kind === 'harbor' || ['swantje', 'onno'].includes(i.data.npc)).length); /* Die Ankunft der beiden wird zuerst erzählt, dann stehen sie am Steg */ await soon('Astras Hafen', async () => (await port(A)) === 3, 60_000); assert.equal(await port(B), 0); await act({ do: 'hubs' }); await both('zuflucht'); ok('Nur wer Runa besiegt hat, sieht den Hafen');

  // ---- Allein ablegen, auf See dazukommen
  await A.evaluate((o) => window.__app.social.addFriend({ id: o }), b); await until(B, () => window.__app.social.state.incoming.length === 1); await B.evaluate((o) => window.__app.social.answerFriend(o, true), a);
  assert.ok((await A.evaluate(() => window.__app.startExpedition('mistsea', 'wanderer', 'free'))).ok); await inside(A, 'mistsea'); await steer(A);
  await A.evaluate(() => { const q = window.__app.session, w = q.world, me = w.players[0], l = q.map.sea.landings[0]; me.x = me.px = l.x; me.z = me.pz = l.z; window.__act = (i) => { i.buttons |= 512; }; }); await until(A, () => window.__app.session.state.interactables.find((i) => i.kind === 'boat').state === 1); await pull(A, true); await wait(9000); const alone = await view(A); assert.equal(alone.seats.Astra, 0); await snap(A, 'allein-auf-see-quer');
  await A.evaluate((o) => window.__app.social.invite(o), b); await until(B, () => window.__app.social.invites.length === 1); assert.equal(await B.evaluate(() => window.__app.social.invites[0].region), 'mistsea'); await snap(B, 'einladung-hoch'); await B.evaluate(() => window.__app.social.answerInvite(window.__app.social.invites[0].id, true)); for (const p of [A, B]) await inside(p, 'mistsea', 2);
  for (const p of [A, B]) { await steer(p); await until(p, () => window.__app.session.state.actors.filter((x) => x.kind === 'player' && x.statuses.some((q) => q.id === 'aboard')).length === 2); } await pull(A, false); await wait(2500); let [va, vb] = [await view(A), await view(B)]; assert.ok(va.sail && vb.sail); assert.deepEqual(va.seats, vb.seats); assert.notEqual(va.seats.Astra, va.seats.Boreas); assert.ok(far(va, vb) < 1.5, `Boot ${far(va, vb)}`); assert.ok(far(vb, vb.me) < 3); assert.equal(va.objective, vb.objective); assert.deepEqual(va.lit, []); await both('zu-zweit-auf-see'); ok('Auf See dazugekommen: gleicher Kurs, eigener Sitz');

  // ---- Auf See abreißen und zurückkehren
  await act({ do: 'guard' }); await pull(A, true); await pull(B, true); await B.goto('about:blank'); await soon('Boreas fehlt', async () => (await sea()).crew.find((c) => c.name === 'Boreas').away); const p0 = (await sea()).boat; await wait(5000); const q0 = await sea(); assert.ok(!q0.sail || far(p0, q0.boat) > 1 || far(q0.goal, q0.boat) < 4, 'Das Boot fährt weiter oder ist da'); assert.ok(q0.crew.every((c) => !q0.sail || c.seat !== null)); await snap(A, 'mitfahrer-fehlt-quer'); await pull(A, false);
  await d.visit(B); await inside(B, 'mistsea', 2); await steer(B); await soon('Boreas ist zurück', async () => !(await sea()).crew.find((c) => c.name === 'Boreas').away); await wait(1500); [va, vb] = [await view(A), await view(B)]; assert.equal(va.sail, vb.sail); assert.deepEqual(va.seats, vb.seats); assert.equal(va.hull, vb.hull); await both('zurueck-an-bord'); ok('Auf See neu geladen und auf denselben Sitz zurückgekehrt');

  // ---- An Land, während der andere weg ist
  if ((await sea()).sail) { await B.goto('about:blank'); await soon('Boreas fehlt', async () => (await sea()).crew.find((c) => c.name === 'Boreas').away); } const first = await sail([A]); let st = await sea(); assert.ok(st.crew.every((c) => c.seat === null)); const [ca, cb] = st.crew; assert.ok(far(ca, cb) < 6, `Boreas kommt mit an Land, ${far(ca, cb)} m`);
  await d.visit(B); await inside(B, 'mistsea', 2); await steer(B); await wait(1500); vb = await view(B); assert.equal(vb.sail, false); assert.equal(vb.seats.Boreas, null); await both(`gelandet-${first}`); ok(`Astra legt allein an (${first}), Boreas steht danach neben dem Boot`);
  if (first === 'holm') assert.equal(await B.evaluate(() => window.__app.session.state.interactables.filter((i) => ['swantje', 'onno'].includes(i.data.npc)).length), 2);

  // ---- Zwei Feuer, Runa
  await fire(first, B, true); await both(`feuer-${first}`); await cards(); ok(`Erstes Signalfeuer: ${first}`);
  const second = await sail([B, A]); assert.notEqual(second, first); await fire(second, A, true); await both(`feuer-${second}`); await cards(); ok(`Zweites Signalfeuer: ${second}`);
  const third = await sail([A, B]); assert.equal(third, 'watch'); await both('runas-wacht'); await act({ do: 'guard', count: 900 });
  await soon('Runa steht im Kampf', async () => { const q = await sea(); if (q.boss) return true; if (q.goal) await act({ do: 'hop', at: q.goal }); await wait(1500); return false; }); for (const p of [A, B]) await until(p, () => !!window.__app.session.state.run.bossId); await wait(6000); await both('runa'); await soon('Runa fällt', async () => { await act({ do: 'strike', share: 0.06 }); await wait(1500); return (await sea()).bossDown; }, 300_000); for (const p of [A, B]) await until(p, () => window.__app.session.state.run.bossDown); await wait(3000); await both('runa-besiegt'); ok('Runa besiegt, beide sehen es');

  // ---- Heimweg und Abrechnung
  await soon('Heimweg', async () => { const q = await sea(); if (q.phase !== 'active') return true; if (q.goal) await act({ do: 'hop', at: q.goal }); await A.evaluate(() => { window.__act = (i, _q, n) => { if (n % 90 < 80) i.buttons |= 512; }; }); await wait(2500); return !q.phase || (await sea()).phase !== 'active'; }, 200_000); for (const p of [A, B]) await until(p, () => window.__app.screen === 'result' && window.__app.summary?.victory && window.__app.character.stats.runs === 1); await wait(4000); await both('ergebnis');
  for (const p of [A, B]) { await until(p, () => window.__app.account.state.sync === 'saved'); const r = await p.evaluate(() => ({ boss: window.__app.profile.story.bosses.fleet_captain, amber: window.__app.profile.resources.seaamber ?? 0, open: !!window.__app.profile.openRun })); assert.ok(r.boss); assert.ok(r.amber > 0); assert.equal(r.open, false); } ok('Gemeinsamer Sieg, bei beiden verbucht');
  for (const p of [A, B]) await hub(p); for (const p of [A, B]) await inside(p, 'hub'); await soon('Hafen bei beiden', async () => (await port(A)) === 3 && (await port(B)) === 3, 90_000); await both('hafen-fuer-beide'); ok('Jetzt haben beide den Hafen');
  assert.deepEqual(errors, []); assert.deepEqual(outside, []); for (const p of [A, B]) assert.deepEqual(await p.evaluate(() => window.__sorry ?? []), []); ok('Keine Fehler');
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e); if (errors.length) console.error('Seitenfehler', errors); console.error('Meer', JSON.stringify(await act({ do: 'sea' }).catch(String)).slice(0, 2500)); await d.report().catch(() => {}); if (shots) for (const [n, p] of d.pages) await p.screenshot({ path: `${shots}/fehler-${n}.png`, timeout: 8000 }).catch(() => {}); } finally { await browser.close().catch(() => {}); await g.close(); process.exit(code); }
