/** Ereignisse im Land im Morgen. In jedem geht es um Licht: wer es sucht, wer es braucht und wer darin endlich Ruhe findet. */
import './index'; // erst alle anderen, dann diese: Die Reihenfolge entscheidet über die Karte, gleich wer den Kartenbau lädt (tests/app.charts.worker.test.ts)
import { flag, int, num, type Check } from '../../sim/world/events/keep';
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import type { World } from '../../sim/World';
import { dropForAll, giveXp, xpFor, healOrb, runEffect, spawnChest, storyAll, storyOf } from '../../sim/world/api';
import { addEvent } from '../../sim/world/events/registry';
import { Stage } from '../../sim/world/gen/stage';
import { apron, hang, house, pane } from '../../sim/world/gen/regions/morningland_cover';
import { setCover } from '../../sim/world/light';
import { bleed, blessing, centerpiece, depthOf, everyone, finish, foesLeft, fx, memo, offer, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

const IN: ['morningland'] = ['morningland'];
/** Tücher und Läden, die zu diesem Ereignis gehören */
const own = (w: World, i: Interactable) => w.state.interactables.filter((o) => (o.kind === 'sun_cloth' || o.kind === 'sun_shutter') && o.data.of === i.data.event && o.roomId === i.roomId);
const bright = (w: World, i: Interactable) => own(w, i).some((o) => o.state === 1);
const cloth = (s: Stage, of: string, x: number, z: number) => hang(s.c, s.w(x, z), s.roomId, s.rot, { of });
const tell = (w: World, text: string, tone: 'good' | 'bad' | 'info' | 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const healAll = (w: World, frac: number) => { for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp * frac); };
/** Merker für jeden Spieler, auch bei einem Fehlversuch: Erlebt hat man es trotzdem */
const lived = (w: World, flag: string) => storyAll(w, `event_morning_${flag}`);
const done = (w: World, i: Interactable, flag: string) => { i.state = 2; i.prompt = ''; lived(w, flag); };

// ---------------------------------------------------------------- Die Schlafenden: wachen, bis die Sonne sie erreicht hat
const SLEEP = 22, NEAR = 3.4;
interface Watch { t?: number; wave?: number; foes?: number[] }
const sleepDeals = ({ w, a, i }: Ctx): Deal[] => [{ id: 'guard', label: 'Bei ihnen wachen', tone: 'fire', desc: `Reißt ihr Tuch herunter und haltet Gegner ${SLEEP} Sekunden lang von den Matten fern. Dafür: ein Segen und ${xpFor(w, a.id, 70)} Erfahrung für jeden.`, block: () => (i.state === 0 ? null : 'ihr wacht schon'), run: () => {
  i.state = 1; i.prompt = ''; Object.assign(memo<Watch>(w, i), { t: 0, wave: 0, foes: [] }); tell(w, 'Reißt das Tuch herunter und lasst niemanden an die Schlafenden heran!', 'info');
} }];
addEvent({
  id: 'morning_sleepers', name: 'Die Schlafenden', room: 'event', weight: 5, regions: IN,
  keep: { /* wachen heißt von vorn wachen */ },
  place(s) { s.paint(3, GROUND.moss, 0.6); const east = Math.PI / 2 - s.rot; centerpiece(s, 'straw_mat', east); s.thing('event', 0, 0, { prompt: 'Die Schlafenden ansehen', hold: 0.4, radius: 1, data: { event: 'morning_sleepers' } }); cloth(s, 'morning_sleepers', 0, 2.9); for (const [x, z] of [[-1.9, 0.1], [1.9, 0.1], [-1, -1.8], [1, -1.8]] as const) s.put('straw_mat', x, z, east, { inSolid: true }); s.put('candles', 0, -2.6); s.put('urn', 2.9, -1); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'Auf dem Stroh schlafen fünf Verlorene. Sie wissen wieder, wer sie waren, und warten auf die Sonne. Aber Albrecht hat ein Tuch über ihren Platz hängen lassen, und seine Diener sind in der Nähe.', deals: sleepDeals(c), decline: 'Sie schlafen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, sleepDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Watch>(w, i) as Required<Watch>; m.foes = foesLeft(w, m.foes); if (!bright(w, i)) return;
    const pressed = m.foes.some((id) => { const e = w.actor(id)!; return dist(e.x, e.z, i.x, i.z) < NEAR; }); if (!pressed) m.t += dt; i.progress = Math.min(1, m.t / SLEEP);
    if (m.wave < 3 && m.t >= [0.5, 7, 14][m.wave]!) { const n = Math.min(4, w.players.length); m.foes.push(...stalk(w, i, 'veil_walker', 1 + n, 8, i.roomId), ...(m.wave ? stalk(w, i, 'night_moth', 1 + Math.min(2, n), 9, i.roomId) : [])); m.wave++; }
    if (m.t < SLEEP) return; done(w, i, 'sleepers'); w.state.run.rested = (w.state.run.rested ?? 0) + 5; fx(w, i, 'soul_release', 'spirit', 4); healOrb(w, i.x, i.z + 1, 0.2);
    everyone(w, (p) => { giveXp(w, p.id, 70); blessing(w, p, { title: 'Dank der Schlafenden' }); }); tell(w, 'Die Sonne scheint ihnen ins Gesicht. Sie wachen nicht mehr auf, und das ist gut so.', 'epic');
  },
});

// ---------------------------------------------------------------- Das Haus mit den vier Läden: in der richtigen Reihenfolge öffnen
const PARTS = [['Küche', 'der Küche', 'die Küche'], ['Kammer', 'der Kammer', 'die Kammer'], ['Stube', 'der Stube', 'die Stube'], ['Stall', 'des Stalls', 'der Stall']] as const;
const label = (k: number) => `Laden ${PARTS[k]![1]} öffnen`;
/** Läden in der Reihenfolge, in der sie aufgingen */ const parts: Check = (v) => (Array.isArray(v) && v.length < 4 && new Set(v).size === v.length && v.every((k) => Number.isInteger(k) && k >= 0 && k < 4) ? [...v] : undefined);
addEvent({
  id: 'morning_shutters', name: 'Das Haus mit den vier Läden', room: 'event', weight: 5, regions: IN,
  keep: { all: { open: parts, fails: int(0, 99) }, live(_w, i, m) { m.open ??= []; return i.data.order !== undefined; } },
  place(s) {
    const q = house(s, { scale: 0.72, back: -1 }), h = q ? new Stage(s.c, s.rng, q.x, q.z, q.rot, s.roomId) : s.sub(0, -1), k = q?.scale ?? 0.72, front = 2.5 * k + 0.3; if (!q) h.put('farmhouse', 0, 0, 0, { scale: k, tall: true, collide: 0, inSolid: true });
    const names = s.rng.shuffle([0, 1, 2, 3]), order = s.rng.shuffle([0, 1, 2, 3]);
    ([[-1.9 * k, front, 0], [1.9 * k, front, 0], [-3 * k - 0.3, 0.3, -Math.PI / 2], [3 * k + 0.3, 0.3, Math.PI / 2]] as const).forEach(([x, z, turn], n) => { const p = h.w(x, z); apron(s.c, p, h.rot + turn, s.roomId); pane(s.c, p, s.roomId, h.rot + turn, { of: 'morning_shutters', part: names[n]! }).prompt = label(names[n]!); });
    h.put('straw_mat', 0, front + 1.9, Math.PI / 2, { scale: 0.45, collide: 0 }); h.thing('event', 0, front + 1.9, { prompt: 'Den Zettel lesen', hold: 0.3, radius: 0.7, data: { event: 'morning_shutters', order } }); h.put('flower_bed', 0, front - 0.1, 0, { scale: 0.35 });
  },
  use(w, i, a) {
    if (i.state === 2) return; const o = (i.data.order as number[]).map((k) => PARTS[k]![2]); i.state = Math.max(1, i.state);
    offer({ w, a, i }, { text: `Auf dem Zettel steht: „Zuerst wacht ${o[0]} auf, dann ${o[1]}, danach ${o[2]}, zuletzt ${o[3]}.“ Öffnet die vier Läden des Hauses in dieser Reihenfolge, dann geht die Haustür auf.`, deals: [], decline: 'Verstanden' });
  },
  tick(w, i) {
    if (i.state === 2) return; const m = memo<{ open?: number[]; fails?: number }>(w, i), l = own(w, i), order = i.data.order as number[]; m.open ??= [];
    for (const o of l) { if (o.state === 0 && o.prompt !== label(o.data.part)) o.prompt = label(o.data.part);
      if (o.state !== 1 || m.open.includes(o.data.part)) continue;
      if (o.data.part === order[m.open.length]) { m.open.push(o.data.part); continue; }
      m.fails = (m.fails ?? 0) + 1; w.state.run.opened = Math.max(0, (w.state.run.opened ?? 0) - m.open.length - 1); m.open = []; for (const q of l) { setCover(w, q, false); q.prompt = label(q.data.part); }
      tell(w, m.fails < 3 ? 'Das war der falsche Laden! Alle fallen wieder zu, und Diener kommen gelaufen.' : 'Das war der falsche Laden, und alle fallen wieder zu. Lest noch einmal den Zettel.', 'bad'); if (m.fails < 3) stalk(w, i, 'veil_walker', 1 + Math.min(4, w.players.length), 6, i.roomId); return; }
    if (l.length < 4 || m.open.length < l.length) return; done(w, i, 'shutters'); w.state.run.secrets++; spawnChest(w, i.roomId, i.x, i.z, depthOf(w, i) > 0.5 ? 3 : 2); fx(w, i, 'seal_break', 'fire', 5); everyone(w, (p) => giveXp(w, p.id, 50)); tell(w, 'Alle Läden sind offen, und auf der Schwelle steht eine Truhe!', 'epic');
  },
});

// ---------------------------------------------------------------- Die Sonnenuhr
const dialDeals = ({ w, i }: Ctx): Deal[] => {
  const wrong = (id: string, label: string): Deal => ({ id, label, desc: 'Stimmt es, geht das Fach im Sockel auf, und ihr findet eine Truhe. Stimmt es nicht, greifen Gegner an.', run: () => { const m = memo<{ fails?: number }>(w, i); lived(w, 'sundial'); m.fails = (m.fails ?? 0) + 1; if (m.fails < 3) stalk(w, i, 'veil_walker', 1 + Math.min(4, w.players.length), 7, i.roomId); fx(w, i, 'rune_off', 'shadow', 2); tell(w, 'Der Zeiger springt zurück. Dort steht morgens doch die Sonne, der Schatten fällt auf die andere Seite!', 'bad'); } });
  return [wrong('east', 'Nach Osten'), { ...wrong('west', 'Nach Westen'), run: () => { done(w, i, 'sundial'); w.state.run.secrets++; spawnChest(w, i.roomId, i.x + 1.6, i.z + 1.6, depthOf(w, i) > 0.5 ? 3 : 2); fx(w, i, 'seal_break', 'fire', 4); everyone(w, (p) => giveXp(w, p.id, 50)); tell(w, 'Richtig! Die Sonne steht morgens im Osten, also fällt der Schatten nach Westen.', 'epic'); } }];
};
addEvent({
  id: 'morning_sundial', name: 'Die verdrehte Sonnenuhr', room: 'event', weight: 5, regions: IN,
  keep: { all: { fails: int(0, 99) } },
  place(s) { s.paint(2.8, GROUND.stone, 0.5); centerpiece(s, 'sundial', 0, { scale: 1.4 }); s.thing('event', 0, 0, { prompt: 'Die Sonnenuhr ansehen', hold: 0.4, radius: 1.2, data: { event: 'morning_sundial' } }); cloth(s, 'morning_sundial', 0, 3.1); s.put('flower_bed', -2.3, 0, Math.PI / 2, { scale: 0.8 }); s.put('flower_bed', 2.3, 0, Math.PI / 2, { scale: 0.8 }); s.put('garden_bench', 0, -2.4); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'Jemand hat den Zeiger dieser Sonnenuhr verdreht. Im Stein steht: „Stell mich so, wie ich am Morgen stehe.“ Morgens geht die Sonne im Osten auf. Wohin fällt dann der Schatten des Zeigers?', deals: dialDeals(c), decline: 'Nichts verstellen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, dialDeals); },
});

// ---------------------------------------------------------------- Linns Schaukel
const swingDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'tell', label: 'Dem Gärtner von Linn erzählen', tone: 'fire', desc: `Er erfährt, dass Linn Frieden hat, und legt sich in die Sonne. Dafür: ${xpFor(w, a.id, 80)} Erfahrung für jeden, und alle werden zu 40 % geheilt.`, run: () => { done(w, i, 'swing'); w.state.run.rested = (w.state.run.rested ?? 0) + 1; healAll(w, 0.4); everyone(w, (p) => giveXp(w, p.id, 80)); fx(w, i, 'soul_release', 'spirit', 3); tell(w, '„Dann muss ich nicht mehr auf sie warten. Danke, dass ihr es mir gesagt habt.“', 'epic'); } },
  { id: 'sit', label: 'Dich auf die Schaukel setzen', tone: 'good', desc: 'Du allein: +6 % Lauftempo und +10 % Angriffstempo bis Laufende. Der Gärtner schubst dich an und lacht zum ersten Mal seit hundert Jahren.', run: (c) => { finish(c); runEffect(w, c.a, 'w_swift', 0.1); lived(w, 'swing'); w.toast(c.a.id, '„Höher? Linn wollte auch immer höher!“', 'good'); } },
  { id: 'board', label: 'Das Sitzbrett mitnehmen', tone: 'bad', desc: `Im Brett steckt Bernstein. Jeder von euch: ${scaled(w, 9)} Morgenbernstein. Der Gärtner ruft eine Vogelscheuche zu Hilfe.`, run: () => { done(w, i, 'swing'); dropForAll(w, 'dawnamber', 9, i.x, i.z); stalk(w, i, 'scarecrow', 1, 7, i.roomId); tell(w, '„Das ist Linns Schaukel! Gebt das Brett zurück!“', 'bad'); } },
];
addEvent({
  id: 'morning_swing', name: 'Linns Schaukel', room: 'event', weight: 5, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2, GROUND.dirt, 0.8, 0, 0.4); centerpiece(s, 'swing'); s.thing('event', 0, 0, { prompt: 'Zur Schaukel gehen', hold: 0.4, radius: 1.2, data: { event: 'morning_swing' } }); s.put('apple_tree', -2.9, -1.2, 0, { scale: 1.2 }); s.put('apple_tree', 2.9, -1.4, 1, { scale: 1.15 }); s.put('garden_bench', 0, -2.4); s.put('flower_bed', 2.7, 1, 0.4, { scale: 0.7 }); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon geschaukelt.')) offer(c, { text: 'Das ist die Schaukel von Linn, der Tochter von Karhaz. Auf der Bank dahinter sitzt der alte Gärtner, ein Verlorener. Er hat sie jeden Sommer angeschubst und wartet, dass sie wiederkommt.', deals: swingDeals(c), decline: 'Die Schaukel hängen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, swingDeals); },
});

