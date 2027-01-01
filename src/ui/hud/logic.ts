/** Reine Rechenregeln der Spielanzeige – ohne DOM, damit sie testbar bleiben. */
import { asSubject } from '../core/format';
import type { SessionRole } from '../../contracts/app';
import type { SocialStatus } from '../../contracts/social';
import type { ActionId, CharacterSave } from '../../contracts/meta';
import type { Actor, Interactable, LevelMap, MapRoom, RunState, Shape, SimEvent, Zone } from '../../contracts/sim';
import { clamp, clamp01 } from '../../core/math';
import { BAG_LIMIT } from '../../meta/inventory';
import { REVIVE_RANGE } from '../../sim/combat/downed';
import { names, roughly, type Member } from '../core/party';

// ---------------------------------------------------------------- Richtungen
/** Weltvektor → Bildschirmvektor (rechts, unten) bei Kameragier `yaw`; oben auf der Karte = oben im Bild. */
export function toView(dx: number, dz: number, yaw: number): { x: number; y: number } {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: dz * s - dx * c, y: -(dx * s + dz * c) };
}
/** Umkehrung von `toView`. */
export function fromView(x: number, y: number, yaw: number): { x: number; z: number } {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: -x * c - y * s, z: x * s - y * c };
}

/** Schlusstafel am Ende eines Laufs */
/** `boss`: Name des Bosses, wenn er in diesem Lauf gefallen ist, sonst leer; `quest`: ein Auftrag, der nicht der Bosskampf ist */
export function finaleLines(victory: boolean, last: boolean, boss: string, hunted = false, quest = false): { title: string; text: string } {
  const home = 'Jetzt geht es nach Hause.'; if (!victory) return { title: 'Nicht geschafft', text: 'Das Feuer holt euch zurück in die Letzte Glut.' };
  if (hunted) return { title: 'Die Jagd ist geschafft!', text: `Ihr habt das Kettenglied. ${home}` }; if (quest) return { title: 'Auftrag erfüllt!', text: home };
  return { title: last && boss ? 'Die Sonne ist frei!' : 'Geschafft!', text: `${boss ? `${asSubject(boss)} ist besiegt. ` : ''}${home}` };
}
/** Treffpunkt, solange ich noch fehle: Dorthin weist dann der Wegweiser. */
export const meetAt = (run: Pick<RunState, 'wait'>, me: number) => (run.wait?.missing.includes(me) ? run.wait : null);
/** Auftragszeile, solange die Gruppe sich sammelt: auf wen ich warte oder wer auf mich */
export function meetLine(run: Pick<RunState, 'wait'>, me: number, name: (id: number) => string): string {
  const q = run.wait; if (!q) return ''; const l = (ids: number[]) => shortNames(ids.map(name)), n = q.here.length;
  return q.missing.includes(me) ? `${l(q.here)} ${n > 1 ? 'warten' : 'wartet'} auf dich · ${q.left} s` : `${n}/${n + q.missing.length} da · Warte auf ${l(q.missing)} · ${q.left} s`;
}
/** Wer noch wählt oder liest, außer mir selbst */
export function chooseLine(run: Pick<RunState, 'choosing'>, me: number, name: (id: number) => string): string {
  const l = (run.choosing ?? []).filter((c) => c.id !== me), boon = l.some((c) => c.boon); if (!l.length) return ''; return `${shortNames(l.map((c) => name(c.id)))} ${l.length > 1 ? (boon ? 'wählen' : 'lesen') : boon ? 'wählt' : 'liest'} noch${boon ? ' einen Segen' : ''}`;
}
/** Boss, auf den eine Randmarke weist, solange er außerhalb des Bilds kämpft: Die Kamera bleibt beim eigenen Helden und zieht nicht zu ihm. */
export const foeMark = (run: Pick<RunState, 'phase' | 'bossId'>, boss: Actor | undefined): Actor | null => (run.phase === 'active' && boss && !boss.dead && boss.id === run.bossId ? boss : null);
/** Weist die Zielmarke gerade den Weg? In der Zuflucht steht sie auch im Bild über dem Ziel, bis man davorsteht; unterwegs nur als Pfeil am Rand. Im Kampf schweigt sie. */
export const goalMark = (run: Pick<RunState, 'phase' | 'goal'>, eye: { x: number; z: number }, calm: boolean): 'spot' | 'edge' | null => {
  const g = run.goal, hub = run.phase === 'hub'; if (!g || !calm || (!hub && run.phase !== 'active') || Math.hypot(g.x - eye.x, g.z - eye.z) <= (hub ? 3 : 9)) return null; return hub ? 'spot' : 'edge';
};
const fresh = (i: Pick<Interactable, 'data'>, me: number) => !!(i.data.news as number[] | undefined)?.includes(me);
/** Wer etwas Neues zu erzählen hat, trägt ein Zeichen: erst wenn das Gespräch mit Reesa geführt ist, und nicht dort, wo schon die Zielmarke steht oder man gleich anspricht. */
export const newsAt = (i: Pick<Interactable, 'x' | 'z' | 'data'>, all: readonly Pick<Interactable, 'data'>[], eye: { x: number; z: number }, me: number, /** Führt das Ziel gerade zu einem Bewohner, zeigt nur die Zielmarke dorthin */ goal?: { x: number; z: number } | null): boolean => fresh(i, me) && !(goal && i.x === goal.x && i.z === goal.z) && !(goal && all.some((o) => !!o.data.npc && (o as Partial<Interactable>).x === goal.x && (o as Partial<Interactable>).z === goal.z)) && !all.some((o) => o.data.npc === 'veyra' && fresh(o, me)) && Math.hypot(i.x - eye.x, i.z - eye.z) > 2.6;

