/** Ereignisse der Unterstadt. Jedes spielt mit Lärm und Stille oder erzählt, wie die sechzig Leute hier gelebt haben. */
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import type { World } from '../../sim/World';
import { dropForAll, giveXp, xpFor, healOrb, runEffect, spawnChest, startFight, compose, storyAll, waveBudget } from '../../sim/world/api';
import { roomById } from '../../sim/world/encounters';
import { flag } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { DIN, noiseAt } from '../../sim/world/noise';
import { blessing, centerpiece, depthOf, everyone, finish, foesLeft, fx, lacks, memo, offer, payRes, price, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

const IN: ['undercity'] = ['undercity'];
const own = (w: World, i: Interactable, kind: string) => w.state.interactables.filter((o) => o.kind === kind && o.data.of === i.data.event && o.roomId === i.roomId);
const tell = (w: World, text: string, tone: 'good' | 'bad' | 'info' | 'epic' = 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };

// ---------------------------------------------------------------- Der Schlafsaal: leise zur Truhe
const NEED = 9;
const sleepDeals = ({ w, a, i }: Ctx): Deal[] => [{ id: 'sneak', label: 'Leise suchen', tone: 'good', desc: `Bleibt ${NEED} Sekunden lang in der Nähe der Kiste, ohne laut zu sein. Dafür: eine Truhe und ${xpFor(w, a.id, 50)} Erfahrung. Lauft oder kämpft ihr, wachen alle auf.`, block: () => (i.state === 0 ? null : 'ihr sucht schon'), run: () => { i.state = 1; i.prompt = ''; Object.assign(memo(w, i), { calm: 0 }); tell(w, 'Pst! Hebt die Deckung oder bleibt stehen.', 'info'); } }];
addEvent({
  id: 'under_sleepers', name: 'Der Schlafsaal', room: 'event', weight: 5, regions: IN,
  keep: { /* sie schlafen wieder */ },
  place(s) { s.paint(3.2, GROUND.stone, 0.4); centerpiece(s, 'crate', 0.2, { scale: 1.1 }); s.thing('event', 0, 0, { prompt: 'Die Kiste ansehen', hold: 0.4, radius: 1.2, data: { event: 'under_sleepers' } }); s.put('bunk', -2.6, -1.4, 0.3); s.put('bunk', 2.5, -1.5, -0.3, { variant: 1 }); s.put('bunk', 0, -2.9, 0, { variant: 2 }); s.put('candles', 1.5, 0.6, 0, { light: false }); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'In den Betten liegen Verlorene und schlafen. Am Fußende steht eine Kiste mit allem, was sie noch hatten. Wenn ihr leise seid, wacht niemand auf.', deals: sleepDeals(c), decline: 'Sie schlafen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, sleepDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<{ calm: number }>(w, i), near = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < 7); if (!near.length) return;
    if (near.some((p) => (p.mem.din ?? 0) > DIN.soft + 0.1)) { i.state = 2; storyAll(w, 'event_under_sleepers'); stalk(w, i, 'cellar_dweller', 3 + w.players.length, 5, i.roomId); tell(w, 'Sie sind aufgewacht!', 'bad'); return; }
    m.calm += dt; i.progress = Math.min(1, m.calm / NEED); if (m.calm < NEED) return;
    i.state = 2; storyAll(w, 'event_under_sleepers'); const r = roomById(w, i.roomId); spawnChest(w, i.roomId, r?.x ?? i.x, r?.z ?? i.z, depthOf(w, i) > 0.5 ? 3 : 2); everyone(w, (p) => { giveXp(w, p.id, 50); w.toast(p.id, 'Geschafft! Keiner ist aufgewacht.', 'epic'); });
  },
});

// ---------------------------------------------------------------- Klopfzeichen: drei Rohre in der richtigen Reihenfolge
const TONE = ['tief', 'mittel', 'hell'] as const;
addEvent({
  id: 'under_knock', name: 'Klopfzeichen', room: 'event', weight: 5, regions: IN,
  keep: { /* das Klopfen beginnt von vorn */ },
  place(s) {
    s.paint(2.8, GROUND.tile, 0.4); centerpiece(s, 'pipes'); s.thing('event', 0, 0, { prompt: 'Auf das Klopfen hören', hold: 0.5, radius: 1.2, data: { event: 'under_knock' } });
    for (let k = 0; k < 3; k++) s.thing('rune_plate', (k - 1) * 2.3, 2.9, { prompt: '', radius: 0.8, data: { of: 'under_knock', rune: k } }); s.put('chalk_wall', -2.9, -1.4, 0.4); s.put('barrel', 2.8, -1.2);
  },
  use(w, i, a) {
    if (i.state === 2) return; const m = memo<{ order?: number[]; step?: number }>(w, i); m.order ??= w.rng.shuffle([0, 1, 2]); m.step ??= 0; i.state = 1;
    offer({ w, a, i }, { text: `Hinter der Wand klopft jemand an ein Rohr: erst ${TONE[m.order[0]!]}, dann ${TONE[m.order[1]!]}, dann ${TONE[m.order[2]!]}. Antwortet mit denselben Tönen. Die linke Platte klingt tief, die mittlere mittel, die rechte hell.`, deals: [], decline: 'Verstanden' });
  },
  tick(w, i) {
    if (i.state !== 1) return; const m = memo<{ order: number[]; step: number; on?: number }>(w, i), l = own(w, i, 'rune_plate'), on = l.find((p) => w.players.some((h) => w.isAlive(h) && dist(h.x, h.z, p.x, p.z) < 0.9));
    if (!on) { m.on = undefined; return; } const k = on.data.rune as number; if (m.on === k) return; m.on = k; if (on.state === 1) return;
    fx(w, on, 'chime_ring', 'spirit', 3); noiseAt(w, on.x, on.z, 14);
    if (m.order[m.step] !== k) { m.step = 0; for (const p of l) p.state = 0; stalk(w, i, 'cellar_dweller', 1 + w.players.length, 7, i.roomId); tell(w, 'Das war der falsche Ton. Jetzt haben euch andere gehört!', 'bad'); return; }
    on.state = 1; if (++m.step < 3) return; i.state = 2; i.prompt = ''; for (const p of l) p.state = 2; storyAll(w, 'event_under_knock'); w.state.run.secrets++;
    everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, '„Da ist ja wirklich jemand!“, ruft es hinter der Wand.', 'epic'); blessing(w, p, { title: 'Antwort aus der Wand', text: 'Jemand hat hundert Jahre auf euch gewartet.' }); });
  },
});

