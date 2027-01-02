/**
 * Entwicklerwerkzeug: Passt das Bild zur Handlung? Ein Bot spielt jeden Auftrag im echten Spiel durch; an jedem Ziel entstehen Bilder in allen Zuständen, zusammen auf einem Bogen je Auftrag.
 * node e2e/handlung.mjs <ordner> alle | woods,ash_salt,winch [--nur (nur Aufträge ohne Bogen im Ordner)] [--zoom 0.62] [--kachel 312x250] [--tabs 3]
 *   Gebiet, Auftrag, Auftragsart (free, hold …) oder Ablauf (winch, runner …), mit Komma getrennt.
 * Spalten: an = vor dem ersten Kampf · läuft = Ablauf am Ziel · Ding = Dieb, Schalter, Falle, Verbündeter … · fertig = gleich nach dem Abschluss · danach = 2,4 s später. Letzte Zeile: Ende des Auftrags und die Ziele, wie sie zurückbleiben.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], want = new Set((a[1] ?? 'alle').split(',')), [tw, th] = opt('kachel', '312x250').split('x').map(Number), errors = []; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: process.env.CACHE ?? 'node_modules/.vite', logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const { CHAPTERS, questsOf } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { HUNT_QUESTS } = await server.ssrLoadModule('/src/data/hunts/quests.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const all = [...Object.values(CHAPTERS).flatMap((c) => questsOf(c).map((t) => ({ t, chapter: c.region, level: c.stages[1]?.level ?? 10 }))), ...HUNT_QUESTS.map((t) => ({ t, chapter: 'jagd', level: 20 }))].filter((q, i, l) => l.findIndex((o) => o.t.id === q.t.id) === i);
const jobs = all.filter(({ t, chapter }) => (want.has('alle') || want.has(chapter) || want.has(t.id) || want.has(t.kind) || t.beats?.some((b) => want.has(b))) && !(a.includes('--nur') && existsSync(`${dir}/${t.id}.jpg`)));
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Läuft in der Seite: spielt den Auftrag und gibt den Bogen zurück */
async function play([tw, th, zoom]) {
  const { act, helm, hearth } = await import('/tests/world.bot.ts'), { isCold } = await import('/src/sim/world/cold.ts'), { emptyInput } = await import('/src/sim/World.ts'), { isLeg } = await import('/src/sim/world/sea/legs.ts'), app = window.__app, r = app.render, s = app.session, w = s.world, me = w.actor(s.localId), q = w.state.run.quest, nap = (t = 0) => new Promise((ok) => setTimeout(ok, t)), d = (p, o) => Math.hypot(p.x - o.x, p.z - o.z), skip = new Set(), power = me.stats.power, log = []; let /** erst mäßig, damit man den Ablauf noch sieht; nach dem Bild schnell */ strength = 3, stuck = { text: '', since: 0 };
  r.rig.zoom = zoom; const pos = r.rig.pos, paint = r.paint, /** Bild rechnen, aber nicht zeichnen: Ohne Grafikchip kostet das Zeichnen fast alles */ blind = (dt) => { r.paint = () => {}; r.frame(s, dt); r.paint = paint; }; let look = null; r.rig.pos = function (x, al, o) { return look && x === me ? o.set(look.x, look.z) : pos.call(this, x, al, o); };
  /* Zeiten für die Ausgabe */ const cols = 5, ways = w.state.gates.filter((t) => t.closed && t.look !== 'hidden').slice(0, 2) /* Brücke, Mauer, Gitter, die ein Ablauf öffnet */, rows = q.marks.length + 1 + (ways.length ? 1 : 0), end0 = q.marks.length, sheet = document.createElement('canvas'), g = sheet.getContext('2d'), gl = r.gl.domElement; sheet.width = cols * tw; sheet.height = rows * th; g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height); g.font = '13px sans-serif';
  const pump = () => { for (const e of s.drain()) r.handle(e, s); }, tick = (bot) => { for (const h of w.heroes) { if (h.kind === 'summon') continue; h.hp = h.stats.maxHp; h.downed = false; w.status(h, 'invulnerable', 0.2); } me.stats.power = power * strength; const afloat = bot && isLeg(w) && helm(w, [me]); if (!afloat) { if (bot) { act(w, me, true, false, false, skip); if (isCold(w)) hearth(w, me, [], skip); } else w.inputs.set(me.id, { ...emptyInput() }); } w.step(); s.collect(); for (const e of w.drain()) if (e.type !== 'x') s.out.push(e);
    for (const e of s.out) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : q.kind === 'door' && e.dialog.id.startsWith('door_') && !e.dialog.options[0].disabled ? 'enter' : 'close' }); pump(); };
  const things = (at) => w.state.interactables.filter((i) => d(i, at) < 5 && i.data.role !== 'path' && i.data.role !== 'trail').map((i) => `${i.kind}${i.data.role ? ':' + i.data.role : ''}${i.data.look ? '/' + i.data.look : ''}${i.data.npc ? '/' + i.data.npc : ''}=${i.state}${i.data.high ? '^' + i.data.high : ''}${i.data.wait ? 'w' : ''}@${(i.x - at.x).toFixed(1)},${(i.z - at.z).toFixed(1)}`);
  /** ein Bild der Stelle; `frames` Bilder Vorlauf ohne Weltzeit, damit Nachgeladenes da ist */
  const shot = async (row, col, name, at, frames = 8, dt = 1 / 60) => { const t0 = performance.now(); look = { x: at.x, z: at.z }; r.rig.snap(at.x, at.z); for (let i = 0; i < frames; i++) { blind(dt); if (i % 3 === 0) await nap(i ? 12 : 0); } r.frame(s, 1 / 60); r.frame(s, 1 / 60); g.drawImage(gl, 0, 0, gl.width, gl.height, col * tw + 1, row * th + 1, tw - 2, th - 2); g.fillStyle = 'rgba(0,0,0,.62)'; const text = `${name} · ${w.state.run.objective}`; g.fillRect(col * tw, row * th, tw, 17); g.fillStyle = '#ffe'; g.fillText(text.slice(0, Math.floor(tw / 6.1)), col * tw + 4, row * th + 13); log.push(`${row + 1} ${name}: ${things(at).join(' ')}`); look = null; clock.bild += performance.now() - t0; };
  const thing = (n) => w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === n), spot = (n) => { const t = thing(n); return t ? { x: t.x, z: t.z } : { x: q.marks[n].x, z: q.marks[n].z }; }, beats = () => w.mem.beats ?? [];
  /** Das Ding, um das es beim Ablauf gerade geht */
  const busy = (b) => { const ids = [b.mem.id, b.quarry, ...(b.mem.ids ?? []), ...(b.mem.cores ?? []).map((c) => c.id)], foe = ids.map((i) => i && w.actor(i)).filter((x) => x && !x.dead).sort((x, y) => d(x, me) - d(y, me))[0]; if (foe) return foe; return w.state.interactables.filter((i) => (i.kind === 'beat' && i.data.beat === b.n && i.data.look && i.data.role !== 'hoist') || (i.roomId === b.room.id && ['stand_mirror', 'firebowl', 'chime', 'sun_cloth', 'sun_shutter'].includes(i.kind))).sort((x, y) => (y.state === 1) - (x.state === 1) || d(x, me) - d(y, me))[0]; };
  const clock = { start: performance.now(), bild: 0 }; for (let i = 0; i < 30; i++) tick(false); await nap(300); const done = q.marks.map(() => 0), ran = q.marks.map(() => ({})), places = q.marks.map((_, n) => spot(n)); let end = 0, endStep = 0, n = 0;
  for (let k = 0; k < q.marks.length; k++) await shot(k, 0, 'an', places[k], k ? 10 : 30);
  for (const [i, t] of ways.entries()) await shot(end0 + 1, i * 2, `Sperre ${i + 1} (${t.look}) zu`, t, 10);
  // Das Ding jedes Ablaufs schon vorab: Wird er so schnell fertig, dass es unterwegs kein Bild gibt, bleibt dieses stehen
  for (let k = 0; k < q.marks.length; k++) { const l = w.state.interactables.filter((i) => i.kind === 'beat' && i.data.beat === k && i.data.look && i.data.role !== 'hoist').sort((x, y) => d(x, places[k]) - d(y, places[k])); if (l[0]) await shot(k, 2, 'Ding vorab', l[0], 4); }
  for (; n < 40_000 && w.state.run.phase === 'active'; n++) {
    tick(true); if (n % 240 === 0) await nap();
    { const now = (w.mem.beats ?? []).findIndex((b) => b?.phase === 'run'); strength = now >= 0 && !ran[now].run ? 3 : 14; }
    // Kommt er nicht voran, fallen die Gegner um ihn: Hier geht es um das Bild, nicht um den Kampf
    if (n % 60 === 0) { const text = w.state.run.objective.replace(/[\d%]+/g, '') + q.done; if (text !== stuck.text) stuck = { text, since: n }; else if (n - stuck.since > 2700) { stuck.since = n - 1500; for (const e of w.state.actors) if (e.team === 'foes' && !e.dead && d(e, me) < 40) w.damage(null, e, { amount: e.stats.maxHp * 0.6, flat: true, element: 'physical' }); } }
    for (let k = 0; k < q.marks.length; k++) {
      const b = beats()[k], m = ran[k], near = d(me, spot(k)) < 16 || (['hunt', 'captain'].includes(q.kind) && b?.phase === 'run');
      if (!q.marks[k].done) places[k] = spot(k);
      if (!m.run && !q.marks[k].done && near && (b ? b.phase === 'run' && b.t > 2.5 && (b.id !== 'winch' || b.mem.p > 0.35 || b.t > 40) && (b.id !== 'levers' || b.step > 0 || b.t > 30) && (b.id !== 'quench' || b.step > 0 || b.t > 30) : d(me, spot(k)) < 8)) { m.run = true; await nap(150); await shot(k, 1, 'läuft', spot(k), 20); const at = b && busy(b); if (at) { await nap(100); await shot(k, 2, 'Ding', at, 20); } } // der Bot spielt viel schneller als ein Mensch: Modelle, die nebenher entstehen, brauchen die Pause
      if (q.marks[k].done && !done[k]) { done[k] = n; await shot(k, 3, 'fertig', places[k], 3); }
      if (done[k] && n < done[k] + 145 && (n - done[k]) % 6 === 0) { look = places[k]; blind(1 / 10); look = null; if (n === done[k] + 144) await shot(k, 4, 'danach', places[k], 2); }
    }
    if (q.complete && (q.kind !== 'dark' || q.done >= q.need) /* in der Dunklen Stunde alle drei Risse */ && !end) { end = n; await shot(end0, 0, 'Ende', me, 4); } if (end && n === end + 150) { const gate = w.state.interactables.find((i) => i.kind === 'exit_portal'); await shot(end0, 1, 'Ende +2,5 s', gate ?? me, 14, 0.25); for (let k = 0; k < Math.min(3, q.marks.length); k++) await shot(end0, 2 + k, `Ziel ${k + 1} zuletzt`, thing(k) ?? places[k], 12); for (const [i, t] of ways.entries()) await shot(end0 + 1, i * 2 + 1, `Sperre ${i + 1} ${t.closed ? 'ZU' : 'offen'}`, t, 24, 0.1); break; }
  }
  if (!end) { await shot(end0, 0, 'HÄNGT Held', me, 6); const k = q.marks.findIndex((m) => !m.done); if (k >= 0) await shot(end0, 1, 'HÄNGT Ziel', spot(k), 6); log.push(`Held ${me.x.toFixed(1)},${me.z.toFixed(1)} ${JSON.stringify(w.inputs.get(me.id))} Abläufe ${beats().map((b) => b && `${b.id}:${b.phase}:${Math.round(b.t)}`)} Startwert ${w.state.spec.seed} Gegner ${w.state.actors.filter((o) => o.team === 'foes' && !o.dead).map((o) => `${o.defId}@${o.x.toFixed(0)},${o.z.toFixed(0)}${o.mem.alert ? '!' : ''}`).join(' ')} Gespräch ${w.state.actors.length && JSON.stringify(app.ui?.dialog ?? null)}`); }
  r.rig.pos = pos; return { image: sheet.toDataURL('image/jpeg', 0.9), state: `${w.state.run.phase} ${q.done}/${q.need} ${q.complete ? 'erfüllt' : 'OFFEN: ' + w.state.run.objective} ${(n / 3600).toFixed(1)} min · Spiel ${Math.round((performance.now() - clock.start - clock.bild) / 1000)} s, Bilder ${Math.round(clock.bild / 1000)} s`, log };
}
const browser = await launch(), began = Date.now(), list = [...jobs]; let count = 0;
/** Ein Tab spielt Aufträge nacheinander in derselben Seite: Nur beim ersten lädt alles. Mehrere Tabs laden nebeneinander, gezeichnet wird ohnehin nacheinander. */
async function tab() {
  let page = null, used = 0; const close = async () => { await page?.close().catch(() => {}); page = null; used = 0; };
  for (let job; (job = list.shift()); ) {
    const { t, level, chapter } = job, site = t.sites[0], region = siteOf(site)?.region ?? t.at; if (!region) { errors.push(`${t.id}: kein Gebiet`); continue; } const t0 = Date.now();
    try {
      if (!page) {
        page = await browser.newPage({ viewport: { width: tw * 2, height: th * 2 }, deviceScaleFactor: 1 }); page.on('pageerror', (e) => errors.push(`${t.id}: ${e.message}`));
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
        await page.evaluate(async () => { const app = window.__app, { gainXp, xpForLevel } = await import('/src/meta/progress.ts'); app.updateSettings((s) => { s.quality = 'medium'; s.seenHints = ['tip_turn', 'tip_keep']; }); const c = app.createCharacter('Test', 'guardian'); while (c.level < 20) gainXp(app.profile, c, xpForLevel(c.level) - c.xp); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; const r = app.render; r.gov.frame = r.gov.idle = () => 'none'; r.gov.scale = 1; r.resize(); window.__bild = app.frame; });
      }
      await page.evaluate(([region, quest]) => { const app = window.__app; window.__alt = app.session; app.frame = window.__bild; app.character.inventory.length = 0; app.questOf = () => quest; const r = app.startExpedition(region, 'wanderer'); if (!r.ok) throw new Error(r.message); }, [region, { id: t.id, kind: t.kind, step: 'free', stage: 0, level, site, ...(t.foe ? { foe: t.foe } : {}) }]);
      await page.waitForFunction(() => { const app = window.__app; return app.session !== window.__alt && app.session?.world?.state.run.quest && app.screen === 'game' && !app.curtain?.up && !app.loader?.busy; }, null, { timeout: 150_000 });
      await page.evaluate(() => { window.__app.frame = () => {}; });
      const t1 = Date.now(), got = await Promise.race([page.evaluate(play, [tw, th, +opt('zoom', '0.62')]), new Promise((_, no) => setTimeout(() => no(new Error('Zeit um')), 420_000))]);
      writeFileSync(`${dir}/${t.id}.jpg`, Buffer.from(got.image.split(',')[1], 'base64')); writeFileSync(`${dir}/${t.id}.txt`, `${t.id} (${chapter}, ${t.kind}, ${site}) ${t.name}\n${got.state}\n${got.log.join('\n')}\n`); console.log(`${++count}/${jobs.length}`, t.id, got.state, `Laden ${Math.round((t1 - t0) / 1000)} s, gesamt ${Math.round((Date.now() - began) / 1000)} s`);
      if (++used >= 12) await close();
    } catch (e) { errors.push(`${t.id}: ${e.message.slice(0, 200)}`); console.log('FEHLER', t.id, e.message.slice(0, 200)); await close(); }
  }
  await close();
}
await Promise.all(Array.from({ length: +opt('tabs', '3') }, tab));
console.log('Fehler:', JSON.stringify([...new Set(errors)])); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
