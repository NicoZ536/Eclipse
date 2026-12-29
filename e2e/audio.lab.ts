/** Läuft im Browser (siehe audio.mjs): spielt aufgezeichnete Kämpfe durch das echte Mischpult und misst, was herauskommt. */
import { SCENES, record } from '../tests/audio.scene';
import { Bank } from '../src/audio/bank';
import type { BusName, Cue } from '../src/audio/desk';
import { BOSS_CUES, GEFAHR } from '../src/audio/danger';
import { DUCKS, DUCK_BUSES, Ducking, type DuckName, type DuckRow } from '../src/audio/ducking';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { REFERENCE, levelOf } from '../src/audio/mix';
import { CLOSE, CLOSE_TRIM, LIMIT, Mixer, REST } from '../src/audio/mixer';
import { Loops } from '../src/audio/loops';
import { LOUDNESS, trimOf } from '../src/audio/music';
import { FilmSound } from '../src/audio/film';
import '../src/film/morning';
import { whenScript } from '../src/film/late';
import { SCRIPTS } from '../src/film/script';
import { LATE_FILMS, type FilmId } from '../src/contracts/film';
import { Hits } from '../src/audio/hits';
import { Self } from '../src/audio/self';
import { Player } from '../src/audio/player';
import { ROOT, SINGS, octaves, tuned } from '../src/audio/tuning';
import { BANDS, ROOMS, decayOf, fadeOf, renderRoom } from '../src/audio/reverb';
import type { RoomClass } from '../src/audio/rooms';
import { BOSS_UP, FIGHT_UP, VOICE_GAIN, WEIGHT, takesOf } from '../src/audio/utter';
import { SoundCache } from '../src/audio/sounds';
import { dbToGain } from '../src/audio/space';

const SR = 48000, BASE = '/audio/', db = (x: number) => 20 * Math.log10(Math.max(x, 1e-9)), round = (x: number, n = 2) => +x.toFixed(n);
const offline = (channels: number, seconds: number) => { const c = new OfflineAudioContext(channels, Math.ceil(seconds * SR), SR); Object.defineProperty(c, 'state', { get: () => 'running' }); return c; };

/** Spitze zwischen den Abtastwerten, vierfach überabgetastet; nur dort gerechnet, wo sie liegen kann */
const SINC = [0.25, 0.5, 0.75].map((f) => Array.from({ length: 24 }, (_, i) => { const x = i - 11 - f; return (Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / 12.5)); }));
function truePeak(ch: Float32Array[]): number {
  let top = 0; for (const d of ch) for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]!)); const near = top * 0.6; let best = top;
  for (const d of ch) for (let i = 12; i < d.length - 13; i++) if (Math.abs(d[i]!) > near || Math.abs(d[i + 1]!) > near) for (const h of SINC) { let v = 0; for (let k = 0; k < 24; k++) v += d[i - 11 + k]! * h[k]!; best = Math.max(best, Math.abs(v)); } return db(best);
}
/** K-bewertete Leistung je Abtastwert, summiert über die Kanäle (ITU-R BS.1770, 48 kHz) */
function weighted(ch: Float32Array[]): Float64Array {
  const out = new Float64Array(ch[0]!.length), pass = (x: Float64Array, [b0, b1, b2, a1, a2]: number[]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i]!, y = b0! * v + b1! * x1 + b2! * x2 - a1! * y1 - a2! * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x; };
  for (const c of ch) { const y = pass(pass(Float64Array.from(c), [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); for (let i = 0; i < y.length; i++) out[i]! += y[i]! ** 2; } return out;
}
const loudest = (ch: Float32Array[], s = 0.1) => { const p = weighted(ch), w = Math.round(s * SR); let sum = 0, best = 0; for (let i = 0; i < p.length; i++) { sum += p[i]!; if (i >= w) sum -= p[i - w]!; best = Math.max(best, sum); } return -0.691 + 10 * Math.log10(best / w + 1e-12); };

/** Leistung über 350 Hz, gehörrichtig bewertet: das, was ein Handylautsprecher trägt */
function present(ch: Float32Array[]): Float64Array {
  const w = 2 * Math.PI * 350 / SR, al = Math.sin(w) / Math.SQRT2, cs = Math.cos(w), a0 = 1 + al, b = [(1 + cs) / 2 / a0, -(1 + cs) / a0, (1 + cs) / 2 / a0, (-2 * cs) / a0, (1 - al) / a0];
  return weighted(ch.map((c) => { let x = c; for (let n = 0; n < 2; n++) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i]!, o = b[0]! * v + b[1]! * x1 + b[2]! * x2 - b[3]! * y1 - b[4]! * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; } x = y; } return x; }));
}
const median = (x: number[]) => { const s = [...x].sort((a, b) => a - b); return s.length ? s[s.length >> 1]! : NaN; };
/** Lauteste 100 ms im Fenster: So viel steht das eine über allem anderen, in dB */
function lifts(own: Float64Array, rest: Float64Array, times: number[], span: number): number[] {
  const n = Math.round(0.05 * SR), e = (p: Float64Array, i: number) => { let s = 0; for (let k = i; k < i + n; k++) s += p[k] ?? 0; return s; };
  return times.map((t) => { let best = -99, top = 0; for (let i = Math.round(t * SR), end = i + Math.round(span * SR); i + n <= end + 1; i += n) { const o = e(own, i); if (o > top) { top = o; best = 10 * Math.log10((o + 1e-12) / (e(rest, i) + 1e-12)); } } return best; }).filter((v) => v > -90);
}

