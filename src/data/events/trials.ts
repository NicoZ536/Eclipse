/** Prüfungen mit Klingen: Blutaltar, Käfig, Spiegel und Riss. */
import type { EliteModId } from '../../contracts/ids';
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist } from '../../core/math';
import { dropForAll, eliteMods, giveXp, healOrb, openChest, roomById, runEffect, spawnChest, startFight, startTrial, storyAll } from '../../sim/world/api';
import { addEvent } from '../../sim/world/events/registry';
import { bleed, blessing, centerpiece, depthOf, everyone, foesLeft, fx, lacks, memo, offer, payRes, price, settle, stalk, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Blutaltar: nach jeder Runde nehmen oder weiter wagen
const BLOOD = 0.12, ROUNDS = 3;
const PRIZE = ['', 'gewöhnliche Truhe', 'kostbare Truhe und ein Segen für jeden', 'prächtige Truhe und ein Segen mit einem Rang mehr für jeden'];
const round = (i: Interactable) => (i.data.round ?? 0) as number;
function bloodRound(w: World, i: Interactable, by: number) {
  const n = round(i) + 1; i.state = 1; i.prompt = ''; fx(w, i, 'blood_rite', 'shadow', 6); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 });
  startTrial(w, i.roomId, { waves: 2, strength: 0.6 + n * 0.2, elites: n - 1, onDone: () => {
    i.data.round = n; healOrb(w, i.x, i.z, 0.12); if (n >= ROUNDS) return bloodPrize(w, i);
    i.prompt = 'Blutlohn fordern'; const a = w.actor(by), p = w.isAlive(a) ? a : w.players.find((o) => w.isAlive(o)); if (p) askBlood({ w, a: p, i });
  } });
}
function bloodPrize(w: World, i: Interactable) {
  const n = round(i); i.state = 2; const r = roomById(w, i.roomId); spawnChest(w, i.roomId, i.x + ((r?.x ?? i.x) - i.x) * 0.45, i.z + ((r?.z ?? i.z) - i.z) * 0.45, n); fx(w, i, 'blood_rite', 'shadow', 4); storyAll(w, 'event_blood_altar');
  everyone(w, (p) => { giveXp(w, p.id, 30 * n); if (n > 1) blessing(w, p, { extra: n > 2 ? 1 : 0, title: 'Der Altar ist satt' }); });
}
const bloodDeals = ({ i }: Ctx): Deal[] => round(i) === 0 ? [
  { id: 'begin', label: 'Blut geben', tone: 'bad', desc: `Preis: ${BLOOD * 100} % deines Lebens. Der Raum schließt sich, zwei Wellen kommen. Danach: ${PRIZE[1]}, oder ihr wagt mehr.`, block: lacks.blood(BLOOD), run: ({ w, a, i }) => { bleed(w, a, BLOOD); bloodRound(w, i, a.id); } },
] : [
  { id: 'take', label: 'Den Lohn nehmen', tone: 'good', desc: `Ihr erhaltet: ${PRIZE[round(i)]}. Der Altar erlischt.`, run: ({ w, i }) => bloodPrize(w, i) },
  { id: 'more', label: 'Weiter bluten', tone: 'bad', desc: `Zwei stärkere Wellen mit ${round(i)} Elite${round(i) > 1 ? 'n' : ''}. Danach stattdessen: ${PRIZE[round(i) + 1]}.`, run: ({ w, a, i }) => bloodRound(w, i, a.id) },
];
const askBlood = (c: Ctx) => offer(c, { text: round(c.i) === 0 ? 'Die Rinne im Stein ist sauber geleckt. Etwas darunter hat lange gewartet. Es fragt nicht, wer ihr seid. Es fragt, wie viel.' : 'Der Stein trinkt und wird warm. „Mehr“, sagt er. Oder war das eure Stimme?', deals: bloodDeals(c), decline: round(c.i) === 0 ? 'Den Altar meiden' : 'Bedenken' });
addEvent({
  id: 'blood_altar', name: 'Die Blutprüfung', room: 'event', weight: 3, lock: true,
  place(s) { s.paint(3, GROUND.corrupted, 0.8); s.thing('blood_altar', 0, 0, { prompt: 'Blutaltar berühren', hold: 0.6, radius: 1, data: { event: 'blood_altar', round: 0 } }); s.put('skull_pile', -1.9, -0.5); s.put('skull_pile', 2, -0.7); s.put('candles', -1.2, 0.8); s.put('candles', 1.2, 0.8); s.put('banner_torn', 0, -2.2); },
  use(w, i, a) { askBlood({ w, a, i }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, bloodDeals); },
});

