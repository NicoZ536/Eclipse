import { bodyOf } from './wardens';
import './standIns';
import type { GameSession, ScreenId } from '../contracts/app';
import type { BossId, RegionId } from '../contracts/ids';
import type { RunState, SimEvent } from '../contracts/sim';
import { Accents, type Accent, type AccentKind, type Mark } from './accents';
import { SOUNDS } from './manifest';
import { BOSS_KEY, KEY } from './music';
import type { Unit } from './raster';
import { isFight, sealRooms, type QuestMood } from './senses';

/** Was die Musik wissen muss. Reine Eingabe, darum ohne Browser prüfbar. */
export interface ScoreInput {
  screen: ScreenId; region: RegionId | null; phase: RunState['phase'] | null; boss: { id: BossId; phase: number } | null; danger: number;
  /** Uhr in s */ now: number; /** Sieges- oder Niederlagenstück ist verklungen */ ended: boolean;
  /** Abstand des nächsten Gegners und der nächsten Elite in m */ foe?: number; elite?: number; eliteId?: number;
  /** ungeräumter Raum mit Sperre oder Siegel · Vorraum des Bosses bei offenem Tor */ guarded?: boolean; gate?: boolean;
  /** Stimmung des laufenden Auftrags · er ist erfüllt */ quest?: QuestMood; won?: boolean; /** Ein benannter Gegner ohne eigenes Stück wird gejagt */ hunted?: boolean;
  /** gefundene Geheimnisse */ secrets?: number;
  /** Raster des laufenden Stücks; ohne gilt „sofort“ */ mark?: Mark; /** Takt in s */ bar?: number; /** Länge des Gebietsstücks in s */ once?: number;
  /** liegt dieser Akzent dekodiert bereit? */ ready?: (name: string) => boolean;
}
export type State = /** Titel, Lager, Ergebnis, Laden */ 'menu' | /** nur die Welt */ 'still' | 'roam' | 'tense' | 'fight' | 'high' | 'gate' | 'boss' | /** nach dem Boss */ 'after' | 'end';
export interface ScoreState {
  /** Stück aus PIECES, '' = Stille */ piece: string; /** Schleife je Bossphase, ab 0 */ section: number;
  /** 0 Bett · 1 mit Schlagwerk · 2 mit Blech */ level: 0 | 1 | 2; /** Ausblenden: gewöhnlich oder schlagartig */ cut: boolean;
  state: State; /** Bett in dB; -Infinity = nur die Welt */ bed: number;
  /** Kontextzeit, zu der Schichten und Bett gelten; 0 = gleich */ at: number;
  /** Boss: Zeit des ersten Tons (0 = gleich, Infinity = nur bereitlegen) */ start: number;
  /** Boss: Zeit des neuen Abschnitts (0 = nächste Eins); `dip`: Das Alte tritt bis dahin unter dem Akzent zurück */ jump: number; dip: boolean;
}
/** Bosstod (docs/SOUNDDESIGN.md, 4): Musik aus, Schlussakkord, lange Stille, dann nur das Bett */ export const DEATH = { cut: 0.06, chord: 1.2, silence: 10 };
/** Auftritt: Akzent und erster Takt der Musik nach `bossIntro`; ohne Auftritt (Neuladen) beginnt sie nach `alone` */ export const ENTRY = { accent: 1.6, music: 2.6, alone: 0.6 };
/** Schwellen nach `danger`, je Stufe hinauf und hinab */ const UP = [0.22, 0.5] as const, DOWN = [0.1, 0.35] as const;
/** So lange zählt ein Treffer als Kampf, so lange muss danach Ruhe sein, so lange hält eine Welle oben, in s */ const HIT = 1.5, CALM = 4, WAVE = 6;
/** Abstände in m: Spannung, Elite, „nur der Partner kämpft“ */ const NEAR = 16, ELITE = 14, FAR = 22;
/** Mindestdauer in Takten: jeder Zustand, die hohe Stufe */ const BARS = 2, HIGH_BARS = 4;
/** Welt und Musik im Wechsel beim Erkunden, nach einem geräumten Raum, in s */ const MUSIC = [90, 150] as const, WORLD = [40, 70] as const, HUSH = [6, 10] as const;
/** So früh wird ein Wechsel übergeben; so kurz vor dem Schlag ist es für die Blende zu spät */ const AHEAD = 0.1, LEAD = 0.012;
const BED = { tense: -3 };
/** Bett je Auftrag in dB: Geleit tritt zurück, damit man den Weg und die Person hört; in der Dunklen Stunde bleibt bei Spannung nur ein Rest unter dem Puls */ const QUEST_BED: Partial<Record<QuestMood, Partial<Record<State, number>>>> = { calm: { roam: -4, tense: -5 }, dark: { tense: -10 } };
/** Halten: ab dieser Welle mit Blech */ const LAST_WAVES = 4;

