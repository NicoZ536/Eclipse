/**
 * Die Kapitel gemeinsam, über den echten Dienst: jede Auftragsart und jeder Kapitelboss mit echten Browsern.
 *   spaet  A beginnt allein, B kommt mitten hinein, B lädt später neu und kehrt zurück, beide schließen ab. B steht im Kapitel woanders.
 *   gast   B bricht mit A auf und verlässt die Mission nach dem ersten Teil; A bringt sie allein zu Ende. Beide stehen am selben Schritt.
 *   vier   Zu viert mit vier verschiedenen Kapitelständen vom Aufbruch bis zur Abrechnung, einem reißt unterwegs die Leitung.
 * Die Helden spielt ein Lotse im Dienst (e2e/dienst.ts) im Zeitraffer; Konten, Stände, Leitung, Anzeige und Abrechnung sind echt.
 * Türen: `VITE_ETAPPEN=2 node e2e/kapitel-gemeinsam.mjs --nur doors_mill,doors_bath,doors_lodge`. Bei freier Reihenfolge zählt eine gemeinsam geöffnete Tür für alle, das Jägerhaus nur für den, der dort angekommen ist.
 * Kapitel nach dem Ende: `VITE_ETAPPEN=1 node e2e/kapitel-gemeinsam.mjs --nur frost_sled,frost_edda` (die Angabe gilt für Seite und Dienst).
 * Wüste: `VITE_ETAPPEN=4 node e2e/kapitel-gemeinsam.mjs --nur sands_mirrors,sands_marshal,sands_nesrin`.
 * Kette: `VITE_ETAPPEN=5 node e2e/kapitel-gemeinsam.mjs --nur chain_frauke,chain_home,chain_nail`.
 * Unterstadt: `VITE_ETAPPEN=7 node e2e/kapitel-gemeinsam.mjs --nur cellar_walk,cellar_oven,cellar_osric`.
 * Land im Morgen: `VITE_ETAPPEN=8 node e2e/kapitel-gemeinsam.mjs --nur morning_lantern,morning_sleepless,morning_albrecht`.
 * Nebelmeer: `VITE_ETAPPEN=6 node e2e/kapitel-gemeinsam.mjs --nur sea_pilot,sea_bells,sea_runa`.
 * Dasselbe für Runas Deck: `VITE_ETAPPEN=6 … --nur sea_runa --fall bild --shots ordner`.
 * Finale der Kette als Bilder für Gastgeber und Gast: `VITE_ETAPPEN=5 node e2e/kapitel-gemeinsam.mjs --nur chain_nail --fall bild --shots ordner`.
 * Jagden vom Brett: `VITE_ETAPPEN=3 node e2e/kapitel-gemeinsam.mjs --nur hunt_shield,hunt_last`.
 * node e2e/kapitel-gemeinsam.mjs [--fertig: vorhandenen Bau benutzen] [--bereit: auch den Dienst nicht neu bauen, für mehrere zugleich] [--nur ash_sled,woods_stag] [--fall spaet,gast,vier] [--teil 1/2] [--shots ordner]
 * [--staende ordner: fertige Helden `<klasse>_vor6.json` aus tests/chain.play.ts (STAND=2), sonst rechnet sie der Lauf selbst, je Klasse einige Minuten]
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build, createServer } from 'vite';
import { PASSWORD, buildAll, devices, game, inside, launch, soon, steps, until, wait } from './spielserver.mjs';

/** Je Auftragsart einer aus dem Kapitel, dazu alle Bosse */
const ALL = ['woods_fog', 'woods_cutters', 'valtheris_seals', 'ash_smith', 'sanctum_brother', 'valtheris_market', 'ash_sled', 'ash_dark', 'woods_stag', 'valtheris_guardian', 'sanctum_oracle', 'ash_karhaz', 'cit_heart'];
const args = process.argv.slice(2), arg = (n, or) => (args.includes(n) ? args[args.indexOf(n) + 1] : or), shots = arg('--shots', null), only = arg('--nur', ALL.join(',')).split(','), falls = arg('--fall', 'spaet,gast,vier').split(','), [part, parts] = arg('--teil', '1/1').split('/').map(Number);
const s = steps(5400, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error', appType: 'custom' }), load = (p) => vite.ssrLoadModule(p); await load('/src/sim/content.ts'); (await load('/src/data/pace.ts')).usePace(true);
const [{ importText }, { newProfile, newCharacter }, { gainXp, xpForLevel }, { seal }, { CHAPTERS, questText }, { chapterView }, { giftAmount, giftResource, QUEST_KIND }, { Regions }, { siteOf }] = await Promise.all(['/src/meta/saving/envelope.ts', '/src/meta/profile.ts', '/src/meta/progress.ts', '/src/meta/saving/envelope.ts', '/src/data/chapters/index.ts', '/src/meta/chapters.ts', '/src/data/chapters/kinds.ts', '/src/sim/registry.ts', '/src/sim/world/gen/sites.ts'].map(load));
const PACE = (await load('/src/data/pace.ts')).pace();
if (!args.includes('--bereit')) await buildAll(args.includes('--fertig')); await build({ configFile: false, publicDir: false, logLevel: 'error', build: { lib: { entry: 'e2e/lotse.ts', formats: ['iife'], name: 'Lotse', fileName: () => `lotse${process.pid}.js` }, outDir: `dist-e2e/lotse${process.pid}`, emptyOutDir: true } }); const pilotCode = readFileSync(`dist-e2e/lotse${process.pid}/lotse${process.pid}.js`, 'utf8');
const base = '/', g = await game(base, { E2E_KAPITEL: '1' }); await g.start(); const { act } = g, browser = await launch(), d = devices(browser, g, base, shots), ORDER = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', /* nur mit VITE_ETAPPEN */ 'frostcrown', 'doors', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'].filter((r) => CHAPTERS[r]), findings = [];

