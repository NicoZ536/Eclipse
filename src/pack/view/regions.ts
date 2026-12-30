import { MANIFEST, PIECES } from '../../audio/manifest';
import { KEY, pulseAs } from '../../audio/music';
import { GATES } from '../../audio/preload';
import { PACE, SC } from '../../audio/scatter';
import { HARVEST } from '../../audio/worldCues';
import type { RegionId } from '../../contracts/ids';
import { topHere, updateUnlocks } from '../../meta/run';
import { setOwnPlaces } from '../../ui/panels/buildings/realm';
import { setPicture } from '../../ui/panels/buildings/vignettes';
import type { Applier } from '../section';
import { packFiles } from '../files';
import { type RegionsData, shape } from '../shape/regions';
import { assetId, isAssetRef } from '../shape/sounds';

/** Klang und Reisekarte eigener Gebiete. Alles, was je Gebiet in einer Tabelle steht, zeigt für sie auf die Einträge des gewählten Vorbilds. */
const LOOKS = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'morningland', 'undercity'], known = (id: string, or: string) => (LOOKS.includes(id) ? id : or) as RegionId;
/** Bild als Daten-Adresse: Die Karte ist selbst ein Bild, und darin laden Bilder keine weiteren */
async function inline(src: string): Promise<string> { const b = await (await fetch(src)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('Das Bild ist nicht lesbar.')); r.readAsDataURL(b); }); }
export default {
  shape, view: true,
  mount(host) {
    const undo: (() => void)[] = []; let shown = 0, last: Readonly<RegionsData> = shape.empty();
    const lend = <T>(table: Record<string, T>, id: string, from: string) => { const v = table[from]; if (v === undefined || id in table) return; table[id] = v; undo.push(() => { delete table[id]; }); };
    const set = (data: Readonly<RegionsData>) => {
      last = data; while (undo.length) undo.pop()!(); const nr = ++shown, own = Object.entries(data.own);
      for (const [id, r] of own) {
        const like = known(r.music, r.base); for (const t of [MANIFEST.music, MANIFEST.ambience, PIECES, KEY, PACE, SC] as unknown as Record<string, unknown>[]) lend(t, id, like); lend(MANIFEST.sfx as Record<string, unknown>, `bed_${id}`, `bed_${like}`); lend(HARVEST as Record<string, string>, id, r.base); lend(GATES as Record<string, string>, id, r.base); undo.push(pulseAs(id, like));
        const src = isAssetRef(r.picture) ? packFiles.get(assetId(r.picture)) : undefined, look = known(r.picture, r.base); setPicture(id, { like: look }); undo.push(() => setPicture(id, null)); if (src) void inline(src).then((d) => { if (nr === shown) { setPicture(id, { like: look, src: d }); place(src); } }, (e) => console.warn(`Bild des Gebiets „${r.name}“:`, e));
      }
      const place = (stamp = '') => setOwnPlaces(own.map(([id, r]) => ({ id: id as RegionId, x: r.map.x, y: r.map.y, from: (data.own[r.map.from] || LOOKS.includes(r.map.from) ? r.map.from : 'hub') as RegionId, like: r.base })), stamp); place();
      // Der Spielstand erfährt gleich, was jetzt offen steht. Ohne eigene Gebiete bleibt er unberührt.
      const { app } = host; if (own.length && app.profile) { try { updateUnlocks(app.profile, topHere(app.profile)); } catch { /* noch kein Spielstand */ } }
    };
    packFiles.on((f) => { if (Object.values(last.own).some((r) => r.picture === `asset:${f}`)) set(last); });
    return { set };
  },
} satisfies Applier<RegionsData>;
