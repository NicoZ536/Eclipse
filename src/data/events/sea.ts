/** Zehn Ereignisse der vier Inseln. Einige hängen an Ebbe und Flut, alle an den Leuten, die hier gestrandet sind. */
import { exact } from '../../core/exact';
import { GROUND } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { dropForAll, giveXp, xpFor, healOrb, pay, runEffect, spawnChest, storyAll } from '../../sim/world/api';
import { addEvent } from '../../sim/world/events/registry';
import { flag, int, num } from '../../sim/world/events/keep';
import { ebbing } from '../enemies/mistsea';
import { blessing, bleed, centerpiece, depthOf, everyone, finish, foesLeft, fx, gain, lacks, memo, offer, price, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

const IN: ['mistsea'] = ['mistsea'];
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'info') => { for (const p of w.players) w.toast(p.id, text, tone); };
const crowd = (w: World, n: number) => Math.min(5, n + w.players.length);

// ---------------------------------------------------------------- Flaschenpost
const bottleDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'dig', label: 'Am Kreuz graben', tone: 'good', desc: `Dafür: eine Truhe. ${['Drei', 'Vier', 'Fünf'][Math.min(3, w.players.length) - 1]} Matrosen liegen dort und wollen sie behalten.`, run: () => { i.state = 2; storyAll(w, 'event_sea_bottle'); fx(w, i, 'salvage', 'physical', 2); spawnChest(w, i.roomId, i.x + 1.6, i.z + 1.6, depthOf(w, i) > 0.5 ? 3 : 2); stalk(w, i, 'wreck_sailor', crowd(w, 2), 6, i.roomId); say(w, '„Das ist unsere Kiste!“', 'bad'); } },
  { id: 'keep', label: 'Den Brief mitnehmen', tone: 'neutral', desc: `Jeder von euch: ${xpFor(w, a.id, 45)} Erfahrung. Reesa gibt ihn der Familie, wenn sie jemanden findet.`, run: () => { i.state = 2; storyAll(w, 'event_sea_bottle'); everyone(w, (p) => giveXp(w, p.id, 45)); say(w, 'Ihr steckt den Brief ein.', 'good'); } },
];
addEvent({
  id: 'sea_bottle', name: 'Flaschenpost', room: 'event', weight: 5, regions: IN,
  keep: {},
  place(s) { s.paint(2.6, GROUND.dirt, 0.8); centerpiece(s, 'driftwood', 0.4); s.thing('event', 0, 0, { prompt: 'Die Flasche öffnen', hold: 0.6, radius: 1.2, data: { event: 'sea_bottle' } }); s.put('shells', 1.7, 0.9); s.put('kelp', -1.9, 0.6); s.put('sea_stack', -2.2, -1.9, 0, { scale: 0.6 }); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'In der Flasche steckt ein Brief: „Lieber Bruder, wir haben eine Insel gefunden, und es geht uns gut. Unser Erspartes liegt unter dem Kreuz im Sand. Komm nach!“ Darunter ist ein Kreuz gezeichnet, genau hier.', deals: bottleDeals(c), decline: 'Die Flasche liegen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, bottleDeals); },
});

// ---------------------------------------------------------------- Das volle Netz: ziehen, bis es an Land ist
const PULL = 18;
interface Haul { on?: boolean; t?: number; wave?: number; foes?: number[] }
const netDeals = ({ w, i }: Ctx): Deal[] => [{ id: 'pull', label: 'Das Netz an Land ziehen', tone: 'good', desc: `Bleibt ${PULL} Sekunden am Netz. Je mehr ziehen, desto schneller geht es. Krabben und Aale kommen mit heraus. Dafür: ${scaled(w, 8)} Nebelbernstein und 1 Trank für jeden.`, block: () => (i.state === 0 ? null : 'ihr zieht schon'), run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Haul>(w, i), { t: 0, wave: 0, foes: [] }); say(w, 'Haltet das Netz fest und bleibt dicht dabei!'); } }];
addEvent({
  id: 'sea_net', name: 'Das volle Netz', room: 'event', weight: 5, regions: IN,
  keep: { all: { t: num(0, PULL), wave: int(0, 3) }, live(_w, i, m) { i.prompt = ''; m.t ??= 0; m.wave ??= 0; m.foes = []; i.progress = m.t / PULL; return true; } },
  place(s) { s.paint(2.8, GROUND.shallow, 0.6); centerpiece(s, 'fish_rack', 0, { scale: 1.1 }); s.thing('event', 0, 0, { prompt: 'Das Netz ansehen', hold: 0.4, radius: 1.3, data: { event: 'sea_net' } }); s.put('mooring', 1.8, 0.4); s.put('barrel', -1.9, -0.8); s.put('kelp', 0.9, 1.9); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'Ein Netz hängt halb im Wasser, und es zappelt darin. Es ist so schwer, dass die Fischer es liegen gelassen haben.', deals: netDeals(c), decline: 'Es liegen lassen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, netDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Haul>(w, i) as Required<Haul>, near = w.heroes.filter((h) => w.isAlive(h) && exact.hypot(h.x - i.x, h.z - i.z) < 5).length; m.foes = foesLeft(w, m.foes);
    m.t = near ? m.t + dt * (1 + 0.25 * (near - 1)) : Math.max(0, m.t - dt * 0.5); i.progress = Math.min(1, m.t / PULL);
    if (m.wave < 3 && m.t >= [1, 6, 12][m.wave]!) { m.foes.push(...stalk(w, i, m.wave === 1 ? 'shell_crab' : 'creek_eel', m.wave === 1 ? 1 : Math.min(3, w.players.length), 6, i.roomId)); m.wave++; }
    if (m.t < PULL) return; i.state = 2; storyAll(w, 'event_sea_net'); fx(w, i, 'salvage', 'physical', 3); dropForAll(w, 'seaamber', 8, i.x, i.z); everyone(w, (p) => { p.potions++; }); say(w, 'Geschafft! Zwischen den Fischen liegen Bernstein und ein paar Tränke. (+1 Trank)', 'epic');
  },
});

