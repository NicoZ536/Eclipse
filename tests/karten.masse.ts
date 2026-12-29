/**
 * Vollmessung einzelner Gebiete über viele Startwerte: was ineinandersteckt, im Gelände steckt, schwebt, unsichtbar im Weg steht, sich durchlaufen lässt, verdeckt oder unerreichbar ist.
 * `WAS=ashlands,frei:citadel,hub VON=1 BIS=30 [NAME=ash_sled] npx vite-node tests/karten.masse.ts` · Gebiet = seine Auftragskarten, `frei:` = freie Karten, `hub` = Zuflucht in jedem Stand. Eine Zeile je Fund: Prüfung, Karte, Stelle.
 */
import type { RegionId } from '../src/contracts/ids';
import { probe } from './karten.kit';
import { hubCases, questCases, regionCases, type Case } from './overlap.maps';

const env = process.env, from = Number(env.VON ?? 7), to = Number(env.BIS ?? from), seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i), only = env.NAME?.split(','), pruef = env.PRUEF?.split(',');
const cases: Case[] = env.WAS!.split(',').flatMap((k) => (k === 'hub' ? hubCases() : k.startsWith('frei:') ? regionCases(seeds, [k.slice(5) as RegionId]) : seeds.flatMap((s) => questCases(s).filter((c) => (k === 'hunts' ? c.name.startsWith('hunt_') : c.spec.regionId === k || c.name.startsWith(k)))))).filter((c) => !only || only.some((n) => c.name.startsWith(n)));
const sum = new Map<string, number>(); let done = 0;
for (const c of cases) { for (const f of probe(c, pruef)) { sum.set(f.check, (sum.get(f.check) ?? 0) + 1); console.log([f.check, `${c.name}#${c.spec.seed}`, f.at, f.room, f.text].join('\t')); } done++; }
console.log(`${done} Karten`, JSON.stringify(Object.fromEntries(sum)));