// ---------------------------------------------------------------- Das letzte Brot
const breadDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'share', label: 'Es mit allen teilen', tone: 'good', desc: 'Alle werden zu 50 % geheilt, und jeder erhält 1 Trank.', run: () => { i.state = 2; for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp * 0.5); everyone(w, (p) => { p.potions++; w.toast(p.id, 'Es ist steinhart, aber es riecht noch nach Brot.', 'good'); }); storyAll(w, 'event_under_bread'); } },
  { id: 'leave', label: 'Greta einen Trank dazustellen', tone: 'spirit', desc: 'Preis: 1 Trank. Dafür: ein Segen mit einem Rang mehr für dich und ein Segen für alle anderen.', block: lacks.potion, run: ({ a }) => { a.potions--; i.state = 2; fx(w, i, 'soul_release', 'spirit', 3); storyAll(w, 'event_under_bread'); everyone(w, (p) => blessing(w, p, { extra: p.id === a.id ? 1 : 0, title: 'Gretas Dank' })); } },
  { id: 'money', label: 'Das Geld aus der Dose nehmen', tone: 'bad', desc: `Jeder von euch: ${scaled(w, 10)} Glockenmessing. Der Schellenträger hört die Münzen klimpern.`, run: () => { i.state = 2; dropForAll(w, 'bellbrass', 10, i.x, i.z); stalk(w, i, 'bell_bearer', 1 + (w.players.length > 2 ? 1 : 0), 8, i.roomId); stalk(w, i, 'cellar_dweller', 2, 6, i.roomId); storyAll(w, 'event_under_bread'); tell(w, 'Es klimpert, und schon läutet eine Schelle.', 'bad'); } },
];
addEvent({
  id: 'under_bread', name: 'Das letzte Brot', room: 'event', weight: 5, regions: IN,
  keep: { /* verbraucht oder nicht */ },
  place(s) { s.paint(3, GROUND.tile, 0.4); centerpiece(s, 'table'); s.thing('event', 0, 0, { prompt: 'An den Tisch treten', hold: 0.5, radius: 1.1, data: { event: 'under_bread' } }); s.put('hearth', 0, -2.8); s.put('flour_sacks', -2.5, -1.6, 0.3); s.put('candles', 1.7, 0.3); s.put('stump', -1.4, 1.1, 0, { scale: 0.7 }); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'Auf dem Tisch liegt ein kleines Brot, daneben steht eine Dose mit Geld. Greta, die Bäckerin, hat dazugeschrieben: „Das letzte. Bitte gerecht teilen.“', deals: breadDeals(c), decline: 'Es liegen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, breadDeals); },
});

// ---------------------------------------------------------------- Die Namenswand
const nameDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'read', label: 'Die Namen laut vorlesen', tone: 'spirit', desc: `Das hört man weit: Gegner kommen. Danach: ${xpFor(w, a.id, 80)} Erfahrung und +8 % Schaden bis Laufende für jeden.`, block: () => (i.state === 0 ? null : 'ihr lest schon'), run: () => { i.state = 1; i.prompt = ''; noiseAt(w, i.x, i.z, 26); storyAll(w, 'event_under_names'); startFight(w, i.roomId, { kind: 'trial', waves: [compose(w, waveBudget(w, depthOf(w, i), 0.8), depthOf(w, i))], onDone: () => { i.state = 2; fx(w, i, 'soul_release', 'spirit', 4); everyone(w, (p) => { giveXp(w, p.id, 80); runEffect(w, p, 'w_might', 0.08); w.toast(p.id, 'Hinter jedem Namen steht jetzt ein kleiner Haken.', 'epic'); }); } }); } },
  { id: 'candle', label: 'Eine Kerze anzünden', tone: 'fire', desc: 'Du allein: Du wirst voll geheilt und erhältst +5 % Höchstleben bis Laufende. Es bleibt ruhig.', block: () => (i.state === 0 ? null : 'ihr lest schon'), run: (c) => { finish(c); runEffect(w, c.a, 'w_vigor', 0.05); w.heal(null, c.a, c.a.stats.maxHp); storyAll(w, 'event_under_names'); } },
];
addEvent({
  id: 'under_names', name: 'Die Namenswand', room: 'event', weight: 5, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(3, GROUND.stone, 0.4); centerpiece(s, 'chalk_wall', 0, { variant: 1 }); s.thing('event', 0, 0, { prompt: 'Die Namen lesen', hold: 0.5, radius: 1.5, data: { event: 'under_names' } }); s.put('candle_wall', -2.6, -0.6, 0.3); s.put('candle_wall', 2.6, -0.6, -0.3, { variant: 1 }); s.put('candles', -1.2, 1.4); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0 && !spent(c, 'Deine Kerze brennt schon.')) offer(c, { text: 'An der Wand stehen sechzig Namen, mit Kreide geschrieben. Jeden Morgen hat jemand abgehakt, wer noch aufgewacht ist. Die letzte Spalte ist leer.', deals: nameDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, nameDeals); },
});

