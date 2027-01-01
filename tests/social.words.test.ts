import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gist, links, mask, publicName, tidy } from '../server/social/words';
import { SOCIAL } from '../src/contracts/social';

describe('Chat: Zeichen', () => {
  it('nimmt Steuer-, Umkehr- und unsichtbare Zeichen heraus und macht Umbrüche zu Leerzeichen', () => {
    expect(tidy('  Hallo\u0000\u202eWelt\u200b\r\n\tda\u2066!\ufeff ')).toBe('Hallo Welt da!'); expect(tidy('\u202e\u200b\u3164\n ')).toBe(''); expect(tidy('a\u{e0041}b\ue000c\ud800d')).toBe('abcd'); expect(tidy('\u001b[31mrot')).toBe('[31mrot');
  });
  it('lässt Bildzeichen, Umlaute und fremde Schriften stehen, stapelt aber keine Zusatzzeichen', () => { expect(tidy('Grüße 👨‍👩‍👧 ❤️ Привет')).toBe('Grüße 👨‍👩‍👧 ❤️ Привет'); expect([...tidy(`a${'\u0317'.repeat(40)}b`)].length).toBeLessThanOrEqual(4); expect(tidy('a\u200db')).toBe('ab'); });
  it('kürzt auf die erlaubte Länge, ohne ein Zeichen zu zerteilen', () => { expect([...tidy('🔥'.repeat(500))].length).toBe(SOCIAL.chatLength); expect(tidy('🔥'.repeat(500))).not.toMatch(/\p{Cs}/u); expect(tidy('x'.repeat(1e6)).length).toBe(SOCIAL.chatLength); });
});
describe('Chat: Wortfilter', () => {
  it.each(['Hurensohn', 'du HURENSÖHNE', 'f i c k dich', 'f.i.c.k', 'f-1-c-k', 'F1ck', 'fuuuuck', 'fu ck', 'Arsch loch', 'arschl0ch', 'Wichser!', 'w1chs3r', 'bitch', 'b!tch', 'b i t c h', 'a s s h o l e', 'Nutte', 'du Hure', 'h u r e', 'nigg3r', 'Fotze', 'motherfucker', 'fúck', 'fuсk', 'Kanaken', 'f*u*c*k', 'fu\u0301ck', 'huren sohn', 'k y s', 'spast', 's p a s t', 'Spasti'])('verdeckt „%s“', (x) => { expect(mask(tidy(x)).replace(/[ .-]/g, '')).toContain('***'); });
  it('verdeckt nur die Beschimpfung', () => { expect(mask('Komm her, du Hurensohn, zum Feuer')).toBe('Komm her, du *********, zum Feuer'); expect(mask('f i c k das')).toBe('* * * * das'); });
  it.each(['Assassine', 'Klassenkampf', 'Klasse!', 'Kassette', 'Marsch, Barsch', 'Fagott in Nigeria und Niger', 'dicke Rüstung', 'Schwanz des Drachen', 'the therapist is fickle', 'Scunthorpe', 'Analyse', 'Ass im Ärmel', 'who re-rolled that', 's passt schon', 'in 14 s; passt', "don't watch it's pic", 'Uhren und Fuhren', 'Bastardschwert', 'Zwickau', 'Schuhregal', '1337 455 80085', 'Bitte schön', 'Mongolei', 'Fukushima', 'grape and drape', 'Snigger', 'Integer', 'Hintergrund', 'Sexte', 'Ich brauche Heilung', 'Mist, so ein Trottel', 'Habitate', 'Spastik', 'Absolut', 'ran der Wand', 'Er wichst seine Stiefel nicht'])('lässt „%s“ stehen', (x) => { expect(mask(x)).toBe(x); });
  it('lässt jeden Text des Spiels stehen', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : /\.(ts|md)$/.test(f.name) ? [join(d, f.name)] : [])), bad: string[] = [];
    for (const f of [...files('src/data'), ...files('src/ui'), ...files('docs')]) for (const l of readFileSync(f, 'utf8').split('\n')) for (let i = 0; i < l.length; i += 400) { const s = l.slice(i, i + 400), m = mask(s); if (m !== s) bad.push(`${f}: ${[...s].filter((_, k) => m[k] === '*' && s[k] !== '*').join('')} … ${s.slice(Math.max(0, [...m].findIndex((c, k) => c === '*' && s[k] !== '*') - 20)).slice(0, 60)}`); } expect(bad).toEqual([]);
  }, 60_000);
  it('bleibt auch bei bösartigen Eingaben schnell', () => { const t = performance.now(); for (const x of ['f'.repeat(200), 'fu'.repeat(100), 'f '.repeat(100), 'hurensoh'.repeat(25), '1!|'.repeat(66)]) for (let i = 0; i < 20; i++) mask(x); expect(performance.now() - t).toBeLessThan(1500); });
  it('erkennt Wiederholungen und Links, und reinigt Namen von Wanderern', () => { expect(gist('Haaallo!!  Du')).toBe(gist('hallo du')); expect(gist('👍')).toBe('👍'); expect(links('schau http://a.de und www.b.com')).toBe(2); expect(links('nimm a.de')).toBe(1); expect(links('Gut. Dann los.')).toBe(0); expect(publicName('Hurensohn\u202e')).toBe('*********'); expect(publicName('\u200b')).toBe('Wanderer'); expect(publicName('Mira')).toBe('Mira'); });
});
