/** Steckbriefe am Jagdbrett: Jorids Tuschezeichnungen der elf Hauptleute. Reine Striche auf 100 × 112, Farbe kommt vom Papier. */
import type { CaptainId } from '../../../contracts/ids';

const line = (d: string, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, ink = (d: string) => `<path d="${d}" fill="currentColor"/>`, eye = (x: number, y: number, r = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
/** Schraffur unter dem Kinn und an der Seite */ const shade = (x = 66, y = 46) => line(`M${x} ${y}l7-7M${x} ${y + 8}l9-9M${x - 1} ${y + 16}l9-9M${x - 4} ${y + 23}l10-10`, 1.2);
const face = (w: number, top: number, chin: number, jaw = 0.75) => line(`M${50 - w} ${top}C${50 - w} ${top + 26} ${50 - w * jaw} ${chin - 8} 50 ${chin}C${50 + w * jaw} ${chin - 8} ${50 + w} ${top + 26} ${50 + w} ${top}`), nose = (y: number, s = 1) => line(`M49 ${y}l${-4 * s} ${11 * s}q${3 * s} ${3 * s} ${7 * s} 0.500`), mouth = (y: number, c = 0, w = 8) => line(`M${50 - w} ${y}Q50 ${y + c} ${50 + w} ${y}`), brows = (y: number, tilt: number) => line(`M34 ${y - tilt}L45 ${y + tilt}M66 ${y - tilt}L55 ${y + tilt}`, 3.2);
const DRAW: Record<CaptainId, string> = {
  // hager, Pelzkragen, Hund schaut über die Schulter
  cap_houndmaster: face(17, 34, 78, 0.6) + line('M33 36C30 20 42 14 50 15C60 14 70 21 67 36M34 30l6-6 5 5 6-7 6 7 5-4 4 6') + brows(43, 2) + eye(41, 48) + eye(59, 48) + nose(47) + mouth(68, -2, 6) + line('M36 66q-2 14 14 19q16-5 14-19', 1.4) + ink('M14 104l8-18 7 6 5-9 8 8 8-7 8 7 8-8 5 9 7-6 8 18z') + line('M78 60l4-12 6 7 7-2-2 11q-4 8-13 5z') + eye(87, 61, 1.5) + shade(64, 48),
  // Fahne im Rücken
  cap_banner: line('M80 6V108', 3) + ink('M80 12L48 9 53 20 42 27 80 34z') + face(16, 40, 82, 0.7) + line('M34 44C30 26 44 26 50 28C58 25 70 28 66 44M34 44q-6 18-3 32M66 44q6 18 3 32') + brows(49, 1.500) + eye(42, 54) + eye(58, 54) + nose(53, 0.8) + mouth(73, -3) + line('M28 108q4-17 22-19q18 2 22 19') + shade(62, 54),
  // Turmschild verdeckt die halbe Gestalt
  cap_shield: face(19, 26, 70, 0.95) + line('M31 30C28 12 72 12 69 30L31 30M50 14v16') + brows(37, 2.500) + eye(42, 42) + eye(58, 42) + nose(41, 1.1) + line('M37 60q13-7 26 0q-2 12-13 13q-11-1-13-13') + ink('M10 72h80v36H10z') + `<path d="M16 78h68M16 92h68M34 76v30M66 76v30" stroke="var(--sheet,#e9dcc0)" stroke-width="2.4" fill="none"/>`,
  // rund, Doppelkinn, Schlägel
  cap_drummer: face(24, 34, 80, 1) + line('M26 38C24 16 76 16 74 38M30 26q20-10 40 0') + brows(45, -1.500) + eye(41, 51) + eye(59, 51) + nose(49, 1) + mouth(68, 7, 9) + line('M34 78q16 12 32 0', 1.6) + line('M8 98L30 84M92 98L70 84', 3) + eye(31, 83, 4) + eye(69, 83, 4) + line('M24 108q26-14 52 0') + shade(72, 50),
  // Kopftuch, Tang im Haar
  cap_ferryman: face(18, 36, 80, 0.85) + ink('M31 38C30 20 70 20 69 38Q50 30 31 38') + line('M69 34q12 4 13 18M69 38q8 8 6 20') + brows(47, 1) + eye(42, 52) + eye(58, 52) + nose(51, 0.9) + mouth(71, -1, 7) + line('M31 44q-8 14-4 30q-6 10-2 20M36 78q-4 12-2 26M66 78q6 10 2 26', 1.8) + line('M20 108q8-18 30-18t30 18') + shade(64, 52),
  // Brille, Spitzbart, Haube
  cap_surgeon: face(15, 32, 82, 0.55) + line('M35 34V20Q50 12 65 20V34Z') + line('M50 18v10M45 23h10', 3) + line('M33 46a8 8 0 1 0 15 0a8 8 0 1 0-15 0M52 46a8 8 0 1 0 15 0a8 8 0 1 0-15 0M48 45h4', 2) + eye(41, 47, 1.8) + eye(59, 47, 1.8) + nose(50, 0.9) + mouth(69, 3, 6) + ink('M45 76l5 15 5-15z') + line('M24 108q6-16 26-15q20-1 26 15') + shade(62, 54),
  // Schutzbrille auf der Stirn, wildes Haar, Lunte
  cap_powder: face(17, 40, 80, 0.8) + line('M33 44L22 34 32 32 26 18 40 24 44 10 52 22 62 10 64 24 78 20 70 32 80 38 67 44') + line('M34 35a7 7 0 1 0 14 0a7 7 0 1 0-14 0M52 35a7 7 0 1 0 14 0a7 7 0 1 0-14 0', 2.8) + eye(42, 53, 2.6) + eye(58, 53, 2.6) + nose(54, 0.7) + mouth(69, 8, 8) + line('M80 100q10-10 2-20q-6-8 4-14') + line('M86 62l6-5M87 66l8 0M84 61l1-8', 1.6) + line('M26 108q6-18 24-18t24 18'),
  // sehr breit, Kette um den Hals
  cap_chainer: face(20, 30, 70, 1.1) + line('M30 34C30 16 70 16 70 34') + brows(41, 2.500) + eye(41, 46) + eye(59, 46) + nose(44, 1.2) + mouth(63, -2, 10) + line('M6 108Q8 82 32 74M94 108Q92 82 68 74') + line('M26 84a6 4 20 1 0 12 4a6 4 20 1 0-12-4M38 90a6 4 5 1 0 12 1a6 4 5 1 0-12-1M50 91a6 4-5 1 0 12-2a6 4-5 1 0-12 2M62 87a6 4-20 1 0 11-5a6 4-20 1 0-11 5', 2.6) + shade(70, 44),
  // ein Auge am Fernrohr
  cap_watcher: face(14, 36, 82, 0.6) + line('M36 40Q34 20 50 19Q66 20 64 40M36 40q-5 20-2 38M64 40q5 20 2 38') + brows(47, 1.500) + eye(43, 52) + ink('M54 47L88 38 91 50 56 57z') + line('M91 36l3 16', 3) + nose(52, 0.8) + mouth(72, -1, 6) + line('M28 108q4-16 22-17q18 1 22 17'),
  // geteilte Maske
  cap_twins: face(17, 32, 82, 0.65) + line('M33 34Q36 16 52 18Q66 18 67 34Q58 24 46 28Q38 28 33 34') + ink('M50 32H67C67 52 62 72 50 82z') + `<path d="M55 50q5-5 9 0q-4 4-9 0M53 68q5-1 7-5" stroke="var(--sheet,#e9dcc0)" stroke-width="2.200" fill="var(--sheet,#e9dcc0)"/>` + brows(43, 0) + eye(42, 49) + line('M49 46l-4 12 4 1') + line('M41 68q4 4 9 1') + line('M26 108q4-15 24-17q20 2 24 17M44 92l6 8 6-8'),
  // Pelzmütze bis über die Ohren, rote Backen als Schraffur
  cap_quarter: face(23, 42, 84, 1) + ink('M22 44l3-9-2-8 7-2 2-9 8 3 5-7 6 6 7-5 5 7 8-2 1 9 7 3-3 8 3 6q-28-9-57 0z') + brows(50, -1) + eye(41, 55) + eye(59, 55) + nose(53, 1.1) + line('M38 70q6-5 12 0q6-5 12 0', 3.4) + mouth(76, 3, 6) + line('M30 62l5-3M30 66l6-4M64 62l5-3M64 66l6-4', 1.4) + ink('M12 108l7-14 7 5 6-9 9 6 9-7 9 7 9-6 6 9 7-5 7 14z'),
};
export const posterSvg = (id: CaptainId): string => `<svg viewBox="0 0 100 112" aria-hidden="true">${DRAW[id]}</svg>`;
