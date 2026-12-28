/** Startplätze der Gegner auf jeder Auftragskarte, siehe spawns.kit. Teil b von drei, damit sie nebeneinander laufen. */
import { it } from 'vitest';
import { questCases } from './overlap.maps';
import { checkSpawns } from './spawns.kit';

it('Aufträge: kein Gegner steckt in einem Ding oder sitzt in einer Nische fest', () => checkSpawns(questCases().filter((_, i) => i % 3 === 1)), 300000);
