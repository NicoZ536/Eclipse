/** Gemeinsames Bild-Objekt der HUD-Teile: einmal je Bild gefüllt, von allen nur gelesen. */
import type { GameSession } from '../../contracts/app';
import type { PartyMember } from '../../contracts/social';
import type { ActionId } from '../../contracts/meta';
import type { Actor, SimEvent, Zone } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { keyLabel } from '../core/format';
import { memberOf, type Member } from '../core/party';
import { PAD_LABEL, type ReviveTrack } from './logic';
import type { Projector } from './project';
import type { Space } from './space';

export interface Kit { abilities: readonly string[]; ultimate: string; special: string | null }
export interface HudFrame {
  s: GameSession; me: Actor; /** Wessen Sicht gilt: ich, nach meinem Tod der Mitspieler, dem die Kamera folgt. Pfeile, Entfernungen und Minimap gehen von hier aus */ eye: Actor; /** bis zu drei Mitspieler oder der Begleiter, je Bild neu gelesen */ party: Member[]; /** Mitglieder der Gruppe, die gerade keine Figur in der Welt haben */ away: PartyMember[]; /** Welchem Gefallenen gerade jemand aufhilft */ mends: ReviveTrack; boss: Actor | null; /** Der Boss ist gerade unsichtbar: Leiste und Marken verraten ihn nicht */ veiled: boolean; /** Spiegelbilder stehen daneben: Karte und Tafeln verraten den echten nicht */ posed?: boolean;
  /** eigene Belegung; beim Mitspieler fehlt `me.setup`, dann gilt der Spielstand */ kit: Kit;
  dt: number; /** Sekunden seit Öffnen des HUD */ now: number;
  /** Siegel, die Helden halten müssen */ seals: Zone[]; /** Zeile zu Lichtkreisen unter der Bossleiste, '' = keine */ light: string; /** Platzordnung für Weltbeschriftungen */ space: Space;
  /** Kamera dieses Bildes: Weltpunkte → Bildschirm */ cam: Projector;
  byId: Map<number, Actor>; touch: boolean;
  /** ein großer Titel läuft: Rufe, Hinweise und Zielzeile warten */ stage: boolean;
  /** Ein Fenster verdeckt die Anzeige: Nur Zeitkritisches läuft weiter */ busy: boolean;
  /** kein Gegner in der Nähe: Kurzinfos dürfen die Maus abfangen */ calm: boolean;
}
export interface HudPart {
  el?: Element;
  /** jedes Bild */ frame?(f: HudFrame): void;
  /** etwa zehnmal je Sekunde */ slow?(f: HudFrame): void;
  /** gleich nach dem Messen der Platzordnung, ehe das Bild etwas schreibt: der Ort für eigene Lesezugriffe auf Größe und Lage */ measured?(f: HudFrame): void;
  event?(e: SimEvent, f: HudFrame): void;
  /** Profil, Einstellungen oder Gerät geändert */ refresh?(): void;
  dispose?(): void;
}
export const lerpX = (a: Actor, s: GameSession) => a.px + (a.x - a.px) * s.alpha;
export const lerpZ = (a: Actor, s: GameSession) => a.pz + (a.z - a.pz) * s.alpha;
const foot = { x: 0, y: 0, visible: false }, head = { x: 0, y: 0, visible: false };
/** Körper eines Akteurs im Bild: Mitte unten, Breite und Höhe. */
export function bodyBox(f: HudFrame, a: Actor) { const x = lerpX(a, f.s), z = lerpZ(a, f.s); f.cam.at(x, a.y, z, foot); f.cam.at(x, headHeight(a), z, head); const h = Math.max(24, foot.y - head.y); return { x: foot.x, y: foot.y + 4, w: h * (a.boss ? 1.2 : 0.7), h: h + 8, top: head.y, visible: foot.visible || head.visible }; }
/** Höhe über dem Boden, an der Namen und Zahlen eines Akteurs ansetzen. */
export const headHeight = (a: Actor) => a.y + 1.95 * a.scale;
export const alive = (a: Actor | null | undefined): a is Actor => !!a && !a.dead && !a.downed && a.hp > 0;

/** Farbe eines Helden: Gold = selbst, sonst die Farbe des Mitspielers. */
export const heroColor = (f: HudFrame, id: number) => (id === f.me.id ? 'var(--gold)' : memberOf(f.party, id)?.color ?? 'var(--partner)');
/** Kurzes, ruhiges Aufmerken statt Blitzen oder Wackeln. */
export const dip = (el: Element, ms = 220) => el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });

/** Beschriftung einer Aktion auf dem zuletzt benutzten Gerät. */
/** Maustasten als Bild: `RMT` erklärt sich nicht von selbst. */
const mouseSign = (b: number) => `<svg class="mouse-key" viewBox="0 0 14 18" aria-hidden="true"><path class="on" d="${['M7 1.2H6A4.6 4.6 0 0 0 1.4 5.8V8H7Z', 'M5.4 2.6h3.2v4.6H5.4Z', 'M7 1.2h1a4.6 4.6 0 0 1 4.6 4.6V8H7Z'][b]}"/><path class="out" d="M6 1.2h2a4.6 4.6 0 0 1 4.6 4.6v6.4a4.6 4.6 0 0 1-4.6 4.6H6a4.6 4.6 0 0 1-4.6-4.6V5.8A4.6 4.6 0 0 1 6 1.2ZM1.4 8h11.2M7 1.2V8"/></svg>`;
const MOUSE_NAME = ['Linke Maustaste', 'Mittlere Maustaste', 'Rechte Maustaste'];
/** Beschriftet ein `kbd` mit der Taste der Aktion, Maustasten gezeichnet. */
export function setKey<T extends HTMLElement>(el: T, ui: Ui, a: ActionId): T {
  const code = ui.input.device === 'gamepad' ? '' : ui.app.settings.keys[a], b = ['Mouse0', 'Mouse1', 'Mouse2'].indexOf(code), text = b < 0 ? keyFor(ui, a) : MOUSE_NAME[b]!; if (el.dataset.key === text) return el; el.dataset.key = text;
  if (b < 0) { el.textContent = text; el.removeAttribute('aria-label'); } else { el.innerHTML = mouseSign(b); el.setAttribute('aria-label', text); } el.classList.toggle('mouse-kbd', b >= 0); return el;
}
export const keyFor = (ui: Ui, a: ActionId) => (ui.input.device === 'gamepad' ? PAD_LABEL[a] : keyLabel(ui.app.settings.keys[a]));
