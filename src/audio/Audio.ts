import './standIns';
import type { AudioApi, GameSession, ScreenId, StirNote, UiSound } from '../contracts/app';
import type { BossId, ClassId, RegionId } from '../contracts/ids';
import type { SettingsSave } from '../contracts/meta';
import type { LevelMap, Actor, SimEvent, Tone } from '../contracts/sim';
import { questText } from '../data/chapters';
import { Regions } from '../sim/registry';
import { YIELD, type Accent } from './accents';
import { Bank, type Post } from './bank';
import { Combat } from './combat';
import { DeckBus } from './decks';
import { PRIO, type Cue, type Desk, type Part, type Scene } from './desk';
import { Lead, miniDown } from './lead';
import { Loops } from './loops';
import { MANIFEST, PIECES } from './manifest';
import { levelOf } from './mix';
import { Mixer } from './mixer';
import { WorldMood, eclipseShare } from './mood';
import { pulseOf, trimOf } from './music';
import { BEING } from './danger';
import { FilmSound } from './film';
import { gestureCues } from './gestures';
import { Hearing } from './occlusion';
import { BUDGET, Player } from './player';
import { Preloader, START, midsOf, planFor, waitsFor } from './preload';
import { Reverb } from './reverb';
import { RoomMap } from './rooms';
import { DEATH, Score } from './score';
import { Sensing } from './senses';
import { dbToGain } from './space';
import { Under } from './under';
import { prepareAddresses } from './address';
import { Utter, peopleFor, personOf } from './utter';
import { WorldPart } from './world';
import { FORGE, UI_NEXT, UI_SOUND, uiRate } from './worldCues';

/** s */ const STEADY = 0.01;
const BASE = `${import.meta.env?.BASE_URL ?? './'}audio/`;
/** Ruhestellung der Kamera, siehe Renderer.applySettings */ const BASE_YAW = Math.PI * 1.25;
/** Umgebungsschleifen überblenden sich selbst, weil el.loop bei MP3 eine kleine Lücke lässt. */ const AMBIENCE_BLEND = 2.5;
/** Ab hier gilt es als Kampf: Dann lädt nur noch, was er braucht, eins nach dem anderen */ const FIGHT = 0.12;
/** Der Weltgrund wird lauter, solange keine Musik spielt */ const ALONE = dbToGain(6);
/** So viele Klänge laden zugleich */ const LANES = 4;
/** Wer mitten in einen Kampf gerät (Neuladen, Beitritt), lädt so viele s weiter; sonst bliebe der ganze Kampf stumm. */ const THROWN = 8;
/** So oft je s werden Raum und Hall geprüft */ const LOOK = 0.25; /** … und in s, wer als Nächstes kommt */ const AHEAD = 0.5;