// ---------------------------------------------------------------- Der Nebel zählt mit: eine Rechenaufgabe aus Glockenschlägen
const bellDeals = ({ w, i }: Ctx): Deal[] => {
  const right = () => { i.state = 2; storyAll(w, 'event_sea_bell'); fx(w, i, 'bell_ring', 'spirit', 4); say(w, 'Richtig! Der Klang trägt weit, und irgendwo antwortet ein Schiff.', 'epic'); everyone(w, (p) => blessing(w, p, { title: 'Antwort aus dem Nebel' })); };
  const wrong = () => { i.state = 2; storyAll(w, 'event_sea_bell'); fx(w, i, 'bell_ring', 'spirit', 4); stalk(w, i, 'fog_singer', 1, 7, i.roomId); stalk(w, i, 'wreck_sailor', crowd(w, 1), 6, i.roomId); say(w, 'Falsch! Der Klang lockt die Ertrunkenen an.', 'bad'); };
  return [{ id: 'one', label: 'Einmal läuten', desc: 'Einmal heißt: Fahrt weiter.', run: wrong }, { id: 'two', label: 'Zweimal läuten', desc: 'Zweimal heißt: Kommt hierher.', run: right }, { id: 'three', label: 'Dreimal läuten', desc: 'Dreimal heißt: Vorsicht, Felsen.', run: wrong }];
};
addEvent({
  id: 'sea_bell', name: 'Die Hafenglocke', room: 'event', weight: 5, regions: IN,
  keep: {},
  place(s) { s.paint(2.6, GROUND.tile, 0.6); centerpiece(s, 'bell_tower', 0, { scale: 0.62 }); s.thing('event', 0, 0, { prompt: 'An der Glocke ziehen', hold: 0.5, radius: 1.3, data: { event: 'sea_bell' } }); s.put('buoy', 2.1, 0.7); s.put('lantern', -2, 0.4); s.put('rock', -1.7, -1.8); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { text: 'Neben der Glocke steht auf einer Tafel: „Wer ein Schiff in den Hafen rufen will, läutet so, dass es herkommt. Wer falsch läutet, bekommt anderen Besuch.“ Wie oft läutet ihr?', deals: bellDeals(c), decline: 'Nicht läuten' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, bellDeals); },
});

