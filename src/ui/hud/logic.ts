/** Reine Rechenregeln der Spielanzeige – ohne DOM, damit sie testbar bleiben. */
import type { LobbyState, SessionRole } from '../../contracts/app';
import type { ActionId, CharacterSave } from '../../contracts/meta';
import type { Actor, LevelMap, MapRoom, Shape, SimEvent, Zone } from '../../contracts/sim';
import { clamp, clamp01 } from '../../core/math';
import { mates, names, type Member } from '../core/party';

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

/** Stauchung waagerechter Kreise im Bild bei 55° Kameraneigung. */
export const TILT = 0.82;

// ---------------------------------------------------------------- Werte
/** Anzahl leuchtender Strahlen; der letzte erscheint erst bei voller Ladung. */
export const litRays = (ult: number, rays: number) => (ult >= 100 ? rays : Math.min(rays - 1, Math.floor((clamp(ult, 0, 100) / 100) * rays)));
export const cooldownText = (sec: number) => (sec <= 0 ? '' : sec < 1 ? sec.toFixed(1).replace('.', ',') : String(Math.ceil(sec)));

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
export const feedMerges = (last: FeedEntry | undefined, key: string, now: number, window = 2.5) => !!last && !!key && last.key === key && now - last.t < window;

// ---------------------------------------------------------------- Verbindung
const has = (n: number) => (n > 1 ? 'haben' : 'hat');
/** Verbindungshinweis oder null, solange alles steht. `known`: Name des Mitspielers aus der Welt, falls die Lobby ihn gerade nicht führt. */
export function linkNote(role: SessionRole, l: Pick<LobbyState, 'status' | 'players'>, known = ''): string | null {
  if (role === 'solo') return null; if (l.status === 'failed' || l.status === 'offline') return 'Die Verbindung ist abgebrochen';
  const all = mates(l), gone = all.filter((p) => !p.connected).map((p) => p.name), one = all.length > 1 ? '' : all[0]?.name ?? known;
  if (l.status === 'reconnecting' || (role === 'client' && l.status === 'connecting')) {
    if (role === 'client') return one ? `Verbindung zu ${one} wird wiederhergestellt\u00a0…` : 'Die Verbindung wird wiederhergestellt\u00a0…';
    const who = gone.length ? gone : one ? [one] : []; return who.length ? `${names(who)} ${has(who.length)} die Verbindung verloren. ${who.length > 1 ? 'Die Plätze bleiben' : 'Der Platz bleibt'} frei\u00a0…` : 'Die Verbindung wird wiederhergestellt\u00a0…';
  }
  return gone.length ? `Warte auf ${names(gone)}\u00a0…` : null;
}

// ---------------------------------------------------------------- Gruppe
/** Zeile unter „Am Boden“: Wer hilft gerade, wer könnte es? */
export function helpLine(party: readonly Member[], me: Pick<Actor, 'x' | 'z' | 'revive'>): string {
  const up = party.filter((m) => m.connected && !m.actor.dead && !m.actor.downed);
  if (me.revive > 0) { let best: Actor | null = null, bd = Infinity; for (const { actor: a } of up) { const d = Math.hypot(a.x - me.x, a.z - me.z); if (d < bd) { bd = d; best = a; } } return `${best?.name ?? party[0]?.actor.name ?? 'Jemand'} richtet dich auf`; }
  if (!up.length) return 'Niemand ist mehr da, der dir aufhilft'; if (!up[0]!.human) return `${up[0]!.actor.name} kämpft sich zu dir durch`;
  return `${names(up.map((m) => m.actor.name))} ${up.length > 1 ? 'können' : 'kann'} dich aufrichten`;
}
/** Kurznotiz einer Gruppenzeile; '' = nichts zu melden. */
export const memberNote = (m: Member) => (!m.connected ? 'Getrennt' : m.actor.dead ? 'Gefallen' : m.actor.downed ? (m.actor.revive > 0 ? `Hilfe ${Math.round(m.actor.revive * 100)}\u00a0%` : `Am Boden ${Math.ceil(m.actor.bleedout)}`) : '');

// ---------------------------------------------------------------- Boss
/** Siegel wollen gehalten werden. Lichter (Kennung `light`) tragen ebenfalls `progress`, meinen damit aber ihre Helligkeit. */
export const isSeal = (z: Zone) => z.progress !== undefined && z.team === 'heroes' && !z.tags.includes('light');
/** Zeile unter der Bossleiste, solange die Finsternis nur in Lichtkreisen erträglich ist. */
export const lightLine = (zones: readonly Zone[]) => { let any = false; for (const z of zones) if (z.tags.includes('light')) { if (z.look === 'shared_light') return 'Bleibt zusammen im Licht'; any = true; } return any ? 'Bleibt im Licht' : ''; };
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
  inventory: 'Zurück', character: '', map: 'R3', menu: 'Start', lockTarget: '←', ping: '↓',
};

/** Ausschnitt, der die Fläche samt Beschriftungen zeigt. `labels`: Ort in Metern, Breite und Höhe (unter wie über dem Punkt) in Pixeln. */
export function mapFit(b: { u0: number; v0: number; u1: number; v1: number }, labels: readonly { u: number; v: number; w: number; h: number }[], w: number, h: number, pad: number, min: number, max: number): { u: number; v: number; k: number } {
  // Pixelmaße hängen nicht vom Maßstab ab, darum wird verkleinert, bis alles passt
  for (let k = Math.max(min, Math.min(max, (w - pad * 2) / (b.u1 - b.u0 + 2), (h - pad * 2) / (b.v1 - b.v0 + 2))); ; k *= 0.96) {
    let l = b.u0 * k, r = b.u1 * k, t = b.v0 * k, d = b.v1 * k; for (const x of labels) { l = Math.min(l, x.u * k - x.w / 2); r = Math.max(r, x.u * k + x.w / 2); t = Math.min(t, x.v * k - x.h); d = Math.max(d, x.v * k + x.h); }
    if (k <= min || (r - l <= w - pad * 2 && d - t <= h - pad * 2)) return { u: (l + r) / 2 / k, v: (t + d) / 2 / k, k: Math.max(min, k) };
  }
}