/** Stauchung waagerechter Kreise im Bild bei 55° Kameraneigung. */
export const TILT = 0.82;

// ---------------------------------------------------------------- Werte
/** Anzahl leuchtender Strahlen; der letzte erscheint erst bei voller Ladung. */
export const litRays = (ult: number, rays: number) => (ult >= 100 ? rays : Math.min(rays - 1, Math.floor((clamp(ult, 0, 100) / 100) * rays)));
export const cooldownText = (sec: number) => (sec <= 0 ? '' : sec < 1 ? Math.max(0.1, sec).toFixed(1) /* nie „0,0“ */.replace('.', ',') : String(Math.ceil(sec)));

/** Merkt sich die Gesamtdauer laufender Abklingzeiten, damit der Zeiger auch bei verkürzten Zeiten stimmt. */
export class CooldownTrack {
  private last = 0; private total = 0;
  /** Restanteil 0..1 */
  step(rest: number): number {
    if (rest > this.last + 0.05) this.total = rest;
    this.last = rest; return rest <= 0 || this.total <= 0 ? 0 : clamp01(rest / this.total);
  }
}

/** Nachlaufender Schadensbalken: hält kurz inne und schließt dann auf. */
export class DamageTrail {
  value = 1; private hold = 0; private target = 1;
  step(now: number, dt: number): number {
    if (now < this.target - 0.001) this.hold = 0.45;
    this.target = now;
    if (now >= this.value) this.value = now;
    else if ((this.hold -= dt) <= 0) this.value = Math.max(now, this.value - Math.max(0.22, (this.value - now) * 3) * dt);
    return this.value;
  }
}

/** Voraussichtlicher Stand nach der Heimkehr: Erfahrung aus dem Lauf wird erst dort gutgeschrieben. */
export function projectXp(c: Pick<CharacterSave, 'level' | 'xp'>, gained: number, need: (level: number) => number, max: number): { level: number; xp: number; need: number; frac: number } {
  let level = c.level, xp = c.xp + Math.max(0, gained);
  while (level < max && xp >= need(level)) { xp -= need(level); level++; }
  const n = need(level); return { level, xp, need: n, frac: clamp01(xp / n) };
}

/** Grenzen der Bossphasen als Anteile der Leiste, absteigend. */
export const phaseNotches = (phases: number[] | undefined) => (phases ?? []).filter((p) => p > 0.01 && p < 0.99).sort((a, b) => b - a);
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** Leben aufgerundet (wer lebt, zeigt nie 0), aber nie über dem gerundeten Höchstwert. */
export const shownLife = (hp: number, max: number) => Math.min(Math.round(max), Math.ceil(hp));
export const roman = (n: number) => ROMAN[n] ?? String(n);
export const metres = (d: number) => (d < 100 ? `${Math.round(d)} m` : `${Math.round(d / 5) * 5} m`);

