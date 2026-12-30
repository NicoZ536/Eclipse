import { type ClipDoc, type ClipEvent, type ClipTarget, type EventKind, type Prop, PROPS, blankClip, checkClip, forbidden, shape } from '../../../pack/shape/clips';
import type { Ease } from '../../../pack/shape/keys';
import { Bus } from '../../core/bus';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import type { ClipData } from '../../../pack/shape/clips';
import type { Ref } from '../../ui/timemath';
import type { AnimPart, Edit, FigureInfo, MoveInfo, Showing } from './game';
import * as M from './model';

export interface Pick { figure: string; move: string; take: number; /** eigener Clip ohne Bewegung (auf Zuruf), Objekt oder Kamera */ clip: string | null }
/** Zustand und Handlungen des Animation Editors; Fenster und Befehle greifen beide hierauf zu. */
export class Editor {
  readonly bus = new Bus<{ /** Auswahl, Clip oder Liste geändert */ change: void; time: void; bone: void }>(); readonly section: Section<ClipData>; pick: Pick | null = null; /** zuletzt offene Bewegung, um dort weiterzumachen */ last: Pick | null = null; /** bearbeiteter Clip */ id: string | null = null; private draft: ClipDoc | null = null; keys: Ref[] = []; busy = ''; /** Handgriffe des Fensters, die auch als Befehl gelten */ view: { tool(t: 'rot' | 'pos'): void; curves(): void; bones(): void } | null = null; private wired: AnimPart | null = null; private before: ClipDoc | null = null; private objPlaying = false; private objTime = 0;
  constructor(readonly ctx: Ctx) {
    this.section = ctx.project.section(shape); this.section.watch(() => { this.draft = null; this.before = null; if (!this.id && this.pick) this.id = this.found(this.pick); else if (this.id && !this.section.data.clips[this.id]) this.id = this.pick ? this.found(this.pick) : null; this.sync(); });
    /* „Spielen“ zeigt das Spiel: Bühne und Vorführung machen den Platz frei */ ctx.game.bus.on('mode', (m) => { if (m === 'play' && this.pick) { this.last = this.pick; this.close(); } });
    ctx.game.bus.on('gone', () => { this.wired = null; this.pick = null; this.id = null; this.draft = null; this.busy = ''; this.bus.emit('change', undefined); });
    ctx.game.on('frame', ({ dt }) => { if (!this.objPlaying || !this.doc) return; this.objTime += dt; if (this.objTime > this.doc.dur) { if (this.part!.loop) this.objTime %= this.doc.dur; else { this.objTime = this.doc.dur; this.objPlaying = false; } } this.part!.hold(this.id!, this.objTime); this.bus.emit('time', undefined); });
  }
  /** Spielteil, beim ersten Zugriff verbunden */
  get part(): AnimPart | null { const k = this.ctx.game.kit; if (!k) return null; const p = k.part<AnimPart>('animation'); if (p !== this.wired) { this.wired = p; p.on((n) => { if (n === 'tick') this.bus.emit('time', undefined); else if (n === 'pick') this.bus.emit('bone', undefined); else if (n === 'edit') this.fromView(); else if (n === 'closed') { this.pick = null; this.id = null; this.keys = []; this.bus.emit('change', undefined); } else this.bus.emit('change', undefined); }); } return p; }
  need(): AnimPart { const p = this.part; if (!p) throw new Error('Das Spiel lädt noch.'); return p; }
  get showing(): Showing | null { return this.part?.showing ?? null; } get doc(): ClipDoc | null { return this.draft ?? (this.id ? this.section.data.clips[this.id] ?? null : null); } get thing(): boolean { const k = this.doc?.target.kind; return k === 'object' || k === 'camera'; }
  get playing() { return this.objPlaying || !!this.part?.playing; } get t() { return this.thing ? this.objTime : this.part?.t ?? 0; } get dur() { return this.thing || (this.doc && !this.pick?.move) ? this.doc!.dur : this.showing?.dur ?? 4; }
  /** Zeit der Anzeige gegen Zeit des Clips */ get clock(): M.Clock { const d = this.doc, p = this.part; return !d || d.clock === 'sec' || !p || !this.pick?.move ? M.PLAIN : { to: (u) => p.tOf(u), from: (t) => p.uOf(t) }; } get at() { return this.clock.from(this.t); }

