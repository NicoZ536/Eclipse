/** Schauseiten: Ziele und Dinge der Abläufe zeigen ihre Vorderseite der Kamera. */
import type { PropKind } from '../../../contracts/ids';
import { wrapAngle } from '../../../core/math';
import { BACK } from '../gen/canvas';

/** Dinge mit einer Schauseite: Kerzen, Bücher, Zeichen. Von hinten sähe man nur ein Brett und suchte vergeblich, was da leuchten soll */
const FRONT = new Set<PropKind>(['candle_wall', 'lectern', 'bookshelf', 'archive_shelf', 'bell_rope', 'loom', 'blind_mirror', 'weapon_rack', 'cellar_door', 'drafting_table', 'easel', 'hearth', 'pipes', 'obelisk', 'rune_stone', 'gravestone', 'bread_oven', 'banner', 'banner_torn']);
/** Flach behauen und ohne eigenes Licht: Die Sonne steht überall links im Bild, frontal zur Kamera läge die Schrift im Schatten */ const CARVED = new Set<PropKind>(['gravestone']), LIT = -0.85;
/** Wendet sie höchstens 57° von der Kamera weg, die immer aus derselben Richtung blickt */
export function facing(look: PropKind, rot: number): number { const off = wrapAngle(rot - BACK - Math.PI); if (CARVED.has(look)) return off >= -1 && off <= -0.65 ? rot : BACK + Math.PI + LIT; return !FRONT.has(look) || Math.abs(off) <= 1 ? rot : BACK + Math.PI + Math.sign(off); }
