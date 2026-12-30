import type { Transform } from '../../core/scene';
import { type Made, type SceneData, type SceneEdits, type Template, type TemplatePart, ROOT } from '../../../pack/shape/scene';
import { FREE, follow } from '../scene/math';
import { freedomOf, list, vec } from '../scene/store';

/** Vorlagen: reine Rechnung am Projektabschnitt `scene`. Jede Stelle steht vollständig in `made`; hier entscheidet sich, was eine Änderung an einer Stelle für die anderen heißt. */
export interface Instance { scene: string; root: string; /** Teil → Kennung in `made` */ ids: Map<string, string> }
const ORIGIN: Transform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, ref = (id: string) => `made:${id}`, bare = (r: string) => r.slice(5);
/** Lage eines Kopfs. Nur leere Objekte geben ihre Größe an das weiter, was an ihnen hängt. */
const head = (m: Made): Transform => ({ position: vec(m.at), rotation: { x: 0, y: m.rot[1], z: 0 }, scale: m.kind === 'empty' ? vec(m.size) : { x: 1, y: 1, z: 1 } });
const body = (m: Made): Transform => ({ position: vec(m.at), rotation: vec(m.rot), scale: vec(m.size) });
const round = (v: number) => Math.round(v * 1e4) / 1e4, lay = (m: Made, t: Transform): Made => ({ ...m, at: list(t.position).map(round) as Made['at'], rot: list(t.rotation).map(round) as Made['rot'], size: list(t.scale).map(round) as Made['size'] });
/** Teil, wie es in der Vorlage steht: ohne Anker, Lage bezogen auf den Kopf */
function local(m: Made, root: Made, isRoot: boolean): Made { const { anchor: _a, from: _f, ...own } = structuredClone(m); if (isRoot) return { ...own, at: [0, 0, 0], rot: [m.kind === 'empty' ? 0 : m.rot[0], 0, m.kind === 'empty' ? 0 : m.rot[2]], size: m.kind === 'empty' ? [1, 1, 1] : [...m.size] }; return lay(own, follow(body(own), head(root), ORIGIN, FREE)); }
/** Teil der Vorlage an einer Stelle; Anker und Raumnummer bleiben der Stelle */
function here(part: Made, root: Made, was: Made | undefined): Made { const t = follow(body(part), ORIGIN, head(root), freedomOf('made', part)), m = lay(structuredClone(part), t); if (part.rot[0] || part.rot[2]) m.rot = [part.rot[0], m.rot[1], part.rot[2]]; const anchor = was ?? root; if (anchor.anchor) { m.anchor = anchor.anchor; if (anchor.from) m.from = [...anchor.from]; } if (was && m.kind === 'room') m.p.no = was.p.no ?? null; return m; }
const same = (a: Made, b: Made) => { const near = (x: readonly number[], y: readonly number[]) => x.every((v, i) => Math.abs(v - y[i]!) < 2e-3); if (a.kind !== b.kind || !near(a.at, b.at) || !near(a.rot, b.rot) || !near(a.size, b.size)) return false; const keys = new Set([...Object.keys(a.p), ...Object.keys(b.p)]); keys.delete('no'); return [...keys].every((k) => a.p[k] === b.p[k]); };

