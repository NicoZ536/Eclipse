import type { FilmCast, FilmId, LateFilmId } from '../../../contracts/film';
import { Late } from '../../../core/late';
import type { SetId } from '../../../film/script';
import { waitFor, type Steps } from '../../figures/core/tables';
import type { FilmStage } from '../stage';
import type { FilmSet } from './common';
import { CellarSet } from './cellar';
import { CourtSet } from './court';
import { DarkSet } from './dark';
import { DuneSet } from './dunes';
import { FieldSet } from './field';
import { ForgeSet } from './forge';
import { GardenSet } from './garden';
import { HeavenSet } from './heaven';
import { HillSet } from './hill';
import { LairSet } from './lairs';
import { PassSet } from './pass';
import { RoadSet } from './road';
import { TowerSet } from './tower';
import { YardSet } from './yard';

export type Make = (st: FilmStage, cast: FilmCast, film: FilmId) => Steps<FilmSet>;
/** Eigene Schauplätze der nachgeladenen Filme: je Film ein Programmteil, den erst sein Vorbau holt. Alphabetisch. */
const part = (id: LateFilmId, load: () => Promise<{ build: Make }>) => new Late(`Schauplatz ${id}`, load);
export const SET_PARTS: Record<LateFilmId, Late<{ build: Make }>> = {
  b_ashlands: part('b_ashlands', () => import('./b_ashlands')),
  b_citadel: part('b_citadel', () => import('./b_citadel')),
  b_valtheris: part('b_valtheris', () => import('./b_valtheris')),
  b_woods: part('b_woods', () => import('./b_woods')),
  c_close: part('c_close', () => import('./c_close')),
  h_kater: part('h_kater', () => import('./h_kater')),
  j_open: part('j_open', () => import('./j_open')),
  n_close: part('n_close', () => import('./n_close')),
  s_joren: part('s_joren', () => import('./s_joren')),
};
const late = (id: LateFilmId): Make => function* (st, cast, film) { const p = SET_PARTS[id]; yield* waitFor(() => !!p.fetch() || p.failed, 60_000); if (!p.now) throw new Error(`Schauplatz ${id} nicht geladen`); return yield* p.now.build(st, cast, film); };
/** Schauplatz → Bau in Schritten */
export const SETS: Record<SetId, Make> = {
  hill: (st) => HillSet.build(st), yard: (st) => YardSet.build(st), forge: (st) => ForgeSet.build(st), sky: (st) => HeavenSet.build(st), tower: (st) => TowerSet.build(st), field: (st) => FieldSet.build(st),
  glade: (st) => LairSet.build(st, 'glade'), gate: (st) => LairSet.build(st, 'gate'), deep: (st) => LairSet.build(st, 'deep'), throne: (st) => LairSet.build(st, 'throne'),
  dark: (st) => DarkSet.build(st, false), lamp: (st) => DarkSet.build(st, true), road: (st, cast, film) => RoadSet.build(st, cast, film), court: (st, cast, film) => CourtSet.build(st, cast, film), pass: (st, cast, film) => PassSet.build(st, cast, film), dunes: (st, cast) => DuneSet.build(st, cast), cellar: (st) => CellarSet.build(st), garden: (st, cast) => GardenSet.build(st, cast),
  ...(Object.fromEntries(Object.keys(SET_PARTS).map((id) => [id, late(id as LateFilmId)])) as Record<LateFilmId, Make>),
};
