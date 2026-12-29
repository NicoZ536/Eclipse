/** Ereignisse der Frostkrone. Jedes spielt mit Feuer, Kälte oder dem Warten auf den Schlitten. */
import { exact } from '../../core/exact';
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import { TAU, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { compose, dropForAll, giveXp, xpFor, healOrb, runEffect, spawnChest, startFight, storyAll, waveBudget } from '../../sim/world/api';
import { FAST, WARMTH, addCold, setBowl, warmUp } from '../../sim/world/cold';
import { roomById } from '../../sim/world/encounters';
import { flag, int, num } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import type { Stage } from '../../sim/world/gen/stage';
import { blessing, centerpiece, depthOf, everyone, finish, foesLeft, fx, lacks, memo, offer, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

const IN: ['frostcrown'] = ['frostcrown'];
/** Feuerschalen, die zu diesem Ereignis gehören */
const own = (w: World, i: Interactable) => w.state.interactables.filter((o) => o.kind === 'firebowl' && o.data.of === i.data.event && o.roomId === i.roomId);
const bowl = (s: Stage, of: string, x: number, z: number) => s.thing('firebowl', x, z, { prompt: 'Feuer entzünden', hold: 1, radius: 0.9, data: { of } });

// ---------------------------------------------------------------- Der gedeckte Tisch
const tableDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'light', label: 'Die Kerzen anzünden', tone: 'fire', desc: 'Preis: 1 Trank. Dafür: ein Segen für jeden von euch, und allen wird warm. Der Tisch bleibt, wie er ist.', block: lacks.potion, run: ({ a }) => { a.potions--; i.state = 2; fx(w, i, 'bowl_lit', 'fire', WARMTH); storyAll(w, 'event_frost_table'); everyone(w, (p) => { if (w.isAlive(p)) warmUp(w, p); blessing(w, p, { title: 'Ein Platz am Tisch', text: 'Jemand hat für euch mitgedeckt.' }); }); } },
  { id: 'eat', label: 'Sich hinsetzen und essen', tone: 'good', desc: 'Du allein: Du wirst voll geheilt und erhältst +8 % Höchstleben bis Laufende. Dabei wird dir eiskalt.', run: (c) => { finish(c); runEffect(w, c.a, 'w_vigor', 0.08); w.heal(null, c.a, c.a.stats.maxHp); w.clearStatus(c.a, 'warm'); addCold(w, c.a, 100); storyAll(w, 'event_frost_table'); w.toast(c.a.id, 'Der Bratapfel ist innen noch gefroren. Er schmeckt trotzdem.', 'good'); } },
  { id: 'silver', label: 'Das Silber einstecken', tone: 'bad', desc: `Jeder von euch: ${scaled(w, 9)} Wintersilber. Zwei Zinnenwachen haben etwas dagegen.`, run: () => { i.state = 2; dropForAll(w, 'wintersilver', 9, i.x, i.z); stalk(w, i, 'crown_archer', 2, 7, i.roomId); storyAll(w, 'event_frost_table'); for (const p of w.players) w.toast(p.id, '„Finger weg! Das ist für den Schlitten!“', 'bad'); } },
];
addEvent({
  id: 'frost_table', name: 'Der gedeckte Tisch', room: 'event', weight: 5, regions: IN, keep: { own: { done: flag } },
  place(s) { s.paint(3, GROUND.tile, 0.5); centerpiece(s, 'table'); s.thing('event', 0, 0, { prompt: 'An den Tisch treten', hold: 0.5, radius: 1.1, data: { event: 'frost_table' } }); s.put('candles', -1.6, 0.2); s.put('candles', 1.6, 0.2); s.put('firewood', -2.6, -1.5); s.put('statue', 0, -2.4); s.put('snow_drift', 2.4, -1.4); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon gegessen.')) offer(c, { text: 'Vor hundert Jahren wurde dieser Tisch für Linn gedeckt, die Tochter von Karhaz. Sie ist nie angekommen. Suppe, Milchbrot und Bratäpfel stehen noch da, alles ist gefroren.', deals: tableDeals(c), decline: 'Nichts anfassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, tableDeals); },
});

