import { CAMERAS, keyName } from '../../../pack/shape/controls';
import { BODIES, FORMS, MOVES, MUSIC, TEAMS } from '../../../pack/shape/game';
import { cardDef } from '../../../pack/shape/game/cards';
import { type Block, ROLES, SETTINGS, TASKS, TRANSITIONS } from '../../../pack/shape/menus';
import { CLIP } from '../../../pack/shape/motions';
import { BASE, languageName } from '../../../pack/shape/texts';
import { VALUES } from '../../../pack/shape/interface';
import { type Path, getAt } from '../../core/diff';
import { valueNames } from '../../core/naming';
import { choicesOf } from './cards';
import type { Desk } from './model';

const first = (o: Readonly<Record<string, readonly string[]>>, v: string): string | undefined => o[v]?.[0];
export const ANCHOR_NAMES: Record<string, string> = { 'top-left': 'oben links', top: 'oben', 'top-right': 'oben rechts', left: 'links', center: 'Mitte', right: 'rechts', 'bottom-left': 'unten links', bottom: 'unten', 'bottom-right': 'unten rechts' };
const STYLE: Record<string, Record<string, string>> = {
  dir: { row: 'nebeneinander', column: 'untereinander', grid: 'Raster', free: 'frei an Ecken und Kanten' }, align: { start: 'Anfang', center: 'Mitte', end: 'Ende', stretch: 'ausfüllen' }, justify: { start: 'Anfang', center: 'Mitte', end: 'Ende', between: 'gleichmäßig' }, font: { plain: 'Schlicht', serif: 'Klassisch', round: 'Weich', mono: 'Schreibmaschine' }, text: { left: 'links', center: 'mittig', right: 'rechts' }, op: { ge: 'mindestens', le: 'höchstens', eq: 'gleich', ne: 'ungleich' }, anchor: ANCHOR_NAMES,
};
const TYPES: Record<string, string> = { number: 'Zahl', text: 'Text', bool: 'Ja/Nein' };
/** Meldet an, wie die Werte eigener Spiele heißen: Der Verlauf nennt „Fenster öffnen …“ statt `open` */
export function nameValues(d: Desk): void {
  const pick = (kind: Parameters<typeof choicesOf>[1], v: string): string | null => choicesOf(d, kind).find((x) => x.value === v)?.label ?? null, key = (p: Path) => String(p[p.length - 1]), value = (v: string): string | null => pick('value', v) ?? (SETTINGS as Record<string, string>)[v] ?? (VALUES as Record<string, { label: string }>)[v]?.label ?? null;
  valueNames.set('game', (p, v, data) => {
    const g = d.game.data, k = key(p); if (p.includes('names')) return v; if (p.includes('values') && p.includes('cards')) { const c = getAt(data, p.slice(0, -2)) as { card?: string } | undefined, f = cardDef(c?.card ?? '')?.fields.find((x) => x.key === k); if (!f) return null; if (f.kind === 'text' || f.kind === 'long') return v; if (f.kind === 'select') return f.options?.find(([x]) => x === v)?.[1] ?? null; return pick(f.kind, v); }
    switch (k) { case 'form': return FORMS[v as keyof typeof FORMS] ?? null; case 'body': return first(BODIES, v) ?? null; case 'team': return TEAMS[v as keyof typeof TEAMS] ?? null; case 'at': return v === 'heroes' ? 'Figuren' : 'Gegner'; case 'kind': return first(MOVES, v) ?? null; case 'path': return g.levels.flatMap((l) => l.paths).find((x) => x.id === v)?.name ?? null; case 'link': return g.levels.flatMap((l) => l.items).filter((i) => i.id === v).map((i) => i.name ?? g.things.find((t) => t.id === i.thing)?.name)[0] ?? null; case 'music': return (MUSIC as Record<string, string>)[v] ?? pick('tone', v); case 'type': return TYPES[v] ?? null; case 'model': return assetName(d, v); case 'own': return d.scripts.find((s) => s.id === v)?.name ?? null; case 'value': return v; case 'icon': return null; }
    if (p.includes('moves')) return v.startsWith(CLIP) ? v.slice(CLIP.length) : g.moves.find((m) => m.id === v)?.name ?? (k === 'name' ? v : null); return undefined;
  });
  valueNames.set('menus', (p, v, data) => {
    const k = key(p); if (['text', 'phoneText', 'items', 'max', 'than'].includes(k) && !p.includes('style') && !p.includes('phone')) return v; if (STYLE[k]) return STYLE[k]![v] ?? null;
    switch (k) { case 'role': return first(ROLES, v) ?? null; case 'task': return (TASKS as Record<string, string>)[v]?.replace(/ …$/, '') ?? null; case 'in': case 'out': return (TRANSITIONS as Record<string, string>)[v] ?? null; case 'tone': return pick('tone', v); case 'action': return d.controls.data.actions.find((a) => a.id === v)?.name ?? null; case 'image': case 'picture': return d.menus.data.images[v]?.name ?? null; case 'value': return personValue(v) ?? value(v); case 'kind': return null; }
    if (k === 'with') { const b = getAt(data, p.slice(0, -1)) as Block | undefined; switch (b?.task) { case 'open': return d.menus.data.menus.find((m) => m.id === v)?.name ?? null; case 'level': return pick('level', v); case 'players': return v; case 'language': return languageName(v); case 'change': { const m = /^([^+\-=]+)([+\-=].*)$/.exec(v); return m ? `${value(m[1]!.trim()) ?? m[1]} ${m[2]}` : null; } default: return null; } } return undefined;
  });
  valueNames.set('controls', (p, v) => { if (p[0] === 'keys' || p.includes('keys')) return keyName(v); if (key(p) === 'kind') return first(CAMERAS, v) ?? null; if (p.includes('touch') || key(p) === 'name') return v; return undefined; });
  valueNames.set('texts', (p, v) => (p[0] === 'start' ? (v === BASE ? 'Deutsch' : languageName(v)) : v));
}
/** `name2` → „Name von Person 2“ */
export const PERSON_VALUES = [['name', 'Name von Person'], ['punkte', 'Punkte von Person'], ['leben', 'Leben von Person'], ['hp', 'Lebenskraft von Person'], ['siege', 'gewonnene Spielfelder von Person']] as const;
export const OWN_VALUES: Record<string, string> = { hp: 'Lebenskraft der Figur', maxhp: 'volle Lebenskraft', gegner: 'Gegner übrig', feld: 'Name des Spielfelds', name: 'Name des Spiels', ende: 'Text zum Ende', sieger: 'Wer gewonnen hat', spieler: 'Zahl der Spieler' };
export function personValue(v: string): string | undefined { const m = /^([a-z]+)([1-4])$/.exec(v), n = m && PERSON_VALUES.find(([k]) => k === m[1]); return n ? `${n[1]} ${m![2]}` : OWN_VALUES[v]; }
export function assetName(d: Desk, v: string): string | null { const files = (d.ctx.project.toJSON().sections.assets as { files?: Record<string, { name: string }> } | undefined)?.files; return files?.[v.replace(/^asset:/, '')]?.name ?? null; }