// ---------------------------------------------------------------- Die warme Räucherhütte
const smokeDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'eat', label: 'Einen Hering essen', tone: 'good', desc: 'Du allein: Du wirst zu 60 % geheilt und erhältst +8 % Höchstleben bis Laufende.', run: (c) => { finish(c); runEffect(w, c.a, 'w_vigor', 0.08); w.heal(null, c.a, c.a.stats.maxHp * 0.6); storyAll(w, 'event_sea_smoke'); w.toast(c.a.id, 'Der Hering ist hervorragend. Du riechst jetzt sehr nach Hering.', 'good'); } },
  { id: 'pack', label: 'Proviant einpacken', tone: 'neutral', desc: `Preis: ${price(w, 40)} Gold in die Schale. Du allein: 2 Tränke.`, block: lacks.gold(price(w, 40)), run: (c) => { if (!pay(w, c.a.id, 'gold', price(w, 40))) return; finish(c); c.a.potions += 2; storyAll(w, 'event_sea_smoke'); w.toast(c.a.id, 'Der Räuchermeister hat Kräutersud danebengestellt. (+2 Tränke)', 'good'); } },
  { id: 'smoke', label: 'Dich in den Rauch stellen', tone: 'fire', desc: 'Du allein: bis Laufende +10 % Rüstung und +2,5 % Widerstand, aber −5 % Höchstleben.', run: (c) => { finish(c); runEffect(w, c.a, 'w_ward', 0.05); runEffect(w, c.a, 'w_frail', 0.05); storyAll(w, 'event_sea_smoke'); w.toast(c.a.id, 'Du hustest, aber deine Jacke ist jetzt so zäh wie Leder.', 'good'); } },
];
addEvent({
  id: 'sea_smoke', name: 'Die warme Räucherhütte', room: 'event', weight: 4, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2.6, GROUND.wood, 0.4); centerpiece(s, 'smoke_hut'); s.thing('event', 0, 0, { prompt: 'In die Hütte sehen', hold: 0.4, radius: 1.7, data: { event: 'sea_smoke' } }); s.put('fish_rack', -2.3, -0.4, 0.4); s.put('firewood', 2.1, 0.2); s.put('barrel', 1.7, 1.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast dir schon etwas genommen.')) offer(c, { text: 'Hier räuchert jemand Heringe. An der Tür hängt ein Zettel: „Bin fischen. Wer Hunger hat, nimmt sich etwas. Wer viel nimmt, zahlt.“', deals: smokeDeals(c), decline: 'Nichts nehmen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, smokeDeals); },
});

