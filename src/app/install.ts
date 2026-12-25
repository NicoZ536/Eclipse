/**
 * Spiel als App: erkennt Gerät und Browser, hält den Installationsdialog des Browsers bereit und merkt sich je Gerät, ob das Fenster beim Öffnen noch erscheinen soll.
 * Die Anleitungen selbst (ui/panels/install/recipes.ts) lädt erst, wer sie sieht.
 */
export type Device = 'iphone' | 'ipad' | 'android' | 'windows' | 'mac' | 'linux' | 'chromeos' | 'other';
export type Browser = 'safari' | 'chrome' | 'edge' | 'firefox' | 'samsung' | 'opera' | 'brave' | 'embedded' | 'other';

/** Was der Browser über sich verrät; für Tests austauschbar. */
export interface Clues {
  ua: string; /** `navigator.userAgentData`, nur Chromium */ brands?: readonly string[]; platform?: string; /** `navigator.brave` */ brave?: boolean;
  touchPoints: number; /** Der Finger ist das Hauptgerät */ coarse: boolean; /** kurze Kante des Bildschirms in Punkten */ short: number; /** aus eigenem Symbol gestartet */ app: boolean;
}
/** `version`: Hauptfassung des Browsers, 0 = unbekannt. `host`: App, in der eine eingebettete Ansicht steckt */
export interface Place { device: Device; browser: Browser; version: number; host?: string; app: boolean }

