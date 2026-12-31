/**
 * Bodenstücke im Helfer: In den ersten Sekunden einer Karte waren sie die häufigste Ursache langer Bilder (in WebKit je Stück 7 bis 12 ms, weil dort alles zum ersten Mal läuft).
 * Der Helfer liefert dieselben Netze, Feld für Feld. Ohne ihn, bei einem Fehler oder mit ausgetauschten Modelldateien baut `loot.ts` in kleinen Schritten selbst.
 */
import type * as THREE from 'three';
import type { QualitySettings } from '../quality';
import { swaps } from '../../core/swap';
import { unpack, type PackedGeometry } from '../geo/packed';
import { lending } from '../imported';
import type { Piece } from './lootPieces';

export interface GearJob { pieces: readonly Piece[]; tier: QualitySettings['tier'] }
/** ein fertiges Stück; null = das war alles */ export type GearNote = { id: string; g: PackedGeometry } | null;
interface GearWorker { postMessage(m: GearJob): void; terminate(): void; onmessage: ((e: { data: GearNote }) => void) | null; onerror: ((e: unknown) => void) | null }
/** Für Tests austauschbar */ export const gear = { spawn: (): GearWorker | null => (typeof Worker === 'undefined' ? null : (new Worker(new URL('./gear.worker.ts', import.meta.url), { type: 'module' }) as unknown as GearWorker)) };
/** So lange (ms) darf der Helfer schweigen, danach baut die Seite */ const PATIENCE = 15_000;

export class GearHelper {
  private worker: GearWorker | null = null; private got: { id: string; g: THREE.BufferGeometry }[] = []; private whole = false; private heard = 0;
  /** Übernimmt den Auftrag; false = die Seite muss selbst bauen */
  order(pieces: readonly Piece[], tier: QualitySettings['tier']): boolean {
    this.stop(); if (!pieces.length || swaps.size || lending()) return false;
    try {
      const w = (this.worker = gear.spawn()); if (!w) return false; this.heard = performance.now(); w.onerror = () => this.stop();
      w.onmessage = ({ data }) => { this.heard = performance.now(); if (data) this.got.push({ id: data.id, g: unpack(data.g) }); else { this.whole = true; this.end(); } }; w.postMessage({ pieces, tier }); return true;
    } catch { this.stop(); return false; }
  }
  get busy(): boolean { if (this.worker && performance.now() - this.heard > PATIENCE) this.stop(); return !!this.worker; }
  /** Das Fertige, genau einmal */ take() { if (!this.whole) return null; this.whole = false; const l = this.got; this.got = []; return l; }
  private end() { const w = this.worker; this.worker = null; if (w) { w.onmessage = w.onerror = null; w.terminate(); } }
  stop() { this.end(); for (const p of this.got) p.g.dispose(); this.got = []; this.whole = false; }
}
