import type { ClassId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { newDocId } from '../../core/docs';
import type { Ctx } from '../../core/module';
import type { Start } from '../../game/kit';
import type { GameplayPart } from '../gameplay/game';
import type { SavesPart } from './game';

/** Wo es nach dem Laden losgeht */ export interface Place { start: Start; /** null = am Eingang des Gebiets */ at: { x: number; z: number } | null }
/** Kopie eines Spielstands in der Ablage des Editors */ export interface SaveBody { format: 1; profile: ProfileSave; note: string; /** Herkunft in Worten */ from: string; place: Place | null; /** Stand beim Anlegen, für „Zurücksetzen“ */ first: ProfileSave }
export type Kind = 'running' | 'copy' | 'stored' | 'real';
export interface Entry { /** `running`, `copy:<Dokument>`, `stored:<Fach>`, `real:<Fassung>` */ id: string; kind: Kind; name: string; savedAt: number; note: string }
export const LOCKED: ReadonlySet<Kind> = new Set<Kind>(['real', 'stored']);

/**
 * Spielstände in drei Arten: der laufende des Sandkastens, bearbeitbare Kopien und geschützte. Echte Stände kommen allein über `docs.remote.saves` und `save`,
 * beide nur lesend. Einen schreibenden Weg gibt es weder dort noch auf dem Server.
 */
export class Saves {
  copies: Entry[] = []; stored: Entry[] = []; real: Entry[] = []; /** warum keine echten Stände zu sehen sind */ realNote = ''; private bodies = new Map<string, SaveBody>(); private kept = new Map<string, ProfileSave>(); private timers = new Map<string, ReturnType<typeof setTimeout>>(); private ears = new Set<() => void>(); /** noch nicht abgelegt */ pending = new Set<string>(); /** gerade unterwegs zur Ablage */ private sending = new Map<string, Promise<unknown>>();
  private asked = 0; private listed = 0;
  constructor(private ctx: Ctx) {}
  on(fn: () => void) { this.ears.add(fn); return () => void this.ears.delete(fn); } tell() { for (const f of [...this.ears]) f(); }
  part(): SavesPart { return this.ctx.game.need().part<SavesPart>('saves'); }
  get all(): Entry[] { return [{ id: 'running', kind: 'running', name: 'Läuft gerade', savedAt: Date.now(), note: this.ctx.game.kit ? this.brief((this.ctx.game.kit.app as unknown as { profile: ProfileSave }).profile) : '' }, ...this.copies, ...this.stored, ...this.real]; }
  find(what: string): Entry { const e = this.all.find((x) => x.id === what || x.id === `copy:${what}`) ?? this.all.find((x) => x.name.toLowerCase() === what.toLowerCase()); if (!e) throw new Error(`Den Spielstand „${what}“ gibt es nicht.`); return e; }

  async refresh() {
    // Antwortet eine ältere Abfrage erst nach einer neueren, gilt die neuere.
    const mine = ++this.asked, heads = await this.ctx.docs.list('save'); if (mine > this.listed) { this.listed = mine; this.copies = heads.map((d) => ({ id: `copy:${d.id}`, kind: 'copy' as const, name: d.name, savedAt: d.savedAt, note: '' })); }
    if (this.ctx.game.kit) { const l = await this.part().stored(); this.stored = l.map((s) => ({ id: `stored:${s.key}`, kind: 'stored' as const, name: s.name, savedAt: s.savedAt, note: s.profile ? this.brief(s.profile) : 'nicht lesbar' })); for (const s of l) if (s.profile) this.kept.set(`stored:${s.key}`, s.profile); }
    if (!this.ctx.docs.remote) { this.real = []; this.realNote = 'Echte Spielstände liegen auf dem Spielserver. Hier läuft der Editor ohne ihn.'; } else try { const l = await this.ctx.docs.remote.saves(); this.real = l.map((v) => ({ id: `real:${v.rev}`, kind: 'real' as const, name: v.current ? 'Aktueller Spielstand' : `Fassung ${v.rev}`, savedAt: v.savedAt, note: v.characters.map((c) => `${c.name}, Level ${c.level}`).join(' · ') })); this.realNote = l.length ? '' : 'Dein Konto hat noch keinen Spielstand auf dem Server.'; } catch (e) { this.real = []; this.realNote = e instanceof Error ? e.message : String(e); }
    this.tell();
  }
  brief(p: ProfileSave): string { const c = p.characters.find((x) => x.id === p.activeCharacter) ?? p.characters[0]; return c ? `${c.name}, Level ${c.level}` : 'ohne Wanderer'; }

  async load(id: string): Promise<ProfileSave> {
    if (id === 'running') return this.part().running(); if (id.startsWith('copy:')) return (await this.body(id)).profile; const have = this.kept.get(id); if (have) return have; if (!id.startsWith('real:')) throw new Error('Dieser Spielstand ist nicht mehr da.');
    const r = this.part().read(await this.ctx.docs.remote!.save(Number(id.slice(5)))), i = this.part().inspect(r.raw, r.version, r.sealed); if (!i.fixed) throw new Error(i.error); this.kept.set(id, i.fixed); return i.fixed;
  }
  async body(id: string): Promise<SaveBody> { let b = this.bodies.get(id); if (!b) { const d = await this.ctx.docs.read<SaveBody>(id.slice(5)); if (!d || d.body?.format !== 1 || !d.body.profile?.characters) throw new Error('Diese Kopie ist nicht mehr da oder unlesbar.'); b = d.body; this.bodies.set(id, b); } return b; }
  peek(id: string): SaveBody | undefined { return this.bodies.get(id); }

  /** `made` läuft, sobald es die Kopie gibt und bevor die Liste sie zeigt. */
  async create(name: string, profile: ProfileSave, from: string, place: Place | null = null, made: (id: string) => void = () => {}): Promise<string> { const doc = newDocId('save'), id = `copy:${doc}`, own = JSON.parse(JSON.stringify(profile)) as ProfileSave, body: SaveBody = { format: 1, profile: own, note: '', from, place, first: structuredClone(own) }; await this.ctx.docs.save(doc, 'save', name.slice(0, 80), body); this.bodies.set(id, body); made(id); await this.refresh(); return id; }
  /** Legt eine gelöschte Kopie unter derselben Kennung wieder an. */
  async putBack(id: string, name: string, body: SaveBody) { this.bodies.set(id, body); await this.ctx.docs.save(id.slice(5), 'save', name, body, { force: true }); await this.refresh(); }
  /** Ändert eine Kopie. Abgelegt wird kurz danach, damit nicht jeder Tastendruck eine Fassung auf dem Server erzeugt. */
  write(id: string, part: Partial<SaveBody>) { if (!id.startsWith('copy:')) throw new Error('Geschützte Spielstände lassen sich nicht ändern.'); const b = this.bodies.get(id); if (!b) return; this.bodies.set(id, { ...b, ...part }); this.pending.add(id); clearTimeout(this.timers.get(id)); this.timers.set(id, setTimeout(() => void this.flush(id).catch((e) => this.ctx.log('error', e.message)), 900)); this.tell(); }
  async flush(id: string) { clearTimeout(this.timers.get(id)); const b = this.bodies.get(id), e = this.copies.find((x) => x.id === id); if (!b || !e || !this.pending.has(id)) return; this.pending.delete(id); let h; const sent = this.ctx.docs.save(id.slice(5), 'save', e.name, b, { force: true }); this.sending.set(id, sent); try { h = await sent; } catch (err) { this.pending.add(id); throw err; } finally { if (this.sending.get(id) === sent) this.sending.delete(id); } e.savedAt = h.savedAt; this.tell(); }
  /** Legt Namen und Stand zusammen ab; ein laufendes Ablegen brächte sonst den alten Namen zurück. */
  async rename(id: string, name: string) { await this.sending.get(id)?.catch(() => {}); const b = await this.body(id); clearTimeout(this.timers.get(id)); this.pending.delete(id); await this.ctx.docs.save(id.slice(5), 'save', name.slice(0, 80), b, { force: true }); await this.refresh(); }
  /** Wartet ein laufendes Ablegen ab: Käme es erst nach dem Löschen an, stünde die Kopie wieder da. */
  async remove(id: string) { if (!id.startsWith('copy:')) throw new Error('Geschützte Spielstände lassen sich nicht löschen.'); clearTimeout(this.timers.get(id)); this.pending.delete(id); await this.sending.get(id)?.catch(() => {}); this.pending.delete(id); await this.ctx.docs.remove(id.slice(5)); this.bodies.delete(id); await this.refresh(); }

  /** Lädt einen Stand in den Sandkasten und beginnt am gewünschten Ort. */
  async play(profile: ProfileSave, place: Place | null) { const kit = this.ctx.game.need(); this.part().use(profile); if (!profile.characters.length) return; await kit.start(place?.start ?? { place: 'hub' }); if (place?.at) kit.part<GameplayPart>('gameplay').live.teleport(place.at.x, place.at.z); this.ctx.scene.changed(); this.tell(); }
  here(): Place | null { const kit = this.ctx.game.kit, a = kit?.world?.actor(kit.session!.localId); return kit && a ? { start: kit.where(), at: { x: Math.round(a.x * 10) / 10, z: Math.round(a.z * 10) / 10 } } : null; }
  fresh(name: string, cls: ClassId) { return this.part().fresh(name, cls); }
}
