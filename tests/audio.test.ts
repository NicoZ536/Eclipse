import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { AudioApi, GameSession, ScreenId } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { newProfile } from '../src/meta/profile';
import { createAudio, voiceKey } from '../src/audio/Audio';
import { MANIFEST } from '../src/audio/manifest';
import { Player } from '../src/audio/player';
import { RECIPES, renderRecipe } from '../src/audio/synth';

// ---- Nachbildung der Browserteile. Audio-Elemente verlangen wie iOS je Element einmal play() innerhalb einer Geste.
let gesture = false, ctx: FakeCtx, els: FakeAudio[], started: { file: string; src: any }[], pans: number[], fetches: string[];
/** Datei -> Status, 'offline' oder Verzögerung über ein Promise */ let net: Record<string, number | 'offline' | Promise<void>>;
const node = () => ({ gain: { value: 1, setTargetAtTime(v: number) { this.value = v; } }, connect: (n: any) => n, disconnect() {}, threshold: {}, ratio: {} });
class FakeCtx extends EventTarget {
  state = 'suspended'; currentTime = 1; sampleRate = 8000; destination = {}; refuse = false; resumes = 0;
  constructor() { super(); ctx = this; }
  set(s: string) { if (this.state !== s) { this.state = s; this.dispatchEvent(new Event('statechange')); } }
  async resume() { this.resumes++; if (this.refuse) throw new Error('InvalidStateError'); this.set('running'); } async suspend() { this.set('suspended'); }
  createGain = node; createDynamicsCompressor = node; createMediaElementSource = node;
  createStereoPanner() { const p = { ...node(), pan: { set value(v: number) { pans.push(v); } } }; return p; }
  createBuffer(_c: number, n: number) { const d = new Float32Array(n); return { getChannelData: () => d }; }
  createBufferSource() { const s: any = { buffer: null, disconnect() {}, playbackRate: {}, connect: (n: any) => n, onended: null, stopped: false, start() { started.push({ file: s.buffer.file ?? 'synth', src: s }); }, stop() { s.stopped = true; } }; return s; }
  async decodeAudioData(raw: any) { if (raw === 'kaputt') throw new Error('EncodingError'); return { file: raw }; }
}
class FakeAudio extends EventTarget {
  paused = true; ended = false; loop = false; preload = ''; currentTime = 0; readyState = 4; error: any = null; allowed = false; busy = false; plays = 0; src: string;
  constructor(src = '') { super(); this.src = src; els.push(this); }
  async play() { this.plays++; if (this.busy || (!this.allowed && !gesture)) throw new DOMException('', 'NotAllowedError'); this.allowed = true; this.paused = false; } pause() { this.paused = true; }
  removeAttribute() { this.src = ''; } load() {}
}
let doc: EventTarget & { hidden: boolean };
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const tap = async (a: AudioApi) => { gesture = true; a.unlock(); gesture = false; await flush(); };
const hide = async (v: boolean) => { doc.hidden = v; doc.dispatchEvent(new Event('visibilitychange')); await flush(); };
const playing = () => els.filter((e) => !e.paused && !e.src.startsWith('data:')).map((e) => e.src.split('/').pop());
const hero = (o: any = {}) => ({ id: 1, kind: 'player', defId: 'guardian', x: 0, z: 0, vx: 0, vz: 0, level: 3, action: null, dead: false, setup: { abilities: ['shield_bash'], ultimate: 'none' }, ...o });
const session = (a = hero(), region = 'woods') => ({ localId: 1, state: { actors: [a], run: { phase: 'active', bossId: 0 }, spec: { regionId: region } } }) as unknown as GameSession;
const frames = async (a: AudioApi, g: GameSession | null, screen: ScreenId, n: number, dt = 0.1) => { for (let i = 0; i < n; i++) { ctx.currentTime += dt; a.update(g, screen, dt); } await flush(); };
const cast = { type: 'cast', actorId: 1, ability: 'shield_bash', phase: 'active' } as SimEvent, dialog = (text: string, id = 'd') => ({ type: 'dialog', playerId: 1, dialog: { id, title: '', text, options: [] } }) as unknown as SimEvent;
const files = () => started.filter((s) => s.file !== 'synth').map((s) => s.file);

