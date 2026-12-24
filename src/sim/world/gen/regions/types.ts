import type { MiniBossId } from '../../../../contracts/ids';
import type { RoomType } from '../../../../contracts/sim';
import type { MapCanvas } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';

/** Handgefertigter Raumbaustein. */
export interface RoomModule { name: string; /** Radius eines Wahrzeichens in der Raummitte */ core?: number; /** Gelände formen: Teiche, Felsen, Becken – vor den Requisiten */ shape?(c: RoomCtx): void; dress(c: RoomCtx): void; tags?: string[]; /** nur für dieses Ereignis (EventDef.id): Der Raum gehört dazu und kommt sonst nicht vor */ home?: string; /** bevorzugte Lage im Lauf (Tiefe 0..1): Felder am Anfang, Gärten am Ende */ zone?: [number, number]; /** Platz des Auftragsziels, von der Raummitte aus; ohne Angabe sucht ihn der Generator */ mark?: [number, number]; /** dasselbe mit eigener Blickrichtung; der Raum bringt dann auch die Szene um das Ziel mit */ seat?(c: RoomCtx): Stage }
export interface RegionGen {
  route: 'organic' | 'ortho' | 'straight'; base: number; ground: number;
  /** Umland: welche Füllung liegt zwischen den Räumen? */ land(c: MapCanvas, p: Plan): void;
  room(c: MapCanvas, r: GenRoom, x: RoomCtx): void;
  link(c: MapCanvas, l: GenLink): void;
  /** Auftragsabschnitte mit eigenen Räumen: Baustein für genau diesen Raum, sonst wird gezogen */ module?(p: Plan, r: GenRoom): RoomModule | undefined;
  fights: RoomModule[]; keys: RoomModule[]; start: RoomModule; camp: RoomModule; boss: RoomModule; secret: RoomModule;
  /** Siegelraum des Zwischenbosses: ersetzt den tieferen der beiden Siegelräume; `boss` steht in der letzten Welle */ mini?: RoomModule & { boss: MiniBossId };
  /** Fuß des Leuchtturms, um den sich der Strahl dreht */ tower?(p: Plan): { x: number; z: number };
  /** Bausteine, die nur Aufträge beim Namen rufen: Freie Expeditionen behalten so ihre Karten */ extra?: RoomModule[];
  /** eigene Fassung des Gebiets je Abschnitt, Schlüssel ist dessen Kennung (`q_<auftrag>`) */ sections?: Record<string, RegionGen>;
  /** Auftragsabschnitte mit eigenen Räumen: Baustein für genau diesen Raum, sonst wird gezogen */ module?(p: Plan, r: GenRoom): RoomModule | undefined;
  sides: Partial<Record<RoomType, RoomModule[]>>;
  /** Wegbegleiter: Szenen links/rechts einer Verbindung */ wayside(s: Stage, l: GenLink, i: number, side: number, half: number): void;
  /** Auftragsabschnitte: legt Wege auf feste Punkte, bevor Ausgänge und Gelände entstehen */ chart?(p: Plan): void;
  /** Auftragsabschnitte mit eigenen Räumen: Baustein für genau diesen Raum, sonst wird gezogen */ module?(p: Plan, r: GenRoom): RoomModule | undefined;
  /** Bewuchs und Übergänge zum Schluss */ finish(c: MapCanvas, p: Plan): void;
  /** Leuchtfarben des Gebiets: [warm, kühl] */ glow: [string, string];
  /** Aussehen der Kampftore */ gate: 'thorns' | 'portcullis' | 'veil' | 'fire';
}