  // ---- Verzeichnis
  figure(id: string): FigureInfo | undefined { return this.part?.figures().find((f) => f.id === id); }
  moveName(figure: string, move: string): string { const own = this.section.data.names[`${figure}/${move}`]; if (own) return own; if (move === 'gait') return 'Gehen und Laufen'; if (move === 'always') return 'immer'; let l: MoveInfo[] | null = null; try { l = this.part?.moves(figure) ?? null; } catch { /* Paket fehlt: Kennung zeigen */ } return l?.find((m) => m.key === move)?.name ?? move; }
  clipsOf(figure: string): [string, ClipDoc][] { return Object.entries(this.section.data.clips).filter(([, d]) => d.target.kind === 'figure' && d.target.figure === figure); }
  private found(p: Pick): string | null { if (p.clip) return this.section.data.clips[p.clip] ? p.clip : null; return this.clipsOf(p.figure).find(([, d]) => M.fits(d, p.figure, p.move, p.take))?.[0] ?? null; }

  // ---- Öffnen
  async open(p: Pick, o: { play?: boolean; weapon?: string } = {}): Promise<void> {
    const part = this.need(), s = part.showing; this.ctx.viewport?.reveal('animation'); if (this.ctx.game.mode === 'play') this.ctx.game.mode = 'edit'; this.stopThing(); const d = p.clip ? this.section.data.clips[p.clip] : null;
    if (d && d.target.kind !== 'figure') { if (s) part.close(); if (!this.ctx.game.kit?.world) throw new Error('Objekte und Kamera brauchen eine laufende Szene. Starte oben eine.'); this.giveBack(); { const film = this.ctx.game.kit.part<{ readonly id: string | null; close(): void } | null>('cutscene'); if (film?.id) film.close(); } if (d.target.kind === 'camera') this.ctx.game.need().view.free = false; this.pick = p; this.id = p.clip; this.keys = []; this.objTime = 0; part.hold(p.clip!, 0); this.sync(); if (d.target.kind === 'object') this.showThing(false); return; }
    if (!s || s.figure !== p.figure || (o.weapon && o.weapon !== s.weapon)) { this.busy = p.figure; this.bus.emit('change', undefined); try { await part.open(p.figure, o.weapon); } finally { this.busy = ''; } } this.pick = p; this.id = this.found(p); this.keys = []; if (p.move) part.show(p.move, p.take); else part.free(p.clip, d ?? null); this.sync(); part.play(o.play ?? true);
  }
  /** Dieselbe Bewegung an einer Figur der laufenden Szene */
  async inWorld(): Promise<void> {
    const part = this.need(), p = this.pick; if (!p || this.thing) throw new Error('Wähle zuerst eine Bewegung.'); if (part.showing?.where === 'world') { await this.open(p); return; } const w = this.ctx.game.needWorld(), sel = this.ctx.selection.main, same = (id: number) => { const f = this.ctx.game.kit!.parts.stage?.figs.get(id) as { model?: { key: string } } | undefined; return f?.model?.key.split('|')[0] === p.figure; };
    let id = sel?.startsWith('actor:') && same(Number(sel.slice(6))) ? Number(sel.slice(6)) : w.state.actors.find((a) => !a.dead && same(a.id))?.id; const k = this.ctx.game.kit!;
    if (id === undefined) { const me = w.actor(k.session!.localId); if (!me || !k.registry.Enemies.find(p.figure)) throw new Error('Diese Figur steht nicht in der Szene. Auf der Bühne lässt sie sich trotzdem ansehen.'); part.close(); const a = w.spawnEnemy(p.figure as never, me.x + 2.4, me.z + 1.2, { level: me.level }); await new Promise<void>((ok) => { let n = 0; const off = this.ctx.game.on('frame', () => { if (same(a.id) || ++n > 240) { off(); ok(); } }); }); id = a.id; this.ctx.dialogs.toast(`${a.name} steht jetzt neben dir.`); }
    part.close(); part.openActor(id); this.ctx.selection.set(`actor:${id}`); this.pick = p; this.id = this.found(p); if (p.move) part.show(p.move, p.take); else part.free(p.clip, this.doc); this.sync(); part.play(true); const v = this.ctx.game.need().view; this.lent ||= !v.free; await this.ctx.commands.run('view.focus');
  }
  /** Hat das Vorführen in der Szene die freie Kamera eingeschaltet? Dann geht sie danach wieder aus. */ private lent = false; private giveBack() { const v = this.ctx.game.kit?.view; if (this.lent && v) v.free = false; this.lent = false; }
  /** Rückt das bewegte Objekt ins Bild, `always` auch dann, wenn es schon nahe steht */ showThing(always = true) { const t = this.doc?.target, v = this.ctx.game.kit?.view; if (t?.kind !== 'object' || !v) return; const was = v.free; if (this.part?.lookAt(t.object, always)) this.lent ||= !was; }
  close() { this.giveBack(); this.stopThing(); this.pick = null; this.id = null; this.draft = null; this.keys = []; this.part?.close(); this.bus.emit('change', undefined); }
  private stopThing() { if (this.id && this.thing) this.part?.hold(this.id, null); this.objPlaying = false; }

