/** Zugriff der Oberfläche auf die vier Projektabschnitte der Werkbank: eine Art, ein Eintrag, ein Schritt im Verlauf. */
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { type AbilitiesData, shape as abilityShape } from '../../../pack/shape/abilities';
import { type ClassesData, shape as classShape } from '../../../pack/shape/classes';
import { type CreaturesData, shape as creatureShape } from '../../../pack/shape/creatures';
import { newId } from '../../../pack/shape/entities';
import { type GearData, shape as gearShape } from '../../../pack/shape/gear';
import type { ForgePart, KindId } from './game';

export type Card = Record<string, unknown>;
/** Wo eine Art liegt: `split` trennt Neues und Angepasstes in zwei Tabellen */
interface Home { section: 'abilities' | 'creatures' | 'gear' | 'classes'; table?: string; split?: true }
const HOME: Record<KindId, Home> = { ability: { section: 'abilities', split: true }, creature: { section: 'creatures', split: true }, boss: { section: 'creatures', split: true }, effect: { section: 'classes', table: 'effects' }, status: { section: 'classes', table: 'statuses' }, kind: { section: 'classes', table: 'kinds' }, class: { section: 'classes', table: 'classes' }, spec: { section: 'classes', table: 'specs' }, talent: { section: 'classes', table: 'talents' }, boon: { section: 'classes', table: 'boons' }, synergy: { section: 'classes', table: 'synergies' }, companion: { section: 'classes', table: 'companions' }, summon: { section: 'classes', table: 'summons' }, rule: { section: 'classes', table: 'rules' }, weapon: { section: 'gear', table: 'weapons' }, item: { section: 'gear', table: 'items' }, legend: { section: 'gear', table: 'legends' }, set: { section: 'gear', table: 'sets' }, trait: { section: 'gear', table: 'traits' }, affix: { section: 'gear', table: 'affixes' }, special: { section: 'gear', table: 'specials' }, token: { section: 'gear', table: 'tokens' }, rarity: { section: 'gear', table: 'rarities' } };
export const nameOfCard = (c: Card): string => String(c.name ?? c.item ?? c.label ?? '');

/** Nennt dieser Wert irgendwo die Kennung? */
const mentions = (v: unknown, id: string, depth = 0): boolean => (typeof v === 'string' ? v === id || v.endsWith(`:${id}`) : !!v && typeof v === 'object' && depth < 14 && Object.values(v).some((x) => mentions(x, id, depth + 1)));

