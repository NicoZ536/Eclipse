import { roomById } from '../../sim/world/encounters';
/** Ereignisse der Wüste am Leuchtturm, Teil 2: Hohlweg, Standbild, Kasimirs Vorräte, Kettenrest und Nesrins Steg. */
import { whenTogether } from '../../sim/world/together';
import { exact } from '../../core/exact';
import { GROUND, type EnemyId } from '../../contracts/ids';
import type { Actor, Interactable } from '../../contracts/sim';
import { TAU, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { dropForAll, eliteMods, giveXp, xpFor, runEffect, spawnChest, startFight, storyAll } from '../../sim/world/api';
import { aimBeam, inBeam, isLit, standsLit } from '../../sim/world/beam';
import { flag } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { BACK } from '../../sim/world/gen/canvas';
import { IN, fresh, lampLight, lever, middle, near, sunny, tell, toward, towerLit } from './light';
import { bleed, blessing, centerpiece, depthOf, everyone, finish, fx, memo, offer, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

/** Lenkt den Strahl neben das Ereignis, damit es dort `hold` Sekunden dunkel bleibt */
function lookAway(w: World, at: { x: number; z: number }, side: number, hold: number) { const b = w.state.run.beam; if (!b) return; const a = exact.atan2(at.x - b.x, at.z - b.z) + side * 0.6; aimBeam(w, b.x + exact.sin(a) * 40, b.z + exact.cos(a) * 40, { hold }); }

// ---------------------------------------------------------------- Der Hohlweg: Ölkrüge durch den Strahl tragen
const GRAB = 1.2, SPILL = 0.08, WATCH = { rest: 4.2, hold: 2.2 };
interface Jar { id: number; x: number; z: number; by?: number; /** Zeit, bis ein verlorener Krug wieder am Anfang steht */ back?: number; done?: boolean }
interface Gorge { jars?: Jar[]; next?: number; side?: number; told?: boolean }
const jarsNeeded = (n: number) => Math.min(4, 1 + n);
const gorgeDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'carry', label: 'Das Öl zur Lampe tragen', tone: 'fire', desc: `Bringt ${jarsNeeded(w.players.length)} Ölkrüge vom anderen Ende hierher. Trifft euch das Turmlicht, brennt der Krug. Schlagen und Ausweichen zerbricht ihn. Wartet hinter den hohen Steinen. Lohn: ein Segen für jeden.`, run: () => {
    i.state = 1; i.prompt = ''; const from = i.data.from as [number, number], jars = Array.from({ length: jarsNeeded(w.players.length) }, (_, k): Jar => { const a = (k / 4) * TAU, x = from[0] + exact.sin(a) * 0.8, z = from[1] + exact.cos(a) * 0.8; return { id: w.addInteractable({ kind: 'breakable', x, z, rot: a, radius: 0.4, state: 0, prompt: '', hold: 0, roomId: i.roomId, data: { look: 'urn', of: 'light_gorge' } }).id, x, z }; });
    Object.assign(memo<Gorge>(w, i), { jars, next: WATCH.rest, side: 1, told: false }); tell(w, 'Geht zu den Krügen, dann nehmt ihr je einen mit.');
  } },
  { id: 'glass', label: 'Das Glas der Lampe mitnehmen', desc: `Jeder von euch erhält ${scaled(w, 5)} Sonnenglas. Die Lampe bleibt für immer aus.`, run: () => { i.state = 2; i.prompt = ''; dropForAll(w, 'sunglass', 5, i.x, i.z); storyAll(w, 'event_light_gorge'); tell(w, 'Ihr habt das Glas ausgebaut. Der Hohlweg bleibt dunkel.', 'info'); } },
]);
addEvent({
  id: 'light_gorge', name: 'Der Hohlweg', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* die Krüge stehen wieder am Anfang */ },
  place(s, x) {
    s.paint(2, GROUND.slab, 0.6); centerpiece(s, 'brass_lamp', 0, { scale: 1.6, light: false }); const far = x.at(toward(s, x) + Math.PI, Math.min(4.8, x.room.r - 3.4)); far.paint(1.6, GROUND.slab, 0.5);
    s.thing('event', 0, 0, { prompt: 'Die große Lampe ansehen', hold: 0.4, radius: 1, data: { event: 'light_gorge', from: [far.x, far.z] } }); for (const [a, d] of [[BACK, 3], [BACK + 2.3, 3.6], [BACK - 2.3, 3.6]] as const) x.at(a, d).put('wind_stone', 0, 0, 0, { tall: true, onLane: true, scale: 1 }); s.put('barrel', 1.6, -0.6); s.put('crate', -1.6, -0.7);
  },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Diese große Lampe hat früher Reisenden den Hohlweg gezeigt, jetzt ist sie leer. Am anderen Ende stehen volle Ölkrüge. Aber die Lichtwärterin passt auf: Wer hier etwas trägt, den leuchtet sie vom Turm aus an.', deals: gorgeDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, gorgeDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Gorge>(w, i) as Required<Gorge>, r = middle(w, i), body = (j: Jar) => w.state.interactables.find((o) => o.id === j.id)!;
    const lose = (j: Jar) => { j.by = undefined; j.back = 1.6; }, held = (a: Actor) => m.jars.some((j) => j.by === a.id);
    for (const j of m.jars) {
      const o = body(j); if (j.done) continue; if (j.back !== undefined) { if ((j.back -= dt) <= 0) { j.back = undefined; o.state = 0; o.x = j.x; o.z = j.z; } continue; }
      if (o.state === 2) { lose(j); tell(w, 'Der Krug ist zerbrochen. Holt einen neuen!', 'bad'); continue; }
      if (j.by === undefined) { const by = near(w, o, GRAB).find((a) => !held(a)); if (by) { j.by = by.id; w.toast(by.id, 'Du trägst einen Krug. Bring ihn zur großen Lampe!', 'info'); } continue; }
      const a = w.actor(j.by); if (!w.isAlive(a) || a.away || a.mem.absent) { o.state = 2; lose(j); continue; }
      o.x = a.x - exact.sin(a.facing) * 0.7; o.z = a.z - exact.cos(a.facing) * 0.7; w.status(a, 'slow', 0.25);
      if (isLit(w, a.x, a.z, 'heroes')) { o.state = 2; lose(j); fx(w, a, 'oil_flare', 'fire', 2); bleed(w, a, SPILL); w.toast(a.id, 'Das Öl hat im Turmlicht gebrannt! Holt einen neuen Krug und wartet im Schatten.', 'bad'); continue; }
      if (dist(a.x, a.z, i.x, i.z) < 2.4) { j.done = true; j.by = undefined; o.state = 2; o.x = i.x; o.z = i.z; fx(w, i, 'bowl_lit', 'fire', 1.6); const left = m.jars.filter((q) => !q.done).length; if (left) tell(w, left === 1 ? 'Noch ein Krug!' : `Noch ${left} Krüge!`, 'good'); }
    }
    i.progress = Math.max(0.01, m.jars.filter((j) => j.done).length / m.jars.length);
    // Nesrin schaut nach, solange jemand trägt; dazwischen sieht sie woanders hin
    if ((m.next -= dt) <= 0) { const now = m.jars.some((j) => j.by !== undefined); if (now && !m.told) { m.told = true; tell(w, 'Der Strahl kommt! Stellt euch hinter einen hohen Stein!', 'bad'); } if (now && m.side > 0) { aimBeam(w, r.x, r.z, { hold: WATCH.hold }); m.side = -1; m.next = WATCH.hold + 0.9; } else { lookAway(w, r, w.rng.chance(0.5) ? 1 : -1, 2); m.side = 1; m.next = WATCH.rest + w.rng.range(-0.8, 0.8); } }
    if (m.jars.some((j) => !j.done)) return; i.state = 2; i.progress = 0; lampLight(w, i, 5); fx(w, i, 'vigil_done', 'fire', 5); storyAll(w, 'event_light_gorge');
    for (const j of m.jars) { const o = body(j); o.x = i.x; o.z = i.z; } everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Die große Lampe brennt! Jetzt ist der Hohlweg wieder hell.', 'epic'); blessing(w, p, { title: 'Licht im Hohlweg' }); });
  },
});

