/** Fundstücke und Vision der Frostkrone. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { BOSS_FLAG as B, talk } from './types';
export const FROST_LORE: LoreDef[] = [
  { id: 'frost_letter', region: 'frostcrown', title: 'Brief an die Burg', text: 'Wir fahren morgen früh los und sind zum Abendessen da. Linn hat ihre Handschuhe verloren und trägt jetzt meine, sie reichen ihr bis zu den Ellbogen. Macht bitte überall Licht, sie zählt so gern die Laternen am Weg.\n\nEdda' },
  { id: 'frost_kitchen', region: 'frostcrown', title: 'Küchenzettel', text: 'Heute Abend: Hühnersuppe, Milchbrot, Bratäpfel. Der größte Apfel ist für Linn. Warm halten, bis sie da ist.\n\nAndere Tinte: Noch einmal aufwärmen.\nAndere Tinte: Noch einmal.' },
  { id: 'frost_watch', region: 'frostcrown', title: 'Dienstplan der Zinnenwache', text: 'Erste Wache: Ingvar.\nZweite Wache: Ingvar, weil Bo Fieber hat.\nDritte Wache: Ingvar.\n\nWenn der Schlitten kommt, bitte alle wecken. Wirklich alle, auch Bo.' },
  { id: 'frost_halvar', region: 'frostcrown', title: 'Halvars Kalender', text: 'Pass geräumt.\nPass geräumt.\nPass geräumt, danach Schneefall.\nPass geräumt. Edda hat gerufen, sie braucht mich nicht mehr. Ich habe gesagt, der Schlitten braucht mich noch.\nPass geräumt.' },
  { id: 'frost_firewood', region: 'frostcrown', title: 'Mahnung eines Holzhändlers', text: 'An die Burg Frostkrone: Ihr habt in einer Woche vierzig Wagen Brennholz bestellt. Ich liefere gern. Aber meine Fahrer sagen, eure Amme trägt jedes Feuer in den Hof zu dem leeren Schlitten. Bitte kümmert sich jemand um die Frau.' },
  { id: 'frost_stoves', region: 'frostcrown', title: 'Befehl des Fürsten', text: 'Alle Öfen der Burg sind Tag und Nacht zu heizen, egal, was es kostet. Meine Tochter soll es warm haben, wenn sie gefunden wird.\n\nDarunter: Herr, wir haben sie gefunden. Bitte kommt herunter. Karhaz hat nicht unterschrieben.' },
  { id: 'frost_rhyme', region: 'frostcrown', title: 'Kreideschrift, in Kinderhöhe', text: 'Am Weg stehen fünf Laternen. Wenn ich die fünfte sehe, sind wir da. Papa wartet dann schon oben am Tor.\n\nLinn' },
  { id: 'frost_note', region: 'frostcrown', title: 'Zettel aus dem Schlitten', text: 'Edda ist nur kurz Holz holen. Ich darf so lange auf das Licht aufpassen. Bitte nicht auspusten.\n\nLinn' },
];
export const FROST_VISION = talk('vision_frost', { needs: [B.nurse], title: 'Vision: Der Schlitten' }, {
  a: { text: 'Im Feuer liegt Schnee. Auf dem Pass steht ein Schlitten schief, und unter drei Decken schaut ein Kind hervor. „Ich bin gleich wieder da, Linn“, sagt Edda, die Amme, und nimmt die Axt.', options: [['Edda nachgehen.', 'wood'], ['Bei Linn bleiben.', 'child']] },
  wood: { text: 'Edda hat den Arm voll Holz, aber der Sturm hat ihre Spur zugeschneit. Sie findet den Weg nicht mehr. Halvar, der Kutscher, ist ins Tal gelaufen, um Hilfe zu holen.', options: [['Weiter hinsehen.', 'end']] },
  child: { text: 'Linn hält ihre Laterne fest und passt auf, dass sie nicht ausgeht. Sie wartet auf Edda und wird immer müder.', options: [['Weiter hinsehen.', 'end']] },
  end: { text: 'Als Edda den Schlitten wiederfindet, ist Linn erfroren. Ihr Vater Karhaz lässt danach die Kette für die Sonne schmieden, damit nie wieder ein Kind friert.', options: [['Aufstehen.']] },
});
