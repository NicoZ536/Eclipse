import type { Kit } from '../../game/kit';
import type { AppEvents } from '../../../contracts/app';
import type { RunSummary } from '../../../contracts/meta';
import type { Actor, DialogSpec } from '../../../contracts/sim';
import type { ClassId } from '../../../contracts/ids';
import type { World } from '../../../sim/World';
import type { App } from '../../../app/App';
import { offerBoons } from '../../../sim/world/api';
import { originals } from '../../../pack/view/interface';
import { generateItem } from '../../../data/items/generate';
import { Rng } from '../../../core/rng';

export type Need = 'none' | 'game' | 'run' | 'hub';
export interface ScreenEntry { id: string; label: string; group: string; /** Wofür eine Szene laufen muss */ need: Need }
export type Device = 'mouse' | 'touch';
export interface UiPartApi { screens: readonly ScreenEntry[]; /** Zeigt einen Bildschirm; eine fehlende Szene startet von selbst. */ show(id: string): Promise<void>; /** Schließt alles, was `show` geöffnet hat */ close(): void; device(d: Device): void; safe(px: { l: number; r: number; t: number; b: number } | null): void; pick(on: boolean): void; /** Wortlaut des Spiels zu einem ersetzten Text */ original(n: Text): string }

const PANEL = (id: string, label: string, group = 'Fenster', need: Need = 'game'): ScreenEntry => ({ id: `panel:${id}`, label, group, need });
const SCREENS: readonly ScreenEntry[] = [
  { id: 'title', label: 'Hauptmenü', group: 'Menüs', need: 'none' }, { id: 'select', label: 'Spielstände', group: 'Menüs', need: 'none' }, { id: 'create', label: 'Neuer Wanderer', group: 'Menüs', need: 'none' }, { id: 'loading', label: 'Ladebild', group: 'Menüs', need: 'none' },
  { id: 'hud', label: 'Spielanzeige im Kampfgebiet', group: 'Im Spiel', need: 'run' }, { id: 'hubhud', label: 'Spielanzeige in der Zuflucht', group: 'Im Spiel', need: 'hub' }, { id: 'boss', label: 'Bossbalken', group: 'Im Spiel', need: 'run' }, { id: 'downed', label: 'Am Boden', group: 'Im Spiel', need: 'run' }, { id: 'dead', label: 'Tod', group: 'Im Spiel', need: 'run' }, { id: 'toasts', label: 'Meldungen', group: 'Im Spiel', need: 'game' }, { id: 'ask', label: 'Rückfrage', group: 'Im Spiel', need: 'game' },
  { id: 'boon', label: 'Segenswahl', group: 'Gespräche', need: 'run' }, { id: 'talk', label: 'Gespräch', group: 'Gespräche', need: 'game' }, { id: 'choice', label: 'Entscheidung', group: 'Gespräche', need: 'game' }, { id: 'merchant', label: 'Händler unterwegs', group: 'Gespräche', need: 'game' }, { id: 'lore', label: 'Schriftstück', group: 'Gespräche', need: 'game' },
  { id: 'won', label: 'Belohnung nach einem Sieg', group: 'Auswertung', need: 'none' }, { id: 'lost', label: 'Auswertung nach einer Niederlage', group: 'Auswertung', need: 'none' }, { id: 'cut', label: 'Verbindung abgerissen', group: 'Auswertung', need: 'none' },
  PANEL('inventory', 'Gepäck'), PANEL('character', 'Charakter'), PANEL('map', 'Karte'), PANEL('pause', 'Pause'), PANEL('settings', 'Einstellungen', 'Fenster', 'none'), PANEL('guide', 'Wegweiser', 'Fenster', 'none'), PANEL('news', 'Neuigkeiten', 'Fenster', 'none'), PANEL('friends', 'Freunde', 'Fenster', 'none'), PANEL('install', 'Als App einrichten', 'Fenster', 'none'),
  PANEL('smithy', 'Schmiede', 'Häuser', 'hub'), PANEL('archive', 'Archiv', 'Häuser', 'hub'), PANEL('sanctuary', 'Heiligtum', 'Häuser', 'hub'), PANEL('market', 'Markt', 'Häuser', 'hub'), PANEL('training', 'Übungsplatz', 'Häuser', 'hub'), PANEL('portal', 'Portal', 'Häuser', 'hub'), PANEL('board', 'Auftragstafel', 'Häuser', 'hub'), PANEL('harbor', 'Hafen', 'Häuser', 'hub'), PANEL('altar', 'Altar der vier Wege', 'Häuser', 'hub'),
];
const TALK: DialogSpec = { id: 'editor_talk', kind: 'talk', title: 'Maera', speaker: 'Maera', who: 'maera', tone: 'neutral', text: 'Setz dich ans Feuer, Wanderer. Der Weg nach Valtheris ist lang, und die Kälte kommt früh in diesem Jahr.', options: [{ id: 'more', label: 'Erzähl mir mehr davon' }, { id: 'close', label: 'Später' }] };
const CHOICE: DialogSpec = { id: 'editor_choice', kind: 'choice', title: 'Altar des Blutes', speaker: 'Altar', text: 'Der Stein ist warm. Etwas darunter wartet auf eine Gabe.', options: [{ id: 'a', label: 'Blut geben', desc: 'Preis: 20 % deines Lebens. Dafür: 1 Segen.', tone: 'bad' }, { id: 'b', label: 'Gold opfern', desc: 'Preis: 45 Gold. Dafür: 1 Trank. (du hast nur 12 Gold)', disabled: true }, { id: 'leave', label: 'Weitergehen' }] };
const MERCHANT: DialogSpec = { id: 'editor_merchant', kind: 'merchant', title: 'Wandernder Händler', speaker: 'Händler', text: 'Alles ehrlich erworben. Fast alles.', options: [{ id: 'potion', label: 'Heiltrank (30 Gold)', icon: 'potion' }, { id: 'chest', label: 'Versiegelte Truhe (80 Gold)', icon: 'chestbox' }, { id: 'leave', label: 'Weitergehen' }] };
const LORE: DialogSpec = { id: 'editor_lore', kind: 'lore', title: 'Verwittertes Tagebuch', text: 'Der dritte Tag ohne Sonne. Die Vögel fliegen im Kreis, als suchten sie den Morgen. Wir haben die Glocken geläutet, bis die Seile rissen.', options: [{ id: 'close', label: 'Schließen' }] };

