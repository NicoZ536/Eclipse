/**
 * Ein Auftrag von der Ankunft bis zur Heimkehr in Bildern: Der Laufbot spielt ohne Bild vor, an sehenswerten Stellen läuft das Spiel einen Augenblick wirklich und wird fotografiert:
 * Ankunft, Kämpfe (mitten im Angriff), Ziele und Ereignisse, Boss mit Auftritt, Angriffen jeder Phase, Wandlung und Ende, Portal, Ergebnis. Der Held ist unverwundbar und gestärkt, sonst wird nichts verändert.
 * Ohne Auftrag durch ein Gebiet: frei_mistsea statt eines Auftrags.
 * node e2e/augen.mjs <ordner> woods_stag,ash_karhaz [--size 852x393] [--cls guardian,shade (reihum)] [--quality high] [--dpr 1] [--kaempfe 3] [--je 3 (Bilder je Bossphase)] [--seed 7] [--kraft 6 (stärkt den Helden)] [--schrift 1.3] [--nur boss,ende,ergebnis] [--hoch 21 (freier Aufstieg: so viele Glieder, sonst Heimkehr am ersten Rastplatz)] [--meldung "Haltet sie" (fotografiert diese Meldung)]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { mute } from './stumm.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number), only = opt('nur', '').split(',').filter(Boolean), classes = opt('cls', 'guardian,arcanist,shade,soulcaller').split(','), phone = height < 600; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const { questText, chapterOf } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
/** In der Seite: Bot, Merker für die nächste sehenswerte Stelle */
async function arm({ fights, per, only, force, high, say }) {
  /* Im Zeitraffer stünde noch eine ältere Meldung: Die gesuchte kommt sofort dran */ if (say) { const { Herald } = await import('/src/ui/hud/herald.ts'), push = Herald.prototype.push; Herald.prototype.push = function (n) { if (n.text?.includes(say)) this.clear(); return push.call(this, n); }; }
  const app = window.__app, w = app.session.world, me = w.players[0], { act, helm, hearth, huntWay } = await import('/tests/world.bot.ts'), { steer } = await import('/tests/sea.bot.ts'), { InteractableHandlers } = await import('/src/sim/registry.ts'), draw = app.frame.bind(app), skip = new Set(), bowls = new Set(), seen = {}, smiths = {}, climb = () => w.state.run.climb, count = (k, max) => (seen[k] = (seen[k] ?? 0) + 1) <= max; let last = -9, steps = 0;
  app.frame = () => {}; w.seen = seen; const d = (o) => Math.hypot(o.x - me.x, o.z - me.z), want = (k) => !only.length || only.some((o) => k.startsWith(o));
  /** Freie Seefahrt: Feuer entzünden, zur nächsten dunklen Insel rudern, zuletzt zum Leuchtturm. true = auf dem Wasser */
  const voyage = () => {
    const all = w.state.interactables, sea = w.state.run.sea, use = (i) => { const h = InteractableHandlers.get(i.kind); if (h.canUse?.(w, i, me) ?? true) h.use(w, i, me); }, fire = all.find((i) => i.kind === 'signal_fire' && i.state === 1 && d(i) < 3); if (fire) use(fire);
    const boat = all.find((i) => i.kind === 'boat'), g = w.state.run.goal; if (boat.state === 0) { if (g && Math.hypot(g.x - boat.x, g.z - boat.z) < 0.2 && d(boat) < 9) use(boat); return boat.state === 1; } if (boat.state !== 1) return false;
    const far = (l) => Math.hypot(l.bx - (g ?? boat).x, l.bz - (g ?? boat).z), next = w.map.sea.landings.map((l, n) => ({ l, n })).filter(({ l }) => (sea.lit.length >= 2 ? l.isle === 'watch' : !['watch', 'pier', ...sea.lit].includes(l.isle))).sort((p, q) => far(p.l) - far(q.l))[0];
    if (next && steer(w, next.n, [me])) use(all.find((i) => i.kind === 'landing' && i.data.n === next.n)); return true;
  };
  const drive = () => { if (climb()) w.mem.botClimbs = climb().height < high; for (const h of w.heroes) { if (h.downed) h.downed = false; h.stats.power = Math.max(h.stats.power, (h.mem.kraft ??= h.stats.power * force)); w.status(h, 'invulnerable', 2); } if (w.state.run.phase !== 'active') return; if (!(w.map.sea && !w.state.run.quest ? voyage() : helm(w, [me]))) act(w, me, true, false, false, skip); if (w.map.scene !== 'prolog') hearth(w, me, [], bowls); huntWay(w, [me]); };
  const sample = app.input.sample.bind(app.input); app.input.sample = (s, r) => { const i = sample(s, r); drive(); return Object.assign(i, w.inputs.get(me.id), { seq: i.seq }); };
  /** Was ist gerade zu sehen? Name des Bilds oder nichts */
  const sight = (ev) => {
    if (say && ev.some((e) => e.type === 'toast' && e.text.includes(say)) && count('meldung', 1)) return 'meldung'; const t = w.state.time, boss = w.state.actors.find((o) => (o.boss || o.midboss) && !o.dead && (o.mem.alert || o.boss) && d(o) < 14), dead = ev.find((e) => e.type === 'death' && (e.boss || w.actor(e.actorId)?.midboss));
    if (dead) return (last = t), `ende-${dead.defId}`; if (ev.some((e) => e.type === 'bossIntro')) return (last = t), 'boss-auftritt'; if (t - last < 1.2) return;
    const c = climb(), k = c && `${c.height}-${w.mem.climb.task}`; if (c?.pull && count(`zug${Math.floor(c.height / 5)}`, 1)) return 'kettenzug'; if (c && w.mem.climb.phase === 'fight' && !boss) { if (seen.gk !== k) { seen.gk = k; seen.gt = t; } if (t - seen.gt > 2 && count(`g${k}`, 1)) return `glied${k}`; if (t - seen.gt > 9 && count(`h${k}`, 1)) return `glied${k}-b`; }
    if (c && boss && (smiths[boss.defId] ??= boss.id) !== boss.id && seen[`b${c.height}`] >= 2) return; /* denselben Schmied nicht jedes Mal in allen Angriffen */ if (c && boss?.action) count(`b${c.height}`, 1); const mine = boss?.boss ?? boss?.midboss; if (boss && mine.transition > 0.3 && count(`w${boss.id}-${mine.phase}`, 1)) return `boss-wandel${mine.phase}`;
    if (boss?.action && boss.action.t > 0.15 && count(`b${boss.id}-${mine.phase}-${boss.action.id}`, 1) && count(`p${boss.id}-${mine.phase}`, per)) return `boss-${boss.defId}-p${mine.phase}-${boss.action.id}`;
    const foes = w.state.actors.filter((o) => o.team === 'foes' && !o.dead && o.mem.alert && d(o) < 6); if (!boss && foes.length > 1 && foes.some((o) => o.action) && !seen[`r${w.mem.here}`] && count('kampf', fights)) { seen[`r${w.mem.here}`] = 1; return 'kampf'; }
    const q = w.state.run.quest; if (q && q.done !== seen.q && !boss) { seen.q = q.done; if (q.done) return `ziel${q.done}`; } if (!boss && ev.some((e) => e.type === 'room' && e.what === 'enter') && count('raum', 1)) return 'raum';
    const exit = w.state.interactables.find((i) => i.kind === 'exit_portal'); if (exit && d(exit) < 5 && count('portal', 1)) return 'portal';
  };
  const answer = (e) => { if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : e.dialog.id.startsWith('burden') ? e.dialog.options[climb().height % 2 ? 0 : e.dialog.options.length - 1].id /* mal leicht, mal mit Last */ : e.dialog.id.startsWith('door_') && !e.dialog.options[0].disabled ? 'enter' : 'close' }); };
  window.__weiter = (sec) => { for (let i = 0; i < sec * 60; i++) { drive(); w.step(); steps++; if (w.state.run.phase !== 'active') return 'aus'; const ev = [...w.events], s = sight(ev); if (s && want(s)) { last = w.state.time; return s; } for (const e of w.drain()) { if (e.type === 'dialogClose') app.onSim(e, app.session); answer(e); } if (w.state.time > (high ? 6000 : 1500)) return 'zeit'; } return ''; };
  window.__bilder = async (n, dt) => { const s = app.session; for (let i = 0; i < n; i++) { window.__stumm = i < n - 3; /* gezeichnet werden nur die letzten Bilder, gerechnet alle */ draw(dt); if (i % 3 === 0) await new Promise((r) => setTimeout(r)); if (s.state.run.phase === 'active') for (const k of Object.values(w.mem.dialogs ?? {})) answer({ type: 'dialog', playerId: k.playerId, dialog: k.dialog }); } for (const e of document.querySelectorAll('.region')) e.style.display = 'none'; };
  window.__frei = () => { window.__stumm = false; app.frame = draw; };
}
let k = 0;
for (const id of a[1].split(',')) {
  const free = id.startsWith('frei_') ? id.slice(5) : '', t = free ? null : questText(id), site = t?.sites[0], cls = classes[k++ % classes.length], page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), ...(phone ? { hasTouch: true, isMobile: true } : {}) }), begin = Date.now(); let n = 0;
  page.on('pageerror', (e) => errors.push(`${id}: ${e.message} ${(e.stack ?? '').split('\n')[1] ?? ''}`)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(`${id}: ${m.text().slice(0, 300)}`); });
  const shot = (name) => page.screenshot({ path: `${dir}/${id}-${String(++n).padStart(2, '0')}-${name}.png` }), pass = (c, dt = 1 / 30) => page.evaluate(([x, y]) => window.__bilder(x, y), [c, dt]);
  await page.addInitScript(mute);
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
    await page.evaluate(([region, quest, cls, quality, seed, scale]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = quality; s.uiScale = scale; }); app.character.level = quest.level; const s = app.profile.story; s.flags.prolog_done = 1; s.unlockedRegions = [...new Set(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region])]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { s.bosses[b] = 'wanderer'; s.flags[`boss_${b}`] = 1; } app.questOf = () => (quest.free ? null : quest); if (seed) { const of = app.specOf.bind(app); app.specOf = (r, d, x, q) => of(r, d, r === 'hub' ? x : seed, q); } app.startExpedition(region, 'wanderer'); }, [free || siteOf(site).region, free ? { free: true, level: +opt('level', 24) } : { id, kind: t.kind, step: 'free', stage: 1, level: +opt('level', 24), site, ...(t.foe ? { foe: t.foe } : {}), ...(chapterOf(id) && chapterOf(id) !== siteOf(site).region ? { chapter: chapterOf(id) } : {}) }, cls, opt('quality', 'high'), +opt('seed', 0), +opt('schrift', 1)]);
    await page.waitForFunction((free) => (free ? window.__app.session?.world?.state.run.regionId === free : window.__app.session?.world?.state.run.quest) && window.__app.screen === 'game' && !window.__app.curtain?.up, free, { timeout: 120000 }); await page.evaluate(arm, { fights: +opt('kaempfe', 3), per: +opt('je', 3), only, force: +opt('kraft', 6), high: +opt('hoch', 0), say: opt('meldung', '') });
    if (!only.length) { await pass(45); await shot('ankunft'); }
    for (;;) {
      const s = await page.evaluate(() => window.__weiter(20)); if (s === 'meldung') { await pass(20); await shot(s); continue; } if (s === 'aus' || s === 'zeit') { console.log(`${id}: ${s}, ${await page.evaluate(() => { const w = window.__app.session.world, r = w.state.run; return `${r.phase}, ${Math.round(w.state.time)} s, „${r.objective}“, ${w.state.actors.filter((a) => a.boss).map((a) => `${a.defId} ${Math.round(a.hp)} tot=${a.dead} Phase ${a.boss.phase}`)}`; })}`); if (s === 'zeit') errors.push(`${id}: nach 25 Minuten nicht zu Ende`); break; } if (!s) continue;
      if (s.startsWith('ende')) { for (const [i, c] of [8, 18, 30, 50].entries()) { await pass(c); await shot(`${s}${i + 1}`); } } else if (s === 'boss-auftritt') { await pass(40); await shot(s); await pass(40); await shot(s + '2'); } else if (s.startsWith('boss')) { /* Ausholen, Treffer, Nachklang samt verzögerter Flächen */ for (const [i, c] of [9, 15, 18].entries()) { await pass(c); await shot(i ? `${s}-${i + 1}` : s); } } else { await pass(s === 'kampf' ? 12 : 30); await shot(s); }
    }
    await page.evaluate(() => window.__frei()); await page.waitForFunction(() => window.__app.screen === 'result', null, { timeout: 90000 }); await page.waitForTimeout(phone ? 3500 : 12000); await shot('ergebnis');
  } catch (e) { errors.push(`${id}: ${e.message.split('\n').slice(0, 3).join(' ')}`); console.log(errors.at(-1)); await shot('abbruch').catch(() => {}); }
  console.log(`${id} (${cls}): ${n} Bilder, ${Math.round((Date.now() - begin) / 1000)} s`); await page.close();
}
console.log('Fehler:', JSON.stringify([...new Set(errors)], null, 1)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