// ---------------------------------------------------------------- Das schlafende Standbild
const SNEAK = 6;
interface Statue { p?: number; guard?: number; lit?: boolean }
function wake(w: World, i: Interactable) {
  i.state = 1; i.data.awake = true; i.prompt = ''; i.hold = 0; i.progress = 0; const m = memo<Statue>(w, i), elite = depthOf(w, i) > 0.5 || w.players.length > 2 ? eliteMods(w, depthOf(w, i)).slice(0, 1) : undefined; tell(w, 'Der Gruftwächter ist wach! Im Turmlicht könnt ihr ihn richtig verletzen.', 'bad');
  whenTogether(w, `r${i.roomId}`, roomById(w, i.roomId)!, () => { startFight(w, i.roomId, { kind: 'trial', lock: true, waves: [[{ id: 'tomb_guard', elite }, ...Array.from({ length: Math.max(0, w.players.length - 1) }, () => ({ id: 'dune_walker' as const }))]], onSpawn: (_w, a, k) => { if (!k) m.guard = a.id; }, onDone: () => {
    i.state = 2; const r = middle(w, i); spawnChest(w, i.roomId, r.x, r.z, m.lit ? 3 : 2); storyAll(w, 'event_light_statue'); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, m.lit ? 'Er ist im Turmlicht gefallen, und mit ihm bricht die ganze Schatzkammer auf!' : 'Der Gruftwächter ist besiegt. Die Truhe gehört euch.', 'epic'); });
  } }); });
}
const statueDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'wake', label: 'Den Wächter wecken und kämpfen', tone: 'physical', desc: 'Der Raum wird verschlossen. Im Dunkeln hält der Gruftwächter doppelt so viel aus. Lohn: eine kostbare Truhe. Fällt er im Turmlicht, ist es eine prächtige.', run: () => wake(w, i) },
  { id: 'sneak', label: 'Die Truhe leise öffnen', tone: 'shadow', desc: `Haltet den Deckel ${SNEAK} Sekunden lang fest, solange es dunkel ist. Lohn: eine kostbare Truhe ohne Kampf. Streift in dieser Zeit der Strahl das Standbild, wacht es auf.`, block: () => { const b = w.state.run.beam; return b && inBeam(b, i.x, i.z) ? 'gerade scheint der Strahl darauf' : null; }, run: () => { i.state = 1; i.prompt = 'Deckel leise anheben'; i.hold = SNEAK; i.progress = 0; memo<Statue>(w, i).p = 0; tell(w, 'Leise jetzt! Seid fertig, bevor der Strahl kommt.'); } },
]);
addEvent({
  id: 'light_statue', name: 'Das schlafende Standbild', room: 'event', weight: 2 * 9, regions: IN, lock: true,
  keep: { /* es schläft wieder */ },
  place(s, x) { s.paint(3, GROUND.slab, 0.6); centerpiece(s, 'buried_colossus'); s.thing('event', 0, 0, { prompt: 'Das Standbild ansehen', hold: 0.5, radius: 2.3, data: { event: 'light_statue' } }); lever(s, 3, 1.4, sunny(s, x, 1.6, 2.2)); s.put('brass_lamp', -2.9, 0.4, 0, { light: false }); s.put('bones', 2.2, 2); },
  canUse: (_w, i) => i.state === 0 || (i.state === 1 && !i.data.awake),
  use(w, i, a) {
    if (i.state === 1) { i.state = 2; i.prompt = ''; i.progress = 0; const r = middle(w, i); spawnChest(w, i.roomId, i.x + (r.x - i.x) * 0.6, i.z + (r.z - i.z) * 0.6, 2); storyAll(w, 'event_light_statue'); everyone(w, (p) => { giveXp(w, p.id, 40); w.toast(p.id, 'Geschafft! Der Gruftwächter schläft weiter.', 'epic'); }); return; }
    const c = { w, a, i }; offer(c, { text: 'Im Sand liegt ein steinerner Riese mit einer Truhe im Arm. Er ist ein Gruftwächter und schläft, solange es dunkel ist. Turmlicht weckt ihn auf. Eine Kurbel steht daneben.', deals: statueDeals(c), decline: 'Ihn schlafen lassen' });
  },
  choose(w, pid, option, i) { settle(w, pid, option, i, statueDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Statue>(w, i); if (i.data.awake) { const g = w.actor(m.guard ?? 0); if (g && !g.dead) m.lit = standsLit(g); return; }
    const b = w.state.run.beam; if (b && inBeam(b, i.x, i.z)) return wake(w, i); const p = m.p ?? 0; m.p = i.progress > p ? i.progress : Math.max(0, p - dt * 0.05); i.progress = m.p;
  },
});

// ---------------------------------------------------------------- Kasimirs Vorräte: verbrennen oder mitnehmen
const SCORCH = 3, CUT = 0.15, SQUAD: EnemyId[] = ['sol_pike', 'sol_crossbow', 'sol_pike', 'sol_shield', 'sol_medic', 'sol_hook'];
interface Stores { t?: number; cut?: boolean; done?: boolean; told?: boolean }
const squad = (w: World, i: Interactable) => startFight(w, i.roomId, { kind: 'ambush', waves: [SQUAD.slice(0, Math.min(SQUAD.length, 2 + w.players.length)).map((id) => ({ id }))] });
const storeDeals = ({ w, a, i }: Ctx): Deal[] => fresh([
  { id: 'burn', label: 'Alles mit Lampenöl übergießen', tone: 'fire', desc: `Soldaten greifen an. Haltet das Turmlicht ${SCORCH} Sekunden lang auf den Stapel, dann brennt er. Kasimir hat danach ${CUT * 100} % weniger Leben, und jeder von euch erhält ${xpFor(w, a.id, 60)} Erfahrung.`, run: () => { i.state = 1; i.prompt = ''; memo<Stores>(w, i).t = 0; fx(w, i, 'splash', 'physical', 2); squad(w, i); tell(w, 'Dreht mit der Kurbel das Turmlicht auf den Stapel!', 'info'); } },
  { id: 'loot', label: 'Die Vorräte mitnehmen', tone: 'good', desc: `Jeder von euch erhält 1 Trank und ${scaled(w, 60)} Gold. Soldaten greifen an, und Kasimir bleibt so stark, wie er ist.`, run: () => { i.state = 2; i.prompt = ''; dropForAll(w, 'gold', 60, i.x, i.z); everyone(w, (p) => { p.potions++; }); storyAll(w, 'event_light_stores'); squad(w, i); tell(w, 'Ein Soldat ruft: „Finger weg! Das gehört Kasimir!“', 'bad'); } },
]);
addEvent({
  id: 'light_stores', name: 'Kasimirs Vorräte', room: 'event', weight: 2 * 9, regions: IN,
  keep: { all: { cut: flag, done: flag } },
  place(s, x) { const m = sunny(s, x); m.paint(2.4, GROUND.dirt, 0.8); centerpiece(m, 'crate', 0.3, { scale: 1.5 }); m.thing('event', 0, 0, { prompt: 'Die Vorräte ansehen', hold: 0.5, radius: 1.1, data: { event: 'light_stores' } }); m.put('barrel', 1.2, -0.3, 0, { onLane: true }); m.put('crate', -1.1, -0.4, 0.8, { onLane: true }); lever(s, -2.7, 0.2, m); s.put('banner', 1.4, -1); s.put('weapon_rack', 2.5, -0.6, -0.4); s.put('dune_tent', 0, -1.4); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Hier lagern Essen, Öl und Eisen für Kasimir, den letzten Hauptmann von Karhaz. Er will in der Wüste eine neue Kette für die Sonne schmieden. Ohne diese Vorräte fehlt ihm die Kraft dafür.', deals: storeDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, storeDeals); },
  tick(w, i, dt) {
    const m = memo<Stores>(w, i); if (m.cut && !m.done && w.state.tick % 15 === 0) { const k = w.state.actors.find((a) => a.defId === 'chain_marshal' && !a.dead); if (k) { m.done = true; k.hp = Math.max(1, k.hp - k.stats.maxHp * CUT); tell(w, 'Kasimir ist geschwächt, weil seine Vorräte verbrannt sind.', 'good'); } }
    if (i.state !== 1) return; m.t = towerLit(w, i.x, i.z) ? m.t! + dt : Math.max(0, m.t! - dt * 0.4); i.progress = Math.min(0.99, Math.max(0.01, m.t / SCORCH)); if (m.t < SCORCH) return;
    i.state = 2; i.progress = 0; m.cut = true; fx(w, i, 'oil_flare', 'fire', 4); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 }); for (const a of w.query(i.x, i.z, 4, (b) => b.team === 'foes')) w.damage(null, a, { amount: a.stats.maxHp * 0.3, flat: true, element: 'fire', secondary: true }); storyAll(w, 'event_light_stores'); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Kasimirs Vorräte brennen!', 'epic'); });
  },
});

