/** Lädt eine Modelldatei. Die Adressen tragen eine Prüfsumme, sie bleiben also im Zwischenspeicher, bis sich das Modell ändert. */
import { swaps } from '../../core/swap';
import * as make from './build';
import { decodeModel, type MeshData } from './format';

export interface ImportedModel { name: string; data: MeshData; /** Aufbau zu Figur, Gegenstand oder Requisite */ make: typeof make }
const URLS = import.meta.glob<string>('./data/*.bin', { query: '?url&no-inline', import: 'default', eager: true });

/** Feine Körper für Nahaufnahmen; nicht jede Figur hat einen */ const CLOSE = import.meta.glob<string>('./close/*.bin', { query: '?url&no-inline', import: 'default', eager: true });

export async function loadModel(name: string): Promise<ImportedModel> {
  const url = swaps.get(`models/${name}`) ?? URLS[`./data/${name}.bin`];
  if (!url) throw new Error(`Modelldatei ${name}.bin fehlt`);
  return read(name, url);
}
/** Der feine Körper; ohne eigene Datei der gewöhnliche */
export const loadClose = (name: string): Promise<ImportedModel> => { const url = swaps.has(`models/${name}`) ? undefined : CLOSE[`./close/${name}.bin`]; return url ? read(name, url) : loadModel(name); };
async function read(name: string, url: string): Promise<ImportedModel> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`Modelldatei ${name}: ${answer.status}`);
  return { name, data: decodeModel(await answer.arrayBuffer()), make };
}