// ---------------------------------------------------------------- Der Bote im Käfig
function freed(w: World, i: Interactable, fought: boolean) {
  i.state = 2; fx(w, i, 'soul_release', 'spirit', 3); storyAll(w, 'event_caged_messenger');
  const hidden = w.map.rooms.filter((r) => r.type === 'secret' && !w.state.run.discovered.includes(r.id)); for (const r of hidden) w.state.run.discovered.push(r.id);
  everyone(w, (p) => { p.potions++; giveXp(w, p.id, fought ? 60 : 30); w.toast(p.id, hidden.length ? '„Es gibt eine Tür, die keine ist. Ich zeichne sie euch ein.“ (+1 Trank)' : '„Mehr als das habe ich nicht.“ (+1 Trank, +2 Splitter)', 'good'); });
  if (!hidden.length) dropForAll(w, 'shards', 2, i.x, i.z); if (fought) { const r = roomById(w, i.roomId)!; spawnChest(w, i.roomId, r.x, r.z, 2); }
}
const cageDeals = ({ w }: Ctx): Deal[] => [
  { id: 'break', label: 'Den Käfig aufbrechen', tone: 'physical', desc: 'Der Lärm ruft die Wärter: zwei Wellen, der Raum schließt sich. Danach zeigt der Bote verborgene Räume; ein Trank für jeden und eine kostbare Truhe.', run: ({ i }) => { i.state = 1; i.prompt = ''; startTrial(w, i.roomId, { waves: 2, strength: 0.75, elites: depthOf(w, i) > 0.5 ? 1 : 0, onDone: () => freed(w, i, true) }); } },
  { id: 'bribe', label: 'Das Schloss bestechen', desc: `Preis: ${price(w, 70)} Gold. Kein Kampf, keine Truhe. Der Bote zeigt verborgene Räume; ein Trank für jeden.`, block: lacks.gold(price(w, 70)), run: ({ a, i }) => { payRes(w, a, 'gold', price(w, 70)); freed(w, i, false); } },
];
addEvent({
  id: 'caged_messenger', name: 'Der Bote im Käfig', room: 'event', weight: 2.5, lock: true,
  place(s) { s.paint(2.8, GROUND.dirt, 1); centerpiece(s, 'cage'); s.thing('lost_soul', 0, 0, { prompt: 'Mit dem Gefangenen reden', radius: 1, data: { event: 'caged_messenger' } }); s.put('cage', -2.4, -1.4, 0.4); s.put('torch', 1.9, -0.2); s.put('bones', 1.2, 0.9); s.put('weapon_rack', 2.6, -1.7, -0.4); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { speaker: 'Gefangener Bote', text: '„Ich trug Feldpost für zwei Geschwister. Die Post gibt es nicht mehr, die Geschwister auch nicht, nur mich haben sie vergessen. Das Schloss ist käuflich. Die Wärter hören auf Lärm.“', deals: cageDeals(c), decline: 'Ihn sitzen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, cageDeals); },
});

// ---------------------------------------------------------------- Der leere Spiegel: ein Duell mit sich selbst
function duel(w: World, i: Interactable) {
  i.state = 1; i.prompt = ''; const names = w.players.map((p) => p.name), mods = (): EliteModId[] => eliteMods(w, depthOf(w, i)).slice(0, 2);
  const f = startFight(w, i.roomId, { kind: 'trial', lock: true, waves: [names.map(() => ({ id: 'shadow_hunter' as const, elite: mods() }))], onDone: () => {
    i.state = 2; fx(w, i, 'mirror_break', 'shadow', 4); storyAll(w, 'event_empty_mirror'); const r = roomById(w, i.roomId)!; spawnChest(w, i.roomId, r.x, r.z, 2);
    everyone(w, (p) => { runEffect(w, p, 'w_might', 0.1); giveXp(w, p.id, 60); w.toast(p.id, 'Der Spiegel zeigt noch immer nichts. Aber er verneigt sich. +10 % Schaden.', 'epic'); });
  } });
  f.ids.forEach((id, k) => { const e = w.actor(id); if (e) { e.name = `Schatten von ${names[k]}`; w.emit({ type: 'bark', actorId: id, text: k ? 'Ich war zuerst hier.' : 'Endlich. Ein Umriss, der passt.' }); } });
}
const mirrorDeals = ({ w }: Ctx): Deal[] => [
  { id: 'face', label: 'Hineinsehen', tone: 'shadow', desc: `${w.players.length > 1 ? 'Zwei Schatten treten heraus' : 'Ein Schatten tritt heraus'}: Elite, Raum verschlossen. Sieg: +10 % Schaden für jeden bis Laufende und eine kostbare Truhe.`, run: ({ i }) => duel(w, i) },
  { id: 'smash', label: 'Den Spiegel zerschlagen', tone: 'bad', desc: 'Jeder erhält 3 Eclipse-Splitter. Du erleidest bis Laufende 8 % mehr Schaden. Kein Kampf.', run: ({ a, i }) => { i.state = 2; dropForAll(w, 'shards', 3, i.x, i.z); runEffect(w, a, 'w_brittle', 0.08); fx(w, i, 'mirror_break', 'shadow', 3); w.toast(a.id, 'Sieben Jahre Pech. Ihr habt sie ohnehin nicht.', 'info'); } },
];
addEvent({
  id: 'empty_mirror', name: 'Der leere Spiegel', room: 'event', weight: 2.5, lock: true,
  place(s) { s.paint(3, GROUND.tile, 0.4); centerpiece(s, 'monolith', 0, { variant: 1 }); s.thing('event', 0, 0, { prompt: 'In den Spiegel sehen', hold: 0.5, radius: 1.2, data: { event: 'empty_mirror' } }); s.put('candles', -1.6, 0.9); s.put('candles', 1.6, 0.9); s.put('crystal_violet', -2.3, -0.8); s.put('crystal_violet', 2.3, -0.8); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Schwarzes Glas, spiegelblank. Es zeigt den Raum, die Kerzen, den Staub. Euch zeigt es nicht. Dann bewegt sich darin etwas, das eure Haltung trägt.', deals: mirrorDeals(c), decline: 'Den Blick abwenden' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, mirrorDeals); },
});

// ---------------------------------------------------------------- Der offene Riss: halten, während Schattlinge kommen
const RIFT_HOLD = 14, RIFT_CAP = 7;
interface Rift { p?: number; next?: number; foes?: number[]; hp?: Record<number, number>; idle?: number; /** Sperrzeit nach einem Treffer */ hurt?: number }
addEvent({
  id: 'open_rift', name: 'Der offene Riss', room: 'event', weight: 3, regions: ['valtheris', 'sanctum', 'ashlands', 'citadel'],
  place(s) { s.paint(3.2, GROUND.corrupted, 1); centerpiece(s, 'rift'); s.thing('event', 0, 0, { prompt: `Riss schließen`, hold: RIFT_HOLD, radius: 1, data: { event: 'open_rift' } }); s.put('rune_stone', -2.2, -0.8, 0.4); s.put('rune_stone', 2.2, -0.8, -0.4); s.put('eclipse_shard', 0.4, -2.3, 0, { scale: 0.8 }); s.put('bones', -1.4, 1.3); },
  /** Der Halt ist geschafft. */
  use(w, i) {
    i.state = 2; const m = memo<Rift>(w, i); for (const id of foesLeft(w, m.foes ?? [])) w.damage(null, w.actor(id)!, { amount: 1e6, flat: true, element: 'arcane', secondary: true });
    fx(w, i, 'rift_close', 'arcane', 6); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.7 }); storyAll(w, 'event_rift_closed'); openChest(w, 2, i.x, i.z); healOrb(w, i.x, i.z, 0.2);
    everyone(w, (p) => { giveXp(w, p.id, 70); w.toast(p.id, 'Der Riss schließt sich. Kurz war dahinter Tag.', 'epic'); });
  },
  /** Fortschritt bleibt beim Loslassen erhalten und sinkt nur langsam; Treffer werfen ihn zurück. Zu zweit geht es doppelt so schnell. */
  tick(w, i, dt) {
    if (i.state === 2) return; const m = memo<Rift>(w, i);
    if (i.state === 0) { if (i.progress <= 0) return; i.state = 1; Object.assign(m, { p: 0, next: 1.2, foes: [], hp: {}, idle: 0, hurt: 0 }); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); for (const p of w.players) w.toast(p.id, 'Der Riss wehrt sich. Haltet ihn, beide Hände, abwechselnd oder zusammen!', 'info'); }
    const close = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < 12), held = i.progress > m.p!;
    m.p = held ? i.progress : Math.max(0, m.p! - dt * 0.02);
    m.hurt = m.hurt! - dt;
    for (const p of w.players) { const was = m.hp![p.id] ?? p.hp; if (p.hp < was - 0.5 && m.hurt <= 0 && dist(p.x, p.z, i.x, i.z) < 3) { m.p = Math.max(0, m.p - 0.015); m.hurt = 0.5; } m.hp![p.id] = p.hp; }
    i.progress = m.p; m.idle = close.length ? 0 : m.idle! + dt;
    if (m.idle > 6) { i.state = 0; i.progress = 0; for (const id of foesLeft(w, m.foes!)) w.damage(null, w.actor(id)!, { amount: 1e6, flat: true, element: 'arcane', secondary: true }); for (const p of w.players) w.toast(p.id, 'Der Riss klafft wieder auf.', 'bad'); return; }
    if ((m.next! -= dt) > 0 || !close.length) return; m.next = w.players.length > 1 ? 2.6 : 3.6; m.foes = foesLeft(w, m.foes!);
    if (m.foes.length < RIFT_CAP) m.foes.push(...stalk(w, i, 'shadeling', w.players.length > 1 ? 3 : 2, 6.5, i.roomId));
  },
});
