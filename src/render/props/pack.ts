/** Modelle zwischen Helfer und Hauptfaden verschicken: nur Felder, Grenzen und Namen, kein Three.js-Objekt. */
import type * as THREE from 'three';
import { buffersOf, pack, unpack, type PackedGeometry } from '../geo/packed';
import type { Steps } from '../figures/core/tables';
import { proven } from '../imported/proven';
import { propCache, propDerived } from './index';

/** Paket samt der Puffer zum Übergeben */ export interface Parcel { props: PackedProp[]; buffers: ArrayBuffer[] }
export interface PackedProp { key: string; /** aus einer Modelldatei: siehe imported/proven.ts */ keeps?: boolean; full: PackedGeometry; /** vereinfachte und Schattenfassungen */ more: [key: string, g: PackedGeometry][] }

/** Modelldatei, aus der dieses Netz entstand; '' = Bauplan */ const fileIn = (key: string) => { const at = key.indexOf('#'); return at < 0 ? '' : key.slice(at + 1); };
function packOne(key: string, g: THREE.BufferGeometry): PackedProp { const keeps = proven.get(fileIn(key)); return { key, ...(keeps === undefined ? {} : { keeps }), full: pack(g), more: [...(propDerived.get(g) ?? [])].map(([k, d]) => [k, pack(d)]) }; }
/** Alles, was in diesem Faden steht, ohne es zu kopieren */ export const packedProps = (): PackedProp[] => [...propCache].map(([key, g]) => packOne(key, g));
/** Packt als eigene Fassung, was in diesem Faden seit dem letzten Paket gebaut wurde, auch später dazugekommene Nebenmodelle. Die Vorlagen bleiben hier in Gebrauch. */
export class PropsPacker {
  /** je Modell schon verschickte Fassungen */ private sent = new Map<string, number>();
  next(): Parcel {
    const out: PackedProp[] = []; for (const [key, g] of propCache) { const n = propDerived.get(g)?.size ?? 0; if (this.sent.get(key) === n) continue; this.sent.set(key, n); out.push(packOne(key, g)); }
    const props = structuredClone(out), buffers = new Set<ArrayBuffer>(); for (const p of props) for (const g of [p.full, ...p.more.map((m) => m[1])]) for (const b of buffersOf(g)) buffers.add(b); return { props, buffers: [...buffers] };
  }
}
/** Legt fertige Modelle in den Zwischenspeicher; schon Vorhandenes bleibt, denn es kann bereits im Bild sein. Ergibt das letzte. */
export function adoptProps(list: readonly PackedProp[]): THREE.BufferGeometry | undefined {
  let last: THREE.BufferGeometry | undefined;
  for (const p of list) {
    if (p.keeps !== undefined) proven.set(fileIn(p.key), p.keeps);
    let g = propCache.get(p.key), m = g && propDerived.get(g); if (!g) { g = unpack(p.full); propCache.set(p.key, g); }
    if (!m) propDerived.set(g, (m = new Map())); for (const [k, d] of p.more) if (!m.has(k)) m.set(k, unpack(d)); last = g;
  } return last;
}
/** Der Helfer liefert gleich aus seinem Vorrat: Setzt die App vor dem Aufbau. Die Umgebung wartet darauf, sobald sie die Modelle braucht; bis dahin hat die Seite anderes zu tun. */
export const delivery: { now: (() => Steps) | null } = { now: null };
/** Wartet auf die angekündigte Lieferung und übernimmt sie */
export function* accept(): Steps { const come = delivery.now; delivery.now = null; if (come) yield* come(); }
