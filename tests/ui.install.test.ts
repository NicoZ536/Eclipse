/** Spiel als App: Erkennung von Gerät und Browser, Anleitungen, Regel „jedes Mal, außer angekreuzt“ und Reihenfolge mit den Patchnotes. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { addEventListener?: unknown }).addEventListener ??= () => {}; });
import '../src/sim/content';
import { InstallMemory, canInstall, detect, install, installed, launched, onInstall, type Browser, type Clues, type Device, type Place } from '../src/app/install';
import { LATEST_NOTE } from '../src/data/patchnotes';
import { defaultSettings } from '../src/meta/profile';
import { artSvg } from '../src/ui/panels/install/art';
import { BROWSER, DEVICES, browsersOf, moveNote, placeName, recipe } from '../src/ui/panels/install/recipes';
import { installDue, newsDue } from '../src/ui/panels/news';

const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/', LIN = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', PAD = IOS.replace('iPhone; CPU iPhone OS', 'iPad; CPU OS'), DROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) ';
const phone = { touchPoints: 5, coarse: true, short: 393 }, pad = { touchPoints: 5, coarse: true, short: 820 }, pc = { touchPoints: 0, coarse: false, short: 1080 };
const see = (ua: string, more: Partial<Clues> = pc): Place => detect({ ua, touchPoints: 0, coarse: false, short: 1080, app: false, ...more });

describe('Erkennung', () => {
  const list: [string, string, Partial<Clues>, Device, Browser, number][] = [
    ['Safari 26 iPhone', IOS + 'Version/26.1 Mobile/15E148 Safari/604.1', phone, 'iphone', 'safari', 26], ['Safari 18 iPhone', IOS + 'Version/18.6 Mobile/15E148 Safari/604.1', phone, 'iphone', 'safari', 18],
    ['Chrome iPhone', IOS + 'CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1', phone, 'iphone', 'chrome', 143], ['Firefox iPhone', IOS + 'FxiOS/146.0 Mobile/15E148 Safari/605.1.15', phone, 'iphone', 'firefox', 146],
    ['Edge iPhone', IOS + 'Version/18.0 EdgiOS/143.0.3650.75 Mobile/15E148 Safari/605.1.15', phone, 'iphone', 'edge', 143], ['Opera iPhone', IOS + 'Version/18.6 Mobile/15E148 Safari/604.1 OPT/6.2.1', phone, 'iphone', 'opera', 6], ['Opera Mini iPhone', IOS + 'OPiOS/16.0.15.124050 Mobile/15E148 Safari/9537.53', phone, 'iphone', 'opera', 16],
    ['Brave iPhone', IOS + 'Version/18.6 Mobile/15E148 Safari/604.1', { ...phone, brave: true }, 'iphone', 'brave', 0], ['DuckDuckGo iPhone', IOS + 'Version/18.6 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15', phone, 'iphone', 'other', 0],
    ['iPad als Mac', MAC + '605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', pad, 'ipad', 'safari', 26], ['iPad mobil', PAD + 'Version/17.5 Mobile/15E148 Safari/604.1', pad, 'ipad', 'safari', 17], ['Chrome iPad als Mac', MAC + '605.1.15 (KHTML, like Gecko) CriOS/143 Version/11.1.1 Safari/605.1.15', pad, 'ipad', 'chrome', 143],
    ['iPhone, Desktop-Website', MAC + '605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', phone, 'iphone', 'safari', 26],
    ['Chrome Android', DROID + 'Chrome/143.0.0.0 Mobile Safari/537.36', phone, 'android', 'chrome', 143], ['Samsung Internet', DROID + 'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36', phone, 'android', 'samsung', 29], ['Samsung-Tablet, Computerseite', LIN.replace('Chrome', 'SamsungBrowser/29.0 Chrome'), pad, 'android', 'samsung', 29],
    ['Edge Android', DROID + 'Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0', phone, 'android', 'edge', 143], ['Firefox Android', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', phone, 'android', 'firefox', 146], ['Opera Android', DROID + 'Chrome/137.0.0.0 Mobile Safari/537.36 OPR/91.0.0.0', phone, 'android', 'opera', 91],
    ['Brave Android', DROID + 'Chrome/143.0.0.0 Mobile Safari/537.36', { ...phone, brands: ['Brave', 'Chromium'] }, 'android', 'brave', 143], ['Android-Tablet, Computerseite', LIN, pad, 'android', 'chrome', 143],
    ['Chrome Windows', WIN, pc, 'windows', 'chrome', 143], ['Windows mit Touchscreen', WIN, { ...pc, touchPoints: 10 }, 'windows', 'chrome', 143], ['Edge Windows', WIN + ' Edg/143.0.0.0', pc, 'windows', 'edge', 143], ['Firefox Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0', pc, 'windows', 'firefox', 146], ['Opera Windows', WIN + ' OPR/125.0.0.0', pc, 'windows', 'opera', 125], ['Brave Windows', WIN, { ...pc, brave: true }, 'windows', 'brave', 143],
    ['Safari Mac', MAC + '605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', pc, 'mac', 'safari', 26], ['Chrome Mac', MAC + '537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', pc, 'mac', 'chrome', 143], ['Edge Mac', MAC + '537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0', pc, 'mac', 'edge', 143], ['Firefox Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0', pc, 'mac', 'firefox', 146],
    ['Chrome Linux', LIN, pc, 'linux', 'chrome', 143], ['Linux mit Touchscreen und Maus', LIN, { ...pc, touchPoints: 10 }, 'linux', 'chrome', 143], ['Firefox Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', pc, 'linux', 'firefox', 146], ['Chromebook', LIN.replace('Linux x86_64', 'CrOS x86_64 14541.0.0'), { ...pc, touchPoints: 10 }, 'chromeos', 'chrome', 143],
    ['Unbekanntes', 'Mozilla/5.0 (PlayStation 5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16 Safari/605.1.15', pc, 'other', 'other', 0],
  ];
  it.each(list)('%s', (_n, ua, more, device, browser, version) => { expect(see(ua, more)).toMatchObject({ device, browser, version }); });
  it('eingebettete Ansichten, wo möglich mit dem Namen der App', () => {
    const wv = DROID.replace('K)', 'Pixel 9 Build/BP1A; wv)') + 'Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36', cases: [string, string | undefined][] = [[IOS + 'Mobile/22G86 Instagram 407.0.0.29.75 (iPhone16,1; iOS 18_6)', 'Instagram'], [wv + ' Instagram 407.0.0.51.102 Android', 'Instagram'], [IOS + 'Mobile/22G86 [FBAN/FBIOS;FBAV/540.0.0.38.68;FBBV/1]', 'Facebook'], [wv + ' [FB_IAB/FB4A;FBAV/540.0.0.45.72;]', 'Facebook'], [IOS + 'Mobile/22G86 [FBAN/MessengerForiOS;FBAV/530.0]', 'Messenger'], [IOS + 'Mobile/22G86 musical_ly_42.6.0 JsSdk/2.0 NetType/WIFI BytedanceWebview/d8a21c6', 'TikTok'], [IOS + 'Mobile/22G86 WhatsApp/25.35', 'WhatsApp'], [IOS + 'GSA/397.0.836500703 Mobile/15E148 Safari/604.1', 'Google-App'], [IOS + 'Mobile/15E148', undefined], [wv, undefined]];
    for (const [ua, host] of cases) { const p = see(ua, phone); expect(p.browser, ua).toBe('embedded'); expect(p.host, ua).toBe(host); }
  });
  it('als App gestartet: am Computer zählt F11 nicht, am Telefon das Vollbild schon', () => {
    const at = (mode: string, more: object = {}) => launched({ mode: (m) => m === mode, coarse: false, full: false, ...more }); expect(at('browser')).toBe(false); expect(at('standalone')).toBe(true); expect(at('fullscreen')).toBe(false); expect(at('fullscreen', { coarse: true })).toBe(true); expect(at('fullscreen', { coarse: true, full: true })).toBe(false); expect(at('browser', { standalone: true })).toBe(true);
  });
});

describe('Anleitungen', () => {
  const all = [...DEVICES.map((d) => d.id), 'other' as const].flatMap((device) => [...new Set([...browsersOf(device), 'embedded' as const])].flatMap((browser) => [0, 16, 18, 26, 150].map((version): Place => ({ device, browser, version, app: false }))));
  it('jede Kombination bekommt zwei bis vier kurze Schritte mit Zeichnung', () => {
    for (const p of all) { const r = recipe(p), n = JSON.stringify(p); expect(r.steps.length, n).toBeGreaterThanOrEqual(2); expect(r.steps.length, n).toBeLessThanOrEqual(4); for (const s of r.steps) { expect(artSvg(s.art), n).toContain('<path'); expect(s.text.length, s.text).toBeLessThanOrEqual(95); expect(s.text).toMatch(/[.!]$/); } for (const t of [r.lead, r.note]) if (t) { expect(t.length, t).toBeLessThanOrEqual(110); expect(t).toMatch(/[.!]$/); } expect(r.title.length).toBeLessThanOrEqual(24); }
  });
  const at = (device: Device, browser: Browser, version = 0, host?: string) => { const r = recipe({ device, browser, version, host, app: false }); return { ...r, text: [r.lead, ...r.steps.map((s) => s.text), r.note ?? ''].join(' ') }; };
  it('Safari führt vor und seit iOS 26 verschieden zum selben Eintrag', () => { const now = at('iphone', 'safari', 26), old = at('iphone', 'safari', 18); expect(now.steps[0]!.art).toBe('dots'); expect(old.steps[0]!.art).toBe('share'); for (const r of [now, old]) expect(r.text).toContain('„Zum Home-Bildschirm“'); expect(now.text).toContain('„Als Web-App öffnen“'); expect(old.text).not.toContain('Mehr anzeigen'); });
  it('sagt ehrlich, was ein Browser nicht kann, und nennt den besten Weg', () => {
    expect(at('mac', 'firefox', 146).text).toMatch(/keine Apps.*Verknüpfung/); expect(at('linux', 'firefox', 146).text).toContain('keine Apps'); expect(at('windows', 'firefox', 140).text).toContain('noch keine Apps'); expect(at('windows', 'firefox', 146).text).toContain('Taskleiste'); expect(at('windows', 'opera', 125)).toMatchObject({ link: true, moves: true }); expect(at('mac', 'safari', 16).text).toContain('macOS 14'); expect(at('mac', 'safari', 26).text).toContain('„Zum Dock hinzufügen“');
  });
  it('führt aus einer App heraus zuerst in den Browser', () => { const r = at('iphone', 'embedded', 0, 'Instagram'); expect(r.text).toContain('Instagram'); expect(r.text).toContain('Safari'); expect(r.link).toBe(true); expect(at('android', 'embedded').text).toContain('Chrome'); });
  it('warnt vor dem eigenen Speicher genau dort, wo es ihn gibt', () => { for (const b of browsersOf('iphone')) expect(at('iphone', b).moves).toBe(true); expect(at('mac', 'safari', 26).moves).toBe(true); for (const d of ['android', 'windows'] as const) expect(at(d, 'chrome').moves).toBe(false); });
  it('bietet das Kopieren nur an, wenn der Stand allein hier liegt', () => {
    expect(moveNote('active', true)).toMatchObject({ copy: false }); expect(moveNote('active', true).text).toMatch(/Melde dich dort/); expect(moveNote('guest', true)).toMatchObject({ copy: true }); expect(moveNote('guest', true).text).toMatch(/Kopiere vorher .* melde dich/); expect(moveNote('guest', false).copy).toBe(false); expect(moveNote('unavailable', true).copy).toBe(true); expect(moveNote('unavailable', true).text).not.toMatch(/melde dich/);
  });
  it('nennt das Gerät beim Namen', () => { expect(placeName(see(WIN))).toBe('Windows mit Chrome'); expect(placeName(see(IOS + 'Mobile/22G86 Instagram 4', phone))).toBe('iPhone, geöffnet in Instagram'); expect(Object.keys(BROWSER)).toHaveLength(9); });
});

const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), size: () => m.size }; };
describe('Fenster beim Öffnen', () => {
  const app = (p: object = {}, notesSeen: number | undefined = LATEST_NOTE) => ({ screen: 'title', session: null, settings: { ...defaultSettings(), notesSeen }, account: { state: { status: 'guest', choice: null } }, system: {}, uiBusy: () => false, ...p }) as unknown as Parameters<typeof newsDue>[0], due = (a = app(), o: object = {}, renewing = false) => installDue(a, renewing, { told: false, hidden: false, app: false, ...o });
  it('jedes Mal, außer angekreuzt, schon gezeigt oder als App gestartet', () => { expect(due()).toBe(true); expect(due(app(), { hidden: true })).toBe(false); expect(due(app(), { told: true })).toBe(false); expect(due(app(), { app: true })).toBe(false); });
  it('auch für neue Spieler', () => { expect(due(app({ profile: { characters: [] } }))).toBe(true); expect(due(app({ profile: { characters: [] } }, 1))).toBe(true); });
  it('erst die Patchnotes, dann die Anleitung, nie beide', () => { const old = app({}, LATEST_NOTE - 1); expect([newsDue(old, false), due(old)]).toEqual([true, false]); const read = app(); expect([newsDue(read, false), due(read)]).toEqual([false, true]); });
  it('nie über Film, Mission, Anmeldung, Störung, anderem Fenster oder laufender Aktualisierung', () => { expect(due(app(), {}, true)).toBe(false); for (const p of [{ screen: 'game' }, { screen: 'create' }, { session: {} }, { prolog: { filming: true } }, { uiBusy: () => true }, { account: { state: { status: 'checking', choice: null } } }, { account: { state: { status: 'active', choice: {} } } }, { system: { lost: true } }]) expect(due(app(p)), JSON.stringify(p)).toBe(false); });
  it('das Kästchen gilt für dieses Gerät über das Neuladen hinaus und lässt sich zurücknehmen', () => { const keep = box(), m = new InstallMemory(keep, box()); expect(m.hidden).toBe(false); m.hidden = true; expect(new InstallMemory(keep, box()).hidden).toBe(true); m.hidden = false; expect(new InstallMemory(keep, box()).hidden).toBe(false); });
  it('steht weder in den Einstellungen des Kontos noch im Spielstand', () => { expect(JSON.stringify(defaultSettings())).not.toMatch(/install/i); });
  it('ein neues Öffnen zeigt es wieder, das Neuladen für eine neue Fassung nicht', () => { const keep = box(), tab = box(), a = new InstallMemory(keep, tab); a.told = true; expect(new InstallMemory(keep, tab).told).toBe(false); a.carry(); expect(new InstallMemory(keep, tab).told).toBe(true); expect(new InstallMemory(keep, tab).told).toBe(false); new InstallMemory(keep, tab).carry(); expect(tab.size()).toBe(0); });
  it('hält gesperrten Speicher aus und merkt es sich dann bis zum Schließen', () => { const no = () => { throw new Error('gesperrt'); }, shut = { getItem: no, setItem: no, removeItem: no }; for (const s of [shut, null]) { const m = new InstallMemory(s, s); expect([m.hidden, m.told]).toEqual([false, false]); m.hidden = true; m.told = true; m.carry(); expect(m.hidden).toBe(true); } });
});

describe('Dialog des Browsers', () => {
  it('öffnet sich je Ereignis einmal und meldet, was daraus wurde', async () => {
    const g = globalThis as { installAsk?: unknown }, ask = (outcome: string) => ({ prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome }) }); expect(canInstall()).toBe(false); expect(await install()).toBe(false);
    const c = { ask: ask('dismissed') as unknown, done: false, change: null }; g.installAsk = c; const seen = vi.fn(), off = onInstall(seen); expect(canInstall()).toBe(true); expect(await install()).toBe(false); expect([canInstall(), installed(), seen.mock.calls.length]).toEqual([false, false, 1]);
    c.ask = ask('accepted'); expect(await install()).toBe(true); expect([installed(), seen.mock.calls.length]).toEqual([true, 2]); off(); delete g.installAsk;
  });
  it('das Manifest erfüllt die Bedingungen, auch unter einem Unterpfad', () => {
    const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as { name: string; start_url: string; scope: string; display: string; icons: { src: string; sizes: string; type: string; purpose: string }[] }; expect(m.name).toBeTruthy(); expect(['fullscreen', 'standalone', 'minimal-ui']).toContain(m.display);
    for (const s of ['192x192', '512x512']) expect(m.icons.some((i) => i.sizes === s && i.type === 'image/png' && i.purpose === 'any'), s).toBe(true); const base = 'https://spiel.example/Eclipse/manifest.webmanifest'; for (const u of [m.start_url, m.scope]) expect(new URL(u, base).pathname).toBe('/Eclipse/'); for (const i of m.icons) { expect(new URL(i.src, base).pathname).toMatch(/^\/Eclipse\/icons\//); expect(readFileSync(join('public', i.src)).length).toBeGreaterThan(100); }
  });
  it('das Ereignis fängt schon die Startseite auf, vor dem Programm', () => { const html = readFileSync('index.html', 'utf8'); expect(html.indexOf("'beforeinstallprompt'")).toBeGreaterThan(0); expect(html.indexOf("'beforeinstallprompt'")).toBeLessThan(html.indexOf('src="/src/main.ts"')); });
});

describe('Einstellungen', () => {
  it('haben einen eigenen, immer vorhandenen Punkt; Anleitung und Zeichnungen lädt nicht der Titel', () => {
    const set = readFileSync('src/ui/panels/settings.ts', 'utf8'); expect(set).toContain("{ id: 'install', label: 'Als App', icon: 'install', make: installPage }"); const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
    const fixed = files('src').filter((f) => !f.includes(join('panels', 'install') + '/')).filter((f) => /from '[^']*\/install\/(sheet|recipes|art)'/.test(readFileSync(f, 'utf8'))); expect(fixed).toEqual([]);
  });
});
