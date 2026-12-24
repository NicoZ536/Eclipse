/** Große Karte: zeigt, wohin Jagd und Auftrag vom Brett führen. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THING } from '../src/ui/panels/things';

describe('Große Karte', () => {
  it('kennt Spuren, Fundstücke und Kurbeln, jede mit eigenem Zeichen in der Legende', () => { const l = ['hunt_track', 'hunt_find', 'crank'].map((k) => THING[k as 'crank']!); expect(l.map((d) => d[1])).toEqual(['Spur', 'Fundstück', 'Kurbel']); expect(new Set(l.map((d) => d[0])).size).toBe(3); });
  it('zeigt das Ziel der Jagd neben dem Auftrag', () => { const map = readFileSync('src/ui/panels/map.ts', 'utf8'); expect(map).toMatch(/run\.hunt\?\.goal/); expect(map).toMatch(/boardLines\(run\)/); });
});