beforeEach(() => {
  gesture = false; els = []; started = []; pans = []; fetches = []; net = {}; doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('window', Object.assign(new EventTarget(), { AudioContext: FakeCtx, Audio: FakeAudio })); vi.stubGlobal('document', doc); vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (u: string) => { const f = u.split('/').pop()!; fetches.push(f); const n = net[f]; if (n instanceof Promise) await n; if (n === 'offline') throw new TypeError('Failed to fetch'); const status = typeof n === 'number' ? n : 200; return { ok: status < 400, status, arrayBuffer: async () => (f.startsWith('kaputt') ? 'kaputt' : f) }; });
});
afterEach(() => { for (const k of ['sfx', 'music', 'ambience', 'voice'] as const) for (const n of Object.keys(MANIFEST[k])) delete MANIFEST[k][n]; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Musik und Ambiente (iOS-Regel: Geste je Element)', () => {
  beforeEach(() => { Object.assign(MANIFEST.music, { title: 'title.mp3', woods: 'woods.mp3', boss: 'boss.mp3', victory: 'victory.mp3' }); MANIFEST.ambience.woods = 'wind.mp3'; });
  it('startet nach der ersten Berührung und übersteht jeden Titelwechsel ohne weitere Geste', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 5); expect(playing()).toEqual(['title.mp3']);
    const g = session(); await frames(a, g, 'game', 80); expect(playing().sort()).toEqual(['wind.mp3', 'woods.mp3']);
    (g.state as any).run.bossId = 9; (g.state.actors as any[]).push({ ...hero(), id: 9, defId: 'unbekannt' }); await frames(a, g, 'game', 80); expect(playing().sort()).toEqual(['boss.mp3', 'wind.mp3']);
    expect(els).toHaveLength(4);
  });
  it('holt eine abgelehnte Wiedergabe bei der nächsten Geste nach', async () => {
    const a = createAudio(); a.unlock(); await flush(); await frames(a, null, 'title', 3); expect(playing()).toEqual([]); // pointerdown gilt bei Touch nicht als Geste
    await tap(a); expect(playing()).toEqual(['title.mp3']);
  });
  it('setzt ein von iOS angehaltenes Element bei der nächsten Berührung fort', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 3); els.forEach((e) => e.pause()); await tap(a); expect(playing()).toEqual(['title.mp3']);
  });
  it('schweigt im Hintergrund und kehrt danach von selbst zurück', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 3); await hide(true); expect(playing()).toEqual([]); expect(ctx.state).toBe('suspended'); await tap(a); expect(playing()).toEqual([]);
    await hide(false); expect(ctx.state).toBe('running'); expect(playing()).toEqual(['title.mp3']);
  });
  it('kehrt nach einem Anruf ohne visibilitychange zurück, auch wenn resume() zuerst ablehnt', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 3); els.forEach((e) => e.pause()); ctx.refuse = true; ctx.set('interrupted'); await frames(a, null, 'title', 40); expect(ctx.state).toBe('interrupted'); expect(ctx.resumes).toBeLessThan(6);
    ctx.refuse = false; await frames(a, null, 'title', 20); expect(ctx.state).toBe('running'); expect(playing()).toEqual(['title.mp3']);
  });
  it('kehrt auch zurück, wenn die Elemente nach dem Anruf später frei werden als der Kontext', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 3); els.forEach((e) => { e.pause(); e.busy = true; }); ctx.set('interrupted'); ctx.set('running'); await frames(a, null, 'title', 5); expect(playing()).toEqual([]);
    els.forEach((e) => (e.busy = false)); await frames(a, null, 'title', 20); expect(playing()).toEqual(['title.mp3']); els.forEach((e) => e.pause()); await frames(a, null, 'title', 40); expect(playing()).toEqual([]); // vom Nutzer angehalten
  });
  it('stößt einen Kontext mit stehender Uhr neu an', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 20); const n = ctx.resumes; for (let i = 0; i < 40; i++) a.update(null, 'title', 0.1); await flush(); expect(ctx.resumes).toBeGreaterThan(n); expect(ctx.state).toBe('running');
  });
  it('nimmt bei einem dritten Titel während der Blende das leisere Element', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 60); const g = session(); await frames(a, g, 'game', 2); (g.state as any).run.phase = 'victory'; await frames(a, g, 'game', 1);
    expect(playing().sort()).toEqual(['title.mp3', 'victory.mp3', 'wind.mp3']); expect(els.find((e) => e.src.endsWith('victory.mp3'))!.loop).toBe(false);
  });
  it('fragt eine fehlende Musikdatei nicht in jedem Bild neu an', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 1); const el = els.find((e) => e.src.endsWith('title.mp3'))!; el.error = { code: 4, message: '' }; el.dispatchEvent(new Event('error')); const n = el.plays;
    await frames(a, null, 'title', 50); expect(playing()).toEqual([]); expect(els.reduce((s, e) => s + (e.src.endsWith('title.mp3') ? 1 : 0), 0)).toBe(0); expect(el.plays).toBe(n);
  });
  it('legt ohne Musikdateien keine Elemente an, der prozedurale Klang trägt', async () => {
    for (const k of Object.keys(MANIFEST.music)) delete MANIFEST.music[k]; delete MANIFEST.ambience.woods;
    const a = createAudio(); await tap(a); a.handle(cast, session()); await frames(a, session(), 'game', 3); expect(els).toHaveLength(0); expect(fetches).toEqual([]); expect(started.map((s) => s.file)).toEqual(['synth']);
  });
});

