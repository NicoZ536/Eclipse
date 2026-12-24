/** Jagdbrett: Die Stilregeln der Seite gehören ihr. Beim Umbau der Gebäude waren fremde Regeln weggefallen, und in der Auftragsliste klebten Titel und Namen aneinander. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THING } from '../src/ui/panels/things';

const DIR = 'src/ui/styles/', css = readdirSync(DIR).filter((f) => f.endsWith('.css')).map((f) => readFileSync(DIR + f, 'utf8')).join('\n'), src = readFileSync('src/ui/panels/board.ts', 'utf8');
describe('Jagdbrett: Gestaltung', () => {
  it('jede eigene Klasse der Seite hat eine Stilregel', () => {
    const used = [...new Set([...src.matchAll(/h\('[a-z0-9]+((?:\.[\w-]+)+)'/g)].flatMap((m) => m[1]!.slice(1).split('.')))].filter((c) => c.includes('-')); expect(used.length).toBeGreaterThan(10);
    expect(used.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(css))).toEqual([]);
  });
});
describe('Große Karte', () => {
  it('kennt Spuren, Fundstücke und Kurbeln, jede mit eigenem Zeichen in der Legende', () => { const l = ['hunt_track', 'hunt_find', 'crank'].map((k) => THING[k as 'crank']!); expect(l.map((d) => d[1])).toEqual(['Spur', 'Fundstück', 'Kurbel']); expect(new Set(l.map((d) => d[0])).size).toBe(3); });
  it('zeigt das Ziel der Jagd neben dem Auftrag', () => { const map = readFileSync('src/ui/panels/map.ts', 'utf8'); expect(map).toMatch(/run\.hunt\?\.goal/); expect(map).toMatch(/boardLines\(run\)/); });
});