// ---------------------------------------------------------------- Der Imker ohne Namen
const beeDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'rosa', label: '„Du heißt Rosa.“', desc: 'Stimmt der Name, gibt er jedem von euch einen Trank und einen Segen. Stimmt er nicht, stechen dich die Bienen und kosten dich 8 % deines Höchstlebens.', run: ({ a }) => { const m = memo<{ wrong?: number }>(w, i, a.id); m.wrong = (m.wrong ?? 0) + 1; lived(w, 'beekeeper'); bleed(w, a, 0.08); w.toast(a.id, '„Nein, Rosa hieß meine Frau. Sie hat den Korb verschenkt!“', 'bad'); } },
  { id: 'anton', label: '„Du heißt Anton.“', desc: 'Stimmt der Name, gibt er jedem von euch einen Trank und einen Segen. Stimmt er nicht, stechen dich die Bienen und kosten dich 8 % deines Höchstlebens.', run: () => { done(w, i, 'beekeeper'); w.state.run.rested = (w.state.run.rested ?? 0) + 1; fx(w, i, 'soul_release', 'spirit', 3); everyone(w, (p) => { p.potions++; blessing(w, p, { title: 'Antons Honig' }); }); tell(w, '„Anton! Ja, so heiße ich. Dann kann ich mich jetzt zu meiner Rosa legen.“ (+1 Trank)', 'epic'); } },
  { id: 'honey', label: 'Nur Honig nehmen', tone: 'good', desc: 'Du allein: Du wirst voll geheilt und erhältst +6 % Höchstleben bis Laufende. Danach gibt er dir nichts mehr.', run: (c) => { finish(c); w.heal(null, c.a, c.a.stats.maxHp); runEffect(w, c.a, 'w_vigor', 0.06); lived(w, 'beekeeper'); w.toast(c.a.id, 'Der Honig schmeckt nach Apfelblüten.', 'good'); } },
];
addEvent({
  id: 'morning_beekeeper', name: 'Der Imker ohne Namen', room: 'event', weight: 4, regions: IN,
  keep: { own: { wrong: int(0, 99), done: flag } },
  place(s) { s.paint(3, GROUND.moss, 0.8); s.thing('lost_soul', 0, 0, { prompt: 'Den Imker ansprechen', hold: 0.4, radius: 0.9, data: { event: 'morning_beekeeper' } }); for (const k of [-1, 0, 1]) s.put('beehive', k * 1.6, -2.2); s.put('flower_bed', -2.6, -0.6, Math.PI / 2, { scale: 0.8 }); s.put('flower_bed', 2.6, -0.6, Math.PI / 2, { scale: 0.8 }); cloth(s, 'morning_beekeeper', 0, 3); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Der Imker hat dir schon Honig gegeben.')) offer(c, { speaker: 'Imker', tone: 'sad', text: '„Ich bin der Imker, aber meinen eigenen Namen habe ich vergessen. Auf dem mittleren Korb steht: ‚Für meinen lieben Mann Anton, deine Rosa.‘ Der Korb gehört mir. Könnt ihr mir sagen, wie ich heiße?“', deals: beeDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, beeDeals); },
});

// ---------------------------------------------------------------- Der stille Hahn
const cockDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'crow', label: 'Ihn krähen lassen', tone: 'fire', desc: 'Geht nur, wenn sein Tuch unten ist. Jeder von euch: +8 % Abklingzeitverkürzung bis Laufende. Aber auch Gegner hören ihn und kommen.', block: () => (bright(w, i) ? null : 'er sieht die Sonne nicht'), run: () => { done(w, i, 'rooster'); everyone(w, (p) => runEffect(w, p, 'w_haste', 0.08)); fx(w, i, 'howl', 'fire', 9); stalk(w, i, 'veil_walker', 1 + Math.min(4, w.players.length), 8, i.roomId); stalk(w, i, 'bell_footman', 1, 9, i.roomId); tell(w, 'Kikeriki! Das ganze Tal ist wach, auch die Diener von Albrecht.', 'epic'); } },
  { id: 'feather', label: 'Eine Feder mitnehmen', tone: 'good', desc: 'Du allein: +5 % kritische Trefferchance bis Laufende. Der Hahn schläft dabei weiter.', run: (c) => { finish(c); runEffect(w, c.a, 'w_focus', 0.05); lived(w, 'rooster'); w.toast(c.a.id, 'Die Feder ist goldgelb und warm.', 'good'); } },
];
addEvent({
  id: 'morning_rooster', name: 'Der stille Hahn', room: 'event', weight: 4, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2.6, GROUND.dirt, 0.8); centerpiece(s, 'cage'); s.thing('event', 0, 0, { prompt: 'In den Hühnerstall sehen', hold: 0.4, radius: 1.1, data: { event: 'morning_rooster' } }); cloth(s, 'morning_rooster', 0, 3); s.put('fence', -1.8, -2.2); s.put('fence', 1.8, -2.2); s.put('haystack', 2.4, -0.4, 0, { scale: 0.6 }); s.put('barrel', -2.1, -0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon eine Feder.')) offer(c, { text: 'Im Stall sitzt ein Hahn und schläft. Seit Albrecht das Tuch aufgehängt hat, sieht er die Sonne nicht mehr und kräht nicht. Reißt das Tuch herunter, dann weckt er das ganze Tal.', deals: cockDeals(c), decline: 'Ihn schlafen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, cockDeals); },
});

