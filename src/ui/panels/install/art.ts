/** Gezeichnete Bedienzeichen der Browser, 48er-Raster: Linien in Gold, `.f` gefüllt, `.d` zurückgenommen. */
const page = '<path class="d" d="M6 9h36v30H6ZM6 17h36"/>', bar = '<path class="d" d="M4 15h40v18H4Z"/><path class="d" d="M9 24h13"/>';
const ART = {
  share: '<path d="M17 19h-5v23h24V19h-5M24 30V5M16 13l8-8 8 8"/>',
  dots: '<circle class="d" cx="24" cy="24" r="18"/><path class="f" d="M12 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM21 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM30 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z"/>',
  dotsV: '<circle class="d" cx="24" cy="24" r="18"/><path class="f" d="M21 15a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM21 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM21 33a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z"/>',
  lines: '<path class="d" d="M5 5h38v38H5Z"/><path d="M13 16h22M13 24h22M13 32h22"/>',
  home: '<path d="M8 8h32v32H8ZM24 16v16M16 24h16"/>',
  plus: '<path class="d" d="M4 13h40v22H4Z"/><path d="M24 17v14M17 24h14"/>',
  install: '<path d="M22 37H5V9h20M17 43h14M24 37v6M43 30v7H22M35 6v18M27 17l8 8 8-8"/>',
  phone: '<path class="d" d="M13 4h22v40H13ZM21 39h6"/><path d="M24 11v18M17 22l7 7 7-7"/>',
  check: '<path class="d" d="M4 13h40v22H4Z"/><path d="M15 24l6 6 12-12"/>',
  compass: '<circle cx="24" cy="24" r="18"/><path class="f" d="M33 15 27 27 15 33 21 21Z"/>',
  copy: '<path d="M17 6h23v28H17Z"/><path class="d" d="M12 14H8v28h23v-3"/>',
  window: `${page}<path d="M22 24h14v11H22Z"/>`,
  lock: `${bar}<path d="M30 23v-3a4 4 0 0 1 8 0v3M28 23h12v8H28Z" transform="translate(-20 0)"/>`,
  desktop: '<path class="d" d="M4 7h40v28H4ZM16 42h16M24 35v7"/><path d="M10 13h10v10H10Z"/><path class="f" d="M24 20l12 5-5 2-2 5Z"/>',
  menubar: `${page}<path class="f" d="M10 11h11v4H10Z"/><path d="M10 17v15h17V17M15 23h8M15 28h8"/>`,
  dock: '<path class="d" d="M4 6h40v26H4Z"/><path d="M8 36h32v8H8ZM24 12v16M18 22l6 6 6-6"/>',
  taskbar: '<path class="d" d="M4 8h40v32H4Z"/><path d="M4 32h40M24 13v12M18 20l6 6 6-6"/><path class="f" d="M21 34h6v4h-6Z"/>',
  webapp: `${bar}<path d="M28 18h12v12H28ZM28 22h12"/><path class="f" d="M32 25h4v3h-4Z"/>`,
} as const;
export type ArtId = keyof typeof ART;
export const artSvg = (id: ArtId) => `<svg viewBox="0 0 48 48" aria-hidden="true">${ART[id]}</svg>`;
