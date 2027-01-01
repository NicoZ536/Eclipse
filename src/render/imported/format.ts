/**
 * Dateiformat der umgewandelten Modelle (`.bin`), geschrieben von tools/modelle/schreiben.ts. Aufbau: Kennung, Länge der Kopfdaten (JSON), Kopfdaten, dann je Feld Länge und Bytes.
 * Orte tragen Lage, Helligkeit, Dicke und Knochen; Punkte sind Orte mit einer Farbfläche samt Schraffur, denn an Kanten und Farbgrenzen teilen sich mehrere einen Ort. Dazu drei Dreieckslisten (nah, Spielansicht, fern). Orte und Punkte stehen in der Reihenfolge fern, Spielansicht, nah.
 */
import { finishSteps, hypot3, type Steps } from '../figures/core/tables';
import type { Tone } from '../../data/items/looks/solids';
import type { MoveKind } from '../core/move';
import type { Fit } from './fit';

export const MAGIC = 0x314d4452; // "RDM1"
/** Feld der Schraffur: Zylinder (Halbmesser `r`) oder Ebene (`r` = 0) am Ursprung `o` mit den Achsen quer, längs und nach außen */
export interface Chart { o: [number, number, number]; x: [number, number, number]; y: [number, number, number]; z: [number, number, number]; r: number }
/** Winkel eines Orts um die Achse, −π..π */
export function aroundChart(c: Chart, px: number, py: number, pz: number): number {
  const x = px - c.o[0], y = py - c.o[1], z = pz - c.o[2];
  return Math.atan2(x * c.z[0] + y * c.z[1] + z * c.z[2], x * c.x[0] + y * c.x[1] + z * c.x[2]);
}
/** Flächenkoordinaten eines Orts in Metern: quer und längs. `back`: Winkel von 0 bis 2π statt −π bis π, für Flächen auf der Naht */
export function onChart(c: Chart, back: boolean, px: number, py: number, pz: number): [number, number] {
  const x = px - c.o[0], y = py - c.o[1], z = pz - c.o[2], v = x * c.y[0] + y * c.y[1] + z * c.y[2];
  if (!c.r) return [x * c.x[0] + y * c.x[1] + z * c.x[2], v];
  const a = aroundChart(c, px, py, pz);
  return [(back && a < 0 ? a + Math.PI * 2 : a) * c.r, v];
}
/** Stoffe eines Gebiets (Felder von `Theme`): Eine Requisite nimmt damit in jedem Gebiet dessen Farben an */
export const STUFFS = ['stone', 'rock', 'wood', 'bark', 'metal', 'cloth', 'clothB', 'leafA', 'leafB', 'moss', 'bone', 'glow', 'warm'] as const;
export type Stuff = (typeof STUFFS)[number];
/** Farbwelt eines Gebiets, soweit Requisiten sie brauchen */
export type StuffColours = Record<Stuff, string> & { /** wie dicht Moos, Asche oder Schnee auf Stein und Rinde liegt */ mossAmt: number };
/** Aussehen einer Farbfläche. Farben sind linear 0..1 und fertig abgestimmt. */
export interface Look {
  c: [number, number, number];
  metal?: number; glow?: number; /** Anteil der Spielerfarbe */ tint?: number; /** Fleckigkeit */ noise?: number;
  /** Linienwinkel der Schraffur (Figuren) */ angle?: number; /** Schatten punktiert (Figuren) */ stipple?: boolean; /** Feld der Schraffur und seine Seite, siehe `onChart` */ chart: number; back?: boolean;
  /** Oberflächenart nach `SURF` (Requisiten) */ surf?: number;
  /** Kappe im Gelenk einer zerlegten Figur (`cuts`): zählt nicht für die Richtungen am Rand */ cap?: boolean;
  /** Stoff eines Gegenstands (`Tone`): Die Farbe kommt dann aus der Farbtafel des Stücks, `c` ist nur die der Vorlage. */ tone?: Tone;
  /** Stoff einer Requisite: Die Farbe kommt aus dem Gebiet, `k` hält den Helligkeitsunterschied der Vorlage. */ stuff?: Stuff; k?: number;
  /** Windbewegung in Metern je 2 m Höhe (Requisiten) */ sway?: number;
  /** Innenseite einer offenen Schale (tools/modelle/innenseiten.ts): dieselben Orte, umgekehrte Dreiecke, im eigenen Schatten. In der Datei steht nur die Nummer des Aussehens der Vorderseite (`as`). */ lining?: true; as?: number;
}
/** Geschlossene Hand: um einen Griff oder locker gekrümmt */
export type Grip = 'fist' | 'soft';
/** Flamme an einer Requisite: Fußpunkt und Größe */
export type Flame = [x: number, y: number, z: number, size: number];
/** Was eine Requisite vom Bauplan behält: Teile mit dieser Bewegung (`MoveKind`, z. B. `flame`, `smoke`, `spark`, `hang`, `hover`) oder mit eigenem Licht (`glow`) */
export type Live = MoveKind | 'glow';
/** Bewegung eines Teils der Modelldatei: `hang` pendelt um die Höhe `y` mit `a` im Bogenmaß, `hover` schwebt um `a` Meter, `shine` lässt Licht mit der Stärke `a` aufsteigen */
export interface Motion { kind: 'hang' | 'hover' | 'shine'; /** Kasten (m), Standard: das ganze Modell */ box?: [[number, number, number], [number, number, number]]; a: number; y?: number; /** Phase in Umläufen */ ph?: number; /** Tempo 0..2 */ d?: number }
/** Glatte Tafel aus Stein vorn und hinten (m) in der Ebene `z − slope · y`; darauf liegen die Runen des Bauplans */
export interface Panel { x: [number, number]; y: [number, number]; z: number; slope: number }
/** Teil des Bauplans, der neben dem neuen Modell stehen bleibt (`keep.ts`): alles, was leuchtet, sich bewegt oder sich auf eine Art bewegt, oder alles im Kasten; `shift` rückt ihn an das neue Modell. */
export interface Keep { what?: Live | 'move'; box?: [[number, number, number], [number, number, number]]; shift?: [number, number, number] }
export interface ModelHead {
  kind: 'figure' | 'item' | 'prop';
  /** Zahl der Punkte und der Orte */ n: number; places: number;
  /** kleinste Ecke und Schrittweite der Lagen (m) */ origin: [number, number, number]; step: number;
  /** Kosinus des Winkels, ab dem eine Kante hart bleibt */ crease: number;
  looks: Look[]; charts: Chart[];
  /** benutzte Knochen und ihre Ruhelage, an der das Netz ausgerichtet ist (Figuren) */ bones?: string[]; rest?: number[]; /** eigene Körpermaße des Modells (Figuren mit Skelett aus dem Generator) */ fit?: Fit; /** so sind die Hände schon geschlossen (tools/modelle/haende.ts); 'flat' = absichtlich oder notgedrungen gelassen */ hands?: Partial<Record<'L' | 'R', Grip | 'flat'>>;
  /** in Einzelteile zerlegt, geschnitten an diesen Gelenken (tools/modelle/zerlegung.ts): Orte an derselben Stelle gehören dann zu zwei Teilen und teilen sich die Richtungen */ cuts?: string[];
  /** so weit (Grad) hat tools/modelle/nachbessern.mjs den Kopf gerade gedreht und (m) die Iris vorgerückt */ straight?: number; iris?: number;
  /** Nachbesserungen, die nur einmal laufen dürfen: Schädel fest am Kopf, ein Arm als Spiegelbild des anderen */ firm?: number; mirrored?: 'L' | 'R'; /** Stoff und Haar, die schon an ihren Ketten hängen (tools/modelle/behang.mjs) */ hung?: string[];
  /** Weg des gezeichneten Lids beim Lidschlag, berechnet von tools/modelle/lidweg.mjs, siehe `Rig.lidWay` */ lidWay?: [lean: number, tuck: number];
  flames?: Flame[]; live?: Live[]; motions?: Motion[]; panel?: Panel;
  /** aus dem Bauplan übernommene Teile (Requisiten) */ keep?: Keep[];
  /** Seitenflächen aufhellen (Faktor wie `relight` im Baukasten) und Hauch Eigenlicht (wie `soften`): Morgenland, Frost und Keller zeichnen ihre Dinge heller */ light?: [side: number, soft: number];
  /** Deckung des Schnees auf allem, was nach oben zeigt (0..1): nur an vereisten Orten, in der Wüste liegt dort Sand, aufgetaute Spielarten bleiben frei */ snow?: number;
}
export const FIELDS = ['place', 'position', 'look', 'shade', 'thick', 'bones', 'far', 'mid', 'near'] as const;
export type Field = (typeof FIELDS)[number];
/** Schrittweite des halben Durchmessers an einer Stelle: ein halber Millimeter; 255 heißt 12,8 cm oder mehr */
export const THICK_STEP = 0.0005;