/** Zustandsautomat der Musik (docs/SOUNDDESIGN.md, 8.2). Kennt weder AudioContext noch Dateien; Zufall kommt von außen. */
export class Score {
  private state: State = 'menu'; private since = -99; private pending: { to: State; at: number } | null = null; private at = 0;
  private hit = -99; private wave = -99; private calmFrom = -99; private lowFrom = -99; private near = -99;
  /** Raum geräumt: `danger` klingt noch nach, zählt aber erst wieder nach echter Ruhe */ private spent = false; private clearedAt = -99; private hushTo = -99;
  /** beim Erkunden: Musik bis, Welt allein bis */ private musicTo = Infinity; private worldTo = -99; private place: RegionId | null = null; private secrets = 0; /** Wellen seit dem Anzünden */ private waves = 0; private won: boolean | null = null; private met = new Set<number>(); /** Dialog zur Segenswahl offen */ private talk: string | null = null;
  private boss: { id: BossId; phase: number; seen: number; intro: number; start: number; jump: number; dip: boolean } | null = null; private fellAt = -99; /** nach dem Boss kein Schlagwerk mehr */ private over = false; private last = ''; private taken: Accent | null = null;
  readonly accents: Accents;
  constructor(private random: () => number = Math.random, length?: (name: string) => number) { this.accents = new Accents(length); }
  /** offene Segenswahl: Musik tritt zurück, der Zustand bleibt */ get choosing() { return this.talk !== null; }
  get key() { return this.boss ? BOSS_KEY[bodyOf(this.boss.id)] ?? /* gejagter Gegner ohne eigenes Stück */ KEY[this.place ?? 'hub'] : KEY[this.place ?? 'hub']; }

  reset() {
    this.state = 'menu'; this.pending = null; this.since = this.hit = this.wave = this.calmFrom = this.lowFrom = this.near = this.fellAt = this.clearedAt = this.hushTo = this.worldTo = -99; this.at = 0; this.spent = this.over = false; this.musicTo = Infinity;
    this.place = null; this.secrets = this.waves = 0; this.won = null; this.met.clear(); this.talk = null; this.boss = null; this.taken = null; this.accents.clear();
  }

