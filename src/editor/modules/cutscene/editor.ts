import type { ClipData } from '../../../pack/shape/clips';
import { readLandCut, type CutDoc, type CutsceneData, type FilmDoc, type Reel, type RoleDoc, type UseDoc, OWN, checkFilm, diff, forbiddenRole, isOwn, merge, shape, starts } from '../../../pack/shape/cutscenes';
import type { Prop } from '../../../pack/shape/clips';
import type { Ctx } from '../../core/module';
import { Bus } from '../../core/bus';
import type { Section } from '../../core/project';
import type { Ref } from '../../ui/timemath';
import type { AnimPart } from '../animation/game';
import type { CutPart, FilmInfo } from './game';
import { plain, propLabel } from '../assets/labels';
import { type Hub, hubOf } from '../audio/hub';
import { soundLabel } from '../audio/choose';
import * as M from './model';
import { CLIPS, GESTURES } from '../animation/names';
import { Desk } from './pose/desk';
import { shift } from './simple/deeds';
import { follow } from './simple/plan';
import { keep } from './simple/frame';

/** Zustand und Handlungen des Cutscene Editors; Fenster und Befehle greifen beide hierauf zu. */
export class Editor {
  readonly bus = new Bus<{ /** Film, Auswahl oder Liste geändert */ change: void; time: void; pick: void }>(); readonly section: Section<CutsceneData>;
  id: string | null = null; /** zuletzt offener Film, um dort weiterzumachen */ last: string | null = null; /** Original des offenen Films; null bei eigenen */ private base: Reel | null = null; private draft: Reel | null = null; private before: Reel | null = null; keys: Ref[] = []; private wired: CutPart | null = null; private memo: { doc: FilmDoc | undefined; reel: Reel | null } | null = null; private count = 0; busy = ''; /** Handgriffe des Fensters, die auch als Befehl gelten */ view: { tool(t: 'rot' | 'pos'): void; look(): void; key(): void; newFilm(): void; addCut(): void; format(f: 'wide' | 'tall'): void; run(id: string): void } | null = null;
  /** Klangverzeichnis, geteilt mit dem Fenster Audio */ readonly hub: Hub;
  /** Figur animieren (./pose) */ readonly desk: Desk;
  constructor(readonly ctx: Ctx) {
    this.hub = hubOf(ctx); this.hub.bus.on('rows', () => { if (this.id) this.bus.emit('change', undefined); });
    this.section = ctx.project.section(shape); this.section.watch(() => { this.draft = this.before = null; this.memo = null; if (this.id && isOwn(this.id) && !this.section.data.films[this.id]) this.close(); else this.sync(); }); ctx.project.bus.on('section', (e) => { if (e.id === 'clips' && this.id) this.sync(); });
    /* „Spielen“ zeigt das Spiel: Die Filmvorschau macht den Platz frei, der Film bleibt im Projekt */ ctx.game.bus.on('mode', (m) => { if (m === 'play' && this.id) { this.last = this.id; this.close(); } });
    ctx.game.bus.on('gone', () => { this.wired = null; this.id = null; this.base = this.draft = this.before = null; this.memo = null; this.busy = ''; this.bus.emit('change', undefined); });
    this.desk = new Desk(this);
  }
  /** Clips des Animation Editors; der Abschnitt gehört ihm */ get clips(): Readonly<ClipData['clips']> { return this.ctx.project.ids.includes('clips') ? this.ctx.project.raw<ClipData>('clips').clips : {}; }
  get part(): CutPart | null { const k = this.ctx.game.kit; if (!k) return null; const p = k.part<CutPart>('cutscene'); if (p && p !== this.wired) { this.wired = p; p.on((n) => { if (n === 'tick') this.bus.emit('time', undefined); else if (n === 'pick') { this.fromPick(); } else if (n === 'edit') this.fromView(); else if (n === 'closed') { this.last = this.id ?? this.last; this.id = null; this.base = this.draft = this.before = null; this.memo = null; this.keys = []; this.bus.emit('change', undefined); } else this.bus.emit('change', undefined); }); } return p; }
  need(): CutPart { const p = this.part; if (!p) throw new Error('Das Spiel lädt noch.'); return p; }
  get anim(): AnimPart { return this.ctx.game.need().part<AnimPart>('animation'); }
  get doc(): FilmDoc | undefined { return this.id ? this.section.data.films[this.id] : undefined; }
  /** Stand des offenen Films, mit laufender Änderung */ get reel(): Reel | null { if (!this.id) return null; if (this.draft) return this.draft; const doc = this.doc; if (!this.memo || this.memo.doc !== doc) this.memo = { doc, reel: merge(this.base, doc) }; return this.memo.reel; }
  now(): Reel { const r = this.reel; if (!r) throw new Error('Wähle links einen Film.'); return r; }
  get t() { return this.part?.t ?? 0; } get playing() { return !!this.part?.playing; }
  name(id = this.id): string { if (!id) return ''; return this.section.data.films[id]?.name ?? this.part?.films().find((f) => f.id === id)?.name ?? id; }
  info(id: string): FilmInfo | undefined { return this.part?.films().find((f) => f.id === id); }
  get names(): M.Names { const p = this.part; return { set: (x) => { const land = readLandCut(x); return land ? p?.regions().find((q) => q.id === land.region)?.name ?? 'Gebiet fehlt' : p?.setName(x) ?? x; }, mood: (x) => p?.moods().find((m) => m.id === x)?.name ?? x, drift: (x) => p?.drifts().find((d) => d.id === x)?.name ?? x, sound: (use, x) => soundLabel(this.hub, use, x), move: (r, a) => [a.move ? this.moveName(r, a.move) : '', a.clip ? this.clips[a.clip]?.name ?? 'Clip fehlt' : ''].filter(Boolean).join(' + ') || 'Stehen' }; }
  /** Deutscher Name eines Kulissenteils */ propName(id: string): string { return propLabel(id) ?? plain(id); }
  /** Figur hinter einer Rolle */ figure(r: RoleDoc): string { if (r.kind === 'part') return this.part?.parts().find((p) => p.ref === r.ref)?.figure ?? ''; return r.ref === 'hero' ? 'guardian' : r.ref === 'mate' ? 'c_arcanist' : r.ref; }
  moves(r: RoleDoc): { value: string; label: string }[] { try { return (this.anim.moves(this.figure(r)) ?? []).filter((m) => !['walk', 'run', 'sprint'].includes(m.key)).map((m) => ({ value: m.key, label: m.name })); } catch { return []; } } /** Name einer Bewegung ohne Figur dazu */ moveLabel(m: string): string { const n = m.slice(m.indexOf(':') + 1); return GESTURES[m] ?? CLIPS[n as never] ?? n.replace(/^(at|hs|npc)_/, '').replace(/_/g, ' '); } private moveName(r: RoleDoc, m: string) { return this.moves(r).find((x) => x.value === m)?.label ?? m; }

