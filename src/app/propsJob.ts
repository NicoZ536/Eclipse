/** Was Seite und Requisitenhelfer (./props, ./props.worker) einander schicken */
import type { MapSpec } from '../contracts/sim';
import type { PropsQuality } from '../render/environment/propsOf';

/** Die Karte kommt fertig vom Kartenhelfer (`Charts.packOf`), als Speicherstück: Im Bild wird nichts ausgepackt, und der Helfer braucht keinen Kartenbau. */
export interface PropsJob { spec: MapSpec; map: ArrayBuffer; q: PropsQuality; /** auch Modelle aus Dateien bauen und den Vorrat nutzen; beides nicht, wenn ein Inhaltspaket Modelle austauscht */ files?: boolean; keep?: boolean }
/** Gleich kommt eine Karte für dieses Fach: Der Helfer holt schon den Vorrat */ export interface PropsSoon { soon: string }
/** `teil` und `schluss` kündigen ein Paket an: Es folgen weitere, oder es ist das letzte. So bleibt das Paket selbst ungelesen, der Browser packt es erst beim Betreten aus. `ablage` ist ebenfalls das letzte, danach legt der Helfer Neues in den Vorrat und meldet `fertig` oder `voll`. `vorrat`: Es geht schnell, Warten lohnt. */
export type PropsNote = 'teil' | 'schluss' | 'ablage' | 'vorrat' | 'leer' | 'fertig' | 'voll';
/** Fach im Vorrat: Modelle hängen an Farbwelt und Stufe, nicht am Startwert. Erste Mission und Zuflucht am Morgen haben eigene Farben (`themeOf`), obwohl ihr Gebiet dasselbe ist. */
export const areaOf = (spec: Pick<MapSpec, 'regionId' | 'scene' | 'dawn'>, q: PropsQuality): string => `${spec.regionId}|${q.tier}${q.shadows ? '' : '|hell'}${spec.scene ? `|${spec.scene}` : ''}${spec.dawn ? '|tag' : ''}`;