// ---------------------------------------------------------------- Der Steuermann, der auf Befehl wartet
const mateDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'truth', label: 'Ihm sagen, dass die Küste sicher ist', tone: 'good', desc: `Dafür: ein Segen und ${xpFor(w, a.id, 50)} Erfahrung für jeden. Er geht danach nach Hause.`, run: () => { i.state = 2; i.prompt = ''; storyAll(w, 'event_sea_mate'); fx(w, i, 'soul_release', 'spirit', 3); everyone(w, (p) => { giveXp(w, p.id, 50); blessing(w, p, { title: 'Der letzte Befehl' }); }); } },
  { id: 'chart', label: 'Seine Seekarte erklären lassen', tone: 'neutral', desc: 'Dafür: Ihr seht bis Laufende die ganze Karte, und jeder erhält +5 % kritische Trefferchance.', run: () => { i.state = 2; i.prompt = ''; storyAll(w, 'event_sea_mate'); w.state.run.discovered = w.map.rooms.map((r) => r.id); everyone(w, (p) => runEffect(w, p, 'w_focus', 0.05)); fx(w, i, 'soul_release', 'spirit', 2); say(w, 'Er zeigt euch jede Sandbank. Auf eurer Karte sind jetzt alle Orte eingezeichnet.', 'epic'); } },
];
addEvent({
  id: 'sea_mate', name: 'Der Steuermann', room: 'event', weight: 4, regions: IN,
  keep: {},
  place(s) { s.paint(2.6, GROUND.wood, 0.4); s.thing('lost_soul', 0, 0, { prompt: 'Den Steuermann ansprechen', hold: 0.4, radius: 0.9, data: { event: 'sea_mate' } }); s.put('mast', 0, -2.2, 0.3, { scale: 0.8 }); s.put('crate', -1.8, -0.6, 0.5); s.put('lantern', 1.9, -0.7); },
  use(w, i, a) { const c = { w, a, i }; if (i.state !== 2) offer(c, { speaker: 'Steuermann', tone: 'sad', text: '„Ich warte auf den Befehl zum Auslaufen. Kapitänin Runa hat gesagt: erst, wenn die Küste sicher ist. Das ist jetzt hundert Jahre her. Habt ihr einen Befehl für mich?“', deals: mateDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, mateDeals); },
});

// ---------------------------------------------------------------- Ein Licht am Strand: Laterne oder Köder
interface Trap { foes?: number[] }
const lightDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'near', label: 'Zum Licht gehen', tone: 'bad', desc: 'Es ist eine Falle: Zwei Irrlichtfischer und ihre Helfer lauern dort. Besiegt sie, dann gehört euch ihre Truhe.', block: () => (i.state === 0 ? null : 'die Falle ist schon zugeschnappt'), run: () => { i.state = 1; i.prompt = ''; const f = [...stalk(w, i, 'lure_fisher', 2, 7, i.roomId), ...stalk(w, i, 'creek_eel', w.players.length, 5, i.roomId)]; memo<Trap>(w, i).foes = f; fx(w, i, 'lure_flare', 'spirit', 2); say(w, 'Das Licht war ein Köder! Die Fischer springen aus dem Schilf!', 'bad'); } },
  { id: 'cut', label: 'Die Schnur durchschneiden', tone: 'neutral', desc: `Jeder von euch: ${scaled(w, 4)} Nebelbernstein, denn daraus ist der Köder gemacht.`, block: () => (i.state === 0 ? null : 'die Falle ist schon zugeschnappt'), run: () => { i.state = 2; storyAll(w, 'event_sea_light'); fx(w, i, 'lure_flare', 'spirit', 1.5); dropForAll(w, 'seaamber', 4, i.x, i.z); say(w, 'Ihr habt den Köder. Im Schilf flucht ein Irrlichtfischer.', 'good'); } },
];
addEvent({
  id: 'sea_light', name: 'Das Licht am Strand', room: 'event', weight: 4, regions: IN,
  keep: {},
  place(s) { s.paint(2.8, GROUND.shallow, 0.7); s.thing('event', 0, 0, { prompt: 'Das Licht ansehen', hold: 0.4, radius: 1.3, data: { event: 'sea_light' } }); centerpiece(s, 'lantern'); s.put('reeds', 1.5, -1.2); s.put('reeds', -1.7, -1); s.put('kelp', 1.3, 1.4); s.put('driftwood', -1.9, 1, 0.7); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { text: 'Eine Laterne steht allein im seichten Wasser. Sie schaukelt, obwohl kein Wind weht, und eine dünne Schnur führt ins Schilf.', deals: lightDeals(c), decline: 'Abstand halten' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, lightDeals); },
  tick(w, i) { if (i.state !== 1) return; const m = memo<Trap>(w, i); if ((m.foes = foesLeft(w, m.foes ?? [])).length) return; i.state = 2; storyAll(w, 'event_sea_light'); spawnChest(w, i.roomId, i.x, i.z + 1.5, 3); everyone(w, (p) => giveXp(w, p.id, 40)); say(w, 'Die Fischer haben ihre Beute gut versteckt. Jetzt gehört sie euch.', 'epic'); },
});