// ---------------------------------------------------------------- Der verschüttete Gang: Graben ist laut
const DIG = 22;
interface Dig { dug?: number; wave?: number; foes?: number[] }
const digDeals = ({ w, a, i }: Ctx): Deal[] => [{ id: 'dig', label: 'Den Gang freigraben', tone: 'bad', desc: `Einer von euch muss ${DIG} Sekunden lang am Geröll stehen und graben. Das ist laut, und Gegner kommen. Dafür: ${scaled(w, 12)} Glockenmessing, ${xpFor(w, a.id, 60)} Erfahrung und eine Truhe.`, block: () => (i.state === 0 ? null : 'ihr grabt schon'), run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Dig>(w, i), { dug: 0, wave: 0, foes: [] }); tell(w, 'Bleibt am Geröll, sonst geht es nicht voran!', 'info'); } }];
addEvent({
  id: 'under_dig', name: 'Der verschüttete Gang', room: 'event', weight: 5, regions: IN,
  keep: { /* das Geröll liegt wieder da */ },
  place(s) { s.paint(3.2, GROUND.dirt, 0.8); centerpiece(s, 'dug_earth', 0, { scale: 1.3 }); s.thing('event', 0, 0, { prompt: 'Das Geröll ansehen', hold: 0.5, radius: 1.3, data: { event: 'under_dig' } }); s.put('prop_beam', -2.3, -1.2, 0.2); s.put('prop_beam', 2.3, -1.3, -0.2, { variant: 1 }); s.put('rubble', 1.8, 0.7); s.put('weapon_rack', -2.4, 0.9, 0.7, { scale: 0.8 }); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'Hier haben die Leute einen Gang gegraben, und kurz vor dem Ende ist die Decke eingestürzt. Dahinter funkelt Glockenmessing. Graben macht allerdings Lärm.', deals: digDeals(c), decline: 'Lieber leise bleiben' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, digDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Dig>(w, i) as Required<Dig>, n = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < 3.2).length; m.foes = foesLeft(w, m.foes);
    if (n) { m.dug += dt * (1 + (n - 1) * 0.25); if (w.state.tick % 40 === 0) { noiseAt(w, i.x, i.z, 20); fx(w, i, 'dirt_burst', 'physical', 1.6); } } i.progress = Math.min(1, m.dug / DIG);
    if (m.wave < 3 && m.dug >= [1, 8, 15][m.wave]!) { const h = Math.min(4, w.players.length); m.foes.push(...stalk(w, i, m.wave === 1 ? 'cave_bat' : 'cellar_dweller', 1 + h, 8, i.roomId), ...(m.wave ? stalk(w, i, 'tunnel_digger', m.wave > 1 && h > 2 ? 2 : 1, 9, i.roomId) : [])); m.wave++; }
    if (m.dug < DIG) return; i.state = 2; storyAll(w, 'event_under_dig'); dropForAll(w, 'bellbrass', 12, i.x, i.z); const r = roomById(w, i.roomId); spawnChest(w, i.roomId, r?.x ?? i.x, r?.z ?? i.z, 2); healOrb(w, i.x, i.z, 0.2); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Frische Luft! Der Gang ist offen.', 'epic'); });
  },
});

