/** Modelle zwischen Helfer und Hauptfaden verschicken: nur Felder, Grenzen und Namen, kein Three.js-Objekt. */
import { buffersOf, pack, unpack, type PackedGeometry } from '../geo/packed';
import { propCache, propDerived } from './index';

/** Paket samt der Puffer zum Übergeben */ export interface Parcel { props: PackedProp[]; buffers: ArrayBuffer[] }
export interface PackedProp { key: string; full: PackedGeometry; /** vereinfachte und Schattenfassungen */ more: [key: string, g: PackedGeometry][] }

/** Packt als eigene Fassung, was in diesem Faden seit dem letzten Paket gebaut wurde, auch später dazugekommene Nebenmodelle. Die Vorlagen bleiben hier in Gebrauch. */
export class PropsPacker {
  /** je Modell schon verschickte Fassungen */ private sent = new Map<string, number>();
  next(): Parcel {
    const out: PackedProp[] = []; for (const [key, g] of propCache) { const more = [...(propDerived.get(g) ?? [])], was = this.sent.get(key); if (was === more.length) continue; this.sent.set(key, more.length); out.push({ key, full: pack(g), more: more.map(([k, d]) => [k, pack(d)]) }); }
    const props = structuredClone(out), buffers = new Set<ArrayBuffer>(); for (const p of props) for (const g of [p.full, ...p.more.map((m) => m[1])]) for (const b of buffersOf(g)) buffers.add(b); return { props, buffers: [...buffers] };
  }
}
/** Legt fertige Modelle in den Zwischenspeicher; schon Vorhandenes bleibt, denn es kann bereits im Bild sein. */
export function adoptProps(list: readonly PackedProp[]) {
  for (const p of list) {
    let g = propCache.get(p.key), m = g && propDerived.get(g); if (!g) { g = unpack(p.full); propCache.set(p.key, g); }
    if (!m) propDerived.set(g, (m = new Map())); for (const [k, d] of p.more) if (!m.has(k)) m.set(k, unpack(d));
  }
}
