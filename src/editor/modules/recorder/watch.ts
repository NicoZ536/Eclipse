import { type Actor, BTN, type Interactable, type SimEvent, type WorldState } from '../../../contracts/sim';
import { type Cast, FRAME_EVERY, type Happening, type Kind, type Tape } from './tape';

const KEYS: Record<keyof typeof BTN, string> = { attack: 'Angriff', heavy: 'schwerer Angriff', dodge: 'Rolle', sprint: 'Sprint', a1: 'Fähigkeit 1', a2: 'Fähigkeit 2', a3: 'Fähigkeit 3', a4: 'Fähigkeit 4', ult: 'Ultimative', interact: 'Benutzen', potion: 'Trank', special: 'Spezialgegenstand', guard: 'Blocken' };
const ROOM = { enter: 'betreten', locked: 'verschlossen', cleared: 'geräumt', wave: 'neue Welle' } as const;
const PLAIN: readonly { path: string; label: string }[] = [{ path: 'run.phase', label: 'Lauf' }, { path: 'run.objective', label: 'Ziel' }, { path: 'run.quest.done', label: 'Auftrag erledigt' }, { path: 'run.quest.complete', label: 'Auftrag erfüllt' }, { path: 'run.bossDown', label: 'Boss besiegt' }, { path: 'run.enemiesLeft', label: 'Gegner übrig' }, { path: 'player.potions', label: 'Tränke' }, { path: 'player.level', label: 'Stufe' }, { path: 'player.downed', label: 'Spieler am Boden' }];
/** Berührungen, die nur das Spiel selbst feststellen kann */
export interface Feel { /** woran die Figur anliegt */ touch(a: Actor): 'wall' | 'gate' | null; /** Name, wie ihn das Spiel zeigt; ohne ihn bleibt die Kennung */ title?(what: 'ability' | 'status' | 'boon' | 'room', id: string | number): string | undefined }

/** Wert zu einem Pfad wie `run.quest.done`, `player.hp` oder `mood.danger` */
export function valueAt(s: WorldState, me: Actor | undefined, path: string): unknown {
  const [head, ...rest] = path.split('.'); let v: unknown = head === 'player' || head === 'spieler' ? me : (s as unknown as Record<string, unknown>)[head!];
  for (const k of rest) { if (v === null || typeof v !== 'object') return undefined; v = Array.isArray(v) && !(k in v) ? v.find((x) => String(x?.id) === k) : (v as Record<string, unknown>)[k]; } return v;
}
const flat = (v: unknown): string | number | boolean | undefined => (v === null || v === undefined ? undefined : typeof v === 'object' ? JSON.stringify(v).slice(0, 200) : (v as string | number | boolean));
const show = (v: unknown) => (v === undefined ? '–' : v === true ? 'ja' : v === false ? 'nein' : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v));

interface Seen { clip: string; seq: number; act: string | null; aim: number; alert: boolean; touch: string | null; free: number; walks: boolean; texts: Map<string, string> }
/** Beobachtet die Welt Schritt für Schritt und schreibt nur auf, was sich geändert hat. Sie verändert nichts an der Simulation. */
export class Watcher {
  private seen = new Map<number, Seen>(); private buttons = 0; private near = new Set<number>(); private bump = new Map<string, number>(); private values = new Map<string, unknown>();
  /** zusätzlich beobachtete Werte, vom Benutzer gewählt */ paths: string[] = [];
  constructor(private tape: Tape, private me: number, private feel: Feel) {}

  private put(t: number, k: Kind, text: string, at?: { id?: number; x?: number; z?: number } | null, d?: unknown) { const e: Happening = { t, k, text }; if (at?.id !== undefined) e.a = at.id; if (at?.x !== undefined) { e.x = Math.round(at.x * 100) / 100; e.z = Math.round(at.z! * 100) / 100; } if (d !== undefined) e.d = d; this.tape.events.push(e); }
  private title(what: 'ability' | 'status' | 'boon', id: string) { const n = this.feel.title?.(what, id); return n ? `„${n}“` : id; }
  private name(id: number) { return this.tape.cast[id]?.name ?? (id ? `Figur ${id}` : 'niemand'); }

