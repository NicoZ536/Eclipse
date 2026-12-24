/** Ausnahmen der Messung: die gemeinsame Liste aus dem Kartenbau, dazu das, was nur im Bild zusammengehört. */
import { mingles } from '../src/sim/world/gen/mingle';
import type { Clash, Thing } from './overlap.kit';

/** Gehört zusammen und wird gemeinsam gezeichnet: Der Laden sitzt an seinem Haus, das Feuer in seiner Feuerstelle */
const PARTS: readonly [string, RegExp][] = [['sun_shutter', /^farmhouse$/]];
const inWall = (t: Thing) => t.group === 'tor' || t.kind === 'secret_wall' || t.kind === 'sealed_gate' || (t.kind === 'ice_door');
export function allowed({ a, b }: Clash): boolean {
  // Tore, Geheimwände und Türen schließen in Mauer und Fels ab
  for (const [t, o] of [[a, b], [b, a]] as const) {
    if (inWall(t) && (o.group === 'rand' || inWall(o))) return true;
    if (PARTS.some(([k, with_]) => t.kind === k && with_.test(o.kind))) return true;
  }
  if (a.group === 'tor' || b.group === 'tor') return mingles(a.group === 'tor' ? 'gate' : a.kind, b.group === 'tor' ? 'gate' : b.kind);
  const loose = (t: Thing) => t.group === 'prop' || t.group === 'rand';
  return loose(a) && loose(b) && mingles(a.kind, b.kind, a.group === 'rand' || b.group === 'rand');
}