export interface MeshData extends ModelHead {
  /** Ort je Punkt */ place: Uint32Array; position: Float32Array; normal: Float32Array; /** Nummer in `looks` */ look: Uint16Array;
  /** Helligkeit aus Verdeckung und Falten, 0..255 = 0..1,4 */ shade: Uint8Array; /** halber Durchmesser in `THICK_STEP` */ thick: Uint8Array;
  /** Flächenkoordinaten in Metern, u quer und v längs */ hatch: Float32Array;
  /** je Punkt vier Nummern in `bones` und ihre Gewichte (Figuren) */ skinIndex: Uint8Array; skinWeight: Float32Array;
  /** Dreieckslisten nah, Spielansicht, fern */ lists: [Uint32Array, Uint32Array, Uint32Array];
  /** Innenseiten offener Schalen je Stufe, nicht in `lists` enthalten: Figuren und Ausrüstung zeichnen nur Vorderseiten */ lining?: [Uint32Array, Uint32Array, Uint32Array];
}

/** Liest ganze Zahlen veränderlicher Länge (je Byte sieben Bit, Vorzeichen im untersten Bit) */
export class VarReader {
  at = 0;
  constructor(readonly bytes: Uint8Array) {}
  byte(): number {
    if (this.at >= this.bytes.length) throw new Error('Modelldatei: Feld zu kurz');
    return this.bytes[this.at++]!;
  }
  unsigned(): number {
    let value = 0, scale = 1;
    for (;;) {
      const b = this.byte();
      value += (b & 127) * scale;
      if (b < 128) return value;
      scale *= 128;
    }
  }
  signed(): number {
    const z = this.unsigned();
    return z % 2 ? -(z + 1) / 2 : z / 2;
  }
}