// ---------------------------------------------------------------- Schadenszahlen
export type HitEvent = Extract<SimEvent, { type: 'hit' }>;
export interface NumberStyle { text: string; cls: string; size: number }
/** Text und Gewicht einer Schadenszahl; `mine` = der eigene Held wurde getroffen. */
export function hitLabel(e: Pick<HitEvent, 'amount' | 'crit' | 'blocked' | 'shielded' | 'heavy' | 'dot'>, mine: boolean, fmt: (v: number) => string): NumberStyle {
  if (e.amount < 0.5) return e.blocked ? { text: 'Geblockt', cls: 'word', size: 0.9 } : e.shielded ? { text: 'Schild', cls: 'word shield', size: 0.9 } : { text: 'Immun', cls: 'word', size: 0.9 };
  const size = (e.crit ? 1.5 : e.heavy ? 1.18 : e.dot ? 0.84 : 1);
  return { text: (mine ? '−' : '') + fmt(e.amount), cls: mine ? 'own' : e.blocked ? 'blocked' : e.crit ? 'crit' : e.dot ? 'dot' : '', size };
}
/** Schaden ohne Angreifer, der jedes Leben um ein Vielfaches übersteigt, ist Handlung (Reesas Licht in der ersten Mission): „1,2M“ risse aus der Szene. */
export const scripted = (e: Pick<HitEvent, 'srcId' | 'amount'>, maxHp: number) => !e.srcId && e.amount > maxHp * 20;
/** Schnelle Treffer derselben Art sammeln sich in einer Zahl statt den Bildschirm zu füllen. */
export const mergeable = (prev: { key: string; age: number; dot: boolean }, key: string, dot: boolean) => prev.key === key && prev.dot === dot && prev.age < (dot ? 0.7 : 0.12);

// ---------------------------------------------------------------- Zielanzeige
/** Umriss einer Trefferform auf dem Boden als Folge von Weltpunkten (x, z, x, z …). Löcher (Ringe) liegen in `inner`. */
export function shapeOutline(s: Shape, x: number, z: number, dir: number, steps = 28): { outer: number[]; inner: number[] | null } {
  const fx = Math.sin(dir), fz = Math.cos(dir), outer: number[] = [];
  const arc = (cx: number, cz: number, r: number, from: number, to: number, n: number, into: number[]) => { for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; into.push(cx + Math.sin(a) * r, cz + Math.cos(a) * r); } };
  if (s.k === 'cone') { outer.push(x, z); arc(x, z, s.r, dir - s.arc / 2, dir + s.arc / 2, Math.max(6, Math.round((steps * s.arc) / 6.28)), outer); return { outer, inner: null }; }
  if (s.k === 'rect') {
    const o = s.offset ?? 0, sx = fz * (s.w / 2), sz = -fx * (s.w / 2), x0 = x + fx * o, z0 = z + fz * o, x1 = x0 + fx * s.l, z1 = z0 + fz * s.l;
    outer.push(x0 + sx, z0 + sz, x1 + sx, z1 + sz, x1 - sx, z1 - sz, x0 - sx, z0 - sz); return { outer, inner: null };
  }
  const o = s.k === 'circle' ? s.offset ?? 0 : 0, cx = x + fx * o, cz = z + fz * o; arc(cx, cz, s.r, 0, Math.PI * 2, steps, outer);
  if (s.k !== 'ring' || s.inner <= 0) return { outer, inner: null };
  const inner: number[] = []; arc(cx, cz, s.inner, 0, Math.PI * 2, steps, inner); return { outer, inner };
}