  // ---- Öffnen
  async open(id: string): Promise<void> { const p = this.need(); if (this.id === id && p.id) return; this.busy = id; this.bus.emit('change', undefined); try { const base = isOwn(id) ? null : await p.load(id); if (isOwn(id) && !this.section.data.films[id]) throw new Error('Diesen Film gibt es nicht mehr.'); this.base = base; this.id = id; this.draft = this.before = null; this.memo = null; this.keys = []; p.open(id, this.now()); this.ctx.viewport?.reveal('cutscene'); /* Die meisten Filme beginnen im Schwarzen. Gezeigt wird die erste Stelle, an der man etwas sieht. */ p.seek(M.firstSight(this.now())); } catch (e) { this.id = null; throw e; } finally { this.busy = ''; this.bus.emit('change', undefined); } }
  close() { this.id = null; this.base = this.draft = this.before = null; this.memo = null; this.keys = []; const p = this.part; if (p?.id) p.close(); this.bus.emit('change', undefined); }
  private sync() { if (this.id && this.reel) this.part?.update(this.reel); this.bus.emit('change', undefined); }

  // ---- Ändern
  private step(fn: (r: Reel) => void): Reel { const base = this.before ?? (this.before = structuredClone(this.now())), r = structuredClone(base); fn(r); return r; }
  /** Nur Vorschau, noch kein Schritt im Verlauf. `calm` = mitten im Ziehen, das Bild rechnet erst danach von vorn. */ live(fn: (r: Reel) => void, calm = false) { this.draft = this.step(fn); this.part?.update(this.draft, calm); this.bus.emit('change', undefined); }
  cancel() { this.before = this.draft = null; this.sync(); }
  /** Ein Schritt im Verlauf. Gespeichert wird bei Filmen des Spiels nur, was vom Original abweicht. */
  edit(label: string, fn: (r: Reel) => void, merge?: string) {
    const id = this.id; if (!id) throw new Error('Wähle links einen Film.'); const old = this.before ?? this.now(), r = this.step(fn); this.before = this.draft = null; for (const x of r.roles) { const why = forbiddenRole(x) ?? (x.kind === 'part' && /cat_/.test(this.figure(x)) ? forbiddenRole(x, true) : null); if (why) { this.sync(); throw new Error(why); } }
    /* Wer eine einfache Kamera hat, dem zieht sie nach. Fehlt dafür die Messung, folgt sie gleich darauf. */ const lacks = follow(r, old, (c) => this.part?.take(c.id) ?? null); if (lacks.length) { merge ??= `nachziehen/${++this.count}`; void this.catchUp(id, old, lacks, label, merge); }
    const base = this.base, was = this.section.data; this.section.edit(`${this.name(id)}: ${label}`, (d) => { const had = d.films[id], next: FilmDoc = { ...(had ?? { reel: {} }), reel: diff(base, r) }; if (M.isEmpty(next)) delete d.films[id]; else d.films[id] = next; }, merge && `${id}/${merge}`); if (this.section.data === was) this.sync();
  }
  private async catchUp(id: string, old: Reel, cuts: string[], label: string, merge: string) {
    try { await Promise.resolve(); for (const c of cuts) await this.part?.measure(c); if (this.id !== id) return; const p = this.part!; this.section.edit(`${this.name(id)}: ${label}`, (d) => { const r = structuredClone(this.now()); follow(r, old, (c) => (cuts.includes(c.id) ? p.take(c.id) : null)); const had = d.films[id], next: FilmDoc = { ...(had ?? { reel: {} }), reel: diff(this.base, r) }; if (!M.isEmpty(next)) d.films[id] = next; }, `${id}/${merge}`); } catch { /* Film inzwischen geschlossen: Die Kamera bleibt, wo sie war */ }
  }
  newId = () => `${OWN}${Date.now().toString(36)}${(this.count++).toString(36)}`;
  /** Legt einen fertigen eigenen Film ins Projekt; liefert seine Kennung */ put(d: FilmDoc, label: string): string { const id = this.newId(); this.section.edit(label, (s) => { s.films[id] = checkFilm(d, id); }); return id; }
  async create(name: string, ground: string) { await this.open(this.put({ own: true, name, reel: M.starter(ground, this.newId) }, `Film „${name}“ anlegen`)); }
  async duplicate(id = this.id) { if (!id) throw new Error('Wähle links einen Film.'); const base = isOwn(id) ? null : await this.need().load(id), r = merge(base, this.section.data.films[id]); if (!r) return; await this.open(this.put({ own: true, name: `${this.name(id)} (Kopie)`, reel: M.duplicate(r, this.newId) }, `${this.name(id)}: verdoppeln`)); }
  rename(name: string, id = this.id) { const s = name.trim(); if (!id || !s || s === this.name(id)) return; this.section.edit(`Film umbenennen`, (d) => { if (s === this.info(id)?.name && d.films[id] && !d.films[id]!.own) { delete d.films[id]!.name; if (M.isEmpty(d.films[id]!)) delete d.films[id]; return; } (d.films[id] ??= { reel: {} }).name = s; }); }
  /** Eigene Filme löschen, veränderte zurücksetzen */ remove(id = this.id) { if (!id || !this.section.data.films[id]) throw new Error('Dieser Film ist unverändert.'); const own = isOwn(id), name = this.name(id); this.section.edit(own ? `Film „${name}“ löschen` : `${name}: zurücksetzen`, (d) => { delete d.films[id]; }); }
  use(u: UseDoc) { const id = this.id; if (!id || !isOwn(id)) throw new Error('Filme des Spiels laufen an ihrer Stelle. Verdopple ihn für einen eigenen Auslöser.'); if (u.on === 'replace') for (const [k, d] of Object.entries(this.section.data.films)) if (k !== id && d.use?.on === 'replace' && d.use.film === u.film) throw new Error(`„${this.name(k)}“ läuft schon statt dieses Films.`); this.section.edit(`${this.name()}: Einsatz ändern`, (d) => { d.films[id]!.use = u; }, `${id}/use`); }
  exportText(): string { const id = this.id!; return JSON.stringify({ kind: 'eclipse-film', id, film: isOwn(id) ? this.doc : { own: true, name: this.name(), reel: this.now() } }, null, 1); }
  async importText(s: string) { let d: { kind?: string; film?: FilmDoc }; try { d = JSON.parse(s) as typeof d; } catch { throw new Error('Diese Datei enthält keinen Film.'); } if (d?.kind !== 'eclipse-film' || !d.film) throw new Error('Diese Datei enthält keinen Film.'); const f = checkFilm({ ...d.film, own: true }, `${OWN}neu`); f.reel = M.duplicate(f.reel as Reel, this.newId); await this.open(this.put(f, `Film „${f.name ?? 'ohne Namen'}“ laden`)); }

