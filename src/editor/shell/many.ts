import type { Field, ValueField } from '../core/fields';
import { same } from '../core/diff';
import type { Ctx } from '../core/module';
import { type Vec3, sourceOf } from '../core/scene';

/** Mehr Objekte vergleicht der Inspektor nicht in jedem Bild; ändern lassen sich trotzdem alle. */ const LOOK = 60;
const SIMPLE = new Set<Field['kind']>(['number', 'text', 'bool', 'select', 'color', 'tags']);
export interface Many { fields: Field[]; /** Felder, die nicht alle gewählten Objekte haben */ left: number }

/**
 * Felder mehrerer gewählter Objekte zugleich. Es bleiben die, die alle haben; verschiedene Werte sind gekennzeichnet, und eine Änderung gilt für alle, als ein Schritt.
 * Manche Quellen (Objekte der Karte) geben eine Änderung schon selbst an Gleichartiges weiter: Hier folgt dann nur, wer den Wert noch nicht hat.
 */
export function manyFields(ctx: Ctx, refs: readonly string[]): Many {
  const { scene, history } = ctx, main = refs[refs.length - 1]!, others = refs.slice(0, -1), own = scene.fields(main), maps = others.map((r) => new Map(scene.fields(r).map((f) => [f.key, f] as const))), shared = (f: Field) => maps.every((m) => m.get(f.key)?.kind === f.kind), peers = (f: Field) => maps.map((m) => m.get(f.key) as ValueField);
  const alone = others.every((r) => sourceOf(r) === sourceOf(main)); let left = 0; const fields: Field[] = [];
  for (const f of own) {
    if (f.kind === 'action' || f.kind === 'custom' || f.kind === 'json' || f.kind === 'ref') { left++; continue; } if (!shared(f)) { left++; continue; } const l = peers(f);
    if (f.kind === 'vec') {
      // Lage: gemeinsam verschieben oder drehen, statt alle auf denselben Punkt zu setzen; die Größe gilt gleich für alle
      if (!f.set) { fields.push(f); continue; } const step = f.key !== 'scale'; fields.push({ ...f, own: true, hint: step ? 'Verschiebt oder dreht alle gewählten Objekte um dasselbe Stück' : 'Gilt für alle gewählten Objekte', get: f.get, set: (v: Vec3) => { const was = f.get(), d = { x: v.x - was.x, y: v.y - was.y, z: v.z - was.z }; if (!d.x && !d.y && !d.z) return; const to = l.map((p) => { const q = p.get() as Vec3; return step ? { x: q.x + d.x, y: q.y + d.y, z: q.z + d.z } : v; }); history.batch(`${refs.length} Objekte: ${f.label}`, () => { f.set!(v); l.forEach((p, i) => (p.set as ((x: Vec3) => void) | undefined)?.(to[i]!)); }); } } as Field); continue;
    }
    if (!SIMPLE.has(f.kind)) { left++; continue; } const look = l.slice(0, LOOK), mixed = () => { const v = f.get(); return look.some((p) => !same(p.get(), v)); };
    if (!f.set) { fields.push({ ...f, mixed } as Field); continue; }
    const each = (fn: (p: ValueField) => void) => { for (const p of l) fn(p); }, put = (p: ValueField, v: unknown) => { const set = p.set as ((x: unknown) => void) | undefined; if (!set || same(p.get(), v)) return; if (p.own) { set(v); return; } const from = structuredClone(p.get()); set(structuredClone(v)); const to = structuredClone(p.get()); history.record({ label: p.label, scope: 'inspector', here: true, redo: () => set(structuredClone(to)), undo: () => set(structuredClone(from)) }); };
    /* Quelle, die Gleichartiges selbst mitnimmt: Dann bleibt die Vorschau beim Ziehen. Sonst gilt der Wert beim Loslassen, damit ein Zug ein Schritt bleibt. */ const carries = alone && !!f.own && sourceOf(main) !== 'actor' && sourceOf(main) !== 'thing';
    fields.push({ ...f, mixed, own: true, still: !carries, set: (v: unknown) => { if (carries) { (f.set as (x: unknown) => void)(v); const rest = l.filter((p) => !same(p.get(), v)); if (!rest.length) return; } history.batch(`${refs.length} Objekte: ${f.label}`, () => { put(f as ValueField, v); each((p) => put(p, v)); }); }, ...(f.reset ? { reset: { on: () => f.reset!.on() || l.some((p) => p.reset?.on()), run: () => history.batch(`${refs.length} Objekte: ${f.label} zurück`, () => { f.reset!.run(); each((p) => { if (p.reset?.on()) p.reset.run(); }); }) } } : {}) } as Field);
  }
  return { fields, left };
}
