/**
 * Sammelt alle festen Sprechtexte mit Sprecher: npx tsx tools/voicelines.ts > zeilen.json
 * Erzählte Sätze zwischen „…" gehören der Erzählstimme und werden getrennt ausgewiesen.
 */
import '../src/sim/content';
import { NPCS } from '../src/data/npcs';
import { LORE } from '../src/data/lore';
import { ARRIVAL } from '../src/data/story/arrival';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { ENDING, ENDING_AGAIN } from '../src/data/story/ending';
import { REST, VISIONS } from '../src/data/story/visions';
import type { TalkDef } from '../src/data/story/types';
import { voiceKey } from '../src/audio/Audio';

interface Line { key: string; who: string; where: string; text: string }
const out = new Map<string, Line>(), add = (who: string, where: string, text: string) => { const key = voiceKey(text); if (!out.has(key)) out.set(key, { key, who, where, text }); };
const talk = (t: TalkDef, who: string) => { for (const [k, s] of Object.entries(t.steps)) { const w = s.who === undefined ? who : s.who || 'Erzählstimme'; add(w, `${t.id}/${k}`, s.text); for (const a of s.alt ?? []) add(w, `${t.id}/${k}/${a[0]}`, a[1]); } };
for (const n of NPCS) { for (const t of n.talks) talk(t, n.name); for (const l of n.idle) add(n.name, `${n.id}/idle`, l.text); }
for (const v of [...VISIONS, ENDING, ENDING_AGAIN]) talk(v, 'Erzählstimme');
const walk = (who: string, where: string, v: unknown) => { if (typeof v === 'string') { if (v.length > 12 && /[ .!?…]/.test(v)) add(who, where, v); } else if (Array.isArray(v)) v.forEach((x) => walk(who, where, x)); else if (v && typeof v === 'object') { const t = (v as { text?: unknown }).text; if (typeof t === 'string') add(who, where, t); else for (const [k, x] of Object.entries(v)) walk(who, `${where}/${k}`, x); } };
walk('Erzählstimme', 'arrival', ARRIVAL); walk('Erzählstimme', 'rest', REST); walk('Erzählstimme', 'lore', LORE);
for (const [id, l] of Object.entries(BOSS_LINES)) walk(id, `boss/${id}`, l);
console.log(JSON.stringify([...out.values()], null, 1));
