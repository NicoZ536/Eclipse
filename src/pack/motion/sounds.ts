/** Eigene Aufnahmen in Filmen: Stimme, Geräusch, Klangbett und Musik mit der Kennung `asset:<…>`. Das Filmsystem schlägt sie in denselben Verzeichnissen nach wie die Klänge des Spiels. */
import { MANIFEST, SOUNDS, type SoundInfo } from '../../audio/manifest';
import { swaps } from '../../core/swap';
import { packFiles } from '../files';
import { type CutsceneData, ownSounds } from '../shape/cutscenes';
import { assetId } from '../shape/sounds';

const fileOf = (ref: string) => `film/${ref}.mp3`;
/** Unsichtbar für alle, die Verzeichnisse auflisten: Eine eigene Aufnahme gehört nur ihrem Film. */
const lend = <T,>(table: Record<string, T>, ref: string, value: T) => { Object.defineProperty(table, ref, { value, configurable: true, enumerable: false, writable: true }); };

export class FilmSounds {
  private data: Readonly<CutsceneData> = { films: {} }; private lent = new Set<string>();
  constructor() { packFiles.on((id) => { if (this.wanted().has(`asset:${id}`)) this.set(this.data); }); }
  private wanted(): Map<string, number | undefined> { return new Map(Object.values(this.data.films).flatMap((f) => [...ownSounds(f.reel)])); }
  set(data: Readonly<CutsceneData>): void {
    this.data = data; const want = this.wanted(); for (const ref of this.lent) if (!want.has(ref)) { swaps.delete(`audio/${fileOf(ref)}`); delete MANIFEST.sfx[ref]; delete MANIFEST.music[ref]; delete SOUNDS[ref]; this.lent.delete(ref); }
    for (const [ref, lufs] of want) { const url = packFiles.get(assetId(ref)); if (!url) continue; swaps.set(`audio/${fileOf(ref)}`, url); lend(MANIFEST.sfx, ref, [fileOf(ref)]); lend(MANIFEST.music, ref, fileOf(ref)); lend<SoundInfo>(SOUNDS, ref, { pack: 'film', load: 'now', rate: 44100, level: 0, /* als Klangbett in Schleife, ganz */ loop: [[0, 0]], lufs: lufs === undefined ? [] : [lufs] }); this.lent.add(ref); }
  }
}