  // ---- Abspielen
  play(on = !this.playing) { const p = this.need(); if (this.thing) { if (on && this.objTime >= this.dur - 1e-3) this.objTime = 0; this.objPlaying = on; this.bus.emit('time', undefined); return; } if (!p.showing) throw new Error('Wähle links eine Bewegung.'); p.play(on); }
  stop() { this.objPlaying = false; this.part?.play(false); this.seek(0); }
  seek(t: number) { const p = this.need(); if (this.thing) { this.objPlaying = false; this.objTime = Math.min(this.dur, Math.max(0, t)); p.hold(this.id!, this.objTime); this.bus.emit('time', undefined); return; } if (p.playing) p.play(false); p.seek(t); }

  // ---- Ändern
  /** Gibt den Stand an die Vorschau weiter: Projekt, dazu der gerade bearbeitete Clip. */
  sync() {
    const p = this.part; if (p) { const d = this.doc, data = this.section.data; p.motion.set(this.draft && this.id ? { ...data, clips: { ...data.clips, [this.id]: this.draft } } : data); p.target = d && this.id ? { id: this.id, doc: d } : null; p.editable = !!this.pick && !(d && d.tracks.length && d.tracks.every((t) => t.lock)); if (d && p.showing && !this.pick?.move && !this.thing) { if (Math.abs(p.showing.dur - d.dur) > 1e-6) p.free(this.id, d); } p.refresh(); if (this.thing && this.id) p.hold(this.id, this.objTime); } if (d0(this.doc, this.keys)) this.keys = M.pickKeys(this.doc!, this.keys).map((x) => ({ row: M.rowId(x.track), id: String(x.key.t) })).concat(this.keys.filter((k) => k.row === M.EVENTS && this.doc!.events.some((e) => e.id === k.id))); this.bus.emit('change', undefined);
  }
  /** Nur Vorschau, noch kein Schritt im Verlauf */
  live(fn: (d: ClipDoc) => void) { const base = this.before ?? (this.before = structuredClone(this.doc)); if (!base) return; const d = structuredClone(base) as ClipDoc; fn(d); this.draft = d; this.sync(); }
  cancel() { this.before = null; this.draft = null; if (this.id && !this.section.data.clips[this.id]) this.id = null; this.sync(); }
  /** Ein Schritt im Verlauf */
  edit(label: string, fn: (d: ClipDoc) => void, merge?: string) {
    const id = this.id; if (!id) return; const base = this.before ?? this.section.data.clips[id]; if (!base) return; const d = structuredClone(base) as ClipDoc; fn(d); const why = forbidden(d); this.before = null; this.draft = null; if (why) { if (!this.section.data.clips[id]) this.id = null; this.sync(); throw new Error(why); } this.section.edit(`${d.name}: ${label}`, (s) => { s.clips[id] = d; }, merge && `${id}/${merge}`); this.sync();
  }
  newId() { let n = 1; while (this.section.data.clips[`clip_${n}`]) n++; return `clip_${n}`; } eventId = () => `e${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
  private add(d: ClipDoc, label: string): string { const why = forbidden(d); if (why) throw new Error(why); const id = this.newId(); this.section.edit(label, (s) => { s.clips[id] = d; }); return id; }
  /** Sorgt dafür, dass etwas Bearbeitbares da ist: Eine berechnete Bewegung bekommt eine Abweichung. Sie gilt erst mit der ersten Änderung, beides ist ein Schritt im Verlauf. */
  ensure(): ClipDoc { if (this.doc) return this.doc; const p = this.pick, s = this.showing; if (!p || !s) throw new Error('Wähle links eine Bewegung.'); const name = `${this.figure(p.figure)?.name ?? p.figure}: ${this.moveName(p.figure, p.move)}`, d = M.layerFor(p.figure, p.move, name, s), why = forbidden(d); if (why) throw new Error(why); this.id = this.newId(); this.before = d; this.draft = structuredClone(d); this.sync(); return this.doc!; }
  /** Tastet die Bewegung ab und macht daraus einen Clip aus Schlüsselbildern, der sie ersetzt. */
  bake(): void {
    const p = this.pick, s = this.showing, part = this.need(); if (!p?.move || !s) throw new Error('Wähle links eine berechnete Bewegung.'); part.play(false); const bind = M.bindOf(p.move), clock = bind === 'gait' ? 'gait' : p.move === 'idle' ? 'sec' : 'move', at = part.t, tracks = part.bake(30, clock), many = (part.moves(p.figure)?.find((m) => m.key === p.move)?.takes ?? 1) > 1, name = this.doc?.name ?? `${this.figure(p.figure)?.name ?? p.figure}: ${this.moveName(p.figure, p.move)}`; if (p.move !== bind) this.ctx.dialogs.toast('Der Schritt gilt für Gehen, Laufen und Sprinten zugleich.');
    const d: ClipDoc = { ...M.layerFor(p.figure, p.move, name, s, many ? p.take : undefined), mode: 'full', tracks, events: this.doc?.events ?? [], pin: [] }, id = this.id ?? this.newId(); this.section.edit(`${name}: in Schlüsselbilder umgewandelt`, (x) => { x.clips[id] = d; }); this.id = id; part.seek(at); this.sync();
  }
  create(target: ClipTarget, name: string): Promise<void> { const id = this.add({ ...blankClip(name, target), ...(target.kind === 'figure' ? {} : { mode: 'layer' as const, loop: true }) }, `${name} anlegen`); return this.open({ figure: target.kind === 'figure' ? target.figure : '', move: '', take: 0, clip: id }, { play: false }); }
  /** Eigener Clip: Kopie. Berechnete Bewegung: abgetastete Kopie, die auf Zuruf läuft. */
  async duplicate(id = this.id): Promise<void> {
    if (id) { const d = structuredClone(this.section.data.clips[id]!) as ClipDoc; d.name += ' (Kopie)'; if (d.target.kind === 'figure') { delete d.target.move; delete d.target.take; if (d.clock !== 'sec') this.toSeconds(d); } const n = this.add(d, `${d.name} anlegen`); await this.open({ figure: d.target.kind === 'figure' ? d.target.figure : '', move: '', take: 0, clip: n }); return; }
    const p = this.pick, s = this.showing; if (!p || !s) throw new Error('Wähle links eine Bewegung.'); const name = `${this.moveName(p.figure, p.move)} (Kopie)`, d: ClipDoc = { ...blankClip(name, { kind: 'figure', figure: p.figure }), dur: s.dur, loop: s.loops, tracks: this.need().bake(30, 'sec') }; await this.open({ figure: p.figure, move: '', take: 0, clip: this.add(d, `${name} anlegen`) });
  }
  /** Rechnet Clipzeit in Sekunden um, wenn eine Bindung entfällt */
  private toSeconds(d: ClipDoc) { const p = this.part, s = this.showing, k = (u: number) => (p && s && this.pick?.move ? p.tOf(u) : u * (d.dur > 1.5 ? 0.35 : 1)); for (const t of d.tracks) t.keys = t.keys.map((x) => ({ ...x, t: Math.round(k(x.t) * 1e4) / 1e4 })); for (const e of d.events) e.t = Math.round(k(e.t) * 1e4) / 1e4; d.dur = Math.max(0.1, Math.round(k(d.dur) * 1e4) / 1e4); d.clock = 'sec'; }
  rename(name: string, p = this.pick, id = this.id) { if (id) this.section.edit(`„${name}“ umbenannt`, (s) => { s.clips[id]!.name = name; }); else if (p) this.section.edit(`„${name}“ umbenannt`, (s) => { s.names[`${p.figure}/${p.move}`] = name; }); }
  /** Eigenes verschwindet, Verändertes ist danach wieder wie im Spiel. */
  remove(id = this.id) { if (!id) throw new Error('Berechnete Bewegungen gehören zum Spiel und lassen sich nicht löschen, nur verändern.'); const d = this.section.data.clips[id]; if (!d) return; const free = d.target.kind !== 'figure' || !d.target.move; if (id === this.id) { this.stopThing(); this.id = null; } this.section.edit(free ? `${d.name} löschen` : `${d.name} zurücksetzen`, (s) => { delete s.clips[id]; }); if (free && this.pick?.clip === id) this.close(); else this.sync(); }
  /** Überträgt den Clip auf eine andere Figur mit demselben Knochenbau. */
  async transfer(figure: string) { const d = structuredClone(this.doc) as ClipDoc | null; if (!d || d.target.kind !== 'figure') return; d.name = `${d.name} (${this.figure(figure)?.name ?? figure})`; if (d.target.move?.startsWith('act:') || d.clock !== 'sec') this.toSeconds(d); d.target = { kind: 'figure', figure }; const id = this.add(d, `${d.name} anlegen`); await this.open({ figure, move: '', take: 0, clip: id }); const known = new Set(this.need().bones().map((b) => b.name)), lost = d.tracks.filter((t) => t.bone && !known.has(t.bone)); if (lost.length) this.ctx.dialogs.toast(`${lost.length} Spuren gelten Knochen, die es hier nicht gibt; sie bleiben ohne Wirkung.`); }
  mirror() { this.edit('spiegeln', (d) => { d.tracks = this.need().mirror(d.tracks); }); }
  exportText(): string { return JSON.stringify({ app: 'eclipse-clip', clip: this.doc }, null, 1); }
  async importText(text: string) { let raw: { app?: string; clip?: unknown }; try { raw = JSON.parse(text); } catch { throw new Error('Das ist keine lesbare Animationsdatei.'); } if (raw.app !== 'eclipse-clip') throw new Error('Diese Datei enthält keine Animation dieses Editors.'); const d = checkClip(raw.clip), id = this.add(d, `${d.name} geladen`); if (d.target.kind === 'figure') await this.open({ figure: d.target.figure, move: d.target.move === 'gait' ? 'run' : d.target.move ?? '', take: d.target.take ?? 0, clip: d.target.move ? null : id }); else await this.open({ figure: '', move: '', take: 0, clip: id }); }

  // ---- Schlüssel
  /** Setzt am Abspielkopf Schlüssel für den gewählten Knochen (oder diese Spur). */
  key(bone = this.part?.bone ?? '', prop?: Prop) {
    const part = this.need(), d = this.ensure(), at = this.at, have = d.tracks.filter((t) => t.bone === bone && (!prop || t.prop === prop)), props: Prop[] = have.length ? have.map((t) => t.prop) : [prop ?? (this.thing && !bone ? 'pos' : bone ? 'rot' : 'pos')]; const edits = props.map((p): Edit => ({ bone, prop: p, v: part.value(bone, p) })); this.edit(`Schlüssel ${part.bones().find((b) => b.name === bone)?.label ?? 'Ganzes'}`, (x) => M.put(x, edits, at, { frame: this.framed(x) })); this.keys = edits.map((e) => ({ row: `t/${e.bone}/${e.prop}`, id: String(Math.round(at * 1e4) / 1e4) })); this.bus.emit('change', undefined);
  }
  private framed(d: ClipDoc) { return d.mode === 'layer' && d.clock === 'move'; }
  /** Schreibt Werte an den Abspielkopf */
  value(bone: string, prop: Prop, v: number[], phase: 'live' | 'end') { this.ensure(); const at = this.at, fn = (d: ClipDoc) => M.put(d, [{ bone, prop, v }], at, { frame: this.framed(d) }); if (phase === 'live') this.live(fn); else this.edit(`${PROPS[prop].label} ändern`, fn, `${bone}/${prop}`); }
  ease(e: Ease) { const refs = this.keys; if (refs.length) this.edit('Übergang ändern', (d) => M.setEase(d, refs, e)); }
  event(kind: EventKind, t = this.t): string { const id = this.eventId(); this.ensure(); this.edit(`${kind === 'note' ? 'Notiz' : 'Ereignis'} einfügen`, (d) => { const e: ClipEvent = { id, t: Math.round(this.clock.from(t) * 1e4) / 1e4, kind, ...(kind === 'sound' ? { name: 'foot_stone' } : kind === 'effect' ? { name: 'impact_physical' } : kind === 'note' ? { name: 'Notiz' } : {}) }; d.events.push(e); }); this.keys = [{ row: M.EVENTS, id }]; this.bus.emit('change', undefined); return id; }
  /** Änderungen aus dem Bild */
  private fromView() {
    const p = this.part!, { list, phase } = p.edits; if (phase === 'begin') { if (p.playing) p.play(false); this.ensure(); this.before ??= structuredClone(this.doc); return; } const at = this.at, fn = (d: ClipDoc) => { const drop = new Set(list.flatMap((e) => (d.pin.includes(e.bone) ? [e.bone] : []))); if (drop.size) d.pin = d.pin.filter((b) => !drop.has(b)); M.put(d, list, at, { frame: this.framed(d) }); };
    if (phase === 'live') this.live(fn); else if (phase === 'cancel' || !list.length) this.cancel(); else { this.edit(`${this.boneLabel(p.bone ?? '')} bewegen`, fn); this.keys = list.map((e) => ({ row: `t/${e.bone}/${e.prop}`, id: String(Math.round(at * 1e4) / 1e4) })); this.bus.emit('change', undefined); }
  }
  boneLabel(b: string) { return b ? this.part?.bones().find((x) => x.name === b)?.label ?? b : this.thing ? (this.doc?.target.kind === 'camera' ? 'Kamera' : 'Objekt') : 'Ganze Figur'; }
}
const d0 = (d: ClipDoc | null, keys: readonly Ref[]) => !!d && keys.length > 0;
