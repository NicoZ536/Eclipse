import type { LevelMap, PropPlacement } from '../../contracts/sim';
import { exact } from '../../core/exact';
import { COLLIDERS } from '../../data/colliders';
import { findBase } from '../../data/items';
import type { World } from '../../sim/World';
import type { Applier, Finding, SimHost } from '../section';
import { type ObjectDoc, type ObjectsData, isOwnKind, kindOf, shape } from '../shape/objects';
import { formBody } from './scene/bodies';
import { relay, rework, setStep } from './scene/work';

/** Nur diese Angaben betreffen Regeln; ein Farbwechsel soll keine Karte neu bauen. */
const rules = (d: ObjectDoc) => ({ of: d.of, body: d.body, lamps: d.lamps });
/**
 * Körper und Lichter der Gegenstände aus der Werkstatt. Gewürfelt wird die Karte immer mit den Formen des Spiels; erst die fertige Karte bekommt die geänderten.
 * So steht auf jedem Gerät alles an derselben Stelle, auch wo ein Helfer das Inhaltspaket nicht kennt. Alle Maße stehen fertig in den Daten, gedreht wird mit `core/exact`.
 */
export default { shape, mount() {
  let docs = new Map<string, ObjectDoc>(), signature = '', mine = new Set<string>();
  const forms = COLLIDERS as Record<string, number[][][] | undefined>, of = (p: PropPlacement): ObjectDoc | undefined => docs.get(isOwnKind(p.kind) ? p.kind : `${p.kind}/${((p.variant % count(p.kind)) + count(p.kind)) % count(p.kind)}`), count = (kind: string) => forms[kind]?.length || 1024;
  const step = (map: LevelMap) => {
    if (!docs.size && !map.props.some((p) => isOwnKind(p.kind))) return; const extra: PropPlacement[] = [], lights = [...map.lights], out: PropPlacement[] = []; let dark: Set<string> | null = null;
    for (const p of map.props) {
      const d = of(p); if (!d) { /* ein eigener Gegenstand, den es nicht mehr gibt, soll auch niemanden aufhalten */ if (!isOwnKind(p.kind)) out.push(p); continue; }
      if (d.of && d.body && p.collide > 0 && !p.soft) { out.push({ ...p, soft: true }); if (d.body.forms.length) extra.push(formBody(p, d.body.forms, d.body.cover && p.collide >= 0.35)); }
      /* Ob ein eigener Gegenstand Geschosse aufhält, steht in der Werkstatt, ob er überhaupt aufhält, in der Szene */ else if (!d.of && d.body && p.collide > 0) out.push({ ...p, collide: d.body.cover ? Math.max(0.35, p.collide) : 0.3 }); else out.push(p);
      if (!d.lamps) continue; if (d.of) (dark ??= new Set()).add(`${p.x},${p.z}`); if (p.hidden) continue; const s = exact.sin(p.rot) * p.scale, c = exact.cos(p.rot) * p.scale; for (const l of d.lamps) lights.push({ x: p.x + l.x * c + l.z * s, z: p.z + l.z * c - l.x * s, y: l.y * p.scale, color: l.color, intensity: l.intensity * p.scale, range: l.range * Math.sqrt(p.scale), flicker: l.flicker });
    }
    const own = lights.slice(map.lights.length); map.lights = [...(dark ? map.lights.filter((l) => !dark!.has(`${l.x},${l.z}`)) : map.lights), ...own]; map.props = [...out, ...extra];
  };
  const concerns = (map: LevelMap) => map.props.some((p) => isOwnKind(p.kind) || !!of(p)), use = () => setStep('objects', step); use();
  return {
    set(data, world: World | null) {
      const now = JSON.stringify(Object.entries(data.objects).map(([id, d]) => [id, rules(d)])), changed = now !== signature; if (!changed) return; signature = now; for (const k of mine) delete forms[k]; mine = new Set(); docs = new Map();
      for (const [id, d] of Object.entries(data.objects)) { if (d.of) { if (d.of.startsWith('prop:') && (d.body || d.lamps)) docs.set(d.of.slice(5), d); continue; } const kind = kindOf(id); forms[kind] = [d.body?.forms.map((f) => [...f]) ?? []]; mine.add(kind); docs.set(kind, d); }
      use(); if (world) relay(world);
    },
    /* Eigene Gegenstände stellt der Abschnitt `scene` auf; setzt er die Karte neu zusammen, läuft dieser Schritt von selbst mit */ map(map, spec) { use(); if (concerns(map)) rework(map, spec); },
  };
}, verify(data): Finding[] {
  return Object.values(data.objects).flatMap((d): Finding[] => { if (d.of?.startsWith('item:') && !d.of.startsWith('item:x_') /* eigene prüft scripting/links: Hier stehen erst die Register des Spiels */ && !findBase(d.of.slice(5).replace(/#.*$/, ''))) return [{ level: 'warn', text: `„${d.name}“ ersetzt einen Gegenstand, den es im Spiel nicht mehr gibt.` }]; return []; });
} } satisfies Applier<ObjectsData, SimHost>;
