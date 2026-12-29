/** Prüfungen mit Klingen: Blutaltar, Käfig, Spiegel und Riss. */
import { whenTogether } from '../../sim/world/together';
import type { EliteModId } from '../../contracts/ids';
import { GROUND } from '../../contracts/ids';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist } from '../../core/math';
import { dropForAll, eliteMods, giveXp, xpFor, healOrb, openChest, roomById, runEffect, spawnChest, startFight, startTrial, storyAll } from '../../sim/world/api';
import { int, num } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { isGroup } from '../../sim/party';
import { EASED, banish, bleed, blessing, centerpiece, depthOf, everyone, foesLeft, fx, lacks, memo, offer, payRes, price, scaled, settle, stalk, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Blutaltar: nach jeder Runde nehmen oder weiter wagen
const BLOOD = 0.12, ROUNDS = 3, REWARD = 'Lohn holen oder weiterkämpfen';
const PRIZE = ['', 'gewöhnliche Truhe', 'kostbare Truhe und ein Segen für jeden', 'prächtige Truhe und ein Segen mit einem Rang mehr für jeden'], PRIZE_XP = [0, 60, 80, 100];
const prizeText = (w: World, a: Actor, n: number) => `${PRIZE[n]}, dazu ${xpFor(w, a.id, PRIZE_XP[n]!)} Erfahrung`;
const round = (i: Interactable) => (i.data.round ?? 0) as number;
function bloodRound(w: World, i: Interactable, by: number) {
  const n = round(i) + 1; i.state = 1; i.prompt = ''; fx(w, i, 'blood_rite', 'shadow', 6); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 });
  startTrial(w, i.roomId, { waves: 2, strength: 0.6 + n * 0.2, elites: n - 1, onDone: () => {
    i.data.round = n; healOrb(w, i.x, i.z, 0.12); if (n >= ROUNDS) return bloodPrize(w, i);
    i.prompt = REWARD; const a = w.actor(by), p = w.isAlive(a) ? a : w.players.find((o) => w.isAlive(o)); if (p) askBlood({ w, a: p, i });
  } });
}
function bloodPrize(w: World, i: Interactable) {
  const n = round(i); i.state = 2; const r = roomById(w, i.roomId); spawnChest(w, i.roomId, i.x + ((r?.x ?? i.x) - i.x) * 0.45, i.z + ((r?.z ?? i.z) - i.z) * 0.45, n); fx(w, i, 'blood_rite', 'shadow', 4); storyAll(w, 'event_blood_altar');
  everyone(w, (p) => { giveXp(w, p.id, PRIZE_XP[n]!); if (n > 1) blessing(w, p, { extra: n > 2 ? 1 : 0, title: 'Lohn des Blutaltars' }); });
}
/** Die Runde steckt in der Kennung: Ein Dialog aus einer früheren Runde gilt nicht mehr. */
const bloodDeals = ({ w, a, i }: Ctx): Deal[] => round(i) === 0 ? [
  { id: 'begin', label: 'Blut geben', tone: 'bad', desc: `Preis: ${BLOOD * 100} % deines Höchstlebens. Der Raum wird verschlossen, und zwei Wellen greifen an. Danach: ${prizeText(w, a, 1)}, oder ihr kämpft weiter.`, block: lacks.blood(BLOOD), run: ({ w, a, i }) => { bleed(w, a, BLOOD); bloodRound(w, i, a.id); } },
] : [
  { id: `take${round(i)}`, label: 'Den Lohn nehmen', tone: 'good', desc: `Ihr erhaltet: ${prizeText(w, a, round(i))}. Der Altar erlischt.`, run: ({ w, i }) => bloodPrize(w, i) },
  { id: `more${round(i)}`, label: 'Weiterkämpfen', tone: 'bad', desc: `Zwei stärkere Wellen mit ${round(i)} Elite${round(i) > 1 ? 'n' : ''}. Danach stattdessen: ${prizeText(w, a, round(i) + 1)}.`, run: ({ w, a, i }) => bloodRound(w, i, a.id) },
];
const askBlood = (c: Ctx) => offer(c, { text: round(c.i) === 0 ? 'Dieser Altar verlangt Blut. Gebt ihr ihm etwas von eurem Leben, greifen Gegner an, und danach bekommt ihr einen Lohn. Kämpft ihr weiter, wird der Lohn größer.' : 'Diese Runde habt ihr gewonnen! Nehmt ihr jetzt euren Lohn, oder kämpft ihr um einen größeren?', deals: bloodDeals(c), decline: round(c.i) === 0 ? 'Den Altar meiden' : 'Abwarten' });
addEvent({
  keep: { data: { round: int(1, ROUNDS - 1) }, live(w, i) { if (!round(i) || !w.state.run.cleared.includes(i.roomId)) return false; i.prompt = REWARD; return true; } },
  id: 'blood_altar', name: 'Die Blutprüfung', room: 'event', weight: 3, lock: true,
  place(s) { s.paint(3, GROUND.corrupted, 0.8); s.thing('blood_altar', 0, 0, { prompt: 'Blutaltar berühren', hold: 0.6, radius: 1, data: { event: 'blood_altar', round: 0 } }); s.put('skull_pile', -1.9, -0.5); s.put('skull_pile', 2, -0.7); s.put('candles', -1.2, 0.8); s.put('candles', 1.2, 0.8); s.put('banner_torn', 0, -2.2); },
  use(w, i, a) { askBlood({ w, a, i }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, bloodDeals); },
});