// ------------------------------------------------------------ Stände
/** Jagden (Etappe 3): Alle Kapitel sind geschafft, der Zettel hängt am Brett. `save.hunt` trägt ihn, `save.links` die Glieder, die der Held schon hat. */
const [{ pickOf, pickRegion, LAST_FLAG }, { linkFlag }, { CAPTAIN_IDS }] = await Promise.all(['/src/data/hunts/quests.ts', '/src/data/hunts/captains.ts', '/src/contracts/ids.ts'].map(load));
const huntSave = (id, mine) => { const pick = pickOf(id), region = pickRegion(pick), rest = CAPTAIN_IDS.filter((x) => x !== pick); return { stage: CHAPTERS[region].stages.length, free: 0, have: 0, fails: 0, n: 9, log: [], links: pick === 'last_camp' ? [...CAPTAIN_IDS] : rest.slice(0, 7), ...(mine ? { hunt: pick } : {}) }; };
const regionOf = (id) => pickOf(id) ? pickRegion(pickOf(id)) : ORDER.find((r) => { const c = CHAPTERS[r]; return c.stages.some((t) => t.story.id === id) || c.boss.id === id || c.pool.some((t) => t.id === id) || c.back?.some((t) => t.id === id) || c.wish?.quest.id === id; });
/** Gebiet, in dem der Auftrag spielt: Die Türen und die Rückwege der Wüste liegen in den alten Gebieten */
const mapOf = (id) => { if (pickOf(id)) return regionOf(id); const r = regionOf(id), t = questText(id); return r === 'doors' ? siteOf(`q_${t.id}`).region : siteOf(t.sites[0])?.region ?? r; };
/** Bei freier Reihenfolge gehören die geschafften Schritte selbst zum Stand: so viele, wie `stage` sagt, ohne `but`, wenn es anders geht */
const withSteps = (region, save, but = '') => { const c = CHAPTERS[region]; if (!c.order) return save; const l = c.stages.map((t) => t.story.id); return { ...save, steps: [...l.filter((q) => q !== but), ...l.filter((q) => q === but)].slice(0, save.stage) }; };
/** Kapitelstand, bei dem dieser Auftrag wirklich am Portal zur Wahl steht */
function due(id) {
  if (pickOf(id)) return huntSave(id, true);
  const region = regionOf(id), c = CHAPTERS[region], open = c.order && c.stages.some((t) => t.story.id === id), at = open ? -1 : c.boss.id === id ? c.stages.length : c.stages.findIndex((t) => t.story.id === id), stages = at >= 0 ? [at] : c.stages.map((_, i) => i);
  /* lieber ein Stand, in dem er zählt: Freiwilliges bringt den Abschnitt nicht voran */ for (const extra of [false, true]) for (const stage of stages) for (let free = 0; free < 5; free++) for (let n = 0; n < 30; n++) { const save = withSteps(region, { stage, free, have: 0, fails: 0, n, log: [] }, id); if (save.steps?.includes(id)) continue; if (chapterView(profile(region, save), region).offers.some((o) => o.spec.id === id && (extra || !o.extra))) return save; } throw new Error(`${id} steht nie zur Wahl`);
}
/** Gebiete nach dem Ende der Hauptgeschichte, in ihrer Reihenfolge */ const LATE = ['lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'], AHEAD = { undercity: ['skychain', 'mistsea'], morningland: ['skychain', 'mistsea', 'undercity'] } /* deren Bosse sind besiegt */;
function profile(region, save, name = 'Probe', cls = 'guardian') {
  const p = newProfile(), c = newCharacter(name, cls), k = ORDER.indexOf(region); p.characters.push(c); p.activeCharacter = c.id; const t = CHAPTERS[region], level = Math.min(30 /* höher steigt niemand */, save.stage < t.stages.length ? t.stages[save.stage].level : t.bossLevel); while (c.level < level) gainXp(p, c, xpForLevel(c.level) - c.xp);
  const late = LATE.includes(region), links = save.links ?? (late ? [...CAPTAIN_IDS] : null); p.story.unlockedRegions = ORDER.slice(0, k + 1).filter((r) => r !== 'doors'); for (const q of save.steps ?? []) p.story.flags[`door_${questText(q).door}`] = 1; for (const r of ORDER.slice(0, k).filter((q) => q !== 'doors')) p.story.bosses[Regions.get(r).boss] = 'wanderer'; if (links) { /* nach dem Ende, mit Jorid im Hof und allen Türen offen */ const lands = ORDER.filter((r) => r !== 'doors' && !LATE.includes(r)); p.story.unlockedRegions = late ? [...lands, ...LATE.slice(0, LATE.indexOf(region) + 1)] : lands; for (const q of [...lands, ...(AHEAD[region] ?? [])]) p.story.bosses[Regions.get(q).boss] = 'wanderer'; for (const f of ['prolog_done', ...CHAPTERS.doors.stages.map((q) => `door_${q.story.door}`), 'talk_guest_lodge', 'talk_jorid_board', 'talk_jorid_more', 'talk_jorid_last', ...[...lands, ...(AHEAD[region] ?? [])].map((q) => `boss_${Regions.get(q).boss}`), ...links.flatMap((x, i) => [linkFlag(x), `links_${i + 1}`]), ...(late ? ['talk_jorid_done'] : []), ...(['mistsea', 'undercity', 'morningland'].includes(region) ? [LAST_FLAG, 'boss_chain_daughter', 'boss_chain_father'] : []), ...(region === 'skychain' ? [LAST_FLAG, ...(save.stage > 1 ? /* Frauke hat besiegt, wer ihren Schritt hinter sich hat */ ['boss_chain_daughter'] : [])] : [])]) p.story.flags[f] = 1; if (save.hunt) p.story.board = { hunt: save.hunt }; }
  const { links: _l, hunt: _h, ...own } = structuredClone(save); p.story.chapters = { ...Object.fromEntries((save.links ? ORDER.filter((r) => !LATE.includes(r)) : ORDER.slice(0, k)).map((r) => [r, withSteps(r, { stage: CHAPTERS[r].stages.length, free: 0, have: 0, fails: 0, n: 9, log: [] })])), [region]: own }; p.settings.quality = 'low'; p.settings.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; return p;
}
/** Nach dem Ende braucht es Ausrüstung: Diese Helden haben die fünf Kapitel wirklich gespielt (tests/meta.passage.ts), je Klasse einmal gerechnet */
const veterans = new Map();
async function played(region, save, name, cls) {
  const p = profile(region, save, name, cls); const late = { doors: 1, lightsands: 3, skychain: 4, mistsea: 5, undercity: 6, morningland: 7 }[region] /* so viele Etappen liegen davor */; if (region !== 'frostcrown' && !late && !save.links) return p;
  const key = `${cls}${late ?? ''}`; const ready = arg('--staende', null) && `${arg('--staende', null)}/${cls}_vor${late + 1}.json`; if (late && ready && existsSync(ready)) veterans.set(key, readFileSync(ready, 'utf8')); if (!veterans.has(key)) { await load('/tests/helpers.ts'); const v = (await load('/tests/meta.passage.ts')).passage({ cls, seed: 1 }).p; veterans.set(key, JSON.stringify(late ? (await load('/tests/meta.after.ts')).sketch({ p: v, seed: 3, upTo: late }).p : v)); }
  const v = JSON.parse(veterans.get(key)), c = v.characters[0]; c.name = name; c.stats.runs = 0; p.characters = [c]; p.activeCharacter = c.id; p.hub = v.hub; return p;
}
const elsewhere = (id, k = 0) => { if (pickOf(id)) return huntSave(id, false); const c = CHAPTERS[regionOf(id)], mine = due(id).stage, list = c.stages.map((_, i) => i).filter((i) => i !== mine); return withSteps(regionOf(id), { stage: list[k % list.length], free: 0, have: 0, fails: 0, n: 3 + k, log: [] }, id); };

