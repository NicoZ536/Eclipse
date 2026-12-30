import type { CueBus, SoundBus } from '../../../pack/shape/sounds';
import type { SoundItem, SoundKind } from './game';

/** Deutsche Namen für Busse, Arten, Zustände und Räume. Reine Texte. */
export const BUS: Record<SoundBus, [name: string, hint: string]> = {
  own: ['Eigenes', 'Eigene Treffer, Fähigkeiten, Schritte'], danger: ['Gefahr', 'Warnzeichen vor Angriffen'], boss: ['Boss', 'Körper und Angriffe des Bosses'], foe: ['Gegner', 'Gewöhnliche Gegner'], ally: ['Partner', 'Mitspieler, Begleiter, Beschworene'], world: ['Welt', 'Beute, Tore, Ereignisse'], air: ['Umgebung', 'Klangteppiche, Feuer, Wasser, Zufall'], ui: ['Oberfläche', 'Knöpfe und Fenster'], score: ['Akzente', 'Kurze Musikakzente'], music: ['Musik', 'Stücke mit ihren Schichten'], voice: ['Stimmen', 'Laute der Personen und Filme'], hall: ['Hall', 'Rückweg aus dem Raum'],
};
export const KIND: Record<SoundKind, string> = { effect: 'Einzelklänge', loop: 'Dauerklänge', accent: 'Musikakzente', bed: 'Atmosphären', music: 'Musikstücke', voice: 'Stimmen', film: 'Filmstimmen' };
export const TONES: Record<string, string> = { neutral: 'neutral', think: 'nachdenklich', happy: 'fröhlich', laugh: 'lacht', sad: 'traurig', surprised: 'überrascht', angry: 'zornig', hurt: 'verletzt', threat: 'drohend', triumph: 'triumphierend' };
export const STATES: [id: string, name: string, hint: string][] = [['still', 'Ruhe', 'Nur die Welt, die Musik schweigt'], ['roam', 'Erkunden', 'Bett allein'], ['tense', 'Spannung', 'Bett leiser, darunter der Puls'], ['fight', 'Kampf', 'Mit Schlagwerk'], ['high', 'Harter Kampf', 'Mit Schlagwerk und Blech'], ['gate', 'Vor dem Tor', 'Nur der Grundton'], ['boss', 'Boss', 'Eigenes Stück mit Phasen']];
export const STATE: Record<string, string> = { ...Object.fromEntries(STATES.map(([k, n]) => [k, n])), menu: 'Menü', after: 'Nach dem Boss', end: 'Schluss' };
export const ROOM: Record<string, string> = { platz: 'Offener Platz', wald: 'Wald', hof: 'Hof', schlucht: 'Schlucht', halle: 'Halle', kammer: 'Kammer', wasserhalle: 'Wasserhalle', wasserflaeche: 'Wasserfläche', lavakessel: 'Lavakessel', leere: 'Leere' };
export const DUCK: Record<string, string> = { danger: 'Gefahr gilt mir', dangerGo: 'Jetzt ausweichen', heavyHit: 'Schwerer eigener Treffer', heavyHurt: 'Schwer getroffen', hurt: 'Getroffen', parry: 'Parade', parryHeavy: 'Parade gegen schweren Schlag', dodgePerfect: 'Perfekt ausgewichen', downed: 'Gefallen', ultimate: 'Ultimative Fähigkeit', bossChannel: 'Boss sammelt sich', bossCall: 'Ruf des Bosses', accent: 'Musikakzent', speech: 'Filmstimme', speechSoft: 'Filmstimme, sanft', utter: 'Laut einer Person', pet: 'Kater streicheln', choice: 'Segen wählen', bossPhase: 'Wandlung des Bosses', expose: 'Schadensfenster', mist: 'Nebeljagd', drown: 'Ertränken', legendary: 'Legendärer Fund', mythic: 'Mythischer Fund', window: 'Offenes Fenster', pause: 'Pause' };
export const SQUEEZE: [key: 'close' | 'rest' | 'limit', name: string, hint: string][] = [['close', 'Nah', 'Eigenes und Gefahr'], ['rest', 'Übriges', 'Boss, Gegner, Welt, Musik'], ['limit', 'Begrenzer', 'Alles zusammen, fängt Spitzen ab']];
export const cueBus = (b: CueBus) => BUS[b][0];

