/** Was die große Karte an Gegenständen zeigt: Zeichen und Name für die Legende */
import type { Interactable } from '../../contracts/sim';

export const THING: Partial<Record<Interactable['kind'], [glyph: string, label: string]>> = { chest: ['chestbox', 'Truhe'], shrine: ['sanctuary', 'Schrein'],
  cursed_shrine: ['curse', 'Verfluchter Schrein'], merchant: ['market', 'Händler'], lost_soul: ['spirit', 'Verlorene Seele'], blood_altar: ['bleed', 'Blutaltar'], sealed_gate: ['lock', 'Siegel'], campfire: ['campfire', 'Lagerfeuer'],
  lore: ['scroll', 'Aufzeichnung'], resource: ['shards', 'Rohstoff'], signal_fire: ['campfire', 'Signalfeuer'], flotsam: ['bag', 'Strandgut'], convoy: ['anchor', 'Fischerboot'], npc: ['person', 'Gefährte'], exit_portal: ['portal', 'Heimweg'], ice_door: ['ice', 'Vereiste Tür'], hunt_track: ['boots', 'Spur'], hunt_find: ['bag', 'Fundstück'], crank: ['lever', 'Kurbel'] };