/** Laute im Kampf: beim Boss seine, sonst die der Begleiter; samt Zuschlag in dB */
const uttered = (name: string): { file: string; db: number }[] => { const boss = name.replace(/^boss_/, ''), who = MANIFEST.voice[boss] ? [boss] : ['c_guardian', 'c_healer', 'c_hunter']; return (['threat', 'angry', 'laugh', 'neutral'] as const).map((t, i) => ({ file: takesOf(who[i % who.length]!, t)[0]!, db: WEIGHT[t] + FIGHT_UP + (who.length > 1 ? 0 : BOSS_UP) })); };
/** Ein Kampf samt Musik, Weltgrund, Hall und vier Lauten; Kanäle 1–2 am Ausgang, 3–4 vor Begrenzer und Kappung, 5–12 Gefahr, Eigenes, beides verdichtet und alles Übrige, 13–14 Musik nach der Absenkung, 15 Stimme, 16–17 dieselbe Musik ohne Absenkung */
export async function scene(name: string, seconds = SCENES[name]!.seconds, speaker = false, seed = 1) {
  // Fester Zufall für Fassung, Pegel und Rate: gleiche Zahlen bei jedem Lauf. Andere Startwerte verschieben die Mediane kleiner Gruppen um einige dB.
  const random = Math.random; let roll = seed * 7919; const rnd = () => (roll = (roll * 16807) % 2147483647) / 2147483647; try {
  const rec = record(name); Math.random = rnd; const region = SCENES[name]!.region ?? 'valtheris', boss = name.startsWith('boss_'), ctx = offline(17, seconds), merge = ctx.createChannelMerger(17), tap = (from: number) => { const g = ctx.createGain(), s = ctx.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(s); s.connect(merge, 0, from); s.connect(merge, 1, from + 1); return g; }; merge.connect(ctx.destination);
  const mixer = new Mixer(ctx, tap(0)), bank = new Bank(BASE, ctx), player = new Player(ctx, mixer, bank, () => Math.PI * 1.25), loops = new Loops(ctx, mixer, bank, player.ear, () => Math.PI * 1.25); const { sliders } = mixer as any; sliders.master.connect(tap(2)); (mixer as any).warn.connect(tap(4)); mixer.input('own').connect(tap(6)); (mixer as any).close.connect(tap(8)); /* hinter der Verdichtung, wie es zu hören ist */ (mixer as any).gaps[1].connect(tap(10)); sliders.music.connect(tap(12)); const spoken = ctx.createGain(); spoken.channelCount = 1; spoken.channelCountMode = 'explicit'; sliders.voice.connect(spoken).connect(merge, 0, 14); mixer.setOutput(speaker); player.small = loops.small = speaker;
  const shots: { cue: Cue; t: number; at: number; ok: boolean; cut: number }[] = [], live = player as any, cutOff = live.cut.bind(player); live.cut = (v: any, now: number, fade?: number) => { if (v.shot) v.shot.cut = now; cutOff(v, now, fade); }; const stop = player.stop.bind(player); player.stop = (id, fade) => { const was = shots.map((x) => x.cut); stop(id, fade); shots.forEach((x, i) => { x.cut = was[i]!; });};
  const play = (cue: Cue, t: number) => { const ok = player.play(cue), v = ok ? live.voices.at(-1) : null, shot = { cue, t, at: v?.start ?? t, ok, cut: Infinity }; if (v) v.shot = shot; shots.push(shot); };
  // Die Szenen mischen Gegner aller Gebiete: Die Deckel des Spiels gelten hier nicht (Speicher prüft der Punkt „speicher“).
  for (const c of Object.values((bank as any).posts) as any[]) c.maxBytes = Infinity; (bank as any).load = async (n: string) => { const c = (bank as any).cache(n); for (const f of MANIFEST.sfx[n] ?? []) await c.load(f, SOUNDS[n]!.rate); };
  const names = new Set(rec.wishes.flatMap((w) => ('cue' in w ? [w.cue.name, ...(w.cue.fallback ? [w.cue.fallback] : [])] : 'loop' in w ? [w.loopCue.name] : []))); for (const n of names) await bank.load(n);
  const conv = ctx.createConvolver(); conv.normalize = false; if (speaker) { conv.channelCount = 1; conv.channelCountMode = 'explicit'; } conv.buffer = await renderRoom(`arena_${region}` as RoomClass, SR, speaker); mixer.setRoom(`arena_${region}` as RoomClass); mixer.hall.connect(conv).connect(mixer.hallReturn);
  const raw = new SoundCache(BASE, ctx), piece = boss ? name : region, part = boss ? 1 : 0, start = PIECES[piece]!.loops[part]![0] / SR, trim = ctx.createGain(); trim.gain.value = dbToGain(trimOf(piece, 2, part)); trim.connect(mixer.music); trim.connect(tap(15));
  for (const [i, f] of PIECES[piece]!.files.entries()) { const src = ctx.createBufferSource(); src.buffer = await raw.load(f); if (i) { const s = ctx.createChannelSplitter(2); src.connect(s); for (const c of [0, 1]) { const g = ctx.createGain(); s.connect(g, c); g.connect(trim); } } else src.connect(trim); src.start(0, start); }
  const lines: { from: number; to: number }[] = []; let free = 3; for (const { file, db } of uttered(name)) { const line = ctx.createBufferSource(), say = ctx.createGain(); line.buffer = await raw.load(file); if (!line.buffer || free + line.buffer.duration > seconds - 1) continue; say.gain.value = VOICE_GAIN * dbToGain(db); line.connect(say).connect(mixer.voice); line.start(free); lines.push({ from: free, to: free + line.buffer.duration }); free += line.buffer.duration + 4; }
  let i = 0, spent = 0, worst = 0, frames = 0; const quantum = 128 / SR;
  for (let t = quantum; t < seconds - 0.02; t += 1 / 60) {
    const at = Math.round(t / quantum) * quantum; void ctx.suspend(at).then(() => {
      const from = performance.now(); const talk = lines.some((l) => at >= l.from && at < l.to); /* wie Audio.talk */ mixer.duck.hold('utter', talk);
      for (; i < rec.wishes.length && rec.wishes[i]!.t <= at; i++) { const w = rec.wishes[i]!; Object.assign(player.ear, w.ear); if ('cue' in w) play(w.cue, at); else if ('stop' in w) player.stop(w.stop); else if ('retime' in w) player.retime(w.retime, w.end); else if ('lift' in w) player.lift(w.lift, w.db); else if ('move' in w) player.follow(w.move as any); else if ('loop' in w) loops.want(w.loop, w.loopCue); else if (w.held !== undefined) mixer.duck.hold(w.duck, w.held); else mixer.duck.trigger(w.duck, w.hold); } loops.update(true, false); mixer.crowd(boss ? 0 : player.density, 1 / 60);
      const ms = performance.now() - from; spent += ms; worst = Math.max(worst, ms); frames++; void ctx.resume();
    });
  }
  const out = await ctx.startRendering(), ch = Array.from({ length: 17 }, (_, c) => out.getChannelData(c)), low = (c: Float32Array[]) => { const p = weighted(c); let s = 0; for (const v of p) s += v; return -0.691 + 10 * Math.log10(s / p.length); };
  // Abhebung: Gefahr und Eigenes nach der Verdichtung (deren Anteil steckt im Verhältnis Ausgang zu Eingang)
  const pair = (i: number) => present(ch.slice(i, i + 2)), danger = pair(4), own = pair(6), close = pair(8), rest = pair(10), both = present([0, 1].map((c) => ch[4 + c]!.map((v, i) => v + ch[6 + c]![i]!))), pull = (a: Float64Array) => a.map((v, i) => (both[i]! > 1e-12 ? v * Math.min(4, close[i]! / both[i]!) : v)); const n = Math.round(0.02 * SR);
  for (const p of [danger, own, close, rest, both]) for (let i = 0; i < p.length; i += n) { let s = 0; const end = Math.min(p.length, i + n); for (let k = i; k < end; k++) s += p[k]!; p.fill(s / (end - i), i, end); }
  const d = pull(danger), o = pull(own), vsDanger = o.map((v, i) => v + rest[i]!), vsOwn = d.map((v, i) => v + rest[i]!), when = (ok: (c: Cue) => boolean) => [...new Set(shots.filter((s) => s.ok && s.at < seconds - 0.4 && ok(s.cue)).map((s) => +s.at.toFixed(3)))];
  const lift = { gefahr: lifts(d, vsDanger, when((c) => c.bus === 'danger' && /^dg_/.test(c.name) && !/_go$/.test(c.name) && (c.db ?? 0) >= -3.01), 0.35), jetzt: lifts(d, vsDanger, when((c) => /^dg_.*_go$/.test(c.name)), 0.4), schwer: lifts(o, vsOwn, when((c) => c.bus === 'own' && /^bd_(heavy|kill)$/.test(c.name)), 0.12), schaden: lifts(o, vsOwn, when((c) => /^hurt_/.test(c.name) && c.bus === 'own'), 0.12) };
  const mute = rec.ownHits.filter((t) => t < seconds - 0.1 && !shots.some((s) => s.ok && s.cue.bus === 'own' && /^(bd_light|bd_heavy|bd_kill|hit_metal|mt_ward)$/.test(s.cue.name) && Math.abs(s.t - t) < 0.035)).length;
  /* Ausweichschritte ohne Schaden bleiben mit Absicht still */ const casts = rec.bossCasts.filter((c) => c.windup > 0.25 && (GEFAHR[c.ability] !== null || BOSS_CUES[c.ability]?.[0])), unsaid = casts.filter((c) => c.t < seconds - 0.5 && !shots.some((s) => s.ok && (s.cue.bus === 'danger' || s.cue.bus === 'boss') && s.t > c.t - 0.03 && s.t < c.t + c.windup)).map((c) => c.ability);
  // Laute: Lautheit gegen alles andere, solange sie klingen
  const cutTo = (c: number, l: { from: number; to: number }) => ch[c]!.slice(Math.round(l.from * SR), Math.round(l.to * SR)), speech = lines.map((l) => { const voice = low([cutTo(14, l), cutTo(14, l)]), all = low([cutTo(0, l), cutTo(1, l)]); return { voice: round(voice, 1), over: round(voice - 10 * Math.log10(Math.max(1e-9, 10 ** (all / 10) - 10 ** (voice / 10))), 1) }; }), sum = (i: number) => round(low(ch.slice(i, i + 2)), 1);
  // Stehen und Liegen getrennt: Am Boden weicht die Welt mit Absicht um 9 dB (`fallen` misst das einzeln)
  const lying = new Uint8Array(ch[0]!.length); let fell = -1; for (const w of rec.wishes) if ('duck' in w && w.duck === 'downed') { if (w.held && fell < 0) fell = w.t; else if (w.held === false && fell >= 0) { lying.fill(1, Math.round(fell * SR), Math.round((w.t + 0.5) * SR)); fell = -1; } } if (fell >= 0) lying.fill(1, Math.round(fell * SR));
  const up = (i: number, down = 0) => { const p = weighted(ch.slice(i, i + 2)); let s = 0, n = 0; for (let k = 0; k < p.length; k++) if (lying[k] === down) { s += p[k]!; n++; } return round(-0.691 + 10 * Math.log10(s / Math.max(1, n) + 1e-12), 1); };
  const down = lying.reduce((a, b) => a + b, 0) / SR;
  const facts = { speech, music: sum(12), /** Liegen: Dauer in s, Ausgang, Absenkung der Musik gegenüber dem Stehen (je gegen dieselbe Stelle ungesenkt) */ lying: down < 1 ? null : { seconds: round(down, 1), all: up(0, 1), deeper: round(up(12) - up(15) - (up(12, 1) - up(15, 1)), 1) }, standing: { music: up(12), plain: up(15), near: up(8), all: up(0), share: round(1 - (down * SR) / lying.length) }, buses: { gefahr: sum(4), eigenes: sum(6), nah: sum(8), rest: sum(10) }, starts: round(shots.filter((s) => s.ok).length / seconds, 1), hits: rec.ownHits.length, mute, stolen: shots.filter((s) => s.cut > s.at /* gleich: wich, bevor es erklang */ && s.cut < s.at + 0.0799).map((s) => s.cue.name), casts: casts.length, unsaid, lift: Object.fromEntries(Object.entries(lift).map(([k, v]) => [k, { n: v.length, db: round(median(v), 1), over: round(v.filter((x) => x >= 3).length / Math.max(1, v.length)) }])) };
  return { ...facts, peak: round(truePeak(ch.slice(0, 2))), before: round(truePeak(ch.slice(2, 4))), loud: sum(0), wishes: rec.wishes.length, ms: round(spent / frames, 3), msMax: round(worst, 1), missing: [...names].filter((n) => !bank.has(n) && MANIFEST.sfx[n]) };
  } finally { Math.random = random; }
}

