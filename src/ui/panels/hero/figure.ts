/** Gestochene Heldenfigur für Rüstplatz und Charakterbogen: Klasse, getragene Waffe und Umhangfarbe sind ablesbar. */
import { classKin, weaponKin } from '../../../contracts/ids';
import type { AppApi } from '../../../contracts/app';
import type { ClassId, WeaponType } from '../../../contracts/ids';
import type { CharacterSave } from '../../../contracts/meta';
import { tintOf } from '../../../data/tints';
import { stencil } from '../../core/dom';
import { LINE, swell } from '../../icons/engraving';

const W = 160, H = 250, PAPER = '#e4d8ba', INK = '#160f24', GOLD = '#ffd58a', BONE = '#d3c49f';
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
/** Kranz aus `n` Zacken zwischen zwei Radien. */
const star = (x: number, y: number, r0: number, r1: number, n: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return swell(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 2.2, 0.3); }).join('');
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// ---------------------------------------------------------------- Gemeinsames
const wash = (tint: string, k = 46) => `color-mix(in srgb,${tint} ${k}%,${INK})`;
/** Koronakante: fahles Gold auf Kanten, die nach links oben zur Sonne zeigen. */
const rim = (d: string, w = 1.9) => line(d, w, GOLD);
const mirror2 = (g: string) => g + mirror(g);
const flame = (x: number, y: number, k: number, c: string) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M0-19C3-12 10-7 10 1A10 10 0 0 1-10 1C-10-4-6-6-5-11-3-9-2-8-1-7 0-11-1-15 0-19Z', 1.3 / k, c)}<path d="M0-8C1-4 5-2 5 3A5 5 0 0 1-5 3C-5-1-1-3 0-8Z" fill="${c}"/><path d="M-3 14C-1 20 1 24 0 32 5 25 5 19 4 13Z" fill="${c}" opacity=".55"/></g>`;
const swirl = (x: number, y: number, g: string, c: string, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})">${line(disc(0, 0, 8.5), 1, c)}${line(g, 1.5, c)}</g>`;

