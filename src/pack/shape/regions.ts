import type { BuildingId, ResourceId } from '../../contracts/ids';
import { BUILDING_IDS, RESOURCE_IDS } from '../../contracts/ids';
import type { RoomType } from '../../contracts/sim';
import { readCells } from '../../contracts/cells';
import type { HandLand, LandProp, RolledLand, RoomDraft } from '../../data/lands';
import type { Shape } from '../section';
import { type Cond, bad, conds, dict, int, list, maybeName, maybeText, name, num, obj, one, own, text, tidy } from './kit/story';

/** Abschnitt `regions`: eigene Gebiete, Änderungen an denen des Spiels und an der Zuflucht. */
export const BASES = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'undercity', 'morningland'] as const;
export type BaseRegion = (typeof BASES)[number];
export interface FoeShare { id: string; w: number }
/** Was ein Gebiet öffnet: alle Bedingungen müssen erfüllt sein; `text` steht dann auf der Reisekarte */ export interface Gate { needs: Cond[]; text: string }
export interface OwnRegion {
  name: string; subtitle: string; desc: string; /** Gerücht, solange es verschlossen ist */ rumor?: string;
  /** Vorbild: Landschaft, Geräusche und Regeln des Bauens */ base: BaseRegion; level: number; /** Boss am Ende; leer = keiner */ boss: string; foes: FoeShare[]; /** Rohstoff, der hier vorkommt */ resource: ResourceId;
  /** Härte und Lohn, 1 = wie im Spiel */ hp: number; power: number; reward: number; /** Ort zum Ausruhen wie die Zuflucht: keine Gegner, man geht, wann man will */ safe?: true;
  /** Lage auf der Reisekarte (quer, 1000 × 620) und Ort, von dem der Weg abzweigt */ map: { x: number; y: number; from: string }; /** eigenes Bild (`asset:<Datei>`), sonst die Vignette eines Gebiets */ picture: string; /** Musik und Geräusche: Gebiet, dessen Stücke laufen */ music: string;
  gate: Gate; /** Ziele und Meldungen */ lines: Partial<Record<LineId, string>>; hand?: HandLand; rolled?: RolledLand;
}
export const LINES = ['seals', 'sealBroken', 'bossOpen', 'toBoss', 'bossDown', 'leave', 'arrive'] as const; export type LineId = (typeof LINES)[number];
export const LINE_NAME: Record<LineId, string> = { seals: 'Ziel, solange Siegel bestehen', sealBroken: 'Ein Siegel ist gebrochen', bossOpen: 'Der Weg zum Boss ist frei', toBoss: 'Ziel: zum Boss', bossDown: 'Boss besiegt', leave: 'Danach', arrive: 'Satz bei der Ankunft' };
export interface RegionPatch { name?: string; subtitle?: string; desc?: string; rumor?: string; level?: number; foes?: FoeShare[]; weather?: Weather; gate?: Gate; lines?: Partial<Record<LineId, string>> }
export const WEATHERS = ['none', 'fog', 'rain', 'embers', 'snow', 'motes'] as const; export type Weather = (typeof WEATHERS)[number];
export type Price = Partial<Record<ResourceId, number>>;
export interface BuildingPatch { name?: string; /** Kosten der Stufen 1 bis 3; null = wie im Spiel */ cost?: (Price | null)[]; /** Text je Stufe 0 bis 3; '' = wie im Spiel */ effect?: string[] }
export interface RegionsData { own: Record<string, OwnRegion>; changed: Record<string, RegionPatch>; buildings: Partial<Record<BuildingId, BuildingPatch>> }