// ---------------------------------------------------------------- Der Kettenrest: Licht darauf halten, bis er bricht
const MELT = 7, COVER = 2.6;
interface Links { t?: number; call?: number; told?: boolean }
const chainDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'melt', label: 'Den Kettenrest mit Turmlicht brechen', tone: 'fire', desc: `Haltet das Licht ${MELT} Sekunden lang darauf. Schattlinge stellen sich davor, dann wirkt es nicht. Lohn für jeden: ${scaled(w, 3)} Eclipse-Splitter und +10 % Schaden bis Laufende.`, run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Links>(w, i), { t: 0, call: 0, told: false }); tell(w, 'Dreht das Turmlicht auf die Kette und haltet die Schattlinge davon fern!'); } },
  { id: 'splinter', label: 'Ein Stück davon abschlagen', tone: 'shadow', desc: 'Du allein, bis Laufende: +12 % Schaden, aber −10 % Höchstleben. Die Kette bleibt, wie sie ist.', run: (c) => { finish(c); runEffect(w, c.a, 'w_might', 0.12); runEffect(w, c.a, 'w_frail', 0.1); storyAll(w, 'event_light_chain'); w.toast(c.a.id, 'Das Stück ist eiskalt. Du bist stärker, aber es kostet dich Leben.', 'bad'); } },
]);
addEvent({
  id: 'light_chain', name: 'Der Kettenrest', room: 'event', weight: 2 * 9, regions: IN,
  keep: { own: { done: flag } },
  place(s, x) { const m = sunny(s, x); m.paint(2.4, GROUND.corrupted, 0.8); centerpiece(m, 'chain_pillar'); m.thing('event', 0, 0, { prompt: 'Den Kettenrest untersuchen', hold: 0.5, radius: 1.1, data: { event: 'light_chain' } }); lever(s, 2.7, 0.2, m); s.put('rubble', -1.4, -0.7); s.put('blind_mirror', 0.6, -1.1); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast dir schon ein Stück genommen.')) offer(c, { text: 'Hier steckt ein Rest der Kette, mit der Karhaz die Sonne gefangen hat. Er hält in der ganzen Wüste die Nacht fest. Starkes Licht macht ihn brüchig. Eine Kurbel steht gleich daneben.', deals: chainDeals(c), decline: 'Nichts tun' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, chainDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Links>(w, i) as Required<Links>, lit = towerLit(w, i.x, i.z), blocked = lit && w.query(i.x, i.z, COVER, (b) => b.team === 'foes').length > 0;
    if (lit && (m.call -= dt) <= 0) { m.call = 3.6; stalk(w, i, 'shadeling', Math.min(5, 1 + w.players.length), 5.5, i.roomId); } if (blocked && !m.told) { m.told = true; tell(w, 'Ein Schattling steht im Licht! Räumt die Kette frei.', 'bad'); }
    if (lit && !blocked) m.t += dt; else if (!lit) m.t = Math.max(0, m.t - dt * 0.12); i.progress = Math.min(0.99, Math.max(0.01, m.t / MELT)); if (m.t < MELT) return;
    i.state = 2; i.progress = 0; fx(w, i, 'chain_break', 'fire', 5); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 }); for (const a of w.query(i.x, i.z, 12, (b) => b.defId === 'shadeling')) w.damage(null, a, { amount: 1e6, flat: true, element: 'fire', secondary: true });
    storyAll(w, 'event_light_chain'); dropForAll(w, 'shards', 3, i.x, i.z); everyone(w, (p) => { runEffect(w, p, 'w_might', 0.1); giveXp(w, p.id, 50); w.toast(p.id, 'Der Kettenrest ist gebrochen! Du verursachst bis Laufende 10 % mehr Schaden.', 'epic'); });
  },
});