  bossIntro(id: BossId, now: number) { this.enter(id, 1, now); this.boss!.intro = now; this.boss!.start = now + ENTRY.music; this.accents.push('boss_auftritt', `ak_boss_auftritt_${id}`, now, { on: 'now', from: now + ENTRY.accent }); }
  bossDown(id: BossId, now: number) { this.fellAt = now; this.over = true; this.boss = null; this.pending = null; this.accents.clear(); this.accents.push('boss_tod', `ak_boss_tod_${id}`, now, { on: 'now', from: now + DEATH.chord }); }
  /** Ein kleiner Boss mitten im Lauf: dieselbe Stille und derselbe Schlussakkord, danach geht die Musik des Gebiets weiter. */
  miniDown(id: BossId, now: number) { this.bossDown(id, now); this.over = false; }
  /** Fanfare; nach dem Boss wartet sie die Stille ab */
  levelUp(region: RegionId | null, now: number) { this.accent('aufstieg', now, { from: Math.max(now, this.fellAt + DEATH.silence), key: this.boss ? this.key : KEY[region ?? 'hub'] }); }
  hitNow(now: number) { this.hit = now; if (now - this.clearedAt > 0.3) this.spent = false; }
  cleared(kind: 'geraeumt' | 'siegel' | 'letztes_siegel', now: number) { this.clearedAt = now; this.spent = true; this.hit = this.wave = -99; this.hushTo = now + this.pick(HUSH); this.accent(kind, now); }
  private accent(kind: AccentKind, now: number, o: { on?: 'now' | 'beat'; from?: number; one?: number; key?: string } = {}) { this.accents.push(kind, `ak_${kind}_${o.key ?? this.key}`, now, { ...o, bar: this.barTime }); }
  private pick([a, b]: readonly [number, number]) { return a + this.random() * (b - a); }
  private barTime: number | undefined;

  /** Ereignisse der Simulation, die Musik auslösen */
  handle(e: SimEvent, g: GameSession, now: number) {
    const me = g.localId;
    switch (e.type) {
      case 'hit': if (this.hit !== now && isFight(e, g.state.actors)) this.hitNow(now); break;
      case 'bossIntro': this.bossIntro(e.bossId, now); break;
      case 'bossDown': this.bossDown(e.bossId, now); break;
      case 'room': {
        const r = g.map?.rooms.find((x) => x.id === e.roomId); if (!r || r.type === 'boss') break;
        if (e.what === 'wave') { this.wave = now; this.waves++; this.accent('welle', now, { one: SOUNDS[`ak_welle_${this.key}`]?.one }); } else if (e.what === 'locked') this.accent('hinterhalt', now, { on: 'now' });
        else if (e.what === 'cleared') this.cleared(!r.tags.includes('key') ? 'geraeumt' : sealRooms(g.map).every((k) => k === r.id || g.state.run.cleared.includes(k)) ? 'letztes_siegel' : 'siegel', now); break;
      }
      case 'boon': if (e.playerId === me) this.accent('segen', now); break;
      case 'downed': if (e.actorId === me) this.accent('gefallen', now, { on: 'now' }); break;
      case 'revived': if (e.actorId === me) this.accent('aufgerichtet', now, { on: 'now' }); break;
      case 'bark': if (g.state.actors.some((a) => a.id === e.actorId && a.boss)) this.accents.line(now); break;
      case 'dialog': if (e.playerId === me) this.talk = e.dialog.kind === 'boon' ? e.dialog.id : null; break;
      case 'dialogClose': if (e.playerId === me && this.talk === e.id) this.talk = null; break;
      case 'runEnd': this.talk = null; this.accents.drop(); break;
    }
  }
  /** Fälliger Akzent, höchstens einer */
  take(now: number, mark?: Mark, ahead = AHEAD, ready?: (name: string) => boolean): Accent | null { const t = this.taken; this.taken = null; return t ?? this.accents.take(now, ahead, mark, ready); }
  /** Name des jetzt fälligen Akzents */ due(now: number): string | null { return this.take(now, undefined, 0)?.name ?? null; }

