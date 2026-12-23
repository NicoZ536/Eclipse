/** Szenarien für shots.mjs. Jedes bringt die Seite in einen bestimmten Zustand. */
import system from './scenes/system.mjs'; import menus from './scenes/menus.mjs'; import hud from './scenes/hud.mjs'; import input from './scenes/input.mjs'; import hero from './scenes/hero.mjs'; import buildings from './scenes/buildings.mjs'; import talk from './scenes/talk.mjs'; import base from './scenes/base.mjs'; import account from './scenes/account.mjs'; import social from './scenes/social.mjs';
/** [Breite, Höhe, Touch]. safari = iPhone 15 Pro quer mit sichtbarer Adressleiste, sesaf = kleines iPhone ebenso */
export const SIZES = { fhd: [1920, 1080], pc: [1280, 720], ip: [852, 393, 1], ipmax: [932, 430, 1], port: [390, 844, 1], se: [667, 375, 1], safari: [852, 343, 1], sesaf: [667, 325, 1], tab: [820, 1180, 1], saport: [393, 659, 1], hoch: [393, 760, 1], hoch66: [393, 660, 1], gross: [1440, 900] };
/** Sicherer Bereich: links, rechts, oben, unten */ export const SAFE = { ip: [59, 59, 0, 21], ipmax: [62, 62, 0, 21], safari: [59, 59, 0, 21], port: [0, 0, 47, 34] };
export const SCENES = { ...menus, ...hud, ...input, ...hero, ...buildings, ...talk, ...base, ...account, ...social, ...system };