/** Alle Stellen einer Vorlage (oder aller) in allen Szenen */
export function instances(d: Readonly<SceneData>, t?: string): (Instance & { t: string })[] {
  const out: (Instance & { t: string })[] = []; for (const [scene, e] of Object.entries(d.scenes)) { const by = new Map<string, Instance & { t: string }>(); for (const [r, a] of Object.entries(e.about)) if (a.link?.part === ROOT && (!t || a.link.t === t) && e.made[bare(r)]) { const i = { t: a.link.t, scene, root: bare(r), ids: new Map([[ROOT, bare(r)]]) }; by.set(r, i); out.push(i); }
    if (by.size) for (const [r, a] of Object.entries(e.about)) { if (!a.link || a.link.part === ROOT || !e.made[bare(r)]) continue; const i = by.get(rootOf(e, r) ?? ''); if (i && i.t === a.link.t && !i.ids.has(a.link.part)) i.ids.set(a.link.part, bare(r)); } } return out;
}
/** Kopf der Vorlage, zu der ein Objekt gehört; null = keiner */
export function rootOf(e: SceneEdits, r: string): string | null { const t = e.about[r]?.link?.t; if (!t) return null; const seen = new Set<string>(); for (let q: string | undefined = r; q && !seen.has(q); q = e.about[q]?.parent) { seen.add(q); const l = e.about[q]?.link; if (l?.part === ROOT) return l.t === t ? q : null; } return null; }
/** Nimmt eine Stelle als Vorlage auf. Was am Kopf hängt und noch keinen Teilnamen hat, bekommt einen. */
export function capture(e: SceneEdits, root: string, t: string, name: string): Template {
  const parts: Record<string, TemplatePart> = {}, top = e.made[root]!, ids = new Map<string, string>([[ref(root), ROOT]]); let n = 0; const kids = new Map<string, string[]>(); for (const [r, a] of Object.entries(e.about)) if (a.parent && r.startsWith('made:') && e.made[bare(r)]) kids.set(a.parent, [...(kids.get(a.parent) ?? []), r]);
  const taken = new Set<string>(), walk = (r: string) => { for (const k of kids.get(r) ?? []) { if (ids.has(k)) continue; const l = e.about[k]?.link; let id = l?.t === t && l.part !== ROOT && !taken.has(l.part) ? l.part : ''; while (!id || taken.has(id)) id = `t${++n}`; taken.add(id); ids.set(k, id); walk(k); } }; for (const k of Object.values(e.about)) if (k.link?.t === t) { const x = /^t(\d+)$/.exec(k.link.part); if (x) n = Math.max(n, Number(x[1])); } walk(ref(root));
  for (const [r, id] of ids) { const a = e.about[r] ?? {}; parts[id] = { m: local(e.made[bare(r)]!, top, id === ROOT), ...(a.name ? { name: a.name } : {}), ...(id !== ROOT ? { parent: ids.get(a.parent!) ?? ROOT } : {}) }; e.about[r] = { ...a, link: { t, part: id } }; } return { name, parts };
}
/** Trägt eine neue Stelle ein. */
export function plant(e: SceneEdits, t: string, tpl: Template, root: Made, newId: (kind: string) => string): string { const ids = new Map(Object.entries(tpl.parts).map(([k, p]) => [k, newId(p.m.kind)] as const)); for (const [k, p] of Object.entries(tpl.parts)) { const id = ids.get(k)!; e.made[id] = k === ROOT ? { ...structuredClone(p.m), at: root.at, rot: [p.m.rot[0], root.rot[1], p.m.rot[2]], ...(root.anchor ? { anchor: root.anchor, from: root.from } : {}) } : here(p.m, root, undefined); e.about[ref(id)] = { name: p.name ?? (k === ROOT ? tpl.name : undefined), ...(k === ROOT ? {} : { parent: ref(ids.get(p.parent ?? ROOT) ?? ids.get(ROOT)!) }), link: { t, part: k } }; if (!e.about[ref(id)]!.name) delete e.about[ref(id)]!.name; } return ids.get(ROOT)!; }

const rootValues = (part: Made, m: Made): Made => ({ ...m, p: { ...structuredClone(part.p) }, ...(part.kind === 'empty' ? {} : { size: [...part.size], rot: [part.rot[0], m.rot[1], part.rot[2]] as Made['rot'] }) });
/**
 * Nach jeder Änderung: Was an einer Stelle anders ist als vorher, übernimmt die Vorlage und damit jede andere Stelle, auch in anderen Szenen.
 * Wer eine Stelle nur als Ganzes verschiebt, dreht oder vergrößert, ändert die Vorlage nicht. Stellen mit `own` geben nichts weiter und nehmen nichts an.
 */
