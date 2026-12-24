/** Worte von Edda und Halvar, den Bossen der Frostkrone. Eingehängt in ./bossLines. */
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const FROST_LINES: Record<'frost_nurse' | 'snow_warden', { first: BossMoments; again: BossMoments }> = {
  frost_nurse: {
    first: {
      intro: [l('sad', 'Ich bin Edda, die Amme von Linn. Das Kind friert, also brauche ich jedes Feuer. Eures auch!')],
      phase2: [l('angry', 'Gebt mir das Feuer! Linn hat eiskalte Hände, und ihr steht hier und wärmt euch!')],
      phase3: [l('hurt', 'Ich war nur kurz Holz holen! Als ich zurückkam, war sie schon erfroren!')],
      death: [l('sad', 'Linn ist tot. Das weiß ich schon lange. Nehmt ihre Laterne mit, dann brennt sie wenigstens für jemanden.')],
    },
    again: {
      intro: [l('sad', 'Linn friert nicht mehr, das weiß ich jetzt. Aber die Kette der Sonne weckt mich, und dann nehme ich wieder jedes Feuer. Wehrt euch!'), l('threat', 'Ihr seid es! Die Kette zwingt mich, eure Feuer zu löschen. Zündet sie einfach wieder an!')],
      phase2: [l('surprised', 'Gleich kommt ein Schneesturm! Stellt euch an ein brennendes Feuer!')],
      phase3: [l('hurt', 'Wenn ich singe, müsst ihr die Feuer anzünden! Nur die Wärme hält mich auf!')],
      death: [l('happy', 'Danke. Jetzt ist mir warm, und ich kann schlafen.'), l('happy', 'So viele Feuer auf einmal. Das hätte Linn gefallen.')],
    },
  },
  snow_warden: {
    first: {
      intro: [l('threat', 'Halt! Ich bin Halvar, ich räume den Pass. Gleich kommt der Schlitten mit Linn, also geht mir aus dem Weg!')],
      phase2: [l('angry', 'Jetzt habt ihr mir alles wieder zugetrampelt!')], phase3: [],
      death: [l('sad', 'Der Schlitten kommt gar nicht mehr, oder? Dann darf ich ja endlich aufhören.')],
    },
    again: {
      intro: [l('sad', 'Die Kette der Sonne hat mich geweckt, und es hat wieder geschneit. Also räume ich. Geht zur Seite!'), l('threat', 'Ihr schon wieder! In der Mitte habe ich gerade geräumt, da tritt mir keiner hin!')],
      phase2: [l('surprised', 'Gleich rutscht der Schnee vom Dach! Lauft dorthin, wo er schon gefallen ist!')], phase3: [],
      death: [l('happy', 'Danke. Dann mache ich jetzt Pause, bis es wieder schneit.')],
    },
  },
};
