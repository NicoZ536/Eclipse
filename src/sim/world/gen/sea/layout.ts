/** Lage der Inseln und ihre Grundrisse. Koordinaten in Metern; jede Insel entsteht auf ihrem eigenen Blatt und wird dann ins Meer gesetzt. */
import type { IsleId } from '../../../../contracts/ids';
import type { Layout } from '../layouts';

/** Maße des Meeres */ export const SEA_W = 252, SEA_H = 236;
/** Mitte je Insel auf der Karte und Seitenlänge ihres Blatts */
export const AT: Record<IsleId | 'pier', { x: number; z: number; size: number }> = {
  pier: { x: 126, z: 210, size: 34 }, holm: { x: 58, z: 154, size: 82 }, reef: { x: 194, z: 146, size: 82 }, wrecks: { x: 64, z: 56, size: 82 }, watch: { x: 186, z: 52, size: 90 },
};
/** `S` ist der Anleger; der Kern `K` hütet das Signalfeuer. Je Insel drei Fassungen, Runas Wacht zwei. */
export const ISLES: Record<IsleId, Layout[]> = {
  holm: [
    { name: 'Lange Gasse', w: 82, h: 82, end: 'K', nodes: { S: ['start', 62, 66, 7], A: ['fight', 36, 60, 10], B: ['side', 64, 42, 7.5], C: ['side', 14, 42, 7.5], K: ['key', 38, 24, 12.5], D: ['side', 66, 18, 7.5] }, links: 'S-A S~B A-K B~K A~C C~K K~D' },
    { name: 'Um den Hafen', w: 82, h: 82, end: 'K', nodes: { S: ['start', 60, 64, 7], A: ['fight', 62, 36, 10], B: ['side', 34, 66, 7.5], C: ['side', 16, 46, 7.5], K: ['key', 32, 22, 12.5], D: ['side', 62, 12, 7] }, links: 'S-A S~B A-K B~C C~K A~D D~K' },
    { name: 'Drei Höfe', w: 82, h: 82, end: 'K', nodes: { S: ['start', 40, 68, 7], A: ['fight', 18, 50, 10], B: ['side', 64, 52, 7.5], K: ['key', 44, 32, 12.5], C: ['side', 16, 20, 7.5], D: ['side', 70, 20, 7.5] }, links: 'S-A S~B A-K B~K A~C C~K K~D' },
  ],
  reef: [
    { name: 'Rückgrat', w: 82, h: 82, end: 'K', nodes: { S: ['start', 20, 64, 7], A: ['fight', 26, 36, 10], B: ['side', 48, 62, 7.5], C: ['fight', 66, 48, 10], K: ['key', 54, 20, 12.5], D: ['side', 22, 12, 7] }, links: 'S-A S~B B~C A-K C-K A~D' },
    { name: 'Zwei Zacken', w: 82, h: 82, end: 'K', nodes: { S: ['start', 18, 60, 7], A: ['fight', 44, 62, 10], B: ['side', 70, 62, 7.5], C: ['side', 18, 34, 7.5], K: ['key', 48, 30, 12.5], D: ['side', 70, 14, 7] }, links: 'S-A S~C A-K A~B C~K K~D' },
    { name: 'Halbmond', w: 82, h: 82, end: 'K', nodes: { S: ['start', 64, 66, 7], A: ['fight', 36, 62, 10], C: ['fight', 15, 40, 10], K: ['key', 42, 26, 12.5], B: ['side', 68, 40, 7.5], D: ['side', 14, 14, 7] }, links: 'S-A A-C C-K S~B B~K C~D' },
  ],
  wrecks: [
    { name: 'Strandlinie', w: 82, h: 82, end: 'K', nodes: { S: ['start', 64, 62, 7], A: ['fight', 64, 34, 10], B: ['side', 40, 66, 7.5], C: ['fight', 18, 52, 10], K: ['key', 34, 22, 12.5], D: ['side', 60, 11, 7] }, links: 'S-A S~B B~C C-K A-K A~D' },
    { name: 'Bucht', w: 82, h: 82, end: 'K', nodes: { S: ['start', 66, 58, 7], A: ['fight', 38, 58, 10], B: ['side', 14, 66, 7.5], C: ['side', 14, 34, 7.5], K: ['key', 42, 24, 12.5], D: ['side', 68, 26, 7.5] }, links: 'S-A A~B B~C C~K A-K K~D S~D' },
    { name: 'Kiellinie', w: 82, h: 82, end: 'K', nodes: { S: ['start', 18, 64, 7], A: ['fight', 46, 60, 10], C: ['fight', 67, 38, 10], K: ['key', 36, 26, 12.5], B: ['side', 13, 38, 7.5], D: ['side', 67, 12, 7] }, links: 'S-A A-C C-K S~B B~K C~D' },
  ],
  watch: [
    { name: 'Morgenstern', w: 90, h: 90, nodes: { S: ['start', 20, 72, 7], A: ['fight', 48, 70, 10], B: ['side', 74, 72, 7.5], G: ['camp', 20, 46, 8], X: ['boss', 54, 32, 17], D: ['side', 18, 18, 7.5] }, links: 'S-A S~G A-X A~B G-X G~D' },
    { name: 'Zwei Wachen', w: 90, h: 90, nodes: { S: ['start', 70, 74, 7], A: ['fight', 72, 46, 10], B: ['side', 42, 75, 7.5], G: ['camp', 16, 62, 8], X: ['boss', 38, 34, 17], D: ['side', 74, 16, 7.5] }, links: 'S-A S~B B~G A-X G-X A~D' },
  ],
};
/** Sandbänke: Rauminseln, die bei Ebbe zu Fuß verbunden sind, und Watt vor einer Insel (`flat` = Winkel, in dem es hinausgeht) */
export const BARS: { from: IsleId; to: IsleId }[] = [{ from: 'holm', to: 'wrecks' }, { from: 'reef', to: 'watch' }];