/** Apps, die Links in einer eigenen Ansicht öffnen statt im Browser */
const HOSTS: [RegExp, string][] = [[/Instagram/, 'Instagram'], [/Barcelona/, 'Threads'], [/FBAN\/Messenger|FB_IAB\/(?:MESSENGER|Orca)|MessengerForiOS/i, 'Messenger'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/musical_ly|BytedanceWebview|TikTok|trill_/i, 'TikTok'], [/WhatsApp/, 'WhatsApp'], [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/Pinterest/, 'Pinterest'], [/Twitter/, 'X'], [/Telegram/, 'Telegram'], [/\bLine\//, 'Line'], [/MicroMessenger/, 'WeChat'], [/GSA\//, 'Google-App']];

function deviceOf(c: Clues): Device {
  const { ua } = c; if (/iPhone|iPod/.test(ua)) return 'iphone'; if (/iPad/.test(ua)) return 'ipad'; if (/Android/.test(ua) || c.platform === 'Android' || /SamsungBrowser/.test(ua)) return 'android';
  // iPads geben sich als Mac aus, ebenso ein iPhone mit „Desktop-Website“; einen Mac mit Fingerbedienung gibt es nicht.
  if (/Macintosh/.test(ua)) return c.touchPoints > 1 ? (c.short < 500 ? 'iphone' : 'ipad') : 'mac';
  if (/Windows/.test(ua)) return 'windows'; if (/\bCrOS\b/.test(ua)) return 'chromeos';
  // Android-Tablets fordern gern die Computerseite an und nennen sich dann Linux.
  if (/Linux|X11/.test(ua)) return c.touchPoints > 1 && c.coarse ? 'android' : 'linux'; return 'other';
}

export function detect(c: Clues): Place {
  const { ua } = c, device = deviceOf(c), apple = device === 'iphone' || device === 'ipad', num = (re: RegExp) => Number(re.exec(ua)?.[1] ?? 0), brand = (re: RegExp) => !!c.brands?.some((b) => re.test(b)), at = (browser: Browser, version = 0): Place => ({ device, browser, version, app: c.app });
  const host = HOSTS.find(([re]) => re.test(ua))?.[1]; if (host) return { ...at('embedded'), host };
  if (/; wv\)/.test(ua)) return at('embedded');
  if (/Edg(?:e|A|iOS)?\//.test(ua)) return at('edge', num(/Edg(?:e|A|iOS)?\/(\d+)/)); if (/SamsungBrowser\//.test(ua)) return at('samsung', num(/SamsungBrowser\/(\d+)/));
  if (/OPR\/|OPT\/|OPiOS\/|OPX\//.test(ua)) return at('opera', num(/(?:OPR|OPT|OPiOS|OPX)\/(\d+)/)); if (/FxiOS\/|Firefox\//.test(ua)) return at('firefox', num(/(?:FxiOS|Firefox)\/(\d+)/));
  if (/DuckDuckGo|Ddg\/|YaBrowser|Vivaldi|Focus\/|Klar\/|UCBrowser|MiuiBrowser|HuaweiBrowser|Silk\//.test(ua)) return at('other');
  if (c.brave || brand(/Brave/)) return at('brave', num(/Chrome\/(\d+)/)); if (/CriOS\//.test(ua)) return at('chrome', num(/CriOS\/(\d+)/));
  if (/Chrom(?:e|ium)\//.test(ua) || brand(/Google Chrome|Chromium/)) return at('chrome', num(/Chrom(?:e|ium)\/(\d+)/));
  if (/Version\/[\d.]+.*Safari\//.test(ua) && (apple || device === 'mac')) return at('safari', num(/Version\/(\d+)/));
  /* Ansicht in einer App ohne eigenen Namen: Ihr fehlt die Kennung „Safari“ */ if (apple && !/Safari\//.test(ua)) return at('embedded'); return at('other');
}

/** Aus eigenem Symbol gestartet? `fullscreen` zählt nur am Telefon: Am Computer meldet das auch ein Browser nach F11. */
export const launched = (o: { standalone?: boolean; mode: (m: string) => boolean; coarse: boolean; full: boolean }) => o.standalone === true || ['standalone', 'minimal-ui', 'window-controls-overlay'].some(o.mode) && !o.full || (o.coarse && o.mode('fullscreen') && !o.full);
export function clues(): Clues {
  const n = navigator as Navigator & { standalone?: boolean; brave?: unknown; userAgentData?: { brands?: { brand: string }[]; platform?: string } }, coarse = matchMedia('(pointer: coarse)').matches;
  return { ua: n.userAgent, brands: n.userAgentData?.brands?.map((b) => b.brand), platform: n.userAgentData?.platform, brave: !!n.brave, touchPoints: n.maxTouchPoints ?? 0, coarse, short: Math.min(screen.width, screen.height), app: launched({ standalone: n.standalone, coarse, full: !!document.fullscreenElement, mode: (m) => matchMedia(`(display-mode: ${m})`).matches }) };
}
export const here = () => detect(clues());

// ---- Fenster beim Öffnen: gilt je Gerät und Browser, darum neben dem Spielstand und nie im Konto
type Box = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const HIDE = 'rd-install-hide', TOLD = 'rd-install-told';
const reach = (get: () => Box): Box | null => { try { return get(); } catch { return null; } };
/** Merkt sich, ob das Fenster noch erscheinen soll. Ist der Speicher gesperrt, gilt die Wahl bis zum Schließen der Seite. */
export class InstallMemory {
  private off = false; /** In diesem Öffnen schon gezeigt */ told = false;
  constructor(private keep: Box | null, private tab: Box | null) {
    try { this.off = keep?.getItem(HIDE) === '1'; } catch { /* gesperrt */ }
    try { this.told = tab?.getItem(TOLD) === '1'; tab?.removeItem(TOLD); } catch { /* gesperrt */ }
  }
  get hidden() { return this.off; }
  set hidden(v: boolean) { this.off = v; try { if (v) this.keep?.setItem(HIDE, '1'); else this.keep?.removeItem(HIDE); } catch { /* gesperrt */ } }
  /** Das Spiel lädt sich für eine neue Fassung selbst neu: Das ist kein neues Öffnen. */
  carry() { if (this.told) try { this.tab?.setItem(TOLD, '1'); } catch { /* gesperrt */ } }
}
export const memory = new InstallMemory(reach(() => localStorage), reach(() => sessionStorage));

// ---- Dialog des Browsers. index.html fängt das Ereignis auf, denn es kommt oft vor dem Programm.
interface Ask extends Event { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
interface Catcher { ask: Ask | null; done: boolean; change: (() => void) | null }
const catcher = () => (globalThis as { installAsk?: Catcher }).installAsk;
const listeners = new Set<() => void>();
export const onInstall = (fn: () => void) => { const c = catcher(); if (c) c.change = () => listeners.forEach((f) => f()); listeners.add(fn); return () => { listeners.delete(fn); }; };
export const canInstall = () => !!catcher()?.ask; /** gerade eben eingerichtet */ export const installed = () => !!catcher()?.done;
/** Öffnet den Dialog; er lässt sich je Ereignis nur einmal zeigen. */
export async function install(): Promise<boolean> {
  const c = catcher(), ask = c?.ask; if (!c || !ask) return false; c.ask = null;
  try { await ask.prompt(); const yes = (await ask.userChoice).outcome === 'accepted'; if (yes) c.done = true; return yes; } catch { return false; } finally { c.change?.(); }
}
