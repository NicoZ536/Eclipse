/** Figurenpakete, bevor sie da sind. Eigene Datei: Hier darf nichts sie vorher laden. */
import './modelle.dateien';
import { describe, expect, it, vi } from 'vitest';
import { figureModel } from '../src/render/figures';
import { figureReady, packOf, patienceFor } from '../src/render/figures/packs';

describe('Figuren, die erst nachgeladen werden', () => {
  it('nichts, was am Stück gebaut wird, wartet auf ein Paket: Statt des Hauptfadens steht höchstens ein Stellvertreter', async () => {
    const t = performance.now(); expect(packOf('frost_nurse')).toBe('frost');
    expect(figureModel('frost_nurse', null, 0.5).key).toBe('lost'); expect(performance.now() - t).toBeLessThan(4000); const a = patienceFor('glacier'); expect(patienceFor('ice_hound')).toBeLessThanOrEqual(a);
    await vi.waitFor(() => { expect(figureReady('frost_nurse')).toBe(true); }, 20_000); expect(figureModel('frost_nurse', null, 0.5).key, 'der Stellvertreter wird nicht behalten').toBe('frost_nurse');
  });
});