  update(i: ScoreInput): ScoreState { const s = this.next(i); this.last = s.piece; return s; }
  private out(piece: string, state: State, o: Partial<ScoreState> = {}): ScoreState { return { piece, state, section: 0, level: 0, cut: false, bed: 0, at: 0, start: 0, jump: 0, dip: false, ...o }; }
  private next(i: ScoreInput): ScoreState {
    const menu = (piece: string) => { this.state = 'menu'; this.pending = null; return this.out(piece, 'menu'); }; this.barTime = i.bar;
    if (i.screen === 'loading') return menu('');
    if (i.screen === 'result') return /^(victory|defeat)$/.test(this.last) && !i.ended ? this.out(this.last, 'end') : menu('hub'); // das Stück darf ausklingen
    if (i.screen !== 'game' || !i.region) return menu('title');
    if (i.phase === 'victory') return this.out('victory', 'end'); if (i.phase === 'failed') return this.out('defeat', 'end');
    if (i.region !== this.place) { this.place = i.region; this.musicTo = i.now + (i.once ?? Infinity); this.secrets = i.secrets ?? 0; }
    if ((i.secrets ?? 0) > this.secrets) this.accent('segen', i.now); this.secrets = i.secrets ?? this.secrets;
    if (i.boss) return this.fightBoss(i, i.boss); this.boss = null;
    if (i.now - this.fellAt < DEATH.silence) { this.state = 'after'; return this.out('', 'after', { cut: true }); }
    if (i.region === 'hub') return menu(i.region); if (i.won && this.won === false) { this.accent('letztes_siegel', i.now); this.hushTo = i.now + this.pick(HUSH); } this.won = !!i.won; if (i.quest !== 'press') this.waves = 0; if (this.over) { this.state = 'after'; return this.out(i.region, 'after'); }
    return this.explore(i);
  }

  private enter(id: BossId, phase: number, now: number) { if (this.boss?.id === id) return; this.boss = { id, phase, seen: now, intro: -99, start: Infinity, jump: 0, dip: false }; this.state = 'boss'; this.pending = null; this.over = false; this.accents.drop(); }
  private fightBoss(i: ScoreInput, now: { id: BossId; phase: number }): ScoreState {
    this.enter(now.id, now.phase, i.now); const b = this.boss!; this.state = 'boss'; if (b.start === Infinity && i.now - b.seen > ENTRY.alone) b.start = 0;
    if (now.phase > b.phase) {
      b.phase = now.phase; b.jump = 0; b.dip = false; const name = `ak_boss_phase_${b.id}_${now.phase}`, one = SOUNDS[name]?.one;
      if (one && (i.ready?.(name) ?? false)) { this.accents.push('boss_phase', name, i.now, { on: 'now', from: i.now + 0.03 }); const a = this.accents.take(i.now, AHEAD); if (a?.kind === 'boss_phase') { this.taken = a; b.jump = a.at + one; b.dip = true; } }
    }
    return this.out(`boss_${b.id}`, 'boss', { section: Math.max(0, b.phase - 1), start: b.start, jump: b.jump, dip: b.dip, cut: true });
  }

