/** Aussehen der Abläufe je Gebiet. Ein Auftrag überschreibt einzelne Angaben mit `acts` (BeatOpts in data/chapters/types). */
import type { Element, EnemyId, PropKind } from '../../../contracts/ids';
import type { Gate } from '../../../contracts/sim';

export interface BeatLooks {
  /** Brutstelle und was herauskommt */ nest: PropKind; brood: EnemyId; /** Junge sind schwächer als ihre Art: Anteil am Leben */ frail?: number;
  /** Schläfer, Dieb, Benannter im Duell */ sleeper: EnemyId; thief: EnemyId; champion: EnemyId;
  /** falsche Ziele, wenn der Auftrag selbst keines vorgibt */ decoy: PropKind;
  /** Wer dort schon kämpft: Figur und Name */ npc: string; friend: string;
  /** was von oben kommt: Fläche, Element */ fall: { look: string; element: Element };
  /** was den Weg nach vorn versperrt */ way: Gate['look'];
  /** Falle, in die man lockt */ trap: PropKind; bang: Element;
}
const LOOKS: Record<string, BeatLooks> = {
  woods: { nest: 'roots', brood: 'shadeling', sleeper: 'thorn_beast', thief: 'shadow_hunter', champion: 'lost', decoy: 'rune_stone', npc: 'woodcutter', friend: 'Der Holzfäller', fall: { look: 'rockfall', element: 'physical' }, way: 'trunk', trap: 'barrel', bang: 'fire' },
  valtheris: { nest: 'coffin', brood: 'shadeling', sleeper: 'lost', thief: 'lost', champion: 'cursed_knight', decoy: 'gravestone', npc: 'talla', friend: 'Talla', fall: { look: 'rockfall', element: 'physical' }, way: 'portcullis', trap: 'barrel', bang: 'fire' },
  sanctum: { nest: 'coral', brood: 'shadeling', sleeper: 'drowned', thief: 'drowned', champion: 'drowned', decoy: 'altar', npc: 'maera', friend: 'Maera', fall: { look: 'geyser', element: 'ice' }, way: 'bridge', trap: 'crystal_blue', bang: 'lightning' },
  ashlands: { nest: 'lava_vent', brood: 'shadeling', sleeper: 'thorn_beast', thief: 'ember_fiend', champion: 'cursed_knight', decoy: 'urn', npc: 'brannoc', friend: 'Brannoc', fall: { look: 'meteor', element: 'fire' }, way: 'wall', trap: 'barrel', bang: 'fire' },
  citadel: { nest: 'rift', brood: 'shadeling', sleeper: 'cursed_knight', thief: 'shadow_hunter', champion: 'cursed_knight', decoy: 'crystal_violet', npc: 'talla', friend: 'Talla', fall: { look: 'eclipse_orb', element: 'shadow' }, way: 'veil', trap: 'crystal_violet', bang: 'arcane' },
  skychain: { nest: 'cold_forge', brood: 'shadeling', sleeper: 'link_mender', thief: 'link_mender', champion: 'sol_pike', decoy: 'chain_link', npc: 'woodcutter', friend: 'Ein Geselle', fall: { look: 'meteor', element: 'fire' }, way: 'portcullis', trap: 'barrel', bang: 'fire' },
  frostcrown: { nest: 'ice_spire', brood: 'shadeling', sleeper: 'ice_hound', thief: 'lost', champion: 'cursed_knight', decoy: 'snow_drift', npc: 'woodcutter', friend: 'Ein Schaufler', fall: { look: 'snow_mound', element: 'ice' }, way: 'portcullis', trap: 'barrel', bang: 'fire' },
  mistsea: { nest: 'kelp', brood: 'shell_crab', frail: 0.4, sleeper: 'wreck_sailor', thief: 'wreck_sailor', champion: 'anchor_hauler', decoy: 'crate', npc: 'swantje', friend: 'Swantje', fall: { look: 'rockfall', element: 'physical' }, way: 'fire', trap: 'barrel', bang: 'fire' },
  lightsands: { nest: 'coffin', brood: 'shadeling', sleeper: 'dune_walker', thief: 'sand_jackal', champion: 'mirror_bearer', decoy: 'urn', npc: 'tarik', friend: 'Tarik', fall: { look: 'rockfall', element: 'physical' }, way: 'portcullis', trap: 'urn', bang: 'fire' },
  undercity: { nest: 'dug_earth', brood: 'cave_bat', sleeper: 'cellar_dweller', thief: 'tunnel_digger', champion: 'bell_bearer', decoy: 'candle_wall', npc: 'greta', friend: 'Greta', fall: { look: 'rockfall', element: 'physical' }, way: 'wall', trap: 'barrel', bang: 'fire' },
  morningland: { nest: 'haystack', brood: 'night_moth', sleeper: 'veil_walker', thief: 'bell_footman', champion: 'shutter_guard', decoy: 'straw_mat', npc: 'pilgrim', friend: 'Ein Erntehelfer', fall: { look: 'rockfall', element: 'physical' }, way: 'portcullis', trap: 'barrel', bang: 'fire' },
};
export const looksOf = (region: string): BeatLooks => LOOKS[region] ?? LOOKS.woods!;
