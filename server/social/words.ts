import { SOCIAL } from '../../src/contracts/social';

/**
 * Säubert, was Spieler einander schreiben. Zwei Schritte: `tidy` nimmt unsichtbare und umkehrende Zeichen heraus, `mask` ersetzt Beschimpfungen durch Sternchen.
 * Das Ergebnis ist reiner Text; die Oberfläche setzt ihn nie als HTML ein.
 */

const /** Umkehrzeichen, breitenlose Zeichen, Marken, Nichtzeichen, private Zeichen */ HIDDEN = /[\u00ad\u034f\u061c\u180e\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\uffff]|[\u{e0000}-\u{e0fff}]|\p{Co}|\p{Cn}|\p{Cs}/gu;
const /** Der Verbinder bleibt nur zwischen Bildzeichen stehen, etwa in Familien */ JOINER = /(?<!\p{Extended_Pictographic}\ufe0f?|[\u{1f3fb}-\u{1f3ff}])\u200d|\u200d(?!\p{Extended_Pictographic})/gu;
const /** Zeilenumbrüche, übrige Steuerzeichen und Zeichen, die wie nichts aussehen */ BLANK = /[\p{Cc}\p{Zs}\p{Zl}\p{Zp}\u115f\u1160\u2800\u3164\uffa0]+/gu, /** gestapelte Zusatzzeichen, die in andere Zeilen ragen */ STACK = /(\p{M}{2})\p{M}+/gu;

/** Eine Zeile sichtbarer Text, höchstens `most` Zeichen; leer = nichts zu sagen */
export function tidy(raw: string, most: number = SOCIAL.chatLength): string {
  // Vorab kürzen: Mehr als das Vierfache kann nach dem Säubern nicht zählen, und das Säubern selbst soll nichts kosten.
  const s = raw.slice(0, most * 4).normalize('NFC').replace(HIDDEN, '').replace(JOINER, '').replace(STACK, '$1').replace(BLANK, ' ').trim(), list = [...s]; return (list.length > most ? list.slice(0, most).join('') : s).trim();
}

/**
 * `part` trifft überall in einem Wort, `word` nur als ganzes Wort (mit Endung). Kurze und mehrdeutige Wörter stehen darum unter `word`: „Assassine“, „Klassenkampf“,
 * „Nigeria“, „Fagott“ und „dicke Rüstung“ bleiben unberührt. Milde Wörter wie „Mist“ oder „Trottel“ fehlen mit Absicht: Unter Freunden gehören sie dazu.
 */
const PART = `hurensohn hurensoehn hurenkind arschloch arschgesicht arschgeige fotze wichser wixer schwuchtel missgeburt schlampe drecksau dreckschwein schlitzauge judensau saujude untermensch vergewaltig fick
  schwanzlutscher kanake kanacke fuck bitch faggot nigger nigga asshole arsehole dickhead dumbass jackass cocksucker siegheil heilhitler killyourself`.split(/\s+/);
const WORD = `hure nutte spast spasti spacko mongo krueppel penner pisser neger huso cunt whore slut twat wanker fag retard retarded tranny kike paki rape rapist kys`.split(/\s+/);
/** Harmlose Wörter, in denen ein `part` steckt */ const FINE = /fickle|snigger|zwickau/;
/** nur zusammengeschrieben oder buchstabiert, nie über Wortgrenzen: „who re-rolled“ und „’s passt“ sind keine Schimpfwörter */ const TIGHT = new Set('spast cunt whore slut twat fag kike paki rape kys huso hure mongo neger'.split(' '));
const ENDING = '(?:s|n|e|en|er|es|in|innen|r)?';

/** Ziffern, Zeichen und fremde Buchstaben, die für einen lateinischen stehen können */
const CLASS: Record<string, string> = { a: 'a4@', b: 'b8', c: 'c', e: 'e3€', g: 'g9', i: 'i1!|', l: 'l1|', o: 'o0', s: 's5$', t: 't7', z: 'z2', u: 'uv' };
/** Gedehntes wie „fuuuck“ zählt; ein Doppelbuchstabe muss aber doppelt sein, sonst träfe es „Niger“ und „Fagott“. */
const shape = (w: string) => w.replace(/(.)\1*/g, (run, c: string) => `[${(CLASS[c] ?? c).replace(/[|$]/g, '\\$&')}]${run.length > 1 ? `{${run.length},}` : '+'}`);
const PARTS = new RegExp(PART.map(shape).join('|'), 'g'), WORDS = new RegExp(`^(?:${WORD.map(shape).join('|')})${ENDING}$`), JOINED = new RegExp(`^(?:${[...PART, ...WORD.filter((w) => !TIGHT.has(w))].map(shape).join('|')})${ENDING}$`);

