/** Nebelmeer: Namen der Inseln und was man über sie weiß. Regeln: sim/world/sea, Karte: gen/sea. */
import type { IsleId, SeaBossId } from '../contracts/ids';
export { SEA_READY } from './stages';

export const ISLE_NAME: Record<IsleId, string> = { holm: 'Heringsholm', reef: 'Glockenriff', wrecks: 'Wrackstrand', watch: 'Runas Wacht' };
export interface IsleDef { id: IsleId; name: string; /** wer das Signalfeuer hütet */ keeper: SeaBossId | null; /** ein Satz für Seekarte und Portal */ about: string; /** was man vor dem Kampf wissen sollte */ hint: string }
export const ISLES: Record<IsleId, IsleDef> = {
  holm: { id: 'holm', name: ISLE_NAME.holm, keeper: 'net_master', about: 'Hier leben noch Menschen. Der tote Netzmeister Sönke hat Netze um den Hafen gespannt, damit niemand mehr hinausfährt und ertrinkt.', hint: 'Sönke wirft Netze. Lockt ihn bei Ebbe in den Schlick, dann bleibt er in seinem eigenen hängen.' },
  reef: { id: 'reef', name: ISLE_NAME.reef, keeper: 'fog_ringer', about: 'Gesche läutet seit hundert Jahren die Nebelglocke. Das Riff ist gewachsen, und jetzt führt der Klang die Schiffe auf die Felsen.', hint: 'Hinter den großen Felsen erreicht euch der Schall der Glocke nicht.' },
  wrecks: { id: 'wrecks', name: ISLE_NAME.wrecks, keeper: 'wreck_bosun', about: 'Bootsmann Harm zerlegt jedes Boot, das hier ankommt. Kapitänin Runa hat es ihm befohlen, damit keiner zurückfährt.', hint: 'Harm zerschlägt die Bootsrümpfe, hinter denen ihr steht. Die Flut spült neue an.' },
  watch: { id: 'watch', name: ISLE_NAME.watch, keeper: null, about: 'Auf ihrem gestrandeten Schiff „Morgenstern“ wacht Kapitänin Runa. Dichter Nebel liegt davor, bis zwei Signalfeuer brennen.', hint: 'Bleibt im Licht der Signalfeuer. Dort seht ihr Runas Angriffe rechtzeitig.' },
};