// ---------------------------------------------------------------- Nesrins alter Steg: drei Lichtzeichen zum Turm
const SIGNS = 3, MISSES = 4, FLASH = 3;
interface Pier { n?: number; miss?: number; wait?: number; open?: boolean; given?: boolean; side?: number }
const next = (w: World, i: Interactable, m: Pier) => { m.open = m.given = false; m.wait = w.rng.range(2.6, 4.2); m.side = -(m.side ?? 1); lookAway(w, i, m.side, m.wait + 0.5); };
const pierDeals = ({ w, a, i }: Ctx): Deal[] => fresh([
  { id: 'signal', label: 'Dem Turm ein Zeichen geben', tone: 'fire', desc: `Hebt die Lampe genau dann, wenn der Strahl auf den Steg fällt, ${SIGNS}-mal nacheinander. Hebt ihr sie im Dunkeln, kommen Schakale. Lohn: ein Segen und ${xpFor(w, a.id, 50)} Erfahrung für jeden.`, run: () => { i.state = 1; i.prompt = 'Lampe heben'; i.hold = 0; const m = memo<Pier>(w, i); Object.assign(m, { n: 0, miss: 0 }); next(w, i, m); tell(w, 'Wartet auf den Strahl und hebt dann sofort die Lampe!'); } },
  { id: 'glass', label: 'Die Lampe auseinanderbauen', desc: `Jeder von euch erhält ${scaled(w, 5)} Sonnenglas. Der Turm antwortet dann nicht mehr.`, run: () => { i.state = 2; i.prompt = ''; dropForAll(w, 'sunglass', 5, i.x, i.z); storyAll(w, 'event_light_pier'); tell(w, 'Ihr habt das Glas aus der Lampe genommen.', 'info'); } },
]);
addEvent({
  id: 'light_pier', name: 'Nesrins alter Steg', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* die Lichtzeichen beginnen von vorn */ },
  place(s, x) { const m = sunny(s, x); m.paint(2.2, GROUND.wood, 0.4); centerpiece(m, 'brass_lamp', 0, { scale: 1.4, light: false }); m.thing('event', 0, 0, { prompt: 'Die Lampe am Steg ansehen', hold: 0.4, radius: 0.9, data: { event: 'light_pier' } }); s.paint(1.8, GROUND.wood, 0.4); s.put('boat_wreck', 0.4, -0.6, 0.5); s.put('mooring', -1.9, 0.3); s.put('mooring', 2.3, 0.6); },
  canUse: (_w, i) => i.state < 2,
  use(w, i, a) {
    if (i.state === 0) { const c = { w, a, i }; return offer(c, { text: 'Früher war hier ein See, und Nesrin, die Lichtwärterin, hat an diesem Steg Boote empfangen. Wer ankam, hob dreimal die Lampe, sobald ihr Licht vorbeikam. Dann wusste sie: Das sind Freunde.', deals: pierDeals(c), decline: 'Weitergehen' }); }
    const m = memo<Pier>(w, i); if (m.given) return; fx(w, i, 'bowl_lit', 'fire', 2); if (isLit(w, i.x, i.z)) { m.given = true; m.n!++; fx(w, i, 'rune_on', 'fire', 1.6); if (m.n! < SIGNS) tell(w, `Der Turm hat euch gesehen. Noch ${SIGNS - m.n! === 1 ? 'ein Zeichen' : `${SIGNS - m.n!} Zeichen`}!`, 'good'); return; }
    if ((w.mem.pierEarly ?? -9) > w.state.time - 2) return; w.mem.pierEarly = w.state.time; tell(w, 'Zu früh! Im Dunkeln lockt die Lampe nur Schakale an.', 'bad'); stalk(w, i, 'sand_jackal', Math.min(4, 1 + Math.ceil(w.players.length / 2)), 7, i.roomId);
  },
  choose(w, pid, option, i) { settle(w, pid, option, i, pierDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Pier>(w, i) as Required<Pier>; i.progress = 0;
    if (m.n >= SIGNS) { i.state = 2; i.prompt = ''; lampLight(w, i, 4.5); storyAll(w, 'event_light_pier'); fx(w, i, 'vigil_done', 'fire', 5); everyone(w, (p) => { giveXp(w, p.id, 50); w.toast(p.id, 'Der Turm blinkt dreimal zurück. Jemand hat euch gesehen!', 'epic'); blessing(w, p, { title: 'Gruß vom Leuchtturm' }); }); return; }
    const lit = isLit(w, i.x, i.z); if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) aimBeam(w, i.x, i.z, { hold: FLASH }); return; }
    if (lit) { m.open = true; if (m.given) next(w, i, m); return; } if (!m.open) { if ((m.wait -= dt) < -6) aimBeam(w, i.x, i.z, { hold: FLASH }), m.wait = 0; return; }
    if (!m.given && ++m.miss >= MISSES) { i.state = 0; i.prompt = 'Die Lampe am Steg ansehen'; i.hold = 0.4; tell(w, 'Der Turm hat keine Antwort bekommen und schaut weg. Versucht es noch einmal.', 'bad'); return; } if (!m.given) tell(w, 'Verpasst! Der Strahl kommt gleich noch einmal.', 'info'); next(w, i, m);
  },
});
