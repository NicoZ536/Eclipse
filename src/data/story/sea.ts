/** Fundstücke und Bild im Feuer zum Nebelmeer. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { UNDERCITY_READY } from '../stages';
import { BOSS_FLAG as B, talk } from './types';

/** Tagebuch von Elske Falk, Swantjes Großmutter und Schwester von Corvins Großvater: der Reihe nach, was mit den Schiffen geschah. */
const PAGES: string[] = [
  'Es ist jetzt drei Wochen dunkel, und die Toten stehen auf. Mein Bruder will in der Stadt bleiben, ich will aufs Schiff. Wir haben gestritten und uns dann umarmt. Er hat mir sein gutes Messer gegeben. Elske Falk',
  `Wir sind neunzehn Schiffe. Kapitänin Runa führt uns an. ${UNDERCITY_READY ? 'Der Rat von Valtheris hat ihr einen Schlüssel in die Hand gedrückt und nicht gesagt, wofür. Sie hängt ihn sich um den Hals und fragt nicht weiter.' : 'Sie steht Tag und Nacht am Steuer und schläft nur im Stehen. Wenn jemand weint, lässt sie ein Lied anstimmen.'} Elske Falk`,
  'Die Leute hatten Angst, dass wir umkehren müssen. Da ist Runa auf die Reling gestiegen und hat gerufen: „Ich bringe euch nie zurück zu den Toten. Das verspreche ich euch!“ Alle haben gejubelt. Elske Falk',
  'Seit neun Tagen fahren wir durch Nebel. Drei Schiffe sind auf ein Riff gelaufen. Gesche ist mit einer Glocke hinaufgeklettert und läutet jetzt Tag und Nacht, damit die anderen vorbeifinden. Elske Falk',
  'Wir haben vier Inseln gefunden und Hütten auf Pfählen gebaut. Einige wollten zurück und nachsehen, ob es an der Küste wieder sicher ist. Runa hat ihrem Bootsmann befohlen, alle Boote zu zerlegen. Elske Falk',
  'Auf drei Inseln haben wir Signalfeuer gebaut. Wenn die Küste sicher ist, zünden wir sie an, und dann fahren alle heim. Heute hat meine Enkelin Swantje gefragt, was eine Küste ist. Elske Falk',
  'Runa ist letzten Winter gestorben. Heute Nacht hat sie wieder auf dem Deck gestanden und ihre Runde gemacht, wie immer. Die Feuer hat bis heute niemand angezündet. Ich bin alt. Vielleicht macht es Swantje. Elske Falk',
];
export const SEA_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `sea_${i + 1}`, region: 'mistsea', title: `Elskes Tagebuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const SEA_VISION = talk('vision_sea', { needs: [B.captain], title: 'Die Schiffe kommen heim' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch das Meer vor hundert Jahren. Neunzehn Schiffe fahren in den Nebel hinein. Vorn auf der „Morgenstern“ steht Kapitänin Runa' + (UNDERCITY_READY ? ' und hält einen Schlüssel fest.' : ' und hält die Hand fest am Steuer.'), options: [...(UNDERCITY_READY ? [['Woher hat sie den Schlüssel?', 'key'] as [string, string]] : []), ['Und was geschieht heute?', 'now']] },
  ...(UNDERCITY_READY ? { key: { text: 'Vom Rat der Stadt Valtheris. Ein Ratsherr legt ihn ihr in die Hand und sieht sie dabei nicht an. „Werft ihn ins Meer, wenn ihr weit genug weg seid“, sagt er. Sie hat ihn behalten.', options: [['Und was geschieht heute?', 'now']] } } : {}),
  now: { text: 'Heute ist der Nebel weg. Auf Heringsholm stehen die Leute am Strand und halten sich die Hände vor die Augen, weil die Sonne so hell ist. Dann schieben sie ihre Boote ins Wasser.', options: [['Aufstehen.']] },
});
