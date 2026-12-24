/** Ausnahmen der Messung: die gemeinsame Liste aus dem Kartenbau, dazu das, was nur im Bild zusammengehört. */
import { mingles } from '../src/sim/world/gen/mingle';
import type { Clash, Thing } from './overlap.kit';

/** Gehört zusammen und wird gemeinsam gezeichnet: Wer sitzt, sitzt auf Stamm, Stumpf oder Kiste; der Laden sitzt in seiner Wand, die Seele im Käfig */
const PARTS: readonly [string, RegExp][] = [['folk', /^(log|stump|crate|rubble)$/], ['sun_shutter', /^(sun_shutter|farmhouse|greenhouse_wall|bw_seg|bw_post|rubble)$/], ['lost_soul', /^cage$/]];
const inWall = (t: Thing) => t.group === 'tor' || t.kind === 'secret_wall' || t.kind === 'sealed_gate';
export function allowed({ a, b }: Clash): boolean {
  // Tore, Geheimwände und Türen schließen in Mauer und Fels ab
  for (const [t, o] of [[a, b], [b, a]] as const) {
    if ((inWall(t) || t.kind === 'ice_door') && (o.group === 'rand' || inWall(o))) return true;
    if (PARTS.some(([k, with_]) => t.kind === k && with_.test(o.kind)) && (t.kind !== 'folk' || t.note!.endsWith('_sit'))) return true;
  }
  if (inWall(a) || inWall(b)) return mingles(inWall(a) ? 'gate' : a.kind, inWall(b) ? 'gate' : b.kind);
  const loose = (t: Thing) => t.group === 'prop' || t.group === 'rand';
  return loose(a) && loose(b) && mingles(a.kind, b.kind, a.group === 'rand' || b.group === 'rand');
}