  /** Nach jedem Schritt; `events` sind die Ereignisse genau dieses Schritts. */
  look(s: WorldState, input: { mx: number; mz: number; buttons: number }, events: readonly SimEvent[]) {
    const t = s.tick, me = s.actors.find((a) => a.id === this.me);
    for (const a of s.actors) this.actor(a, t);
    if (this.seen.size > s.actors.length + 60) { const live = new Set(s.actors.map((a) => a.id)); for (const id of this.seen.keys()) if (!live.has(id)) this.seen.delete(id); }
    if (input.buttons !== this.buttons) { for (const [k, bit] of Object.entries(BTN) as [keyof typeof BTN, number][]) { const on = !!(input.buttons & bit); if (on !== !!(this.buttons & bit)) this.put(t, 'input', `${KEYS[k]} ${on ? 'gedrückt' : 'losgelassen'}`, me); } this.buttons = input.buttons; }
    for (const e of events) this.event(e, s, t);
    if (me) { this.reach(me, s.interactables, t); this.bodies(me, s.actors, t); }
    for (const { path, label } of PLAIN) this.value(s, me, path, label, t); for (const p of this.paths) if (!PLAIN.some((x) => x.path === p)) this.value(s, me, p, p, t);
    if (t % FRAME_EVERY === 0) { const a: number[] = []; for (const x of s.actors) a.push(x.id, Math.round(x.x * 100) / 100, Math.round(x.z * 100) / 100, Math.round(x.facing * 100) / 100, Math.round(x.dead ? 0 : x.hp)); this.tape.frames.push({ t, a }); }
  }
  private value(s: WorldState, me: Actor | undefined, path: string, label: string, t: number) { const v = flat(valueAt(s, me, path)); if (!this.values.has(path)) { this.values.set(path, v); return; } const was = this.values.get(path); if (was === v) return; this.values.set(path, v); this.put(t, 'value', `${label}: ${show(was)} → ${show(v)}`, undefined, { pfad: path, von: was ?? null, nach: v ?? null }); }

  private actor(a: Actor, t: number) {
    let m = this.seen.get(a.id);
    if (!m) { this.tape.cast[a.id] ??= { name: a.name, kind: a.kind, def: String(a.defId), team: a.team, r: a.radius, hp: Math.round(a.stats.maxHp) } satisfies Cast; this.seen.set(a.id, (m = { clip: a.anim.clip, seq: a.anim.seq, act: null, aim: 0, alert: false, touch: null, free: 0, walks: false, texts: new Map() })); }
    if (a.anim.clip !== m.clip || a.anim.seq !== m.seq) { if (a.anim.clip !== m.clip || (a.anim.clip !== 'idle' && a.anim.clip !== 'walk' && a.anim.clip !== 'run')) this.put(t, 'anim', `${a.name}: ${m.clip} → ${a.anim.clip}`, a, a.anim.dur ? { dauer: a.anim.dur } : undefined); m.clip = a.anim.clip; m.seq = a.anim.seq; }
    const walks = !a.dead && Math.hypot(a.x - a.px, a.z - a.pz) > 0.004; if (a.kind === 'player') { if (walks !== m.walks && (walks || t - m.free > 3)) { this.put(t, 'move', walks ? `${a.name} läuft los` : `${a.name} bleibt stehen`, a); m.walks = walks; } if (walks) m.free = t; }
    // Wände: die eigene Figur in jedem Schritt, die anderen reihum
    if (!a.dead && (a.kind === 'player' || (t + a.id) % 4 === 0)) { const w = this.feel.touch(a); if (w !== m.touch) { const last = this.bump.get(`${a.id}`) ?? -99; if (w && t - last > 20) this.put(t, 'hit', `${a.name} stößt an ${w === 'gate' ? 'ein Tor' : 'ein Hindernis'}`, a); if (w || m.touch) this.bump.set(`${a.id}`, t); m.touch = w; } }
    if (a.kind === 'player') return;
    const alert = !!a.mem.alert, aim = Number(a.mem.target ?? a.intent.targetId) || 0, act = a.dead ? null : a.action?.id ?? null;
    if (alert !== m.alert) { this.put(t, 'ai', alert ? `${a.name} wird aufmerksam` : `${a.name} gibt auf`, a); m.alert = alert; }
    if (aim !== m.aim) { if (aim) this.put(t, 'ai', `${a.name} nimmt ${this.name(aim)} ins Ziel`, a, { ziel: aim }); m.aim = aim; }
    if (act !== m.act) { if (act && !['hit', 'stagger', 'spawn'].includes(act)) this.put(t, 'ai', `${a.name} entscheidet sich für ${this.title('ability', act)}`, a, { aktion: act, ziel: a.action!.targetId }); m.act = act; }
    // Betriebsarten der KI stehen als Wörter in ihrem Speicher.
    if ((t + a.id) % 6 === 0) for (const k in a.mem) { const v = a.mem[k] as unknown; if (typeof v !== 'string' || k.startsWith('bot') || k === 'lastCast' /* steht schon als Entscheidung da */) continue; const was = m.texts.get(k); if (was !== v) { if (was !== undefined) this.put(t, 'ai', `${a.name}: ${k} ${was} → ${v}`, a); m.texts.set(k, v); } }
  }
  /** Was der Spieler gerade benutzen könnte */
  private reach(me: Actor, l: readonly Interactable[], t: number) { for (const i of l) { if (!i.prompt) continue; const d = Math.hypot(i.x - me.x, i.z - me.z), in_ = this.near.has(i.id); if (!in_ && d < i.radius + 0.6) { this.near.add(i.id); this.put(t, 'trigger', `In Reichweite: ${i.prompt}`, { x: i.x, z: i.z }, { objekt: i.id, art: i.kind }); } else if (in_ && d > i.radius + 1.2) { this.near.delete(i.id); this.put(t, 'trigger', `Außer Reichweite: ${i.prompt}`, { x: i.x, z: i.z }); } } }
  private bodies(me: Actor, l: readonly Actor[], t: number) { for (const a of l) { if (a === me || a.dead || a.downed) continue; const key = `${me.id}/${a.id}`; if (Math.hypot(a.x - me.x, a.z - me.z) < (a.radius + me.radius) * 0.95 + 0.04) { if (t - (this.bump.get(key) ?? -99) > 30) this.put(t, 'hit', `${me.name} stößt mit ${a.name} zusammen`, me, { figur: a.id }); this.bump.set(key, t); } } if (this.bump.size > 400) for (const [k, at] of this.bump) if (t - at > 60) this.bump.delete(k); }

