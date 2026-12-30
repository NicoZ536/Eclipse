/** Eigene Gebiete des Inhaltspakets: gezeichnete Karten, eigene Grundrisse. Ohne solche Gebiete lädt es niemand. */
import { baseSpec, handLevel, rollLayout, rolledGen } from '../lands';
import { addPart } from '../parts';

addPart('lands', { baseSpec, handLevel, rollLayout, rolledGen });
