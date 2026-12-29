import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { AudioApi, GameSession, ScreenId } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { newProfile } from '../src/meta/profile';
import { createAudio } from '../src/audio/Audio';
import { MANIFEST } from '../src/audio/manifest';
import { Ducking } from '../src/audio/ducking';
import { RECIPES, renderRecipe } from '../src/audio/synth';
import { factories, node } from './audio.kit';

// ---- Nachbildung der Browserteile. Audio-Elemente verlangen wie iOS je Element einmal play() innerhalb einer Geste.
let gesture = false, ctx: FakeCtx, els: FakeAudio[], started: { file: string; src: any }[], pans: number[], fetches: string[];
/** Datei -> Status, 'offline' oder Verzögerung über ein Promise */ let net: Record<string, number | 'offline' | Promise<void>>;
class FakeCtx extends EventTarget {
  state = 'suspended'; currentTime = 1; sampleRate = 8000; destination = {}; refuse = false; resumes = 0;
  constructor() { super(); Object.assign(this, factories(), { createStereoPanner: () => node({ pan: { set value(v: number) { pans.push(v); } } }) }); ctx = this; }
  set(s: string) { if (this.state !== s) { this.state = s; this.dispatchEvent(new Event('statechange')); } }
  async resume() { this.resumes++; if (this.refuse) throw new Error('InvalidStateError'); this.set('running'); } async suspend() { this.set('suspended'); }
  createBuffer(_c: number, n: number) { const d = new Float32Array(n); return { numberOfChannels: 1, getChannelData: () => d }; }
  createBufferSource() { const s: any = { buffer: null, disconnect() {}, playbackRate: {}, connect: (n: any) => n, onended: null, stopped: false, loop: false, start() { started.push({ file: s.buffer.file ?? 'synth', src: s }); }, stop() { s.stopped = true; } }; return s; }
  async decodeAudioData(raw: any) { if (raw === 'kaputt') throw new Error('EncodingError'); return { file: raw, numberOfChannels: 1 }; }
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
const hero = (o: any = {}) => ({ id: 1, kind: 'player', defId: 'guardian', x: 0, z: 0, vx: 0, vz: 0, level: 3, action: null, dead: false, downed: false, team: 'heroes', boss: null, facing: 0, radius: 0.5, statuses: [], cooldowns: {}, stats: { maxHp: 100, maxStamina: 100 }, hp: 100, stamina: 100, ult: 0, shield: 0, setup: { abilities: ['shield_bash'], ultimate: 'none' }, ...o });
const session = (a = hero(), region = 'woods') => ({ localId: 1, state: { zones: [], projectiles: [], actors: [a], run: { phase: 'active', bossId: 0 }, spec: { regionId: region } } }) as unknown as GameSession;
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
  it('klingt auf einer 120-Hz-Anzeige genauso, auch wenn nur jedes zweite Bild zählt', async () => {
    const a = createAudio(); await tap(a); await frames(a, null, 'title', 60, 1 / 120); expect(playing()).toEqual(['title.mp3']); await frames(a, session(), 'game', 960, 1 / 120); expect(playing().sort()).toEqual(['wind.mp3', 'woods.mp3']);
  });
  it('holt eine abgelehnte Wiedergabe bei der nächsten Geste nach', async () => {
    const a = createAudio(); a.unlock(); await flush(); await frames(a, null, 'title', 3); expect(playing()).toEqual([]); // pointerdown gilt bei Touch nicht als Geste
    await tap(a); expect(playing()).toEqual(['title.mp3']);
  });
  describe('Umgebungston am iPhone', () => {
    const phone = (session: object | undefined) => { let before: unknown = null; const C = FakeCtx; vi.stubGlobal('navigator', { audioSession: session }); vi.stubGlobal('window', Object.assign(new EventTarget(), { Audio: FakeAudio, AudioContext: class extends C { constructor() { super(); before = (session as any)?.type; } } })); return () => before; };
    it('meldet sich vor dem ersten Kontext als Umgebungston an; Entsperren, Hintergrund und Anruf gehen weiter', async () => {
      const session = { type: 'auto' }, before = phone(session), a = createAudio(); expect(session.type).toBe('auto'); await tap(a); expect(before()).toBe('ambient'); await frames(a, null, 'title', 3); expect(playing()).toEqual(['title.mp3']);
      await hide(true); expect([ctx.state, playing()]).toEqual(['suspended', []]); await hide(false); expect([ctx.state, playing()]).toEqual(['running', ['title.mp3']]);
      els.forEach((e) => e.pause()); ctx.refuse = true; ctx.set('interrupted'); await frames(a, null, 'title', 20); ctx.refuse = false; await frames(a, null, 'title', 20); expect([ctx.state, playing(), session.type]).toEqual(['running', ['title.mp3'], 'ambient']);
    });
    it('ohne diese Schnittstelle, oder wenn sie ablehnt, klingt alles wie bisher', async () => { for (const s of [undefined, { get type() { return 'auto'; }, set type(_v) { throw new TypeError(); } }]) { els = []; phone(s); const a = createAudio(); await tap(a); await frames(a, null, 'title', 3); expect(playing()).toEqual(['title.mp3']); } });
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
    MANIFEST.sfx.ui_tap = ['fehlt.mp3', 'kaputt.mp3', 'ok.mp3']; net['fehlt.mp3'] = 404; const a = createAudio(); await tap(a); await hits(a, 60);
    expect(fetches.sort()).toEqual(['fehlt.mp3', 'kaputt.mp3', 'ok.mp3']); expect(started).toHaveLength(60); expect(files()).toHaveLength(60);
  });
  it('versucht es nach Netzfehlern mit wachsender Wartezeit erneut', async () => {
    let now = 1e6; vi.spyOn(performance, 'now').mockImplementation(() => now); MANIFEST.sfx.ui_tap = ['c.mp3']; net['c.mp3'] = 'offline'; const a = createAudio(); await tap(a); await hits(a, 20); expect(fetches).toHaveLength(1);
    now += 5000; await hits(a, 20); expect(fetches).toHaveLength(2); now += 5000; await hits(a, 5); expect(fetches).toHaveLength(2); delete net['c.mp3']; now += 5000; await hits(a, 5); expect(fetches).toHaveLength(3); expect(files().length).toBeGreaterThan(0);
  });
  it('spielt für Fähigkeiten den allgemeinen Klang, bis die eigene Datei da ist oder falls sie fehlt', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; let go!: () => void; net['bash.mp3'] = new Promise((r) => (go = r)); const g = session(), a = createAudio(); await tap(a);
    await frames(a, g, 'game', 1); expect(fetches).toContain('bash.mp3'); // beim Betreten der Welt vorgeladen
    a.handle(cast, g); expect(started.map((s) => s.file)).toEqual(['synth']); go(); await flush(); ctx.currentTime += 1; a.handle(cast, g); expect(files()).toEqual(['bash.mp3']);
  });
  it('lädt Fähigkeitsklänge auch nach einem Wechsel im Lager und beim Koop-Gast vor', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; MANIFEST.sfx.ab_miststep = ['neu.mp3']; const h = hero(), a = createAudio(); await tap(a); await frames(a, session(h), 'game', 3); expect(fetches).toEqual(['bash.mp3']);
    h.setup = { abilities: ['miststep'], ultimate: 'none' }; await frames(a, session(h), 'game', 3); expect(fetches).toEqual(['bash.mp3', 'neu.mp3']);
    const b = createAudio(), g = session(); (g.state as any).actors = []; fetches = []; await tap(b); await frames(b, g, 'game', 3); expect(fetches).toEqual([]); g.state.actors.push(hero({ setup: null }) as any); await frames(b, g, 'game', 3); expect(fetches).toEqual(['bash.mp3']);
  });
  it('rechnet Ersatzklänge erst, wenn sie erklingen, nicht für die ganze Ausrüstung beim Betreten', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; for (const n of ['ui_tap', 'bd_light', 'swing_light', 'dodge']) MANIFEST.sfx[n] = [`${n}.mp3`]; net['bash.mp3'] = new Promise(() => {});
    const a = createAudio(), g = session(); await tap(a); const made = vi.spyOn(ctx, 'createBuffer'); await frames(a, g, 'game', 3); expect(made).not.toHaveBeenCalled(); expect(fetches).toContain('bash.mp3');
    a.handle(cast, g); expect(made).toHaveBeenCalledTimes(1); ctx.currentTime += 1; a.handle(cast, g); expect(made).toHaveBeenCalledTimes(1); expect(started).toHaveLength(2);
  });
  it('lädt Seltenes zuletzt vor', async () => {
    MANIFEST.sfx.legendary = ['legendary.mp3']; MANIFEST.sfx.bd_light = ['hit.mp3']; const a = createAudio(); await tap(a); fetches = []; await frames(a, session(), 'game', 5); expect(fetches.at(-1)).toBe('legendary.mp3');
  });
  it('dekodiert im Kampf nie zwei zugleich und höchstens eine Datei je 50 ms: Gebrauchtes zuerst, bis dahin klingt der Ersatz', async () => {
    const go: (() => void)[] = [], g = session(), fight = (on: boolean) => { (g.state as any).mood = { danger: on ? 0.8 : 0, eclipse: 0 }; }, names = ['bd_light', 'bd_crit', 'hurt_body', 'guard_hit', 'pr_hit', 'dg_red', 'bd_heavy', 'slam', 'heal', 'dodge', 'spawn', 'potion']; for (const [i, n] of names.entries()) { MANIFEST.sfx[n] = [`f${i}.mp3`]; net[`f${i}.mp3`] = new Promise((r) => (go[i] = r)); }
    const a = createAudio(); await tap(a); fight(false); await frames(a, g, 'game', 1, 1 / 60); fight(true); const at: number[] = []; let open = 0, most = 0; const real = ctx.decodeAudioData.bind(ctx); vi.spyOn(ctx, 'decodeAudioData').mockImplementation((async (b: any) => { at.push(ctx.currentTime); most = Math.max(most, ++open); await Promise.resolve(); open--; return real(b); }) as any);
    const step = async (n: number) => { for (let i = 0; i < n; i++) { a.handle({ type: 'heal', dstId: 1, srcId: 1, amount: 50 } as unknown as SimEvent, g); await frames(a, g, 'game', 1, 1 / 60); } };
    await step(5); expect(started.some((s) => s.file === 'synth')).toBe(true); expect(at).toHaveLength(0); for (const f of go) f(); await step(65); expect(started.some((s) => s.file === 'f8.mp3')).toBe(true); await step(300);
    expect(new Set(fetches).size).toBe(12); expect(fetches).toHaveLength(12); expect(at).toHaveLength(12); expect(most).toBe(1); for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(0.045);
  });
  it('wer mitten in einen Kampf gerät, lädt die ersten Sekunden weiter statt stumm zu bleiben', async () => {
    const g = session(), names = ['bd_light', 'bd_crit', 'hurt_body', 'guard_hit', 'pr_hit', 'dg_red', 'bd_heavy', 'slam', 'heal', 'dodge', 'spawn', 'potion']; (g.state as any).mood = { danger: 0.8, eclipse: 0 }; for (const n of names) MANIFEST.sfx[n] = [`${n}.mp3`];
    const a = createAudio(); await tap(a); for (let i = 0; i < 20; i++) await frames(a, g, 'game', 1, 1 / 60); expect(new Set(fetches).size).toBe(12); expect(fetches).toHaveLength(12);
  });
  it('ein Name ohne Datei und ohne Ersatz bleibt stumm und meldet sich genau einmal', async () => {
    const a = createAudio(), g = session(); await tap(a); vi.mocked(console.warn).mockClear(); (g.state as any).gates = []; for (let i = 0; i < 5; i++) { ctx.currentTime += 1; a.handle({ type: 'ping', x: 0, z: 0, playerId: 2 } as unknown as SimEvent, g); a.ui('hover'); }
    const told = vi.mocked(console.warn).mock.calls.filter((c) => String(c[0]).startsWith('Klang fehlt')).map((c) => c[1]); expect(new Set(told).size).toBe(told.length);
  });
  it('bleibt bei 404 einer Fähigkeitsdatei hörbar', async () => {
    MANIFEST.sfx.ab_shield_bash = ['bash.mp3']; net['bash.mp3'] = 404; const g = session(), a = createAudio(); await tap(a); for (let i = 0; i < 5; i++) { ctx.currentTime += 1; a.handle(cast, g); await flush(); } expect(started).toHaveLength(5);
  });
});