describe('Klangdateien', () => {
  const hits = async (a: AudioApi, n: number) => { for (let i = 0; i < n; i++) { ctx.currentTime += 0.1; a.ui('click'); started.at(-1)?.src.onended?.(); await flush(); } };
  it('ruft fehlende und unbrauchbare Dateien nur einmal ab und wählt nur geladene Varianten', async () => {
    MANIFEST.sfx.click = ['fehlt.mp3', 'kaputt.mp3', 'ok.mp3']; net['fehlt.mp3'] = 404; const a = createAudio(); await tap(a); await hits(a, 60);
    expect(fetches.sort()).toEqual(['fehlt.mp3', 'kaputt.mp3', 'ok.mp3']); expect(started).toHaveLength(60); expect(files()).toHaveLength(60);
  });
  it('versucht es nach Netzfehlern mit wachsender Wartezeit erneut', async () => {
    let now = 1e6; vi.spyOn(performance, 'now').mockImplementation(() => now); MANIFEST.sfx.click = ['c.mp3']; net['c.mp3'] = 'offline'; const a = createAudio(); await tap(a); await hits(a, 20); expect(fetches).toHaveLength(1);
    now += 5000; await hits(a, 20); expect(fetches).toHaveLength(2); now += 5000; await hits(a, 5); expect(fetches).toHaveLength(2); delete net['c.mp3']; now += 5000; await hits(a, 5); expect(fetches).toHaveLength(3); expect(files().length).toBeGreaterThan(0);
  });
  it('spielt für Fähigkeiten den allgemeinen Klang, bis die eigene Datei da ist oder falls sie fehlt', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; let go!: () => void; net['bash.mp3'] = new Promise((r) => (go = r)); const g = session(), a = createAudio(); await tap(a);
    await frames(a, g, 'game', 1); expect(fetches).toContain('bash.mp3'); // beim Betreten der Welt vorgeladen
    a.handle(cast, g); expect(started.map((s) => s.file)).toEqual(['synth']); go(); await flush(); ctx.currentTime += 1; a.handle(cast, g); expect(files()).toEqual(['bash.mp3']);
  });
  it('lädt Fähigkeitsklänge auch nach einem Wechsel im Lager und beim Koop-Gast vor', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; MANIFEST.sfx.ab_neu = ['neu.mp3']; const h = hero(), a = createAudio(); await tap(a); await frames(a, session(h), 'game', 3); expect(fetches).toEqual(['bash.mp3']);
    h.setup = { abilities: ['neu'], ultimate: 'none' }; await frames(a, session(h), 'game', 3); expect(fetches).toEqual(['bash.mp3', 'neu.mp3']);
    const b = createAudio(), g = session(); (g.state as any).actors = []; fetches = []; await tap(b); await frames(b, g, 'game', 3); expect(fetches).toEqual([]); g.state.actors.push(hero({ setup: null }) as any); await frames(b, g, 'game', 3); expect(fetches).toEqual(['bash.mp3']);
  });
  it('rechnet Ersatzklänge erst, wenn sie erklingen, nicht für die ganze Ausrüstung beim Betreten', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; for (const n of ['click', 'hit', 'swing_light', 'dodge']) MANIFEST.sfx[n] = [`${n}.mp3`]; net['bash.mp3'] = new Promise(() => {});
    const a = createAudio(), g = session(); await tap(a); const made = vi.spyOn(ctx, 'createBuffer'); await frames(a, g, 'game', 3); expect(made).not.toHaveBeenCalled(); expect(fetches).toContain('bash.mp3');
    a.handle(cast, g); expect(made).toHaveBeenCalledTimes(1); ctx.currentTime += 1; a.handle(cast, g); expect(made).toHaveBeenCalledTimes(1); expect(started).toHaveLength(2);
  });
  it('lädt seltene lange Klänge zuletzt vor', async () => {
    MANIFEST.sfx.levelup = ['levelup.mp3']; MANIFEST.sfx.hit = ['hit.mp3']; const a = createAudio(); await tap(a); fetches = []; await frames(a, session(), 'game', 5); expect(fetches.at(-1)).toBe('levelup.mp3');
  });
  it('bleibt bei 404 einer Fähigkeitsdatei hörbar', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; net['bash.mp3'] = 404; const g = session(), a = createAudio(); await tap(a); for (let i = 0; i < 5; i++) { ctx.currentTime += 1; a.handle(cast, g); await flush(); } expect(started).toHaveLength(5);
  });
});

