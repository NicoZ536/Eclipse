/**
 * Kupferstich-Werkzeuge für die Oberfläche: Tonwerte entstehen aus an- und abschwellenden Linien statt aus Verläufen.
 * Alle Muster sind reine SVG-Texte und werden einmal beim Start als CSS-Variablen bzw. als gemeinsame Masken bereitgestellt.
 */
export const INK = '#0b0d1c', PAPER = '#eee2c8';
const enc = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}")`;
const svg = (w: number, h: number, body: string, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>`;

/** Eine Linie, die von w0 auf w1 anschwillt. */
export function swell(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): string {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l / 2, ny = (x1 - x0) / l / 2, f = (v: number) => +v.toFixed(2);
  return `M${f(x0 + nx * w0)} ${f(y0 + ny * w0)}L${f(x1 + nx * w1)} ${f(y1 + ny * w1)}L${f(x1 - nx * w1)} ${f(y1 - ny * w1)}L${f(x0 - nx * w0)} ${f(y0 - ny * w0)}Z`;
}
/** Schräge Linienschar auf dem 48er-Raster, die zur Schattenseite (rechts unten) kräftiger wird. */
const iconHatch = () => { let d = ''; for (let i = -10; i < 30; i++) { const o = i * 3.1, t = Math.max(0, Math.min(1, (o + 24) / 84)); d += swell(o + 24, -4, o - 28, 52, 0.25 + t * 0.9, 0.7 + t * 1.9); } return d; };

/** Gemeinsame Masken; `mask="url(#eng-hatch)"` färbt sich über das maskierte Element ein. */
export function installEngraving(root: HTMLElement) {
  const defs = document.createElement('div'); defs.setAttribute('aria-hidden', 'true'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = `<svg width="0" height="0"><defs><mask id="eng-hatch" maskUnits="userSpaceOnUse" x="-4" y="-4" width="56" height="56"><path fill="#fff" d="${iconHatch()}"/></mask></defs></svg>`;
  root.append(defs);
  const set = (k: string, v: string) => document.documentElement.style.setProperty(k, v);
  // Flächenschraffur: feine Diagonalen in Papierfarbe (dunkle Platten) und Tusche (Papier).
  const field = (c: string, w: number, a: number, step = 5) => enc(svg(step, step, `<path d="M-1 ${step + 1}L${step + 1} -1M-1 1L1 -1M${step - 1} ${step + 1}L${step + 1} ${step - 1}" stroke="${c}" stroke-width="${w}" stroke-opacity="${a}"/>`));
  set('--hatch-paper', field(PAPER, 0.7, 0.16)); set('--hatch-ink', field(INK, 0.8, 0.34)); set('--hatch-ink-strong', field(INK, 1.3, 0.62, 4)); set('--hatch-paper-strong', field(PAPER, 0.9, 0.34, 4));
  // Wortmarke: waagerechte Linien, die nach unten anschwellen und das Papierweiß verdrängen.
  let lines = ''; for (let y = 34; y < 120; y += 4) { const t = (y - 34) / 86; lines += `<rect y="${y}" width="8" height="${(0.4 + t * 2.7).toFixed(2)}" fill="${INK}"/>`; }
  set('--wordmark', enc(svg(8, 120, `<rect width="8" height="120" fill="#f6ecd6"/>${lines}`, 'preserveAspectRatio="none"')));
  // Rahmen: kräftige und feine Linie, gekerbte Ecken mit Fächerschraffur und Mondsichel.
  const frame = (line: string, fine: string, fill: string, accent: string) => {
    const corner = (() => { let f = ''; for (let i = 0; i < 9; i++) { const a = (i / 8) * (Math.PI / 2); f += swell(12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, 12 + Math.cos(a) * 15.5, 12 + Math.sin(a) * 15.5, 1.1, 0.3); } return `<path d="${f}" fill="${fine}"/><circle cx="12" cy="12" r="5.6" fill="${fill}" stroke="${line}" stroke-width="1.5"/><path d="M13.6 8.2a4 4 0 1 0 2.300 5.600 3.400 3.400 0 1 1-2.300-5.600Z" fill="${accent}"/>`; })();
    const at = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})">${corner}</g>`;
    return enc(svg(120, 120, `<path d="M19 4.500H101M19 115.500H101M4.500 19V101M115.500 19V101" stroke="${line}" stroke-width="2.200" fill="none"/><path d="M28 9.500H92M28 110.500H92M9.500 28V92M110.500 28V92" stroke="${fine}" stroke-width="1" fill="none"/><path d="M28 13H92M28 107H92M13 28V92M107 28V92" stroke="${fine}" stroke-width=".6" fill="none"/>${at(0, 0, 0)}${at(120, 0, 90)}${at(120, 120, 180)}${at(0, 120, 270)}`));
  };
  set('--frame-plate', frame('#cbbf9f', '#7d7768', INK, '#ffb45e')); set('--frame-paper', frame('#1a1a2a', '#5b5346', PAPER, '#8a3a1c'));
  // Strahlenkranz für runde Symbole
  let rays = ''; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r1 = i % 4 ? 45 : 41; rays += swell(50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1, 50 + Math.cos(a) * 49, 50 + Math.sin(a) * 49, 0.3, 1.5); }
  set('--rays', enc(svg(100, 100, `<path d="${rays}" fill="#000"/>`)));
}