/** Klangausgabe: hält AudioContext, Mischpult und Speicher am Leben und verteilt Ereignisse an die Teile der Klangregie (desk.ts). */
class AudioEngine implements AudioApi {
  private ctx: AudioContext | null = null; private s: SettingsSave | null = null; private mixer!: Mixer;
  private bank!: Bank; private player!: Player; private loops!: Loops; private reverb!: Reverb; private utter!: Utter; private preload!: Preloader; private desk!: Desk;
  private parts: Part[] = [new Combat(), new WorldPart()]; private score = new Score(Math.random, (name) => this.bank?.duration(name) ?? 4); private sensing = new Sensing(); private under: Under | null = null; /** hörbare Stufe der Kampfmusik */ private level = 0; private mood = new WorldMood(); private rooms: RoomMap | null = null; private hearing = new Hearing(); private lead = new Lead();
  private decks: { music?: DeckBus; ambience?: DeckBus } = {}; private prevLevel = 0; /** Aufstieg wurde schon auf dem Ergebnisbild gefeiert */ private feted = false;
  /** zuletzt gesehene Sitzung */ private seen: GameSession | null = null; private screen: ScreenId = 'title'; /** wofür zuletzt vorgeladen wurde */ private kit: Actor['setup'] | string = null; private kits = 0; /** Lage, für die zuletzt geladen wurde */ private lot = ''; /** Die Sitzung begann mitten im Kampf */ private thrown = false; private calm = false; private age = 0; /** Der Boss fiel, Kontextzeit */ private fell = -99; /** gewähltes Ziel, solange die Basis noch steht */ private aim: RegionId | null = null;
  /** Kontext lief schon einmal */ private ran = false; private pulse = 0; private clock = -1; private looked = 0;
  private play = (c: Cue) => { this.player.play(c); };
  /** Sekunden bis zum nächsten Schlag oder Takt der Musik */ private beat = (bar?: boolean) => { const at = this.decks.music?.mark(bar ? 'bar' : 'beat', 0.02) ?? null; return at === null ? null : at - this.ctx!.currentTime; };
  /** kleiner Bildschirm mit Touch: weniger Plätze, kurzer Hall, Hochpass für den Lautsprecher */ private phone = false; /** Ausgabe über kleine Lautsprecher */ private speaker = false;
  /** Offenes Fenster und angehaltene Welt, von der Oberfläche gemeldet */ private dim: 'window' | 'pause' | null = null; private rests = false; private rested = false;
  /** yaw: aktueller Gierwinkel der Kamera für das Panorama; ohne Angabe gilt die gespeicherte Einstellung */
  constructor(private yaw?: () => number) {}

