/** Figuren, deren Körper aus einer Modelldatei kommt (render/imported). Knochen, Haltung, Bewegungen, Waffe und angelegte Ausrüstung stammen weiter aus dem Bauplan der Figur; nennt die Datei eigene Körpermaße, passt sich das Skelett ihnen an. */
import { Color, type BufferGeometry } from 'three';
import type { FigureLook } from '../../contracts/sim';
import { importedFile, type ImportedModel } from '../imported';
import { heroTiers, importedName } from '../imported/table';
import { thinSteps, type ThinOpts } from './core/lod';
import { bakeSteps, withoutBody } from './core/sculpt';
import { limitsFor } from './core/stages';
import { inBits, type Steps } from './core/tables';
import { gearFiles } from './gear/wear';
import type { FigureModel } from './model';
import { HERO_MODELS } from './models';

/** Gröbstes Raster (m) für Anbauteile: Stab, Kolben und Laterne sind schmaler als der Leib, im Raster der einfachen Gegner zerfielen Äste und Klingen in lose Stücke */
const GEAR = 0.042;
/** So viele Dreiecke hat eine Figur mit Ausrüstung in der Spielansicht höchstens */
const MOST = 14_000, COARSER = [1, 1.18, 1.4, 1.7];
const bodyName = (id: string, look: FigureLook): string => importedName('figures', ...(id in HERO_MODELS ? heroTiers(id, look.armorTier) : [id]));
/** alle Dateien, die eine Figur in diesem Aussehen braucht */
export const filesOfFigure = (id: string, look: FigureLook): string[] => {
  const body = bodyName(id, look), gear = id in HERO_MODELS ? gearFiles(look) : [];
  return [...new Set(body ? [body, ...gear] : gear)];
};
/** der Körper aus der Datei, falls er schon da ist */
export function bodyFile(id: string, look: FigureLook): ImportedModel | null {
  const name = bodyName(id, look);
  return name ? importedFile(name) : null;
}

/** So nah (linear, je Kanal) muss eine Farbe der Datei am genannten Ton liegen, damit sie umgefärbt wird */
const SAME = 0.002;
function dyed(data: ImportedModel['data'], dye: Record<string, string> | undefined): ImportedModel['data'] {
  if (!dye) return data;
  const pairs = Object.entries(dye).map(([from, to]) => [new Color(from).toArray(), new Color(to).toArray() as [number, number, number]] as const);
  const looks = data.looks.map((look) => {
    const pair = pairs.find(([from]) => from.every((v, k) => Math.abs(v - look.c[k]!) < SAME));
    return pair ? { ...look, c: pair[1] } : look;
  });
  return { ...data, looks };
}

/** Das volle Netz einer Figur noch einmal, Feld für Feld wie in `buildImported` */
function* solidSteps(file: ImportedModel, build: () => FigureModel): Steps<BufferGeometry> {
  if (file.open) yield* file.open(); // am Stück kostete das Auspacken mitten im Spiel ein halbes Bild
  const { data, make } = file, m = yield* inBits(() => withoutBody(broughtBy(data), data, build)), gear = m.geometry; yield;
  if (data.fit) { yield* bakeSteps(gear); make.shiftMesh(gear, make.fitModel(m, data.fit)); }
  const body = yield* make.figureNear(dyed(data, m.dye), m.rig); yield; yield* bakeSteps(gear);
  return make.joinMeshes(body, gear);
}
/** eigene Funktion: In `buildImported` hielte der Rahmen auch alle Zwischennetze fest */ const again = (file: ImportedModel, build: () => FigureModel) => () => solidSteps(file, build);
const broughtBy = (data: ImportedModel['data']) => new Set((['R', 'L'] as const).filter((hand) => data.bones?.includes('wpn' + hand)));

/** Baut die Figur um den Körper aus der Datei; null, wenn er nicht passt (fehlender Knochen). Dann gilt das bisherige Modell. */
export function* buildImported(file: ImportedModel, build: () => FigureModel, detail: number, near: Omit<ThinOpts, 'hull'>, far: Omit<ThinOpts, 'hull'>): Steps<FigureModel | null> {
  const { data, make } = file, m = yield* inBits(() => withoutBody(broughtBy(data), data, build)), gear = m.geometry;
  yield;
  try {
    // Die Ausrüstung zeichnet sich am Bauplan, erst danach nimmt das Skelett die Maße des Modells an
    if (data.fit) { yield* bakeSteps(gear); make.shiftMesh(gear, make.fitModel(m, data.fit)); }
    const body = yield* make.figureStages(dyed(data, m.dye), m.rig, near, far);
    yield;
    yield* bakeSteps(gear);
    const solid = make.joinMeshes(body.near, gear);
    if (detail === 1) { m.geometry = solid; for (const g of [body.mid, body.far]) g.dispose(); return m; }
    if (m.ghost) { m.geometry = solid; return m; }
    const hull = m.height / 24, thin = function* (o: Omit<ThinOpts, 'hull'>, hullCell: number) { return gear.index!.count ? yield* thinSteps(gear, { ...o, hull: hullCell }) : gear; };
    // Schwere Trachten: lieber gröber gerastert als über dem Deckel
    let worn = gear;
    for (const k of COARSER) { worn = yield* thin({ ...near, body: Math.min(near.body, GEAR) * k }, hull); if (((body.mid.userData.body as number) + (worn.userData.body as number)) / 3 <= MOST) break; }
    m.geometry = make.joinMeshes(body.mid, worn); yield;
    m.far = make.joinMeshes(body.far, yield* thin(far, hull * 1.6));
    m.solid = solid; solid.userData.unseen = true; m.again = again(file, build);
    m.limits = limitsFor(near.body * (detail > 0.85 ? 0.75 : 1), far.body);
    return m;
  } catch (e) {
    console.warn(`Modelldatei ${file.name} passt nicht, es bleibt beim bisherigen Modell:`, e);
    return null;
  }
}
