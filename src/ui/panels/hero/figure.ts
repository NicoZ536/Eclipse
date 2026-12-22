/** Gestochene Heldenfigur für Rüstplatz und Charakterbogen: Klasse, getragene Waffe und Umhangfarbe sind ablesbar. */
import type { ClassId, WeaponType } from '../../../contracts/ids';
import { swell } from '../../icons/engraving';

const W = 160, H = 250, PAPER = '#efe4cb', INK = '#0b0d1c', FACE = '#4a4650', BONE = '#b9ad92';
const mirror = (g: string) => `<g transform="matrix(-1 0 0 1 ${W} 0)">${g}</g>`;
/** Schräge Schraffur, die zur Schattenseite anschwillt; `cross` legt eine zweite, feinere Schar darüber. */
function hatchLines(cross: boolean): string {
  let d = ''; for (let i = -40; i < 90; i++) {
    const o = i * 3.6, t = Math.max(0, Math.min(1, (o + 40) / 210));
    d += cross ? swell(o - 60, -10, o + 70, 260, 0.2 + t * 0.7, 0.5 + t * 1.1) : swell(o + 90, -10, o - 50, 260, 0.25 + t * 1.2, 0.5 + t * 2.1);
  }
  return d;
}
const MASKS = `<defs><mask id="fig-h1" maskUnits="userSpaceOnUse" x="-20" y="-20" width="200" height="290"><path fill="#fff" d="${hatchLines(false)}"/></mask><mask id="fig-h2" maskUnits="userSpaceOnUse" x="-20" y="-20" width="200" height="290"><path fill="#fff" d="${hatchLines(true)}"/></mask></defs>`;