// ---------------------------------------------------------------- Wächter: Turm mit der Sonne im Rücken
const corona = (() => { let d = ''; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 4 ? (i % 2 ? 56 : 60) : 70; d += swell(80 + Math.cos(a) * 49, 30 + Math.sin(a) * 49, 80 + Math.cos(a) * r, 30 + Math.sin(a) * r, i % 4 ? 2.4 : 3.6, 0.3); } return `<path d="${disc(80, 30, 46)}" fill="#0b0a10" stroke="${GOLD}" stroke-width="1.8"/><path d="${d}" fill="${GOLD}"/>`; })();
const guardian = (t: string, c: string) => part('M80 56C50 56 36 70 32 94 27 142 21 192 11 238l16-5 12 7 14-7 14 7 13-6 13 6 14-7 14 7 12-7 16 5C139 192 133 142 128 94 124 70 110 56 80 56Z', 2, wash(t)) + line('M42 104C38 148 34 192 26 230M52 120C50 160 47 196 40 236M118 104c4 44 8 88 16 126M108 120c2 40 5 76 12 116', 1)
  + mirror2(part('M79 150H61L57 192 51 237H78L79.500 194Z', 1) + part('M55 206h23l.500 31H49l2-8Z', 3) + part('M59 177c7-6 14-6 19 0l-2 15-7 6-8-8Z', 0) + line('M55 214h23M54 221h24M53 229h25', 0.9))
  + mirror2(part('M44 88 35 118 31 140 47 145 56 118 61 96Z', 1) + part('M32 126 25 153 43 160 51 132Z', 3) + line('M31 138 48 144M29 146 46 152', 0.9) + part('M26 154l15 6-1 9-8 5-8-7Z', 0))
  + part('M54 78C64 70 96 70 106 78L104 112 98 140H62L56 112Z', 2) + part('M66 80C75 77 85 77 94 80L96 138 99 192 91 184 80 198 69 184 61 192 64 138Z', 1, wash(t, 62))
  + `<path d="${disc(80, 102, 9)}" fill="#0b0a10" stroke="${GOLD}" stroke-width="1.6"/><path d="${star(80, 102, 11, 15, 12)}" fill="${GOLD}"/>` + line('M80 150v34M72 148l-3 32M88 148l3 32', 1)
  + part('M60 132h40l1 9H59Z', 0) + part(disc(80, 136.5, 5.5), 0)
  + mirror2(part('M64 66C44 58 25 68 22 94 34 87 48 89 62 100 69 86 70 74 64 66Z', 3) + part('M30 92C27 100 26 107 28 114 38 107 48 107 58 112L61 100C48 90 38 89 30 92Z', 2) + line('M27 84C38 77 51 80 63 90M34 73C45 69 56 72 66 80', 1.1))
  + part('M62 62C68 70 92 70 98 62L101 76C90 84 70 84 59 76Z', 1) + rim('M22 94C25 68 44 58 63 65M28 114C26 107 27 100 30 93')
  + mirror2(part('M66 34C52 34 38 22 30-8 39 2 45 6 51 7 47 0 45-7 45-15 53-3 61 8 67 18Z', 0, '#2a2636') + line('M38 6C44 16 54 23 65 25M48 4C53 12 59 17 66 20M45 20C51 25 58 28 66 30', 1)) + rim('M66 34C52 34 38 22 30-8 39 2 45 6 51 7 47 0 45-7 45-15')
  + part('M64 26C64 4 96 4 96 26L97 50 80 68 63 50Z', 2) + part('M77 8 80-4 83 8 82 30H78Z', 0) + `<path d="M66 33H94L92 40H83V62H77V40H68Z" fill="#07060b" stroke="${PAPER}" stroke-width="1.1"/><path d="M69 35h7l-.5 2.500h-5.800ZM91 35h-7l.5 2.500h5.800Z" fill="${c}"/>` + line('M87 47h5M86 52h5M73 47h-5M74 52h-5', 1.1) + rim('M63 50 64 26C64 14 71 9 77 8');

// ---------------------------------------------------------------- Schattenläufer: gespannte Feder
const shade = (t: string, c: string) => { const scarf = wash(t, 72);
  return part('M80 92C58 94 46 108 38 132 30 158 22 180 8 200l17-2-3 14 17-10 3 13 14-14 24 6 24-6 14 14 3-13 17 10-3-14 17 2C138 180 130 158 122 132 114 108 102 94 80 92Z', 2) + line('M46 124C40 150 34 172 24 196M56 126C52 152 48 176 42 198M114 124c6 26 12 48 22 72M104 126c4 26 8 50 14 72', 1)
    + part('M88 98C108 82 120 92 134 72 142 61 150 62 164 44 160 66 152 78 142 86 128 98 112 94 98 110Z', 1, scarf) + part('M92 104C112 98 124 112 140 100 150 93 156 96 169 88 160 108 148 116 136 117 120 118 110 108 96 116Z', 2, scarf) + line('M100 100C114 88 126 92 140 74M104 108c12 0 24 8 40 0', 0.9)
    + mirror2(part('M78 160 58 158 30 184 34 202 52 206 80 186Z', 1) + part('M31 184 49 198 44 226 30 226 26 206Z', 2) + part('M29 220H46L47 238H16L18 231 28 228Z', 0) + line('M30 194 48 206M30 208h16M30 214h15', 1.2))
    + part('M58 106C66 100 94 100 102 106L98 140 96 168 80 178 64 168 62 140Z', 2) + line('M62 112 96 152M98 112 64 152M60 122 90 160M100 122 70 160', 1.1) + part('M62 154h36l1 8H61Z', 0) + part(disc(80, 158, 5), 0) + `<path d="${disc(80, 158, 2)}" fill="${c}"/>` + part('M66 162h28l3 12-9 20-8-10-8 10-9-20Z', 1)
    + mirror2(part('M60 104C48 106 38 118 26 138L16 152 30 164 44 148 62 126Z', 1) + part('M27 136 14 153 28 165 42 150Z', 2) + line('M23 143 36 156M19 148 32 161', 1.2) + part('M15 153l12 11-6 9-10-2-4-9Z', 0) + part('M64 98C48 96 38 106 34 122 46 117 58 119 66 126 72 114 72 104 64 98Z', 1))
    + part('M54 92C64 84 96 84 106 92L104 108C92 116 68 116 56 108Z', 0, scarf) + line('M58 98c14 8 30 8 44 0M60 104c12 7 28 7 40 0', 0.9)
    + part('M78 26C58 34 50 56 50 80 58 92 70 98 80 99 90 98 102 92 110 80 110 56 100 36 78 26Z', 2) + `<path d="M80 42C67 47 60 60 62 76 68 87 92 87 98 76 100 60 93 47 80 42Z" fill="#07060b" stroke="${PAPER}" stroke-width="1.2"/><path d="M66 65l12 4.500-2 3.500-9-3ZM94 65l-12 4.500 2 3.500 9-3Z" fill="${c}"/>` + line('M55 78C55 56 62 42 76 32M105 78C105 58 98 44 84 34M62 78c10 9 26 9 36 0', 1) + rim('M50 80C50 56 58 34 78 26M34 122C38 106 48 96 62 97'); };

