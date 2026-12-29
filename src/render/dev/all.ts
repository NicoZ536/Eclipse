/** Für Entwicklerseiten: lädt alles, was im Spiel erst nach und nach kommt, bevor die Seite selbst beginnt. */
import { filmSets } from '../film/film';
import { loadAllPacks } from '../figures/packs';
import { loadAllImported } from '../imported';
import { loadAllPlans } from '../props/plans';
import { theWorld } from '../world';
await Promise.all([loadAllPacks(), theWorld.whole(), filmSets.whole(), loadAllImported(), loadAllPlans()]);