/** Hinfallen und Aufstehen über die echte Regie (`Self`): Kampfmusik, Weltgrund und Fremdes je Gebiet am Ausgang, gegen denselben Ablauf im Stehen. `deeper` dB leiser am Boden, `back` s nach dem Aufstehen wieder auf 0,5 dB gleich */
export async function fallen(speaker = false) {
  const FALL = 3, RISE = 8, END = 11, out: { place: string; what: string; deeper: number; back: number }[] = [], cache = new SoundCache(BASE, new OfflineAudioContext(2, 1, SR));
  for (const [place, bed] of Object.entries(MANIFEST.ambience)) { const piece = PIECES[place]; if (!piece || piece.files.length < 2) continue;
    const render = async (what: string, falls: boolean) => { const ctx = offline(2, END), mixer = new Mixer(ctx, ctx.destination), self = new Self(), me = { id: 1, defId: 'guardian', kind: 'player', team: 'heroes', x: 0, z: 0, hp: 100, stamina: 100, ult: 0, shield: 0, downed: false, dead: false, guarding: false, statuses: [], cooldowns: {}, stats: { maxHp: 100, maxStamina: 100 }, setup: { abilities: [], ultimate: 'none' } } as any, desk = { play: () => false, loop: () => {}, stop: () => {}, duck: mixer.duck } as any; mixer.setOutput(speaker);
      const put = async (file: string, db: number, to: AudioNode, from: number, left = false) => { const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = await cache.load(file); src.loop = true; g.gain.value = dbToGain(db); if (left) { const s = ctx.createChannelSplitter(2); for (const c of [0, 1]) s.connect(g, c); src.connect(s); g.connect(to); } else src.connect(g).connect(to); src.start(0, from); };
      if (what !== 'Welt' && what !== 'Fremdes') for (const [i, f] of piece.files.entries()) await put(f, trimOf(place, 2, 0), mixer.music, piece.loops[0]![0] / SR, i > 0);
      if (what !== 'Musik' && what !== 'Fremdes') await put(bed, levelOf(`bed_${place}`), mixer.bed, 2); if (what !== 'Musik' && what !== 'Welt') await put(bed, levelOf(`bed_${place}`), mixer.input('ally'), 14);
      const quantum = 128 / SR; for (let t = quantum; t < END - 0.02; t += 1 / 60) { const at = Math.round(t / quantum) * quantum; void ctx.suspend(at).then(() => { me.downed = falls && at >= FALL && at < RISE; self.update({ me, now: at, dt: 1 / 60, g: { localId: 1, state: { actors: [me] } } } as any, desk); void ctx.resume(); }); }
      const r = await ctx.startRendering(); return weighted([r.getChannelData(0), r.getChannelData(1)]); };
    for (const what of ['alles', 'Musik', 'Welt', 'Fremdes']) { const low = await render(what, true), full = await render(what, false), over = (a: number, b: number) => { let x = 0, y = 0; for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) { x += low[i]!; y += full[i]!; } return 10 * Math.log10((x + 1e-12) / (y + 1e-12)); };
      let back = END; for (let t = END - 0.15; t >= RISE && Math.abs(over(t, t + 0.05)) <= 0.5; t -= 0.05) back = t; out.push({ place, what, deeper: round(-over(FALL + 0.2, RISE), 1), back: round(back - RISE) }); }
    cache.keep(() => false); }
  return out;
}

