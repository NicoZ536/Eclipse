/**
 * Zeichnet die Mauszeiger als PNG in einfacher und doppelter Auflösung (Safari nimmt für Zeiger kein SVG): node tools/mauszeiger.mjs
 * 32 Bildpunkte sind die Obergrenze: Größere Zeiger ersetzt Chrome am Fensterrand durch den des Systems.
 */
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const INK = '#160f24', BONE = '#efe6cf', SHADE = '#b7a98c', GOLD = '#ffd58a', DEEP = '#a9772f', NIGHT = '#1d1928';
// Klinge mit der Spitze oben links (2,2); heller Saum außen, damit sie auch auf dunklem Grund steht
const EDGE = 'M2 2 L20.5 11.2 L15.6 13.6 L12.9 19.4 Z';
const blade = (light, shade, extra = '', hilt = GOLD) => `
  <g stroke-linejoin="round" stroke-linecap="round">
    <g fill="none" stroke="${BONE}" stroke-opacity=".55" stroke-width="5"><path d="${EDGE}"/><path d="M14.2 14.2 L23.6 23.6"/></g>
    <g fill="none" stroke="${INK}" stroke-width="3.6"><path d="${EDGE}"/><path d="M14.2 14.2 L23.4 23.4" stroke-width="6.2"/><path d="M12.6 20.8 L20.8 12.6" stroke-width="5.4"/></g>
    <path d="${EDGE}" fill="${light}"/><path d="M2 2 L14.7 14.7 L12.9 19.4 Z" fill="${shade}"/>
    <path d="M6.6 9.4l1.7-.6M7.9 12l2.6-1M9.3 14.6l3.4-1.4" stroke="${INK}" stroke-width=".8" fill="none"/>
    <path d="M2 2 L14.7 14.7" stroke="${INK}" stroke-width=".9"/>
    <path d="M12.6 20.8 L20.8 12.6" stroke="${hilt}" stroke-width="2.4"/><path d="M17.6 17.6 L22 22" stroke="${DEEP}" stroke-width="2.6"/><path d="M18.4 19.6l1.2-1.2M20.2 21.4l1.2-1.2" stroke="${INK}" stroke-width=".7"/>
    <circle cx="23.6" cy="23.6" r="2.1" fill="${hilt}" stroke="${INK}" stroke-width="1"/>
  </g>${extra}`;
const rays = `<g stroke-linecap="round"><path d="M24 4v5M21.5 6.5h5M4 24h5M6.5 21.5v5" stroke="${INK}" stroke-width="3.4"/><path d="M24 4v5M21.5 6.5h5M4 24h5M6.5 21.5v5" stroke="${GOLD}" stroke-width="1.5"/></g>`;
const cross = `<g stroke-linecap="round"><circle cx="25" cy="8" r="4.6" fill="${NIGHT}" stroke="${INK}" stroke-width="3.4"/><circle cx="25" cy="8" r="4.6" fill="none" stroke="${BONE}" stroke-width="1.6"/><path d="M22 11l6-6" stroke="${BONE}" stroke-width="1.6"/></g>`;
const arrows = (d) => `<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}" stroke="${INK}" stroke-width="3.6"/><path d="${d}" stroke="${GOLD}" stroke-width="1.6"/></g>`;
// Zielzeiger: verfinsterte Sonne; der Ring bleibt innen frei, damit das Ziel sichtbar ist
const ring = (color, width, ticks, core) => `<g fill="none" stroke-linecap="round">
  <g stroke="${INK}"><circle cx="16" cy="16" r="9.2" stroke-width="${width + 2.8}"/><path d="${ticks}" stroke-width="5"/></g>
  <circle cx="16" cy="16" r="9.2" stroke="${color}" stroke-width="${width}"/><path d="${ticks}" stroke="${GOLD}" stroke-width="2.2"/>
  <circle cx="16" cy="16" r="6.9" stroke="${INK}" stroke-width=".7" stroke-dasharray="1 1.5"/></g>
  <circle cx="16" cy="16" r="2.5" fill="${core}" stroke="${INK}" stroke-width="1.5"/>`;
const ART = {
  zeiger: blade(BONE, SHADE), waehlen: blade(GOLD, DEEP, rays, BONE), gesperrt: blade('#a99f8e', '#6d6060', cross, '#978c7d'),
  greifen: blade(BONE, SHADE, arrows('M24.5 2.5v11M19.5 8h10M22.8 4.2l1.7-1.7 1.7 1.7M22.8 11.8l1.7 1.7 1.7-1.7')), ziehen: blade(GOLD, DEEP, arrows('M24.5 3v4M24.5 13V9M19.5 8h4M29.5 8h-4'), BONE),
  zielen: ring(BONE, 1.9, 'M16 2.4v3M16 29.6v-3M2.4 16h3M29.6 16h-3', BONE), erfasst: ring(GOLD, 2.6, 'M16 2.4v7.2M16 29.6v-7.2M2.4 16h7.2M29.6 16h-7.2', GOLD),
};
const b = await chromium.launch(); for (const k of [1, 2]) {
  const p = await b.newPage({ viewport: { width: 32, height: 32 }, deviceScaleFactor: k });
  for (const [name, art] of Object.entries(ART)) { await p.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${art}</svg>`); writeFileSync(new URL(`../src/ui/cursor/${name}${k > 1 ? '@2x' : ''}.png`, import.meta.url), await p.screenshot({ omitBackground: true })); }
} await b.close();
