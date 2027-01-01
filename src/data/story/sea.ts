/** Fundstücke und Bild im Feuer zum Nebelmeer. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { UNDERCITY_READY } from '../stages';
import { BOSS_FLAG as B, talk } from './types';

/** Tagebuch von Elske Falk, Swantjes Großmutter und Schwester von Corvins Großvater: der Reihe nach, was mit den Schiffen geschah. */
const PAGES: string[] = [
  'Es ist jetzt drei Wochen dunkel, und die Toten stehen auf. Mein Bruder will an der Küste bleiben, ich will aufs Schiff. Wir haben gestritten und uns dann umarmt. Er hat mir sein gutes Messer gegeben.\n\nElske Falk',
  `Wir sind neunzehn Schiffe. Kapitänin Runa führt uns an. ${UNDERCITY_READY ? 'Der Rat von Valtheris hat ihr einen Schlüssel in die Hand gedrückt und nicht gesagt, wofür. Sie hängt ihn sich um den Hals und fragt nicht weiter.' : 'Sie steht Tag und Nacht am Steuer und schläft nur im Stehen. Wenn jemand weint, lässt sie ein Lied anstimmen.'}\n\nElske Falk`,
  'Die Leute hatten Angst, dass wir umkehren müssen. Da ist Runa auf die Reling gestiegen und hat gerufen: „Ich bringe euch nie zurück zu den Toten. Das verspreche ich euch!“ Alle haben gejubelt.\n\nElske Falk',
  'Seit neun Tagen fahren wir durch Nebel. Drei Schiffe sind auf ein Riff gelaufen. Gesche ist mit einer Glocke hinaufgeklettert und läutet jetzt Tag und Nacht, damit die anderen vorbeifinden.\n\nElske Falk',
  'Wir haben vier Inseln gefunden und Hütten auf Pfählen gebaut. Einige wollten zurück und nachsehen, ob es an der Küste wieder sicher ist. Runa hat ihrem Bootsmann befohlen, alle Boote zu zerlegen.\n\nElske Falk',
  'Auf drei Inseln haben wir Signalfeuer gebaut. Wenn die Küste sicher ist, zünden wir sie an, und dann fahren alle heim. Heute hat meine Enkelin Swantje gefragt, was eine Küste ist.\n\nElske Falk',
  'Runa ist letzten Winter gestorben. Heute Nacht hat sie wieder auf dem Deck gestanden und ihre Runde gemacht, wie immer. Die Feuer hat bis heute niemand angezündet. Ich bin alt. Vielleicht macht es Swantje.\n\nElske Falk',
];
export const SEA_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `sea_${i + 1}`, region: 'mistsea', title: `Elskes Tagebuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const SEA_VISION = talk('vision_sea', { needs: [B.captain], title: 'Die Schiffe kommen heim' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch das Meer vor hundert Jahren. Neunzehn Schiffe fahren in den Nebel hinein. Vorn auf der „Morgenstern“ steht Kapitänin Runa' + (UNDERCITY_READY ? ' und hält einen Schlüssel fest.' : ' und hält die Hand fest am Steuer.'), options: [...(UNDERCITY_READY ? [['Woher hat sie den Schlüssel?', 'key'] as [string, string]] : []), ['Und was geschieht heute?', 'now']] },
  ...(UNDERCITY_READY ? { key: { text: 'Vom Rat der Stadt Valtheris. Ein Ratsherr legt ihn ihr in die Hand und sieht sie dabei nicht an. „Werft ihn ins Meer, wenn ihr weit genug weg seid“, sagt er. Sie hat ihn behalten.', options: [['Und was geschieht heute?', 'now']] } } : {}),
  now: { text: 'Heute ist der Nebel weg. Auf Heringsholm stehen die Leute am Strand und halten sich die Hände vor die Augen, weil die Sonne so hell ist. Dann schieben sie ihre Boote ins Wasser.', options: [['Aufstehen.']] },
});

/** Gleich nach dem ersten Sieg über Runa: Sie sieht zum ersten Mal wieder die Sonne, und Swantje ist an Bord gekommen (data/quests/moments/mistsea_end). */
export const SEA_TRUTH = talk('sea_truth', { title: 'Auf der „Morgenstern“' }, {
  won: { who: 'Kapitänin Runa', sound: 'fleet_captain', tone: 'sad', text: 'Ihr habt gewonnen. Jetzt fahrt bitte wieder, aber ohne meine Leute. Ich habe versprochen, dass ich sie nie zu den Toten zurückbringe.', options: [['Dreh dich bitte einmal um, Kapitänin.', 'sun']] },
  sun: { who: '', text: 'Runa dreht sich um. Über dem Meer steht die Sonne, und auf den Inseln brennen drei Feuer. Runa zählt sie zweimal. Dann nimmt sie die Hand vom Säbel.', options: [['Die Küste ist sicher.', 'swantje']] },
  swantje: { who: 'Swantje', sound: 'swantje', tone: 'happy', text: 'Kapitänin? Ich bin Swantje, die Enkelin von Elske Falk. Du musst uns gar nicht zurückbringen. Rudern können wir selbst!', options: [['Und das Mädchen am Steg lässt dich grüßen.', 'girl']] },
  girl: { who: 'Kapitänin Runa', sound: 'fleet_captain', tone: 'surprised', text: 'Die Kleine mit den nassen Schuhen? Sie hat uns damals als Einzige gewunken. Ich habe hundert Jahre lang gehofft, dass jemand sie ins Warme bringt.', options: [['Heute bringt sie andere ins Warme.', UNDERCITY_READY ? 'key' : 'end']] },
  ...(UNDERCITY_READY ? { key: { who: 'Kapitänin Runa', sound: 'fleet_captain', tone: 'think' as const, text: 'Dann nehmt noch diesen Schlüssel mit. Er ist vom Rat von Valtheris. Ich sollte ihn weit draußen ins Meer werfen und keine Fragen stellen. Ich habe ihn behalten, und die Frage auch.', options: [['Wir finden heraus, wozu er gehört.', 'end'] as [string, string]] } } : {}),
  end: { who: 'Kapitänin Runa', sound: 'fleet_captain', tone: 'happy', text: 'Swantje, sag allen: Wir fahren heim. Ich bleibe als Letzte hier und lasse meine Laterne brennen, bis das letzte Boot an der Küste ist. So macht man das als Kapitänin.', options: [['Gute Wache, Kapitänin.']] },
});

/** Nach dem ersten Sieg über Runa am Ende des Kapitels: Die ersten Boote legen am Alten Steg an (sim/world/sea/homecoming). */
export const HOMECOMING = talk('scene_sea_home', { title: 'Am Alten Steg' }, {
  a: { text: 'Zwei Boote legen am Steg an, die ersten von den Inseln. Ein alter Mann steigt aus, kniet sich hin und küsst den Sand. Danach hustet er eine Weile, denn Sand schmeckt nicht besonders gut.', options: [['Ihm aufhelfen.', 'reesa']] },
  reesa: { who: 'Reesa', sound: 'veyra', tone: 'happy', text: 'Willkommen an der Küste! Eure Großeltern habe ich hier abfahren sehen, da war ich sieben und hatte nasse Schuhe. Kommt ans Feuer, es gibt Suppe. Und nein, sie ist nicht aus Hering.', options: [['Swantje, das ist Corvin Falk.', 'falk']] },
  falk: { who: 'Swantje', sound: 'swantje', tone: 'laugh', text: 'Ein Falk, wie ich! Dann war dein Großvater der Bruder von meiner Elske! Warum drückst du mir denn jetzt einen Topf in die Hand?', options: [['Das macht er vor Freude.', 'runa']] },
  runa: { text: 'Corvin sagt gar nichts, zum ersten Mal, seit ihr ihn kennt. Weit draußen geht eine Laterne dreimal aus und wieder an. So verabschieden sich Schiffe. Runa hat ihr Wort gehalten.', options: [['Zu den anderen ans Feuer gehen.']] },
});
