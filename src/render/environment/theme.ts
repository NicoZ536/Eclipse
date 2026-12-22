import type { RegionId } from '../../contracts/ids';

/** Farbwelt einer Region für Modelle, Boden und Licht. Reihenfolge der Bodenfarben entspricht GROUND. */
export interface Theme {
  id: RegionId;
  stone: string; stoneLo: string; moss: string; mossAmt: number; wood: string; woodLo: string; bark: string; barkLo: string; leafA: string; leafB: string; leafLo: string;
  metal: string; cloth: string; clothB: string; glow: string; warm: string; rock: string; rockLo: string; bone: string;
  /** je Bodenart: dunkel, hell, Fuge/Zweitfarbe, Leuchten der Zweitfarbe */ ground: [string, string, string, number][];
  sky: string; ambSky: string; ambGround: string; ambI: number; moon: string; moonI: number; fog: string; fogDeep: string; fogNear: number; fogFar: number; mist: number; wet: number; rim: string; heroGlow: string;
  exposure: number; /** Farbkorrektur: Schatten-/Lichtertönung, Sättigung */ gradeLo: string; gradeHi: string; sat: number;
  grass: number; grassCol: [string, string]; fern: number;
}
const G = (o: Partial<Record<number, [string, string, string, number?]>>, base: [string, string, string, number?][]): [string, string, string, number][] => base.map((b, i) => { const q = o[i] ?? b; return [q[0], q[1], q[2], q[3] ?? 0]; });
//            grass                          path                            stone                           dirt                            shallow                         ash                             tile                            corrupted                             moss                           ember                                 wood
const BASE: [string, string, string, number?][] = [['#16261c', '#4e7048', '#2c4a2c'], ['#2c2823', '#7d7263', '#9a9184'], ['#33363f', '#878d99', '#26331f'], ['#241d18', '#665443', '#4a3b2f'], ['#1b2c30', '#5d7a78', '#93a39c'], ['#25211f', '#7b726b', '#4b413c'], ['#2f323c', '#8b8f9e', '#1c1f26'], ['#1c1226', '#54406a', '#a044ff', 0.9], ['#172a18', '#5d8245', '#6c8c48'], ['#120d0c', '#4a3630', '#ff5a14', 1.5], ['#241911', '#80603f', '#0d0907']];
const base: Omit<Theme, 'id'> = {
  stone: '#8a90a0', stoneLo: '#2b2e3a', moss: '#4c6b3a', mossAmt: 0.6, wood: '#7a5a3c', woodLo: '#2a1d14', bark: '#5c5148', barkLo: '#1d1917', leafA: '#2f5a44', leafB: '#6f9a5c', leafLo: '#0e1f1a',
  metal: '#7f8794', cloth: '#4a3c78', clothB: '#8a2f3f', glow: '#58d6ff', warm: '#ff9a45', rock: '#737a86', rockLo: '#23262f', bone: '#cfc4a8', ground: G({}, BASE),
  sky: '#0a1424', ambSky: '#9db2dc', ambGround: '#3c4640', ambI: 1.35, moon: '#d4e2ff', moonI: 2.9, fog: '#14263c', fogDeep: '#04070d', fogNear: 17, fogFar: 40, mist: 0.6, wet: 0, rim: '#4d7cc4', heroGlow: '#44506e', exposure: 1.1, gradeLo: '#0a1226', gradeHi: '#fff1dc', sat: 1.05,
  grass: 1, grassCol: ['#12261c', '#5f8a52'], fern: 1,
};
export const THEMES: Record<RegionId, Theme> = {
  woods: { ...base, id: 'woods' },
  hub: { ...base, id: 'hub', ambSky: '#94a4d0', ambGround: '#4c3f34', fog: '#121b34', fogDeep: '#04060d', mist: 0.35, moonI: 2.2, warm: '#ff9440', glow: '#7fb4ff', grass: 0.8, grassCol: ['#16241a', '#6a8450'], rim: '#54699f', gradeHi: '#ffe6c4' },
  valtheris: { ...base, id: 'valtheris', stone: '#9a93a8', stoneLo: '#2c2638', moss: '#5a5a48', mossAmt: 0.35, bark: '#5a4e56', leafA: '#4a4a5c', leafB: '#8a7f8f', leafLo: '#1a1622', cloth: '#5b2f8a', glow: '#b06bff', rock: '#7d7488', rockLo: '#26202f',
    ground: G({ 0: ['#201f26', '#66645c', '#3e4236'], 1: ['#2c2831', '#857b88', '#a79fae'], 2: ['#36323f', '#9a92a4', '#2a2832'], 6: ['#35303f', '#a49aae', '#1e1a28'], 8: ['#26282a', '#6c7058', '#8a8a62'] }, BASE),
    sky: '#120e22', ambSky: '#aaa2d4', ambGround: '#443e4c', moon: '#e2daff', moonI: 2.8, fog: '#261f42', fogDeep: '#07050f', mist: 0.45, rim: '#7f63c9', heroGlow: '#4e4870', gradeLo: '#170c30', grass: 0.45, grassCol: ['#25222a', '#8a8470'], fern: 0.3 },
  sanctum: { ...base, id: 'sanctum', stone: '#7f9c9c', stoneLo: '#1c3338', moss: '#3f7a62', mossAmt: 0.75, bark: '#4a5a58', leafA: '#1f6a62', leafB: '#5fb59a', leafLo: '#08201f', cloth: '#1d6a74', glow: '#35f0c8', rock: '#5f7a7c', rockLo: '#16292d',
    ground: G({ 0: ['#0f2624', '#3f7060', '#2a5a4a'], 1: ['#22302f', '#6f8782', '#9ab0a6'], 2: ['#223438', '#76908f', '#1b4238'], 6: ['#20343a', '#7fa09e', '#12363a'], 4: ['#12343a', '#4f8f8c', '#8ac0b0'], 8: ['#0f2c24', '#4a8a66', '#6fc090'] }, BASE),
    sky: '#04161c', ambSky: '#86bcc4', ambGround: '#2a4744', moon: '#ccf4ee', moonI: 2.3, fog: '#0c3038', fogDeep: '#010a0d', mist: 0.6, wet: 0.8, rim: '#38b0a8', heroGlow: '#3a5c60', gradeLo: '#04202a', grass: 0.35, grassCol: ['#0c2622', '#4f9a7c'], fern: 0.5 },
  ashlands: { ...base, id: 'ashlands', stone: '#74645f', stoneLo: '#241a19', moss: '#6e655f', mossAmt: 0.5, bark: '#2e2624', barkLo: '#0c0908', leafA: '#4a2f28', leafB: '#7a4a34', leafLo: '#160d0b', cloth: '#7a2418', glow: '#ff6a2a', rock: '#574a48', rockLo: '#170f0f', metal: '#6f625c',
    ground: G({ 0: ['#241a17', '#665048', '#4a3a34'], 1: ['#2a211f', '#7f6c64', '#9a8a80'], 2: ['#2a2322', '#7c6d69', '#1a1210'], 3: ['#231815', '#614a40', '#3e2e28'], 6: ['#2b2322', '#85736c', '#160e0c'], 8: ['#2a211d', '#6c5a4c', '#5a4a3e'] }, BASE),
    sky: '#1c0b0a', ambSky: '#c49a8e', ambGround: '#54301f', ambI: 1.2, moon: '#ffdcc4', moonI: 2.1, fog: '#3a1812', fogDeep: '#2a0a04', mist: 0.4, rim: '#c4613a', heroGlow: '#64483c', gradeLo: '#260808', gradeHi: '#ffe2c0', sat: 1.08, grass: 0.12, grassCol: ['#1c1412', '#6a5044'], fern: 0 },
  citadel: { ...base, id: 'citadel', stone: '#6f6690', stoneLo: '#191230', moss: '#4a3a7a', mossAmt: 0.3, bark: '#3f3458', barkLo: '#110b1e', leafA: '#4a2f8a', leafB: '#8a5ac8', leafLo: '#140a26', cloth: '#5a1f8f', glow: '#c04bff', rock: '#544a72', rockLo: '#140e24', metal: '#7a6fa0',
    ground: G({ 0: ['#1a1430', '#52467a', '#3a2a66'], 1: ['#221b36', '#6e6390', '#8f82b4'], 2: ['#231c3a', '#7a6fa0', '#120c22'], 3: ['#1c1530', '#55487a', '#2f2450'], 6: ['#211a38', '#857ab0', '#4a1f80', 0.25], 8: ['#1c1636', '#5a4a8a', '#7a5ac0'] }, BASE),
    sky: '#0b0616', ambSky: '#a48edc', ambGround: '#402a5c', ambI: 1.3, moon: '#e4ccff', moonI: 2.3, fog: '#22103f', fogDeep: '#0c0420', mist: 0.4, rim: '#9a50e8', heroGlow: '#4c3f74', gradeLo: '#160630', grass: 0.1, grassCol: ['#1a1230', '#7a58b8'], fern: 0 },
};
