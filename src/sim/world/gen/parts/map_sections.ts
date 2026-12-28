/** Was nur Aufträge brauchen: die Szenen an ihren Zielen und alle eigenen Abschnitte. Diese zusammen: Kapitel spielen auch außerhalb ihres Gebiets, und ein Teil je Gebiet müsste das wissen. Den Helfern fehlen sie im Kern (tools/bau.ts, `sectionsLate`), im Titel stehen sie schon. */
import { addPart } from '../parts';
import { SECTIONS } from '../sections';
import '../sections/morninglandPlans'; // deren Grundrisse stehen in einer eigenen Datei
import { addSite } from '../sites';
import { dressMark } from '../../quests/dress';
import { setDress } from '../../quests/map';

for (const s of SECTIONS) addSite(s); setDress(dressMark); addPart('sections', true);
