/**
 * Wer außer dem Aufgebot des Gebiets (`castOf` in stage.ts) noch auftreten wird. Der Auftrag nennt Zwischengegner, Benannte und Verbündete aus anderen Gebieten; entstünde ihr Modell erst beim Auftritt,
 * stünde das Bild dafür 50 bis 400 ms still.
 */
import { figureOf } from '../data/npcs/book';
import { questText } from '../data/chapters';
import { looksOf } from '../data/quests/beats/looks';
import type { MapSpec } from '../contracts/sim';
import type { EnemyId } from '../contracts/ids';
import { Enemies } from '../sim/registry';
import { optsOf } from '../sim/world/quests/beats';
import { NAMED } from '../sim/world/quests/named';

export interface QuestCast { /** treten sicher auf */ foes: string[]; /** kommen vielleicht: Verbündete des Auftrags, Gegner aus Prüfungen und Höhepunkten */ later: string[] }
/** Ereignisse und Höhepunkte holen sie in jedem Gebiet */ const ANYWHERE = ['shadow_hunter', 'cursed_knight'];

export function questCast(spec: Pick<MapSpec, 'regionId' | 'quest'>): QuestCast {
  const q = spec.quest, foes = new Set<string>(), folk = new Set<string>(); if (spec.regionId === 'hub') return { foes: [], later: [] };
  /* wie `spawnNamed`: eigene Daten gehen vor, sonst springt eine Elite ein */ const foe = (id: string | true | undefined) => { if (typeof id !== 'string') return; const own = Enemies.find(id as EnemyId) ? id : NAMED[id]?.stand; if (own) foes.add(own); };
  if (q) {
    const text = questText(q.id), beats: readonly string[] = q.beats ?? text?.beats ?? [], looks = looksOf(spec.regionId); foe(q.foe); foe(text?.chief);
    beats.forEach((b, n) => {
      const o = optsOf(q, n); foe(o.foe); if (o.npc) folk.add(o.npc);
      if (b === 'nest') { foes.add('beat_core'); foe(looks.brood); } else if (b === 'duel') foe(looks.champion); else if (b === 'runner') foe(looks.thief); else if (b === 'sleepers') foe(looks.sleeper); else if (b === 'ally') folk.add(looks.npc);
    });
    for (const n of [text?.mark?.npc, ...(text?.band ?? []), ...(/^(free|escort)$/.test(q.kind) ? ['woodcutter'] : [])]) if (n) folk.add(n);
  }
  return { foes: [...foes], later: [...ANYWHERE.filter((id) => !foes.has(id)), ...[...folk].map((n) => 'npc_' + figureOf(n))] };
}
