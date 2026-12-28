/** Kleiderschichten: Was unter einem Überwurf oder Mantel liegt, bleibt in Bewegung darunter (tools/modelle/deckung.ts) */
import './packs.all';
import './modelle.dateien';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';
import { cover, glimpse } from '../tools/modelle/deckung';
import { posesOf } from '../tools/modelle/posen';

const SAMPLE = ['run', 'attack1', 'heavy', 'cast', 'hit', 'stagger'] as const;
const read = (name: string) => new Uint8Array(readFileSync(new URL(`../src/render/imported/data/${name}.bin`, import.meta.url)));

describe('Kleiderschichten', () => {
  it.each(['sol_crossbow', 'fleet_captain', 'boat_warden', 'cap_watcher', 'chain_marshal', 'wall_listener'])('%s: nichts Verdecktes blitzt auffällig hervor', (name) => {
    const file = read(name), { poses, rig } = posesOf(name, decodeModel(file.slice().buffer), SAMPLE), seen = glimpse(file, rig, poses, 5);
    expect(seen.mean, `${name}: Promille der Bildfläche; nach jeder Umwandlung „node tools/modelle/bedecken.mjs ${name}“`).toBeLessThan(11);
  }, 60_000);
  it('ändert an einer fertigen Figur kaum noch etwas und verliert keine sichtbaren Dreiecke', () => {
    const file = read('sol_crossbow'), { poses, rig } = posesOf('sol_crossbow', decodeModel(file.slice().buffer), SAMPLE), again = cover(file, rig, poses);
    expect(again.gone[0]!).toBeLessThan(120); expect(again.after).toBeLessThanOrEqual(again.before);
    expect(decodeModel(again.file.slice().buffer).bones).toEqual(decodeModel(file.slice().buffer).bones);
  }, 60_000);
});