// ---------------------------------------------------------------- Arkanist: schlanke Säule mit Flügelkragen
const robe = (tint: string, k: number) => `color-mix(in srgb,${tint} ${k - 14}%,#2b1f58)`;
const arcanist = (t: string, c: string) => part('M80 70C64 70 55 80 53 98 50 146 44 194 36 238h88C116 194 110 146 107 98 105 80 96 70 80 70Z', 2, robe(t, 40)) + line('M58 112C55 156 50 198 44 234M102 112c3 44 8 86 14 122', 1)
  + part('M66 120H94C98 160 102 200 106 238H54C58 200 62 160 66 120Z', 1) + line('M72 136 64 234M88 136l8 98', 0.9) + part('M74 126h12l4 82-10 16-10-16Z', 2, robe(t, 66)) + `<path d="${star(80, 158, 5, 9, 8)}" fill="${GOLD}"/>` + line('M80 174v40M76 186h8M76 196h8', 1, GOLD)
  + mirror2(part('M56 88C50 108 44 128 33 146L28 152 50 176C56 150 62 124 64 100Z', 2, robe(t, 40)) + line('M53 104C49 124 44 142 38 158M58 108C55 128 52 146 48 166', 0.9) + part('M33 146l12 10 0 8-7 5-8-6-1-10Z', 0))
  + part('M62 82C70 76 90 76 98 82L95 108 92 126H68L65 108Z', 1) + line('M66 86l14 24 14-24M70 82l10 18 10-18', 1) + part('M67 120h26l1 7H66Z', 0) + `<path d="M80 118l4 5.500-4 5.500-4-5.500Z" fill="${GOLD}"/>`
  + part('M80 8C62 8 58 24 60 42 60 58 55 74 51 96l13 6 5-28h22l5 28 13-6C105 74 100 58 100 42 102 24 98 8 80 8Z', 0, '#8f94ad') + line('M66 24C62 44 64 66 58 92M70 18C66 30 66 40 66 54M94 24c4 20 2 42 8 68M90 18c4 12 4 22 4 36', 1.1, INK)
  + mirror2(part('M68 92C52 86 40 62 38 14 47 28 55 36 62 42 60 56 64 70 78 82Z', 2, robe(t, 58)) + line('M42 28C48 52 56 70 70 84M46 30C52 44 57 52 62 58', 1)) + rim('M68 92C52 86 40 62 38 14 47 28 55 36 61 41')
  + `<path d="M80 22C71 22 69 32 70 42 71 52 75 59 80 62 85 59 89 52 90 42 91 32 89 22 80 22Z" fill="${BONE}" stroke="${INK}" stroke-width="1.2"/><path d="M82 22C90 23 91 33 90 42 89 52 85 59 80 62 84 52 86 36 82 22Z" fill="${INK}" opacity=".32"/>` + line('M73 41.500c2-1.300 4-1.300 5 0M82 41.500c1-1.300 3-1.300 5 0M80 43v7l-1.500.500M77.500 55c2 .8 3 .8 5 0', 1.2, INK)
  + part('M69 32C70 18 90 18 91 32 86 26 74 26 69 32Z', 0, '#8f94ad') + `<path d="M80 17l3.500 6-3.500 6-3.500-6Z" fill="${c}"/>` + rim('M60 42C58 24 62 8 80 8')
  + swirl(18, 62, 'M0-5V5M-4-1 0-5 4-1', c, -12) + swirl(143, 44, 'M-3-5V5M-3-4 4 0-3 4', GOLD, 10) + swirl(147, 104, 'M-4-4 4 4M4-4-4 4M0-5V5', c, 8) + swirl(14, 196, 'M-3 5V-5L3 1V5', GOLD, -8) + swirl(146, 166, 'M0-5V5M-4 0H4', c, 14);

