/** Jeder Auftrag, Bosse eingeschlossen, auf jedem Schauplatz am gezeichneten Modell: Nichts steckt ineinander. Teil b von drei, damit sie nebeneinander laufen. */
import { it } from 'vitest';
import { check } from './overlap.check';
import { questCases } from './overlap.maps';

it('Aufträge: nichts steckt ineinander', () => check(questCases().filter((_, i) => i % 3 === 1)), 300000);
