import { describe, expect, it } from 'vitest';
import './meta.helpers';
import { defaultSettings, newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';

const load = (change: (s: any) => void) => { const p: any = structuredClone(newProfile()); delete p.settings.keySet; p.settings.keys.heavy = 'Mouse2'; p.settings.keys.guard = 'KeyC'; change(p.settings); return repairProfile(p).profile.settings; };
describe('Belegung am PC', () => {
  it('Blocken liegt auf der rechten Maustaste, keine Taste ist doppelt vergeben', () => { const k = defaultSettings().keys; expect(k.guard).toBe('Mouse2'); expect(k.heavy).toBe('KeyC'); expect(new Set(Object.values(k)).size).toBe(Object.keys(k).length); });
  it('stellt eine nie geänderte alte Belegung um und zeigt beide Hinweise noch einmal', () => {
    const s = load((x) => { x.seenHints = ['move', 'block', 'heavy']; }); expect([s.keys.guard, s.keys.heavy, s.keySet]).toEqual(['Mouse2', 'KeyC', 1]); expect(s.seenHints).toEqual(['move']);
  });
  it('lässt eigene Belegungen in Ruhe', () => { const s = load((x) => { x.keys.guard = 'KeyX'; }); expect([s.keys.guard, s.keys.heavy]).toEqual(['KeyX', 'Mouse2']); });
  it('wer nach der Umstellung zurücktauscht, behält das', () => { const s = load((x) => { x.keySet = 1; }); expect([s.keys.guard, s.keys.heavy]).toEqual(['KeyC', 'Mouse2']); });
});
