import type { Ctx } from '../../core/module';
import type { Step } from '../../core/history';
import type { Section } from '../../core/project';
import { shape as behaviourShape, type BehaviourData, type TemperPatch } from '../../../pack/shape/behaviour';
import { newId, shape as entitiesShape, type EntitiesData, type KindPatch, type NewKind } from '../../../pack/shape/entities';
import { onlyHere } from '../physics/controls';
import type { EntityPart } from '../entities/game';
import type { AiPart, AiTool, SpawnSpec } from './game';
import type { Mode } from './game/leash';
import { type Usual, usualKinds } from './kinds';
import type { ViewId } from './overlays';
import type { TemperHome } from './temper';

const KEY = 'eclipse-editor-ki', FIXED = 'eclipse-editor-ki.fest'; /** so viele nimmt ein Spawnpunkt je Welle */ export const CROWD = 24;
/** Alles, was Fenster und Befehle gemeinsam tun: jede Änderung mit ihrem Schritt im Verlauf. */
export class AiDesk {
  readonly entities: Section<EntitiesData>; readonly behaviour: Section<BehaviourData>; usual = new Map<string, Usual>(); views: ViewId[] = []; tool: AiTool = null; /** offene Fenster und Anzeigen, die Gedanken brauchen */ private open = 0; readonly heard = new Set<() => void>();
  spawnSpec: SpawnSpec = { kind: 'enemy', defId: 'lost', level: 0, elite: [], count: 1, team: null, calm: false, fixed: localStorage.getItem(FIXED) !== '0' }; /** Fähigkeit, die der nächste Klick auslöst */ aimed = '';
  constructor(readonly ctx: Ctx) {
    this.entities = ctx.project.section(entitiesShape); this.behaviour = ctx.project.section(behaviourShape); try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as ViewId[]; if (Array.isArray(v)) this.views = v; } catch { /* nichts gemerkt */ }
    ctx.game.bus.on('ready', (k) => { this.usual = usualKinds(k); const p = k.part<AiPart>('ai'); for (const v of this.views) p.views.add(v); this.pick(); this.listen(); p.hooks = { ground: (x, z, more) => this.ground(x, z, more), actor: (id, more) => this.hit(id, more), done: () => this.use(null) }; p.tool = this.tool; this.drops(k.window); this.tell(); });
    ctx.selection.bus.on('change', () => { this.pick(); this.tell(); }); ctx.game.on('world', () => { this.tell(); }); ctx.game.bus.on('mode', (m) => { if (m === 'play' && this.tool) this.use(null); });
    // Neues Aussehen einer Art: Ihre Figuren entstehen im nächsten Bild neu
    this.entities.watch((d, c) => { const ids = c ? [...new Set(c.filter((x) => x.path.length < 3 || ['figure'].includes(String(x.path[2]))).map((x) => String(x.path[1])))] : [...Object.keys(d.kinds), ...Object.keys(d.tweaks)]; setTimeout(() => { this.live()?.redress(ids); ctx.scene.changed(); }); this.tell(); }); this.behaviour.watch(() => this.tell());
  }
  tell() { for (const f of this.heard) f(); }
  live(): AiPart | null { return this.ctx.game.kit ? this.ctx.game.kit.part<AiPart>('ai') : null; } part(): AiPart { return this.ctx.game.need().part<AiPart>('ai'); }
  actor(id: number) { return this.ctx.game.kit?.world?.actor(id); }
  /** gewählte Figuren, die führende zuletzt */ get ids(): number[] { return this.ctx.selection.all.filter((r) => r.startsWith('actor:')).map((r) => Number(r.slice(6))); } get main(): number | null { const r = this.ctx.selection.main; return r?.startsWith('actor:') ? Number(r.slice(6)) : null; }
  /** … ohne Spieler: Die führt niemand an der Leine */ get folk(): number[] { return this.ids.filter((id) => this.actor(id)?.kind !== 'player' && this.actor(id)); }
  private pick() { const p = this.live(); if (p) p.selected = this.ids; }
  watch(on: boolean) { this.open += on ? 1 : -1; this.listen(); } private listen() { const p = this.live(), on = this.open > 0 || this.views.includes('names'); if (p && p.listening !== on) p.listening = on; }
  show(ids: ViewId[]) { this.views = ids; const p = this.live(); if (p) { p.views.clear(); for (const v of ids) p.views.add(v); } this.listen(); try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* gilt dann nur bis zum Schließen */ } this.tell(); }
  flip(id: ViewId) { this.show(this.views.includes(id) ? this.views.filter((v) => v !== id) : [...this.views, id]); }

  // ---- Werkzeuge
  use(t: AiTool) { this.tool = t; if (t) this.ctx.game.mode = 'edit'; const p = this.live(); if (p) { p.tool = t; if (t === 'spawn') this.haunt(); } this.ctx.refreshTools?.(); this.tell(); }
  /** Vorschau am Zeiger */ haunt() { const p = this.live(), s = this.spawnSpec, u = this.usual.get(s.defId); if (p && this.tool === 'spawn') p.ghost = { defId: s.defId, radius: u?.radius ?? this.ctx.game.kit?.registry.Enemies.find(s.defId)?.radius ?? 0.45, count: s.count }; }
  private ground(x: number, z: number, more: boolean) {
    try { if (this.tool === 'spawn') { this.spawn(x, z); if (!more) this.use(null); } else if (this.tool === 'teleport') { this.teleport(this.ids, x, z); this.use(null); } else if (this.tool === 'walk') { this.walk(x, z, more || this.walking); this.walking = true; } else if (this.tool === 'cast') { this.cast(this.aimed, { x, z }); if (!more) this.use(null); } } catch (e) { this.fail(e); }
  }
  /** Weitere Klicks hängen Wegpunkte an, bis das Werkzeug weggelegt wird */ private walking = false; startWalk() { this.walking = false; this.use('walk'); }
  private hit(id: number, more: boolean) { try { if (this.tool === 'target') { this.setTarget(this.folk.filter((x) => x !== id), id); this.use(null); } else if (this.tool === 'cast') { const t = this.actor(id); if (t) this.cast(this.aimed, { x: t.x, z: t.z, id }); if (!more) this.use(null); } } catch (e) { this.fail(e); } }
  fail(e: unknown) { this.ctx.log('error', e instanceof Error ? e.message : String(e)); }
  /** Ziehen aus der Liste ins Bild */
  private drops(w: Window) { const is = (e: DragEvent) => e.dataTransfer?.types.includes('text/eclipse-kind'); w.addEventListener('dragover', (e) => { if (is(e)) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; } }); w.addEventListener('drop', (e) => { if (!is(e)) return; e.preventDefault(); const id = e.dataTransfer!.getData('text/eclipse-kind').split('\n')[0]!, g = this.ctx.game.kit?.view.groundAt(e.clientX, e.clientY); if (!g) return; try { this.choose(id); this.spawn(g.x, g.z); } catch (x) { this.fail(x); } }); }

  // ---- Eingriffe in die laufende Szene
  private act(s: Step) { this.ctx.history.do(onlyHere(this.ctx, s)); }
  choose(id: string) { const R = this.ctx.game.need().registry, kind = R.Enemies.find(id) ? 'enemy' : R.Companions.find(id) ? 'companion' : R.Summons.find(id) ? 'summon' : null; if (!kind) throw new Error(`Die Art „${id}“ gibt es nicht.`); this.spawnSpec = { ...this.spawnSpec, kind, defId: id, ...(kind === 'enemy' ? {} : { elite: [] }) }; this.haunt(); }
  levelHere(): number { const w = this.ctx.game.kit?.world; return Math.max(1, Math.round((w?.mem.level as number | undefined) ?? w?.players[0]?.level ?? 1)); }
  /** Nur Gegner ohne Seitenwechsel lassen sich als Spawnpunkt ins Projekt legen */ canFix(s = this.spawnSpec) { return s.kind === 'enemy' && s.team !== 'heroes'; }
  setFixed(on: boolean) { this.spawnSpec = { ...this.spawnSpec, fixed: on, count: on ? Math.min(CROWD, this.spawnSpec.count) : this.spawnSpec.count }; try { localStorage.setItem(FIXED, on ? '1' : '0'); } catch { /* gilt dann nur bis zum Schließen */ } this.tell(); }
  spawn(x: number, z: number, spec = this.spawnSpec): number[] {
    if (spec.fixed && this.canFix(spec)) { void this.ctx.commands.run('create.object', 'spawn', x, z, { enemy: spec.defId, count: Math.min(CROWD, spec.count), level: spec.level, elite: spec.elite.join() }).catch((e) => this.fail(e)); return []; }
    const { ctx } = this, s = { ...spec, level: spec.level || this.levelHere() }; ctx.game.needWorld(); let made: number[] = [], back: (() => void)[] | null = null; const name = this.nameOf(s.defId), folk = () => this.ctx.game.need().part<EntityPart>('entities');
    this.act({ label: s.count > 1 ? `${s.count} × ${name} setzen` : `${name} setzen`, scope: 'ai', redo: () => { /* Wiederholen setzt dieselben Figuren ein, sonst fänden spätere Schritte sie nicht */ if (back) for (const b of back.reverse()) b(); else made = this.part().spawn(s, x, z); back = null; ctx.scene.changed(); }, undo: () => { back = made.filter((id) => folk().actor(id)).map((id) => folk().take(id)); ctx.scene.changed(); } }); if (made.length) ctx.selection.set(made.map((i) => `actor:${i}`)); return made;
  }
  nameOf(id: string): string { const R = this.ctx.game.kit?.registry; return R?.Enemies.find(id)?.name ?? R?.Companions.find(id)?.name ?? R?.Summons.find(id)?.name ?? id; }
  teleport(ids: readonly number[], x: number, z: number) {
    if (!ids.length) throw new Error('Wähle zuerst eine Figur.'); const p = this.part(), was = ids.map((id) => { const a = this.actor(id)!; return { id, x: a.x, z: a.z }; }), mx = was.reduce((s, a) => s + a.x, 0) / was.length, mz = was.reduce((s, a) => s + a.z, 0) / was.length, to = was.map((a) => { const r = this.actor(a.id)!.radius; return { id: a.id, ...p.free(x + a.x - mx, z + a.z - mz, r) }; }), put = (l: typeof was) => { for (const a of l) if (this.actor(a.id)) this.part().place(a.id, a.x, a.z); };
    this.act({ label: ids.length > 1 ? `${ids.length} Figuren versetzen` : `${this.actor(ids[0]!)!.name} versetzen`, scope: 'ai', redo: () => put(to), undo: () => put(was) });
  }
  mode(id: number | null, m: Mode) { const p = this.part(), rows = p.rows().filter((r) => r.kind !== 'player'), was = { all: p.all, own: rows.map((r) => [r.id, r.mode] as const) }; if (id !== null && this.actor(id)?.kind === 'player') throw new Error('Den Helden steuert der Spieler.'); const word = { on: 'an', pause: 'anhalten', off: 'aus' }[m]; this.act({ label: id === null ? `KI aller Figuren: ${word}` : `KI von ${this.actor(id)?.name ?? id}: ${word}`, scope: 'ai', redo: () => { this.part().setMode(id, m); this.tell(); }, undo: () => { const q = this.part(); if (id === null) q.setMode(null, was.all); for (const [i, x] of was.own) if ((id === null || i === id) && q.modeOf(i) !== x) q.setMode(i, x); this.tell(); } }); }
  step(id: number | null, n = 1) { this.part().step(id, n); this.tell(); }
  setTarget(ids: readonly number[], to: number) {
    const t = this.actor(to), able = ids.filter((id) => { const a = this.actor(id); return a && a.kind !== 'player' && (!to || a.team !== t?.team); }); if (!ids.length) throw new Error('Wähle zuerst die Figur, die ein Ziel bekommen soll.'); if (!able.length) throw new Error('Ein Ziel muss auf der anderen Seite stehen. Die Seite einer Figur lässt sich unter „Verhalten“ wechseln.'); const p = this.part(), was = able.map((id) => [id, p.reins(id)?.target ?? 0] as const);
    this.act({ label: to ? `Ziel: ${t?.name}` : 'Ziel freigeben', scope: 'ai', redo: () => { for (const id of able) this.part().target(id, to); this.tell(); }, undo: () => { for (const [id, x] of was) this.part().target(id, x); this.tell(); } });
  }
  walk(x: number, z: number, add = false) { const ids = this.folk; if (!ids.length) throw new Error('Wähle zuerst eine Figur, die gehen soll.'); const p = this.part(), was = ids.map((id) => ({ id, way: p.reins(id)?.way.map((q) => ({ ...q })) ?? [], stay: p.reins(id)?.stay ?? false })); this.act({ label: ids.length > 1 ? `${ids.length} Figuren schicken` : `${this.actor(ids[0]!)?.name} schicken`, scope: 'ai', redo: () => { for (const o of was) this.part().walk(o.id, [...(add ? o.way : []), { x, z }], true); this.tell(); }, undo: () => { for (const o of was) this.part().walk(o.id, o.way, o.stay); this.tell(); } }); }
  free(ids: readonly number[]) { for (const id of ids) this.part().release(id); this.tell(); }
  cast(ability: string, at: { x: number; z: number; id?: number } | null, id = this.main) { if (id === null) throw new Error('Wähle zuerst eine Figur.'); const why = this.part().cast(id, ability, at, true); if (why) throw new Error(why); }
  team(id: number, t: 'heroes' | 'foes') { const was = this.actor(id)?.team; if (!was || was === t) return; if (this.actor(id)!.kind === 'player') throw new Error('Der Held bleibt auf seiner Seite.'); const set = (v: 'heroes' | 'foes') => { this.part().setTeam(id, v); this.ctx.scene.changed(`actor:${id}`); }; this.act({ label: `${this.actor(id)!.name}: ${t === 'heroes' ? 'auf die Seite der Helden' : 'auf die Seite der Gegner'}`, scope: 'ai', redo: () => set(t), undo: () => set(was) }); }
  status(id: number, status: string, dur: number, stacks = 1) { const a = this.actor(id); if (!a) throw new Error('Diese Figur ist nicht mehr da.'); const was = structuredClone(a.statuses), name = this.ctx.game.need().registry.Statuses.find(status)?.name ?? status; this.act({ label: `${a.name}: ${name}`, scope: 'ai', redo: () => { if (!this.part().addStatus(id, status, dur, stacks)) this.ctx.dialogs.toast(`${a.name} ist gegen „${name}“ gefeit.`); this.tell(); }, undo: () => { this.part().setStatuses(id, was); this.tell(); } }); }
  drop(id: number, status: string) { const a = this.actor(id); if (!a) return; const was = structuredClone(a.statuses); this.act({ label: `${a.name}: Zustand entfernen`, scope: 'ai', redo: () => { this.part().dropStatus(id, status); this.tell(); }, undo: () => { this.part().setStatuses(id, was); this.tell(); } }); }
  heal(ids: readonly number[]) { const was = ids.flatMap((id) => { const a = this.actor(id); return a ? [{ id, hp: a.hp, energy: a.energy, stamina: a.stamina, downed: a.downed }] : []; }); if (!was.length) return; this.act({ label: 'Heilen', scope: 'ai', redo: () => { for (const x of was) if (this.actor(x.id)) this.part().heal(x.id); }, undo: () => { for (const { id, ...v } of was) Object.assign(this.actor(id) ?? {}, v); } }); }
  remove(ids: readonly number[]) { const refs = ids.filter((id) => this.actor(id)?.kind !== 'player').map((id) => `actor:${id}`); if (!refs.length) throw new Error('Der Held lässt sich nicht löschen.'); this.ctx.scene.source('actor:')!.remove!(refs); this.ctx.selection.set(null); }
  duplicate(ids: readonly number[]) { const refs = ids.filter((id) => this.actor(id)?.kind !== 'player').map((id) => `actor:${id}`); if (!refs.length) throw new Error('Der Held lässt sich nicht verdoppeln.'); this.ctx.selection.set(this.ctx.scene.source('actor:')!.duplicate!(refs)); }

  // ---- Verhalten: eine Figur (bis die Szene neu beginnt) oder ihre ganze Art (Projekt)
  homeOf(id: number): TemperHome { const { ctx } = this; return { get: () => (this.live()?.temper(id) ?? {}) as TemperPatch, set: (label, next, merge) => { const was = this.part().temper(id), set = (t: TemperPatch) => { this.part().setTemper(id, t); this.tell(); }; this.act({ label: `${this.actor(id)?.name ?? 'Figur'}: ${label}`, scope: 'ai', merge: merge && `ai/${id}/${merge}`, redo: () => set(next), undo: () => set(was as TemperPatch) }); } }; }
  homeOfKind(kind: string): TemperHome { return { get: () => this.behaviour.data.kinds[kind] ?? {}, set: (label, next, merge) => this.behaviour.edit(`${this.nameOf(kind)}: ${label}`, (d) => { if (Object.keys(next).length) d.kinds[kind] = structuredClone(next); else delete d.kinds[kind]; }, merge && `${kind}/${merge}`) }; }

  // ---- Arten
  /** Werte einer Art ohne Projekt; bei neuen Arten die ihres Vorbilds */
  usualOf(id: string): Usual | null { const own = this.usual.get(id); if (own) return own; const k = this.entities.data.kinds[id], b = k && this.usual.get(k.base); return b ? { ...b, id, name: k.name } : null; }
  patchOf(id: string): KindPatch { return this.entities.data.kinds[id] ?? this.entities.data.tweaks[id] ?? {}; } isNew(id: string) { return !!this.entities.data.kinds[id]; }
  patch(id: string, label: string, fn: (p: KindPatch & Partial<NewKind>) => void, merge?: string) { const { nameOf } = this, name = nameOf.call(this, id); this.entities.edit(`${name}: ${label}`, (d) => { if (d.kinds[id]) { fn(d.kinds[id]!); return; } const p = (d.tweaks[id] ??= {}); fn(p); if (!Object.keys(p).length) delete d.tweaks[id]; }, merge && `${id}/${merge}`); }
  create(base: string, name: string): string { const u = this.usualOf(base); if (!u || u.kind !== 'enemy') throw new Error('Neue Arten lassen sich aus Gegnern ableiten.'); const id = newId(name, (x) => !!this.entities.data.kinds[x] || this.usual.has(x)), from = this.entities.data.kinds[base], temper = this.behaviour.data.kinds[base]; this.ctx.history.batch(`Neue Art „${name}“`, () => { this.entities.edit(`Neue Art „${name}“`, (d) => { d.kinds[id] = from ? { ...structuredClone(from), name } : { ...structuredClone(d.tweaks[base] ?? {}), base, name }; }); if (temper) this.behaviour.edit(`Verhalten für „${name}“`, (d) => { d.kinds[id] = structuredClone(temper); }); }, 'ai'); return id; }
  /** Verwirft alle Änderungen an einer Art; eine neue Art verschwindet samt ihren Figuren. */
  discard(id: string) { const name = this.nameOf(id); this.ctx.history.batch(this.isNew(id) ? `Art „${name}“ löschen` : `${name}: wie im Spiel`, () => { if (this.behaviour.data.kinds[id]) this.behaviour.edit(name, (d) => { delete d.kinds[id]; }); this.entities.edit(name, (d) => { delete d.kinds[id]; delete d.tweaks[id]; }); }, 'ai'); }
}
