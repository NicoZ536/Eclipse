/** Fundstücke und Vision der Frostkrone. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { BOSS_FLAG as B, talk } from './types';
export const FROST_LORE: LoreDef[] = [
  { id: 'frost_letter', region: 'frostcrown', title: 'Brief an die Burg', text: 'Wir fahren morgen früh los und sind zum Abendessen da. Linn hat ihre Handschuhe verloren und trägt jetzt meine, sie reichen ihr bis zu den Ellbogen. Macht bitte überall Licht, sie zählt so gern die Laternen am Weg.\n\nEdda' },
  { id: 'frost_kitchen', region: 'frostcrown', title: 'Küchenzettel', text: 'Heute Abend: Hühnersuppe, Milchbrot, Bratäpfel. Der größte Apfel ist für Linn. Warm halten, bis sie da ist.\n\nAndere Tinte: Noch einmal aufwärmen.\nAndere Tinte: Noch einmal.' },
  { id: 'frost_watch', region: 'frostcrown', title: 'Dienstplan der Zinnenwache', text: 'Erste Wache: Ingvar.\nZweite Wache: Ingvar, weil Bo Fieber hat.\nDritte Wache: Ingvar.\n\nWenn der Schlitten kommt, bitte alle wecken. Wirklich alle, auch Bo.' },
  { id: 'frost_halvar', region: 'frostcrown', title: 'Halvars Kalender', text: 'Pass geräumt.\nPass geräumt.\nPass geräumt, danach Schneefall.\nPass geräumt. Zwei Leute gesehen, die keine Fußspuren machen. Habe ihnen gesagt, sie sollen trotzdem außen herumgehen.\nPass geräumt.' },
  { id: 'frost_firewood', region: 'frostcrown', title: 'Mahnung eines Holzhändlers', text: 'An die Burg Frostkrone: Ihr habt in einer Woche vierzig Wagen Brennholz bestellt. Ich liefere gern. Aber über euren Dächern steht kein Rauch, und ich wüsste doch gern, wohin das ganze Feuer verschwindet.' },
  { id: 'frost_stoves', region: 'frostcrown', title: 'Befehl des Fürsten', text: 'Alle Öfen der Burg sind Tag und Nacht zu heizen, egal, was es kostet. Meine Tochter soll es warm haben, wenn sie gefunden wird.\n\nDarunter: Herr, wir haben sie gefunden. Bitte kommt herunter. Karhaz hat nicht unterschrieben.' },
  { id: 'frost_rhyme', region: 'frostcrown', title: 'Abzählreim, mit Kreide an der Wand', text: 'Eins brennt hell und zwei brennt klein,\ndrei scheint mir ins Bett hinein,\nvier steht draußen vor der Tür,\nfünf ist aus. Wer kann dafür?' },
  { id: 'frost_note', region: 'frostcrown', title: 'Zettel aus dem Schlitten', text: 'Edda ist nur kurz Holz holen. Ich darf so lange auf das Licht aufpassen. Bitte nicht auspusten.\n\nLinn' },
];
export const FROST_VISION = talk('vision_frost', { needs: [B.nurse], title: 'Vision: Der Schlitten' }, {
  a: { text: 'Im Feuer liegt Schnee. Auf dem Pass steht ein Schlitten schief, und unter drei Decken schaut ein Kind hervor. „Ich bin gleich wieder da“, sagt eine Frau und nimmt die Axt.', options: [['Der Frau nachgehen.', 'wood'], ['Beim Kind bleiben.', 'child']] },
  wood: { text: 'Sie hat den Arm voll Holz, als der Wind sich dreht. Ihre Spur ist zugeschneit. Sie ruft, und weit unten antwortet ein Mann, der in die falsche Richtung läuft.', options: [['Weiter hinsehen.', 'end']] },
  child: { text: 'Das Kind zählt die Laternen am Weg und kommt bis vier. Die fünfte ist aus, also fängt es noch einmal von vorn an.', options: [['Weiter hinsehen.', 'end']] },
  end: { text: 'Dann liegt wieder nur Holz in der Glut. Es knackt, und ihr rückt ein Stück näher heran.', options: [['Aufstehen.']] },
});