// ---------------------------------------------------------------- Der Bote im Käfig
function freed(w: World, i: Interactable, fought: boolean) {
  i.state = 2; fx(w, i, 'soul_release', 'spirit', 3); storyAll(w, 'event_caged_messenger');
  const hidden = w.map.rooms.filter((r) => r.type === 'secret' && !w.state.run.discovered.includes(r.id)); for (const r of hidden) w.state.run.discovered.push(r.id);
  everyone(w, (p) => { p.potions++; giveXp(w, p.id, fought ? 60 : 30); w.toast(p.id, hidden.length ? 'Der Bote sagt: „Danke! Ich zeichne euch alle geheimen Räume auf der Karte ein.“ (+1 Trank)' : `Der Bote sagt: „Danke! Mehr habe ich leider nicht.“ (+1 Trank, +${scaled(w, 2)} Splitter)`, 'good'); });
  if (!hidden.length) dropForAll(w, 'shards', 2, i.x, i.z); if (fought) { const r = roomById(w, i.roomId)!; spawnChest(w, i.roomId, r.x, r.z, 2); }
}
/** Tief im Gebiet führt eine Elite die Wärter an. */
const wardens = (w: World, i: Interactable) => (depthOf(w, i) > 0.5 ? 1 : 0);
const cageDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'break', label: 'Den Käfig aufbrechen', tone: 'physical', desc: `Der Lärm lockt die Wärter an: zwei Wellen${wardens(w, i) ? ', die zweite mit einer Elite' : ''}. Der Raum wird verschlossen. Danach zeigt euch der Bote die geheimen Räume. Dazu gibt es einen Trank für jeden und eine kostbare Truhe.`, run: () => { i.state = 1; i.prompt = ''; startTrial(w, i.roomId, { waves: 2, strength: 0.75, elites: wardens(w, i), onDone: () => freed(w, i, true) }); } },
  { id: 'bribe', label: 'Das Schloss mit Gold öffnen', desc: `Preis: ${price(w, 70)} Gold. Kein Kampf, aber auch keine Truhe. Der Bote zeigt euch die geheimen Räume, und jeder bekommt einen Trank.`, block: lacks.gold(price(w, 70)), run: ({ a }) => { payRes(w, a, 'gold', price(w, 70)); freed(w, i, false); } },
];
addEvent({
  id: 'caged_messenger', name: 'Der Bote im Käfig', room: 'event', weight: 2.5, lock: true,
  place(s) { s.paint(2.8, GROUND.dirt, 1); centerpiece(s, 'cage'); s.thing('lost_soul', 0, 0, { prompt: 'Mit dem Gefangenen reden', radius: 1, data: { event: 'caged_messenger' } }); s.put('cage', -2.4, -1.4, 0.4); s.put('torch', 1.9, -0.2); s.put('bones', 1.2, 0.9); s.put('weapon_rack', 2.6, -1.7, -0.4); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { speaker: 'Gefangener Bote', who: 'lost_soul', tone: 'sad', text: 'Bitte lasst mich raus! Ich bin Bote und kenne hier jedes Versteck. Das Zauberschloss geht mit Gold leise auf. Ihr könnt es auch aufbrechen, aber das hören die Wärter.', deals: cageDeals(c), decline: 'Nicht helfen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, cageDeals); },
});

// ---------------------------------------------------------------- Der schwarze Spiegel: ein Duell mit sich selbst
const SHADOW_LIFE = 3, SHADOW_LIFE_GROUP = 2.5;
const lifeOf = (w: World) => (isGroup(w) ? SHADOW_LIFE_GROUP : SHADOW_LIFE);
function duel(w: World, i: Interactable) {
  i.state = 1; i.prompt = ''; const names = w.players.map((p) => p.name), mods = (): EliteModId[] => eliteMods(w, depthOf(w, i)).slice(0, 2);
  whenTogether(w, `r${i.roomId}`, roomById(w, i.roomId)!, () => { startFight(w, i.roomId, { kind: 'trial', lock: true, waves: [names.map((_, k) => ({ id: 'shadow_hunter' as const, elite: k < 2 ? mods() : undefined }))], onSpawn: (_w, e, k) => { e.name = `Schatten von ${names[k]}`; e.hp = e.stats.maxHp *= lifeOf(w); w.emit({ type: 'bark', actorId: e.id, text: k ? 'Und ich bin auch stärker als du!' : 'Ich sehe aus wie du, aber ich bin stärker!', tone: 'threat' }); }, onDone: () => {
    i.state = 2; fx(w, i, 'mirror_break', 'shadow', 4); storyAll(w, 'event_empty_mirror'); const r = roomById(w, i.roomId)!; spawnChest(w, i.roomId, r.x, r.z, 2);
    everyone(w, (p) => { runEffect(w, p, 'w_might', 0.1); giveXp(w, p.id, 60); w.toast(p.id, 'Der Schatten ist besiegt! Du verursachst bis Laufende 10 % mehr Schaden.', 'epic'); });
  } }); });
}
const SHADOWS = ['Ein Schatten tritt heraus: Elite mit dreifachem Leben', 'Zwei Schatten treten heraus: Elite mit dreifachem Leben', 'Drei Schatten treten heraus, zwei davon Elite, alle mit zweieinhalbfachem Leben', 'Vier Schatten treten heraus, zwei davon Elite, alle mit zweieinhalbfachem Leben'];
const mirrorDeals = ({ w }: Ctx): Deal[] => [
  { id: 'face', label: 'Gegen den Schatten kämpfen', tone: 'shadow', desc: `${SHADOWS[Math.min(4, w.players.length) - 1] ?? SHADOWS[0]}. Der Raum wird verschlossen. Sieg: +10 % Schaden für jeden bis Laufende und eine kostbare Truhe.`, run: ({ i }) => duel(w, i) },
  { id: 'smash', label: 'Den Spiegel zerschlagen', tone: 'bad', desc: `Jeder erhält ${scaled(w, 3)} Eclipse-Splitter. Du erleidest bis Laufende 8 % mehr Schaden ${EASED}. Kein Kampf.`, run: ({ a, i }) => { i.state = 2; dropForAll(w, 'shards', 3, i.x, i.z); runEffect(w, a, 'w_brittle', 0.08); fx(w, i, 'mirror_break', 'shadow', 3); w.toast(a.id, 'Der Spiegel ist kaputt. Zwischen den Scherben liegen Eclipse-Splitter.', 'info'); } },
];
addEvent({
  id: 'empty_mirror', name: 'Der schwarze Spiegel', room: 'event', weight: 2.5, lock: true,
  place(s) { s.paint(3, GROUND.tile, 0.4); centerpiece(s, 'monolith', 0, { variant: 1 }); s.thing('event', 0, 0, { prompt: 'In den Spiegel sehen', hold: 0.5, radius: 1.2, data: { event: 'empty_mirror' } }); s.put('candles', -1.6, 0.9); s.put('candles', 1.6, 0.9); s.put('obsidian', -2.3, -0.8); s.put('obsidian', 2.3, -0.9, 0.7, { scale: 0.75 }); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'In diesem schwarzen Spiegel lebt ein Schatten, der genauso aussieht wie ihr. Wenn ihr wollt, kommt er heraus und kämpft gegen euch. Ihr könnt den Spiegel aber auch einfach zerschlagen.', deals: mirrorDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, mirrorDeals); },
});

// ---------------------------------------------------------------- Der offene Riss: halten, während Schattlinge kommen
const RIFT_HOLD = 14, RIFT_CAP = 7;
/** Schattlinge je Welle und Vorrat des Risses, nach Zahl der Spieler */
const RIFT_WAVE = [2, 3, 4, 4], RIFT_SUPPLY = [24, 36, 47, 58];
interface Rift { p?: number; next?: number; foes?: number[]; hp?: Record<number, number>; idle?: number; /** Sperrzeit nach einem Treffer */ hurt?: number; /** bisher gerufen, bleibt über Neustarts erhalten */ called?: number }
addEvent({
  keep: { all: { p: num(0, 1), next: num(-60, 10), called: int(0, 99) }, live(_w, i, m) { Object.assign(m, { p: m.p ?? 0, next: Math.max(1.2, m.next ?? 0), foes: [], hp: {}, idle: 0, hurt: 0 }); i.progress = m.p; return true; } },
  id: 'open_rift', name: 'Der offene Riss', room: 'event', weight: 3, regions: ['valtheris', 'sanctum', 'ashlands', 'citadel'],
  place(s) { s.paint(3.2, GROUND.corrupted, 1); centerpiece(s, 'rift'); s.thing('event', 0, 0, { prompt: 'Riss zuhalten (lockt Schattlinge)', hold: RIFT_HOLD, radius: 1, data: { event: 'open_rift' } }); s.put('rune_stone', -2.2, -0.8, 0.4); s.put('rune_stone', 2.2, -0.8, -0.4); s.put('eclipse_shard', 0.4, -2.3, 0, { scale: 0.8 }); s.put('bones', -1.4, 1.3); },
  /** Der Halt ist geschafft. */
  use(w, i) {
    i.state = 2; banish(w, memo<Rift>(w, i).foes ?? [], 'arcane');
    fx(w, i, 'rift_close', 'arcane', 6); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.7 }); storyAll(w, 'event_rift_closed'); openChest(w, 2, i.x, i.z); healOrb(w, i.x, i.z, 0.2);
    everyone(w, (p) => { giveXp(w, p.id, 70); w.toast(p.id, 'Der Riss ist geschlossen! Eine kostbare Belohnung liegt am Boden.', 'epic'); });
  },
  /** Fortschritt bleibt beim Loslassen erhalten und sinkt nur langsam; Treffer werfen ihn zurück. Gemeinsam geht es doppelt so schnell; ab dem dritten Helden kein weiterer Gewinn. */
  tick(w, i, dt) {
    if (i.state === 2) return; const m = memo<Rift>(w, i);
    if (i.state === 0) { if (i.progress <= 0) return; i.state = 1; Object.assign(m, { p: 0, next: 1.2, foes: [], hp: {}, idle: 0, hurt: 0 }); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); for (const p of w.players) w.toast(p.id, 'Der Riss wehrt sich! Haltet ihn zu, abwechselnd oder gemeinsam!', 'info'); }
    const close = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < 12), held = i.progress > m.p!;
    m.p = held ? i.progress : Math.max(0, m.p! - dt * 0.02);
    m.hurt = m.hurt! - dt;
    for (const p of w.players) { const was = m.hp![p.id] ?? p.hp; if (p.hp < was - 0.5 && m.hurt <= 0 && dist(p.x, p.z, i.x, i.z) < 3) { m.p = Math.max(0, m.p - 0.015); m.hurt = 0.5; } m.hp![p.id] = p.hp; }
    i.progress = m.p; m.idle = close.length ? 0 : m.idle! + dt;
    if (m.idle > 6) { i.state = 0; i.progress = 0; banish(w, m.foes!, 'arcane'); for (const p of w.players) w.toast(p.id, 'Ihr wart zu weit weg. Der Riss ist wieder offen.', 'bad'); return; }
    if ((m.next! -= dt) > 0 || !close.length) return; m.next = w.players.length > 1 ? 2.6 : 3.6; m.foes = foesLeft(w, m.foes!);
    const k = Math.min(4, Math.max(1, w.players.length)) - 1, n = Math.min(RIFT_WAVE[k]!, RIFT_SUPPLY[k]! - (m.called ?? 0)); if (n <= 0 || m.foes.length >= RIFT_CAP) return;
    const came = stalk(w, i, 'shadeling', n, 6.5, i.roomId); m.called = (m.called ?? 0) + came.length; m.foes.push(...came);
  },
});
