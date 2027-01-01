/** Auswahl der Einführungshinweise: höchstens einer zugleich, jeder nur einmal, dringende zuerst. */
export type HintId = 'move' | 'attack' | 'heavy' | 'dodge' | 'abilities' | 'potion' | 'interact' | 'block' | 'revive' | 'ultimate' | 'inventory' | 'map' | 'target' | 'mark';
/** Was der Spieler gerade erlebt. */
export interface HintSense {
  foeNear: boolean; foeAttacking: boolean; abilityReady: boolean; lowLife: boolean; potions: number; interact: boolean;
  /** erlittene direkte Treffer */ hurt: number; /** jemand liegt, dem noch niemand hilft */ partnerDown: boolean; ult: boolean; /** gefundene Gegenstände */ items: number; rooms: number; kills: number;
  /** Das Aktionsschild (Touch) steht im Bild */ pill?: boolean;
  /** Bedienung mit dem Finger: Gesten, die keine Taste zeigt */ touch?: boolean; /** Gegner in der Nähe */ foes?: number; /** Mitspieler in der Mission */ mates?: number;
}
interface Rule { id: HintId; when(s: HintSense): boolean; after?: HintId }
const RULES: Rule[] = [
  { id: 'revive', when: (s) => s.partnerDown }, { id: 'potion', when: (s) => s.lowLife && s.potions > 0 }, { id: 'dodge', when: (s) => s.foeAttacking },
  { id: 'move', when: (s) => !s.foeNear }, { id: 'attack', when: (s) => s.foeNear }, { id: 'ultimate', when: (s) => s.ult && s.foeNear },
  { id: 'abilities', when: (s) => s.foeNear && s.abilityReady, after: 'attack' }, { id: 'heavy', when: (s) => s.foeNear && s.kills > 1, after: 'attack' }, { id: 'block', when: (s) => s.foeNear && s.hurt > 2, after: 'dodge' },
  { id: 'interact', when: (s) => s.interact && !s.foeNear }, { id: 'inventory', when: (s) => s.items > 0 && !s.foeNear }, { id: 'map', when: (s) => s.rooms > 2 && !s.foeNear },
  // Spät und nur am Touchgerät: zuerst muss das Nötige sitzen
  { id: 'target', when: (s) => !!s.touch && s.foeNear && (s.foes ?? 0) > 1 && s.kills > 5, after: 'abilities' }, { id: 'mark', when: (s) => !!s.touch && !s.foeNear && !!s.mates && s.rooms > 2, after: 'map' },
];
/** Über dem Aktionsschild steht nur, was es erklärt oder was keinen Aufschub duldet; anderes würde das Spielfeld verdecken. */
const WITH_PILL: readonly HintId[] = ['interact', 'revive', 'dodge', 'potion'];
const SHOW = 9, GAP = 2.5, GRACE = 0.6, /** So lange braucht man zum Lesen */ READ = 4;
export class HintGuide {
  private seen: Set<string>; private fresh: string[] = []; private cur: HintId | null = null; private t = 0; private wait = 1.2; /** Der Rat zum Aufrichten stand bei diesem Sturz schon lange genug */ private told = false;
  constructor(seen: readonly string[]) { this.seen = new Set(seen); }
  get finished() { return RULES.every((r) => this.seen.has(r.id)); }
  /** liefert den gerade sichtbaren Hinweis */
  step(dt: number, s: HintSense): HintId | null {
    if (!s.partnerDown) this.told = false; const open = (id: HintId) => (!s.pill || WITH_PILL.includes(id)) && !(id === 'revive' && this.told);
    if (this.cur && (!open(this.cur) || (this.cur === 'revive' && !s.partnerDown))) { this.cur = null; this.wait = 0.5; } // ungesehen zurück in die Reihe
    // Er nennt ein bestimmtes Ding: Ist es außer Reichweite oder schon benutzt, geht auch der Hinweis. Wer ihn lesen konnte, kennt ihn; sonst kommt er beim nächsten Ding wieder.
    if (this.cur === 'interact' && !s.interact) { if (this.t >= READ) this.retire('interact'); else { this.cur = null; this.wait = 0.5; } }
    if (this.cur) { this.t += dt; if (this.t >= SHOW) this.expire(this.cur); return this.cur; }
    if ((this.wait -= dt) > 0) return null;
    const r = RULES.find((x) => !this.seen.has(x.id) && open(x.id) && (!x.after || this.seen.has(x.after)) && x.when(s)); if (r) { this.cur = r.id; this.t = 0; }
    return this.cur;
  }
  /** Aufrichten lernt nur, wer es selbst tut: Der Hinweis verbraucht sich nicht durch Zusehen und kommt beim nächsten Sturz wieder. */
  private expire(id: HintId) { if (id !== 'revive' || this.seen.has(id)) return this.retire(id); this.told = true; this.cur = null; this.wait = GAP; }
  /** Der Spieler hat es getan. */
  done(id: HintId) { if (this.cur === id && this.t < GRACE) this.t = SHOW - GRACE; if (!this.seen.has(id)) this.retire(id); }
  private retire(id: HintId) { this.seen.add(id); this.fresh.push(id); if (this.cur === id) { this.cur = null; this.wait = GAP; } }
  /** neu gesehene Hinweise seit dem letzten Aufruf (für gebündeltes Speichern) */
  takeSeen(): string[] { const f = this.fresh; this.fresh = []; return f; }
}
