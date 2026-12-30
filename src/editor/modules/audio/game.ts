import '../../../audio/standIns';
import { PRIO, type BusName, type Cue } from '../../../audio/desk';
import { DUCKS, type DuckName } from '../../../audio/ducking';
import { MANIFEST, PIECES, SOUNDS } from '../../../audio/manifest';
import { infoOf, levelOf, limitsOf } from '../../../audio/mix';
import { trimOf } from '../../../audio/music';
import { BUDGET } from '../../../audio/player';
import { ROOMS, renderRoom } from '../../../audio/reverb';
import type { RoomClass } from '../../../audio/rooms';
import type { ScoreInput, ScoreState } from '../../../audio/score';
import { FAR_RANGE, RANGE, dbToGain, distanceGain } from '../../../audio/space';
import { GROUP_OF, SLOTS } from '../../../audio/voices';
import { addressOf } from '../../../audio/address';
import { FILM_FILES } from '../../../audio/film';
import { SOUND_BUSES, type SoundBus } from '../../../pack/shape/sounds';
import { type DeckSide, type LoopRun, type Voice, gripOf, lead } from '../../../pack/view/sound/engine';
import type { SimEvent } from '../../../contracts/sim';
import type { Kit } from '../../game/kit';
import { picture } from './game/picture';

export type SoundKind = 'effect' | 'loop' | 'accent' | 'bed' | 'music' | 'voice' | 'film';
export interface SoundItem { id: string; kind: SoundKind; /** kern, klasse:guardian, boss:ash_tyrant … */ pack: string; /** Pfade unter public/audio */ files: string[]; /** Zielpegel, dB */ level: number; lufs: number[]; tone: boolean; loops: [number, number][] }
export interface Heard { key: string; id: string; bus: SoundBus; kind: 'once' | 'loop' | 'music' | 'voice'; at: { x: number; z: number } | null; /** m */ dist: number; /** Lautstärke am Ohr, linear */ loud: number; range: number; /** Sekunden seit Beginn */ age: number; /** ausgewählt, klingt aber gerade nicht */ silent?: boolean; note?: string }
export interface Logged { nr: number; /** s, Uhr des Tons */ at: number; id: string; bus: SoundBus; cause: string; dist: number | null; db: number; /** null = erklungen, sonst der Grund */ why: string | null }
export interface MusicState { piece: string; state: string; level: number; section: number; danger: number; file: string; layered: boolean; stems: [bed: number, drums: number, brass: number]; bar: number | null; accents: string[]; /** s im Stück */ at: number | null }
export interface MusicForce { state?: 'still' | 'roam' | 'tense' | 'fight' | 'high' | 'gate' | 'boss'; piece?: string; /** Bossphase ab 0 */ section?: number; /** Gefahr 0..1 statt der echten */ danger?: number; layers?: [bed: boolean, drums: boolean, brass: boolean] }
export interface Meters { bus: Partial<Record<SoundBus | 'master', [rms: number, peak: number]>>; /** Absenkung je Bus, dB */ duck: Partial<Record<SoundBus, number>>; /** Zurücknahme der drei Verdichter, dB */ squeeze: [number, number, number] }
export interface Preview { id: string; /** 0..1 */ at: number; dur: number; loop: boolean }
export type AudioPart = ReturnType<typeof create>;

const SUB: Record<string, string> = { danger: 'Gefahrenzeichen', hits: 'Treffer', kits: 'Fähigkeit', self: 'Eigene Lage', foes: 'Gegner', shots: 'Geschosse', zones: 'Flächen', boss: 'Boss', mids: 'Zwischengegner', feet: 'Schritte', scatter: 'Umgebung (Zufall)', sources: 'Klangquelle der Karte', hub: 'Zuflucht', cats: 'Kuschel und Gizmo', finds: 'Beute', quests: 'Auftrag', guests: 'Gäste', rowing: 'Boot' };
const EVENT: Partial<Record<SimEvent['type'], string>> = { hit: 'Treffer', heal: 'Heilung', miss: 'Verfehlt', parry: 'Parade', cast: 'Fähigkeit', dodge: 'Ausweichen', step: 'Schritt', status: 'Zustand', stagger: 'Taumeln', death: 'Tod', downed: 'Gefallen', revived: 'Aufgerichtet', spawn: 'Erscheinen', fx: 'Effekt', synergy: 'Zusammenspiel', bossIntro: 'Auftritt des Bosses', bossPhase: 'Bossphase', bossDown: 'Boss besiegt', midboss: 'Zwischengegner', bark: 'Zuruf', pickup: 'Aufgesammelt', boon: 'Segen', dialog: 'Gespräch', dialogClose: 'Gespräch zu Ende', interact: 'Benutzt', gate: 'Tor', room: 'Raum', toast: 'Hinweis', denied: 'Nicht möglich', runEnd: 'Lauf zu Ende', ping: 'Zeichen' };
const LOG = 600, REMEMBER = 0.25;

