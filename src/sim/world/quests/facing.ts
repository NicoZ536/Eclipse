/** Schauseiten: Ziele und Dinge der Abläufe zeigen ihre Vorderseite der Kamera. */
import type { PropKind } from '../../../contracts/ids';
import { wrapAngle } from '../../../core/math';
import { BACK } from '../gen/canvas';

/** Dinge mit einer Schauseite: Kerzen, Bücher, Zeichen. Von hinten sähe man nur ein Brett und suchte vergeblich, was da leuchten soll */
const FRONT = new Set<PropKind>(['candle_wall', 'lectern', 'bookshelf', 'archive_shelf', 'bell_rope', 'loom', 'blind_mirror', 'weapon_rack', 'cellar_door', 'drafting_table', 'easel', 'hearth', 'pipes', 'obelisk', 'rune_stone', 'gravestone', 'bread_oven', 'banner', 'banner_torn', 'gearwork', 'cogwheel']);
/** Wendet sie höchstens 40° von der Kamera weg, die immer aus derselben Richtung blickt */
export function facing(look: PropKind, rot: number): number { const off = wrapAngle(rot - BACK - Math.PI); return !FRONT.has(look) || Math.abs(off) <= 0.7 ? rot : BACK + Math.PI + Math.sign(off) * 0.6; }