// ---------------------------------------------------------------- Abschied an der Kapelle
const STAY = 12, SIDE = 5;
const partDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'wait', label: 'Mit ihr auf die Sonne warten', tone: 'fire', desc: `Reißt das Tuch neben ihr herunter und bleibt alle ${STAY} Sekunden lang bei ihr. Dafür: ein Segen mit einem Rang mehr für jeden.`, block: () => (i.state === 0 ? null : 'ihr wartet schon'), run: () => { i.state = 1; i.prompt = ''; memo<{ t?: number }>(w, i).t = 0; tell(w, 'Reißt das Tuch herunter und bleibt bei ihr stehen.', 'info'); } },
  { id: 'now', label: 'Sie allein gehen lassen', desc: `Sie geht sofort zu ihrer Schwester. Dafür: Alle werden zu 40 % geheilt, und jeder erhält ${scaled(w, 5)} Morgenbernstein.`, run: () => { done(w, i, 'farewell'); healAll(w, 0.4); dropForAll(w, 'dawnamber', 5, i.x, i.z); w.state.run.rested = (w.state.run.rested ?? 0) + 1; fx(w, i, 'soul_release', 'spirit', 3); tell(w, '„Dann gehe ich jetzt. Ein bisschen Angst habe ich schon.“', 'info'); } },
];
addEvent({
  id: 'morning_farewell', name: 'Abschied an der Kapelle', room: 'event', weight: 4, regions: IN,
  keep: { all: { t: num(0, STAY) }, live(_w, i, m) { m.t ??= 0; i.prompt = ''; return true; } },
  place(s) { s.paint(2.8, GROUND.stone, 0.6); s.thing('lost_soul', 0, 0, { prompt: 'Die alte Frau ansprechen', hold: 0.4, radius: 0.9, data: { event: 'morning_farewell' } }); s.put('gravestone', 1.7, -1.4); s.put('flower_bed', 1.7, -0.6, 0, { scale: 0.4 }); s.put('gravestone', -1.7, -1.4); s.put('candles', 0, -1.7); s.put('statue', 0, -2.8, 0, { inSolid: true }); cloth(s, 'morning_farewell', 0, 2.9); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { speaker: 'Alte Frau', tone: 'sad', text: '„Meine Schwester ist gestern hier in der Sonne eingeschlafen, und jetzt möchte ich zu ihr. Ich habe nur ein wenig Angst, weil ich allein bin. Wartet ihr mit mir, bis das Licht da ist?“', deals: partDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, partDeals); },
  tick(w, i, dt) {
    if (i.state !== 1 || !bright(w, i)) return; const m = memo<{ t?: number }>(w, i), here = w.players.filter((p) => w.isAlive(p) && !p.mem.absent); if (!here.length || here.some((p) => dist(p.x, p.z, i.x, i.z) > SIDE)) return;
    m.t = (m.t ?? 0) + dt; i.progress = Math.min(1, m.t / STAY); if (m.t < STAY) return; done(w, i, 'farewell'); w.state.run.rested = (w.state.run.rested ?? 0) + 1; fx(w, i, 'soul_release', 'spirit', 4);
    everyone(w, (p) => blessing(w, p, { extra: 1, title: 'Ein guter Abschied' })); tell(w, '„Es ist ja ganz warm. Danke, dass ihr geblieben seid.“', 'epic');
  },
});