/** Spielteil des Audio-Fensters: hört und steuert die echte Klangausgabe (`src/audio`). Ohne geöffnetes Fenster rechnet nur das Protokoll mit. */
function create(kit: Kit) {
  const grip = gripOf(kit.audio), { e } = grip, ctx = () => e.ctx, open = () => !!ctx() && grip.wired;
  // ---- Auslöser: Wer gerade arbeitet, ist der Grund für jeden Auftrag, der dabei entsteht
  let cause = '', nr = 0; const log: Logged[] = [], cues = new WeakMap<object, Cue>(), recent = new Map<string, { text: string; at: number }>(), lastBus = new Map<string, SoundBus>(), plays = new Map<string, number>(), top = new Map<string, number>();
  const during = <T>(what: string, fn: () => T): T => { const was = cause; cause = was && what !== was ? `${was} › ${what}` : what; try { return fn(); } finally { cause = was; } };
  const name = (id: number | undefined) => (id === undefined ? '' : kit.world?.state.actors.find((a) => a.id === id)?.name ?? '');
  const tell = (v: SimEvent): string => { const o = v as unknown as Record<string, unknown>, n = (k: string) => name(o[k] as number | undefined), who = v.type === 'hit' || v.type === 'parry' ? `${n('srcId')} → ${n('dstId')}` : v.type === 'heal' ? n('dstId') : n('actorId') || n('playerId'), what = (o.ability ?? o.fx ?? o.what ?? o.status ?? o.name ?? o.bossId ?? (typeof o.kind === 'string' ? o.kind : '')) as string; return [EVENT[v.type] ?? v.type, what, who].filter((x) => x && x !== ' → ').join(' · '); };
  const note = (id: string, bus: SoundBus, dist: number | null, loud: number, why: string | null, from = cause || 'Spiel') => { log.push({ nr: ++nr, at: ctx()?.currentTime ?? 0, id, bus, cause: from, dist, db: loud > 0 ? 20 * Math.log10(loud) : -120, why }); if (log.length > LOG) log.splice(0, log.length - LOG); if (!why) { lastBus.set(id, bus); plays.set(id, (plays.get(id) ?? 0) + 1); top.set(id, Math.max(top.get(id) ?? 0, loud)); } };
  const wrap = (o: Record<string, unknown>, key: string, what: (a: unknown[]) => string) => { const fn = o[key]; if (typeof fn === 'function') o[key] = (...a: unknown[]) => during(what(a), () => (fn as (...x: unknown[]) => unknown).apply(o, a)); };
  { const handle = e.handle, update = e.update, ui = e.ui, stir = e.stir; e.handle = (v, g) => { const s = v as SimEvent, text = tell(s); recent.set(s.type, { text, at: ctx()?.currentTime ?? 0 }); during(text, () => handle.call(e, v, g)); }; e.update = (g, s, dt) => { during('', () => update.call(e, g, s, dt)); tick(); }; e.ui = (n, v) => during(`Oberfläche · ${n}`, () => ui.call(e, n, v)); e.stir = (n) => during(`Geste · ${n.what ?? n.who ?? ''}`, () => stir.call(e, n)); wrap(e as unknown as Record<string, unknown>, 'background', () => 'Musik'); }
  for (const p of e.parts as unknown as Record<string, unknown>[]) for (const [k, label] of Object.entries(SUB)) { const sub = p[k] as Record<string, unknown> | undefined; if (!sub || typeof sub !== 'object') continue; const from = () => { const h = k === 'hits' ? recent.get('hit') : null; return h && (ctx()?.currentTime ?? 0) - h.at < REMEMBER ? h.text : label; }; for (const m of ['update', 'flush']) wrap(sub, m, from); }

  /** Warum erklang es nicht? Dieselben Prüfungen wie im Player, ohne etwas zu verändern */
  const why = (c: Cue): string => {
    const p = e.player, now = ctx()!.currentTime; if (ctx()!.state !== 'running') return 'Ton angehalten'; const d = c.at ? Math.hypot(c.at.x - p.ear.x, c.at.z - p.ear.z) : 0, range = c.range ?? (c.far ? FAR_RANGE : RANGE); if (c.at && !c.level && distanceGain(d, range) < 0.01) return `zu weit weg (${Math.round(d)} von ${Math.round(range)} m)`;
    if (!MANIFEST.sfx[c.name]?.length) return 'keine Datei'; if (!e.bank.has(c.name)) return e.bank.failed(MANIFEST.sfx[c.name]![0]!) ? 'Datei ließ sich nicht laden' : 'lädt noch'; if (c.prio < PRIO.key && (c.bus === 'foe' || c.bus === 'ally') && p.crowded(now, c.prio)) return 'zu viele Klänge zugleich';
    const g = c.slot ?? GROUP_OF[c.bus], used = p.voices.filter((v) => v.group === g).length; if (used >= SLOTS[g as keyof typeof SLOTS]) return `alle ${used} Plätze belegt`; if (grip.hush.has(c.name)) return 'von dir stummgeschaltet'; const l = c.limits ?? limitsOf(c.name); return l.length ? 'eben erst erklungen (Mindestabstand)' : 'verdrängt';
  };
  grip.heard = (c, v) => { if (v) cues.set(v, c); note(c.name, c.bus, c.at ? Math.hypot(c.at.x - e.player.ear.x, c.at.z - e.player.ear.z) : null, v?.vol ?? 0, v ? null : why(c)); };

  // ---- Ab dem ersten Ton: Schleifen, Laute, Musik, Hall
  let state: (ScoreState & { danger: number }) | null = null, force: MusicForce = {}, wasForced = false, hall: RoomClass | null = null, room: RoomClass | null = null, decked: DeckSide | null = null, played = '';
  grip.whenOpen(() => {
    const l = e.loops, start = l.start; l.start = (r, hold) => { const had = !!r.live; start.call(l, r, hold); if (!had && r.live) during(cause || 'Dauerquelle', () => note(r.cue.name, r.cue.bus, r.cue.at ? distOf(r) : null, r.loud, null)); };
    const u = e.utter, begin = u.start; u.start = async (w) => { const before = u.playing, from = cause; await begin.call(u, w); if (u.playing && u.playing !== before) note(`laut/${w.person}/${w.tone}`, 'voice', w.at ? w.dist : null, u.playing.gain.gain.value, null, from || 'Gespräch'); };
    const s = e.score as unknown as { update(i: ScoreInput): ScoreState }, real = s.update; s.update = (i) => { const danger = force.danger ?? i.danger, r = real.call(s, danger === i.danger ? i : { ...i, danger, ...(danger > 0.2 ? { foe: 5 } : {}) }); /* Von Hand gewählte Lagen spielen das festgelegte Stück, ein von Hand gewähltes Stück gilt selbst */ const by = forced(grip.plain ?? r, i); state = { ...(force.piece ? by : force.state ? lead(grip.music, by, i) : r), danger }; return state; };
    const rv = e.reverb, enter = rv.enter; rv.enter = (r) => { room = r; enter.call(rv, hall ?? r); }; const load = rv.load; /* neu gerechnete Räume der Karte werfen den gewählten Hall hinaus: wieder einsetzen */ rv.load = async (m) => { const was = rv.map; await load.call(rv, m); if (was !== rv.map && hall && !rv.halls.some((h) => h.room === hall)) await enterHall(hall); };
  });
  const forced = (r: ScoreState, i: ScoreInput): ScoreState => {
    const { state: st } = force; if (!st && !force.piece) return r; const boss = st === 'boss', piece = force.piece ?? (boss ? (r.piece.startsWith('boss_') ? r.piece : 'boss_hollow_stag') : r.piece.startsWith('boss_') || !PIECES[r.piece] ? i.region ?? 'woods' : r.piece), quiet = st === 'still' || st === 'gate';
    return { ...r, piece, state: st === 'tense' && !i.region ? 'roam' : st ?? (piece.startsWith('boss_') ? 'boss' : r.state), section: force.section ?? (boss ? r.section : 0), level: st === 'high' ? 2 : st === 'fight' ? 1 : st ? 0 : r.level, bed: quiet ? -Infinity : st === 'tense' ? -3 : 0, at: 0, start: 0, jump: 0, dip: false, cut: false };
  };
  const distOf = (r: LoopRun) => (r.cue.at ? Math.hypot(r.cue.at.x - e.player.ear.x, r.cue.at.z - e.player.ear.z) : 0);
  /** Einzelne Schichten der Gebietsmusik: übersteuert die Regler, die sonst der Zustand stellt */
  const layers = (side: DeckSide) => { const voice = side.voice; side.voice = (v) => { if (!force.layers) { if (wasForced && side.current) side.current.set = ''; wasForced = false; voice.call(side, v); return; } const d = side.current, t = ctx()!.currentTime; if (!d?.bed) return; wasForced = true; const [bed, ...up] = force.layers, put = (g: GainNode, on: boolean) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(on ? 1 : 0, t, 0.08); }; put(d.bed.gain, bed); d.stems.forEach((g, i) => put(g, up[i]!)); }; };
  function tick() { const m = e.decks.music; if (m && m !== decked) { decked = m; layers(m); } const file = m?.current?.file ?? ''; if (file !== played) { played = file; if (file) during('Musik', () => note(musicId(file), 'music', null, m!.current!.trim, null)); } if (looks.on) looks.draw(heard()); }
  const musicId = (file: string) => { const want = state?.piece; return `musik/${want && MANIFEST.music[want] === file ? want : Object.entries(MANIFEST.music).find(([, f]) => f === file)?.[0] ?? file}`; };

  // ---- Was gerade klingt
  const keys = new WeakMap<object, string>(); let made = 0; const keyOf = (o: object) => { let k = keys.get(o); if (!k) keys.set(o, (k = `k${++made}`)); return k; };
  const place = (v: Voice, c?: Cue) => { const a = c?.follow !== undefined ? kit.world?.state.actors.find((x) => x.id === c.follow) : undefined; return a ? { x: a.x, z: a.z } : c?.at ? { x: c.at.x, z: c.at.z } : null; };
  function heard(): Heard[] {
    if (!open()) return []; const now = ctx()!.currentTime, out: Heard[] = [];
    for (const v of e.player.voices) { const c = cues.get(v); out.push({ key: keyOf(v), id: v.name, bus: c?.bus ?? 'world', kind: 'once', at: place(v, c), dist: v.dist, loud: v.start > now ? 0 : v.vol, range: v.range, age: now - v.start }); }
    for (const l of e.loops.all.values()) out.push({ key: `s:${l.id}`, id: l.cue.name, bus: l.cue.bus, kind: 'loop', at: l.cue.at ? { x: l.cue.at.x, z: l.cue.at.z } : null, dist: distOf(l), loud: l.live?.gain.gain.value ?? 0, range: l.cue.range ?? RANGE, age: 0, ...(l.live ? {} : { silent: true }), ...(l.wall ? { note: `hinter ${l.wall.toFixed(1)} m Wand` } : {}) });
    for (const side of ['music', 'ambience'] as const) for (const d of e.decks[side]?.decks ?? []) if (d.file) out.push({ key: keyOf(d), id: side === 'music' ? musicId(d.file) : grip.voiceOf.get(d.file) ?? d.file, bus: side === 'music' ? 'music' : 'air', kind: 'music', at: null, dist: 0, loud: d.gain.gain.value, range: 0, age: 0 });
    const u = e.utter.playing; if (u) out.push({ key: keyOf(u), id: [...log].reverse().find((x) => x.bus === 'voice')?.id ?? 'laut', bus: 'voice', kind: 'voice', at: null, dist: 0, loud: u.gain.gain.value, range: 0, age: now - u.at }); return out;
  }
  const looks = picture(kit, () => e.player.ear);

  // ---- Pegel
  let probes: { node: AnalyserNode; from: AudioNode; key: SoundBus | 'master'; buf: Float32Array<ArrayBuffer> }[] = []; const master = () => (e.mixer.sliders as unknown as { master: GainNode }).master;
  const metering = (on: boolean) => { if (!open() || on === probes.length > 0) return; if (!on) { for (const p of probes) p.from.disconnect(p.node); probes = []; return; } for (const key of [...SOUND_BUSES, 'master'] as const) { const from = key === 'master' ? master() : grip.faders[key], node = ctx()!.createAnalyser(); node.fftSize = 2048; from.connect(node); probes.push({ node, from, key, buf: new Float32Array(2048) }); } };
  const meters = (): Meters => { const bus: Meters['bus'] = {}, duck: Meters['duck'] = {}; for (const p of probes) { p.node.getFloatTimeDomainData(p.buf); let s = 0, m = 0; for (const x of p.buf) { s += x * x; if (Math.abs(x) > m) m = Math.abs(x); } bus[p.key] = [Math.sqrt(s / p.buf.length), m]; } if (open()) for (const b of ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'hall', 'music'] as const) duck[b] = e.mixer.duck.level(b); duck.air = duck.world; const g = grip.squeezers.map((s) => s.reduction); return { bus, duck, squeeze: [g[0] ?? 0, g[1] ?? 0, g[2] ?? 0] }; };

  // ---- Anhören: dieselbe Datei, derselbe Pegel, derselbe Bus wie im Spiel, aber unabhängig von der Lage
  const sounds = new Map<string, Promise<AudioBuffer>>(); let live: { id: string; src: AudioBufferSourceNode; gain: GainNode; since: number; from: number; dur: number; rate: number; loop: boolean; range: [number, number] } | null = null, job = 0;
  const load = (file: string) => { let p = sounds.get(file); if (!p) { if (sounds.size > 60) sounds.delete(sounds.keys().next().value!); sounds.set(file, (p = fetch(addressOf(`${import.meta.env.BASE_URL}audio/`, file)).then((r) => { if (!r.ok) throw new Error(`Die Datei ${file} fehlt.`); return r.arrayBuffer(); }).then((b) => ctx()!.decodeAudioData(b)))); p.catch(() => sounds.delete(file)); } return p; };
  const filesOf = (id: string): string[] => { const [k, a, b] = id.split('/') as [string, string?, string?]; return k === 'musik' ? (PIECES[a!]?.files.length ? [MANIFEST.music[a!]!, ...PIECES[a!]!.files.slice(1)] : []) : k === 'laut' ? ((MANIFEST.voice[a!] as Record<string, string[]> | undefined)?.[b!] ?? []) : k === 'film' ? [`film/${a}.mp3`] : id.startsWith('bed_') ? [MANIFEST.ambience[id.slice(4)]!].filter(Boolean) : MANIFEST.sfx[id] ?? []; };
  const gainOf = (id: string, take: number): number => { const [k, a] = id.split('/') as [string, string?], t = grip.edits.get(id)?.db ?? 0; if (k === 'musik') return dbToGain(trimOf(a!, 0, 0)); if (k === 'laut' || k === 'film') return dbToGain(t - 1 + (grip.even.get(filesOf(id)[take] ?? '') ?? 0)) * Math.SQRT1_2; return dbToGain(levelOf(id, take)); };
  const stop = (fade = 0.03) => { job++; if (!live) return; const l = live, t = ctx()!.currentTime; live = null; l.gain.gain.setTargetAtTime(0, t, fade / 3); l.src.stop(t + fade * 2); };
  /** `raw`: die Datei selbst, ohne Einstellungen. `file`: eine bestimmte Datei statt einer Fassung */
  const play = async (id: string, o: { take?: number; loop?: boolean; from?: number; raw?: boolean; file?: string } = {}): Promise<number> => {
    unlock(); stop(); const mine = job, files = filesOf(id), take = o.take ?? Math.floor(Math.random() * files.length), file = o.file ?? files[take]; if (!file) throw new Error('Dieser Klang hat keine Datei.'); const c = ctx(); if (!c) throw new Error('Der Browser gibt noch keinen Ton frei. Klicke einmal in den Editor.'); if (c.state !== 'running') await c.resume().catch(() => {}); const b = await load(file); if (mine !== job) return b.duration;
    const t = grip.edits.get(id), pitch = o.raw ? 0 : (t?.pitch ?? 0) + (Math.random() * 2 - 1) * (t?.sway?.pitch ?? 0), kind = id.split('/')[0], src = c.createBufferSource(), gain = c.createGain(), loop = !!o.loop, range = (kind === 'musik' ? PIECES[id.slice(6)]?.loops[0]?.map((x) => x / 48000) : infoOf(id).loop?.[take]) as [number, number] | undefined;
    src.buffer = b; src.loop = loop; const span: [number, number] = range && range[1] <= b.duration + 0.05 ? [range[0], Math.min(b.duration, range[1])] : [0, b.duration]; if (loop) { src.loopStart = span[0]; src.loopEnd = span[1]; } src.playbackRate.value = 2 ** (pitch / 12); gain.gain.value = (o.raw ? dbToGain(-6) : gainOf(id, take) * dbToGain((Math.random() * 2 - 1) * (t?.sway?.db ?? 0))) * (b.numberOfChannels < 2 && kind !== 'laut' && kind !== 'film' ? Math.SQRT1_2 : 1);
    const bus = busOf(id), to = o.raw ? grip.faders.ui : bus === 'music' ? e.mixer.music : bus === 'voice' ? e.mixer.voice : e.mixer.inputs[bus as BusName]; src.connect(gain).connect(to); const from = Math.min(b.duration - 0.01, Math.max(0, o.from ?? 0)); src.start(0, from); const l = (live = { id, src, gain, since: c.currentTime, from, dur: b.duration, rate: src.playbackRate.value, loop, range: span }); src.onended = () => { gain.disconnect(); if (live === l) live = null; }; return b.duration;
  };
  /** Bus eines Klangs: eingestellt, sonst der, auf dem er zuletzt erklang, sonst nach Art */
  const busOf = (id: string): SoundBus => { const [k] = id.split('/'); return k === 'musik' ? 'music' : k === 'laut' || k === 'film' ? 'voice' : grip.edits.get(id)?.bus ?? lastBus.get(id) ?? (id.startsWith('bed_') || /^(em_|sc_|sig_|wx_|far_)/.test(id) ? 'air' : id.startsWith('ui_') ? 'ui' : id.startsWith('ak_') ? 'score' : id.startsWith('dg_') ? 'danger' : /^(boss|bosskern)/.test(infoOf(id).pack) ? 'boss' : infoOf(id).pack.startsWith('fam') ? 'foe' : infoOf(id).pack.startsWith('klasse') ? 'own' : 'world'); };
  const preview = (): Preview | null => { if (!live) return null; const t = (ctx()!.currentTime - live.since) * live.rate + live.from, [a, b] = live.range, at = live.loop && t > b ? a + ((t - a) % (b - a)) : t; return { id: live.id, at: Math.min(1, at / live.dur), dur: live.dur, loop: live.loop }; };
  function unlock() { e.unlock(); }

  // ---- Prüfungen
  /** Klang im laufenden Spiel an einer Stelle auslösen, durch alle Regeln der Ausgabe */
  const fire = async (id: string, at: { x: number; z: number } | null): Promise<string | null> => { unlock(); if (!open()) throw new Error('Der Ton ist noch nicht frei.'); if (!MANIFEST.sfx[id]) throw new Error('Nur Klänge lassen sich im Bild auslösen.'); await e.bank.load(id, undefined, true); let out: string | null = null; during('Editor', () => { const c: Cue = { name: id, bus: busOf(id) as BusName, prio: PRIO.key, limits: [], ...(at ? { at } : {}) }; if (!e.player.play(c)) out = log.at(-1)?.why ?? why(c); }); return out; };
  const duck = (row: string, hold = 1.5) => { unlock(); if (!open()) throw new Error('Der Ton ist noch nicht frei.'); e.mixer.duck.trigger(row as DuckName, hold); };
  const enterHall = async (r: RoomClass | null): Promise<void> => {
    unlock(); if (!open()) throw new Error('Der Ton ist noch nicht frei.'); hall = r; const rv = e.reverb, go = r ?? room; if (!go) return; if (!rv.halls.some((h) => h.room === go) && !rv.done.some((h) => h.room === go)) { const mono = (rv as unknown as { mono: boolean }).mono; rv.done.push({ room: go, buffer: await renderRoom(go, ctx()!.sampleRate, mono) }); } while (rv.done.length) rv.fit(go); rv.enter(room ?? go);
  };
  /** Kurzer trockener Schlag nur in den Hall: So hört man den Raum selbst. */
  const clap = () => { if (!open()) return; const c = ctx()!, b = c.createBuffer(1, Math.round(c.sampleRate * 0.012), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-5 * i) / d.length); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 1.2; s.buffer = b; s.connect(g).connect(e.mixer.hall); g.connect(grip.faders.ui); s.start(); s.onended = () => g.disconnect(); };
  /** Schläge und Ruhe der Musik */
  const music = (): MusicState | null => { if (!state) return null; const m = e.decks.music, d = m?.current ?? null, pos = d?.track ? d.track.position(ctx()!.currentTime) : null; return { piece: state.piece, state: state.state, level: state.level, section: state.section, danger: state.danger, file: d?.file ?? '', layered: !!m?.layered, stems: [d?.bed?.gain.gain.value ?? (d ? 1 : 0), d?.stems[0]?.gain.value ?? 0, d?.stems[1]?.gain.value ?? 0], bar: m?.barTime ?? null, accents: [...e.score.accents.names], at: pos !== null ? pos / 48000 : d && !d.track ? d.el.currentTime : null }; };
  const list = (): SoundItem[] => {
    const out: SoundItem[] = []; for (const [id, s] of Object.entries(SOUNDS)) { const kind: SoundKind = id.startsWith('bed_') ? 'bed' : id.startsWith('ak_') ? 'accent' : s.loop ? 'loop' : 'effect'; out.push({ id, kind, pack: s.pack, files: filesOf(id), level: s.level, lufs: s.lufs, tone: !!s.tone, loops: s.loop ?? [] }); }
    for (const [n, p] of Object.entries(PIECES)) out.push({ id: `musik/${n}`, kind: 'music', pack: 'musik', files: filesOf(`musik/${n}`), level: trimOf(n), lufs: p.lufs, tone: false, loops: p.loops.map(([a, b]) => [a / 48000, b / 48000]) });
    for (const [who, tones] of Object.entries(MANIFEST.voice)) for (const [t, files] of Object.entries(tones)) out.push({ id: `laut/${who}/${t}`, kind: 'voice', pack: `laut:${who}`, files, level: -1, lufs: files.map(() => -18), tone: false, loops: [] });
    for (const f of new Set(FILM_FILES)) out.push({ id: f.slice(0, -4), kind: 'film', pack: 'film', files: [f], level: -0.5, lufs: [-18.5], tone: false, loops: [] }); return out;
  };
  return {
    list, heard, log, meters, metering, music, play, stop, preview, unlock, fire, duck, clap, enterHall, busOf, plays, top,
    get running() { return open() && ctx()!.state === 'running'; }, get muted() { return !!kit.app.profile?.settings.muted; }, get density() { return open() ? (e.player as unknown as { density: number }).density : 0; }, budget: BUDGET.full, get hall() { return hall; }, get room() { return room; }, get force() { return force; }, set force(f: MusicForce) { force = f; },
    /** Umgebung des Pakets, für stumm und solo */ trial(t: Partial<Record<SoundBus, number>>) { grip.trial = t; grip.mix(); }, squeezeRest: () => grip.rest, hush: grip.hush, nameOf: (id: string) => (id.startsWith('ab_') ? kit.registry.Abilities.find(id.slice(3))?.name : undefined), looks, bytes: () => (open() ? e.bank.bytes() : null),
    rooms: () => Object.entries(ROOMS).map(([id, r]) => ({ id: id as RoomClass, pre: r.pre, rt: r.rt[1] })), ducks: () => Object.entries(DUCKS).map(([id, r]) => ({ id, db: { ...(r.db as Record<string, number>) }, in: r.in as number, hold: r.hold as number | null, out: r.out as number })),
    pieces: () => Object.keys(PIECES), decode: load, clearLog() { log.length = 0; },
  };
}
export default create;
