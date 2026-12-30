import type { Ctx } from '../../core/module';
import type { SceneNode, Transform } from '../../core/scene';
import type { SceneData } from '../../../pack/shape/scene';
import { onlyHere } from '../physics/controls';
import { FREE, follow } from '../scene/math';
import type { EntityPart } from './game';

/** Angaben des Editors zu einer Figur oder einem Ding der laufenden Welt; sie enden mit der Szene. */
export interface Mark { locked?: boolean; hidden?: boolean; layer?: string; tags?: string[]; /** Objekt, mit dem sie mitgeht */ parent?: string }

export class Live {
  /** Während eine Figur zum Spawnpunkt wird: Dann ist sie nicht „fort bis zum Neustart“. */ quiet = false;
  private marks = new Map<string, Mark>(); /** Lage des Elternobjekts im letzten Bild, je Kind */ private seen = new Map<string, { parent: string; at: Transform }>();
  constructor(readonly ctx: Ctx) {
    ctx.game.on('world', () => this.clear()); ctx.game.bus.on('gone', () => this.clear());
    ctx.game.on('frame', () => { if (this.marks.size) this.sync(); });
  }
  private clear() { this.marks.clear(); this.seen.clear(); }
  of(ref: string): Readonly<Mark> { return this.marks.get(ref) ?? {}; }
  private get layerFlags(): SceneData['layers'] { return this.ctx.project.raw<SceneData>('scene')?.layers ?? {}; }
  get layers(): string[] { const l = new Set(Object.keys(this.layerFlags)); for (const m of this.marks.values()) if (m.layer) l.add(m.layer); return [...l].sort((a, b) => a.localeCompare(b, 'de')); }
  get tags(): string[] { return [...new Set([...this.marks.values()].flatMap((m) => m.tags ?? []))].sort((a, b) => a.localeCompare(b, 'de')); }
  /** Ergänzt den Eintrag der Hierarchie um diese Angaben */
  dress(n: SceneNode, off: boolean): SceneNode {
    const m = this.marks.get(n.ref); if (!m) return off ? { ...n, disabled: true, note: 'deaktiviert' } : n; const layer = m.layer ? this.layerFlags[m.layer] : undefined;
    return { ...n, hidden: !!m.hidden || !!layer?.hidden, locked: !!m.locked || !!layer?.locked, disabled: off, note: off ? 'deaktiviert' : n.note, parent: m.parent ?? null, tags: [...(n.tags ?? []), ...(m.tags ?? []), ...(m.layer ? [m.layer] : [])] };
  }
  tell(refs: readonly string[], label: string, change: Partial<Mark>): void {
    const was = refs.map((r) => [r, this.marks.get(r)] as const), put = (l: readonly (readonly [string, Mark | undefined])[]) => { for (const [r, m] of l) { if (m && Object.keys(m).length) this.marks.set(r, m); else this.marks.delete(r); this.seen.delete(r); } this.sync(); this.ctx.scene.changed(); };
    const next = was.map(([r, m]) => { const n: Mark = { ...m, ...change }; for (const k of Object.keys(n) as (keyof Mark)[]) if (!n[k] || (Array.isArray(n[k]) && !(n[k] as string[]).length)) delete n[k]; return [r, n] as const; });
    this.ctx.history.do(onlyHere(this.ctx, { label, scope: 'entities', redo: () => put(next), undo: () => put(was) }));
  }
  /** Mit gewählte Figuren, sonst nur diese */ peers(ref: string): string[] { const { selection } = this.ctx; return selection.has(ref) ? selection.all.filter((r) => /^(actor|thing):/.test(r)) : [ref]; }
  /** Was unmittelbar daran hängt */ kidsOf(ref: string): string[] { return [...this.marks].filter(([, m]) => m.parent === ref).map(([r]) => r); }
  /** alles darunter */ below(ref: string, out: string[] = []): string[] { for (const k of this.kidsOf(ref)) if (!out.includes(k)) { out.push(k); this.below(k, out); } return out; }
  fits(ref: string, parent: string): boolean { return parent !== ref && !this.below(ref).includes(parent) && !!this.ctx.scene.transform(parent) && !/^(room|env|terrain):/.test(parent); }
  /** Bringt Sichtbarkeit und Mitgehen ins laufende Spiel */
  private sync() {
    const { game, scene } = this.ctx; if (!game.kit?.world) return; const { hidden, locked } = game.kit.part<EntityPart>('entities'); hidden.clear(); locked.clear();
    for (const [ref, m] of this.marks) {
      const layer = m.layer ? this.layerFlags[m.layer] : undefined, id = Number(ref.slice(ref.indexOf(':') + 1)); if (m.locked || layer?.locked) locked.add(id); if (ref.startsWith('actor:') && (m.hidden || layer?.hidden)) hidden.add(id);
      if (!m.parent) continue; const at = scene.transform(m.parent), last = this.seen.get(ref); if (!at) { this.seen.delete(ref); continue; }
      if (last?.parent === m.parent && JSON.stringify(last.at) !== JSON.stringify(at)) { const own = scene.transform(ref), src = scene.source(ref); if (own && src?.setTransform) this.carry(ref, follow(own, last.at, at, src.freedom?.(ref) ?? FREE)); }
      this.seen.set(ref, { parent: m.parent, at: structuredClone(at) });
    }
  }
  /** Mitgehen ist kein eigener Schritt im Verlauf: Es folgt dem Elternobjekt, auch bei Rückgängig */
  private carry(ref: string, t: Transform) { const p = this.ctx.game.need().part<EntityPart>('entities'), id = Number(ref.slice(ref.indexOf(':') + 1)), v = p.actor(id) ?? p.thing(id); if (!v) return; v.x = t.position.x; v.z = t.position.z; if ('px' in v) { v.px = v.x; v.pz = v.z; v.facing = v.pf = (t.rotation.y * Math.PI) / 180; } else v.rot = (t.rotation.y * Math.PI) / 180; }
}
const all = new WeakMap<Ctx, Live>();
export const liveOf = (ctx: Ctx): Live => { let l = all.get(ctx); if (!l) all.set(ctx, (l = new Live(ctx))); return l; };
