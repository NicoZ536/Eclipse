import { describe, expect, it } from 'vitest';
import '../src/film/morning';
import { LATE_FILMS } from '../src/contracts/film';
import { whenScript } from '../src/film/late';
import { SCRIPTS } from '../src/film/script';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';

await Promise.all(LATE_FILMS.map(whenScript));
const all = Object.values(SCRIPTS);
describe('Filme: Ton zum Bild', () => {
  it('jede Einstellung hat ein Geräusch oder eine Stimme; Musik und Wind allein genügen nicht', () => {
    const mute = all.flatMap((s) => s.cuts.filter((c) => { const on = (a: number, b: number) => a < c.at + c.dur && b > c.at; return !s.cues.some((x) => on(x.at, x.at + (x.dur ?? 0.8))) && !s.beds.some((b) => !b.snd.startsWith('bed_') && on(b.at, b.to)) && !s.voice.some((v) => on(v.at, v.at + v.dur)); }).map((c) => `${s.id} ${c.id}`)); expect(mute).toEqual([]);
  });
  it('jedes Geräusch, jedes Bett und jedes Stück liegt im Verzeichnis und im Film', () => { for (const s of all) { for (const c of s.cues) { expect(MANIFEST.sfx[c.snd]?.length, `${s.id}: ${c.snd}`).toBeGreaterThan(0); expect(c.at, `${s.id}: ${c.snd}`).toBeGreaterThanOrEqual(0); expect(c.at, `${s.id}: ${c.snd}`).toBeLessThan(s.dur); } for (const b of s.beds) expect(MANIFEST.sfx[b.snd]?.length ?? MANIFEST.ambience[b.snd.slice(4)] ? 1 : 0, `${s.id}: ${b.snd}`).toBe(1); for (const m of s.score) expect(MANIFEST.music[m.track], `${s.id}: ${m.track}`).toBeTruthy(); } });
  it('eine Schleife als Geräusch hat ein gesetztes Ende: Sonst risse sie am Dateiende ab', () => { expect(all.flatMap((s) => s.cues.filter((c) => SOUNDS[c.snd]?.loop && !c.dur).map((c) => `${s.id} ${c.snd}`))).toEqual([]); });
  it('Swantjes Ruder klingt, wenn das Blatt eintaucht: alle 2,5 s', () => { for (const c of SCRIPTS.n_close!.cues.filter((x) => x.snd === 'sea_oar')) expect(Math.abs(((c.at + 0.1 + 1.25) % 2.5) - 1.25), `${c.at}`).toBeLessThan(0.15); });
});
