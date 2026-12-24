/**
 * Im Zusammenspiel baut jedes Gerät die Karte selbst aus dem Startwert. Die eingebauten Winkelfunktionen runden je Browser anders; hinge die Karte davon ab, stünde auf dem Telefon ein Stein, wo der Dienst keinen kennt.
 * Hier runden sie absichtlich falsch, wie in einem fremden Browser: Es muss trotzdem dieselbe Karte herauskommen, bis auf das letzte Bit.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { LevelMap } from '../src/contracts/sim';
import { generateLevel } from '../src/sim/world/generator';
import { hubCases, prologCases, questCases, regionCases } from './overlap.maps';

const LOOSE = ['sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'log', 'pow', 'hypot', 'cbrt'] as const, real = Object.fromEntries(LOOSE.map((k) => [k, Math[k]])) as Record<(typeof LOOSE)[number], (...a: number[]) => number>;
/** Jeder dritte Wert liegt eine Stelle daneben */
const foreign = () => { let n = 0; for (const k of LOOSE) (Math as any)[k] = (...a: number[]) => { const v = real[k](...a); return n++ % 3 || !v || !Number.isFinite(v) || Number.isInteger(v) ? v : v * (1 + 2.3e-16 * (n % 2 ? 1 : -1)); }; };
const home = () => Object.assign(Math, real);
afterEach(home);
/** Erste Abweichung, sonst leer */
const differs = (a: LevelMap, b: LevelMap): string => { for (const k of Object.keys(a) as (keyof LevelMap)[]) { const x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x !== y) { let i = 0; while (x[i] === y[i]) i++; return `${k}: ${x.slice(Math.max(0, i - 60), i + 40)} statt ${y.slice(Math.max(0, i - 60), i + 40)}`; } } return ''; };
const check = (l: ReturnType<typeof questCases>) => { const bad: string[] = []; for (const c of l) { const a = generateLevel(c.spec); foreign(); const b = generateLevel(c.spec); home(); const d = differs(a, b); if (d) bad.push(`${c.name}: ${d}`); } expect(l.length).toBeGreaterThan(0); expect(bad.length, bad.slice(0, 12).join('\n')).toBe(0); };

describe('Dieselbe Karte in jedem Browser', () => {
  it('das Rauschen wirkt', () => { const v = Array.from({ length: 30 }, (_, i) => Math.sin(i + 0.5)); foreign(); expect(v.filter((x, i) => x !== Math.sin(i + 0.5)).length).toBeGreaterThan(5); });
  it('alle Gebiete', () => check(regionCases([101, 7])), 240000);
  it('jeder Auftrag', () => check(questCases(11)), 600000);
  it('Zuflucht und erste Mission', () => check([...hubCases(), ...prologCases()]), 240000);
});