export const LAND_LIMITS = { regions: 24, side: 200, rooms: 60, props: 4000, doors: 30, drafts: 30, draftProps: 160, foes: 16 } as const;
export const ROOM_USES: readonly RoomType[] = ['start', 'combat', 'elite', 'camp', 'treasure', 'shrine', 'merchant', 'event', 'puzzle', 'secret', 'boss', 'path'];
export const SIDE_KINDS: readonly RoomType[] = ['treasure', 'event', 'merchant', 'shrine', 'puzzle'];
export const price = (v: unknown, at: string): Price => { const o = obj(v ?? {}, at), out: Price = {}; for (const [k, n] of Object.entries(o)) { if (!RESOURCE_IDS.includes(k as ResourceId)) bad(`${at}: Den Rohstoff „${k.slice(0, 20)}“ gibt es nicht.`); const x = int(n, at, 0, 1e6); if (x) out[k as ResourceId] = x; } return out; };
const gate = (v: unknown, at: string): Gate => { const o = obj(v ?? {}, at); return { needs: conds(o.needs, at), text: maybeText(o.text, `${at}: Der Hinweis`, 160) }; };
const lines = (v: unknown, at: string) => { const o = obj(v ?? {}, at), out: Partial<Record<LineId, string>> = {}; for (const k of LINES) if (o[k] !== undefined && o[k] !== '') out[k] = text(o[k], `${at}: ${LINE_NAME[k]}`, 200); return out; };
const foes = (v: unknown, at: string) => list(v, `${at}, Gegner`, LAND_LIMITS.foes, (x): FoeShare => { const o = obj(x, at); return { id: name(o.id, `${at}: Ein Gegner`), w: num(o.w, `${at}: Die Häufigkeit`, 0.1, 20, 1) }; });
const prop = (v: unknown, at: string, reach: number): LandProp => { if (!Array.isArray(v) || v.length !== 6) return bad(`${at}: Eine Requisite ist unlesbar.`); return [name(v[0], `${at}: Eine Requisite`), num(v[1], at, -reach, reach), num(v[2], at, -reach, reach), num(v[3], at, -10, 10), num(v[4], at, 0.1, 5), int(v[5], at, 0, 1023)]; };
export function checkHand(v: unknown, at: string): HandLand {
  const o = obj(v, `${at}, Karte`), w = int(o.w, `${at}: Die Breite`, 24, LAND_LIMITS.side), h = int(o.h, `${at}: Die Tiefe`, 24, LAND_LIMITS.side), cells = text(o.cells, `${at}: Das Gelände`, 200_000); readCells(cells, w * h);
  const x = (n: unknown) => num(n, `${at}: Eine Lage`, 1, w - 1), z = (n: unknown) => num(n, `${at}: Eine Lage`, 1, h - 1), s = obj(o.start, `${at}: Der Startplatz`), ids = new Set<number>();
  return { w, h, cells, start: { x: x(s.x), z: z(s.z), facing: num(s.facing, at, -10, 10, 0) },
    rooms: list(o.rooms, `${at}, Räume`, LAND_LIMITS.rooms, (r) => { const q = obj(r, at), id = int(q.id, `${at}: Ein Raum`, 0, 999); if (ids.has(id)) bad(`${at}: Zwei Räume haben dieselbe Nummer.`); ids.add(id); return { id, type: one(q.type, ROOM_USES, `${at}: Raumart`), x: x(q.x), z: z(q.z), r: num(q.r, `${at}: Ein Raum`, 1.5, 60), name: maybeText(q.name, `${at}: Ein Raum`, 60), ...(q.event ? { event: name(q.event, `${at}: Ein Ereignis`) } : {}) }; }),
    props: list(o.props, `${at}, Requisiten`, LAND_LIMITS.props, (p) => { const q = prop(p, at, LAND_LIMITS.side); return [q[0], x(q[1]), z(q[2]), q[3], q[4], q[5]] as LandProp; }),
    doors: list(o.doors, `${at}, Türen`, LAND_LIMITS.doors, (d) => { const q = obj(d, at); return { x: x(q.x), z: z(q.z), rot: num(q.rot, at, -10, 10, 0), tx: x(q.tx), tz: z(q.tz), name: maybeText(q.name, `${at}: Eine Tür`, 40), look: name(q.look, `${at}: Eine Tür`), back: q.back !== false }; }) };
}
export function checkRolled(v: unknown, at: string): RolledLand {
  const o = obj(v, `${at}, Regeln`), length = int(o.length, `${at}: Der Hauptweg`, 3, 16, 8);
  return { length, sides: int(o.sides, `${at}: Die Nebenräume`, 0, 12, 4), seals: int(o.seals, `${at}: Die Siegel`, 0, Math.max(0, Math.min(4, length - 2)), 2), camp: o.camp !== false, secret: o.secret === true, loops: int(o.loops, `${at}: Die Abkürzungen`, 0, 4, 1), room: num(o.room, `${at}: Die Raumgröße`, 0.8, 1.35, 1), kinds: list(o.kinds, `${at}, Nebenräume`, 12, (k) => one(k, SIDE_KINDS, `${at}: Nebenraum`)), modules: list(o.modules, `${at}, Bausteine`, 80, (m) => text(m, `${at}: Ein Baustein`, 80)), only: o.only === true,
    drafts: list(o.drafts, `${at}, eigene Räume`, LAND_LIMITS.drafts, (d): RoomDraft => { const q = obj(d, at); return { id: own(q.id, `${at}: Ein eigener Raum`), name: text(q.name, `${at}: Ein eigener Raum`, 60), use: one(q.use, ROOM_USES, `${at}: Raumart`), r: num(q.r, at, 4, 40, 12), props: list(q.props, `${at}, Requisiten eines Raums`, LAND_LIMITS.draftProps, (p) => prop(p, at, 60)) }; }) };
}
export function checkRegion(o: Record<string, unknown>, id: string): OwnRegion {
  const title = text(o.name, `Gebiet „${id}“: Der Name`, 60), at = `Gebiet „${title}“`, m = obj(o.map ?? {}, at); if (o.hand && o.rolled) bad(`${at}: Eine Karte ist entweder gezeichnet oder gewürfelt.`);
  return tidy({ name: title, subtitle: maybeText(o.subtitle, `${at}: Der Untertitel`, 80), desc: maybeText(o.desc, `${at}: Die Beschreibung`, 400), rumor: maybeText(o.rumor, `${at}: Das Gerücht`, 400) || undefined, base: one(o.base, BASES, `${at}: Vorbild`), level: int(o.level, `${at}: Das Level`, 1, 60), boss: maybeName(o.boss, `${at}: Der Boss`), foes: foes(o.foes, at), resource: one(o.resource, RESOURCE_IDS, `${at}: Rohstoff`, 'moonwood' as ResourceId), hp: num(o.hp, `${at}: Das Leben`, 0.2, 10, 1), power: num(o.power, `${at}: Der Schaden`, 0.2, 10, 1), reward: num(o.reward, `${at}: Der Lohn`, 0.1, 5, 1), safe: o.safe === true ? (true as const) : undefined,
    map: { x: num(m.x, `${at}: Die Lage`, -400, 1500, 300), y: num(m.y, `${at}: Die Lage`, -300, 900, 330), from: maybeName(m.from, `${at}: Der Weg`) || 'hub' }, picture: maybeName(o.picture, `${at}: Das Bild`) || String(o.base), music: maybeName(o.music, `${at}: Die Musik`) || String(o.base), gate: gate(o.gate, at), lines: lines(o.lines, at), hand: o.hand ? checkHand(o.hand, at) : undefined, rolled: o.rolled ? checkRolled(o.rolled, at) : undefined }) as OwnRegion & object as OwnRegion;
}
/** `tidy` lässt leere Listen weg; hier kommen sie wieder */ const whole = (r: OwnRegion): OwnRegion => ({ ...r, subtitle: r.subtitle ?? '', desc: r.desc ?? '', boss: r.boss ?? '', foes: r.foes ?? [] });