export function spread(before: Readonly<SceneData>, now: SceneData): void {
  if (!now.templates) return; settle(now); const all = instances(now), old = new Map(instances(before).map((i) => [`${i.scene}|${i.root}`, i] as const)), changed = new Map<string, Set<string>>();
  for (const i of all) {
    const e = now.scenes[i.scene]!, was = old.get(`${i.scene}|${i.root}`), from = was && before.scenes[i.scene], tpl = now.templates[i.t]; if (!from || !tpl) continue; const root = e.made[i.root]!, prior = from.made[i.root]!;
    for (const [part, id] of i.ids) { if (e.about[ref(id)]?.link?.own || !tpl.parts[part]) continue; const wid = was.ids.get(part); if (wid !== id) continue; const a = local(from.made[id]!, prior, part === ROOT), b = local(e.made[id]!, root, part === ROOT); if (same(a, b)) continue; tpl.parts[part]!.m = b; let s = changed.get(i.t); if (!s) changed.set(i.t, (s = new Set())); s.add(part); }
  }
  for (const i of all) { const s = changed.get(i.t); if (!s) continue; const e = now.scenes[i.scene]!, tpl = now.templates[i.t]!; for (const part of s) { const id = i.ids.get(part); if (id && !e.about[ref(id)]?.link?.own) wear(e, id, tpl.parts[part]!.m, e.made[i.root]!, part === ROOT); } }
}
/** Gibt einem Objekt die Werte der Vorlage; was schon stimmt, bleibt unangetastet. */
function wear(e: SceneEdits, id: string, part: Made, root: Made, isRoot: boolean) { const m = e.made[id]!, to = isRoot ? rootValues(part, m) : here(part, root, m); if (!same(m, to)) e.made[id] = to; }
/** Teile, deren Kopf fehlt oder die doppelt sind (einzeln kopiert), gehören zu keiner Vorlage mehr. */
export function settle(d: SceneData): void { for (const e of Object.values(d.scenes)) { const seen = new Set<string>(); for (const [r, a] of Object.entries(e.about)) { if (!a.link) continue; const root = rootOf(e, r), key = `${root}|${a.link.part}`; if (!d.templates?.[a.link.t] || !root || seen.has(key)) delete a.link; else seen.add(key); } } }

/** Weicht der Aufbau einer Stelle von der Vorlage ab (Teile dazu, Teile fort)? */
export function differs(e: SceneEdits, i: Instance, tpl: Template): { more: number; fewer: number } { const kids = (r: string): string[] => Object.entries(e.about).filter(([k, a]) => a.parent === r && e.made[bare(k)]).flatMap(([k]) => [k, ...kids(k)]), linked = new Set([...i.ids.values()].map(ref)); return { more: kids(ref(i.root)).filter((k) => !linked.has(k)).length, fewer: Object.keys(tpl.parts).filter((p) => !i.ids.has(p)).length }; }
/** Macht den Aufbau einer Stelle zu dem der Vorlage und baut alle übrigen danach um. */
export function rebuild(d: SceneData, at: Instance & { t: string }, newId: (kind: string) => string): void {
  const e = d.scenes[at.scene]!, tpl = capture(e, at.root, at.t, d.templates![at.t]!.name); d.templates![at.t] = tpl;
  for (const i of instances(d, at.t)) { if (i.scene === at.scene && i.root === at.root) continue; const q = d.scenes[i.scene]!, root = q.made[i.root]!, ids = new Map(i.ids); for (const [k, id] of i.ids) if (!tpl.parts[k]) { delete q.made[id]; delete q.about[ref(id)]; ids.delete(k); } for (const [k, p] of Object.entries(tpl.parts)) if (!ids.has(k)) { const id = newId(p.m.kind); ids.set(k, id); q.made[id] = here(p.m, root, undefined); } for (const [k, p] of Object.entries(tpl.parts)) { const id = ids.get(k)!, a = q.about[ref(id)]; if (!a?.link?.own) wear(q, id, p.m, root, k === ROOT); if (k !== ROOT) q.about[ref(id)] = { ...(p.name ? { name: p.name } : {}), ...a, parent: ref(ids.get(p.parent ?? ROOT) ?? i.root), link: a?.link ?? { t: at.t, part: k } }; } }
}
/** Setzt eine Stelle auf die Werte der Vorlage zurück und nimmt sie wieder mit. */
export function rejoin(d: SceneData, i: Instance & { t: string }): void { const e = d.scenes[i.scene]!, tpl = d.templates![i.t]!; for (const [part, id] of i.ids) { const a = e.about[ref(id)]!; delete a.link!.own; const p = tpl.parts[part]; if (p) wear(e, id, p.m, e.made[i.root]!, part === ROOT); } }
export function dropTemplate(d: SceneData, t: string): void { if (d.templates) delete d.templates[t]; settle(d); }