describe('Laute', () => {
  /** Personen mit genau einem Laut; ihr Name ist zugleich der Text der Zeile */ const voiced = (...t: string[]) => { for (const x of t) MANIFEST.voice[x] = { neutral: [`${x}.mp3`] }; }, line = (who: string, id = 'd', o: object = {}) => ({ type: 'dialog', playerId: 1, dialog: { id, title: '', text: who, who, options: [], ...o } }) as unknown as SimEvent;
  const cast = (g: GameSession, id: number, defId: string, boss = false) => { (g.state.actors as any[]).push({ ...hero(), id, kind: boss ? 'enemy' : 'companion', defId, boss: boss ? { id: defId, phase: 1 } : null }); }, bark = (actorId: number, text = '…', o: object = {}) => ({ type: 'bark', actorId, text, ...o }) as SimEvent;
  const slow = (f: string) => { let go!: () => void; net[f] = new Promise((r) => (go = r)); return async () => { go(); await flush(); }; }, stopped = (f: string) => started.find((s) => s.file === f)!.src.stopped;
  it('verwirft den Laut einer überholten Zeile, der spät geladen ist', async () => {
    voiced('A', 'B'); const go = slow('A.mp3'), g = session(), a = createAudio(); await tap(a); a.handle(line('A'), g); a.handle(line('B'), g); await flush(); await go(); expect(files()).toEqual(['B.mp3']); expect(stopped('B.mp3')).toBe(false);
  });
  it('bricht die Sperre des Telefons das Dekodieren ab, hat die Person danach ihre Stimme wieder; läuft ein Laut dabei, klingt er weiter und nicht doppelt', async () => {
    let ms = 1000; vi.spyOn(performance, 'now').mockImplementation(() => ms); voiced('A', 'B'); const g = session(), a = createAudio(); await tap(a); await frames(a, g, 'game', 1); const good = ctx.decodeAudioData; ctx.decodeAudioData = async () => { throw new Error('EncodingError'); }; await hide(true); a.handle(line('A'), g); await flush(); expect(files()).toEqual([]);
    ctx.decodeAudioData = good; await hide(false); ms += 5000; ctx.currentTime += 15; a.handle(line('A'), g); await flush(); expect(files()).toEqual(['A.mp3']); await hide(true); await hide(false); await frames(a, g, 'game', 30); expect(files()).toEqual(['A.mp3']); expect(stopped('A.mp3')).toBe(false);
  });
  it('eine während des Ladens erneut gezeigte Zeile macht genau einen Laut', async () => {
    voiced('A'); const go = slow('A.mp3'), g = session(), a = createAudio(); await tap(a); a.handle(line('A'), g); a.handle(line('A'), g); await go(); expect(files()).toEqual(['A.mp3']); expect(fetches).toEqual(['A.mp3']);
  });
  it('begrüßt im Gebäude mit einem Laut, ohne danach Zurufe zu sperren', async () => {
    MANIFEST.voice.talla = { happy: ['h.mp3'] }; voiced('c_healer'); const g = session(), a = createAudio(); await tap(a); cast(g, 5, 'c_healer'); a.handle({ type: 'log' } as never, g); a.greet!('talla', 'happy', 'Da bist du ja!'); await flush(); expect(files()).toEqual(['h.mp3']); expect((a as any).utter.dialog).toBeNull();
  });
  it('nimmt Person und Stimmung aus der Zeile, sonst den Sprecher und neutral', async () => {
    MANIFEST.voice.talla = { neutral: ['n.mp3'], angry: ['a.mp3'] }; const g = session(), a = createAudio(); await tap(a); a.handle(line('talla', 'd', { text: '1', tone: 'angry' }), g); await flush(); a.handle(line('', 'e', { text: '2', who: undefined, speaker: 'Talla' }), g); await flush(); a.handle(line('', 'f', { text: '3', who: undefined, speaker: 'Obelisk' }), g); await flush(); expect(files()).toEqual(['a.mp3', 'n.mp3']); expect(stopped('n.mp3')).toBe(true);
  });
  it.each<[string, (a: AudioApi, g: GameSession) => void, boolean]>([
    ['eigenes dialogClose', (a, g) => a.handle({ type: 'dialogClose', playerId: 1, id: 'd' }, g), false], ['Folgezeile ohne Person', (a, g) => a.handle(dialog('stumm'), g), true], ['Titelbild', (a) => a.update(null, 'title', 0.1), true], ['dialogClose des Mitspielers', (a, g) => a.handle({ type: 'dialogClose', playerId: 2, id: 'd' }, g), false], ['Zuruf im Gespräch', (a, g) => a.handle(bark(5), g), false],
  ])('laufender Laut bei: %s', async (_n, act, stops) => {
    voiced('A', 'Z'); const g = session(), a = createAudio(); cast(g, 5, 'Z'); await tap(a); a.update(g, 'game', 0.1); a.handle(line('A'), g); await flush(); act(a, g); await flush(); expect(stopped('A.mp3')).toBe(stops); expect(files()).toEqual(['A.mp3']);
  });
  it('behält den Laut, der im ersten Bild einer neuen Sitzung beginnt', async () => {
    voiced('A', 'B'); const a = createAudio(); await tap(a); const g1 = session(), g2 = session(); a.handle(line('A'), g1); a.update(g1, 'game', 0.1); await flush(); a.handle(line('B'), g2); a.update(g2, 'game', 0.1); await flush();
    expect(files()).toEqual(['A.mp3', 'B.mp3']); expect(started.filter((s) => s.file !== 'synth').map((s) => s.src.stopped)).toEqual([true, false]);
  });
  it('meldet dem Mischer, wann ein Laut klingt', async () => {
    voiced('A'); const talk = vi.spyOn(Ducking.prototype, 'hold'), last = () => talk.mock.calls.filter((c) => c[0] === 'utter').at(-1)?.[1], g = session(), a = createAudio(); await tap(a); await frames(a, g, 'game', 1); expect(last()).toBe(false);
    a.handle(line('A'), g); await flush(); await frames(a, g, 'game', 1); expect(last()).toBe(true); started.at(-1)!.src.onended(); await frames(a, g, 'game', 1); expect(last()).toBe(false);
  });
  it('Dialog, Zuruf und Bosswort lösen je genau einen Laut aus; ein Boss lässt sich ausklingen, nur sein jüngster wartet, und nur kurz', async () => {
    voiced('A', 'M', 'hollow_stag'); const g = session(), a = createAudio(), end = async () => { started.at(-1)!.src.onended?.(); await flush(); }, say = async (text: string) => { a.handle(bark(9, text), g); await flush(); }, n = () => files().length; cast(g, 5, 'M'); cast(g, 9, 'hollow_stag', true); await tap(a);
    a.handle(line('A'), g); await flush(); expect(files()).toEqual(['A.mp3']); await end(); a.handle({ type: 'dialogClose', playerId: 1, id: 'd' }, g); ctx.currentTime += 1; a.handle(bark(5), g); await flush(); expect(files()).toEqual(['A.mp3', 'M.mp3']); await end(); ctx.currentTime += 1;
    await say('1'); await say('2'); await say('3'); expect(files().slice(2)).toEqual(['hollow_stag.mp3']); await end(); expect(n()).toBe(4); await end(); expect(n()).toBe(4); ctx.currentTime += 1; await say('4'); await say('5'); ctx.currentTime += 3; await end(); expect(n()).toBe(5); // zu spät, der Augenblick ist vorbei
    await say('6'); await say('JETZT!'); expect(n()).toBe(7); a.handle({ type: 'bossDown', bossId: 'hollow_stag' } as unknown as SimEvent, g); expect(started.at(-1)!.src.stopped).toBe(true);
  });
  it('die kleine Datei bleibt im Vorrat: Auch nach vielen anderen lädt sie nicht noch einmal', async () => {
    const t = Array.from({ length: 30 }, (_, i) => `Z${i}`); voiced(...t); const g = session(), a = createAudio(); await tap(a); for (const x of t) { a.handle(line(x), g); await flush(); } expect(fetches).toHaveLength(30); a.handle(line('Z0'), g); await flush(); expect(fetches).toHaveLength(30); expect(files()).toHaveLength(31);
  });
});

