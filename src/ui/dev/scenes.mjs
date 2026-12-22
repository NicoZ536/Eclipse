/** Szenarien für shots.mjs. Jedes bringt die Seite in einen bestimmten Zustand. */
import menus from './scenes/menus.mjs'; import hud from './scenes/hud.mjs'; import input from './scenes/input.mjs'; import hero from './scenes/hero.mjs'; import buildings from './scenes/buildings.mjs'; import talk from './scenes/talk.mjs';
export const SIZES = { fhd: [1920, 1080], pc: [1280, 720], ip: [852, 393, 1], ipmax: [932, 430, 1], port: [390, 844, 1], se: [667, 375, 1] };
export const SCENES = { ...menus, ...hud, ...input, ...hero, ...buildings, ...talk };