  private event(e: SimEvent, s: WorldState, t: number) {
    const n = (id: number) => this.name(id), who = (id: number) => s.actors.find((a) => a.id === id) ?? { id }, put = (k: Kind, text: string, at?: { id?: number; x?: number; z?: number } | null) => this.put(t, k, text, at, plain(e));
    switch (e.type) {
      case 'hit': return put('game', `${n(e.srcId)} trifft ${n(e.dstId)}: ${Math.round(e.amount)}${e.crit ? ' kritisch' : ''}${e.blocked ? ', geblockt' : ''}`, { id: e.dstId, x: e.x, z: e.z });
      case 'heal': return put('game', `${n(e.dstId)} geheilt: ${Math.round(e.amount)}`, who(e.dstId));
      case 'miss': return put('game', `${n(e.dstId)} weicht aus`, who(e.dstId)); case 'parry': return put('game', `${n(e.dstId)} pariert ${n(e.srcId)}`, { id: e.dstId, x: e.x, z: e.z });
      case 'cast': return e.phase === 'windup' ? undefined : put('game', `${n(e.actorId)} setzt ${this.title('ability', e.ability)} ein`, who(e.actorId));
      case 'dodge': return put('game', `${n(e.actorId)} rollt`, who(e.actorId)); case 'status': return put('game', `${n(e.actorId)}: ${this.title('status', e.status)} ${e.on ? 'beginnt' : 'endet'}`, who(e.actorId)); case 'stagger': return put('game', `${n(e.actorId)} taumelt`, who(e.actorId));
      case 'death': return put('game', `${n(e.actorId)} fällt${e.killerId ? ` durch ${n(e.killerId)}` : ''}`, { id: e.actorId, x: e.x, z: e.z }); case 'downed': return put('game', `${n(e.actorId)} geht zu Boden`, who(e.actorId)); case 'revived': return put('game', `${n(e.byId)} hilft ${n(e.actorId)} auf`, who(e.actorId));
      case 'spawn': return put('game', `${n(e.actorId)} erscheint`, who(e.actorId)); case 'synergy': return put('game', `Zusammenspiel: ${e.name}`, { x: e.x, z: e.z });
      case 'bossIntro': return put('game', `Auftritt: ${n(e.actorId)}`, who(e.actorId)); case 'bossPhase': return put('game', `${n(e.actorId)}: Phase ${e.phase}`, who(e.actorId)); case 'bossDown': return put('game', 'Boss besiegt'); case 'midboss': return put('game', `${n(e.actorId)}: ${{ intro: 'Auftritt', turn: 'Wendung', down: 'besiegt' }[e.what]}`, who(e.actorId));
      case 'pickup': return put('game', `Aufgehoben: ${e.item?.name ?? e.resource ?? e.kind} ×${e.amount}`); case 'reward': return put('game', `Erfahrung +${Math.round(e.xp)}`); case 'boon': return put('game', `Segen: ${this.title('boon', e.boon.id)}`);
      case 'dialog': return put('trigger', `Gespräch: ${e.dialog.title}`); case 'dialogClose': return put('trigger', 'Gespräch beendet'); case 'panel': return put('trigger', `Fenster: ${e.panel}`); case 'story': return put('trigger', `Geschichte: ${e.flag}`);
      case 'interact': { const i = s.interactables.find((x) => x.id === e.interactableId); return put('trigger', `${n(e.actorId)} benutzt ${i?.prompt || e.kind}`, i ? { x: i.x, z: i.z } : null); }
      case 'gate': { const g = s.gates.find((x) => x.id === e.gateId); return put('trigger', `Tor ${e.closed ? 'schließt' : 'öffnet'} sich`, g ? { x: g.x, z: g.z } : null); }
      case 'room': return put('trigger', `${this.feel.title?.('room', e.roomId) || `Raum ${e.roomId}`}: ${ROOM[e.what]}`); case 'runEnd': return put('game', e.victory ? 'Sieg' : 'Niederlage'); case 'denied': return put('game', `Abgelehnt: ${e.reason}`, who(e.playerId)); case 'toast': return put('game', `Meldung: ${e.text}`); case 'bark': return put('game', `${n(e.actorId)}: „${e.text}“`, who(e.actorId));
      default: return undefined; // Schritte, Funken und Wackeln sagen über den Ablauf nichts aus
    }
  }
}
const plain = (e: SimEvent): unknown => { const { type: _t, ...rest } = e as unknown as Record<string, unknown>; return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'object')); };