type Tone = 0 | 1 | 2 | 3;
/** Flächenteil: Tuschegrund (ggf. laviert), Schraffur nach Tonwert, Umriss. */
const part = (d: string, tone: Tone, fill = INK, w = 1.7) => `<path d="${d}" fill="${fill}"/>${tone ? `<path d="${d}" fill="${PAPER}" opacity="${[0, 0.34, 0.62, 0.8][tone]}" mask="url(#fig-h1)"/>` : ''}${tone === 3 ? `<path d="${d}" fill="${PAPER}" opacity=".5" mask="url(#fig-h2)"/>` : ''}<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (d: string, w = 1.1, color = PAPER) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// ---------------------------------------------------------------- Körper
const cloak = (tint: string, long: boolean) => {
  const wash = `color-mix(in srgb,${tint} 46%,${INK})`;
  return part(long ? 'M80 50C58 50 45 62 41 82 35 128 27 184 17 236l15-6 11 9 13-9 12 9 12-8 12 8 12-9 13 9 11-9 15 6C133 184 125 128 119 82 115 62 102 50 80 50Z' : 'M80 50C58 50 46 62 42 82 38 118 30 156 22 204l14-7 8 14 12-13 12 15 12-14 14 16 12-14 13 12 7-14 13 5C130 156 122 118 118 82 114 62 102 50 80 50Z', 2, wash)
    + line(long ? 'M46 96C42 140 38 186 32 228M54 110C52 150 50 190 43 236M114 96c4 44 8 90 14 132M106 110c2 40 4 80 11 126' : 'M48 96C44 130 40 160 36 194M112 96c4 34 9 68 13 104', 1);
};
const legs = mirror2(part('M79 146H62L60 190 55 236H78L79.500 192Z', 1) + part('M58 206h20l.500 30H53l1-8Z', 2) + part('M62 178c6-5 12-5 16 0l-2 13-6 5-7-5Z', 0) + line('M58 212h20M57 219h21', 0.9));
function mirror2(g: string) { return g + mirror(g); }
const arm = part('M47 84 41 112 37 136 50 140 57 114 61 92Z', 1) + part('M38 124 32 150 46 156 53 129Z', 2) + part('M33 151l12 5 0 8-7 4-7-6Z', 0);
const torso = part('M57 72C64 66 96 66 103 72L101 108 96 134H64L59 108Z', 1);
const belt = part('M62 126h36l1 9H61Z', 0) + part(disc(80, 130.5, 5), 0) + line('M80 127v7M76.500 130.500h7', 0.9);

const BODY: Record<ClassId, (tint: string) => string> = {
  guardian: (t) => cloak(t, true) + legs + part('M62 132H98L106 174 93 167 80 180 67 167 54 174Z', 2, `color-mix(in srgb,${t} 40%,${INK})`) + line('M80 136v40M70 136l-5 30M90 136l5 30') + mirror2(arm) + torso
    + line('M80 70v54M62 88c10 6 26 6 36 0M61 104c11 6 27 6 38 0M64 118c9 5 23 5 32 0') + belt + mirror2(part('M60 64C44 61 34 72 33 92 44 88 55 90 65 98 68 84 67 72 60 64Z', 2) + line('M37 86C46 81 56 83 64 90M40 77C48 73 57 75 64 81')),
  shade: (t) => cloak(t, false) + legs + mirror2(arm) + part('M59 72C66 67 94 67 101 72L98 108 94 136H66L62 108Z', 2) + line('M62 78 96 126M98 78 64 126M61 84 94 131M71 70l9 14 9-14') + part(disc(80, 101, 4.500), 0) + part('M64 128h32l2 8-8 20-10-12-10 12-8-20Z', 1) + belt
    + mirror2(part('M62 66C50 64 42 72 40 88c8-2 17 0 24 5 3-10 3-20-2-27Z', 1)) + mirror2(line('M60 160h17M60 166h17', 1.4)),
  arcanist: (t) => cloak(t, true) + part('M61 124H99C104 164 109 202 114 238H46C51 202 56 164 61 124Z', 1) + line('M70 138C68 172 63 206 58 236M90 138c2 34 7 68 12 98M80 140v96') + part('M72 128h16l5 74-13 14-13-14Z', 2, `color-mix(in srgb,${t} 40%,${INK})`) + part('M80 160l6 9-6 9-6-9Z', 0) + line('M80 188v14')
    + mirror2(part('M48 82C42 104 36 128 26 150l24 14C58 142 62 116 62 92Z', 2) + part('M35 151l10 6-1 7-6 4-6-6Z', 0) + line('M46 96C43 116 38 134 32 150', 1)) + torso + line('M62 80l18 20 18-20M66 74l14 16 14-16') + belt,
  soulcaller: (t) => cloak(t, true) + part('M60 122H100L112 214l-9 24-8-12-8 14-7-13-7 13-8-14-8 12-9-24Z', 2) + line('M68 140 60 218M92 140l8 78M80 140v84M74 150l-4 66M86 150l4 66')
    + mirror2(part('M48 82C40 104 34 126 24 146l10 4-2 8 10-2 2 9 8-7C58 138 62 114 62 92Z', 1) + part('M37 150l9 5-1 8-6 3-5-6Z', 0)) + part('M56 70C64 64 96 64 104 70L108 98 80 122 52 98Z', 2, `color-mix(in srgb,${t} 40%,${INK})`) + line('M58 84c13 11 31 11 44 0') + [64, 72, 80, 88, 96].map((x, i) => part(disc(x, 90.500 + [0, 3, 4, 3, 0][i]!, 2.700), 0, INK, 1.200)).join('') + belt,
};
const eyes = (y: number, color: string) => `<path d="M69 ${y}l8 3-1.500 2.500-6-1.500ZM91 ${y}l-8 3 1.500 2.500 6-1.500Z" fill="${color}"/>`;
const HEAD: Record<ClassId, (color: string) => string> = {
  guardian: (c) => part('M77 12 80-3 83 12Z', 0) + part('M65 24C65 6 95 6 95 24L96 46 80 62 64 46Z', 2) + `<path d="M67 31H93L91 37H82.500V55H77.500V37H69Z" fill="${INK}" stroke="${PAPER}" stroke-width="1"/><path d="M70 33h7l-.5 2h-5.500ZM90 33h-7l.5 2h5.500Z" fill="${c}"/>` + line('M65 24c9-4 21-4 30 0M88 44h4M87 48h4M68 44h4M69 48h4', 1),
  shade: (c) => part('M80 3C60 9 53 32 55 56 62 66 72 71 80 72 88 71 98 66 105 56 107 32 100 9 80 3Z', 2) + `<path d="M80 17C69 21 64 35 66 49 71 58 89 58 94 49 96 35 91 21 80 17Z" fill="#05060c" stroke="${PAPER}" stroke-width="1.2"/>` + eyes(37, c) + line('M60 52C60 34 66 20 78 9M100 52C100 34 94 20 82 9M66 50c8 8 20 8 28 0', 1),
  arcanist: (c) => part('M80 6C64 6 58 20 60 36 59 50 55 60 50 70l24-8h12l24 8C105 60 101 50 100 36 102 20 96 6 80 6Z', 3) + part('M56 78 51 47 68 64 80 69 92 64 109 47 104 78 80 88Z', 1) + part('M80 17C71 17 69 27 70 37 71 47 76 54 80 56 84 54 89 47 90 37 91 27 89 17 80 17Z', 0, FACE) + line('M72.500 36.500c2-1.200 4-1.200 5 0M82.500 36.500c1-1.200 3-1.200 5 0M80 38v6l-1.500 1M77 49c2 .8 4 .8 6 0M69 27c6-4 16-4 22 0', 1) + `<path d="M80 21l2.600 4-2.600 4-2.600-4Z" fill="${c}"/>`,
  soulcaller: (c) => mirror2(line('M68 16C60 8 54 2 44-2M61 9c-1-6-5-9-9-11M52 3c-5 1-9 0-13 3', 2.600)) + part('M80 6C62 10 55 32 57 56 63 66 72 70 80 71 88 70 97 66 103 56 105 32 98 10 80 6Z', 3) + part('M80 19C68 19 65 30 67 40l5 5 1 12 4-3 3 4 3-4 4 3 1-12 5-5C95 30 92 19 80 19Z', 0, BONE) + `<path d="${disc(74, 36, 3.800)}${disc(86, 36, 3.800)}M80 43l2.500 5h-5Z" fill="#05060c"/><path d="${disc(74, 36, 1.600)}${disc(86, 36, 1.600)}" fill="${c}"/>`,
};

// ---------------------------------------------------------------- Waffen (linke Bildseite = Schwerthand bei 39/158)
const bladeDown = (x: number, y: number, len: number, w: number) => part(`M${x - w} ${y}h${2 * w}L${x + w * 0.8} ${y + len - w * 3}L${x} ${y + len}L${x - w * 0.8} ${y + len - w * 3}Z`, 1) + line(`M${x} ${y + 3}V${y + len - 8}`, 0.9) + part(`M${x - w - 6} ${y - 4}h${2 * w + 12}v4h${-2 * w - 12}Z`, 0) + part(`M${x - 2} ${y - 18}h4v14h-4Z`, 0) + part(disc(x, y - 20, 3), 0);
const shaft = (x: number, y0: number, y1: number, w = 2) => part(`M${x - w} ${y0}h${2 * w}V${y1}h${-2 * w}Z`, 1);
const curved = 'M39 152C28 166 20 186 22 216 28 196 38 180 47 166L43 150Z';
const WEAPON: Record<WeaponType, (color: string) => string> = {
  sword_shield: (c) => bladeDown(39, 166, 72, 4) + part('M98 108C108 111 118 108 124 102 130 108 140 111 150 108 152 142 144 164 124 178 104 164 96 142 98 108Z', 1) + part('M104 115c8 1 15-1 20-5 5 4 12 6 20 5 0 25-6 42-20 53-14-11-20-28-20-53Z', 0) + `<path d="M124 122l5 13 13 3-13 5-5 14-5-14-13-5 13-3Z" fill="${c}"/>`,
  hammer: () => shaft(39, 60, 238, 2.500) + part('M14 34h50v30H14Z', 3) + part('M10 40h6v18h-6ZM62 40h6v18h-6Z', 0) + line('M20 40h38M20 58h38M39 40v18'),
  greatsword: () => part('M31 140V28L38 10 45 28V140Z', 1) + line('M38 24V132', 1) + part('M24 140h28v6H24Z', 0) + part('M35.500 146h5v26h-5Z', 0) + part(disc(38, 176, 4), 0),
  daggers: () => mirror2(bladeDown(39, 168, 42, 3.500)),
  shortsword: () => bladeDown(39, 168, 58, 4),
  shadowblades: (c) => mirror2(part(curved, 2, `color-mix(in srgb,${c} 45%,${INK})`)),
  staff: (c) => shaft(37, 34, 240) + part('M37 6A18 18 0 1 0 53 33 14 14 0 0 1 37 6Z', 0) + `<path d="${disc(40, 23, 5)}" fill="${c}"/>`,
  runefocus: (c) => part(disc(30, 122, 19), 1) + part(disc(30, 122, 13), 0) + `<path d="M30 112l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="${c}"/>` + line('M30 98v-6M30 152v-6M6 122H0M60 122h-6'),
  crystal: (c) => part('M30 88l12 14-5 34-7 9-7-9-5-34Z', 1, `color-mix(in srgb,${c} 45%,${INK})`) + line('M30 88v57M18 102h24M10 118l-5-2M50 118l5-2M14 140l-4 4M46 140l4 4'),
  soulstaff: (c) => shaft(37, 28, 240) + line('M37 30C37 12 58 10 58 24', 3) + part('M52 28h12l2 14-8 7-8-7Z', 0) + `<path d="M58 31c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="${c}"/>`,
  totem: (c) => shaft(39, 90, 238, 2.500) + part('M24 40h30l4 16-4 14 4 14-8 12H28l-8-12 4-14-4-14Z', 2) + `<path d="M29 56l8 3-1 4-8-3ZM49 56l-8 3 1 4 8-3Z" fill="${c}"/>` + line('M31 78c5 4 11 4 16 0M39 60v10M24 40 18 28M54 40l6-12'),
  cursedbook: (c) => part('M12 126C22 121 32 123 38 129 44 123 54 121 64 126V158C54 153 44 155 38 161 32 155 22 153 12 158Z', 1) + line('M38 129v32M18 134c6-2 11-1 15 1M18 141c6-2 11-1 15 1M44 142c5-2 10-3 15-1') + `<path d="${disc(51, 134, 3.500)}" fill="${c}"/>`,
};
/** SVG der Figur. `color` ist die Klassenfarbe (Augen, Magie), `tint` der Umhang. */
export function heroFigure(classId: ClassId, weapon: WeaponType, color: string, tint = color): HTMLElement {
  const e = document.createElement('i'), arms = WEAPON[weapon](color); e.className = 'figure'; e.setAttribute('aria-hidden', 'true');
  let rays = ''; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 5 ? 60 : 68; rays += swell(80 + Math.cos(a) * 51, 60 + Math.sin(a) * 51, 80 + Math.cos(a) * r, 60 + Math.sin(a) * r, 1.3, 0.2); }
  e.innerHTML = `<svg viewBox="-6 -14 172 262">${MASKS}<g opacity=".55"><path d="${rays}" fill="${color}"/><path d="${disc(80, 60, 48)}" fill="none" stroke="${color}" stroke-width="1"/></g>`
    + `<path d="M4 241C40 235 120 235 156 241 120 247 40 247 4 241Z" fill="${PAPER}" opacity=".5" mask="url(#fig-h1)"/>${BODY[classId](tint)}${HEAD[classId](color)}${arms}</svg>`;
  return e;
}