describe('Sprache', () => {
  const voiced = (...t: string[]) => { for (const x of t) MANIFEST.voice[voiceKey(x)] = `${x}.mp3`; }, bark = (text: string) => ({ type: 'bark', actorId: 1, text }) as SimEvent;
  const slow = (f: string) => { let go!: () => void; net[f] = new Promise((r) => (go = r)); return async () => { go(); await flush(); }; };
  it('verwirft eine überholte Zeile, die spät geladen ist', async () => {
    voiced('A', 'B'); const go = slow('A.mp3'), g = session(), a = createAudio(); await tap(a); a.handle(dialog('A'), g); a.handle(dialog('B'), g); await flush(); await go(); expect(files()).toEqual(['B.mp3']); expect(started.find((s) => s.file === 'B.mp3')!.src.stopped).toBe(false);
  });
  it('spricht eine während des Ladens erneut angeforderte Zeile genau einmal', async () => {
    voiced('A'); const go = slow('A.mp3'), g = session(), a = createAudio(); await tap(a); a.handle(dialog('A'), g); a.handle(dialog('A'), g); await go(); expect(files()).toEqual(['A.mp3']); expect(fetches).toEqual(['A.mp3']);
  });
  it.each<[string, (a: AudioApi, g: GameSession) => void, boolean]>([
    ['eigenes dialogClose', (a, g) => a.handle({ type: 'dialogClose', playerId: 1, id: 'd' }, g), true], ['nicht vertonte Folgezeile', (a, g) => a.handle(dialog('stumm'), g), true], ['Titelbild', (a) => a.update(null, 'title', 0.1), true], ['Laufende', (a, g) => a.handle({ type: 'runEnd', victory: true }, g), true],
    ['dialogClose des Mitspielers', (a, g) => a.handle({ type: 'dialogClose', playerId: 2, id: 'd' }, g), false], ['vertonter Zuruf', (a, g) => a.handle(bark('Z'), g), false], ['stummer Zuruf', (a, g) => a.handle(bark('stumm'), g), false],
  ])('Dialogstimme bei: %s', async (_n, act, stops) => {
    voiced('A', 'L', 'Z'); const go = slow('L.mp3'), g = session(), a = createAudio(); await tap(a); a.update(g, 'game', 0.1); a.handle(dialog('A'), g); await flush(); act(a, g); await flush(); expect(started.find((s) => s.file === 'A.mp3')!.src.stopped).toBe(stops); expect(files()).toEqual(['A.mp3']);
    a.update(g, 'game', 0.1); a.handle(dialog('L'), g); act(a, g); await go(); expect(files()).toEqual(stops ? ['A.mp3'] : ['A.mp3', 'L.mp3']);
  });
  it('behält die Dialogstimme, die im ersten Bild einer neuen Sitzung beginnt', async () => {
    voiced('A', 'B'); const a = createAudio(); await tap(a); const g1 = session(), g2 = session(); a.handle(dialog('A'), g1); a.update(g1, 'game', 0.1); await flush(); a.handle(dialog('B'), g2); a.update(g2, 'game', 0.1); await flush();
    expect(files()).toEqual(['A.mp3', 'B.mp3']); expect(started.filter((s) => s.file !== 'synth').map((s) => s.src.stopped)).toEqual([true, false]);
  });
  it('meldet dem Mischer, wann gesprochen wird', async () => {
    voiced('A'); const talk = vi.spyOn(Player.prototype, 'talk'), g = session(), a = createAudio(); await tap(a); await frames(a, g, 'game', 1); expect(talk).toHaveBeenLastCalledWith(false);
    a.handle(dialog('A'), g); await flush(); await frames(a, g, 'game', 1); expect(talk).toHaveBeenLastCalledWith(true); a.handle({ type: 'dialogClose', playerId: 1, id: 'd' }, g); await frames(a, g, 'game', 1); expect(talk).toHaveBeenLastCalledWith(false);
  });
  it('hält höchstens sechs dekodierte Zeilen', async () => {
    const t = Array.from({ length: 7 }, (_, i) => `Z${i}`); voiced(...t); const g = session(), a = createAudio(); await tap(a); for (const x of t) { a.handle(dialog(x), g); await flush(); } expect(fetches).toHaveLength(7);
    a.handle(dialog('Z6'), g); await flush(); expect(fetches).toHaveLength(7); a.handle(dialog('Z0'), g); await flush(); expect(fetches).toHaveLength(8);
  });
});