/** Jeden Bildschirm des Spiels aufrufen und Geräte nachstellen. Alles läuft im Sandkasten und über die Wege, die das Spiel selbst benutzt. */
export default (kit: Kit): UiPartApi => {
  const app = kit.app as App, doc = kit.window.document; let undo: (() => void)[] = []; const emit = <K extends keyof AppEvents>(t: K, e: AppEvents[K]) => app.emit(t, e), wait = (ms: number) => new Promise((r) => kit.window.setTimeout(r, ms)), me = (): Actor => { const s = kit.session, a = s?.world.actor(s.localId); if (!a) throw new Error('Der Wanderer ist noch nicht da.'); return a; };
  /** Ein Bildschirmwechsel zu sich selbst räumt Fenster, Gespräche und Rückfragen ab. */
  /** Diese Reise ist zu Ende; danach beginnt die Szene neu */ let spent: World | null = null;
  const close = () => { for (const f of undo.splice(0).reverse()) { try { f(); } catch (e) { console.warn(e); } } if (app.screen === 'game') emit('screen', 'game'); };
  const freeze = () => { const was = kit.clock.paused; kit.clock.paused = true; undo.push(() => { kit.clock.paused = was; }); }, hero = () => { if (!app.character) kit.hero('Prüfer', 'guardian' as ClassId, 12); return app.character!; };
  /** Hält einen Zustand der Figuren fest und lässt die Anzeige einige Schritte lang dorthin finden: In stehender Zeit zeichnet sie nicht alles nach. */
  const hold = (fn: () => void) => { freeze(); fn(); undo.push(kit.on('after', fn)); kit.clock.step(24); };
  const scene = async (need: Need) => { const w = kit.world, hub = w?.map.regionId === 'hub'; if (need === 'none') return; if (app.screen === 'game' && w && w !== spent && (need === 'game' || (need === 'hub') === hub)) return; await kit.start(need === 'run' ? { place: 'run', region: 'woods', seed: 7 } : { place: 'hub' }); await wait(120); };
  const summary = (kind: 'won' | 'lost' | 'cut'): RunSummary => { const c = hero(), items = kind === 'lost' ? [] : (['rare', 'uncommon', 'epic'] as const).map((min, i) => generateItem(new Rng(11 + i), { itemLevel: 12, classId: c.classId, luck: 0.4, min })); return { victory: kind === 'won', regionId: 'woods', difficulty: 'veteran', time: 1284, kills: 87, damage: 41230, secrets: 2, xpGained: kind === 'lost' ? 420 : 1860, levelsGained: kind === 'won' ? 1 : 0, kept: { gold: kind === 'lost' ? 64 : 312, essence: 18 }, lost: kind === 'lost' ? { gold: 128, essence: 9 } : {}, itemsKept: items, itemsLost: 0, unlocked: kind === 'won' ? ['Neue Region: Valtheris'] : [], ...(kind === 'cut' ? { disconnected: true } : {}) }; };
  const enlist = async (id: string): Promise<void> => {
    switch (id) {
      case 'title': case 'select': case 'create': if (app.session) app.quitToTitle(); app.go(id); return; case 'loading': void app.curtain?.raise({ place: 'woods' }); undo.push(() => app.curtain?.lower()); return;
      case 'hud': case 'hubhud': return; case 'downed': { const a = me(), was = { hp: a.hp, downed: a.downed }; undo.push(kit.on('before', () => Object.assign(a, { hp: 1, downed: false }))); /* die Regeln beendeten die Reise sonst sofort */ hold(() => Object.assign(a, { hp: 0, downed: true, bleedout: 20 })); undo.push(() => Object.assign(a, was)); return; }
      case 'dead': { const a = me(); spent = kit.world; hold(() => Object.assign(a, { hp: 0, dead: true })); return; }
      case 'boss': { const w = kit.world!, a = me(), foe = w.spawnEnemy('colossus' as never, a.x + 4, a.z + 2, { level: a.level }); const was = w.state.run.bossId; foe.boss = { id: 'hollow_stag', phase: 1, phases: 3, transition: 0 } as never; w.state.run.bossId = foe.id; hold(() => { foe.hp = Math.round(foe.stats.maxHp * 0.62); }); undo.push(() => { w.state.run.bossId = was; w.removeActor(foe.id); }); return; }
      case 'toasts': for (const [text, tone] of [['Neuer Hinweis im Wegweiser', 'info'], ['Klinge der Morgenröte angelegt', 'good'], ['Dein Gepäck ist randvoll', 'bad']] as const) emit('toast', { text, tone }); return; case 'ask': emit('prologOffer', undefined); return;
      case 'boon': freeze(); if (!offerBoons(kit.world!, kit.session!.localId, { title: 'Lohn des Kampfes' })) throw new Error('Dieser Wanderer hat schon alle Segen.'); kit.clock.step(2); return; case 'talk': emit('dialog', TALK); return; case 'choice': emit('dialog', CHOICE); return; case 'merchant': emit('dialog', MERCHANT); return; case 'lore': emit('dialog', LORE); return;
      case 'won': case 'lost': case 'cut': { const s = summary(id); if (app.session) app.quitToTitle(); app.summary = s; app.go('result'); return; }
      default: { if (!id.startsWith('panel:')) throw new Error(`Den Bildschirm „${id}“ gibt es nicht.`); if (!app.character) hero(); emit('panel', id.slice(6) as never); }
    }
  };
  // ---- Gerät nachstellen
  const sheet = doc.createElement('style'); sheet.textContent = 'html.editing.ed-pick #ui,html.editing.ed-pick #ui *{pointer-events:auto!important}'; doc.head.append(sheet); const edges = doc.createElement('style'); doc.head.append(edges);
  return {
    screens: SCREENS, close() { close(); if (spent && spent === kit.world) { spent = null; void kit.restart(); } }, async show(id) { const s = SCREENS.find((x) => x.id === id); if (!s) throw new Error(`Den Bildschirm „${id}“ gibt es nicht.`); close(); await scene(s.need); await enlist(id); await wait(60); },
    device(d) { (kit.input as unknown as { used(d: string): void }).used(d); }, safe(px) { edges.textContent = px ? `:root{--sl:${px.l}px!important;--sr:${px.r}px!important;--st:${px.t}px!important;--sb:${px.b}px!important}` : ''; }, pick(on) { doc.documentElement.classList.toggle('ed-pick', on); }, original: (n) => originals.get(kit)?.(n) ?? n.data,
  };
};