// ---------------------------------------------------------------- Drei Galionsfiguren
const figure = (id: string, label: string, desc: string, eff: 'w_might' | 'w_ward' | 'w_swift', v: number, line: string) => (w: World): Deal => ({ id, label, desc: `Preis: 8 % deines Höchstlebens. Du allein: ${desc} bis Laufende.`, block: lacks.blood(0.08), run: (c) => { bleed(w, c.a, 0.08); finish(c); runEffect(w, c.a, eff, v); storyAll(w, 'event_sea_figures'); fx(w, c.i, 'soul_release', 'arcane', 2); w.toast(c.a.id, line, 'good'); } });
const FIGURES = [figure('lion', 'Den Löwen berühren', '+8 % Schaden', 'w_might', 0.08, 'Das Holz ist warm. Dein Griff wird fester.'), figure('turtle', 'Die Schildkröte berühren', '+16 % Rüstung und +4 % Widerstand', 'w_ward', 0.08, 'Du fühlst dich, als hättest du ein Haus auf dem Rücken.'), figure('fish', 'Den fliegenden Fisch berühren', '+8 % Angriffstempo und +5 % Lauftempo', 'w_swift', 0.08, 'Du fühlst dich leicht und schnell.')];
const figureDeals = ({ w }: Ctx): Deal[] => FIGURES.map((f) => f(w));
addEvent({
  id: 'sea_figures', name: 'Drei Galionsfiguren', room: 'event', weight: 5, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2.8, GROUND.wood, 0.4); centerpiece(s, 'figurehead'); s.put('figurehead', -2, -0.5, 0.4, { scale: 0.9, tall: true }); s.put('figurehead', 2, -0.5, -0.4, { scale: 0.9, tall: true }); s.thing('event', 0, 0, { prompt: 'Die Figuren ansehen', hold: 0.4, radius: 1.7, data: { event: 'sea_figures' } }); s.put('candles', -1.1, 0.9); s.put('candles', 1.1, 0.9); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon eine Figur berührt. Mehr als eine darf keiner.')) offer(c, { text: 'Drei Figuren vom Bug alter Schiffe: ein Löwe, eine Schildkröte und ein fliegender Fisch. Seeleute haben früher eine davon berührt, bevor sie losgefahren sind, und dabei einen Tropfen Blut gegeben.', deals: figureDeals(c), decline: 'Keine berühren' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, figureDeals); },
});

// ---------------------------------------------------------------- Krabbenrennen
const raceDeals = ({ w, i }: Ctx): Deal[] => {
  const stake = price(w, 60), bet = (c: Ctx, k: number) => { if (!pay(w, c.a.id, 'gold', stake)) return; finish(c); storyAll(w, 'event_sea_race'); const won = w.rng.int(0, 1) === k; fx(w, i, 'shell_clang', 'physical', 2); if (won) gain(w, c.a, 'gold', stake * 2); w.toast(c.a.id, won ? `Deine Krabbe gewinnt! Du bekommst ${stake * 2} Gold.` : 'Deine Krabbe läuft im Kreis. Der Einsatz ist weg.', won ? 'epic' : 'bad'); };
  return [{ id: 'left', label: 'Auf Kneifer setzen', desc: `Einsatz: ${stake} Gold. Gewinnt Kneifer, bekommst du das Doppelte. Beide gewinnen gleich oft.`, block: lacks.gold(stake), run: (c) => bet(c, 0) }, { id: 'right', label: 'Auf Seitwärts-Emma setzen', desc: `Einsatz: ${stake} Gold. Gewinnt Emma, bekommst du das Doppelte. Beide gewinnen gleich oft.`, block: lacks.gold(stake), run: (c) => bet(c, 1) }];
};
addEvent({
  id: 'sea_race', name: 'Krabbenrennen', room: 'event', weight: 3, regions: IN,
  keep: { own: { done: flag } },
  place(s) { s.paint(2.6, GROUND.dirt, 0.6); centerpiece(s, 'table', 0); s.thing('event', 0, 0, { prompt: 'Beim Krabbenrennen zusehen', hold: 0.4, radius: 1.2, data: { event: 'sea_race' } }); s.put('shells', -1.5, 0.9); s.put('shells', 1.4, 1.1); s.put('crate', -2, -0.7, 0.3); s.put('barrel', 2, -0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon gesetzt. Kneifer und Emma brauchen eine Pause.')) offer(c, { text: 'Auf dem Tisch laufen zwei Krabben um die Wette, Kneifer und Seitwärts-Emma. Die Kinder von Heringsholm haben die Bahn gemalt. Daneben steht eine Kasse.', deals: raceDeals(c), decline: 'Nur zusehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, raceDeals); },
});