// ---------------------------------------------------------------- Im Eis: Das Feuer muss brennen, bis der Mann frei ist
const MELT = 24;
interface Thaw { heat?: number; wave?: number; foes?: number[] }
const thawDeals = ({ w, a, i }: Ctx): Deal[] => [{ id: 'thaw', label: 'Das Feuer bewachen', tone: 'fire', desc: `Haltet die Schale ${MELT} Sekunden lang am Brennen. Gegner kommen und wollen sie löschen. Geht sie aus, zündet sie wieder an. Dafür: ein Segen, ${xpFor(w, a.id, 60)} Erfahrung und 1 Trank für jeden.`, block: () => (i.state === 0 ? null : 'das Eis taut schon'), run: () => {
  i.state = 1; i.prompt = ''; Object.assign(memo<Thaw>(w, i), { heat: 0, wave: 0, foes: [] }); for (const b of own(w, i)) setBowl(w, b, true); for (const p of w.players) w.toast(p.id, 'Lasst das Feuer nicht ausgehen!', 'info');
} }];
addEvent({
  id: 'frost_prisoner', name: 'Im Eis', room: 'event', weight: 5, regions: IN,
  keep: { all: { heat: num(0, MELT), wave: int(0, 3) }, live(_w, i, m) { i.prompt = ''; m.heat ??= 0; m.wave ??= 0; m.foes = []; i.progress = m.heat / MELT; return true; } },
  place(s) { s.paint(2.8, GROUND.ice, 0.6); centerpiece(s, 'frozen_traveler', 0, { scale: 1.1 }); s.thing('event', 0, 0, { prompt: 'Den Mann im Eis ansehen', hold: 0.5, radius: 1, data: { event: 'frost_prisoner' } }); bowl(s, 'frost_prisoner', 0, 2.6); s.put('ice_spire', -2.3, -1.2); s.put('ice_spire', 2.2, -1.6, 0.5, { scale: 0.8 }); s.put('crate', -1.8, 0.9, 0.3); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'Im Eis steckt ein Wanderer, und er lebt noch: Seine Augen bewegen sich. Wenn das Feuer neben ihm lange genug brennt, taut er auf.', deals: thawDeals(c), decline: 'Ihn stehen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, thawDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Thaw>(w, i) as Required<Thaw>, lit = own(w, i).some((b) => b.state === 1); m.foes = foesLeft(w, m.foes);
    if (lit) m.heat += dt; else m.heat = Math.max(0, m.heat - dt * 0.5); i.progress = Math.min(1, m.heat / MELT);
    if (m.wave < 3 && m.heat >= [1, 8, 16][m.wave]!) { const n = Math.min(4, w.players.length); m.foes.push(...stalk(w, i, 'rime_walker', 1 + n, 8, i.roomId), ...(m.wave ? stalk(w, i, 'frost_weaver', m.wave > 1 && n > 2 ? 2 : 1, 9, i.roomId) : [])); m.wave++; }
    if (m.heat < MELT) return; i.state = 2; fx(w, i, 'ice_break', 'ice', 3); storyAll(w, 'event_frost_prisoner'); healOrb(w, i.x, i.z, 0.2);
    everyone(w, (p) => { p.potions++; giveXp(w, p.id, 60); w.toast(p.id, '„Guten Tag! Das wollte ich schon die ganze Zeit sagen.“ (+1 Trank)', 'epic'); blessing(w, p, { title: 'Dank eines Reisenden' }); });
  },
});

// ---------------------------------------------------------------- Linns Laternen: alle vier müssen zugleich brennen, und der Wind bläst sie aus
const BURN = [15, 12, 11, 10];
addEvent({
  id: 'frost_lanterns', name: 'Linns Laternen', room: 'event', weight: 5, regions: IN,
  keep: { secret: true, live: () => true },
  place(s, x) {
    s.paint(2.4, GROUND.tile, 0.4); centerpiece(s, 'sledge', 1.2); s.thing('event', 0, 0, { prompt: 'Die Kreideschrift lesen', hold: 0.4, radius: 1.3, data: { event: 'frost_lanterns' } });
    const m = x.mid(), off = exact.atan2(s.x - m.x, s.z - m.z); for (let k = 0; k < 4; k++) { const a = off + Math.PI / 4 + (k / 4) * TAU, q = m.sub(0, 0); q.thing('firebowl', exact.sin(a - q.rot) * x.room.r * 0.55, exact.cos(a - q.rot) * x.room.r * 0.55, { prompt: 'Feuer entzünden', hold: 0.7, radius: 0.9, data: { of: 'frost_lanterns' } }); }
  },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 2) return; offer(c, { text: 'Das hat Linn in einem früheren Winter mit Kreide geschrieben: „Wenn alle vier Feuer brennen, klingelt der Schlitten.“ Zündet alle vier Schalen an. Beeilt euch, der Wind bläst sie wieder aus.', deals: [], decline: 'Verstanden' }); if (i.state === 0) i.state = 1; },
  tick(w, i, dt) {
    if (i.state === 2) return; const l = own(w, i), m = memo<{ t?: Record<number, number>; best?: number }>(w, i); m.t ??= {}; const lit = l.filter((b) => b.state === 1).length, keep = BURN[Math.min(3, w.players.length - 1)]!;
    if (l.length && lit === l.length) {
      i.state = 2; storyAll(w, 'event_frost_lanterns'); const r = roomById(w, i.roomId); spawnChest(w, i.roomId, r?.x ?? i.x, r?.z ?? i.z, depthOf(w, i) > 0.5 ? 3 : 2); fx(w, i, 'seal_break', 'fire', 5); w.state.run.secrets++;
      everyone(w, (p) => { giveXp(w, p.id, 50); w.toast(p.id, 'Alle vier Feuer brennen, und der Schlitten klingelt!', 'epic'); }); return;
    }
    for (const b of l) { if (b.state !== 1) { m.t[b.id] = 0; continue; } if ((m.t[b.id] = (m.t[b.id] ?? 0) + dt) > keep) setBowl(w, b, false); }
  },
});