// ---------------------------------------------------------------- Der Brunnenschacht: ein Stein lockt sie weg
const wellDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'stone', label: 'Einen großen Stein hineinwerfen', tone: 'neutral', desc: 'Es kracht gewaltig. Ein Viertel aller Gegner, die auf der Karte noch warten, fällt auf den Lärm herein und stürzt in den Schacht.', run: () => {
    i.state = 2; i.data.stone = true; w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 }); fx(w, i, 'dirt_burst', 'physical', 3); storyAll(w, 'event_under_well');
    const idle = w.state.actors.filter((f) => f.team === 'foes' && !f.dead && !f.boss && !f.midboss && !f.elite.length && !f.mem.alert); for (const f of w.rng.shuffle([...idle]).slice(0, Math.ceil(idle.length / 4))) { f.hp = 0; f.dead = true; } tell(w, 'Tief unten poltert es. Und dann poltert es noch ein paar Mal.', 'good');
  } },
  { id: 'drink', label: 'Wasser heraufholen', tone: 'good', desc: 'Du allein: Deine Tränke werden auf mindestens 3 aufgefüllt.', block: ({ a }) => (a.potions >= 3 ? 'du hast schon genug Tränke' : null), run: (c) => { finish(c); c.a.potions = 3; storyAll(w, 'event_under_well'); w.toast(c.a.id, 'Das Wasser ist eiskalt und schmeckt nach Stein.', 'good'); } },
];
addEvent({
  id: 'under_well', name: 'Der Brunnenschacht', room: 'event', weight: 4, regions: IN,
  keep: { own: { done: flag }, data: { stone: flag } },
  place(s) { s.paint(3, GROUND.stone, 0.5); centerpiece(s, 'well', 0, { scale: 1.1 }); s.thing('event', 0, 0, { prompt: 'In den Brunnen schauen', hold: 0.4, radius: 1.5, data: { event: 'under_well' } }); s.put('rock', 2.2, -0.6); s.put('rock', 2.7, 0.4, 0, { scale: 0.8 }); s.put('barrel', -2.3, -0.9); s.put('urn', -2, 0.6); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2 && !spent(c, 'Du hast schon getrunken.')) offer(c, { text: 'Der Brunnen ist so tief, dass man den Grund nicht sieht. Flüstert ihr hinein, kommt ein lautes Echo zurück. Was hier hineinfällt, hört man überall.', deals: wellDeals(c), decline: 'Leise weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, wellDeals); },
});

// ---------------------------------------------------------------- Die Strickerin
const sockDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'wear', label: 'Die Filzsohlen anziehen', tone: 'spirit', desc: 'Du allein: Deine Schritte und Ausweichrollen sind bis Laufende nur noch halb so weit zu hören.', run: (c) => { finish(c); c.a.mem.softSoles = 0.5; storyAll(w, 'event_under_socks'); w.toast(c.a.id, '„Größe zweiundvierzig? Hab ich mir gedacht.“', 'epic'); } },
  { id: 'gold', label: 'Ihr neue Wolle bezahlen', tone: 'neutral', desc: `Preis: ${price(w, 90)} Gold. Dafür: ein Segen für dich.`, block: lacks.gold(price(w, 90)), run: (c) => { finish(c); payRes(w, c.a, 'gold', price(w, 90)); storyAll(w, 'event_under_socks'); blessing(w, c.a, { title: 'Warm gestrickt' }); } },
];
addEvent({
  id: 'under_socks', name: 'Die Strickerin', room: 'event', weight: 4, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2.8, GROUND.wood, 0.4); s.thing('lost_soul', 0, 0, { prompt: 'Die Strickerin ansprechen', hold: 0.4, radius: 0.9, data: { event: 'under_socks' } }); s.put('laundry', 0, -2.3, 0); s.put('sacks', -1.9, 0.5, 0.4, { scale: 0.8 }); s.put('candles', 1.6, 0.4); s.put('stump', 1.4, -0.8, 0, { scale: 0.7 }); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon etwas von ihr bekommen.')) offer(c, { speaker: 'Strickerin', tone: 'neutral', text: '„Zum Stricken braucht man kein Licht. Aber eure Stiefel! Die hört man ja bis zum Rathaus. Ich habe hier noch ein Paar weiche Sohlen aus Filz.“', deals: sockDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, sockDeals); },
});