// ---------------------------------------------------------------- Meldungsspalte
export interface FeedEntry { key: string; amount: number; t: number }
/** Gleiche Funde kurz hintereinander zählen auf einer Zeile weiter. */
/** Welche Zeile weicht, wenn der Platz ausgeht: Vorräte vor Funden, Funde vor besseren Funden, je Rang die älteste. Die neueste bleibt. */
export const feedDrop = (rows: readonly { rank: number }[]): number => { let at = 0; for (let i = 1; i < rows.length - 1; i++) if (rows[i]!.rank < rows[at]!.rank) at = i; return at; };
/** Übervolles Gepäck: einmal je Lauf sagen, sobald etwas zerlegt würde. Auch wenn mehrere Funde auf einmal über die Grenze führen. */
export class BagWatch { private told = ''; due(run: string, items: number) { if (items <= BAG_LIMIT || this.told === run) return false; this.told = run; return true; } }
export const feedMerges = (last: FeedEntry | undefined, key: string, now: number, window = 2.5) => !!last && !!key && last.key === key && now - last.t < window;

// ---------------------------------------------------------------- Verbindung
/**
 * Verbindungshinweis oder null, solange alles steht. Allein rechnet der Browser, dort stört eine fehlende Leitung nicht. In der gemeinsamen Mission
 * geht die eigene Verbindung vor; `gone`: Getrennte, die sonst nirgends stehen, `left`: ihre längste Restzeit in Sekunden, 0 = unbekannt.
 */
export function linkNote(role: SessionRole, status: SocialStatus, gone: readonly string[] = [], left = 0): string | null {
  if (role !== 'client') return null; if (status === 'guest') return 'Die Verbindung ist abgebrochen'; if (status !== 'online') return 'Das Spiel verbindet dich von selbst wieder. Dein Platz bleibt frei.';
  return gone.length ? `Warte auf ${names(gone)}${left > 0 ? `, noch etwa ${roughly(left)}` : '\u00a0…'}` : null;
}

// ---------------------------------------------------------------- Gruppe
/** Lange Aufzählungen werden zur Zahl; die Namen stehen ohnehin in der Gruppe links oben. */
export const shortNames = (list: readonly string[], most = 24) => { const t = names(list); return list.length < 2 || t.length <= most ? t : `${['', '', 'Zwei', 'Drei'][list.length] ?? list.length} Gefährten`; };
/** Packt jemand mit an? Übertragen wird nur der Fortschritt: Steigt er, hilft jemand; sinkt er, hat er losgelassen. */
export class ReviveTrack {
  private seen = new Map<number, { at: number; up: boolean }>();
  /** Jedes Bild; ein unveränderter Wert sagt nichts Neues. */
  see(a: Pick<Actor, 'id' | 'downed' | 'dead' | 'revive'>) {
    if (!a.downed || a.dead) { this.seen.delete(a.id); return; } const m = this.seen.get(a.id);
    if (!m) this.seen.set(a.id, { at: a.revive, up: a.revive > 0 }); else if (a.revive !== m.at) { m.up = a.revive > m.at; m.at = a.revive; }
  }
  helped(a: Pick<Actor, 'id' | 'revive'>) { return a.revive > 0 && !!this.seen.get(a.id)?.up; }
}
/** Wer hilft mir? Nur wenn ein Einziger dafür nah genug ist und nichts anderes tut, steht es fest. Stehen mehrere da, kann einer bloß zusehen. */
export function helperOf(party: readonly Member[], me: Pick<Actor, 'x' | 'z'>): Member | null {
  const near = party.filter(({ actor: a, connected }) => connected && !a.dead && !a.downed && !a.action && Math.hypot(a.x - me.x, a.z - me.z) < REVIVE_RANGE + 0.3); return near.length === 1 ? near[0]! : null;
}
/** Zeile unter „Am Boden“: Wer hilft gerade (`helped`), wer könnte es? */
export function helpLine(party: readonly Member[], me: Pick<Actor, 'x' | 'z'>, helped: boolean): string {
  const up = party.filter((m) => m.connected && !m.actor.dead && !m.actor.downed);
  if (helped) { const by = helperOf(party, me); return by ? `${by.name} richtet dich auf` : 'Du wirst aufgerichtet'; }
  if (!up.length) return 'Niemand kann dich mehr aufrichten'; if (!up[0]!.human) return `${up[0]!.name} kämpft sich zu dir durch`;
  return `${shortNames(up.map((m) => m.name))} ${up.length > 1 ? 'können' : 'kann'} dich aufrichten`;
}
/** Wer steht noch, während ich zuschaue? `eye` = wen ich sehe. */
export function fightLine(party: readonly Member[], eye: number): string {
  const up = party.filter((m) => m.human && m.connected && !m.actor.dead && !m.actor.downed), low = party.filter((m) => m.human && m.connected && !m.actor.dead && m.actor.downed);
  // Nur Getrennte stehen noch: Die Welt wartet kurz auf sie (FORSAKEN in sim/combat/downed.ts)
  if (!up.length && !low.length) { const gone = party.filter((m) => m.human && !m.connected && !m.actor.dead).map((m) => m.name); return gone.length ? `${shortNames(gone)} ${gone.length > 1 ? 'sind' : 'ist'} getrennt. Kehrt ${gone.length > 1 ? 'niemand' : `${gone[0]} nicht`} gleich zurück, endet die Expedition.` : ''; }
  if (!up.length) return ''; if (up.length > 1) return `${shortNames(up.map((m) => m.name), 34)} kämpfen weiter`;
  const { actor: one, name } = up[0]!; return low.length ? `${name} kämpft weiter, ${shortNames(low.map((m) => m.name))} ${low.length > 1 ? 'liegen' : 'liegt'} am Boden` : one.id === eye ? 'Sonst steht keiner mehr' : `${name} kämpft weiter`;
}
export type MemberState = '' | 'down' | 'helped' | 'dead' | 'lost' | 'away';
/** Was eine Gruppenzeile statt des Lebensbalkens sagt; '' = nichts zu melden. `helped`: jemand richtet ihn gerade auf. */
export const memberState = (m: Pick<Member, 'connected' | 'actor'>, helped: boolean): MemberState => (m.actor.dead ? 'dead' : !m.connected ? 'lost' : m.actor.downed ? (helped ? 'helped' : 'down') : '');
/** `left`: Restzeit eines Getrennten, 0 = unbekannt */
export function stateNote(s: MemberState, a: Pick<Actor, 'revive' | 'bleedout'> | null, left = 0, /** wo jemand ohne Figur in dieser Welt ist */ place = 'Nicht hier', /** false: In der ersten Mission verrinnt am Boden keine Zeit */ timed = true): string {
  switch (s) { case 'dead': return 'Gefallen'; case 'lost': return left > 0 ? `Getrennt, noch etwa ${roughly(left)}` : 'Getrennt'; case 'away': return place; case 'helped': return `Wird aufgerichtet, ${Math.round(a!.revive * 100)}\u00a0%`; case 'down': return !timed ? 'Am Boden' : `Am Boden, noch ${Math.max(0, Math.ceil(a!.bleedout))}\u00a0s`; default: return ''; }
}

