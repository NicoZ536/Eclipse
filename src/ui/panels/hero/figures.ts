/** Sternbilder der Talentbäume: Linienfiguren mit einem Stern an jedem Knick. Je mehr Punkte im Bild stecken, desto heller stehen sie am Himmel. */
import { stencil } from '../../core/dom';

const ring = (cx: number, cy: number, r: number, n: number, off = 0) => 'M' + Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + off; return `${Math.round(cx + Math.sin(a) * r)} ${Math.round(cy - Math.cos(a) * r)}`; }).join('L') + 'Z';
const both = (d: string) => d + d.replace(/(-?\d+) (-?\d+)/g, (_m, x: string, y: string) => `${200 - +x} ${y}`);
const arm = (deg: number) => { const a = (deg * Math.PI) / 180, at = (r: number, side = 0) => `${Math.round(100 + Math.sin(a) * r + Math.cos(a) * side)} ${Math.round(130 - Math.cos(a) * r + Math.sin(a) * side)}`; return `M100 130L${at(112)}M${at(78, 24)}L${at(56)}L${at(78, -24)}M${at(104, 16)}L${at(88)}L${at(104, -16)}`; };
/** Feld 200 × 260, Schlüssel ist die Spezialisierung */
const FIGURES: Record<string, string> = {
  shield: 'M100 14L176 40L170 140L140 204L100 246L60 204L30 140L24 40ZM100 14L100 246M27 96L173 96',
  fist: 'M58 120L58 78L74 64L88 74L88 58L104 50L118 60L134 56L146 70L146 84L162 94L160 142L142 170L142 246L74 246L74 178L46 150L42 124L58 108ZM88 74L88 110M118 60L118 110M146 84L146 112M58 120L104 120L114 138L86 150',
  rift: 'M106 8L80 62L108 96L64 138L100 178L74 214L100 254L96 214L124 176L90 138L132 96L104 62L122 14ZM80 62L40 84L20 130M132 96L164 82L186 38M64 138L34 172M124 176L160 192L182 238M74 214L48 242',
  blades: both('M26 12L52 30L136 170L120 180L36 42ZM104 192L154 162M138 178L162 220L148 230L124 188'),
  serpent: 'M40 226L74 238L120 236L142 212L128 190L76 176L42 140L44 100L80 76L118 72L136 52L122 34L96 44L72 38L84 18L122 10L156 28L162 62L134 90L90 98L68 118L74 148L134 164L170 196L160 240L118 258L68 252ZM72 38L50 42L36 32M50 42L38 54',
  moon: 'M128 18L78 34L42 78L32 130L48 184L92 228L146 240L108 200L88 150L90 98L106 52ZM152 88L160 112L184 120L160 128L152 152L144 128L120 120L144 112Z',
  flame: 'M100 10L130 62L120 92L150 78L172 130L164 186L134 232L100 250L64 232L36 186L32 134L58 92L68 122L86 82ZM100 118L124 160L120 204L100 224L80 204L76 164Z',
  frost: [0, 60, 120, 180, 240, 300].map(arm).join(''),
  void: `${ring(100, 130, 96, 12)}${ring(100, 130, 58, 8, 0.39)}M100 100L118 130L100 160L82 130ZM100 34L100 8M100 226L100 252M34 130L8 130M166 130L192 130`,
  skull: `M66 116L74 176L88 210L112 210L126 176L134 116L100 100Z${both('M66 116L34 94L20 50L40 12M34 94L54 66L50 40M78 140L92 148L82 160Z')}M100 172L100 190`,
  lantern: 'M100 12L100 36M100 36L134 60L150 176L50 176L66 60ZM66 60L134 60M40 176L160 176L146 208L54 208ZM100 84L120 124L100 160L80 124ZM54 208L70 244L130 244L146 208Z',
  eye: `M14 110L58 72L100 58L142 72L186 110L142 150L100 164L58 150ZM100 80L126 110L100 142L74 110ZM100 98L108 110L100 124L92 110ZM100 164L100 248${both('M58 150L58 216')}M100 58L100 22${both('M58 72L42 40')}`,
};
const OF: Record<string, keyof typeof FIGURES> = { g_bollwerk: 'shield', g_zorn: 'fist', g_beben: 'rift', s_klinge: 'blades', s_gift: 'serpent', s_nebel: 'moon', a_glut: 'flame', a_frost: 'frost', a_leere: 'void', c_rufer: 'skull', c_hueter: 'lantern', c_fluch: 'eye' };
export function figureOf(spec: string): string { return FIGURES[OF[spec] ?? ''] ?? ring(100, 130, 90, 5) + 'M100 40L153 203L14 102L186 102L47 203Z'; }
export const hasFigure = (spec: string): boolean => spec in OF;
/** Figur mit Sternen; `glow` 0..1 ist der Anteil der vergebenen Punkte */
export function figure(spec: string, glow: number): HTMLElement {
  const e = stencil('sternbild ' + spec, () => {
    const d = figureOf(spec), body = d.match(/M[^MZ]*Z/g)?.join('') ?? '', seen = new Set<string>(); let stars = ''; for (const m of d.matchAll(/(-?\d+) (-?\d+)/g)) { if (seen.has(m[0])) continue; seen.add(m[0]); const r = 2.2 + ((+m[1]! * 7 + +m[2]! * 13) % 5) * 0.5, x = +m[1]!, y = +m[2]!, k = r * 0.26; stars += `M${x} ${(y - r * 1.9).toFixed(1)}L${(x + k).toFixed(1)} ${(y - k).toFixed(1)}L${(x + r * 1.9).toFixed(1)} ${y}L${(x + k).toFixed(1)} ${(y + k).toFixed(1)}L${x} ${(y + r * 1.9).toFixed(1)}L${(x - k).toFixed(1)} ${(y + k).toFixed(1)}L${(x - r * 1.9).toFixed(1)} ${y}L${(x - k).toFixed(1)} ${(y - k).toFixed(1)}Z`; }
    let hatch = ''; for (let x = -250; x < 200; x += 5) hatch += `M${x} 260L${x + 260} 0`; const id = `sb-${spec}`;
    return `<svg viewBox="0 0 200 260" aria-hidden="true"><clipPath id="${id}"><path d="${body}" clip-rule="evenodd"/></clipPath><path class="f-body" d="${body}"/><path class="f-hatch" clip-path="url(#${id})" d="${hatch}"/><path class="f-line" d="${d}"/><path class="f-star" d="${stars}"/></svg>`;
  }); e.className = 't-figure'; e.style.setProperty('--lit', glow.toFixed(2)); return e;
}