// ---------------------------------------------------------------- Das Ratsbuch
const voteDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'open', label: 'Für „Aufschließen“ stimmen', tone: 'good', desc: 'Jeder von euch: +10 % Angriffstempo und +6 % Lauftempo bis Laufende. Damals waren nur drei dafür, und das hat nicht gereicht.', run: () => { i.state = 2; everyone(w, (p) => runEffect(w, p, 'w_swift', 0.1)); storyAll(w, 'event_under_vote'); fx(w, i, 'seal_break', 'arcane', 3); tell(w, 'Auf der Seite steht jetzt: „Dafür: drei“ und darunter eure Stimmen.', 'epic'); } },
  { id: 'share', label: 'Die Ratskasse mitnehmen', tone: 'neutral', desc: `Jeder von euch: ${scaled(w, 260)} Gold. Ein Balkenträger passt auf die Kasse auf.`, run: () => { i.state = 2; dropForAll(w, 'gold', 260, i.x, i.z); stalk(w, i, 'beam_carrier', 1, 8, i.roomId); storyAll(w, 'event_under_vote'); tell(w, '„Das gehört der Stadt!“, brummt es hinter euch.', 'bad'); } },
];
addEvent({
  id: 'under_vote', name: 'Das Ratsbuch', room: 'event', weight: 4, regions: IN,
  keep: { /* verbraucht oder nicht */ },
  place(s) { s.paint(3, GROUND.tile, 0.4); centerpiece(s, 'lectern'); s.thing('event', 0, 0, { prompt: 'Das Ratsbuch lesen', hold: 0.5, radius: 1.1, data: { event: 'under_vote' } }); s.put('banner', -2.3, -1.6); s.put('banner', 2.3, -1.6); s.put('candles', 1.4, -0.3); s.put('stump', -1.8, 0.8, 0, { scale: 0.75 }); s.put('stump', 1.9, 1, 0, { scale: 0.75 }); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'Das letzte Blatt im Ratsbuch: „Sollen wir die Kellertür aufschließen? Dafür: drei. Dagegen: sechs.“ Osric war dagegen. Daneben hat er später geschrieben: „Das war falsch.“ Neben dem Buch steht die Kasse des Rats.', deals: voteDeals(c), decline: 'Das Buch zuklappen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, voteDeals); },
});
export const UNDER_EVENTS = ['sleepers', 'knock', 'bread', 'names', 'dig', 'well', 'socks', 'vote'].map((k) => `under_${k}`);

