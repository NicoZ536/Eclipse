import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { DUCKS } from '../src/audio/ducking';
import { CROWD, DEFAULTS, Mixer } from '../src/audio/mixer';
import { defaultSettings, newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';
import { factories, node } from './audio.kit';

const mixer = () => new Mixer({ ...factories(), currentTime: 0, sampleRate: 48000 } as any, node());
/** Produkt aller Verstärkungen auf dem kürzesten Weg vom Bus zum Ausgang, in dB */
const path = (m: Mixer, slider: string) => 20 * Math.log10((m as any).sliders[slider].gain.value);
const load = (settings: object) => repairProfile({ ...newProfile(), settings } as any).profile.settings;

describe('Einstellungen des Klangs', () => {
  it('alte Spielstände laden: Umgebung 0,7, Ausgabe und Dichte bleiben offen', () => {
    const old = defaultSettings() as any; delete old.volume.ambience; old.volume.sfx = 0.5; const s = load(old); expect(s.volume).toEqual({ master: 0.8, music: 0.7, sfx: 0.5, voice: 0.9, ambience: 0.7 }); expect(s.audioOutput).toBeUndefined(); expect(s.soundDensity).toBeUndefined();
  });
  it('Gültiges bleibt, Unsinn verschwindet', () => {
    const s = load({ ...defaultSettings(), audioOutput: 'headphones', soundDensity: 'calm' }); expect([s.audioOutput, s.soundDensity]).toEqual(['headphones', 'calm']);
    const bad = load({ ...defaultSettings(), audioOutput: 'laut', soundDensity: 3, volume: { ...defaultSettings().volume, ambience: 'x' } }); expect(bad.audioOutput).toBeUndefined(); expect(bad.soundDensity).toBeUndefined(); expect(bad.volume.ambience).toBe(0.7);
  });
  it('Vorgaben des Mischpults und des Spielstands stimmen überein', () => { expect(defaultSettings().volume).toEqual(DEFAULTS); });
  it('Umgebung regelt nur Betten, Zufall und Dauerquellen; Schritte und Beute hängen an Klänge', () => {
    const m = mixer(), v = { ...DEFAULTS }; m.apply({ volume: v, muted: false }); expect(path(m, 'air')).toBeCloseTo(0, 6); expect(m.input('air')).not.toBe(m.input('world')); expect((m.input('air') as any).to[0]).toBe((m.input('world') as any).to[0]); /* gleiche Absenkung für beide */ expect((m.bed as any).to).toEqual([m.input('air')]);
    m.apply({ volume: { ...v, ambience: 0 }, muted: false }); expect((m.input('air') as any).gain.value).toBe(0); expect((m.input('world') as any).gain.value).toBe(1); expect(path(m, 'rest')).toBeCloseTo(0, 6); m.apply({ volume: { ...v, ambience: undefined }, muted: false }); expect(path(m, 'air')).toBeCloseTo(0, 6);
  });
  it('„Klänge“ auf null lässt die Umgebung stehen, und umgekehrt', () => {
    const m = mixer(), muted = (b: 'air' | 'world' | 'own' | 'ally') => { const seen = new Set<any>(), walk = (n: any): boolean => { if (!n || seen.has(n)) return false; seen.add(n); if (n.gain?.value === 0 && !n.type) return false; return !n.to?.length || n.to.some(walk); }; return !walk(m.input(b)); };
    m.apply({ volume: { ...DEFAULTS, sfx: 0 }, muted: false }); expect([muted('world'), muted('ally'), muted('own'), muted('air')]).toEqual([true, true, true, false]); m.apply({ volume: { ...DEFAULTS, ambience: 0 }, muted: false }); expect([muted('world'), muted('own'), muted('air')]).toEqual([false, false, true]);
  });
  it('im Gedränge kommt die Musik nach, sonst nicht; der Regler gilt weiter, und nach dem Kampf ist alles wie vorher', () => {
    const m = mixer(), run = (n: number, s: number) => { for (let i = 0; i < s * 60; i++) m.crowd(n, 1 / 60); }; m.apply({ volume: { ...DEFAULTS }, muted: false });
    run(4, 10); /* ein einzelner Gegner */ expect(path(m, 'music')).toBeCloseTo(0, 6); run(20, 12); expect(path(m, 'music')).toBeGreaterThan(CROWD.db - 0.15); expect(path(m, 'music')).toBeLessThanOrEqual(CROWD.db); expect(path(m, 'close')).toBeCloseTo(0, 6);
    const up = path(m, 'music'); m.apply({ volume: { ...DEFAULTS, music: DEFAULTS.music / 2 }, muted: false }); expect(path(m, 'music')).toBeCloseTo(up - 40 * Math.log10(2), 3); m.apply({ volume: { ...DEFAULTS, music: 0 }, muted: false }); run(0, 2); expect((m as any).sliders.music.gain.value).toBe(0);
    m.apply({ volume: { ...DEFAULTS }, muted: false }); run(0, 25); expect(path(m, 'music')).toBeLessThan(0.1);
  });
  it('Fenster und Pause legen Welt und Musik zurück, nie Eigenes und Gefahr', () => { for (const n of ['window', 'pause'] as const) { expect(Object.keys(DUCKS[n].db)).not.toEqual(expect.arrayContaining(['own'])); expect((DUCKS[n].db as any).danger).toBeUndefined(); expect(DUCKS[n].hold).toBeNull(); } });
});