// ------------------------------------------------------------ Geräte
const CLS = ['guardian', 'soulcaller', 'arcanist', 'shade'], NAMES = ['Astra', 'Boreas', 'Cyra', 'Doran'], people = []; let stamp = 1, fresh = '';
async function person(i) {
  if (people[i]) return people[i]; const name = NAMES[i] + fresh, ip = `10.8.${process.pid % 200}.${i + 1 + fresh.length * 10}`, head = { origin: g.origin, 'x-forwarded-for': ip, 'x-save-reads': '9' }, r = await fetch(`${g.url}api/register`, { method: 'POST', headers: { ...head, 'content-type': 'application/json' }, body: JSON.stringify({ name, password: PASSWORD }) }); assert.equal(r.status, 201, await r.clone().text());
  head.cookie = r.headers.get('set-cookie').split(';')[0]; const p = await d.device(name, '&kapitel', falls.includes('sicht') ? SICHT[i] : shots ? { width: 852, height: 393, touch: true } : undefined), [k, ...v] = head.cookie.split('='); await p.context().addCookies([{ name: k, value: v.join('='), url: g.url }]); return (people[i] = { name, p, head, cls: CLS[i] });
}
/** Neuer Stand auf dem Server, dann ein frisches Fenster */
/** Bilderlauf: Filme gelten als gesehen */ let seenFilms = false; const { LATE_FILMS: FILMS } = await load('/src/contracts/film.ts');
async function dress(x, region, save) {
  /* Zuerst rechnen: Das hält alles an, und eine Verbindung, die dabei offen liegt, schließt der Dienst nach 65 s */ const hero = await played(region, save, x.name, x.cls); if (seenFilms) for (const f of FILMS) hero.story.flags[`film_${f}`] = 1;
  await x.p.goto('about:blank'); await wait(200); const url = `${g.url}api/save`, now = await fetch(url, { headers: x.head }), rev = now.ok ? now.headers.get('etag') : '"0"', body = seal(hero, ++stamp, 'probe', Date.now()), put = await fetch(url, { method: 'PUT', headers: { ...x.head, 'content-type': 'text/plain', 'if-match': rev }, body }); assert.equal(put.status, 200, `${x.name}: ${await put.text()}`);
  await d.visit(x.p, '&kapitel'); await until(x.p, () => window.__app.social.status === 'online' && !!window.__app.character); await x.p.evaluate(() => { window.__app.updateSettings((q) => { q.quality = 'low'; }); if (window.__app.social.party) window.__app.social.leaveParty(); window.__sorry = []; window.__app.social.on('sorry', (e) => window.__sorry.push(e.code)); });
  /** Die Leitung steht manchmal, bevor der Stand vom Server übernommen ist; kommt er nie, meldet es die Zeile danach */
  await until(x.p, ([r, stage, free]) => { const c = window.__app.profile.story.chapters?.[r]; return c?.stage === stage && c.free === free; }, [region, save.stage, save.free]).catch(() => {});
  const got = await x.p.evaluate((r) => window.__app.profile.story.chapters?.[r], region); assert.deepEqual([got?.stage, got?.free], [save.stage, save.free], `${x.name}: Stand kam nicht an`); await until(x.p, () => !window.__app.social.party); await x.p.evaluate(() => window.__app.enterHub()); await inside(x.p, 'hub');
}
/** Einladung über den Link, wie über einen Messenger */
async function join(from, l) { const code = new URL(await from.p.evaluate(() => window.__app.social.inviteLink())).searchParams.get('mit'); for (const x of l) { await x.p.evaluate((c) => window.__app.social.useLink(c), code); await until(x.p, () => !!window.__app.social.party); } }
const embark = async ([lead, ...rest], id) => {
  const region = mapOf(id);
  const n = rest.length + 1; for (const x of [lead, ...rest]) await until(x.p, (k) => window.__app.social.party?.members.filter((m) => m.online && m.where === 'hub').length === k, n); const r = await lead.p.evaluate(([a, b]) => window.__app.startExpedition(a, 'wanderer', b), [region, id]); assert.ok(r.ok, r.message);
  for (const x of rest) { await until(x.p, () => !!window.__app.social.embark); assert.equal(await x.p.evaluate(() => window.__app.social.embark.quest), id, 'die Frage nennt den Auftrag'); await x.p.evaluate(() => window.__app.social.answerEmbark(true)); } for (const x of [lead, ...rest]) await inside(x.p, region, n);
};
/** Lotse spielt bis zum Ziel */
const pilot = async (goal, ms = 240_000) => { await act({ do: 'pilot', until: goal }); let q; return soon(`Lotse bis ${goal}`, async () => { q = await act({ do: 'quest' }); return q.on ? null : q; }, ms).catch((e) => { throw new Error(`${e.message} ${JSON.stringify({ ...q, players: q?.players?.map((p) => [p.name, p.x, p.z, p.away]) })}`); }); };
/** Was dieses Gerät vom Auftrag weiß und zeigt */
const view = (x) => x.p.evaluate(() => { const t = window.__app.session.state, q = t.run.quest; return { role: window.__app.session.role, me: window.__app.session.localId, quest: q && { id: q.id, done: q.done, need: q.need, complete: q.complete, marks: q.marks.map((m) => m.done), carrier: q.carrier ?? 0, danger: q.danger ?? 0, guard: q.guard?.name ?? '' }, map: ((m) => JSON.stringify([m.seed, m.rooms.map((r) => [r.x, r.z]), m.interactables.map((i) => [i.kind, i.x.toFixed(2), i.z.toFixed(2)]), m.gates.length, m.props.length]))(window.__app.session.map), objective: t.run.objective, line: document.querySelector('.objective')?.textContent ?? '', heroes: t.actors.filter((a) => a.kind === 'player').length }; });
/** Erste Abweichungen zweier Karten: Startwert, dann Räume, Gegenstände, Zahl der Tore und Requisiten */
const apart = (a, b) => { const [x, y] = [JSON.parse(a), JSON.parse(b)]; return x.map((l, i) => (Array.isArray(l) ? [l.length, y[i].length, l.map((e, k) => [k, e, y[i][k]]).filter(([, p, q]) => JSON.stringify(p) !== JSON.stringify(q)).slice(0, 4)] : [l, y[i]])); };
/** Alle Geräte zeigen denselben Auftrag wie der Dienst */
async function same(l, what) {
  let last; await soon(`${what}: gleicher Stand auf allen Geräten`, async () => {
    const { quest: q, objective, map } = await act({ do: 'quest' }), want = { id: q.id, done: q.done, need: q.need, complete: q.complete, marks: q.marks.map((m) => m.done), carrier: q.carrier ?? 0, danger: q.danger ?? 0, guard: q.guard?.name ?? '' }, all = await Promise.all(l.map(view)); last = { all, want, objective };
    for (const v of all) v.map = v.map === map ? undefined : apart(v.map, map); return all.every((v) => v.role === 'client' && !v.map && v.heroes === l.length && JSON.stringify(v.quest) === JSON.stringify(want) && v.objective.replace(/\d+ %/g, '') === objective.replace(/\d+ %/g, ''));
  }, 40_000).catch((e) => { throw new Error(`${e.message}\n${JSON.stringify(last)}`); });
}
/** Worin sich der Stand des Geräts von dem auf dem Server unterscheidet: Ein Konflikt darf nach einer Abrechnung nie entstehen. */
const clash = async (x) => {
  const r = await fetch(`${g.url}api/save`, { headers: x.head }), theirs = importText(await r.text()).profile, [mine, state, note] = await x.p.evaluate(() => [window.__app.profile, window.__app.account.state, Object.entries(localStorage).filter(([k]) => k.includes('eclipse-sync'))]), out = [];
  const walk = (a, b, at) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], `${at}.${k}`); else out.push(`${at}: ${JSON.stringify(a)?.slice(0, 80)} statt ${JSON.stringify(b)?.slice(0, 80)}`); }; walk(mine, theirs, ''); return `${state.sync} ${JSON.stringify(note)}\n${out.slice(0, 30).join('\n')}`;
};
/** Abrechnung und gespeicherter Stand. `want`: Kapitel danach, `won`, `gift`: war beim Abschluss dabei */
async function settled(x, id, want) {
  await until(x.p, () => window.__app.screen === 'result' && !!window.__app.summary, null, 90_000); await until(x.p, () => window.__app.account.state.sync === 'saved', null, 60_000).catch(async (e) => { throw new Error(`${e.message}\n${await clash(x)}`); }); const region = regionOf(id), t = questText(id), k = QUEST_KIND[t.kind].gift;
  const r = await x.p.evaluate((q) => { const a = window.__app, m = a.summary, c = a.profile.story.chapters[q]; return { victory: m.victory, quest: m.quest, xp: m.xpGained, kept: m.kept, items: m.itemsKept.length + (m.itemsWorn?.length ?? 0) + (m.autoSalvaged ?? 0) + (m.salvagedItems?.length ?? 0), party: m.party?.length ?? 0, own: m.party?.filter((o) => o.own).length ?? 0, runs: a.character.stats.runs, flags: a.profile.story.flags, level: a.character.level, open: !!a.profile.openRun, chapter: { stage: c.stage, free: c.free, have: c.have }, log: c.log.length, bosses: a.profile.story.bosses, regions: a.profile.story.unlockedRegions, text: document.querySelector('#ui').textContent }; }, region), at = `${x.name} ${JSON.stringify({ ...r, text: undefined, flags: undefined })}`;
  assert.equal(r.victory, want.won, `Sieg: ${at}`); assert.equal(r.quest?.id, id, at); assert.equal(r.quest.complete, want.won, at); assert.equal(!!r.quest.stageUp, !!want.up, `Etappe: ${at}`); assert.equal(r.runs, 1, `einmal verbucht: ${at}`); assert.equal(r.open, false, at); assert.deepEqual({ stage: r.chapter.stage, free: r.chapter.free, have: r.chapter.have }, want.chapter, `Kapitel: ${at}`); assert.ok(r.party >= 2 && r.own === 1, `Taten: ${at}`);
  if (want.won) { assert.ok(r.xp > 0, at); if (k === 'find') assert.ok(r.items > 0, `Fund: ${at}`); else if (k) assert.ok((r.kept[giftResource(k, mapOf(id))] ?? 0) >= giftAmount(k, 1), `Lohn: ${at}`); }
  if (pickOf(id)) assert.equal(!!r.flags[pickOf(id) === 'last_camp' ? LAST_FLAG : linkFlag(pickOf(id))], want.won, `Kettenglied: ${at}`);
  if (t.kind === 'boss') { const b = Regions.get(region).boss, next = ORDER[ORDER.indexOf(region) + 1]; const own = want.won && want.chapter.stage === CHAPTERS[region].stages.length; assert.equal(region === 'skychain' ? !!r.flags.boss_chain_father : !!r.bosses[b], own, `Boss: ${at}`); if (next && next !== 'doors' /* ein Kapitel ohne eigenes Gebiet */) assert.equal(r.regions.includes(next), own && r.level >= (PACE.regionFrom[next] ?? 1), `nächstes Gebiet: ${at}`); } // wer nur mitreist, hat seinen Bosskampf noch vor sich return r;
}
/** Kapitel nach einem geschafften Auftrag, für jemanden an diesem Schritt */
const after = (id, save) => { const c = CHAPTERS[regionOf(id)]; if (pickOf(id)) return still(save); if (c.boss.id === id) return { chapter: { stage: save.stage, free: save.free, have: 0 }, up: false }; if (c.stages.some((t) => t.story.id === id)) return { chapter: { stage: save.stage + 1, free: 0, have: 0 }, up: true }; return { chapter: { stage: save.stage, free: save.free + 1, have: 0 }, up: false }; };
/** Wer woanders steht: Eine gemeinsam geöffnete Tür ist trotzdem auch seine */
const along = (id, save) => { const c = CHAPTERS[regionOf(id)]; return c.order && c.stages.some((t) => t.story.id === id) && !save.steps.includes(id) ? { chapter: { stage: save.stage + 1, free: save.free, have: 0 }, up: true } : still(save); };
const still = (save) => ({ chapter: { stage: save.stage, free: save.free, have: 0 }, up: false }), snap = async (x, n) => { if (!shots) return; await x.p.evaluate(() => { window.__alle = true; }); await wait(2500); await x.p.screenshot({ path: `${shots}/${n}.png`, timeout: 120_000 }); await x.p.evaluate(() => { window.__alle = false; }); };
/** Reißt die Leitung und lädt neu; die Welt läuft derweil weiter. Endet die Mission, bevor er zurück ist, sieht er stattdessen ihr Ergebnis; `settled` prüft es. */
async function rejoin(x, region, n) { const own = (await view(x)).me; await x.p.goto('about:blank'); await soon(`${x.name} fehlt`, async () => (await act({ do: 'quest' })).players.some((q) => q.name === x.name && q.away)); await d.visit(x.p, '&kapitel'); await Promise.race([inside(x.p, region, n), until(x.p, () => window.__app.screen === 'result' && !!window.__app.summary)]); if (await x.p.evaluate(() => window.__app.screen !== 'result')) assert.equal((await view(x)).me, own, 'dieselbe Figur'); }