/** Jede Fassung einzeln (nach 0,5 s, weil sich die Verdichter erst einpendeln) durch Player und Mischpult: Abweichung vom Zielpegel in dB */
export async function levels(part = 0, parts = 1) {
  const random = Math.random; Math.random = () => 0.5; const rows: { name: string; take: number; level: number; /** Spitze vor dem Mischpult */ raw: number; off: number; peak: number }[] = [];
  const busOf = (n: string): BusName => { const p = SOUNDS[n]!.pack; return n.startsWith('ak_') ? 'score' : /^boss/.test(p) ? 'boss' : /^fam/.test(p) ? 'foe' : /^(kern|klasse|waffe)/.test(p) ? 'own' : /^(start|basis)/.test(p) ? 'ui' : 'world'; };
  try {
    const names = Object.keys(SOUNDS).filter((n, i) => !SOUNDS[n]!.loop && SOUNDS[n]!.load !== 'stream' && i % parts === part), cache = new SoundCache(BASE, new OfflineAudioContext(1, 1, SR));
    for (const n of names) for (const [take, f] of MANIFEST.sfx[n]!.entries()) {
      const buffer = await cache.load(f, SOUNDS[n]!.rate); if (!buffer) { rows.push({ name: n, take, level: 0, raw: 0, off: -99, peak: -99 }); continue; } const ctx = offline(2, buffer.duration + 0.8), mixer = new Mixer(ctx, ctx.destination), bus = busOf(n);
      const player = new Player(ctx, mixer, { has: () => true, pick: () => ({ buffer, take }) } as unknown as Bank, () => 0); player.play({ name: n, bus, prio: 3, send: 0, when: 0.5 }); const r = await ctx.startRendering(), ch = [r.getChannelData(0), r.getChannelData(1)]; cache.keep(() => false);
      rows.push({ name: n, take, level: SOUNDS[n]!.level, raw: round(truePeak([buffer.getChannelData(0)]) + levelOf(n, take), 1), off: round(loudest(ch) - (REFERENCE + SOUNDS[n]!.level + (bus === 'boss' ? -2 : bus === 'own' ? CLOSE_TRIM : 0))), peak: round(truePeak(ch)) });
    } return rows;
  } finally { Math.random = random; }
}

