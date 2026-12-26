/** Wortlaut der Einführungshinweise, ohne Oberfläche und damit prüfbar. */
import type { ActionId } from '../../contracts/meta';
import type { Child } from '../core/dom';
import type { HintId } from './hintlogic';

type Say = (k: (a: ActionId) => Child, moveKeys: Child, n: Now) => Child[];
/** Was der Touch-Text vom Augenblick braucht */
export interface Now { /** Hand am Joystick */ side: string; /** Beschriftung des Aktionsschilds */ thing: string; hold: boolean; /** Gefährte in Reichweite */ near: boolean; /** Name des Gefallenen, wenn mehrere mitspielen */ who: string; /** Nur Schwert und Schild werfen parierte Geschosse zurück (sim/combat/guard) */ shield: boolean; /** Bedienung wie früher: Auflegen greift sofort an */ classic?: boolean; /** Stillhalten ist Dauerangriff */ repeat?: boolean }
/** [Maus/Gamepad, Touch]. Auf dem Telefon passen gut 40 Zeichen auf eine Zeile. „Schild“ heißt immer die Blocktaste. */
export const TEXT: Record<HintId, [Say, string | ((n: Now) => string)]> = {
  move: [(_k, m) => ['Bewege dich mit ', m], (n) => `Ziehe ${n.side}, um dich zu bewegen`],
  attack: [(k) => [k('attack'), ' greift an. Halte gedrückt, um weiter zuzuschlagen'], (n) => (n.classic ? 'Tippe auf die Waffe, um zuzuschlagen' : 'Zieh die Waffe in eine Richtung und lass los, um anzugreifen. Tippen zielt von selbst')],
  heavy: [(k) => [k('heavy'), ' ist dein schwerer Angriff. Er bricht die Haltung'], (n) => (n.classic ? 'Halte die Waffe für einen schweren Angriff' : n.repeat ? 'Schwerer Angriff: Zieh die Waffe weit hinaus, bis der Ring voll ist, und lass los' : 'Schwerer Angriff: Halte die Waffe, bis der Ring voll ist, und lass los')],
  dodge: [(k) => ['Weiche mit ', k('dodge'), ' aus, bevor die rote Fläche voll ist'], 'Rot am Boden: Tippe auf Ausweichen'],
  abilities: [(k) => [k('ability1'), k('ability2'), k('ability3'), k('ability4'), ' setzen deine Fähigkeiten ein'], 'Fähigkeit antippen oder zum Zielen ziehen'],
  potion: [(k) => ['Du hast wenig Leben. Mit ', k('potion'), ' trinkst du einen Heiltrank'], 'Wenig Leben: Tippe auf den Heiltrank'],
  interact: [(k) => [k('interact'), ' benutzt, was vor dir liegt'], (n) => (n.hold ? `Halte unten „${n.thing}“ gedrückt` : `Tippe unten auf „${n.thing}“`)],
  block: [(k, _m, n) => [k('guard'), n.shield ? ' hebt den Schild. Drückst du erst kurz vor dem Treffer, parierst du und wirfst Geschosse zurück' : ' hebt die Deckung. Drückst du erst kurz vor dem Treffer, parierst du und erleidest keinen Schaden'], (n) => (n.shield ? 'Halte den Schild gedrückt. Drückst du ihn erst kurz vor dem Treffer, parierst du und wirfst Geschosse zurück' : 'Halte die Deckung gedrückt. Drückst du sie erst kurz vor dem Treffer, parierst du und erleidest keinen Schaden')],
  revive: [(k, _m, n) => [n.who ? `${n.who} liegt am Boden. Geh hin und halte ` : 'Dein Gefährte liegt am Boden. Geh hin und halte ', k('interact'), ' gedrückt'], (n) => (n.near ? 'Halte unten „Aufrichten“ gedrückt' : n.who ? `${n.who} liegt am Boden. Geh hin und hilf` : 'Dein Gefährte liegt am Boden. Geh hin und hilf')],
  ultimate: [(k) => ['Deine ultimative Fähigkeit ist bereit: ', k('ultimate')], 'Ultimative Fähigkeit bereit: Tippe auf die schwarze Sonne'],
  inventory: [(k) => ['Neue Beute kannst du sofort anlegen: ', k('inventory')], 'Neue Beute kannst du sofort anlegen: Tippe oben rechts auf die Tasche'],
  map: [(k) => [k('map'), ' zeigt die Karte. Dort kannst du einen Ort markieren'], 'Tippe auf die kleine Karte, um sie zu öffnen'],
  target: [(k) => [k('lockTarget'), ' legt dein Ziel fest'], 'Tippe einen Gegner an, um ihn als Ziel festzulegen'],
  mark: [(k) => [k('ping'), ' zeigt den anderen eine Stelle'], (n) => `Halte ${n.side === 'links' ? 'rechts' : 'links'} im Bild auf freien Boden, um eine Stelle zu zeigen`],
};