/** Nach einem Fehlschlag steht jemand noch mitten in einer Mission und hat Ungesichertes. Ohne Aufräumen stünde es gegen den nächsten Probestand: Das Spiel fragte zu Recht, welcher gilt, und alle weiteren Fälle fielen mit durch. */
const clear = async (x) => { await x.p.evaluate(() => { const a = window.__app; a.quitToTitle(); a.social.leaveParty(); }); await until(x.p, () => window.__app.account.state.sync === 'saved' && !window.__app.account.state.choice, null, 30_000).catch(() => x.p.evaluate(() => window.__app.account.choose('server'))); };

// ------------------------------------------------------------ Fälle
/** Geräte des Bilderlaufs */ const SICHT = [{ width: 852, height: 393, touch: true, dpr: 1.5 }, { width: 1600, height: 900 }, { width: 852, height: 283, touch: true, dpr: 1.5 }, { width: 852, height: 393, touch: true, dpr: 1.5, schrift: 1.3 }];
const CASE = {
  async spaet(id) {
    const region = regionOf(id), map = mapOf(id), mine = due(id), other = elsewhere(id), kind = questText(id).kind, boss = kind === 'boss', [A, B] = [await person(0), await person(1)]; await dress(A, region, mine); await dress(B, region, other); // Dunkle Stunde: Nach dem ersten Riss ist der Sieg sicher und die Tür zu, also vorher dazu
    const go = await A.p.evaluate(([r, q]) => window.__app.startExpedition(r, 'wanderer', q), [map, id]); assert.ok(go.ok, go.message); await inside(A.p, map); assert.equal(await A.p.evaluate(() => window.__app.session.state.run.quest?.id), id);
    await A.p.evaluate(pilotCode); const alone = async () => { assert.ok(await A.p.evaluate((n) => window.__solo(window.__app.session.world, window.__app.session.localId, n), kind === 'boss' ? 2 : kind === 'dark' ? 0 : 1), 'erster Teil allein'); return A.p.evaluate(() => { const r = window.__app.session.state.run; return { done: r.quest.done, cleared: r.cleared.length, xp: r.loot[window.__app.session.localId].xp }; }); }; let before = await alone();
    await join(A, [B]); await B.p.evaluate(() => { const m = window.__app.social.party.members.find((q) => q.id === window.__app.social.party.you); if (!m.inRun && !m.joining) window.__app.social.joinRun(true); });
    // Auf langsamen Rechnern dauert das: Kommen inzwischen Gegner, kämpft A weiter, bis wieder Ruhe ist, wie ein Mensch auch
    for (let i = 0; i < 20 && !(await A.p.waitForFunction(() => window.__app.session?.role === 'client', null, { timeout: 5000 }).then(() => true, () => false)); i++) { const calm = await A.p.evaluate(() => { const a = window.__app; return a.session?.role !== 'solo' || a.social.party?.run?.door !== 'quiet'; }); if (!calm) before = await alone().catch((e) => { if (/allein/.test(e.message)) throw e; return before; }); }
    for (const x of [A, B]) await inside(x.p, map, 2); const q0 = await act({ do: 'quest' }); assert.equal(q0.quest.done, before.done, 'Umzug behält die Teile'); await same([A, B], 'nach dem Dazukommen'); await snap(B, `${id}-spaet-1`);
    await pilot(boss ? 'boss:0.6' : 'part:2'); await same([A, B], 'mittendrin'); await snap(A, `${id}-spaet-2`);
    await act({ do: 'pilot', until: 'complete', speed: 1 }); /* nicht bis ans Portal, sonst ist auf langsamen Rechnern vor der Rückkehr alles vorbei */ await rejoin(B, map, 2).catch((e) => { throw new Error(`Rückkehr: ${e.message}`); }); const now = await act({ do: 'quest' }); if (now.phase === 'active') await same([A, B], 'nach der Rückkehr'); await pilot('over');
    await settled(A, id, { won: true, ...after(id, mine) }); await settled(B, id, { won: true, ...along(id, other) }); await snap(A, `${id}-spaet-3`);
  },
  async gast(id) {
    const region = regionOf(id), map = mapOf(id), mine = due(id), t = questText(id), boss = t.kind === 'boss', story = CHAPTERS[region].stages.some((q) => q.story.id === id), [A, B] = [await person(0), await person(1)]; await dress(A, region, mine); await dress(B, region, mine); await join(B, [A]); await embark([B, A], id); await same([A, B], 'Aufbruch');
    const mid = await pilot(boss ? 'boss:0.8' : 'part:1'); await B.p.evaluate(() => window.__app.abandonRun()); const have = story && t.kind !== 'hunt' && !mid.quest.complete ? Math.min(mid.quest.need - 1, mid.quest.done) : 0; const early = mid.quest.complete; // Dunkle Stunde: Nach dem ersten Riss ist der Sieg sicher
    await settled(B, id, early ? { won: true, ...after(id, mine) } : { won: false, chapter: { stage: mine.stage, free: mine.free, have }, up: false }); await inside(A.p, map, 1); await soon('Begleiter kommt zurück', async () => (await act({ do: 'quest' })).helper === 1); await same([A], 'ohne Gastgeber'); await pilot('over'); await settled(A, id, { won: true, ...after(id, mine) });
  },
  /** Nur für die Augen, mit `--shots`: das Finale auf beiden Geräten. Am Nagel erst das Zeichen bei 30 % Leben, dann wie bei Osric das Schlussgespräch */
  async bild(id) {
    const cast = { chain_nail: ['arnulf', 'brannoc', 'frauke'], cellar_osric: ['greta', 'osric'], sea_runa: ['swantje'] }[id], name = id.split('_')[1], sign = { chain_nail: 'sun_link', sea_runa: 'convoy' }[id]; assert.ok(cast, 'Bilder gibt es nur vom großen Nagel, von der Kellertür und von Runa'); assert.ok(shots, '--shots fehlt'); const region = regionOf(id), mine = due(id), l = [await person(0), await person(1)], both = (n) => Promise.all(l.map((x, i) => x.p.screenshot({ path: `${shots}/${n}-${i ? 'gast' : 'gastgeber'}.png`, timeout: 120_000 })));
    for (const x of l) await dress(x, region, mine); await join(l[0], [l[1]]); await embark(l, id); await pilot('boss:0.32'); await act({ do: 'pilot', until: 'boss:0.02', speed: 1 });
    if (sign) for (const x of l) await until(x.p, (look) => window.__app.session.state.interactables.some((i) => i.data.look === look || i.kind === look), sign); await both(`${name}-kampf`);
    await pilot('complete'); for (const x of l) await until(x.p, () => !!document.querySelector('.dialog-veil .talk-row')); await wait(3000); await both(`${name}-gespraech`);
    for (const x of l) { const seen = await x.p.evaluate((who) => window.__app.session.state.interactables.filter((i) => who.includes(i.data.npc)).map((i) => i.data.npc).sort(), cast); assert.deepEqual(seen, cast, `${x.name} sieht alle, die reden`); if (id === 'sea_runa') assert.ok(await x.p.evaluate(() => window.__app.session.state.actors.some((a) => a.defId === 'fleet_captain' && a.deadT < 3 /* sonst ist sie schon verblasst */)), `${x.name} sieht Runa`); }
    await pilot('over'); for (const x of l) await settled(x, id, { won: true, ...after(id, mine) });
  },
  /** Nur für die Augen, mit `--shots`: der ganze Auftrag in Bildern aus der Sicht aller Spieler im selben Augenblick. `--zahl 4`, `--spaet`: der Letzte kommt erst nach dem ersten Teil dazu. Jedes Gerät hat eine andere Größe (SICHT). */
  async sicht(id) {
    assert.ok(shots, '--shots fehlt'); const region = regionOf(id), map = mapOf(id), mine = due(id), n = +arg('--zahl', 2), late = args.includes('--spaet'), l = []; for (let i = 0; i < n; i++) { l.push(await person(i)); await l[i].p.evaluate(() => { window.__duenn = 1e9; }); /* ein wartendes Titelbild bremst sonst alle */ } let k = 0;
    /* voll gezeichnet wird nur rund um ein Bild, sonst kommen mehrere Seiten kaum voran */ const all = async (name, list = l) => { const no = String(++k).padStart(2, '0'); await Promise.all(list.map((x) => x.p.evaluate(async () => { const r = window.__app.render, f = r.frame; let n = 0; window.__alle = true; r.frame = (...a) => { n++; return f(...a); }; for (const t = Date.now(); n < 2 && Date.now() - t < 6000; ) await new Promise((q) => setTimeout(q, 30)); r.frame = f; }).catch(() => {}))); await Promise.all(list.map((x) => x.p.screenshot({ path: `${shots}/${id}-${no}-${name}-${l.indexOf(x) + 1}.png`, timeout: 120_000 }).catch((e) => console.log('kein Bild', name, x.name, e.message.slice(0, 80))))); for (const x of list) await x.p.evaluate(() => { window.__alle = false; }).catch(() => {}); };
    seenFilms = true; for (const x of l) { await dress(x, region, mine); await x.p.evaluate((s) => { window.__duenn = 40; window.__app.updateSettings((q) => { q.uiScale = s; }); }, SICHT[l.indexOf(x)].schrift ?? 1); }
    const first = late ? l.slice(0, -1) : l; if (first.length > 1) await join(first[0], first.slice(1)); for (const x of first) await x.p.evaluate(async () => { const r = window.__app.render, f = r.frame; let n = 0; window.__alle = true; r.frame = (...a) => { n++; return f(...a); }; for (const t = Date.now(); n < 90 && Date.now() - t < 40_000; ) await new Promise((q) => setTimeout(q, 50)); r.frame = f; window.__alle = false; }); /* Figuren anderer entstehen nebenher, in kleinen Schritten je Bild */ await all('zuflucht', first);
    const r = first[0].p.evaluate(([a, b]) => window.__app.startExpedition(a, 'wanderer', b), [map, id]); for (const x of first.slice(1)) await until(x.p, () => !!window.__app.social.embark); await r; if (first.length > 1) { await wait(1500); await all('frage', first); }
    for (const [i, x] of first.slice(1).entries()) { await x.p.evaluate(() => window.__app.social.answerEmbark(true)); if (!i) { await wait(900); await all('zusage', first); } } for (const x of first) await inside(x.p, map, first.length); await wait(1200); await all('ankunft', first);
    if (late) { const A = first[0], B = l.at(-1); if (first.length === 1) { await A.p.evaluate(pilotCode); assert.ok(await A.p.evaluate(() => window.__solo(window.__app.session.world, window.__app.session.localId, 1)), 'erster Teil allein'); } await join(A, [B]); await B.p.evaluate(() => { const m = window.__app.social.party.members.find((q) => q.id === window.__app.social.party.you); if (!m.inRun && !m.joining) window.__app.social.joinRun(true); }); await wait(1500); await all('kommt-dazu'); for (const x of l) await inside(x.p, map, n); await wait(1000); await all('dazugekommen'); }
    await act({ do: 'pilot', until: 'over', watch: true, speed: 4 }); let seen = 0, fell = false; for (const end = Date.now() + 1_200_000; ;) {
      const q = await act({ do: 'quest' }); if (!q.quest || q.phase !== 'active' || Date.now() > end) break; if (q.sight.n === seen) { await wait(120); continue; } seen = q.sight.n; const name = q.sight.name; await all(name); await wait(700); await all(`${name}-b`); if (/sturz|segen|ende|auftritt|portal/.test(name)) for (const c of ['c', 'd', 'e']) { await wait(900); await all(`${name}-${c}`); }
      if (!fell && /kampf/.test(name) && q.phase === 'active') { fell = true; await act({ do: 'fell', name: l.at(-1).name }); }
      await act({ do: 'quest', count: seen });
    }
    for (const x of l) await until(x.p, () => window.__app.screen === 'result' && !!window.__app.summary, null, 120_000); await wait(1500); await all('abrechnung'); await wait(6000); await all('abrechnung-b');
    for (const x of l) await x.p.evaluate(() => window.__app.enterHub()); for (const x of l) await inside(x.p, 'hub'); await wait(2500); await all('heimkehr');
  },
  async vier(id) {
    const region = regionOf(id), map = mapOf(id), mine = due(id), l = []; for (let i = 0; i < 4; i++) l.push(await person(i)); const saves = [mine, elsewhere(id, 0), elsewhere(id, 1), mine]; for (const [i, x] of l.entries()) await dress(x, region, saves[i]); await join(l[0], l.slice(1)); await embark(l, id); await same(l, 'zu viert aufgebrochen');
    await pilot(questText(id).kind === 'boss' ? 'boss:0.7' : 'part:1'); await same(l, 'zu viert mittendrin'); await snap(l[2], `${id}-vier`); await l[1].p.evaluate(() => window.__app.line.t.ws.close()); await soon('Leitung steht wieder', async () => (await act({ do: 'quest' })).players.every((q) => !q.away) && (await l[1].p.evaluate(() => window.__app.social.status)) === 'online'); if ((await act({ do: 'quest' })).phase === 'active') await same(l, 'nach dem Abriss');
    await pilot('over'); for (const [i, x] of l.entries()) await settled(x, id, { won: true, ...(i === 0 || i === 3 ? after(id, mine) : along(id, saves[i])) });
  },
};