// ---------------------------------------------------------------- Der alte Leithund
const houndDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'feed', label: 'Ihm etwas zu fressen geben', tone: 'good', desc: 'Preis: 1 Trank. Dafür greifen euch bis Laufende keine Schlittenhunde mehr an, außer denen eines Bosses.', block: lacks.potion, run: ({ a }) => { a.potions--; i.state = 2; w.mem.houndFriend = true; fx(w, i, 'howl', 'ice', 9); storyAll(w, 'event_frost_hound'); for (const p of w.players) w.toast(p.id, 'Er heult, und das ganze Rudel antwortet: Die Hunde lassen euch jetzt in Ruhe.', 'epic'); } },
  { id: 'bell', label: 'Ihm die Schelle abnehmen', tone: 'bad', desc: 'Jeder von euch: +6 % kritische Trefferchance bis Laufende. Sein Rudel nimmt euch das übel.', run: () => { i.state = 2; everyone(w, (p) => runEffect(w, p, 'w_focus', 0.06)); stalk(w, i, 'ice_hound', Math.min(6, 2 + w.players.length), 7, i.roomId); storyAll(w, 'event_frost_hound'); for (const p of w.players) w.toast(p.id, 'Die Schelle klingt hell. Und dann knurrt es hinter euch.', 'bad'); } },
];
addEvent({
  id: 'frost_hound', name: 'Der alte Leithund', room: 'event', weight: 4, regions: IN,
  keep: {},
  place(s) { s.paint(2.6, GROUND.snow, 0.8); centerpiece(s, 'sledge', 0.5); s.thing('event', 0, 0, { prompt: 'Sich dem Hund nähern', hold: 0.6, radius: 1.4, data: { event: 'frost_hound' } }); s.put('bones', 1.9, 0.8); s.put('snow_drift', -2.3, -0.8); s.put('lantern', 2, -1.4); s.put('firewood', -1.6, -2.1); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'Unter dem Schlitten liegt ein alter Schlittenhund. Er war einmal der Anführer des Rudels und trägt noch seine Schelle. Er knurrt nicht, er hat nur Hunger.', deals: houndDeals(c), decline: 'Ihn schlafen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, houndDeals); },
});

// ---------------------------------------------------------------- Der Mann ohne Mantel
const coatDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'coat', label: 'Ihm deinen Mantel geben', tone: 'ice', desc: 'Du allein: Bis Laufende steigt deine Kälte anderthalbmal so schnell. Dafür: ein Segen mit einem Rang mehr.', run: (c) => { finish(c); c.a.mem.coldRate = FAST; storyAll(w, 'event_frost_coat'); blessing(w, c.a, { extra: 1, title: 'Ein warmer Rücken' }); } },
  { id: 'fire', label: 'Dich mit ihm ans Feuer setzen', tone: 'fire', desc: `Geht nur, wenn die Schale neben ihm brennt. Alle werden zu 40 % geheilt, jeder erhält ${scaled(w, 5)} Wintersilber. Danach geht er.`, block: () => (own(w, i).some((b) => b.state === 1) ? null : 'das Feuer ist aus'), run: () => { i.state = 2; for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp * 0.4); dropForAll(w, 'wintersilver', 5, i.x, i.z); storyAll(w, 'event_frost_coat'); fx(w, i, 'soul_release', 'spirit', 3); for (const p of w.players) w.toast(p.id, '„So warm war mir seit hundert Jahren nicht.“', 'epic'); } },
];
addEvent({
  id: 'frost_coat', name: 'Der Mann ohne Mantel', room: 'event', weight: 4, regions: IN, keep: { own: { done: flag } },
  place(s) { s.paint(2.8, GROUND.stone, 0.6); s.thing('lost_soul', 0, 0, { prompt: 'Den Frierenden ansprechen', hold: 0.4, radius: 0.9, data: { event: 'frost_coat' } }); bowl(s, 'frost_coat', 1.9, 0.9); s.put('firewood', -1.9, -0.7); s.put('log', -1.5, 1, 1.4); s.put('snow_drift', 0.8, -2.2); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast ihm schon deinen Mantel gegeben.')) offer(c, { speaker: 'Frierender Mann', tone: 'sad', text: '„Ich habe meinen Mantel einem kranken Kind gegeben, das hier im Schlitten vorbeigefahren ist. Jetzt friere ich seit hundert Jahren. Habt ihr etwas Warmes für mich?“', deals: coatDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, coatDeals); },
});
