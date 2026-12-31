import type { SearchItem } from '../../core/search';
import { cardDef } from '../../../pack/shape/game/cards';
import type { Desk } from './model';

/** Was die Suche (Strg+P) in einem eigenen Spiel findet: alles, was der Benutzer selbst angelegt hat */
export function ownItems(d: Desk): SearchItem[] {
  const { dock, commands, log } = d.ctx, g = d.game.data, item = (label: string, note: string, icon: string, run: () => void, words = ''): SearchItem => ({ label, note, icon, words, lead: 5, run }), card = (c: string) => cardDef(c)?.title ?? c;
  return [
    ...g.things.map((t) => item(t.name, 'Ding', 'cube', () => { dock.open('game.thing'); d.choose(t.id); }, t.cards.map((c) => card(c.card)).join(' '))),
    ...g.levels.map((l) => item(l.name, `Spielfeld · ${l.items.length} Dinge`, 'scene', () => { d.level = l.id; d.pick([]); dock.open('game'); d.bus.emit('data', undefined); }, 'level karte')),
    ...g.levels.flatMap((l) => l.items.filter((i) => i.name).map((i) => item(i.name!, `Exemplar in „${l.name}“`, 'pin', () => { d.level = l.id; dock.open('game'); d.bus.emit('data', undefined); d.pick([i.id]); }))),
    ...g.cards.map((c) => item(card(c.card), 'Regel', 'gameplay', () => dock.open('game.rules'))), ...g.values.map((v) => item(v.label, 'Eigener Wert', 'gameplay', () => dock.open('game.rules'), 'variable zähler')),
    ...d.menus.data.menus.map((m) => item(m.name, 'Fenster deines Spiels', 'ui', () => { d.menu = m.id; d.block = null; dock.open('game.menus'); d.bus.emit('data', undefined); }, 'menü bildschirm')),
    ...d.controls.data.actions.map((a) => item(a.name, 'Aktion und Tasten', 'camera', () => dock.open('game.controls'), 'taste steuerung')),
    ...d.scripts.map((s) => item(s.name, 'Blaupause', 'script', () => void commands.run('script.open', s.id).catch((e: Error) => log('error', e.message)))),
    ...g.moves.map((m) => item(m.name, 'Bewegung', 'animation', () => d.showMove(m.id), 'animation')),
  ];
}