/** Neue Hinweise gegen das, was in ihrer Lage gleichzeitig klingt: Abstand über 350 Hz in den lautesten 50 ms, dazu die Seite, auf der sie liegen (links minus rechts, dB). Die Quelle steht 5 m links im Bild. */
export async function clues(speaker = false) {
  const YAW = Math.PI * 1.25, left = { x: Math.cos(YAW) * 5, z: -Math.sin(YAW) * 5 }, away = { x: -left.x * 0.6, z: -left.z * 0.6 }, B = 'boss' as const; type Bit = Partial<Cue> & { name: string; loop?: boolean };
  const LAGE: Record<string, { clue: Bit; piece: string; phase?: number; with: Bit[] }> = {
    'Lücke tut sich auf': { clue: { name: 'do_gap', bus: 'own' }, piece: 'boss_drowned_oracle', with: [{ name: 'arena_do', bus: 'air', loop: true }, { name: 'dg_ground', bus: 'danger' }, { name: 'do_breath', bus: B, at: away }] },
    'Lücke ruft neben der Flut': { clue: { name: 'do_gap_loop', bus: 'own', loop: true }, piece: 'boss_drowned_oracle', with: [{ name: 'arena_do', bus: 'air', loop: true }, { name: 'do_wave_loop', bus: 'foe', db: 3, at: { x: away.x * 2, z: away.z * 2 }, loop: true }] },
    'Spiegelbild klirrt': { clue: { name: 'do_image_loop', bus: B, loop: true }, piece: 'boss_drowned_oracle', with: [{ name: 'arena_do', bus: 'air', loop: true }] },
    'Schild entsteht': { clue: { name: 'foe_shield_on', bus: 'foe' }, piece: 'sanctum', with: [{ name: 'bd_light', bus: 'own' }, { name: 'tx_blade', bus: 'own' }, { name: 'fw_drowned', bus: 'foe', at: away }] },
    'Portal baut sich auf': { clue: { name: 'portal_build', bus: 'world', db: -1 }, piece: '', with: [{ name: 'boss_drowned_oracle_death', bus: B, when: 0.35 }] },
    'Schutzlicht verlischt': { clue: { name: 'eh_light_fade', bus: B }, piece: 'boss_eclipse_heart', phase: 2, with: [{ name: 'eh_dark_loop', bus: B, loop: true }, { name: 'eh_beat', bus: B, at: away }] },
    'Herz schwebt': { clue: { name: 'eh_hover_loop', bus: B, db: -1, loop: true }, piece: 'boss_eclipse_heart', with: [{ name: 'arena_eh', bus: 'air', loop: true }] },
    'Sog des Orakels': { clue: { name: 'do_pull_loop', bus: 'foe', db: 3, loop: true }, piece: 'boss_drowned_oracle', with: [{ name: 'arena_do', bus: 'air', loop: true }, { name: 'dg_pull', bus: 'danger' }] },
    'Dornenboden': { clue: { name: 'zl_briar', bus: 'foe', db: 3, loop: true }, piece: 'boss_hollow_stag', with: [{ name: 'arena_hs', bus: 'air', loop: true }] },
    'Talent bereit': { clue: { name: 'wk_ready', bus: 'own' }, piece: 'woods', with: [{ name: 'dodge', bus: 'own' }] },
    'Feuer geht aus': { clue: { name: 'qu_fire_out', bus: 'world', db: 0 }, piece: 'woods', with: [{ name: 'bd_light', bus: 'own' }, { name: 'tx_blade', bus: 'own' }, { name: 'fw_lost', bus: 'foe', at: away }] },
    'Feuer brennt im Kampf': { clue: { name: 'em_fire', bus: 'world', db: 6, loop: true }, piece: 'woods', with: [] },
    'Feuer droht auszugehen': { clue: { name: 'steam_hiss', bus: 'world', db: 4, rate: 0.86 }, piece: 'woods', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Portal droht zuzugehen': { clue: { name: 'rune_fail', bus: 'world', db: 3, rate: 1.12 }, piece: 'valtheris', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Portal am Marktplatz geht zu': { clue: { name: 'qu_portal_out', bus: 'world' }, piece: 'valtheris', with: [{ name: 'bd_light', bus: 'own' }, { name: 'tx_blade', bus: 'own' }] },
    'Tor geht ein Stück auf': { clue: { name: 'qu_lock_turn', bus: 'world', db: -1 }, piece: 'citadel', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Riss reißt auf': { clue: { name: 'qu_rift_tear', bus: 'world' }, piece: '', with: [] }, 'Schützling stürzt': { clue: { name: 'qu_fall', bus: 'world' }, piece: 'sanctum', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Last auf dem Karren': { clue: { name: 'qu_load', bus: 'world' }, piece: 'sanctum', with: [] },
    'Teil des Auftrags geschafft': { clue: { name: 'qu_step', bus: 'world' }, piece: 'woods', with: [] }, 'Spur gefunden': { clue: { name: 'qu_trace', bus: 'world' }, piece: 'woods', with: [] },
    'Besucher kommt': { clue: { name: 'vi_arrive', bus: 'ally' }, piece: '', with: [] },
    // Etappen: was man hören muss, um richtig zu handeln, gegen die Musik, die dort vorerst spielt
    'Horn vor der Ebbe': { clue: { name: 'sea_horn_ebb', bus: 'foe' }, piece: 'sanctum', with: [] }, 'Horn vor der Flut': { clue: { name: 'sea_horn_flood', bus: 'foe' }, piece: 'sanctum', with: [] },
    'Kette rasselt': { clue: { name: 'ch_rattle', bus: 'foe' }, piece: 'citadel', with: [{ name: 'tx_blade', bus: 'own' }] }, 'Glied gelöst': { clue: { name: 'ch_free', bus: 'foe' }, piece: 'citadel', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Pauke, vierter Schlag': { clue: { name: 'hu_kettle_low', bus: 'boss' }, piece: 'boss_fallen_guardian', with: [{ name: 'tx_blade', bus: 'own' }] }, 'Nebelglocke, großer Schlag': { clue: { name: 'sea_bell_low', bus: 'foe' }, piece: 'boss_drowned_oracle', with: [{ name: 'tx_blade', bus: 'own' }] },
    'Handglocke der Unterstadt': { clue: { name: 'un_chime', bus: 'foe' }, piece: 'valtheris', with: [] }, 'Schneesturm zieht auf': { clue: { name: 'fr_storm', bus: 'foe' }, piece: 'valtheris', with: [] },
    'Geste: Klinge am Schild': { clue: { name: 'ge_tap', bus: 'world' }, piece: '', with: [] },
  };
  const random = Math.random; Math.random = () => 0.5; const bank = new Bank(BASE, new OfflineAudioContext(1, 1, SR)), raw = new SoundCache(BASE, new OfflineAudioContext(2, 1, SR)), SEC = 2.6, out: Record<string, { over: number; side: number; loud: number }> = {}; for (const c of Object.values((bank as any).posts) as any[]) c.maxBytes = Infinity;
  try {
    for (const [name, l] of Object.entries(LAGE)) {
      const render = async (bits: Bit[], music: string) => {
        const ctx = offline(2, SEC), mixer = new Mixer(ctx, ctx.destination), player = new Player(ctx, mixer, bank, () => YAW), loops = new Loops(ctx, mixer, bank, player.ear, () => YAW); mixer.setOutput(speaker); for (const b of bits) await bank.load(b.name); await new Promise((r) => setTimeout(r, 0));
        if (music) { const p = PIECES[music]!, k = l.phase ?? (music.startsWith('boss_') ? 1 : 0), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = await raw.load(p.files[0]!); g.gain.value = dbToGain(trimOf(music, 0, k)); src.connect(g).connect(mixer.music); src.start(0, p.loops[k]![0] / SR + 4); }
        for (const b of bits) if (b.loop) loops.want(b.name, { bus: 'foe', ...b } as any); else player.play({ bus: 'own', prio: 3, limits: [], ...b, when: (b.when ?? 0) + 0.8 } as Cue); loops.update(false, false); const r = await ctx.startRendering(); return [r.getChannelData(0), r.getChannelData(1)];
      };
      const own = await render([{ at: left, ...l.clue }], ''), rest = await render(l.with, l.piece), from = l.clue.loop ? 1.2 : 0.8, a = present(own), b = present(rest), cut = (c: Float32Array) => c.slice(Math.round(from * SR)), power = (c: Float32Array) => cut(c).reduce((s, v) => s + v * v, 0);
      out[name] = { over: round(lifts(a, b, [from], l.clue.loop ? 1.2 : 1.7)[0] ?? -99, 1), side: round(10 * Math.log10(power(own[0]!) / power(own[1]!)), 1), loud: round(loudest(own.map(cut)), 1) }; raw.keep(() => false);
    }
  } finally { Math.random = random; } return out;
}

/** Eigener Treffer mit allen Schichten durch das Mischpult; Lautheit der lautesten 100 und 400 ms, Mittel über `n` Anschläge */
export async function strikes(/* sechs streuten um ±0,3 dB */ n = 40) {
  const out: Record<string, { short: number; long: number }> = {}, bank = new Bank(BASE, new OfflineAudioContext(1, 1, SR)), me = { id: 1, defId: 'guardian', kind: 'player', x: 0, z: 0, look: { weapon: 'greatsword' }, stats: {}, stamina: 1 } as any, foe = { id: 2, defId: 'lost', kind: 'enemy' } as any;
  for (const x of ['tx_blade', 'bd_light', 'bd_heavy', 'bd_kill', 'bd_low', 'mt_bone', 'cs_guardian', 'tl_kill', 'en_lost_hurt']) await bank.load(x);
  for (const [name, stop] of [['leicht', 0.05], ['schwer', 0.11], ['tödlich', 0.09]] as const) { const short: number[] = [], long: number[] = [];
    for (let k = 0; k < n; k++) { const ctx = offline(2, 1.6), mixer = new Mixer(ctx, ctx.destination), player = new Player(ctx, mixer, bank, () => 0), hits = new Hits(), desk = { play: (c: Cue) => { if (c.bus === 'own') player.play({ ...c, when: (c.when ?? 0) + 0.5, send: 0 }); } } as any;
      hits.handle({ type: 'hit', srcId: 1, dstId: 2, x: 0.5, z: 0.5, amount: 10, element: 'physical', heavy: stop > 0.06, crit: false, stop } as any, me, me, foe, desk); hits.flush({ me, now: 0 } as any, desk); const r = await ctx.startRendering(), ch = [r.getChannelData(0), r.getChannelData(1)]; short.push(loudest(ch)); long.push(loudest(ch, 0.4)); }
    const mean = (x: number[]) => round(10 * Math.log10(x.reduce((a, b) => a + 10 ** (b / 10), 0) / x.length), 1); out[name] = { short: mean(short), long: mean(long) }; } return out;
}
/** Lautheit der Musik am Ausgang ohne Absenkung, über die ganze Schleife: Kampf je Gebiet, je Boss die drei Phasen; `parts`: leiseste und lauteste 20 s */
export async function tracks() {
  const out: Record<string, { all: number; parts: [number, number]; want: number; off: number }> = {}, raw = new SoundCache(BASE, new OfflineAudioContext(2, 1, SR));
  for (const [name, p] of Object.entries(PIECES)) for (const [k, loop] of p.loops.entries()) { const boss = name.startsWith('boss_'); if (!boss && p.files.length < 2) continue;
    const start = loop[0] / SR, seconds = (loop[1] - loop[0]) / SR, ctx = offline(2, seconds), mixer = new Mixer(ctx, ctx.destination), trim = ctx.createGain(); trim.gain.value = dbToGain(trimOf(name, 2, k)); trim.connect(mixer.music);
    for (const [i, f] of p.files.entries()) { const src = ctx.createBufferSource(); src.buffer = await raw.load(f); if (i) { const s = ctx.createChannelSplitter(2); src.connect(s); for (const c of [0, 1]) { const g = ctx.createGain(); s.connect(g, c); g.connect(trim); } } else src.connect(trim); src.start(0, start); }
    const r = await ctx.startRendering(), w = weighted([r.getChannelData(0), r.getChannelData(1)]), lufs = (a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += w[i]!; return round(-0.691 + 10 * Math.log10(s / (b - a) + 1e-12), 1); }, step = 5 * SR, parts: number[] = []; for (let a = 0; !a || a + 4 * step <= w.length; a += step) parts.push(lufs(a, Math.min(w.length, a + 4 * step)));
    out[boss ? `${name} ${k + 1}` : name] = { all: lufs(0, w.length), parts: [Math.min(...parts), Math.max(...parts)], want: boss ? LOUDNESS.boss : LOUDNESS.fight, off: boss ? 1.5 : 1 }; if (k === p.loops.length - 1) raw.keep(() => false); }
  return out;
}
/** Eingestimmte Klänge in jeder Tonart: größter Fehler in Cent, gemessen am fertigen Ton */
export async function tuning() {
  const rows: { name: string; key: string; cents: number; semis: number }[] = [], bank = new Bank(BASE, new OfflineAudioContext(1, 1, SR));
  for (const name of SINGS) { await bank.load(name); for (const key of Object.keys(ROOT)) for (const take of (MANIFEST.sfx[name] ?? []).keys()) {
    const ctx = offline(1, 2), out = ctx.createGain(); out.connect(ctx.destination); const player = new Player(ctx, { input: () => out, hall: out, wet: () => 0 } as any, bank, () => 0); player.key = key; player.play({ name, bus: 'own', prio: 3, take, limits: [], send: 0 }); const x = (await ctx.startRendering()).getChannelData(0), rate = tuned(name, take, key), hz = SOUNDS[name]!.tone![take]! * rate;
    // Stärkster Teilton in der Nähe des Erwarteten, fein abgetastet
    let best = 0, at = 0; const w = Float64Array.from(x, (v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length))); for (let c = -40; c <= 40; c += 2) { const f = (2 * Math.PI * hz * 2 ** (c / 1200)) / SR; let re = 0, im = 0, cr = 1, ci = 0; const kr = Math.cos(f), ki = Math.sin(f); for (let i = 0; i < w.length; i++) { re += w[i]! * cr; im += w[i]! * ci; const n = cr * kr - ci * ki; ci = cr * ki + ci * kr; cr = n; } const e = re * re + im * im; if (e > best) { best = e; at = c; } }
    const heard = hz * 2 ** (at / 1200), root = ROOT[key]!; rows.push({ name: `${name}/${take}`, key, cents: round(1200 * Math.min(Math.abs(octaves(heard, root)), Math.abs(octaves(heard, root * 1.5))), 1), semis: round(12 * Math.log2(rate), 1) });
  } } return rows;
}

/** Absenktabelle an echten AudioParams: größte Abweichung vom Tabellenwert, Zeitpunkte aus der Aufnahme */
export async function ducks() {
  const rows: { name: string; bus: string; want: number; got: number; reach: number; back: number }[] = [];
  for (const name of Object.keys(DUCKS) as DuckName[]) {
    const row: DuckRow = DUCKS[name], hold = row.hold ?? 0.6, ctx = offline(DUCK_BUSES.length, 0.2 + row.in + hold + row.out + 0.3), merge = ctx.createChannelMerger(DUCK_BUSES.length), one = ctx.createConstantSource(), params: any = {}; merge.connect(ctx.destination); one.start();
    DUCK_BUSES.forEach((b, i) => { const g = ctx.createGain(); one.connect(g).connect(merge, 0, i); params[b] = g.gain; }); const d = new Ducking(params, null, () => ctx.currentTime), q = 128 / SR, t0 = Math.round(0.2 / q) * q;
    void ctx.suspend(t0).then(() => { const h = d.trigger(name); if (row.hold === null) d.release(h, row.in + hold); void ctx.resume(); }); const out = await ctx.startRendering();
    for (const [i, b] of DUCK_BUSES.entries()) { const want = row.db[b]; if (!want) continue; const c = out.getChannelData(i), at = (t: number) => db(c[Math.min(c.length - 1, Math.round((t0 + t) * SR))]!), first = (ok: (v: number) => boolean, from: number) => { for (let k = Math.round((t0 + from) * SR); k < c.length; k++) if (ok(db(c[k]!))) return k / SR - t0; return 99; };
      rows.push({ name, bus: b, want, got: round(at(row.in + hold / 2)), reach: round((first((v) => v <= want + 0.01, 0) - row.in) * 1000, 1), back: round((first((v) => v >= -0.01, row.in + hold) - row.in - hold - row.out) * 1000, 1) }); }
  } return rows;
}

/** Schneidet ein Band um `hz` weich aus (Fourier hin und zurück). Tiefe Bänder brauchen mehr Breite, sonst klingt das Filter länger als der Raum. */
function band(x: Float32Array, hz: number, width = hz > 1000 ? 0.35 : 0.7): Float64Array {
  const n = 2 ** Math.ceil(Math.log2(x.length * 1.2)), re = new Float64Array(n), im = new Float64Array(n); re.set(x);
  const fft = (sign: number) => { for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = (sign * 2 * Math.PI) / len, half = len / 2, wr = Float64Array.from({ length: half }, (_, k) => Math.cos(a * k)), wi = Float64Array.from({ length: half }, (_, k) => Math.sin(a * k)); for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) { const p = i + k, q = p + half, r = re[q]! * wr[k]! - im[q]! * wi[k]!, s = re[q]! * wi[k]! + im[q]! * wr[k]!; re[q] = re[p]! - r; im[q] = im[p]! - s; re[p]! += r; im[p]! += s; } } };
  fft(-1); for (let i = 0; i < n; i++) { const f = (Math.min(i, n - i) * SR) / n; const o = Math.abs(Math.log2(Math.max(f, 1) / hz)) / width, g = o >= 1 ? 0 : Math.cos((o * Math.PI) / 2); re[i]! *= g; im[i]! *= g; } fft(1); for (let i = 0; i < n; i++) re[i]! /= n; return re;
}
/** Nachhallzeit aus der rückwärts summierten Energie, −5 bis −25 dB nach dem Einsatz bei `t0` */
function decayFrom(power: (i: number) => number, length: number, t0: number): number {
  const e = new Float64Array(length + 1); for (let i = length - 1; i >= 0; i--) e[i] = e[i + 1]! + power(i); const top = e[t0]!; let n0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = t0; i < length; i += 48) { const v = 10 * Math.log10(e[i]! / top + 1e-20); if (v > -5 || v < -25) continue; const x = i / SR; n0++; sx += x; sy += v; sxx += x * x; sxy += x * v; } return -60 / ((n0 * sxy - sx * sy) / (n0 * sxx - sx * sx));
}
/** Nachhallzeit je Band und Ähnlichkeit der Kanäle. Die kurze Fassung fürs Handy misst sich an dem, was Länge und Ausblendung von der vollen Zeit übrig lassen (`cut` in %). */
export async function halls() {
  const rows: { room: string; mono: boolean; ms: number; mb: number; off: number[]; cut: number[]; corr: number }[] = [];
  for (const mono of [false, true]) for (const [room, r] of Object.entries(ROOMS)) {
    const from = performance.now(), b = await renderRoom(room as RoomClass, SR, mono, false), ms = performance.now() - from, want = decayOf(r), off: number[] = [], cut: number[] = [], start = Math.round((r.pre + r.rise) / 1000 * SR), fade = Math.floor(b.length * fadeOf(mono));
    for (const [k, hz] of BANDS.entries()) {
      const parts = Array.from({ length: b.numberOfChannels }, (_, c) => band(b.getChannelData(c), hz)), full = want[k]!, due = mono ? decayFrom((i) => 10 ** (-6 * i / SR / full) * (i > b.length - fade ? (b.length - i) / fade : 1) ** 2, b.length, start) : full;
      off.push(round((decayFrom((i) => parts.reduce((a, d) => a + d[i]! ** 2, 0), b.length, start) / due - 1) * 100, 1)); cut.push(round((due / full - 1) * 100, 0));
    }
    let corr = 0; if (!mono) { const f = await renderRoom(room as RoomClass, SR), a = f.getChannelData(0), c = f.getChannelData(1); let ab = 0, aa = 0, cc = 0; for (let i = 0; i < a.length; i++) { ab += a[i]! * c[i]!; aa += a[i]! ** 2; cc += c[i]! ** 2; } corr = ab / Math.sqrt(aa * cc); }
    rows.push({ room: room as RoomClass, mono, ms: round(ms, 0), mb: round((b.length * b.numberOfChannels * 4) / 2 ** 20), off, cut, corr: round(corr) });
  } return rows;
}