export class Desk {
  private readonly home: Record<Home['section'], Section<object>>;
  constructor(readonly ctx: Ctx) {
    const p = ctx.project; this.home = { abilities: p.section<AbilitiesData>(abilityShape), creatures: p.section<CreaturesData>(creatureShape), gear: p.section<GearData>(gearShape), classes: p.section<ClassesData>(classShape) } as unknown as Desk['home'];
  }
  part(): ForgePart { return this.ctx.game.need().part<ForgePart>('forge'); }
  live(): ForgePart | null { return this.ctx.game.kit ? this.part() : null; }
  watch(fn: () => void): () => void { const off = Object.values(this.home).map((s) => s.watch(fn)); return () => off.forEach((f) => f()); }
  private tables(kind: KindId, data: object): Record<string, Card>[] { const h = HOME[kind], d = data as Record<string, Record<string, Card>>; return h.split ? [d.made!, d.changed!] : [d[h.table!]!]; }
  /** Eigene und angepasste Einträge dieser Art */
  own(kind: KindId): [string, Card][] { const fits = (c: Card) => (kind === 'boss' ? !!c.boss : kind === 'creature' ? !c.boss : true); return this.tables(kind, this.home[HOME[kind].section].data).flatMap((t) => Object.entries(t)).filter(([, c]) => fits(c)); }
  get(kind: KindId, id: string): Card | null { for (const t of this.tables(kind, this.home[HOME[kind].section].data)) if (Object.hasOwn(t, id)) return t[id]!; return null; }
  isNew(id: string): boolean { return id.startsWith('x_'); }
  /** Ändert einen Eintrag als einen Schritt; `merge` fasst Ziehen und schnelles Tippen zusammen. */
  edit(kind: KindId, id: string, label: string, fn: (c: Card) => void, merge?: string): void { this.home[HOME[kind].section].edit(`${nameOfCard(this.get(kind, id) ?? {}) || 'Werkbank'}: ${label}`, (d) => { for (const t of this.tables(kind, d)) if (Object.hasOwn(t, id)) fn(t[id]!); }, merge && `${kind}/${id}/${merge}`); }
  put(kind: KindId, id: string, card: Card, label: string): void { this.home[HOME[kind].section].edit(label, (d) => { const h = HOME[kind], root = d as Record<string, Record<string, Card>>; (h.split ? root[this.isNew(id) ? 'made' : 'changed']! : root[h.table!]!)[id] = structuredClone(card); }); }
  drop(kind: KindId, id: string, label: string): void { this.home[HOME[kind].section].edit(label, (d) => { for (const t of this.tables(kind, d)) delete t[id]; }); }
  /** Kampfregel setzen; null = wieder wie im Spiel */
  rule(k: string, v: number | null, label: string): void { this.home.classes.edit(`Kampfregeln: ${label}`, (d) => { const r = (d as ClassesData).rules; if (v === null) delete r[k]; else r[k] = v; }, `rule/${k}`); }
  /** Neuer Eintrag mit eigener Kennung */
  create(kind: KindId, card: Card): string { const taken = new Set((['ability', 'creature', 'effect', 'status', 'kind', 'class', 'spec', 'talent', 'boon', 'synergy', 'companion', 'summon', 'weapon', 'item', 'legend', 'set', 'trait', 'affix', 'special', 'token'] as KindId[]).flatMap((k) => this.tables(k, this.home[HOME[k].section].data).flatMap((t) => Object.keys(t)))), id = newId(nameOfCard(card) || 'neu', (x) => taken.has(x)); this.put(kind, id, card, `„${nameOfCard(card)}“ anlegen`); return id; }
  private readonly stems = new Map<string, string>();
  /** Was aus derselben Vorlage entstand und noch den alten Namen trägt („Glutaxt, Schlag 1“, „Ordan der Graue: Hieb“, das Fundstück), heißt nach dem Umbenennen mit. */
  renamed(id: string, before: string, now: string): void {
    const was = this.stems.get(id) ?? before; if (!was.trim() || !now.trim() || was === now) { if (was.trim()) this.stems.set(id, was); return; } this.stems.set(id, now);
    const named = (c: Card) => { const n = nameOfCard(c); return n === was || n.startsWith(`${was}, `) || n.startsWith(`${was}: `); }, wearers = new Set(this.users(id).map((u) => u.id)), me = this.any(id);
    /* Zusammen gehört, was diese Karte nennt oder was sie nennt; was noch ein anderer Eintrag benutzt, behält seinen Namen */
    const parts = (kind: KindId) => this.own(kind).filter(([x, c]) => x !== id && named(c) && (wearers.has(x) || (me !== null && mentions(me, x) && this.users(x).every((u) => u.id === id || wearers.has(u.id))))).map(([x]) => x), todo = (['ability', 'item'] as const).map((kind) => ({ kind, ids: parts(kind) }));
    for (const { kind, ids } of todo) if (ids.length) this.home[HOME[kind].section].edit(`Name „${now}“ übernehmen`, (d) => { for (const t of this.tables(kind, d)) for (const x of ids) if (t[x]) t[x]!.name = now + String(t[x]!.name).slice(was.length); }, `follow/${id}/${kind}`);
  }
  /** Karte zu einer eigenen Kennung, gleich welcher Art */ private any(id: string): Card | null { for (const k of Object.keys(HOME) as KindId[]) if (k !== 'rule') { const c = this.own(k).find(([x]) => x === id); if (c) return c[1]; } return null; }
  /** Wer verweist auf diesen Eintrag? */
  users(id: string): { kind: KindId; id: string; name: string }[] { const out: { kind: KindId; id: string; name: string }[] = []; for (const k of Object.keys(HOME) as KindId[]) if (k !== 'boss' && k !== 'rule') for (const [x, c] of this.own(k)) if (x !== id && mentions(c, id)) out.push({ kind: c.boss ? 'boss' : k, id: x, name: nameOfCard(c) }); return out; }
  /** Wer diese Fähigkeit benutzt, gibt der neuen Bewegung ihr Skelett: der Gegner oder die Klasse der Waffe, sonst der Wächter */
  figureFor(ability: string): string { for (const u of this.users(ability)) { const c = this.any(u.id); if (u.kind === 'creature' || u.kind === 'boss') return u.id; if (u.kind === 'weapon' && typeof c?.classId === 'string' && !c.classId.startsWith('x_')) return c.classId; } return 'guardian'; }
  /** Was nur dieser Eintrag braucht und ohne ihn herumläge: Fundstück und Schläge einer Waffenart, Angriffe eines Gegners. Was sonst noch jemand nennt, gehört nicht dazu. */
  belongings(id: string): { kind: 'ability' | 'item'; id: string; name: string }[] {
    const set = new Set([id]), out: { kind: 'ability' | 'item'; id: string; name: string }[] = [], own = (['ability', 'item'] as const).flatMap((kind) => this.own(kind).filter(([x]) => this.isNew(x)).map(([x, c]) => ({ kind, id: x, card: c, name: nameOfCard(c) }))), rest = Object.entries(this.sections()).filter(([k]) => !(k in this.home)).map(([, d]) => d), alone = (x: string) => this.users(x).every((u) => set.has(u.id)) && !rest.some((d) => mentions(d, x));
    for (let more = true; more;) { more = false; for (const e of own) { if (set.has(e.id) || !(e.kind === 'item' ? e.card.weapon === id : [...set].some((y) => mentions(this.any(y), e.id))) || !alone(e.id)) continue; set.add(e.id); out.push({ kind: e.kind, id: e.id, name: e.name }); more = true; } }
    return out;
  }
  /** Löscht einen Eintrag samt dem, was nur zu ihm gehört, in einem Schritt */
  remove(kind: KindId, id: string, label: string): void { const all = [{ kind, id }, ...this.belongings(id)]; this.ctx.history.batch(label, () => { for (const e of all) this.drop(e.kind, e.id, label); }); }
  sections(): Record<string, object> { return this.ctx.project.toJSON().sections as Record<string, object>; }
}