let code = 0;
try {
  const jobs = only.flatMap((id) => falls.map((f) => [f, id])).filter((_, i) => i % parts === part - 1);
  for (const [f, id] of jobs) {
    const from = Date.now(); try { await CASE[f](id); assert.deepEqual(d.errors, []); for (const x of people) if (x) assert.deepEqual(await x.p.evaluate(() => window.__sorry ?? []), [], 'Absagen'); ok(`${f} ${id} (${QUEST_KIND[questText(id).kind].name}) ${Math.round((Date.now() - from) / 1000)} s`); }
    catch (e) { code = 1; findings.push(`${f} ${id}: ${e.message}`); console.error('✗', f, id, e.message.slice(0, 1800), e.cause ?? ''); if (e.stack && !/Zeitlimit|Assertion/.test(e.stack)) console.error(e.stack.split('\n').slice(1, 4).join('\n')); await d.report().catch(() => {}); if (shots) for (const x of people) await x?.p.screenshot({ path: `${shots}/fehler-${f}-${id}-${x.name}.png`, timeout: 8000 }).catch(() => {}); d.errors.length = 0; await act({ do: 'end', victory: false }).catch(() => {}); for (const x of people) await x?.p.context().close().catch(() => {}); people.length = 0; fresh += 'x'; d.errors.length = 0; } // danach neue Geräte und Konten, damit ein Fehler keine weiteren nach sich zieht
  }
} catch (e) { code = 1; console.error('✗', e); } finally { console.log(findings.length ? `Befunde:\n${findings.map((x) => x.slice(0, 400)).join('\n')}` : 'Keine Befunde'); await browser.close().catch(() => {}); await g.close(); await vite.close(); process.exit(code); }