// ---------------------------------------------------------------- Boss
/** So lange blendet die Tafel des Bossauftritts aus (s, `.intro` in hud.css). Sie ist fort, bevor Bossleiste und Titel an ihren Platz kommen: Sonst stünde beides kurz übereinander. */ export const INTRO_FADE = 0.24;
/** Siegel wollen gehalten werden. Lichter (Kennung `light`) tragen ebenfalls `progress`, meinen damit aber ihre Helligkeit. */
/** Der Mühlboden zählt nicht: Sein Fortschritt ist die Drehzahl. */
export const isSeal = (z: Zone) => z.progress !== undefined && z.team === 'heroes' && z.look !== 'mill_floor' && z.look !== 'gabion' && !z.tags.includes('light') && !z.tags.includes('mark');
/** Zeile unter der Bossleiste, solange die Finsternis nur in Lichtkreisen erträglich ist. */
/** Rettendes Licht der Zitadelle; das Licht der Wüste brennt */ const HAVEN = /^(lone|fallen|shared)_light$/;
export const lightLine = (zones: readonly Zone[]) => { let any = false; for (const z of zones) if (HAVEN.test(z.look)) { if (z.look === 'shared_light') return 'Bleibt zusammen im Licht'; any = true; } return any ? 'Bleibt im Licht' : ''; };
export const unseen = (a: Pick<Actor, 'statuses'>) => a.statuses.some((s) => s.id === 'invisible');

