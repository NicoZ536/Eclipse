/** Rechenhilfe für den Tausch im Heiligtum. Reine Funktion. */
import type { ResourceId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { exchangeYield } from '../../../meta/actions';

/** Kleinster Einsatz mit demselben Ertrag, damit beim Tausch nichts verfällt. */
export function leanAmount(p: ProfileSave, from: ResourceId, to: ResourceId, amount: number): number {
  const out = exchangeYield(p, from, to, amount); if (out < 1) return amount; let lo = 1, hi = amount;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (exchangeYield(p, from, to, mid) >= out) hi = mid; else lo = mid + 1; } return lo;
}