  /** In jeder Nutzergeste synchron aufrufen: legt den Kontext an, schaltet Audio-Elemente frei und setzt Unterbrochenes fort. */
  unlock() {
    if (!this.ctx) { const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return; asAmbient(); this.open(new C({ latencyHint: 'interactive' })); }
    if (document.hidden) return; this.wake();
    for (const k of ['music', 'ambience'] as const) { if (!this.decks[k] && Object.keys(MANIFEST[k]).length) this.decks[k] = new DeckBus(this.ctx!, k === 'music' ? this.mixer.music : this.mixer.bed, BASE, k === 'ambience' ? AMBIENCE_BLEND : 0); this.decks[k]?.arm(); }
  }
  private open(c: AudioContext) {
    this.ctx = c; this.phone = !!window.matchMedia?.('(pointer: coarse)').matches; this.mixer = new Mixer(c, c.destination); this.speaker = this.phone; this.mixer.setOutput(this.speaker); const yaw = () => this.yaw?.() ?? BASE_YAW + (this.s?.cameraYaw ?? 0);
    this.bank = new Bank(BASE, c); this.player = new Player(c, this.mixer, this.bank, yaw); this.loops = new Loops(c, this.mixer, this.bank, this.player.ear, yaw); this.player.small = this.loops.small = this.phone; this.loops.fetch = (n) => this.preload.ask(n);
    this.reverb = new Reverb(c, this.mixer, this.phone); this.utter = new Utter(c, this.mixer.voice, BASE, this.mixer.hall, this.player.ear, yaw); this.preload = new Preloader(this.bank, LANES); this.player.fetch = (n, vital) => this.preload.ask(n, vital); this.desk = { play: this.play, cry: (who, tone, at) => this.utter.call(personOf(who), tone, at, false, false, (this.seen?.state.mood?.danger ?? 0) >= FIGHT), loop: (id, l) => this.loops.want(id, l), ready: (n, take) => this.preload.soon(n, take), stop: (id, fade) => this.player.stop(id, fade), retime: (id, end) => this.player.retime(id, end), lift: (id, db) => this.player.lift(id, db), duck: this.mixer.duck };
    this.under = new Under(c, this.mixer.music, this.bank); this.player.blocked = this.loops.blocked = (at) => this.hearing.between(this.player.ear, at);
    if (this.s) this.applySettings(this.s); this.preload.want('start', () => START); this.preload.pump();
    const back = () => { if (document.hidden) return; this.wake(); this.eachDeck((d) => d.resume()); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return back(); c.suspend().catch(() => {}); this.eachDeck((d) => d.pause()); });
    window.addEventListener('pageshow', back); window.addEventListener('focus', back);
    c.addEventListener('statechange', () => { if (c.state !== 'running') return; this.ran = true; if (!document.hidden) this.eachDeck((d) => d.resume()); });
  }
  private eachDeck(fn: (d: DeckBus) => void) { for (const d of Object.values(this.decks)) fn(d); }
  /** iOS kennt neben 'suspended' auch 'interrupted' (Anruf, Siri); während der Unterbrechung lehnt resume() ab, darum wiederholt watch(). */
  private wake() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  /** Prüft regelmäßig, ob der Ton nach Anruf oder Gerätewechsel wieder läuft. Ein "laufender" Kontext mit stehender Uhr wird neu angestoßen. */
  private watch(dt: number) {
    if (!this.ran || document.hidden || (this.pulse += dt) < 1.5) return; this.pulse = 0; const c = this.ctx!, stuck = c.state === 'running' && c.currentTime === this.clock; this.clock = c.currentTime;
    if (stuck) c.suspend().then(() => { if (!document.hidden) this.wake(); }, () => {}); else { this.wake(); this.eachDeck((d) => d.retryDenied()); }
  }
  applySettings(s: SettingsSave) {
    this.s = s; if (!this.ctx) return; this.mixer.apply(s); this.player.budget = BUDGET[s.soundDensity ?? 'full'];
    const speaker = s.audioOutput ? s.audioOutput === 'speaker' : this.phone; if (speaker !== this.speaker) { this.speaker = speaker; this.mixer.setOutput(speaker); }
  }
  focus(dim: 'window' | 'pause' | null, rests: boolean) { this.dim = dim; this.rests = rests; }
  /** Tonspur für Filmszenen; sie greift auf Mischpult und Decks zu, sobald der Ton frei ist */ private tape: FilmSound | null = null;
  film() { return (this.tape ??= new FilmSound(() => (this.ctx ? { ctx: this.ctx, base: BASE, voice: this.mixer.voice, hall: this.mixer.hall, input: (b) => this.mixer.input(b), decks: this.decks } : null))); }
  lend(on: boolean) { this.eachDeck((d) => { d.lent = on; }); }
  /** Das Ziel steht fest, vielleicht noch bevor es losgeht: Sein erster Kampf lädt ab jetzt vor allem anderen. */
  prepare(region: RegionId) { this.aim = region === 'hub' ? null : region; }
  /** Diese Karte entsteht hinter dem Ladebild: Ihr Hall kann jetzt schon eingesetzt werden, danach hielte das ein Bild an. */
  surround(map: LevelMap) { if (!this.ctx || this.ctx.state !== 'running' || !map.rooms?.length || this.rooms?.map === map) return; this.beyond = new RoomMap(map); this.reverb.ahead(this.beyond); }
  /** Räume der Karte, die gerade entsteht */ private beyond: RoomMap | null = null;
  /** Fehlen dieser Welt noch Klänge für den ersten Kampf, und kommen sie voran? Ohne Ton, bei Fehlern und in der Basis: nein. */
  settling(g: GameSession): boolean { if (!this.ctx || this.ctx.state !== 'running' || g.state.spec.regionId === 'hub' || this.silent) return false; return g !== this.seen || !this.lot ? true : this.preload.missing > 0; }
  /** Stumm gestellt oder alle Kampfklänge auf null: Dann gibt es nichts, worauf man warten könnte. */
  private get silent() { const s = this.s; return !!s && (s.muted || s.volume.master <= 0 || s.volume.sfx <= 0); }
  /** Dekodierter Speicher je Posten in Byte (docs/SOUNDDESIGN.md, 9.1) */
  bytes(): Record<Post | 'hall' | 'voice' | 'music' | 'total', number> {
    const b = { ...(this.bank?.bytes() ?? ({} as Record<Post, number>)), hall: this.reverb?.bytes ?? 0, voice: this.utter?.bytes ?? 0, music: this.decks.music?.bytes ?? 0 }; return { ...b, total: Object.values(b).reduce((x, y) => x + y, 0) };
  }

  /** Sitzungswechsel erkennen; auch vor Ereignissen nötig, da diese im selben Bild vor update() eintreffen. */
  private sync(g: GameSession | null) {
    if (g === this.seen) return; this.seen = g; for (const p of this.parts) p.reset?.(); this.utter.reset(); this.mixer.duck.clear(); this.mood.reset(); this.score.reset(); this.lead.reset(); this.due = ''; this.loops.clear(); this.rooms = null; this.calm = this.thrown = false; this.age = 0; this.fell = -99; if (g && g.state.spec.regionId !== 'hub') this.aim = null; this.lot = '';
    const a = g?.state.actors.find((x) => x.id === g.localId); if (a) this.hear(a);
  }
  private hear(a: { x: number; z: number }) { this.player.ear.x = a.x; this.player.ear.z = a.z; }

  ui(n: UiSound, value?: number) {
    if (!this.ctx) return; if (n === 'levelup' && this.screen === 'result') this.feted = true;
    if (n === 'levelup' && this.screen === 'game' && this.seen && this.seen.state.spec.regionId !== 'hub') return; // im Lauf feiert die Musik den Aufstieg
    const [name, fallback] = UI_SOUND[n]; const f = FORGE[n]; this.play({ name, bus: 'ui', prio: PRIO.own, fallback, rate: value === undefined ? undefined : f ? 0.94 + 0.16 * value : uiRate(value), when: f?.when, len: f?.len }); if (f) for (const [then, when, db, rate = 1] of f.then) this.play({ name: then, bus: 'ui', prio: PRIO.own, when, db, rate: rate * (value === undefined ? 1 : uiRate(value)), limits: [] }); for (const next of UI_NEXT[n] ?? []) this.preload.soon(next);
  }
  /** Begrüßung im Gebäude: ein Laut, aber kein Gespräch, das Zurufe sperrt */
  greet(who: string, tone: Tone, text: string) { if (this.ctx) this.utter.greet(personOf(who), tone, text); }
  /** Gesten klingen an der Figur; im Film und in Menüs nicht. */
  stir(n: StirNote) {
    if (!this.ctx || this.screen !== 'game' || !this.seen || this.rests || this.tape?.on) return; const kind = BEING[n.who]; for (const c of gestureCues(n, this.player.ear, kind ? `fw_${kind}` : null)) this.play(c);
  }
  handle(e: SimEvent, g: GameSession) {
    if (!this.ctx) return; this.sync(g); const me = g.localId, mini = miniDown(e, g); this.lead.note(e);
    if (e.type === 'bossDown' || mini) { this.fell = this.ctx.currentTime; this.player.silence(DEATH.cut); if (this.utter.dialog === null) this.utter.stop(); } this.score.handle(e, g, this.ctx.currentTime); if (mini) this.score.miniDown(mini, this.ctx.currentTime);
    for (const p of this.parts) { p.handle?.(e, g, this.desk); if (mini) p.handle?.({ type: 'bossDown', bossId: mini }, g, this.desk); }
    if (e.type === 'dialog') { if (e.playerId === me) { const d = e.dialog; this.utter.say(personOf(d.who, d.speaker), d.tone ?? 'neutral', d.text, d.id); } }
    else if (e.type === 'dialogClose') { if (e.playerId === me) this.utter.close(e.id); }
    else if (e.type === 'runEnd') { this.utter.close(); }
    else if (e.type === 'room') { if (e.what === 'cleared') this.mood.cleared(); }
    else if (e.type === 'bark') {
      const a = g.state.actors.find((x) => x.id === e.actorId); if (a) this.utter.call(personOf(e.voice ?? a.boss?.id ?? a.defId, a.name), e.tone ?? 'neutral', a, !!a.boss, e.text.endsWith('JETZT!'), (g.state.mood?.danger ?? 0) >= FIGHT || !!g.state.run.bossId);
    }
  }
  private owed = 0;
  /** Auf schnellen Anzeigen nur jedes zweite Bild: 60-mal je Sekunde ist dem Ohr mehr als genug. Klänge zu Ereignissen gehen über `handle` und warten nicht. */
  update(g: GameSession | null, screen: ScreenId, dt: number) {
    if (!this.ctx || (dt > 0 && (this.owed += dt) < STEADY && screen === this.screen)) return; dt = Math.max(dt, this.owed); this.owed = 0; this.sync(g); this.watch(dt); this.screen = screen; const now = this.ctx.currentTime, s = g?.state, playing = !!(g && s && screen === 'game');
    if (this.tape?.on) { this.mixer.dusk(0); this.tape.background(dt); this.mixer.duck.hold('speech', this.tape.speaking); this.mixer.clear(this.tape.speaking, 0); this.fetch(null, false, dt); return; }
    if (this.tape) { this.mixer.duck.hold('speech', false); this.mixer.clear(false); } // mitten im Satz übersprungen: Die Mischung geht wieder auf
    if (screen === 'title') { this.prevLevel = 0; this.feted = false; } // nur über den Titel lässt sich der Charakter wechseln; Lauf -> Hub behält die Fanfare
    const me = playing ? s!.actors.find((x) => x.id === g!.localId) : undefined, boss = playing ? this.lead.pick(g!, me) : null;
    const danger = playing ? s!.mood?.danger ?? 0 : 0, eclipse = playing ? s!.mood?.eclipse ?? 0 : 0, hold = !!boss || danger >= FIGHT; this.mood.update(danger, !!boss, dt); if (playing) { this.calm ||= !hold; this.thrown = !this.calm && (this.age += dt) < THROWN; }
    if (me) { this.hear(me); if (this.prevLevel && me.level > this.prevLevel && !this.feted) this.score.levelUp(s!.spec.regionId, now); if (me.level !== this.prevLevel) this.feted = false; this.prevLevel = me.level; }
    if (playing || (g && screen === 'loading')) this.surroundings(g!, dt, hold);
    if (this.hearing.look(playing ? g!.map : null, playing ? s!.gates : undefined)) this.loops.refresh(); this.mixer.dusk(eclipseShare(eclipse));
    const scene: Scene | null = playing ? { g: g!, screen, me, boss, danger, eclipse, now, dt, room: this.rooms?.current ?? 'platz', roomIndex: this.rooms?.index ?? -1, mood: this.mood, phone: this.phone, speaker: this.speaker, beat: this.beat } : null;
    // Hält die Welt an, ruht der Kampf; sonst liefen seine Uhren gegen einen stehenden Zustand.
    const rest = !!scene && this.rests; if (rest && !this.rested) for (const p of this.parts) p.rest?.(this.desk); this.rested = rest;
    if (scene) for (const p of this.parts) if (!rest || !p.rest) p.update?.(scene, this.desk);
    this.mixer.duck.hold('window', playing && this.dim === 'window'); this.mixer.duck.hold('pause', playing && this.dim === 'pause');
    this.loops.update(danger >= 0.35 || !!boss, hold); this.player.catchUp(); if (s) this.player.follow(s.actors); this.fetch(scene, hold, dt); this.background(g, screen, me, boss, danger, hold, dt); this.mixer.duck.hold('utter', this.utter.active); this.mixer.crowd(hold && !boss ? this.player.density : 0, dt); this.utter.pump(hold || (!!s && s.spec.regionId !== 'hub' && this.preload.missing > 0)); // erst der erste Kampf
  }
  /** Raumklasse und Hall. Gerechnet und eingesetzt wird nur bei einer neuen Karte, im Kampf nie. */
  private surroundings(g: GameSession, dt: number, hold: boolean) {
    if ((this.looked += dt) < LOOK && this.rooms?.map === g.map) return; this.looked = 0; if (!g.map?.rooms?.length) return; if (this.rooms?.map !== g.map) { this.rooms = this.beyond?.map === g.map ? this.beyond : new RoomMap(g.map); this.beyond = null; }
    const a = this.player.ear; this.rooms.update(a.x, a.z); if (!hold) { void this.reverb.load(this.rooms); this.reverb.fit(this.rooms.current); } this.reverb.enter(this.rooms.current); this.reverb.tidy();
  }
  /** Hat sich etwas geändert, wonach geladen wird? Erst dann entsteht der Schlüssel: Das läuft in jedem Bild. */
  private moved(s: Scene | null): boolean {
    let heroes = 0; if (s) for (const x of s.g.state.actors) if (x.kind === 'player' || x.kind === 'companion') heroes++; const { last } = this, region = s?.g.state.spec.regionId ?? '', boss = s?.boss?.boss?.id ?? (s ? midsOf(s.g.state.actors)[0] ?? '' : ''), cleared = s?.g.state.run.cleared?.length ?? 0; /* wer sonst noch kommt, muss nicht in jedem Bild geprüft werden */ if (!s) this.due = ''; else if (s.now >= this.asked || s.now < this.asked - 1) { this.asked = s.now + AHEAD; this.due = waitsFor(s); }
    if (last.region === region && last.boss === boss && last.cleared === cleared && last.kits === this.kits && last.heroes === heroes && last.speaker === this.speaker && last.aim === this.aim && last.due === this.due && last.some === !!s && this.lot) return false;
    last.region = region; last.boss = boss; last.cleared = cleared; last.kits = this.kits; last.heroes = heroes; last.speaker = this.speaker; last.aim = this.aim; last.due = this.due; last.some = !!s; return true;
  }
  /** erwarteter Boss und auftragseigene Gegner, für die geladen wird; nächste Prüfung, Kontextzeit */ private due = ''; private asked = 0;
  private last: { some: boolean; due: string; region: string; boss: string; cleared: number; kits: number; heroes: number; speaker: boolean; aim: RegionId | null } = { aim: null, some: false, due: '', region: '', boss: '', cleared: 0, kits: 0, heroes: 0, speaker: false };
  /** Klänge der neuen Lage im Hintergrund holen, alte freigeben. */
  private fetch(s: Scene | null, hold: boolean, dt: number) {
    const a = s?.me, region = s?.g.state.spec.regionId, kit = a?.setup ?? a?.defId ?? null; if (kit !== this.kit) { this.kit = kit; this.kits++; } if (a?.kind === 'player') this.bank.own = a.defId as ClassId; const held = (this.bank.held = hold && !this.thrown);
    if ((s && this.ctx!.currentTime - this.fell < DEATH.silence) || !this.moved(s)) { /* Der Boss fällt: Sein Paket bleibt, bis er verklungen ist */ if (this.ctx!.state === 'running') this.preload.pump(dt, held); return; }
    const key = s ? `${region}/${s.boss?.boss?.id ?? ''}/${s.g.state.run.cleared?.length ?? 0}/${this.kits}/${s.g.state.actors.reduce((n, x) => n + +(x.kind === 'player' || x.kind === 'companion'), 0)}/${+this.speaker}/${+!!s.g.state.run.bossDown}/${this.aim ?? ''}/${midsOf(s.g.state.actors).join('+')}/${this.due}` : 'start';
    if (key !== this.lot) {
      this.lot = key; const p = s ? planFor(s, this.parts.map((x) => x.wants?.(s) ?? []), this.aim, this.speaker) : { names: START, later: [], first: [] };
      if (s) this.bank.want(p.names, p.later); /* Ergebnis und Titel behalten, was da ist */ this.preload.want(key, () => p.names, () => p.later, () => p.first);
      if (s) this.utter.want(peopleFor(s.g.state.spec.regionId, s.g.state.actors.filter((x) => x.kind === 'companion').map((x): string => x.defId).concat(questText(s.g.state.run.quest?.id ?? '')?.mark?.npc ?? []), Regions.find(s.g.state.spec.regionId)?.boss ?? null, s.g.reach));
    }
    if (this.ctx!.state === 'running') this.preload.pump(dt, held);
  }
  /** Musik und Weltgrund */
  private background(g: GameSession | null, screen: ScreenId, me: Actor | undefined, boss: Actor | null, danger: number, hold: boolean, dt: number) {
    const s = g?.state, now = this.ctx!.currentTime, region = s && screen === 'game' ? s.spec.regionId : null, { music, ambience } = this.decks, { score } = this, room = this.rooms?.room, piece = region ? PIECES[region] : undefined;
    const want = score.update({
      screen, region, phase: s?.run.phase ?? null, boss: boss && (boss.boss || s?.run.quest?.kind !== 'hunt') ? { id: boss.boss?.id ?? (boss.defId as BossId), phase: boss.boss?.phase ?? 1 } : null, /* gejagt, aber ohne eigenes Stück */ hunted: !!boss && !boss.boss && s?.run.quest?.kind === 'hunt', danger, now, ended: !!music?.ended,
      ...(region ? this.sensing.read(g!, me, room) : undefined), secrets: s?.run.secrets, mark: music?.mark, bar: music?.barTime, once: piece?.loops[0] ? piece.loops[0][1] / 48000 : undefined, ready: this.bankHas,
    });
    for (const n of score.accents.names) if (MANIFEST.sfx[n] && !this.bank.has(n)) this.preload.ask(n); // bis zu seinem Schlag ist er dekodiert
    this.player.key = score.key; const next = score.take(now, music?.mark, undefined, this.bankHas); if (next) this.accent(next, now);
    let file = MANIFEST.music[want.piece]; if (boss && music && !music.usable(file)) file = MANIFEST.music.boss;
    // Der Pegel folgt der Schicht erst, wenn sie einsetzt
    if (now >= want.at) this.level = want.level; music?.want(file, !/^(victory|defeat)$/.test(want.piece), dbToGain(trimOf(want.piece, this.level, want.section)), dt, want, want.cut ? 3 / DEATH.cut : undefined); music?.voice(want);
    this.under?.want(want.state === 'tense' ? pulseOf(region!) : want.state === 'gate' ? `ak_ton_${score.key}` : '', want.state === 'tense' ? this.two : null, hold); this.mixer.duck.hold('choice', score.choosing);
    const bed = region ? `bed_${region}` : '', quiet = !want.piece || want.bed === -Infinity; ambience?.want(region ? MANIFEST.ambience[region] : undefined, true, (bed ? dbToGain(levelOf(bed)) : 1) * Math.max(this.mood.level.bed, boss ? 0 : 0.05) * dbToGain(this.mood.bedDb) * (quiet ? ALONE : 1), dt);
  }
  private bankHas = (name: string) => this.bank.has(name);
  private two = (lead: number) => { const at = this.decks.music?.mark('two', lead) ?? null; return at === null ? null : at - this.ctx!.currentTime; };
  /** Musikalischer Akzent zu seiner Zeit; der verdrängte weicht genau dann. */
  private accent(a: Accent, now: number) {
    if (a.cut) this.player.stop('accent', Math.max(YIELD, a.at - now)); const when = Math.max(0, a.at - now); this.play({ name: a.name, bus: 'score', prio: PRIO.key, id: 'accent', when, limits: [], fallback: a.kind === 'aufstieg' ? 'ui_talent' : undefined }); this.mixer.duck.trigger('accent', this.bank.duration(a.name) ?? 2, when);
  }
}
/** iPhone (ab iOS 16.4): Das Spiel ist Umgebungston. Der Stummschalter bringt es zum Schweigen, und fremde Musik läuft weiter. Vor dem Kontext setzen, sonst entscheidet Safari je nach laufendem Element. */
function asAmbient() { const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (session) try { session.type = 'ambient'; } catch { /* nur eine Bitte an den Browser */ } }
export const createAudio = (yaw?: () => number): AudioApi & { bytes(): Record<string, number> } => { prepareAddresses(); return new AudioEngine(yaw); };
