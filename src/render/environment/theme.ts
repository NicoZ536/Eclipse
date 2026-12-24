import type { RegionId } from '../../contracts/ids';

/** Farbwelt einer Region für Modelle, Boden und Licht (docs/GRAFIKSTIL.md, Abschnitt 8). Reihenfolge der Bodenfarben entspricht GROUND. */
export interface Theme {
  id: RegionId;
  stone: string; stoneLo: string; moss: string; mossAmt: number; wood: string; woodLo: string; bark: string; barkLo: string; leafA: string; leafB: string; leafLo: string;
  metal: string; cloth: string; clothB: string; /** kühle bzw. Haupt-Leuchtfarbe */ glow: string; /** warme Leuchtfarbe */ warm: string; rock: string; rockLo: string; bone: string;
  /** je Bodenart: dunkel, hell, Fuge/Zweitfarbe, Leuchten der Zweitfarbe */ ground: [string, string, string, number][];
  sky: string; ambSky: string; ambGround: string; ambI: number; /** Licht der verfinsterten Sonne */ moon: string; moonI: number; fog: string; fogDeep: string; fogNear: number; fogFar: number; mist: number; wet: number; rim: string; heroGlow: string;
  /** eigene Papierfarbe; ohne Angabe das warme Papier aller Gebiete */ paper?: string; /** Koronakante der Figuren und Dinge; ohne Angabe Gold */ corona?: string; exposure: number; /** Farbkorrektur: Schatten-/Lichtertönung, Sättigung */ gradeLo: string; gradeHi: string; sat: number;
  /** Schattenlasur r, g, b und wie weit Unbegehbares ins Nachtblau sinkt; ohne Angabe wie überall */ dusk?: [number, number, number, number]; /** Bodenfarben kräftig statt blass 0..1 */ rich?: number;
  grass: number; grassCol: [string, string]; fern: number; /** Lichtsicheln unter Laub und Trümmern 0..1 */ sickles: number;
}
type Row = [string, string, string, number?];
const G = (o: Partial<Record<number, Row>>, base: Row[]): [string, string, string, number][] => base.map((b, i) => { const q = o[i] ?? b; return [q[0], q[1], q[2], q[3] ?? 0]; });
//            grass                          path                            stone                           dirt                            shallow                         ash                             tile                            corrupted                             moss                           ember                                 wood                            snow                                 ice                                  sand                            slab
const BASE: Row[] = [['#4a4c2c', '#9c9a68', '#5f6038'], ['#6a5a44', '#c2b08e', '#d4c6a6'], ['#625d4e', '#b8b09a', '#5a5c3c'], ['#574836', '#a89070', '#8a745a'], ['#4a5a58', '#92a29a', '#b0b4a4'], ['#5a5450', '#a49a90', '#7a7068'], ['#5e5864', '#bab0b0', '#4a4450'], ['#3a3044', '#82708c', '#b04bff', 0.9], ['#464c2a', '#94945c', '#aeac70'], ['#3a2e2a', '#7a6258', '#ff6a14', 0.4], ['#5a4430', '#a8845c', '#3a2a1c'], ['#8a9cbc', '#dfebf6', '#6f86ae', -2], ['#56738e', '#b2cad8', '#2c4260', -1], ['#8a6c48', '#dcc294', '#b8986a'], ['#75654f', '#c8b48e', '#a4875c']];
const base: Omit<Theme, 'id'> = {
  stone: '#aaa290', stoneLo: '#4c4650', moss: '#74783e', mossAmt: 0.6, wood: '#8a6a48', woodLo: '#3a2a20', bark: '#7a6852', barkLo: '#342a2a', leafA: '#666c3a', leafB: '#94904e', leafLo: '#34381f',
  metal: '#8c8a90', cloth: '#4a3a78', clothB: '#8a6a30', glow: '#44e6cf', warm: '#ffb04a', rock: '#8e8878', rockLo: '#3e3a42', bone: '#e4d8ba', ground: G({}, BASE),
  sky: '#1d1928', ambSky: '#a19fc8', ambGround: '#6a5e6a', ambI: 1.0, moon: '#fff3e2', moonI: 3.0, fog: '#4a4258', fogDeep: '#1d1630', fogNear: 24, fogFar: 46, mist: 0, wet: 0, rim: '#ffd58a', heroGlow: '#5a5048', exposure: 1, gradeLo: '#160f24', gradeHi: '#fff4e0', sat: 1.02,
  grass: 1, grassCol: ['#4a4e2a', '#a09c62'], fern: 1, sickles: 1,
};
export const THEMES: Record<RegionId, Theme> = {
  /** Der flüsternde Wald: Oliv, Umbra, Knochengrau; türkise Pilze, Bernsteinlaternen */
  woods: { ...base, id: 'woods' },
  /** „Letztes Licht": warmes Pflaster, violetter Abend; Feuer und Laternen */
  hub: { ...base, id: 'hub', stone: '#b0967a', stoneLo: '#54444e', ambSky: '#9d97c4', ambGround: '#74625c', ambI: 0.95, moon: '#ffe4c6', moonI: 2.6, fog: '#4c3c5e', fogDeep: '#1f1532', warm: '#ff9a3c', glow: '#8fa8ff', grass: 0.7, grassCol: ['#50502e', '#a89c62'], sickles: 0.5,
    ground: G({ 0: ['#56502f', '#a8986a', '#6a6038'], 1: ['#745c46', '#cdb18c', '#dcc8a4'], 2: ['#70594a', '#ceb090', '#6a5a40'], 4: ['#44507a', '#8f98b4', '#b0b0b8'], 6: ['#6c5650', '#ccae92', '#584650'] }, BASE) },
  /** Reich der Finsternis: Knochen, Schiefer, Altgold, Weinrot; Koronagold und Violett */
  valtheris: { ...base, id: 'valtheris', stone: '#9a94a0', stoneLo: '#443c4c', moss: '#8a7c58', mossAmt: 0.25, bark: '#6c6060', barkLo: '#2e262c', leafA: '#6e6450', leafB: '#9a8a68', leafLo: '#3a3230', metal: '#a08a54', cloth: '#3c466c', clothB: '#a8863c', glow: '#a05cff', warm: '#ffd58a', rock: '#7e7884', rockLo: '#38323e',
    ground: G({ 0: ['#524c48', '#a0968a', '#6a6050'], 1: ['#645a56', '#bcb0a0', '#d0c4ac'], 2: ['#565260', '#aaa4ac', '#5a5460'], 4: ['#3c4060', '#8c90a8', '#aaa8b4'], 6: ['#5c5460', '#beb4ae', '#4a4254'], 8: ['#545040', '#9c9474', '#b0a684'] }, BASE),
    ambSky: '#9e98c6', ambGround: '#645868', moon: '#ffe6c0', fog: '#443a56', fogDeep: '#1a1230', grass: 0.35, grassCol: ['#565040', '#aa9c78'], fern: 0.2, sickles: 0.35 },
  /** Das versunkene Königreich: Kalkgrau, Petrol, Grünspan, Koralle; Meerblau und Messinglampen */
  sanctum: { ...base, id: 'sanctum', stone: '#aeaca0', stoneLo: '#3e5058', moss: '#5e9a84', mossAmt: 0.7, bark: '#6a7470', leafA: '#3e7a70', leafB: '#7aaa92', leafLo: '#1e4444', metal: '#a88c50', cloth: '#1e5a6a', clothB: '#b09858', glow: '#3fa4ff', warm: '#ffc060', rock: '#7e8c8a', rockLo: '#30424a',
    ground: G({ 0: ['#3c5850', '#8aa694', '#527a6a'], 1: ['#5a645e', '#b2b4a4', '#c6c6b2'], 2: ['#4e5e5e', '#a8b0a4', '#3e7066'], 6: ['#506064', '#b2b6aa', '#3a6a6c'], 4: ['#3a5c62', '#86a8a4', '#a6bcae'], 8: ['#34584e', '#80a890', '#98bca0'] }, BASE),
    ambSky: '#8aa8d0', ambGround: '#4a6468', moon: '#f4eed4', moonI: 2.8, fog: '#2e4a58', fogDeep: '#0f2434', wet: 0.8, grass: 0.35, grassCol: ['#34584e', '#8ab49a'], fern: 0.4, sickles: 0.5 },
  /** Aschelande: Aschgrau, Basalt, Ziegel, Ocker; Glutorange */
  ashlands: { ...base, id: 'ashlands', stone: '#968a82', stoneLo: '#3a302e', moss: '#a49a90', mossAmt: 0.45, wood: '#6e5a4c', bark: '#544a46', barkLo: '#221c1c', leafA: '#7a5a3e', leafB: '#a87c4a', leafLo: '#3e2c22', cloth: '#7c6c3a', clothB: '#a8803c', glow: '#ff8a2a', warm: '#ff6a14', rock: '#6e6460', rockLo: '#2c2526', metal: '#8a7c70',
    ground: G({ 0: ['#544a44', '#a2968a', '#726860'], 1: ['#665648', '#b8a288', '#c8b49a'], 2: ['#524845', '#a8998e', '#3e3432'], 3: ['#5a4434', '#a88a68', '#84684c'], 6: ['#584a46', '#b0a094', '#3a302e'], 8: ['#5e5240', '#a89672', '#b8a680'] }, BASE),
    ambSky: '#a096b4', ambGround: '#725a50', moon: '#ffe0bc', moonI: 2.8, fog: '#54403f', fogDeep: '#3a1c14', grass: 0.12, grassCol: ['#5a4c40', '#ae9a80'], fern: 0, sickles: 0.15 },
  /** Der Abgrund: Violettgrau, bleicher Palaststein; Gold strahlt von unten, Magenta in Rissen */
  citadel: { ...base, id: 'citadel', stone: '#b4aaa6', stoneLo: '#4c4262', moss: '#8a7ca0', mossAmt: 0.25, wood: '#6a5a6c', bark: '#5e5470', barkLo: '#2a2238', leafA: '#6e5a8c', leafB: '#9c86b4', leafLo: '#382c50', cloth: '#4a2a78', clothB: '#b0904a', glow: '#e04bd0', warm: '#ffd58a', rock: '#7c728e', rockLo: '#362e48', metal: '#a8925c',
    ground: G({ 0: ['#4e4660', '#988eaa', '#6a5e80'], 1: ['#5e566a', '#b2a8b4', '#c8bcc0'], 2: ['#564e68', '#aea4b2', '#403654'], 3: ['#4c4458', '#968aa0', '#6e6280'], 6: ['#5a5068', '#c2b6b4', '#463a5c'], 7: ['#342a44', '#7a6a90', '#e04bd0', 1], 8: ['#4c4460', '#988cac', '#aa9cba'] }, BASE),
    ambSky: '#9c92cc', ambGround: '#84706a', ambI: 1.1, moon: '#ffe8c4', moonI: 2.7, fog: '#40345c', fogDeep: '#2a1a3e', grass: 0.08, grassCol: ['#4c4262', '#a294b8'], fern: 0, sickles: 0 },
  /** Frostkrone: Schneeblau, Stahl, Silber; Eisblau, warm nur Feuer. `moss` ist hier die Schneeauflage */
  frostcrown: { ...base, id: 'frostcrown', stone: '#8e99aa', stoneLo: '#3c4460', moss: '#deebf6', mossAmt: 1, wood: '#74665e', woodLo: '#30283a', bark: '#5c5864', barkLo: '#29273a', leafA: '#58707a', leafB: '#d6e1ea', leafLo: '#22304a', metal: '#96a3b2', cloth: '#2f4a78', clothB: '#a9b4c2', glow: '#8fd8ff', warm: '#ff9e40', rock: '#76829a', rockLo: '#323a56', bone: '#dcd8cc',
    ground: G({ 0: ['#6c7890', '#c2ccd6', '#dfe7ef'], 1: ['#666a7e', '#aeb4c0', '#dce4ee'], 2: ['#5c667c', '#a8b2c0', '#dce5ef'], 3: ['#6c6a78', '#aeb0b8', '#d4dde8'], 4: ['#48617c', '#96adc0', '#c4d4e0'], 5: ['#626a80', '#b0b8c6', '#d2dbe6'], 6: ['#5e6880', '#b2bcc9', '#dbe4ee'], 8: ['#7684a0', '#d2dce6', '#e4ebf2'], 10: ['#54484a', '#a08c80', '#c8d2de'] }, BASE),
    sky: '#18203a', ambSky: '#a4b0dc', ambGround: '#7c84a8', ambI: 1.35, moon: '#eef3ff', moonI: 2.7, fog: '#66749a', fogDeep: '#1a2242', rim: '#9fe0ff', paper: '#edf0f2', corona: '#9fe0ff', heroGlow: '#48546a', gradeLo: '#141a36', gradeHi: '#f2f7ff', sat: 1, grass: 0.1, grassCol: ['#6a6a72', '#b6b2a4'], fern: 0, sickles: 0 },
  /** Wüste am Leuchtturm: Sand, Messing, Leinen; Türkis, dazu warmes Turmlicht. Es ist Nacht: Der Himmel bleibt blau, nur der Boden hält noch Wärme. `moss` ist hier der angewehte Sand */
  lightsands: { ...base, id: 'lightsands', dusk: [0.72, 0.69, 1.15, 1], rich: 0.55, stone: '#bfa273', stoneLo: '#5a4658', moss: '#dab77a', mossAmt: 0.6, wood: '#94714c', woodLo: '#43302a', bark: '#8a7255', barkLo: '#40332f', leafA: '#7a7448', leafB: '#aaa06a', leafLo: '#4a4434', metal: '#b98d3e', cloth: '#ded2b4', clothB: '#2f8f88', glow: '#3fd8c4', warm: '#ffc062', rock: '#b18d62', rockLo: '#4e3a52', bone: '#eadfc2',
    ground: G({ 0: ['#6a6040', '#b4a676', '#8a7c50'], 1: ['#8a6440', '#d8b478', '#e8cc94'], 2: ['#546468', '#a8b2a6', '#d0a060'], 3: ['#85563a', '#c8935a', '#a8724a'], 4: ['#2f5a62', '#86aca2', '#cdb88c'], 6: ['#4f6a6e', '#a9bdb4', '#2c7474'], 8: ['#9c6a3a', '#e2b46c', '#e8c484'], 10: ['#644c36', '#b08e62', '#d0b484'], 13: ['#9c6434', '#e8b768', '#7c4c38'], 14: ['#4d666c', '#a3b6b0', '#deb068', -3] }, BASE),
    sky: '#141a34', ambSky: '#a3addc', ambGround: '#8c8294', ambI: 1.7, moon: '#eeecff', moonI: 2.95, paper: '#dad0c9', fog: '#343a62', fogDeep: '#12163a', rim: '#7feadb', corona: '#5fe0cc', heroGlow: '#54483c', gradeLo: '#0f1434', gradeHi: '#f0ecff', sat: 1.02, grass: 0.06, grassCol: ['#8a7850', '#c2ac74'], fern: 0, sickles: 0 },
  /** Die Kette hinauf: Eisen und Messing vor nachtblauem Himmel, unter den Gliedern Wolken; warm nur Essen und Laternen. `tile` ist der blanke Rand der Glieder, `path` die Nähte */
  skychain: { ...base, id: 'skychain', stone: '#a09a96', stoneLo: '#3c4058', moss: '#8a7a5a', mossAmt: 0.2, wood: '#80684e', woodLo: '#2e2838', bark: '#66605e', barkLo: '#2a2a3a', leafA: '#6a6a5a', leafB: '#9a9278', leafLo: '#343448', metal: '#c09a58', cloth: '#30508a', clothB: '#c49a4c', glow: '#7fa8ff', warm: '#ffb648', rock: '#7c8090', rockLo: '#343a54',
    ground: G({ 1: ['#4c4a58', '#8e8894', '#5c5868'], 2: ['#565a6c', '#a6a6b0', '#444a60'], 3: ['#6a5040', '#b08a68', '#845c44'], 5: ['#4c4a50', '#908c90', '#6a666c'], 6: ['#6e5c40', '#cdb07a', '#54483a'], 9: ['#4a3a34', '#8a6a54', '#ff8a24', 0.6], 10: ['#5c4838', '#b0906a', '#3c2e24'] }, BASE),
    sky: '#141c3a', ambSky: '#98a4dc', ambGround: '#70687e', ambI: 1.15, moon: '#ffe6bc', moonI: 2.8, fog: '#4a5688', fogDeep: '#1c2856', rim: '#ffd58a', heroGlow: '#565260', gradeLo: '#10162e', gradeHi: '#fff4e0', sat: 1.04, grass: 0, grassCol: ['#565a6c', '#a6a6b0'], fern: 0, sickles: 0 },
};
/** Die alte Straße bei Nacht: derselbe Wald unter kaltem Mond. Nur Laternen und Feuer sind warm, sie zeigen den Weg. */
const NIGHT: Theme = { ...THEMES.woods, moon: '#b4c2ee', moonI: 1.95, ambSky: '#7a82c0', ambGround: '#474262', ambI: 0.86, fog: '#2f2c4a', fogDeep: '#120f22', warm: '#ffb45a', gradeLo: '#100c22', gradeHi: '#e6e8ff', sat: 0.96, sickles: 0.35, grassCol: ['#3c4434', '#87906c'],
  ground: G({ 0: ['#3c4434', '#848c6c', '#525a42'], 1: ['#585062', '#a9a2a4', '#bcb6b4'], 3: ['#4a4048', '#91848a', '#776a6c'] }, BASE) };
/** Die Zuflucht bei Tag, seit die Sonne wieder frei ist. Die Stoffe bleiben dieselben, nur Licht, Himmel und Gras ändern sich. */
const DAY: Theme = { ...THEMES.hub, moon: '#ffe4ac', moonI: 4.5, ambSky: '#ccd9f0', ambGround: '#b0966c', ambI: 1.35, fog: '#cdbb9c', fogDeep: '#6f86a8', gradeLo: '#2c2836', gradeHi: '#fff8e6', sat: 1.16, exposure: 1.12, grass: 1, grassCol: ['#5c6c30', '#b4b868'], sickles: 0.9,
  ground: G({ 0: ['#5c6832', '#aeb46c', '#707c3c'], 1: ['#806a4e', '#dcc498', '#e8d8b0'], 2: ['#80705c', '#dcc8a4', '#78743e'], 4: ['#4c7494', '#9cc4cc', '#c0c8b8'], 6: ['#7c6a60', '#dcc4a0', '#685858'] }, BASE) };
export const themeOf = (m: { regionId: RegionId; scene?: string; dawn?: true }): Theme => (m.scene === 'prolog' ? NIGHT : m.dawn ? DAY : THEMES[m.regionId]);