/** Eigenverstärkung der Browser-Verdichter bei −60 dB gegen die Werte im Mischpult */
export async function makeup() {
  const out: Record<string, [number, number]> = {};
  for (const [n, s] of Object.entries({ CLOSE, REST, LIMIT })) { const c = new OfflineAudioContext(1, SR, SR), o = c.createOscillator(), g = c.createGain(), d = c.createDynamicsCompressor(); g.gain.value = 0.001; o.frequency.value = 1000; for (const k of ['threshold', 'ratio', 'knee', 'attack', 'release'] as const) d[k].value = s[k]; o.connect(g).connect(d).connect(c.destination); o.start(); const r = (await c.startRendering()).getChannelData(0).slice(SR / 2); out[n] = [round(db(Math.max(...r)) + 60), s.makeup]; } return out;
}
export const targets = { levelOf };

/** Filme durch die echte Tonspur und das Mischpult. `over`: So viel liegt jeder gesprochene Satz über allem anderen (über 350 Hz, solange gesprochen wird), `worst` die engste halbe Sekunde darin; `cues`: Geräusche gegen Musik und Bett in ihren ersten 0,6 s. */
export async function films(speaker = false, only: string[] = []) {
  await Promise.all(LATE_FILMS.map(whenScript));
  const out: { id: string; loud: number; peak: number; missing: string[]; lines: { name: string; over: number; worst: number; /** wo und wodurch */ when: number; by: string; at: number }[]; cues: { snd: string; at: number; over: number }[]; hush: number }[] = [], raw = new SoundCache(BASE, new OfflineAudioContext(2, 1, SR));
  const band = present, mean = (p: Float64Array, a: number, b: number) => { let s = 0; const i = Math.round(a * SR), e = Math.min(p.length, Math.round(b * SR)); for (let k = i; k < e; k++) s += p[k]!; return s / Math.max(1, e - i); }, ratio = (a: number, b: number) => round(10 * Math.log10((a + 1e-12) / (b + 1e-12)), 1);
  for (const [id, s] of Object.entries(SCRIPTS)) {
    if (only.length && !only.includes(id)) continue;
    const render = async (what: 'alles' | 'stimme' | 'musik' | 'geraeusche') => {
      const ctx = offline(2, s.dur + 0.5), mixer = new Mixer(ctx, ctx.destination), none = ctx.createGain(); mixer.setOutput(speaker);
      const say = what === 'alles' || what === 'stimme', fx = what === 'alles' || what === 'geraeusche', tone = what === 'alles' || what === 'musik', film = new FilmSound(() => ({ ctx: ctx as unknown as AudioContext, base: BASE, voice: say ? mixer.voice : none, hall: say ? mixer.hall : none, input: (b) => (fx ? mixer.input(b) : none), decks: {} }));
      film.prepare(id as FilmId); for (let i = 0; i < 600 && !film.ready; i++) await new Promise((r) => setTimeout(r, 20)); film.start(0);
      if (tone) for (const [l, dest] of [[s.score.map((x) => ({ ...x, file: MANIFEST.music[x.track], g: dbToGain(trimOf(x.track)) * x.gain, out: x.out ?? 1.5 })), mixer.music], [s.beds.filter((b) => b.snd.startsWith('bed_')).map((b) => ({ ...b, file: MANIFEST.ambience[b.snd.slice(4)], g: dbToGain(-19 - (SOUNDS[b.snd]!.lufs[0] ?? -19)) * b.gain, fade: 1, out: 1, sharp: false })), mixer.bed]] as const) for (const x of l) {
        if (!x.file) continue; const src = ctx.createBufferSource(), g = ctx.createGain(), at = x.at + 0.12; src.buffer = await raw.load(x.file); src.loop = true; g.gain.setValueAtTime(x.sharp ? x.g : 0, at); if (!x.sharp) g.gain.linearRampToValueAtTime(x.g, at + x.fade); g.gain.setValueAtTime(x.g, Math.max(at + x.fade, x.to + 0.12)); g.gain.linearRampToValueAtTime(0, Math.max(at + x.fade, x.to + 0.12) + x.out); src.connect(g).connect(dest); src.start(at, dest === mixer.music && x.sharp ? PIECES[(x as { track: string }).track]!.loops[0]?.[0]! / SR || 0 : 0); src.stop(Math.max(at + x.fade, x.to + 0.12) + x.out + 0.05);
      }
      const q = 128 / SR; for (let t = q; t < s.dur; t += 1 / 30) { const at = Math.round(t / q) * q; void ctx.suspend(at).then(() => { mixer.duck.hold('speech', film.speaking); mixer.clear(film.speaking, 0); void ctx.resume(); }); }
      const r = await ctx.startRendering(); return [r.getChannelData(0), r.getChannelData(1)];
    };
    const all = await render('alles'), said = band(await render('stimme')), music = band(await render('musik')), fx = band(await render('geraeusche')), rest = music.map((v, i) => v + fx[i]!), total = weighted(all); let sum = 0; for (const v of total) sum += v;
    const lines = s.voice.map((v) => { const a = v.at + 0.12, b = a + v.dur; let worst = 99, when = a, by = ''; const level = mean(said, a, b); for (let t = a; t < b - 0.5; t += 0.1) { const x = mean(said, t, t + 0.5); /* Pausen im Satz zählen nicht */ if (x > level * 0.2) { const r = ratio(x, mean(rest, t, t + 0.5)); if (r < worst) { worst = r; when = round(t - 0.12, 1); by = mean(fx, t, t + 0.5) > mean(music, t, t + 0.5) ? 'Geräusch' : 'Musik'; } } } return { name: v.name, at: v.at, over: ratio(level, mean(rest, a, b)), worst, when, by }; });
    const cues = s.cues.filter((c) => !/^(foot|step)_/.test(c.snd) && !s.voice.some((v) => c.at > v.at - 0.2 && c.at < v.at + v.dur)).map((c) => ({ snd: c.snd, at: c.at, over: Math.max(...[0, 0.15, 0.3, 0.45].map((d) => ratio(mean(fx, c.at + 0.12 + d, c.at + 0.27 + d), mean(music, c.at + 0.12 + d, c.at + 0.27 + d)))) }));
    // längste Stille am Ausgang
    let hush = 0, run = 0; for (let t = 0; t < s.dur - 1; t += 0.1) { run = -0.691 + 10 * Math.log10(mean(total, t, t + 0.1) + 1e-12) < -45 ? run + 0.1 : 0; hush = Math.max(hush, run); }
    out.push({ id, loud: round(-0.691 + 10 * Math.log10(sum / total.length), 1), peak: round(truePeak(all)), missing: [...s.cues.map((c) => c.snd), ...s.beds.map((b) => b.snd).filter((b) => !b.startsWith('bed_'))].filter((n) => !MANIFEST.sfx[n]?.length), lines, cues, hush: round(hush, 1) });
  }
  return out;
}
