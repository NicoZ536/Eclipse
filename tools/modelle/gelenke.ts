/** Gelenke, an denen zerlegung.ts Figuren schneidet, und die Angabe `modular` dazu */
/** Gelenk → erster Knochen dahinter; die Reihenfolge geht vom Rumpf nach außen */
export const JOINTS = {
  waist: ['chest'], neck: ['neck'], collar: ['shL', 'shR'], shoulder: ['armL', 'armR'], elbow: ['foreL', 'foreR'], wrist: ['handL', 'handR'], hip: ['legL', 'legR'], knee: ['shinL', 'shinR'], ankle: ['footL', 'footR'],
} as const;
export type JointName = keyof typeof JOINTS;
export interface Cut {
  /** verschiebt den Schnitt längs des Glieds nach außen (m); kleiner als 0 = zum Rumpf hin */ shift?: number;
  /** wie weit die Kappe die Weite des Nachbarteils ausfüllt, Standard 0,92 */ fill?: number;
  /** Farbe der Kappe (nächste vorhandene), Standard: die Farbe am Rand */ paint?: string;
  /** Zug der Gewichte gegen die Länge der Schnittlinie, Standard 1, an der Schulter 0,1; kleiner = der Schnitt sucht weiter nach einer Kehle. An dünnen Gliedern rutscht er dann vom Gelenk */ pull?: number;
}
/** Je Gelenk, wahlweise nur einer Seite (`elbowL`): `soft` = nicht schneiden, sonst Feinangaben. Ohne Angabe werden nur die Schultern geschnitten: Dort dreht der Arm bis 150° und zieht Platten und Brust mit. An Ellbogen und Handgelenk sieht weich so gut oder besser aus, Knie klaffen zerlegt vorn auf, Hüfte, Taille und Hals tragen Stoff. */
export type Modular = Partial<Record<JointName | `${JointName}${'L' | 'R'}`, 'soft' | 'cut' | Cut>> & { /** Obergrenze der feinsten Stufe der Spieldatei samt Kappen: So viel, wie zu viel ist, gibt sie vorher auf glatten Flächen ab */ most?: number };
const CUT_KEYS: Record<keyof Cut, true> = { shift: true, fill: true, paint: true, pull: true };
export function checkModular(m: Modular | true, fail: (text: string) => never): void {
  if (m === true) return;
  const names = (Object.keys(JOINTS) as JointName[]).flatMap((n) => (JOINTS[n].length > 1 ? [n, `${n}L`, `${n}R`] : [n]));
  for (const [name, wish] of Object.entries(m)) {
    if (name === 'most') { if (!(Number(wish) > 1000)) fail('modular.most: Zahl der Dreiecke'); continue; }
    if (!names.includes(name)) fail(`modular: unbekanntes Gelenk ${name}`);
    if (typeof wish === 'object') { for (const k of Object.keys(wish)) if (!(k in CUT_KEYS)) fail(`modular.${name}: unbekannte Angabe ${k}`); } else if (wish !== 'soft' && wish !== 'cut') fail(`modular.${name}: soft, cut oder Feinangaben`);
  }
}
const SOFT_BY_NATURE: readonly JointName[] = ['waist', 'neck', 'collar', 'elbow', 'wrist', 'hip', 'knee', 'ankle'];
/** An der Schulter ist eine Kehle ein paar Zentimeter weiter der bessere Schnitt als eine Linie quer durch Schulterplatte oder Steinblock */
const BROAD = 0.1;
export interface Joint { name: string; bone: string; cut: Cut }
/** Die Schnitte einer Angabe, vom Rumpf nach außen */
export function jointsOf(m: Modular | true): Joint[] {
  const given = m === true ? {} : m;
  return (Object.keys(JOINTS) as JointName[]).flatMap((name) => JOINTS[name].flatMap((bone) => {
    const side = JOINTS[name].length > 1 ? (bone.slice(-1) as 'L' | 'R') : '', wish = given[`${name}${side}` as JointName] ?? given[name] ?? (SOFT_BY_NATURE.includes(name) ? 'soft' : 'cut');
    return wish === 'soft' ? [] : [{ name: name + side, bone, cut: { ...(name === 'shoulder' ? { pull: BROAD } : {}), ...(wish === 'cut' ? {} : wish) } }];
  }));
}
