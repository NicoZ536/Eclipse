/** Dauertest: Nirgends blickt man durch eine Figur hindurch. Sie zeichnet nur Vorderseiten; eine Fläche ohne Rückseite ist von hinten ein Loch (docs/befunde/durchblick.md). */
import './packs.all';
import './modelle.dateien';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { measure, subjects, wares, type StageName } from '../tools/modelle/durchsicht';

const read = (name: string): Uint8Array | null => { const file = new URL(`../src/render/imported/close/${name}.bin`, import.meta.url); return existsSync(file) ? new Uint8Array(readFileSync(file)) : null; };
/** Größte offene Stelle in cm², im Stand und in Bewegung. Die Fernstufe ist nur 60 bis 100 Bildpunkte hoch: Dort sind 90 cm² ein Strich von einem Bildpunkt Breite. */
const LIMIT: Record<StageName, number> = { close: 60, near: 60, mid: 60, far: 90 }, MOVING = 150;
/** Begründete Ausnahmen: Name, im Stand, in Bewegung */
const KNOWN: Record<string, { still?: number; moving?: number }> = {};
/** Die Kater tragen Fell statt Kleidern und werden von Hand gepflegt; gemeldet in docs/befunde/durchblick.md */
const OWN = /^(npc_)?cat_/;

const spread = <T>(list: T[], part: number, parts: number) => list.filter((_, i) => i % parts === part);
export const testFigures = (part: number, parts: number) => describe(`Rückseiten der Figuren, Teil ${part + 1} von ${parts}`, () => {
  it.each(spread(subjects().filter((s) => !OWN.test(s.name)), part, parts).map((s) => [s.name, s] as const))('%s', (name, s) => {
    const own = KNOWN[name], open = measure(s, read).flatMap((f) => [
      ...(f.area > (own?.still ?? LIMIT[f.stage]) ? [`${f.stage}: ${f.area.toFixed(0)} cm² an ${f.bone}${f.file ? ' (Modelldatei: node tools/modelle/rueckseiten.mjs)' : ''}, Blick ${f.yaw.toFixed(1)}/${f.el}`] : []),
      ...(f.moving > (own?.moving ?? MOVING) ? [`${f.stage}: ${f.moving.toFixed(0)} cm² in Bewegung`] : []),
    ]);
    expect(open, name).toEqual([]);
  });
});

/** Getragene Gegenstände. Die Nahstufe trägt dieselben Netze wie die Spielansicht; am Boden zeichnet lootGear.ts beide Seiten. */
export const testWares = (part: number, parts: number) => describe(`Rückseiten der Gegenstände, Teil ${part + 1} von ${parts}`, () => {
  it.each(spread(wares(), part, parts).map((s) => [s.name, s] as const))('%s', (name, s) => {
    expect(measure(s, read, true, 'close').filter((f) => f.area > LIMIT[f.stage]).map((f) => `${f.stage}: ${f.area.toFixed(0)} cm² an ${f.bone}, Blick ${f.yaw.toFixed(1)}/${f.el} (Modelldatei: node tools/modelle/rueckseiten.mjs --beute ${name})`), name).toEqual([]);
  });
});
