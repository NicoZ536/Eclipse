/** Dateien, die ein Projekt mitbringt (Bilder, Klänge, Modelle). In der Projektdatei stehen sie neben dem Projekt unter `files`, im Spiel liegen sie unter `public/inhalt/`. */
export interface PackFile { /** Name ohne Ordner, etwa `a1b2c3.webp`; im Spiel erreichbar unter `inhalt/<name>` */ name: string; /** Inhalt, base64 */ data: string; /** Kennung, unter der die Abschnitte darauf verweisen (`asset:<Kennung>`) */ id?: string }
export const FILE_LIMITS = { /** eine Datei */ bytes: 24_000_000, /** alle zusammen */ total: 80_000_000, /** Regeln als JSON: Sie laden mit dem Titel */ rules: 400_000 } as const;
export const FILE_TYPES = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'mp3', 'ogg', 'wav', 'm4a', 'glb', 'bin', 'woff2', 'json'] as const;
/** Ordner im Spiel, zugleich Anfang der Adresse */ export const FILE_ROOT = 'inhalt/';
const NAME = new RegExp(`^[a-z0-9][a-z0-9_-]{0,79}\\.(${FILE_TYPES.join('|')})$`);

/**
 * Was an einem SVG stört, in Worten, die weiterhelfen; null = in Ordnung. Eine Zeichnung darf zeichnen, aber nichts ausführen und nichts aus dem Netz holen:
 * Eingespielt liegt sie unter der Adresse des Spiels, und wer sie dort direkt aufriefe, ließe ihr Skript mit seiner Anmeldung laufen.
 */
export function svgFault(raw: string): string | null {
  if (/<!ENTITY/i.test(raw)) return 'enthält Ersetzungen (ENTITY)'; if (/<\?xml-stylesheet/i.test(raw)) return 'bindet eine Umwandlung ein (xml-stylesheet)'; if (/^\uFEFF?\s*<\?xml[^>]*encoding\s*=\s*["'](?!utf-?8["'])/i.test(raw) || raw.includes('\0') || raw.includes('\uFFFD')) return 'ist nicht als UTF-8 gespeichert';
  // Zeichen dürfen auch als Nummer dastehen; geprüft wird, was der Browser am Ende liest
  const text = raw.replace(/&#(x[0-9a-f]+|\d+);?/gi, (_, n: string) => { const c = /^x/i.test(n) ? parseInt(n.slice(1), 16) : Number(n); return c <= 0x10ffff ? String.fromCodePoint(c) : ''; }), bare = text.replace(/[\s\0-\x1f]+/g, '');
  if (/<(?:[\w.-]+:)?script[\s>/]/i.test(text)) return 'enthält ein Programm (script)'; if (/[\s"'/]on[a-z]+\s*=/i.test(text)) return 'enthält ausführbare Ereignisse (on…)'; if (/<(?:[\w.-]+:)?(?:foreignObject|iframe|object|embed)[\s/>]/i.test(text)) return 'enthält eingebettetes HTML'; if (/(?:java|vb)script:/i.test(bare)) return 'enthält einen ausführbaren Verweis';
  if (/(?:href|src)\s*=\s*["']\s*(?!#|data:image\/(?:png|jpeg|webp);)[^"'\s]/i.test(text) || /url\(\s*["']?(?!#|data:image)[^)]/i.test(text) || /@import/i.test(text)) return 'verweist auf Dateien außerhalb'; return null;
}
const utf8 = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));

export function checkFiles(raw: unknown): PackFile[] {
  if (raw === undefined) return []; if (!Array.isArray(raw)) throw new Error('Die Liste der Dateien ist unlesbar.'); const seen = new Set<string>(), ids = new Set<string>();
  let total = 0;
  return raw.map((f: Partial<PackFile> | null) => {
    const name = String(f?.name ?? ''); if (!NAME.test(name)) throw new Error(`Unzulässiger Dateiname „${name}“. Erlaubt sind Kleinbuchstaben, Ziffern, „-“ und „_“ und die Endungen ${FILE_TYPES.join(', ')}.`);
    if (seen.has(name)) throw new Error(`Die Datei „${name}“ kommt doppelt vor.`); seen.add(name);
    if (typeof f?.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data)) throw new Error(`Der Inhalt von „${name}“ ist beschädigt.`);
    const size = Math.floor((f.data.length * 3) / 4); total += size; if (size > FILE_LIMITS.bytes) throw new Error(`„${name}“ ist mit ${(size / 1e6).toFixed(1)} MB zu groß, erlaubt sind ${FILE_LIMITS.bytes / 1e6} MB.`);
    if (total > FILE_LIMITS.total) throw new Error(`Alle Dateien zusammen sind zu groß, erlaubt sind ${FILE_LIMITS.total / 1e6} MB.`); if (f.id !== undefined && !/^[a-z0-9][a-z0-9_-]{2,47}$/.test(String(f.id))) throw new Error(`„${name}“ hat keine brauchbare Kennung.`); if (f.id !== undefined) { if (ids.has(f.id)) throw new Error(`Die Kennung „${f.id}“ kommt doppelt vor.`); ids.add(f.id); }
    if (name.endsWith('.svg')) { let why: string | null; try { const s = utf8(f.data); why = /<(?:[\w.-]+:)?svg[\s>]/i.test(s) ? svgFault(s) : 'ist keine Zeichnung'; } catch { why = 'ist unlesbar'; } if (why) throw new Error(`„${name}“ ${why}.`); } return { name, data: f.data, ...(f.id ? { id: f.id } : {}) };
  });
}