/** Zuletzt gesehene Kanten und Punkte: Nachbardreiecke kosten so meist ein Byte. Schreiber und Leser führen dieselbe Liste. */
export const EDGES = 15, RECENT = 14, EXPLICIT = 15;
export class TriangleMemory {
  private a = new Int32Array(EDGES).fill(-1); private b = new Int32Array(EDGES).fill(-1); private e = 0;
  private v = new Int32Array(RECENT).fill(-1); private p = 0;
  /** i-jüngste Kante, so gerichtet, wie das Nachbardreieck sie braucht */
  edge(i: number): [number, number] { const k = this.edgeAt(i); return [this.a[k]!, this.b[k]!]; }
  /** … ohne Zwischenobjekt */ edgeAt(i: number): number { return (this.e - 1 - i + 2 * EDGES) % EDGES; } from(k: number): number { return this.a[k]!; } to(k: number): number { return this.b[k]!; }
  /** i-jüngster Punkt, i ab 1 */
  recent(i: number): number { return this.v[(this.p - i + 2 * RECENT) % RECENT]!; }
  remember(v: number) { this.v[this.p] = v; this.p = (this.p + 1) % RECENT; }
  private keep(a: number, b: number) { this.a[this.e] = a; this.b[this.e] = b; this.e = (this.e + 1) % EDGES; }
  add(a: number, b: number, c: number) { this.keep(b, a); this.keep(c, b); this.keep(a, c); }
}

/** Dreiecke oder Punkte je Schritt */ const SPAN = 4000;
/** `fresh`: so viele Punkte sind schon vorgekommen */
function* readTriangles(bytes: Uint8Array, fresh: { n: number }): Steps<Uint32Array> {
  const r = new VarReader(bytes), count = r.unsigned(), out = new Uint32Array(count * 3), memory = new TriangleMemory();
  let last = 0;
  const explicit = () => {
    const k = r.unsigned();
    const v = k === 0 ? fresh.n++ : last + (k % 2 ? -(k + 1) / 2 : k / 2 - 1);
    memory.remember(v);
    return (last = v);
  };
  const read = (from: number, to: number) => { for (let t = from; t < to; t++) {
    const code = r.byte(), edge = code >> 4, third = code & 15;
    let a: number, b: number, c: number;
    if (edge === EXPLICIT) { a = explicit(); b = explicit(); c = explicit(); }
    else {
      const k = memory.edgeAt(edge); a = memory.from(k); b = memory.to(k);
      if (third === EXPLICIT) c = explicit();
      else if (third === 0) { c = last = fresh.n++; memory.remember(c); }
      else c = memory.recent(third);
    }
    memory.add(a, b, c);
    out[t * 3] = a; out[t * 3 + 1] = b; out[t * 3 + 2] = c;
  } };
  for (let t = 0; t < count; t += SPAN) { if (t) yield; read(t, Math.min(count, t + SPAN)); }
  return out;
}

