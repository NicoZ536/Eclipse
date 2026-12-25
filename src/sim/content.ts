/** Lädt alle Inhalte in die Registries. Muss vor dem ersten `new World()` importiert werden. */
import '../data/statuses';
import '../data/abilities';
import '../data/classes';
import '../data/synergies';
import '../data/effects';
import '../data/talents';
import '../data/boons';
import '../data/enemies';
import '../data/elites';
import '../data/companions';
import '../data/bosses';
import '../data/midbosses';
import './ai/light';
import '../data/regions';
import '../data/legendaries';
import '../data/events';
import '../data/quests';
import '../data/npcs';
// Höhepunkte der Aufträge (data/quests/moments) fehlen hier: Die gebaute Seite holt sie mit der ersten Auftragskarte (app/charts), der Spielserver bindet sie selbst ein, beim Entwickeln und in Tests tut es tools/bau.ts
import '../data/prolog/foes';
import './world/prolog/things';
import { generateItem, rank } from '../data/items';
import { foundWeapon } from '../data/prolog/reward';
import { useForge } from './loot';

useForge({ generateItem, rank, foundWeapon });
