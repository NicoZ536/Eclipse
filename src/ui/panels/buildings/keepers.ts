/** Hüter der sechs Gebäude und ihre Begrüßung. */
import type { AudioApi } from '../../../contracts/app';
import type { BuildingId } from '../../../contracts/ids';
import type { Tone } from '../../../contracts/sim';

export interface Keeper { npc: string; name: string; role: string; /** `tone`: Stimmung für den kurzen Laut beim Öffnen */ lines: { text: string; tone: Tone }[] }
export const KEEPER: Record<BuildingId, Keeper> = {
  smithy: { npc: 'brannoc', name: 'Brannoc', role: 'Schmied', lines: [{ tone: 'neutral', text: 'Leg deine Waffe auf den Amboss. Ich mache sie stärker.' }, { tone: 'happy', text: 'Die Esse ist heiß. Was soll ich dir schmieden?' }, { tone: 'angry', text: 'Mit so einer stumpfen Klinge gehst du mir nicht durchs Portal. Gib her!' }, { tone: 'neutral', text: 'Was du nicht mehr brauchst, zerlege ich. Aus dem Eisen wird etwas Besseres.' }] },
  archive: { npc: 'ysolde', name: 'Ysolde', role: 'Archivarin', lines: [{ tone: 'happy', text: 'Gut, dass du da bist! Bei mir lernst du neue Fähigkeiten.' }, { tone: 'think', text: 'Hast du unterwegs etwas Geschriebenes gefunden? Hier kannst du alles noch einmal lesen.' }, { tone: 'neutral', text: 'Wenn du wissen willst, wogegen ein Gegner schwach ist, sieh im Bestiarium nach.' }, { tone: 'happy', text: 'Setz dich! Welches Buch möchtest du aufschlagen?' }] },
  sanctuary: { npc: 'maera', name: 'Maera', role: 'Priesterin', lines: [{ tone: 'neutral', text: 'Hier helfen dir die Seelen, die Ruhe gefunden haben. Womit sollen sie dich stärken?' }, { tone: 'happy', text: 'Setz dich, der Boden ist zu kalt zum Knien. Was brauchst du?' }, { tone: 'neutral', text: 'Was du hier bekommst, behältst du für immer.' }, { tone: 'laugh', text: 'Die Seelen streiten sich schon, wer dir helfen darf. Such dir eine aus.' }] },
  market: { npc: 'corvin', name: 'Corvin', role: 'Händler', lines: [{ tone: 'happy', text: 'Willkommen! Alles hier ist zu verkaufen. Außer mir.' }, { tone: 'happy', text: 'Sieh dich um! Anschauen kostet nichts, mitnehmen schon.' }, { tone: 'neutral', text: 'Bring mir, was du nicht brauchst. Ich zahle sofort.' }, { tone: 'laugh', text: 'Heute zum Freundschaftspreis! Der ist genauso hoch wie gestern.' }] },
  training: { npc: 'talla', name: 'Talla', role: 'Ausbilderin', lines: [{ tone: 'happy', text: 'Da bist du ja! Los, Waffe hoch, wir üben!' }, { tone: 'happy', text: 'Die Übungspuppe schlägt nicht zurück. Probier an ihr alles aus!' }, { tone: 'neutral', text: 'Geh da draußen nie allein los! Such dir einen Begleiter aus.' }, { tone: 'happy', text: 'Du wirst jeden Tag besser! Ich sehe das!' }] },
  portal: { npc: 'veyra', name: 'Reesa', role: 'Portalwächterin', lines: [{ tone: 'neutral', text: 'Such dir auf der Karte aus, wohin du willst. Ich öffne dir das Portal.' }, { tone: 'happy', text: 'Geh ruhig los. Wenn du fällst, holt dich das Feuer hierher zurück.' }, { tone: 'neutral', text: 'Sieh dir vorher das empfohlene Level an. Sonst wird es sehr schwer.' }, { tone: 'happy', text: 'Alles gepackt? Dann such dir ein Gebiet aus.' }] },
};
/** Eine Zeile je Besuch; wechselt mit jedem Öffnen. */
let visits = Math.floor(Math.random() * 12);
export const greet = (id: BuildingId): { text: string; tone: Tone } => { const l = KEEPER[id].lines; return l[visits++ % l.length]!; };
/** Zeile des Hüters beim Öffnen, dazu sein kurzer Laut */
export const welcome = (ui: { audio: AudioApi }, id: BuildingId): string => { const l = greet(id); ui.audio.greet?.(KEEPER[id].npc, l.tone, l.text); return l.text; };
