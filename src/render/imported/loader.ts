/** Lädt eine Modelldatei. Die Adressen tragen eine Prüfsumme, sie bleiben also im Zwischenspeicher, bis sich das Modell ändert. */
import * as make from './build';
import { decodeModel, type MeshData } from './format';

export interface ImportedModel { name: string; data: MeshData; /** Aufbau zu Figur, Gegenstand oder Requisite */ make: typeof make }
const URLS = import.meta.glob<string>('./data/*.bin', { query: '?url&no-inline', import: 'default', eager: true });

export async function loadModel(name: string): Promise<ImportedModel> {
  const url = URLS[`./data/${name}.bin`];
  if (!url) throw new Error(`Modelldatei ${name}.bin fehlt`);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`Modelldatei ${name}: ${answer.status}`);
  return { name, data: decodeModel(await answer.arrayBuffer()), make };
}
