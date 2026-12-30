import { type ControlsData, shape as controls } from '../../shape/controls';
import { type GameData, shape as game } from '../../shape/game';
import { type MenusData, shape as menus } from '../../shape/menus';
import { type ScriptsData, shape as scripts } from '../../shape/scripts';
import { type TextsData, shape as texts } from '../../shape/texts';

/** Alles, woraus ein eigenes Spiel besteht: reine Daten. Geprüft wird es vor jedem Start, auch im ausgegebenen Paket. */
export interface OwnFile { name: string; mime: string; /** base64 */ data: string }
export interface OwnPack { game: GameData; menus: MenusData; controls: ControlsData; texts: TextsData; scripts: ScriptsData; files: Record<string, OwnFile> }
export function checkPack(raw: unknown): OwnPack {
  const r = raw as Partial<OwnPack> | null; if (!r || typeof r !== 'object') throw new Error('Das Spiel ist unlesbar.'); const g = game.check(r.game); if (g.kind !== 'own') throw new Error('Das ist kein eigenes Spiel.'); const files: OwnPack['files'] = {};
  for (const [id, f] of Object.entries(r.files ?? {})) { if (!/^[a-z0-9][a-z0-9_-]{2,47}$/.test(id) || typeof f?.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data)) throw new Error('Eine Datei des Spiels ist unlesbar.'); files[id] = { name: String(f.name).slice(0, 80), mime: String(f.mime).slice(0, 60), data: f.data }; }
  return { game: g, menus: menus.check(r.menus ?? menus.empty()), controls: controls.check(r.controls ?? controls.empty()), texts: texts.check(r.texts ?? texts.empty()), scripts: scripts.check(r.scripts ?? scripts.empty()), files };
}
