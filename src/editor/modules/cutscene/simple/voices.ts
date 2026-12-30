/** Stimmen der Figuren: die kurzen wortlosen Laute, die im Spiel zu jeder Dialogzeile gehören. */
import { LENT_VOICE } from '../../../../audio/standIns';
import type { VoiceDoc } from '../../../../pack/shape/cutscenes';
import { TONES } from '../../audio/names';
import type { Editor } from '../editor';
import type { Tone } from './templates';

export const TONE_NAMES = Object.entries(TONES).map(([value, label]) => ({ value, label }));
const rowOf = (ed: Editor, person: string, tone: string) => ed.hub.row(`laut/${person}/${tone}`);
/** Wessen Stimme eine Figur hat; null = keine. Held und Begleiter wechseln mit der Gruppe und haben darum keine. */
export function personOf(ed: Editor, ref: string): string | null { const bare = ref.replace(/^(npc|film_npc|film)_/, ''); for (const x of [ref, bare, LENT_VOICE[ref], LENT_VOICE[bare]]) if (x && rowOf(ed, x, 'neutral')) return x; return null; }
let turn = 0;
/** Ein Laut in dieser Stimmung, reihum in allen Fassungen */
export async function utterOf(ed: Editor, ref: string, tone: Tone): Promise<Omit<VoiceDoc, 'at' | 'line'> | null> { const p = personOf(ed, ref), files = p ? (rowOf(ed, p, tone) ?? rowOf(ed, p, 'neutral'))?.files ?? [] : []; const f = files[turn++ % Math.max(1, files.length)]; if (!f || f.startsWith('eigen/')) return null; const name = `../${f.replace(/#.*$/, '').replace(/\.mp3$/, '')}`; return { name, dur: await ed.need().voiceLength(name) }; }
/** Stimmung eines gesetzten Lauts */ export const toneOf = (name: string): Tone => (/\/([a-z]+)_\d+$/.exec(name)?.[1] as Tone | undefined) ?? 'neutral';
