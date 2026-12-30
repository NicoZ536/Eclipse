import type { Actor, WorldState } from '../../../contracts/sim';

/** Wächter: Regeln, die im laufenden Spiel immer gelten müssen. Reine Prüfung ohne Oberfläche; sie lesen nur. */
export const GUARDS = {
  nan: { title: 'Ungültige Zahlen', hint: 'Ort, Leben oder Tempo einer Figur ist keine Zahl mehr', level: 'error' },
  outside: { title: 'Außerhalb der Karte', hint: 'Eine Figur hat die Karte verlassen', level: 'error' },
  wall: { title: 'Figur in der Wand', hint: 'Eine Figur steckt länger als eine Sekunde in festem Gelände oder einem Hindernis', level: 'error' },
  still: { title: 'Stehende KI', hint: 'Ein Gegner, der den Helden bemerkt hat, kommt zwölf Sekunden lang nicht voran und greift auch nicht an', level: 'warn' },
  crowd: { title: 'Zu viele Objekte', hint: 'Figuren, Geschosse oder Flächen häufen sich ungewöhnlich an', level: 'warn' },
  slow: { title: 'Bildrate bricht ein', hint: 'Das Bild bleibt zwei Sekunden lang unter der eingestellten Bildrate', level: 'warn' },
  step: { title: 'Langer Rechenschritt', hint: 'Ein einzelner Schritt der Simulation dauert länger als ein ganzes Bild', level: 'warn' },
  file: { title: 'Fehlende Klänge und Modelle', hint: 'Eine Datei, ein Klang oder ein Modell ließ sich nicht laden', level: 'warn' },
  message: { title: 'Fehlermeldungen', hint: 'Das Spiel oder der Browser meldet einen Fehler', level: 'error' },
} as const satisfies Record<string, { title: string; hint: string; level: 'warn' | 'error' }>;
export type GuardId = keyof typeof GUARDS;
export interface Finding { id: number; guard: GuardId; text: string; /** Schritt, null = keine Szene */ t: number | null; /** letzter Schritt */ last: number | null; count: number; actor?: number; x?: number; z?: number; place: string; at: number }
export interface Body { buried(a: Actor): 'wall' | 'outside' | null }

/** Alle so vielen Schritte wird nachgesehen. */ export const EVERY = 12;
/** Kürzer warten Gegner auch gewollt, bis sie an der Reihe sind, Schritte */ const STILL = 720;
const HOLDS = new Set(['freeze', 'stun', 'root', 'sleep', 'petrify']), LIMITS = { actors: 140, projectiles: 260, zones: 200 };
interface Trail { x: number; z: number; since: number; buried: number }
export class Guards {
  private trail = new Map<number, Trail>(); private crowded = new Set<string>();
  constructor(private tell: (g: GuardId, text: string, where?: { actor?: number; x?: number; z?: number }) => void) {}
  reset() { this.trail.clear(); this.crowded.clear(); }

  look(s: WorldState, body: Body): void {
    const t = s.tick, heroes = s.actors.filter((a) => a.team === 'heroes' && !a.dead && !a.downed);
    for (const a of s.actors) {
      const bad = (['x', 'z', 'hp', 'facing', 'vx', 'vz', 'energy', 'stamina', 'poise', 'shield'] as const).find((k) => !Number.isFinite(a[k]));
      if (bad) { this.tell('nan', `${a.name}: ${bad} ist ${a[bad]}`, { actor: a.id }); continue; } if (a.dead) { this.trail.delete(a.id); continue; }
      let m = this.trail.get(a.id); if (!m) this.trail.set(a.id, (m = { x: a.x, z: a.z, since: t, buried: 0 }));
      const where = { actor: a.id, x: a.x, z: a.z }, /* Feuer, Tore und andere Schützlinge stehen mit Absicht in ihrer Umgebung */ in_ = a.y > 0.3 || a.stats.moveSpeed <= 0 || a.action?.id === 'spawn' || a.mem.veiled ? null : body.buried(a);
      if (in_ === 'outside') this.tell('outside', `${a.name} steht außerhalb der Karte`, where); else if (in_ === 'wall') { m.buried += EVERY; if (m.buried === 60) this.tell('wall', `${a.name} steckt in einem Hindernis`, where); } else m.buried = 0;
      if (Math.hypot(a.x - m.x, a.z - m.z) > 0.5 || a.action || a.kind !== 'enemy' || !a.mem.alert || a.stats.moveSpeed <= 0 || a.statuses.some((x) => HOLDS.has(x.id)) || !heroes.some((h) => Math.hypot(h.x - a.x, h.z - a.z) < 18)) { m.x = a.x; m.z = a.z; m.since = t; }
      else if (t - m.since >= STILL) { this.tell('still', `${a.name} kommt nicht voran und greift nicht an`, where); m.since = t + 1200; }
    }
    if (t % 600 < EVERY) { const live = new Set(s.actors.map((a) => a.id)); for (const id of this.trail.keys()) if (!live.has(id)) this.trail.delete(id); }
    for (const p of s.projectiles) if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) this.tell('nan', `Geschoss ${p.look}: Ort ist keine Zahl`);
    for (const [k, most] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) { const n = s[k].length, name = { actors: 'Figuren', projectiles: 'Geschosse', zones: 'Flächen' }[k]; if (n > most && !this.crowded.has(k)) { this.crowded.add(k); this.tell('crowd', `${n} ${name} gleichzeitig`); } else if (n < most * 0.7) this.crowded.delete(k); }
  }
}
/** Gehört eine Meldung des Browsers zu einer fehlenden Datei? */
export const isMissing = (text: string) => /(Audio|Klang|Musikschicht|Datei|Nahstufe|Programmteil|Modell)\S* (\S+ )?(fehlt|passt nicht|ist keine)|Failed to load resource|404/.test(text);
