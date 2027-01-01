import { LANDS } from '../../../../data/lands';
import { landMap, landSpot } from '../../../../pack/motion/landspot';
import { LAND_MAP, landCut } from '../../../../pack/shape/cutscenes';
import { buildField } from '../../../../render/environment/field';
import type { LandPlace } from '../game';

const KIND: Record<string, string> = { start: 'Startplatz', combat: 'Lichtung', treasure: 'Schatzkammer', boss: 'Bossarena', camp: 'Rastplatz', secret: 'Versteck', event: 'Besonderer Ort' };
/** Alle Räume eigener Gebiete, in denen genug Platz für Figuren und Kamera ist. `seeds`: welche Karte ein gewürfeltes Gebiet zeigt */
export function landPlaces(nameOf: (id: string) => string, seeds: Readonly<Record<string, number>> = {}): LandPlace[] {
  return [...LANDS.values()].flatMap((land): LandPlace[] => {
    const rolled = !land.hand, seed = rolled ? seeds[land.id] ?? LAND_MAP : LAND_MAP, map = landMap(land, seed), field = buildField(map), used = new Map<string, number>();
    return map.rooms.flatMap((r): LandPlace[] => {
      const s = landSpot(map, r.id); if (!s) return []; const label = r.name || KIND[r.type] || 'Raum', n = (used.get(label) ?? 0) + 1; used.set(label, n);
      const a = (s.turn / 180) * Math.PI, y = field.heightAt(s.x, s.z), floor = Array.from({ length: 9 }, (_, j) => Array.from({ length: 9 }, (_, i) => { const x = i - 4, z = j - 4; return Math.round((field.heightAt(s.x + x * Math.cos(a) + z * Math.sin(a), s.z - x * Math.sin(a) + z * Math.cos(a)) - y) * 100) / 100; }));
      return [{ cut: landCut(land.id, r.id, seed), id: land.id, map: rolled ? seed : null, region: nameOf(land.id), name: n > 1 ? `${label} ${n}` : label, base: land.base, wide: s.wide, deep: s.deep, cam: s.cam, floor }];
    });
  });
}