// ---------------------------------------------------------------- Seelenrufer: hängende Gestalt mit Rippenfächer
const ribs = mirror2([[-68, 47], [-52, 58], [-36, 63], [-20, 62], [-4, 55]].map(([a, l]) => `<g transform="translate(66 84) rotate(${a})">${part(`M4-3C${-l! * 0.4}-9 ${-l! * 0.8}-7 ${-l!} 6 ${-l! * 0.8} 1 ${-l! * 0.4} 0 4 4Z`, 0, '#7d735f')}</g>`).join(''));
const soulcaller = (t: string, c: string) => ribs + part('M80 58C58 58 44 74 40 100 36 138 31 168 18 206l12-5 2 21 11-17 5 27 10-26 6 34 9-32 7 22 7-22 9 32 6-34 10 26 5-27 11 17 2-21 12 5C129 168 124 138 120 100 116 74 102 58 80 58Z', 2, '#1c1922') + line('M46 112C43 148 38 178 32 208M56 116C54 150 51 184 48 218M68 122C67 156 65 190 65 226M114 112c3 36 8 66 14 96M104 116c2 34 5 68 8 102M92 122c1 34 3 68 3 104', 1)
  + part('M70 104H90L94 190 88 214 80 200 72 214 66 190Z', 1, wash(t, 34)) + line('M80 112v84M74 122l-3 74M86 122l3 74', 0.8)
  + mirror2(part('M50 88C40 104 34 128 30 154L22 170 32 166 34 176 40 166 47 172C52 148 58 122 62 102Z', 1, '#1c1922') + line('M33 168l-4 20M37 168l0 24M41 168l4 20M31 166l-8 14', 2.4, BONE))
  + part('M50 80C62 66 98 66 110 80L116 104 100 100 92 116 80 106 68 116 60 100 44 104Z', 2, wash(t, 30)) + [60, 67, 74, 80, 86, 93, 100].map((x, i) => part(disc(x, 95 + [0, 4, 6.500, 7.500, 6.500, 4, 0][i]!, 2.900), 0, BONE, 1)).join('') + `<path d="M80 105l4 6-4 8-4-8Z" fill="${c}"/>`
  + part('M82 6C62 8 48 32 48 62 47 74 50 82 56 90 62 82 70 86 80 90 90 86 98 82 104 90 110 82 113 74 112 62 112 32 100 10 82 6Z', 3, '#1c1922') + `<path d="M80 26C66 28 58 44 60 66 66 80 94 80 100 66 102 44 94 28 80 26Z" fill="#07060b" stroke="${PAPER}" stroke-width="1.2"/>`
  + `<path d="M80 32C69 32 65 43 67 55L71 61 73 78 77 75 80 81 83 75 87 78 89 61 93 55C95 43 91 32 80 32Z" fill="${BONE}" stroke="${INK}" stroke-width="1"/><path d="M83 32C92 33 95 43 93 55L89 61 87 78 83 75 80 81C86 62 88 46 83 32Z" fill="${INK}" opacity=".3"/><path d="M69 49C72 46 77 48 78 53 76 58 71 58 69 49ZM91 49C88 46 83 48 82 53 84 58 89 58 91 49ZM80 58l2.500 6h-5Z" fill="#07060b"/><path d="${disc(74.5, 52.5, 1.900)}${disc(85.5, 52.5, 1.900)}" fill="${c}"/>` + line('M76 68v6M80 68v8M84 68v6M80 34v8', 0.9, INK)
  + line('M54 78C52 46 62 24 78 14M106 78C108 46 100 26 86 14', 1) + rim('M56 90C50 82 47 74 48 62 48 32 62 8 82 6M40 100C41 90 45 82 50 77')
  + flame(20, 44, 0.86, c) + flame(141, 26, 0.72, c) + flame(147, 132, 0.95, c);

