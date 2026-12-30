/** Eigenschaften einer nachgebildeten Leitung und ihre Vorlagen. Reine Daten, von Prüfstand und Oberfläche benutzt. */
export interface LineSettings {
  /** Weg in eine Richtung, ms */ latency: number; /** zusätzliche Verzögerung, zufällig zwischen 0 und diesem Wert, ms */ jitter: number; /** verlorene Pakete, % */ loss: number;
  /** kbit/s, 0 = unbegrenzt */ down: number; up: number; /** vertauschte Nachrichten, % */ swap: number; /** beschädigte Nachrichten, % */ corrupt: number;
  /** regelmäßige Funklöcher: alle … s (0 = keine) für … s */ holeEvery: number; holeFor: number;
  /** wie im Spiel (WebSocket über TCP): Reihenfolge bleibt, Verlorenes wird wiederholt und hält alles dahinter auf. Aus: Schnappschüsse und Eingaben dürfen ausfallen und sich überholen. */ ordered: boolean;
}
export const PERFECT: LineSettings = { latency: 0, jitter: 0, loss: 0, down: 0, up: 0, swap: 0, corrupt: 0, holeEvery: 0, holeFor: 0, ordered: true };
export const PRESETS: readonly { id: string; label: string; hint: string; line: LineSettings }[] = [
  { id: 'perfect', label: 'Ideal', hint: 'Keine Verzögerung, kein Verlust: Vergleichswert', line: PERFECT },
  { id: 'wlan', label: 'WLAN', hint: '30 ms hin und zurück, kleine Schwankung', line: { ...PERFECT, latency: 15, jitter: 8, loss: 0.1, down: 50_000, up: 20_000 } },
  { id: 'mobile', label: 'Mobilfunk', hint: '120 ms hin und zurück, deutliche Schwankung, etwas Verlust', line: { ...PERFECT, latency: 60, jitter: 40, loss: 1, down: 8000, up: 2000 } },
  { id: 'tunnel', label: 'Tunnel', hint: 'Schwacher Empfang mit Funklöchern von 2,5 s', line: { ...PERFECT, latency: 110, jitter: 80, loss: 3, down: 1000, up: 400, holeEvery: 12, holeFor: 2.5 } },
];
export const presetOf = (l: LineSettings): string => PRESETS.find((p) => (Object.keys(p.line) as (keyof LineSettings)[]).every((k) => p.line[k] === l[k]))?.id ?? '';
export interface LineField { key: Exclude<keyof LineSettings, 'ordered'>; label: string; unit: string; min: number; max: number; step: number; hint: string }
export const LINE_FIELDS: readonly LineField[] = [
  { key: 'latency', label: 'Latenz', unit: 'ms', min: 0, max: 2000, step: 5, hint: 'Weg in eine Richtung; hin und zurück ist es das Doppelte' }, { key: 'jitter', label: 'Schwankung', unit: 'ms', min: 0, max: 1000, step: 5, hint: 'Jede Nachricht braucht zufällig bis zu so viel länger' }, { key: 'loss', label: 'Paketverlust', unit: '%', min: 0, max: 100, step: 0.5, hint: 'Geordnet wird Verlorenes wiederholt und hält alles dahinter auf, sonst fällt es aus' },
  { key: 'down', label: 'Bandbreite zum Spieler', unit: 'kbit/s', min: 0, max: 1_000_000, step: 50, hint: '0 = unbegrenzt' }, { key: 'up', label: 'Bandbreite vom Spieler', unit: 'kbit/s', min: 0, max: 1_000_000, step: 50, hint: '0 = unbegrenzt' }, { key: 'swap', label: 'Vertauscht', unit: '%', min: 0, max: 100, step: 0.5, hint: 'So viele Nachrichten kommen erst nach ihrer Nachfolgerin an. Im echten Netz verhindert das TCP; hier prüfst du, ob das Spiel es übersteht.' }, { key: 'corrupt', label: 'Beschädigt', unit: '%', min: 0, max: 100, step: 0.5, hint: 'So viele Nachrichten kommen verfälscht oder abgeschnitten an' },
  { key: 'holeEvery', label: 'Funkloch alle', unit: 's', min: 0, max: 600, step: 1, hint: '0 = keine regelmäßigen Funklöcher' }, { key: 'holeFor', label: 'Dauer des Funklochs', unit: 's', min: 0, max: 60, step: 0.5, hint: 'So lange kommt nichts durch' },
];

/** Arten von Nachrichten, zugleich Reihen im Diagramm der Datenmenge */
export const KINDS = { snapshot: 'Schnappschuss', tick: 'Weltänderung', input: 'Eingaben', beat: 'Lebenszeichen', command: 'Befehl', control: 'Anmeldung und Ablauf', other: 'Unbekannt' } as const;
export type Kind = keyof typeof KINDS;
/** unterwegs · angekommen · erst wiederholt angekommen · verloren · verfälscht, aber lesbar · nicht lesbar · mit der Verbindung verloren */
export const STATES = { moving: 'unterwegs', ok: 'angekommen', again: 'wiederholt', lost: 'verloren', damaged: 'beschädigt', bad: 'unlesbar', cut: 'abgerissen' } as const;
export type MsgState = keyof typeof STATES;
export interface Msg { nr: number; /** ms der Prüfstandsuhr */ t: number; player: number; dir: 'up' | 'down'; kind: Kind; /** genauer Name, etwa `welcome` */ name: string; bytes: number; state: MsgState; /** Laufzeit in ms, sobald angekommen */ took: number; swapped: boolean; data: string | Uint8Array; /** Fehlertext des Empfängers */ error?: string; /** schon in der Datenmenge gezählt */ seen?: boolean }
const CONTROL = new Set(['hello', 'welcome', 'start', 'entered', 'leave', 'left', 'end', 'refuse', 'notice', 'stay', 'aim', 'booked', 'worn']);
/** Ordnet eine Nachricht nach ihrem Anfang ein, ohne sie ganz zu lesen */
export function classify(d: string | Uint8Array): { kind: Kind; name: string } { if (typeof d !== 'string') return d[0] === 2 ? { kind: 'snapshot', name: 'Schnappschuss' } : d[0] === 3 ? { kind: 'input', name: 'Eingaben' } : { kind: 'other', name: 'Binär' }; const t = /^\{"t":"([\w.]+)"/.exec(d)?.[1] ?? ''; return { kind: t === 'tick' ? 'tick' : t === 'ping' || t === 'pong' ? 'beat' : t === 'cmd' ? 'command' : CONTROL.has(t) ? 'control' : 'other', name: t || 'Text' }; }
/** Bytes eines Texts auf der Leitung (UTF-8) */
export function textBytes(s: string): number { let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 0x7ff) { n += c >= 0xd800 && c < 0xdc00 ? (i++, 2) : 2; } else if (c > 0x7f) n++; } return n; }