// ---------------------------------------------------------------- Linns Laterne: steht im Wintergarten und erwacht erst nach dem Sieg über Albrecht. Gewicht 0, denn nur der Bossraum stellt sie auf.
/** Linns eigene Laterne haben nur Gruppen, in denen jemand Edda besiegt hat. Allen anderen liegt eine neben der Bank bereit. */
/** Hat Brannoc ihre Laterne schon hierhergetragen (Kapitel, fünfter Schritt)? */ const brought = (w: World) => !!w.state.spec.quest && w.players.some((p) => storyOf(w, p.id).has('done_morning_lantern'));
const carried = (w: World) => w.players.some((p) => storyOf(w, p.id).has('boss_frost_nurse'));
const lampDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'place', label: brought(w) ? 'Kurz dazusetzen' : 'Die Laterne hier abstellen', tone: 'fire', desc: `Dafür: ${xpFor(w, a.id, 90)} Erfahrung und ${scaled(w, 8)} Morgenbernstein für jeden.${carried(w) && !brought(w) ? ' Ihr behaltet die zweite Laterne, die Brannoc nachgebaut hat, und könnt sie weiter benutzen.' : ''}`, run: () => { done(w, i, 'lantern'); fx(w, i, 'bowl_lit', 'fire', 3); dropForAll(w, 'dawnamber', 8, i.x, i.z); everyone(w, (p) => giveXp(w, p.id, 90)); tell(w, brought(w) ? 'Ihr sitzt auf Linns Bank in der Sonne. Ihre Laterne muss hier niemand mehr anzünden.' : 'Linns Laterne steht jetzt in der Sonne, an ihrem liebsten Platz.', 'epic'); } },
  { id: 'sit', label: 'Dich kurz auf die Bank setzen', tone: 'good', desc: 'Du allein: Du wirst voll geheilt und siehst zu, wie die Sonne über dem Tal aufgeht.', run: ({ a }) => { memo(w, i, a.id).sat = true; lived(w, 'lantern'); w.heal(null, a, a.stats.maxHp); w.toast(a.id, 'Die Sonne steht über den Feldern. Unten im Dorf kräht ein Hahn.', 'good'); } },
];
addEvent({
  id: 'morning_lantern', name: 'Linns liebster Platz', room: 'event', weight: 0, regions: IN,
  keep: { own: { sat: flag } },
  place(s) { centerpiece(s, 'garden_bench', 0, { scale: 0.9 }); s.thing('event', 0, 0, { prompt: '', hold: 0.6, radius: 1, data: { event: 'morning_lantern' } }); for (const k of [-1, 1]) s.put('flower_bed', k * 1.9, -0.2, Math.PI / 2, { scale: 0.6 }); },
  canUse: (w) => !!w.mem.bossDown,
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: brought(w) ? 'Auf dieser Bank hat Linn, die Tochter von Karhaz, jeden Sommermorgen gesessen. Daneben steht ihre Laterne, genau so, wie Brannoc sie hingestellt hat. Wenn ihr wollt, setzt ihr euch einen Moment dazu.' : carried(w) ? 'Auf dieser Bank hat Linn, die Tochter von Karhaz, jeden Sommermorgen gesessen. Jetzt ist es hier so hell, dass niemand mehr ihre Laterne braucht. Wenn ihr wollt, könnt ihr sie auf die Bank stellen.' : 'Auf dieser Bank hat Linn, die Tochter von Karhaz, jeden Sommermorgen gesessen. Unter der Bank liegt eine alte Laterne mit ihrem Namen. Wenn ihr wollt, könnt ihr sie für Linn auf die Bank stellen.', deals: lampDeals(c), decline: 'Später' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, lampDeals); },
  tick(w, i) { if (i.state === 0 && !i.prompt && w.mem.bossDown) i.prompt = 'Linns Bank ansehen'; },
});
