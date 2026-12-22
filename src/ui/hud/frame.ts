/** Gemeinsames Bild-Objekt der HUD-Teile: einmal je Bild gefüllt, von allen nur gelesen. */
import type { GameSession } from '../../contracts/app';
import type { ActionId } from '../../contracts/meta';
import type { Actor, SimEvent, Zone } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { keyLabel } from '../core/format';
import { PAD_LABEL } from './logic';
import type { Space } from './space';

export interface Kit { abilities: readonly string[]; ultimate: string; special: string | null }
export interface HudFrame {
  s: GameSession; me: Actor; /** Begleiter oder Mitspieler */ partner: Actor | null; boss: Actor | null;
  /** eigene Belegung; beim Mitspieler fehlt `me.setup`, dann gilt der Spielstand */ kit: Kit;
  dt: number; /** Sekunden seit Öffnen des HUD */ now: number;
  /** Siegel, die Helden halten müssen */ seals: Zone[]; /** Platzordnung für Weltbeschriftungen */ space: Space;
  byId: Map<number, Actor>; touch: boolean;
  /** ein großer Titel läuft: Rufe, Hinweise und Zielzeile warten */ stage: boolean;
  /** kein Gegner in der Nähe: Kurzinfos dürfen die Maus abfangen */ calm: boolean;
}
export interface HudPart {
  el?: Element;
  /** jedes Bild */ frame?(f: HudFrame): void;
  /** etwa zehnmal je Sekunde */ slow?(f: HudFrame): void;
  event?(e: SimEvent, f: HudFrame): void;
  /** Profil, Einstellungen oder Gerät geändert */ refresh?(): void;
  dispose?(): void;
}
export const lerpX = (a: Actor, s: GameSession) => a.px + (a.x - a.px) * s.alpha;
export const lerpZ = (a: Actor, s: GameSession) => a.pz + (a.z - a.pz) * s.alpha;
/** Höhe über dem Boden, an der Namen und Zahlen eines Akteurs ansetzen. */
export const headHeight = (a: Actor) => a.y + 1.95 * a.scale;
export const alive = (a: Actor | null | undefined): a is Actor => !!a && !a.dead && !a.downed && a.hp > 0;

/** Farbrolle eines Helden: Gold = selbst, Türkis = Partner und Begleiter. */
export const roleColor = (own: boolean) => (own ? 'var(--gold)' : 'var(--partner)');
/** Kurzes, ruhiges Aufmerken statt Blitzen oder Wackeln. */
export const dip = (el: Element, ms = 220) => el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });

/** Beschriftung einer Aktion auf dem zuletzt benutzten Gerät. */
export const keyFor = (ui: Ui, a: ActionId) => (ui.input.device === 'gamepad' ? PAD_LABEL[a] : keyLabel(ui.app.settings.keys[a]));