/**
 * Richtung je Punkt. Harte Kanten stehen in der Datei als getrennte Punkte am selben Ort; hier mittelt jeder Punkt die Flächen seines Orts, die von den eigenen höchstens um `crease` abknicken.
 * Es zählt die feinste Liste, in der ein Punkt vorkommt, damit alle Stufen dieselben Richtungen haben.
 */
export function* normalSteps(position: Float32Array, place: ArrayLike<number>, places: number, lists: readonly Uint32Array[], crease: number, /** Kappen (`Look.cap`): Sie und die Haut daneben mitteln nur unter sich */ cap?: (v: number) => boolean): Steps<Float32Array> {
  const n = place.length, out = new Float32Array(n * 3), own = new Float32Array(n * 3), done = new Uint8Array(n), met = new Uint8Array(n), fresh = new Int32Array(n);
  for (const list of lists) {
    const m = list.length, face = new Float32Array(m), sizes = new Float64Array(m / 3), first = new Int32Array(places).fill(-1), next = new Int32Array(m); let count = 0;
    const faces = (from: number, to: number) => { for (let t = from; t < to; t += 3) {
      const a = list[t]! * 3, b = list[t + 1]! * 3, c = list[t + 2]! * 3, ax = position[a]!, ay = position[a + 1]!, az = position[a + 2]!;
      const ux = position[b]! - ax, uy = position[b + 1]! - ay, uz = position[b + 2]! - az, vx = position[c]! - ax, vy = position[c + 1]! - ay, vz = position[c + 2]! - az;
      face[t] = uy * vz - uz * vy; face[t + 1] = uz * vx - ux * vz; face[t + 2] = ux * vy - uy * vx; const fx = face[t]!, fy = face[t + 1]!, fz = face[t + 2]!; sizes[t / 3] = hypot3(fx, fy, fz);
      for (let e = t; e < t + 3; e++) {
        const v = list[e]!, p = place[v]!; next[e] = first[p]!; first[p] = e;
        if (done[v]) continue; if (!met[v]) { met[v] = 1; fresh[count++] = v; }
        own[v * 3]! += fx; own[v * 3 + 1]! += fy; own[v * 3 + 2]! += fz;
      }
    } };
    for (let t = 0; t < m; t += SPAN * 3) { faces(t, Math.min(m, t + SPAN * 3)); yield; }
    const mean = (from: number, to: number) => { for (let i = from; i < to; i++) {
      const v = fresh[i]!, o = v * 3, ox = own[o]!, oy = own[o + 1]!, oz = own[o + 2]!, known = hypot3(ox, oy, oz), length = known || 1, mine = cap?.(v); let sx = 0, sy = 0, sz = 0;
      for (let e = first[place[v]!]!; e >= 0; e = next[e]!) {
        const f = (e / 3) | 0, t = f * 3; if (cap && cap(list[t]!) !== mine) continue; const size = sizes[f]!, fx = face[t]!, fy = face[t + 1]!, fz = face[t + 2]!;
        if (size && (!known || (fx * ox + fy * oy + fz * oz) / (size * length) >= crease)) { sx += fx; sy += fy; sz += fz; }
      }
      // Durch das Runden der Orte kann ein schmales Dreieck seine Fläche verlieren: Dann zählen alle Nachbarn, zur Not zeigt der Punkt nach oben
      const l = hypot3(sx, sy, sz), by = l || length;
      if (l) { out[o] = sx / by; out[o + 1] = sy / by; out[o + 2] = sz / by; } else if (known) { out[o] = ox / by; out[o + 1] = oy / by; out[o + 2] = oz / by; } else { out[o] = 0; out[o + 1] = 1 / by; out[o + 2] = 0; }
      done[v] = 1; met[v] = 0;
    } };
    for (let i = 0; i < count; i += SPAN / 2) { mean(i, Math.min(count, i + SPAN / 2)); yield; }
  }
  return out;
}
/** Zerlegte Figuren: Orte an derselben Stelle zählen als einer, sonst sähe man die Schnittlinie an der Schattierung */
export function sharedPlaces(position: ArrayLike<number>, place: ArrayLike<number>): Uint32Array {
  // Streutabelle über die Werte selbst: Ein Text je Punkt als Schlüssel kostete das Zehnfache
  const n = place.length, out = new Uint32Array(n), size = 1 << Math.max(4, 33 - Math.clz32(n)), first = new Int32Array(size).fill(-1), f = new Float32Array(3), bits = new Int32Array(f.buffer);
  for (let v = 0; v < n; v++) {
    const x = position[v * 3]!, y = position[v * 3 + 1]!, z = position[v * 3 + 2]!; f[0] = x + 0; f[1] = y + 0; f[2] = z + 0; /* −0 zählt wie 0 */
    let h = Math.imul(Math.imul(bits[0]!, 73856093) ^ Math.imul(bits[1]!, 19349663) ^ Math.imul(bits[2]!, 83492791), 0x9e3779b1); h = (h ^ (h >>> 15)) & (size - 1);
    let u = first[h]!; while (u >= 0 && (position[u * 3] !== x || position[u * 3 + 1] !== y || position[u * 3 + 2] !== z)) { h = (h + 1) & (size - 1); u = first[h]!; }
    if (u < 0) { first[h] = v; out[v] = place[v]!; } else out[v] = place[u]!;
  }
  return out;
}
/** Ort je Punkt: 0 = der nächste neue, sonst so viele zurück */
function readPlaces(bytes: Uint8Array, n: number, places: number): Uint32Array {
  const r = new VarReader(bytes), out = new Uint32Array(n);
  let fresh = 0;
  for (let i = 0; i < n; i++) {
    const back = r.unsigned();
    out[i] = back ? fresh - back : fresh++;
    if (out[i]! >= places) throw new Error('Modelldatei: Punkt ohne Ort');
  }
  return out;
}
/** Werte je Ort auf die Punkte verteilen */
function spread<T extends Float32Array | Uint8Array>(values: T, size: number, place: Uint32Array): T {
  const out = new (values.constructor as new (n: number) => T)(place.length * size);
  for (let i = 0; i < place.length; i++) for (let k = 0; k < size; k++) out[i * size + k] = values[place[i]! * size + k]!;
  return out;
}
/** Unterschiede zum vorigen Eintrag, je Achse ein Durchgang */
function readDeltas(bytes: Uint8Array, n: number, size: number, step: number, origin: readonly number[]): Float32Array {
  const out = new Float32Array(n * size), r = new VarReader(bytes);
  for (let axis = 0; axis < size; axis++) {
    let value = 0;
    for (let i = 0; i < n; i++) { value += r.signed(); out[i * size + axis] = (origin[axis] ?? 0) + value * step; }
  }
  return out;
}
function readBones(bytes: Uint8Array, n: number, bones: number): { skinIndex: Uint8Array; skinWeight: Float32Array } {
  const skinIndex = new Uint8Array(n * 4), skinWeight = new Float32Array(n * 4), r = new VarReader(bytes);
  for (let i = 0; i < n; i++) {
    const count = r.byte();
    if (count < 1 || count > 4) throw new Error('Modelldatei: Knochenzahl eines Punkts');
    let rest = 255;
    for (let k = 0; k < count; k++) {
      const bone = r.byte(), weight = k < count - 1 ? r.byte() : rest;
      if (bone >= bones) throw new Error('Modelldatei: unbekannter Knochen');
      skinIndex[i * 4 + k] = bone; skinWeight[i * 4 + k] = weight / 255; rest -= weight;
    }
  }
  return { skinIndex, skinWeight };
}