describe('Held und Kamera', () => {
  it('Schritte folgen der Strecke: Pause, Wand und Sprünge bleiben still', async () => {
    const h = hero({ vx: 5 }), g = session(h), a = createAudio(); await tap(a); await frames(a, g, 'game', 50); expect(started).toHaveLength(0);
    h.x += 30; await frames(a, g, 'game', 1); expect(started).toHaveLength(0);
    for (let i = 0; i < 50; i++) { h.x += 0.5; await frames(a, g, 'game', 1); } expect(started.length).toBeGreaterThanOrEqual(8); expect(started.length).toBeLessThanOrEqual(14);
  });
  it('Fanfare nur bei echtem Aufstieg, nicht beim Charakterwechsel', async () => {
    const a = createAudio(); await tap(a); await frames(a, session(), 'game', 2); await frames(a, null, 'title', 1); await frames(a, session(hero({ level: 20 })), 'game', 2); expect(started).toHaveLength(0);
    await frames(a, null, 'result', 1); await frames(a, session(hero({ level: 21 })), 'game', 2); expect(started).toHaveLength(1);
  });
  it.each([0, Math.PI / 2, Math.PI, 2.5])('Panorama folgt der Kameradrehung %f', async (turn) => {
    const yaw = Math.PI * 1.25 + turn, at = (s: number) => ({ x: -Math.cos(yaw) * s, z: Math.sin(yaw) * s });
    for (const viaSettings of [true, false]) {
      pans = []; const a = createAudio(viaSettings ? undefined : () => yaw); if (viaSettings) a.applySettings({ ...newProfile().settings, cameraYaw: turn }); await tap(a);
      const g = session(); for (const s of [8, -8]) { ctx.currentTime += 1; a.handle({ type: 'parry', srcId: 1, dstId: 2, ...at(s) }, g); } expect(pans[0]).toBeCloseTo(0.5, 2); expect(pans[1]).toBeCloseTo(-0.5, 2);
    }
  });
});

it.each([16000, 22050, 24000, 32000, 44100, 48000])('Alle Rezepte sind bei %i Hz endlich und nicht übersteuert', (rate) => {
  // Fester Zufall ohne Spion (der wäre je Abtastwert zu langsam). Gekürzte Dauer: der Frequenzverlauf des Filters bleibt derselbe.
  const random = Math.random; let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    for (const [name, r] of Object.entries(RECIPES)) {
      const dur = Math.min(0.3, r.dur), n = Math.ceil(dur * rate), d = new Float32Array(n); renderRecipe({ sampleRate: rate, createBuffer: () => ({ getChannelData: () => d }) } as any, { ...r, dur });
      let bad = 0, loud = 0; for (const v of d) { if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > 0.99) loud++; } expect(bad, name).toBe(0); expect(loud / n, name).toBeLessThan(0.01);
    }
  } finally { Math.random = random; }
});

it('Ein reiner Tonklang entspricht Wert für Wert der ausgeschriebenen Rechnung', () => {
  for (const name of ['levelup', 'shrine', 'downed', 'gold']) {
    const r = RECIPES[name]!, sr = 48000, n = Math.ceil(r.dur * sr), d = new Float32Array(n); renderRecipe({ sampleRate: sr, createBuffer: () => ({ getChannelData: () => d }) } as any, r); const ph = r.tones!.map(() => 0); let off = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = t / r.dur, env = Math.min(1, t / Math.max(0.003, r.attack ?? 0.004)) * Math.pow(1 - k, 2.2); let v = 0;
      r.tones!.forEach(([w, a, b, g], j) => { ph[j] = (ph[j]! + (a * Math.pow(b / a, k)) / sr) % 1; const p = ph[j]!; v += g * (w === 'sine' ? Math.sin(p * 6.2832) : 1 - 4 * Math.abs(p - 0.5)); }); off = Math.max(off, Math.abs(d[i]! - Math.tanh(v * env * 1.2)));
    }
    expect(off, name).toBeLessThan(0.001);
  }
});