const LOOK: Record<ClassId, (tint: string, color: string) => string> = { guardian, shade, arcanist, soulcaller };

// ---------------------------------------------------------------- Waffen (linke Bildseite = Schwerthand bei 39/158)
const bladeDown = (x: number, y: number, len: number, w: number) => part(`M${x - w} ${y}h${2 * w}L${x + w * 0.8} ${y + len - w * 3}L${x} ${y + len}L${x - w * 0.8} ${y + len - w * 3}Z`, 1) + line(`M${x} ${y + 3}V${y + len - 8}`, 0.9) + part(`M${x - w - 6} ${y - 4}h${2 * w + 12}v4h${-2 * w - 12}Z`, 0) + part(`M${x - 2} ${y - 18}h4v14h-4Z`, 0) + part(disc(x, y - 20, 3), 0);
const shaft = (x: number, y0: number, y1: number, w = 2) => part(`M${x - w} ${y0}h${2 * w}V${y1}h${-2 * w}Z`, 1);
const curved = 'M39 152C28 166 20 186 22 216 28 196 38 180 47 166L43 150Z';
const WEAPON: Record<WeaponType, (color: string) => string> = {
  sword_shield: (c) => bladeDown(39, 166, 72, 4) + part('M98 108C108 111 118 108 124 102 130 108 140 111 150 108 152 142 144 164 124 178 104 164 96 142 98 108Z', 1) + part('M104 115c8 1 15-1 20-5 5 4 12 6 20 5 0 25-6 42-20 53-14-11-20-28-20-53Z', 0) + `<path d="M124 122l5 13 13 3-13 5-5 14-5-14-13-5 13-3Z" fill="${c}"/>`,
  hammer: () => shaft(39, 60, 238, 2.500) + part('M14 34h50v30H14Z', 3) + part('M10 40h6v18h-6ZM62 40h6v18h-6Z', 0) + line('M20 40h38M20 58h38M39 40v18'),
  greatsword: () => part('M31 140V28L38 10 45 28V140Z', 1) + line('M38 24V132', 1) + part('M24 140h28v6H24Z', 0) + part('M35.500 146h5v26h-5Z', 0) + part(disc(38, 176, 4), 0),
  daggers: () => bladeDown(39, 168, 42, 3.500),
  shortsword: () => bladeDown(39, 168, 58, 4),
  shadowblades: (c) => part(curved, 2, `color-mix(in srgb,${c} 45%,${INK})`),
  staff: (c) => shaft(37, 34, 240) + part('M37 6A18 18 0 1 0 53 33 14 14 0 0 1 37 6Z', 0) + `<path d="${disc(40, 23, 5)}" fill="${c}"/>`,
  runefocus: (c) => part(disc(30, 122, 19), 1) + part(disc(30, 122, 13), 0) + `<path d="M30 112l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="${c}"/>` + line('M30 98v-6M30 152v-6M6 122H0M60 122h-6'),
  crystal: (c) => part('M30 88l12 14-5 34-7 9-7-9-5-34Z', 1, `color-mix(in srgb,${c} 45%,${INK})`) + line('M30 88v57M18 102h24M10 118l-5-2M50 118l5-2M14 140l-4 4M46 140l4 4'),
  soulstaff: (c) => shaft(37, 28, 240) + line('M37 30C37 12 58 10 58 24', 3) + part('M52 28h12l2 14-8 7-8-7Z', 0) + `<path d="M58 31c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="${c}"/>`,
  totem: (c) => shaft(39, 90, 238, 2.500) + part('M24 40h30l4 16-4 14 4 14-8 12H28l-8-12 4-14-4-14Z', 2) + `<path d="M29 56l8 3-1 4-8-3ZM49 56l-8 3 1 4 8-3Z" fill="${c}"/>` + line('M31 78c5 4 11 4 16 0M39 60v10M24 40 18 28M54 40l6-12'),
  cursedbook: (c) => part('M12 126C22 121 32 123 38 129 44 123 54 121 64 126V158C54 153 44 155 38 161 32 155 22 153 12 158Z', 1) + line('M38 129v32M18 134c6-2 11-1 15 1M18 141c6-2 11-1 15 1M44 142c5-2 10-3 15-1') + `<path d="${disc(51, 134, 3.500)}" fill="${c}"/>`,
};
/** Führende Hand je Klasse; die Waffen sind auf (39, 158) gezeichnet. */
const HAND: Record<ClassId, string> = { guardian: 'translate(-6 7)', shade: 'translate(-20 6) rotate(24 39 158)', arcanist: 'translate(0 2)', soulcaller: 'translate(-8 3)' };
const PAIR: WeaponType[] = ['daggers', 'shadowblades'];
/** Umhangfarbe des eigenen Bildnisses: der Farbsatz, den die Figur in der Welt trägt, sonst die des Helden */
export const ownCloak = (app: AppApi, c: Pick<CharacterSave, 'classId' | 'tint'>): string => tintOf(c.classId, ownTint(app, c))?.cloak ?? c.tint;
/** Farbsatz, den der eigene Held gerade in der Welt trägt; 0 ist das gewohnte Aussehen */
export const ownTint = (app: AppApi, c: Pick<CharacterSave, 'classId'>): number => { const s = app.session, a = s?.state.actors.find((x) => x.id === s.localId); return a && a.defId === c.classId ? a.tint ?? 0 : 0; };
/** SVG der Figur. `color` ist die Klassenfarbe (Augen, Magie), `tint` der Umhang. */
export function heroFigure(classId: ClassId, weapon: WeaponType, color: string, tint = color): HTMLElement {
  const e = stencil(`figur ${classId} ${weapon} ${color} ${tint}`, () => figureSvg(classId, weapon, color, tint)); e.className = 'figure'; e.setAttribute('aria-hidden', 'true'); return e;
}
/** Nur die Bühne dahinter: Sonnenkranz und Boden, für den Helden als Standbild davor. */
export function heroStage(classId: ClassId): HTMLElement { const e = stencil(`buehne ${classId}`, () => stageSvg(classId, '')); e.className = 'figure-stage'; return e; }
function figureSvg(classId: ClassId, weapon: WeaponType, color: string, tint: string): string {
  const arm = `<g transform="${HAND[classKin(classId)]}">${WEAPON[weaponKin(weapon)](color)}</g>`;
  return stageSvg(classId, `${LOOK[classKin(classId)](tint, color)}${PAIR.includes(weaponKin(weapon)) ? mirror2(arm) : arm}`);
}
function stageSvg(classId: ClassId, held: string): string {
  const halo = classKin(classId) === 'guardian' ? corona : `<path d="${disc(80, classKin(classId) === 'shade' ? 74 : 56, 58)}" fill="#0b0a10" stroke="${LINE}" stroke-width="1" opacity=".7"/>`;
  return `<svg viewBox="-12 -42 184 290" preserveAspectRatio="xMidYMax">${MASKS}${halo}<path d="M4 241C40 235 120 235 156 241 120 247 40 247 4 241Z" fill="${PAPER}" opacity=".5" mask="url(#fig-h1)"/>${held}</svg>`;
}