/** Trennt die Innenseiten von der eigentlichen Fläche: Vermessen und Umrechnen sollen sie nicht doppelt zählen */
function parted(lists: MeshData['lists'], look: Uint16Array, looks: readonly Look[]): Pick<MeshData, 'lists' | 'lining'> {
  const inner = looks.map((l) => !!l.lining); if (!inner.includes(true)) return { lists };
  const pick = (l: Uint32Array, want: boolean) => { const out = new Uint32Array(l.length); let n = 0; for (let t = 0; t < l.length; t += 3) if (inner[look[l[t]!]!] === want) { out[n++] = l[t]!; out[n++] = l[t + 1]!; out[n++] = l[t + 2]!; } return out.slice(0, n); };
  const part = (want: boolean) => lists.map((l) => pick(l, want)) as unknown as MeshData['lists'];
  return { lists: part(false), lining: part(true) };
}

/** Liest eine Datei; wirft bei allem, was nicht stimmt, damit das bisherige Modell einspringt. */
export const decodeModel = (buffer: ArrayBuffer): MeshData => finishSteps(decodeSteps(buffer));
/** Kopf und Felder, noch gepackt. Wirft, wenn die Datei keine Modelldatei oder abgeschnitten ist. */
export function openModel(buffer: ArrayBuffer): { head: ModelHead; fields: Record<Field, Uint8Array> } {
  const view = new DataView(buffer);
  if (buffer.byteLength < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('Modelldatei: unbekanntes Format');
  const headBytes = view.getUint32(4, true);
  let at = 8 + headBytes;
  if (at > buffer.byteLength) throw new Error('Modelldatei: unvollständig');
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, headBytes))) as ModelHead, { places } = head;
  const fields = {} as Record<Field, Uint8Array>;
  for (const name of FIELDS) {
    const size = view.getUint32(at, true);
    if (at + 4 + size > buffer.byteLength) throw new Error('Modelldatei: unvollständig');
    fields[name] = new Uint8Array(buffer, at + 4, size);
    at += 4 + size;
  }
  for (const [name, size] of [['shade', places], ['thick', places]] as const) if (fields[name].length !== size) throw new Error(`Modelldatei: Feld ${name}`);
  return { head, fields };
}
/** Dasselbe wie `decodeModel` in Schritten: Große Körper für Nahaufnahmen brauchen sonst bis zu 70 ms am Stück. */
export function* decodeSteps(buffer: ArrayBuffer): Steps<MeshData> {
  const { head, fields } = openModel(buffer), { n, places } = head;
  head.looks = head.looks.map((l) => (l.as === undefined ? l : { ...head.looks[l.as]!, lining: true }));
  const fresh = { n: 0 }, far = yield* readTriangles(fields.far, fresh), mid = yield* readTriangles(fields.mid, fresh); yield; const near = yield* readTriangles(fields.near, fresh); yield;
  for (const list of [far, mid, near]) for (let i = 0; i < list.length; i++) if (list[i]! >= n) throw new Error('Modelldatei: Dreieck ohne Punkt');
  yield; const place = readPlaces(fields.place, n, places); yield; const bound = head.bones ? readBones(fields.bones, places, head.bones.length) : null;
  yield; const points = readDeltas(fields.position, places, 3, head.step, head.origin); yield; const position = spread(points, 3, place), looks = new VarReader(fields.look), look = new Uint16Array(n), hatch = new Float32Array(n * 2); for (let i = 0; i < n; i++) look[i] = looks.unsigned();
  for (let i = 0; i < n; i++) {
    if (i % (SPAN / 2) === 0) yield;
    const l = head.looks[look[i]!], chart = l && head.charts[l.chart];
    if (!chart) throw new Error('Modelldatei: Punkt ohne Farbfläche');
    // wie `onChart`, ohne ein Zwischenobjekt je Punkt
    const px = position[i * 3]!, py = position[i * 3 + 1]!, pz = position[i * 3 + 2]!, { o, x: across, y: along } = chart, x = px - o[0], y = py - o[1], z = pz - o[2]; hatch[i * 2 + 1] = x * along[0] + y * along[1] + z * along[2];
    if (chart.r) { const a = aroundChart(chart, px, py, pz); hatch[i * 2] = (l.back && a < 0 ? a + Math.PI * 2 : a) * chart.r; } else hatch[i * 2] = x * across[0] + y * across[1] + z * across[2];
  }
  yield; const home = head.cuts ? sharedPlaces(position, place) : place; yield; const normal = yield* normalSteps(position, home, places, [near, mid, far], head.crease, head.cuts && ((v) => !!head.looks[look[v]!]!.cap)); yield;
  const lists = parted([near, mid, far], look, head.looks); yield;
  const shade = spread(fields.shade, 1, place), thick = spread(fields.thick, 1, place); yield; const skinIndex = bound ? spread(bound.skinIndex, 4, place) : new Uint8Array(0); yield; const skinWeight = bound ? spread(bound.skinWeight, 4, place) : new Float32Array(0);
  return { ...head, place, look, shade, thick, normal, position, hatch, skinIndex, skinWeight, ...lists };
}