// ---------------------------------------------------------------- Karte
/** Raum, zu dem ein Punkt gehört (Abstand relativ zum Radius). −1 = freies Gelände. */
export function roomAt(rooms: MapRoom[], x: number, z: number, limit = 1.15): number {
  let best = -1, bd = limit; for (const r of rooms) { const d = Math.hypot(r.x - x, r.z - z) / r.r; if (d < bd) { bd = d; best = r.id; } } return best;
}
/** Raumname, sofern die Karte einen echten Namen liefert. */
export const roomTitle = (r: Pick<MapRoom, 'name' | 'type'>) => (r.name && r.name !== r.type ? r.name : '');
/** Unentdeckte Nachbarn entdeckter Räume – der Weg ist bekannt, der Ort nicht. Geheime Räume verraten sich nicht. */
export function rumoured(map: Pick<LevelMap, 'rooms'>, discovered: number[]): MapRoom[] {
  const known = new Set(discovered), out = new Map<number, MapRoom>();
  for (const r of map.rooms) if (known.has(r.id)) for (const l of r.links) { const n = map.rooms.find((x) => x.id === l); if (n && !known.has(l) && n.type !== 'secret' && n.type !== 'path') out.set(l, n); }
  return [...out.values()];
}

// ---------------------------------------------------------------- Tasten
/** Kurzzeichen der Gamepad-Belegung aus `src/input/gamepad.ts` (Xbox-Beschriftung). */
export const PAD_LABEL: Record<ActionId, string> = {
  up: 'L', down: 'L', left: 'L', right: 'L', attack: 'X', heavy: 'Y', guard: 'LT', dodge: 'A', sprint: 'RT', ability1: 'LB X', ability2: 'LB Y', ability3: 'LB A', ability4: 'LB B', ultimate: 'RB', interact: 'B', potion: '↑', special: '→',
  inventory: 'Zurück', character: '', map: 'R3', menu: 'Start', lockTarget: '←', ping: '↓', friends: 'LB ↑', chat: '', quickchat: 'LB ↓',
};

/** Kleinster Maßstab der Gebietskarte: Sie passt ganz ins Bild, und über wie unter den äußersten Orten bleibt Platz für ihren Namen. */
export const mapLeast = (b: { u0: number; v0: number; u1: number; v1: number }, w: number, h: number, rem: number): number => Math.min(3, w / (b.u1 - b.u0 + 20), Math.max(h * 0.5, h - rem * 5) / (b.v1 - b.v0 + 8));
/** Ausschnitt, der die Fläche samt Beschriftungen zeigt. `labels`: Ort in Metern, Breite und Höhe (unter wie über dem Punkt) in Pixeln. */
export function mapFit(b: { u0: number; v0: number; u1: number; v1: number }, labels: readonly { u: number; v: number; w: number; h: number }[], w: number, h: number, pad: number, min: number, max: number): { u: number; v: number; k: number } {
  // Pixelmaße hängen nicht vom Maßstab ab, darum wird verkleinert, bis alles passt
  for (let k = Math.max(min, Math.min(max, (w - pad * 2) / (b.u1 - b.u0 + 2), (h - pad * 2) / (b.v1 - b.v0 + 2))); ; k *= 0.96) {
    let l = b.u0 * k, r = b.u1 * k, t = b.v0 * k, d = b.v1 * k; for (const x of labels) { l = Math.min(l, x.u * k - x.w / 2); r = Math.max(r, x.u * k + x.w / 2); t = Math.min(t, x.v * k - x.h); d = Math.max(d, x.v * k + x.h); }
    if (k <= min || (r - l <= w - pad * 2 && d - t <= h - pad * 2)) return { u: (l + r) / 2 / k, v: (t + d) / 2 / k, k: Math.max(min, k) };
  }
}

const PHASE_LINE = ['Der Kampf wird härter', 'Jetzt gibt es kein Halten mehr'];
/** Satz zum Phasenwechsel. Ein Hauptmann im Lager flieht dabei: Dann sagt die Meldung der Jagd, was los ist, und härter wird erst einmal nichts. */
export const phaseLine = (phase: number, run: Pick<RunState, 'hunt'>, boss = ''): string | null => (run.hunt?.step === 'camp' && run.hunt.id === boss ? null : PHASE_LINE[Math.min(PHASE_LINE.length - 1, Math.max(0, phase - 2))]!);
