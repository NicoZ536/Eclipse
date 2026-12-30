/** Bild, Klang und Oberfläche des eingespielten Inhalts. Ein eigener Programmteil, den die Seite nur holt, wenn es solchen Inhalt gibt. */
import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { World } from '../sim/World';
import * as registry from '../sim/registry';
import { type Entry, type ViewParts, fill } from './live';
import type { ViewHost } from './section';

/**
 * Die Welt aus Sicht der Darstellung. Allein ist es die echte Welt. In der Gruppe rechnet der Spielserver; hier steht dann dessen Abbild:
 * Zustand und Karte stimmen, verändern lässt sich darüber nichts.
 */
export function viewWorld(s: GameSession | null): World | null {
  if (!s) return null; const own = (s as { world?: World }).world; if (own) return own;
  const pred = (s as unknown as { pred?: World }).pred; if (!pred) return null;
  return Object.create(pred, { state: { get: () => s.state }, map: { get: () => s.map }, actor: { value: (id: number) => s.state.actors.find((a) => a.id === id) } }) as World;
}
export function applyView(parts: ViewParts, entries: readonly Entry<ViewHost>[]): void {
  const { app } = parts; let world: World | null = null;
  const host: ViewHost = {
    ...parts, registry, THREE, get world() { return world; },
    on: ((type: 'world' | 'frame' | 'sim', fn: (e: never) => void) => app.on(type === 'world' ? 'session' : type, type === 'world' ? () => (fn as (w: World | null) => void)(world) : (fn as never))) as ViewHost['on'],
  };
  app.on('session', () => { world = viewWorld(app.session); }); // zuerst angemeldet: Die Abschnitte sehen schon die neue Welt
  const pack = fill<ViewHost>(host, entries, (e, id) => console.error(`Eingespielter Inhalt, Abschnitt „${id}“`, e));
  app.on('session', () => pack.enter(world));
}
