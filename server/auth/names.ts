import { LIMITS, NAME_PATTERN } from '../../src/contracts/net';
import { FAULT } from '../fault';

/** Vergleichsform: ohne Groß/Klein-Unterschied, ß zählt als ss. Der enge Zeichenvorrat verhindert täuschend ähnliche Namen aus fremden Schriften. */
export const nameKey = (name: string): string => name.normalize('NFC').toLowerCase().replaceAll('ß', 'ss');
export const cleanName = (raw: unknown): string => (typeof raw === 'string' ? raw.slice(0, 200).normalize('NFC').trim() : '');
export const checkName = (name: string): string => { if (!NAME_PATTERN.test(name)) throw FAULT.name(); return name; };

/** Häufigste Passwörter ab acht Zeichen; kürzere scheitern schon an der Länge. */
const COMMON = new Set(('password passwort password1 passwort1 password123 passwort123 12345678 123456789 1234567890 12345678910 87654321 987654321 0987654321 11111111 00000000 22222222 88888888 99999999 12341234 12344321 11223344 123123123 147258369 '
  + 'qwertzui qwertyui qwertzuiop qwertyuiop qwertz123 qwerty123 qwer1234 1q2w3e4r 1qaz2wsx asdfghjk asdfasdf asdf1234 yxcvbnm1 abcd1234 abc12345 a1b2c3d4 abcdefgh iloveyou ichliebedich hallo123 hallo1234 hallohallo schatz123 sommer123 winter123 '
  + 'sunshine princess football baseball superman batman123 starwars pokemon1 minecraft fortnite trustno1 welcome1 willkommen willkommen1 letmein1 admin123 administrator changeme geheim123 geheimnis dragon123 michael1 master123 computer computer1 internet '
  + 'frankfurt deutschland schalke04 fussball fußball1 bayern123 eclipse1 eclipse123 rogueduo rogue-duo').split(/\s+/));
/** NFKC, damit dasselbe Passwort von jeder Tastatur gleich ankommt. */
export const normalPassword = (raw: unknown): string => { if (typeof raw !== 'string' || raw.length > LIMITS.passwordMax * 4) return ''; return raw.normalize('NFKC'); };
export function checkPassword(raw: unknown, name: string): string {
  const p = normalPassword(raw), n = [...p].length; if (n < LIMITS.passwordMin || n > LIMITS.passwordMax) throw FAULT.weak(`Das Passwort braucht ${LIMITS.passwordMin} bis ${LIMITS.passwordMax} Zeichen.`);
  const low = p.toLowerCase(); if (nameKey(low) === nameKey(name)) throw FAULT.weak('Nimm nicht deinen Namen als Passwort.');
  if (COMMON.has(low) || new Set(low).size < 3) throw FAULT.weak('Dieses Passwort ist zu leicht zu erraten. Nimm ein anderes.'); return p;
}