  // ---- Abspielen
  seek(t: number) { this.part?.seek(t); } play(on = !this.playing) { this.need().play(on); } stop() { this.need().play(false); this.seek(this.part?.range?.[0] ?? 0); }
  /** laufende Einstellung */ get cut(): CutDoc | null { const r = this.reel; return r?.cuts[M.cutIndex(r, Math.min(this.t, r.dur - 1e-3))] ?? null; } get cutAt() { const r = this.reel; return r ? starts(r.cuts)[M.cutIndex(r, Math.min(this.t, r.dur - 1e-3))] ?? 0 : 0; }

  // ---- Handgriffe
  /** Übernimmt die jetzige Ansicht als Kamerapunkt am Abspielkopf */
  key() { const p = this.need(), c = this.cut; if (!c) throw new Error('Wähle links einen Film.'); const v = p.pose(), t = Math.min(c.dur, M.round(this.t - this.cutAt)), f = p.format; let made: Ref | null = null; this.edit('Kamerapunkt setzen', (r) => { const was = M.camAt(r.cams[c.id]![f], t); made = M.putCam(r, c.id, f, { t, ...v, ...(was.roll ? { roll: was.roll } : {}) }); }); if (made) this.select([made]); }
  split() { const id = this.newId(); let done: string | null = null; this.edit('Schneiden', (r) => { done = M.split(r, this.t, id); if (!done) throw new Error('So nah an einem Schnitt lässt sich nicht noch einmal schneiden. Setz den Abspielkopf mitten in eine Einstellung.'); }); if (done) this.select([{ row: 'cuts', id: done }]); }
  /** Neue Einstellung hinter der jetzigen: Bild und Spiel aus einem Film des Spiels oder eine leere Bühne */
  async addCut(src: { film: string; cut: string } | { ground: string }) { const p = this.need(), id = this.newId(), at = this.cut, shot = 1 + Math.max(0, ...this.now().cuts.map((c) => c.shot)); let doc: CutDoc, cam; if ('ground' in src) { const s = M.starter(src.ground, () => id); doc = { ...s.cuts[0]!, id, shot }; cam = s.cams[id]!; } else { const b = await p.load(src.film), c = b.cuts.find((x) => x.id === src.cut); if (!c) throw new Error('Diese Einstellung gibt es nicht.'); doc = { ...structuredClone(c), id, shot }; cam = b.cams[c.id]!; } let t = 0; this.edit('Einstellung einfügen', (r) => { const i = r.cuts.findIndex((c) => c.id === at?.id); keep(r, () => M.insertCut(r, i, doc, cam)); t = starts(r.cuts)[i + 1]!; }); this.seek(t + 0.01); this.select([{ row: 'cuts', id }]); }
  addRole(kind: RoleDoc['kind'], ref: string, name: string, at?: { x: number; y: number; z: number }) {
    const c = this.cut!, from = this.cutAt, id = this.newId(), l = M.camAt(this.now().cams[c.id]!.wide, this.t - from).l, pos = kind === 'part' ? null : at ? [at.x, at.y, at.z] : [M.round(l[0]), kind === 'lamp' ? M.round(l[1] + 0.4) : 0, M.round(l[2])], x: RoleDoc = { id, kind, ref, name, at: from, to: M.round(from + c.dur), tracks: pos ? [{ bone: '', prop: 'pos', keys: [{ t: from, v: pos }] }] : [], acts: [] }; if (kind === 'lamp') x.reach = 9; this.edit(`${name} hinzufügen`, (r) => { r.roles.push(x); }); this.select([{ row: `r/${id}`, id: 'span' }]); return id;
  }
  /** Wert einer Rolle am Abspielkopf */ value(id: string, prop: Prop, v: number[], phase: 'live' | 'end') { const fn = (r: Reel) => { const x = r.roles.find((y) => y.id === id); if (x) M.setValue(x, prop, this.t, v); }; if (phase === 'live') this.live(fn); else this.edit(`${this.now().roles.find((x) => x.id === id)?.name ?? 'Darsteller'}: ${M.propLabel(this.now().roles.find((x) => x.id === id)!, prop)} ändern`, fn, `${id}/${prop}`); }
  select(refs: Ref[]) { this.keys = refs; const p = this.part, one = refs[0]; if (p) { const cam = refs.length === 1 && one!.row === 'cam' ? one!.id : null, h = cam?.lastIndexOf('#') ?? -1; if (cam) p.picked.cam = cam.slice(0, h) === this.cut?.id ? { kind: p.picked.cam?.kind ?? 'p', key: Number(cam.slice(h + 1)) } : null; else if (refs.length) p.picked.cam = null; const r = one && this.reel ? M.roleOf(this.reel, one.row) : undefined; if (refs.length) p.picked.role = r?.id ?? null; } this.bus.emit('pick', undefined); }
  private fromPick() { const p = this.part!, { cam, role } = p.picked, c = this.cut; this.keys = cam && c ? [{ row: 'cam', id: `${c.id}#${cam.key}` }] : role ? [{ row: `r/${role}`, id: 'span' }] : []; this.bus.emit('pick', undefined); }
  /** Änderungen aus dem Bild */
  private fromView() {
    const p = this.part!, { list, phase } = p.edits; if (phase === 'begin') { if (p.playing) p.play(false); this.before = null; return; } const c = this.cut, fn = (r: Reel) => { for (const e of list) { if (e.kind === 'cam') { const k = r.cams[c!.id]?.[p.format][e.grip.key]; if (k) k[e.grip.kind] = e.to; } else if (e.kind === 'stand') { const i = M.cutIndex(r, Math.min(this.t, r.dur - 1e-3)), base = p.take(r.cuts[i]!.id)?.people.find((x) => x.who === e.who)?.poses[0]?.yaw; if (r.roles.some((x) => x.lock && (x.id === e.who || x.ref === e.who))) continue; shift(r, i, { who: e.who, name: e.name, newId: this.newId }, this.t, e.by, e.turn, p.room(), e.who.includes('|') ? base : 0); } else { const x = r.roles.find((y) => y.id === e.id); if (x && !x.lock) M.setValue(x, e.prop, this.t, e.v); } } };
    if (phase === 'cancel' || !list.length) return this.cancel(); if (phase === 'live') return this.live(fn); const e = list[0]!; try { this.edit(e.kind === 'cam' ? (e.grip.kind === 'p' ? 'Kamerapunkt verschieben' : 'Blickpunkt verschieben') : e.kind === 'stand' ? `${e.name} ${e.turn ? 'drehen' : 'umstellen'}` : 'Im Bild bewegen', fn); if (e.kind === 'stand') p.who = e.who; } catch (x) { this.ctx.log('error', x instanceof Error ? x.message : String(x)); }
  }
  /** Teil des Schauplatzes übernehmen, um ihn zu bewegen */ adopt(ref: string): string { const have = this.reel?.roles.find((r) => r.kind === 'part' && r.ref === ref && this.t >= r.at && this.t < r.to); if (have) { this.select([{ row: `r/${have.id}`, id: 'span' }]); return have.id; } const p = this.need().parts().find((x) => x.ref === ref); if (!p) throw new Error('Das ist in dieser Einstellung nicht zu sehen.'); return this.addRole('part', ref, p.name); }
}