/** Gruppe in der Liste nach Paket und Art. `name` löst Kennungen von Gegnern, Gebieten und Personen auf */
export function groupOf(s: Pick<SoundItem, 'id' | 'kind' | 'pack'>, name: (id: string) => string | undefined): string {
  if (s.kind === 'music') return 'Musikstücke'; if (s.kind === 'film') return 'Filmstimmen'; const [k, id = ''] = s.pack.split(':') as [string, string?], n = name(id) ?? id.replace(/_/g, ' '); if (s.kind === 'accent') return 'Musikakzente'; if (/^cat_/.test(s.id)) return 'Kuschel und Gizmo';
  return { kern: 'Kampf', klasse: `Klasse · ${n}`, fam: `Gegner · ${n}`, boss: `Boss · ${n}`, bosskern: 'Alle Bosse', region: `Gebiet · ${n}`, laut: `Stimme · ${n}`, start: 'Oberfläche', basis: 'Zuflucht', lauf: 'Auf Expedition', wirkung: 'Wirkungen', welt: 'Welt' }[k] ?? (id ? `${k[0]!.toUpperCase()}${k.slice(1)} · ${n}` : k[0]!.toUpperCase() + k.slice(1));
}
const ACCENT: Record<string, string> = { aufgerichtet: 'Wieder aufgerichtet', aufstieg: 'Stufenaufstieg', boss_auftritt: 'Auftritt', boss_phase: 'Wandlung', boss_tod: 'Tod', elite: 'Elitegegner erscheint', gefallen: 'Gefallen', geraeumt: 'Ort geräumt', hinterhalt: 'Hinterhalt', letztes_siegel: 'Letztes Siegel', puls: 'Spannungspuls', segen: 'Segen', siegel: 'Siegel gebrochen', ton: 'Grundton vor dem Tor', welle: 'Nächste Welle' };
/** `ak_boss_phase_ash_tyrant_2` → „Wandlung 2 · Name des Bosses“, `ak_segen_c` → „Segen (in C)“ */
function accentTitle(id: string, name: (id: string) => string | undefined): string {
  const body = id.replace(/^ak_/, ''), key = Object.keys(ACCENT).sort((a, b) => b.length - a.length).find((k) => body === k || body.startsWith(`${k}_`)); if (!key) return body.replace(/_/g, ' ');
  const rest = body.slice(key.length + 1), phase = /_(\d)$/.exec(rest)?.[1], who = rest.replace(/_\d$/, ''); if (!rest) return ACCENT[key]!; if (/^[a-h]$/.test(rest)) return `${ACCENT[key]} (in ${rest.toUpperCase()})`; return `${ACCENT[key]}${phase ? ` ${phase}` : ''} · ${name(who) ?? who.replace(/_/g, ' ')}`;
}
/** Titel in Alltagssprache, die Kennung steht daneben */
export function titleOf(s: Pick<SoundItem, 'id' | 'kind'>, what: string | undefined, name: (id: string) => string | undefined): string {
  if (s.kind === 'accent') return accentTitle(s.id, name); const [, a, b] = s.id.split('/'); if (s.kind === 'music') return a!.startsWith('boss_') ? `Boss: ${name(a!.slice(5)) ?? a!.slice(5)}` : { title: 'Titelbild', hub: 'Zuflucht', victory: 'Sieg', defeat: 'Niederlage' }[a!] ?? name(a!) ?? a!; if (s.kind === 'voice') return `${name(a!) ?? a} ${TONES[b!] ?? b}`; what = what?.replace(/^[…\s]+/, '').split(/;\s| \(/)[0]; return what ? what[0]!.toUpperCase() + what.slice(1) : s.id.replace(/_/g, ' ');
}
export const PEOPLE: Record<string, string> = { veyra: 'Reesa', brannoc: 'Brannoc', talla: 'Talla', maera: 'Maera', corvin: 'Corvin', ysolde: 'Ysolde', merchant: 'Wanderhändler', lost_soul: 'Verlorene Seele', hub: 'Zuflucht' };