describe('Held und Kamera', () => {
  it('Schritte folgen der Strecke: Pause, Wand und Sprünge bleiben still', async () => {
    const h = hero({ vx: 5 }), g = session(h), a = createAudio(); await tap(a); await frames(a, g, 'game', 50); expect(started).toHaveLength(0);
    h.x += 30; await frames(a, g, 'game', 1); expect(started).toHaveLength(0);
    for (let i = 0; i < 50; i++) { h.x += 0.5; await frames(a, g, 'game', 1); } expect(started.length).toBeGreaterThanOrEqual(16); expect(started.length).toBeLessThanOrEqual(18); // 25 m, je Fuß 1,45 m
  });
  it('Fanfare nur bei echtem Aufstieg, nicht beim Charakterwechsel', async () => {
    const a = createAudio(); await tap(a); await frames(a, session(), 'game', 2); await frames(a, null, 'title', 1); await frames(a, session(hero({ level: 20 })), 'game', 2); expect(started).toHaveLength(0);
    await frames(a, null, 'result', 1); await frames(a, session(hero({ level: 21 })), 'game', 2); expect(started).toHaveLength(1);
  });
  it.each([0, Math.PI / 2, Math.PI, 2.5])('Panorama folgt der Kameradrehung %f', async (turn) => {
    const yaw = Math.PI * 1.25 + turn, at = (s: number) => ({ x: -Math.cos(yaw) * s, z: Math.sin(yaw) * s });
    for (const viaSettings of [true, false]) {
      pans = []; const a = createAudio(viaSettings ? undefined : () => yaw); if (viaSettings) a.applySettings({ ...newProfile().settings, cameraYaw: turn }); await tap(a);
      const g = session(); for (const s of [8, -8]) { ctx.currentTime += 1; a.handle({ type: 'fx', fx: 'slam', r: 1, element: 'physical', ...at(s) }, g); } expect(pans[0]).toBeCloseTo(0.5, 2); expect(pans[1]).toBeCloseTo(-0.5, 2);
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
  for (const name of ['ui_talent', 'shrine', 'down_self', 'coin_up']) {
    const r = RECIPES[name]!, sr = 48000, n = Math.ceil(r.dur * sr), d = new Float32Array(n); renderRecipe({ sampleRate: sr, createBuffer: () => ({ getChannelData: () => d }) } as any, r); const ph = r.tones!.map(() => 0); let off = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = t / r.dur, env = Math.min(1, t / Math.max(0.003, r.attack ?? 0.004)) * Math.pow(1 - k, 2.2); let v = 0;
      r.tones!.forEach(([w, a, b, g], j) => { ph[j] = (ph[j]! + (a * Math.pow(b / a, k)) / sr) % 1; const p = ph[j]!; v += g * (w === 'sine' ? Math.sin(p * 6.2832) : 1 - 4 * Math.abs(p - 0.5)); }); off = Math.max(off, Math.abs(d[i]! - Math.tanh(v * env * 1.2)));
    }
    expect(off, name).toBeLessThan(0.001);
  }
});

describe('Höhepunkte', () => {
  const beat = async (a: AudioApi, g: GameSession | null, screen: ScreenId, s: number) => frames(a, g, screen, Math.round(s * 10));
  it('Bosstod: alles verstummt, Schrei, Schlussakkord, lange Stille, dann nur der Ort', async () => {
    Object.assign(MANIFEST.music, { woods: 'woods.mp3', boss: 'boss.mp3' }); Object.assign(MANIFEST.sfx, { bd_light: ['hit.mp3'], boss_hollow_stag_death: ['schrei.mp3'], ak_boss_tod_hollow_stag: ['akkord.mp3'] });
    const a = createAudio(), g = session(), boss = { ...hero(), id: 9, kind: 'enemy', defId: 'hollow_stag', boss: { id: 'hollow_stag', phase: 3 } }; await tap(a); (g.state.actors as any[]).push(boss);
    // Mit dem letzten gebrochenen Siegel liegt schon alles für den Boss bereit
    (g as any).map = { regionId: 'woods', w: 9, h: 9, solid: new Uint8Array(81), fill: new Uint8Array(81), ground: new Uint8Array(81), rooms: [{ id: 0, name: '', x: 4, z: 4, r: 4, type: 'fight', tags: ['key'] }] }; (g.state.run as any).cleared = []; await beat(a, g, 'game', 1); expect(fetches).not.toContain('akkord.mp3'); (g.state.run as any).cleared = [0]; await beat(a, g, 'game', 1); (g.state.run as any).bossId = 9; await beat(a, g, 'game', 4); expect(playing()).toEqual(['boss.mp3']); expect(fetches).toContain('schrei.mp3');
    a.handle({ type: 'hit', srcId: 1, dstId: 9, x: 0, z: 0, amount: 1, element: 'physical', stop: 0.03 } as unknown as SimEvent, g); await frames(a, g, 'game', 1, 1 / 60); const hit = started.find((s) => s.file === 'hit.mp3')!.src; started = []; (g.state.run as any).bossId = 0; (boss as any).dead = true;
    a.handle({ type: 'bossDown', bossId: 'hollow_stag' } as unknown as SimEvent, g); expect(hit.stopped).toBe(true); a.handle({ type: 'death', actorId: 9, kind: 'enemy', boss: true, defId: 'hollow_stag', x: 0, z: 0 } as unknown as SimEvent, g); expect(files()).toEqual(['schrei.mp3']);
    await beat(a, g, 'game', 1); expect(playing()).toEqual([]); expect(files()).toEqual(['schrei.mp3']); await beat(a, g, 'game', 1); expect(files()).toEqual(['schrei.mp3', 'akkord.mp3']); await beat(a, g, 'game', 6); expect(playing()).toEqual([]); await beat(a, g, 'game', 4); expect(playing()).toEqual(['woods.mp3']);
  });
  it('Sieg klingt auf dem Ergebnisbild weiter und nimmt erst danach das Lagerstück', async () => {
    Object.assign(MANIFEST.music, { woods: 'woods.mp3', victory: 'victory.mp3', hub: 'hub.mp3' }); const a = createAudio(), g = session(); await tap(a); await beat(a, g, 'game', 3); (g.state.run as any).phase = 'victory'; await beat(a, g, 'game', 4); expect(playing()).toEqual(['victory.mp3']);
    await beat(a, null, 'result', 5); expect(playing()).toEqual(['victory.mp3']); const el = els.find((e) => e.src.endsWith('victory.mp3'))!; el.ended = true; el.pause(); await beat(a, null, 'result', 4); expect(playing()).toEqual(['hub.mp3']);
  });
  it('ein Aufstieg klingt einmal: im Lauf der Akzent, auf dem Ergebnisbild die Oberfläche', async () => {
    Object.assign(MANIFEST.sfx, { ak_aufstieg_e: ['auf.mp3'], ak_aufstieg_d: ['auf_d.mp3'], ui_talent: ['talent.mp3'] }); const a = createAudio(), g = session(); await tap(a); await beat(a, g, 'game', 1); started = []; (g.state.actors[0] as any).level = 4; a.ui('levelup'); /* liegt im Lauf nur im Vorrat: zwischen zwei Bildern dekodiert */ for (let i = 0; i < 10; i++) await frames(a, g, 'game', 1); a.ui('levelup'); await beat(a, g, 'game', 1); expect(files()).toEqual(['auf.mp3']);
    started = []; await beat(a, null, 'result', 1); a.ui('levelup'); await flush(); await beat(a, null, 'result', 1); const hub = session(hero({ level: 5 }), 'hub'); await beat(a, hub, 'game', 2); expect(files()).toEqual(['talent.mp3']); a.ui('levelup'); expect(files()).toEqual(['talent.mp3', 'talent.mp3']);
  });
});

describe('Ankunft', () => {
  it('wartet auf den ersten Kampf, aber nie, wenn der Ton stumm oder auf null gestellt ist', async () => {
    const a = createAudio(), s = structuredClone(newProfile().settings), g = session(), waits = (o: object, v: object = {}) => { a.applySettings({ ...s, ...o, volume: { ...s.volume, ...v } }); return a.settling!(g); }; expect(a.settling!(g)).toBe(false); await tap(a);
    expect(waits({ muted: false })).toBe(true); expect(waits({ muted: true })).toBe(false); expect(waits({ muted: false }, { master: 0 })).toBe(false); expect(waits({ muted: false }, { sfx: 0 })).toBe(false); expect(waits({ muted: false }, { music: 0 })).toBe(true); expect(a.settling!(session(hero(), 'hub'))).toBe(false);
  });
});

describe('Film und Mischung', () => {
  it('mitten im Satz übersprungen: Absenkung und Sprachmitte gehen wieder auf, auch ohne neue Welt', async () => {
    const a = createAudio(), g = session(hero(), 'hub'), mixer = () => (a as any).mixer, held = () => mixer().duck.active.some((x: any) => x.name === 'speech' && x.end === Infinity); await tap(a); await frames(a, g, 'game', 2); const film = a.film!();
    film.prepare('kette'); await flush(); film.start(4); await frames(a, g, 'film' as ScreenId, 5); expect(held()).toBe(true); expect(mixer().cleared).toBe(true);
    film.stop(); await frames(a, g, 'game', 2); expect(held()).toBe(false); expect(mixer().cleared).toBe(false);
  });
});