export const shape: Shape<RegionsData> = {
  id: 'regions', title: 'Gebiete', empty: () => ({ own: {}, changed: {}, buildings: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt'), buildings: RegionsData['buildings'] = {};
    for (const [id, v] of Object.entries(obj(r.buildings ?? {}, 'Die Zuflucht'))) { const b = one(id, BUILDING_IDS, 'Gebäude'), o = obj(v, 'Ein Gebäude'), at = `Gebäude „${b}“`, p = tidy({ name: maybeText(o.name, at, 40) || undefined, cost: o.cost === undefined ? undefined : list(o.cost, at, 3, (c) => (c === null ? null : price(c, at))), effect: o.effect === undefined ? undefined : list(o.effect, at, 4, (t) => maybeText(t, at, 200)) }); if (Object.keys(p).length) buildings[b] = p; }
    return {
      own: dict(r.own, 'Eigene Gebiete', LAND_LIMITS.regions, own, (o, id) => whole(checkRegion(o, id))),
      changed: dict(r.changed, 'Geänderte Gebiete', 40, name, (o, id): RegionPatch => { const at = `Gebiet „${id}“`, t = (k: string, max: number) => maybeText(o[k], at, max) || undefined; return tidy({ name: t('name', 60), subtitle: t('subtitle', 80), desc: t('desc', 400), rumor: t('rumor', 400), level: o.level === undefined ? undefined : int(o.level, `${at}: Das Level`, 1, 60), foes: o.foes === undefined ? undefined : foes(o.foes, at), weather: o.weather === undefined ? undefined : one(o.weather, WEATHERS, `${at}: Wetter`), gate: o.gate === undefined ? undefined : gate(o.gate, at), lines: o.lines === undefined ? undefined : lines(o.lines, at) }); }),
      buildings,
    };
  },
  count: (d) => Object.keys(d.own).length + Object.values(d.changed).reduce((n, p) => n + Object.keys(p).length, 0) + Object.values(d.buildings).reduce((n, b) => n + Object.keys(b ?? {}).length, 0),
};