  /** Stille, Erkunden, Spannung, Kampf, Tor */
  private explore(i: ScoreInput): ScoreState {
    const { now } = i, bar = i.bar ?? 0, mark = i.mark, dark = i.quest === 'dark';
    if (!/^(still|roam|tense|fight|high|gate)$/.test(this.state)) { this.state = 'roam'; this.since = -99; this.pending = null; this.at = 0; }
    if (i.danger < DOWN[0]) this.spent = false; const danger = this.spent ? 0 : i.danger, elite = (i.elite ?? Infinity) < ELITE;
    if (elite && i.eliteId && !this.met.has(i.eliteId)) { this.met.add(i.eliteId); this.accent('elite', now); }
    if (danger >= DOWN[0] || now - this.hit < 0.05) this.calmFrom = now; if (danger >= DOWN[1] || elite || now - this.wave < WAVE) this.lowFrom = now; if (((i.foe ?? Infinity) < NEAR && !this.spent) || i.guarded) this.near = now;
    const hot = danger >= UP[0] || now - this.hit < HIT, to = this.led(this.want(i, danger, hot, elite, i.foe !== undefined && i.foe > FAR), i);
    if (to === this.state) this.pending = null;
    else {
      /* Der Kampf wartet nie, und von der Stille vor das Tor ändert sich an der Musik nichts */ const up = to === 'fight' && !this.playing(), first = up || (to === 'gate' && this.state === 'still') ? now + LEAD : Math.max(now + LEAD, this.since + BARS * bar), unit: Unit = up ? 'beat' : to === 'high' || (to === 'roam' && this.state === 'still') ? 'bar' : this.playing() || to === 'gate' || to === 'tense' ? 'two' : this.hushed(now) ? 'bar' : 'eight';
      if (!this.pending || this.pending.to !== to || this.pending.at < now - 0.05) this.pending = { to, at: mark?.(unit, first - now) ?? first };
      if (this.pending.at - now <= AHEAD) this.commit(to, Math.max(now, this.pending.at));
    }
    const s = this.state, quiet = s === 'still' || s === 'gate'; return this.out(i.region!, s, { level: s === 'high' ? 2 : s === 'fight' ? 1 : 0, bed: quiet || (dark && s === 'roam') ? -Infinity : (QUEST_BED[i.quest ?? '']?.[s] ?? (s === 'tense' ? BED.tense : 0)), at: this.at });
  }
  /** Der Auftrag führt: Halten lässt zwischen den Wellen nicht los, die Dunkle Stunde kennt kein Stück zum Erkunden, nur den Ton vor dem Tor, und wer trägt oder um jemanden bangt, hat keine Ruhe. */
  private led(to: State, i: ScoreInput): State {
    if (i.hunted) return 'high'; const rest = to === 'roam' || to === 'still' || to === 'gate';
    switch (i.quest) { case 'press': return to === 'high' || this.waves >= LAST_WAVES ? 'high' : 'fight'; case 'dark': return rest ? 'gate' : to; case 'chase': return rest ? 'tense' : to; case 'calm': return to === 'still' && !this.hushed(i.now) ? 'roam' : to; default: return to; }
  }
  private playing() { return this.state === 'fight' || this.state === 'high'; }
  private hushed(now: number) { return now < this.hushTo; }
  private commit(to: State, at: number) {
    if (to === 'still') { if (this.hushed(at)) this.musicTo = Math.max(this.musicTo, this.hushTo + MUSIC[0] / 2); else { this.worldTo = at + this.pick(WORLD); this.musicTo = this.worldTo + this.pick(MUSIC); } }
    this.state = to; this.since = this.at = at; this.pending = null;
  }
  /** Zustand, den die Lage verlangt; wann er kommt, entscheidet das Raster. */
  private want(i: ScoreInput, danger: number, hot: boolean, elite: boolean, alone: boolean): State {
    const { now } = i, s = this.state, bar = i.bar ?? 0, held = now - this.since, high = danger >= UP[1] || now - this.wave < WAVE || (elite && hot);
    /* Aus der Stille beginnt keine Musik mehr, wenn Gegner in Hörweite sind: Der Kampf risse sie nach wenigen Tönen ab */ const rest = (): State => (this.hushed(now) ? 'still' : now - this.near < CALM ? 'tense' : i.gate ? 'gate' : s === 'still' && (now < this.worldTo || (i.foe ?? Infinity) < FAR) ? 'still' : now >= this.musicTo && !this.choosing ? 'still' : 'roam');
    if (this.spent && now - this.hit > HIT) return rest(); // eben geräumt
    if (alone) return i.foe === Infinity ? rest() : hot ? (high ? 'fight' : 'tense') : rest(); // nur der Partner kämpft: eine Stufe tiefer; ohne Gegner ist es vorbei
    if (s === 'high') { if (now - this.calmFrom > CALM) return rest(); return now - this.lowFrom > 0.5 && held >= (bar ? HIGH_BARS * bar : CALM) ? 'fight' : 'high'; }
    if (s === 'fight') return high && hot ? 'high' : now - this.calmFrom > CALM ? rest() : 'fight';
    return hot ? 'fight' : rest();
  }
}
