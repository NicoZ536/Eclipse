/** Baut alle Requisiten einer Karte, ohne sie aufzustellen. Läuft im Helfer (`props.worker.ts`), damit das Betreten sie fertig vorfindet. Was hier fehlt, baut die Umgebung wie bisher selbst. */
import * as THREE from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
import { createWorldUniforms } from '../core/world';
import { findDef, propGeometry, propLod, propShadow } from '../props';
import './beam';
import { createBorders } from './borders';
import { buildField } from './field';
import { createGates } from './gates';
import { createInteractables } from './interactables';
import { planOf } from './cover';
import { gridOf, Occluders } from './occluders';
import { themeOf } from './theme';
import type { EnvCtx, Placed } from './types';

/** Was die Auswahl der Modelle bestimmt; `detail` entscheidet über Bewuchs und Geröll am Rand */
export type PropsQuality = Pick<QualitySettings, 'tier' | 'shadows' | 'detail'>;
/** `built` nach jedem fertigen Modell samt seinen Fassungen */
export function buildPropsOf(map: LevelMap, q: PropsQuality, built: () => void = () => {}) {
  const theme = themeOf(map), high = q.tier === 'high', cell = high ? 0 : q.tier === 'medium' ? 0.09 : 0.11, done = new Set<THREE.BufferGeometry>();
  const add = (p: Pick<Placed, 'kind' | 'variant'>) => { const d = findDef(p.kind); if (!d) return; const g = propGeometry(p.kind, p.variant, theme); if (done.has(g)) return; done.add(g); const l = propLod(g, cell); if (d.tall) gridOf(l); planOf(g); /* auch Weiches: Der Kartenrand misst daran, ob er Platz hat */ if (q.shadows) propShadow(g, high ? 1 : 2); built(); };
  const ctx = { root: new THREE.Group(), map, field: buildField(map), theme, q, u: createWorldUniforms(), occluders: new Occluders(), place: add, probe: add, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx;
  for (const p of map.props) add(p); createBorders(ctx);
  if (map.tower) { propGeometry('i_tower_lens', 0, theme); built(); }
  // Nur Zugabe: Diese Bauteile rechnen sonst beim Betreten
  try { createGates(ctx); createInteractables({ ...ctx, map: { ...map, interactables: map.interactables.map((i) => (i.kind === 'npc' ? { ...i, kind: 'building' } : i)) } }, true); } /* Bewohner sind Figuren, die baut die Bühne */ catch { /* dann eben dort */ }
}
