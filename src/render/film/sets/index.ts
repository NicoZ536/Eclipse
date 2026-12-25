import type { FilmCast, FilmId } from '../../../contracts/film';
import type { SetId } from '../../../film/script';
import type { Steps } from '../../figures/core/tables';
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

type Make = (st: FilmStage, cast: FilmCast, film: FilmId) => Steps<FilmSet>;
/** Schauplatz → Bau in Schritten */
export const SETS: Record<SetId, Make> = {
  hill: (st) => HillSet.build(st), yard: (st) => YardSet.build(st), forge: (st) => ForgeSet.build(st), sky: (st) => HeavenSet.build(st), tower: (st) => TowerSet.build(st), field: (st) => FieldSet.build(st),
  glade: (st) => LairSet.build(st, 'glade'), gate: (st) => LairSet.build(st, 'gate'), deep: (st) => LairSet.build(st, 'deep'), throne: (st) => LairSet.build(st, 'throne'),
  dark: (st) => DarkSet.build(st, false), lamp: (st) => DarkSet.build(st, true), road: (st, cast, film) => RoadSet.build(st, cast, film), court: (st, cast, film) => CourtSet.build(st, cast, film), pass: (st, cast, film) => PassSet.build(st, cast, film), dunes: (st, cast) => DuneSet.build(st, cast), cellar: (st) => CellarSet.build(st), garden: (st, cast) => GardenSet.build(st, cast),
};