const LOOKS: Record<string, string> = { ä: 'a', ö: 'o', ü: 'u', ß: 's', а: 'a', е: 'e', ё: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ї: 'i', к: 'k', м: 'm', т: 't', н: 'h', в: 'b', α: 'a', ε: 'e', ι: 'i', κ: 'k', ο: 'o', ρ: 'p', τ: 't', υ: 'u', ν: 'v', ı: 'i', ł: 'l', ø: 'o', æ: 'a' };
const LETTER = /[a-z0-9@€$!|]/, /** gehört zum Wort, zählt aber nicht */ SILENT = /['’`´*~^\p{M}]/u;
interface Token { /** vereinheitlicht, je Zeichen eines */ text: string; /** Stelle jedes Zeichens in der Nachricht */ at: number[] }

function tokens(chars: string[]): Token[] {
  const out: Token[] = []; let open: Token | null = null;
  chars.forEach((raw, i) => {
    if (SILENT.test(raw)) return; let any = false;
    for (const c of raw.toLowerCase().normalize('NFKD')) { const n = LOOKS[c] ?? c; if (!LETTER.test(n)) continue; any = true; if (!open) out.push((open = { text: '', at: [] })); open.text += n; open.at.push(i); }
    if (!any) open = null;
  });
  // Satzzeichen am Rand gehören nicht zum Wort: „Fuck!“
  for (const t of out) while (t.text.length > 1 && /[!|]$/.test(t.text)) { t.text = t.text.slice(0, -1); t.at.pop(); } return out;
}
/** Mindestens zwei echte Buchstaben, sonst ist es eine Zahl */ const wordy = (s: string) => (s.match(/[a-z]/g)?.length ?? 0) >= 2;
const join = (l: Token[]): Token => ({ text: l.map((t) => t.text).join(''), at: l.flatMap((t) => t.at) });

/** Ersetzt Beschimpfungen durch Sternchen, auch „f i c k“, „F1ck“, „fu.ck“ und „fuuuck“. */
export function mask(text: string): string {
  const chars = [...text], list = tokens(chars), hide = new Set<number>(), cover = (at: number[]) => { for (let i = at[0]!; i <= at.at(-1)!; i++) if (/\S/.test(chars[i]!)) hide.add(i); };
  const inside = (t: Token) => { if (FINE.test(t.text)) return; if (WORDS.test(t.text) && wordy(t.text)) return cover(t.at); for (const m of t.text.matchAll(PARTS)) if (wordy(m[0])) cover(t.at.slice(m.index, m.index + m[0].length)); };
  for (const t of list) inside(t);
  // Buchstabiertes: eine Folge einzelner Zeichen gilt als ein Wort
  for (let i = 0; i < list.length; i++) { let k = i; while (k < list.length && list[k]!.text.length === 1) k++; if (k - i >= 3) inside(join(list.slice(i, k))); i = Math.max(i, k - 1); }
  // Zerteiltes: zwei bis vier Stücke, die zusammen genau eine Beschimpfung ergeben
  for (let i = 0; i < list.length; i++) for (let n = 2; n <= 4 && i + n <= list.length; n++) { const t = join(list.slice(i, i + n)); if (t.text.length > 24) break; if (JOINED.test(t.text) && wordy(t.text)) cover(t.at); }
  return hide.size ? chars.map((c, i) => (hide.has(i) ? '*' : c)).join('') : text;
}
/** Zum Erkennen von Wiederholungen: ohne Groß/Klein, Leer- und Satzzeichen */ export const gist = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').replace(/(.)\1+/gu, '$1') || text;
const LINK = /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|de|net|org|info|io|gg|ru|xyz|link|shop|me|tv|to|ly)\b\S*/gi;
/** Zahl der Links, auch ohne http davor */
export const links = (text: string) => text.match(LINK)?.length ?? 0;
/** Name eines Wanderers, wie Fremde ihn sehen: Er kommt aus dem Spielstand und damit vom Browser. */
export const publicName = (name: string) => mask(tidy(name, 24)) || 'Wanderer';
