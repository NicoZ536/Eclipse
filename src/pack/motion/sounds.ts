/** Eigene Aufnahmen mit der Kennung `asset:<…>`: in Filmen Stimme, Geräusch, Klangbett und Musik, auf der Karte Klangquellen. Die Klangmaschine schlägt sie in denselben Verzeichnissen nach wie die Klänge des Spiels. */
import { MANIFEST, SOUNDS, type SoundInfo } from '../../audio/manifest';
import { swaps } from '../../core/swap';
import { packFiles } from '../files';
import { type CutsceneData, ownSounds } from '../shape/cutscenes';
import { assetId } from '../shape/sounds';

/** Kennung → gemessene Lautheit */
export type OwnSounds = ReadonlyMap<string, number | undefined>;
const fileOf = (ref: string) => `film/${ref}.mp3`;
/** Unsichtbar für alle, die Verzeichnisse auflisten: Eine eigene Aufnahme gehört nur dem, der sie nennt. */
const lend = <T,>(table: Record<string, T>, ref: string, value: T) => { Object.defineProperty(table, ref, { value, configurable: true, enumerable: false, writable: true }); };

const wishes = new Map<object, OwnSounds>(), lent = new Set<string>(); let listening = false;
const all = () => new Map([...wishes.values()].flatMap((w) => [...w]));
/** Trägt ein, welche Aufnahmen `who` braucht (Filme, Karte); was niemand mehr braucht, verschwindet. */
export function lendSounds(who: object, want: OwnSounds): void {
  if (want.size) wishes.set(who, want); else if (!wishes.delete(who)) return; if (!listening) { listening = true; packFiles.on((id) => { if (all().has(`asset:${id}`)) refresh(); }); } refresh();
}
function refresh(): void {
  const want = all(); for (const ref of lent) if (!want.has(ref)) { swaps.delete(`audio/${fileOf(ref)}`); delete MANIFEST.sfx[ref]; delete MANIFEST.music[ref]; delete SOUNDS[ref]; lent.delete(ref); }
  for (const [ref, lufs] of want) { const url = packFiles.get(assetId(ref)); if (!url) continue; swaps.set(`audio/${fileOf(ref)}`, url); lend(MANIFEST.sfx, ref, [fileOf(ref)]); lend(MANIFEST.music, ref, fileOf(ref)); lend<SoundInfo>(SOUNDS, ref, { pack: 'film', load: 'now', rate: 44100, level: 0, /* als Klangbett in Schleife, ganz */ loop: [[0, 0]], lufs: lufs === undefined ? [] : [lufs] }); lent.add(ref); }
}

export class FilmSounds { set(data: Readonly<CutsceneData>): void { lendSounds(this, new Map(Object.values(data.films).flatMap((f) => [...ownSounds(f.reel)]))); } }