// ---------------------------------------------------------------- Das Kind im Laderaum: Fiete lebt und will nach Hause
interface Guard { wave?: number; foes?: number[]; rest?: number }
const kidDeals = ({ w, a, i }: Ctx): Deal[] => [{ id: 'guard', label: 'Den Jungen beschützen', tone: 'good', desc: `Drei Gruppen von Ertrunkenen kommen, um ihn zu holen. Haltet sie auf. Dafür: ein Segen, ${xpFor(w, a.id, 70)} Erfahrung und Heilung für alle.`, block: () => (i.state === 0 ? null : 'der Kampf läuft schon'), run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Guard>(w, i), { wave: 0, foes: [], rest: 1.2 }); say(w, 'Fiete zieht die Luke zu. „Sagt Bescheid, wenn sie weg sind!“'); } }];
const SQUADS = [['wreck_sailor', 2], ['storm_gull', 2], ['wreck_sailor', 3]] as const;
addEvent({
  id: 'sea_child', name: 'Der Junge im Laderaum', room: 'event', weight: 4, regions: IN,
  keep: { all: { wave: int(0, SQUADS.length) }, live(_w, i, m) { i.prompt = ''; m.wave = Math.max(0, (m.wave ?? 0) - 1); /* die letzte Gruppe kommt noch einmal */ m.foes = []; m.rest = 1.4; return true; } },
  place(s) { s.paint(2.8, GROUND.wood, 0.4); centerpiece(s, 'ship_rib'); s.thing('event', 0, 0, { prompt: 'An die Luke klopfen', hold: 0.5, radius: 1.7, data: { event: 'sea_child' } }); s.put('crate', -1.8, 0.6, 0.2); s.put('barrel', 1.9, 0.4); s.put('sacks', 1.4, -1.6); },
  use(w, i, a) { const c = { w, a, i }; if (i.state === 0) offer(c, { speaker: 'Stimme unter Deck', tone: 'surprised', text: '„Ich bin Fiete, ich bin sieben! Ich wollte nur Muscheln sammeln, und jetzt wollen die Ertrunkenen mich mitnehmen. Könnt ihr sie wegjagen? Dann laufe ich nach Hause nach Heringsholm!“', deals: kidDeals(c), decline: 'Gleich wiederkommen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, kidDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Guard>(w, i) as Required<Guard>; m.foes = foesLeft(w, m.foes); i.progress = Math.min(0.99, (m.wave - (m.foes.length ? 1 : 0)) / SQUADS.length); if (m.foes.length || (m.rest -= dt) > 0) return;
    if (m.wave < SQUADS.length) { const [id, n] = SQUADS[m.wave]!; m.foes.push(...stalk(w, i, id, Math.min(5, n + w.players.length - 1), 7, i.roomId)); if (m.wave === 2) m.foes.push(...stalk(w, i, 'fog_singer', 1, 8, i.roomId)); m.wave++; m.rest = 1.4; return; }
    i.state = 2; i.progress = 1; storyAll(w, 'event_sea_child'); healOrb(w, i.x, i.z, 0.4); everyone(w, (p) => { giveXp(w, p.id, 70); blessing(w, p, { title: 'Fietes Glücksmuschel' }); }); say(w, '„Danke! Ich erzähle allen von euch!“ Fiete läuft los, so schnell er kann.', 'epic');
  },
});

// ---------------------------------------------------------------- Die versunkene Truhe: nur bei Ebbe zu heben
addEvent({
  id: 'sea_sunken', name: 'Die versunkene Truhe', room: 'event', weight: 5, regions: IN,
  keep: { secret: true },
  place(s) { s.paint(3, GROUND.shallow, 0.5); centerpiece(s, 'anchor'); s.thing('event', 0, 0, { prompt: 'Nach der Truhe tauchen', hold: 1, radius: 1.7, data: { event: 'sea_sunken' } }); s.put('kelp', -1.8, 0.7); s.put('kelp', 1.6, -1.1); s.put('shells', 1.7, 1.2); s.put('rock', -1.9, -1.4); },
  use(w, i, a) {
    if (i.state === 2) return; if (!ebbing(w)) { const t = w.state.run.sea ? Math.max(1, Math.ceil(w.state.run.sea.turn - w.state.time)) : 0; w.toast(a.id, `Ihr seht eine Truhe unter Wasser, aber es ist zu tief. In ${t} Sekunden kommt die Ebbe.`, 'info'); fx(w, i, 'boat_push', 'physical', 1.5); return; }
    i.state = 2; storyAll(w, 'event_sea_sunken'); fx(w, i, 'salvage', 'physical', 3); spawnChest(w, i.roomId, i.x, i.z + 1.4, 3); w.state.run.secrets++; say(w, 'Das Wasser ist weg, und die Truhe liegt frei!', 'epic'); stalk(w, i, 'shell_crab', w.players.length > 2 ? 2 : 1, 6, i.roomId);
  },
});
