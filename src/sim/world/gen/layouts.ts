/**
 * Handgezeichnete Grundrisse je Region. Koordinaten in Metern; der Generator spiegelt, dreht und verschiebt sie leicht.
 * Aufbau immer gleich lesbar: Start -> Auffächern -> zwei Siegelräume (key) in verschiedenen Flügeln -> Bossarena.
 */
import type { RegionId } from '../../../contracts/ids';
import type { RoomType } from '../../../contracts/sim';

export type Slot = 'start' | 'fight' | 'key' | 'side' | 'camp' | 'secret' | 'boss';
export interface Layout { name: string; /** nur eigene Gebiete (gen/lands): Art der Nebenräume statt der üblichen Verteilung */ types?: Record<string, RoomType>; w: number; h: number; nodes: Record<string, [Slot, number, number, number]>; /** 'A-B' Hauptweg, 'A~B' Nebenweg, 'A?B' Geheimgang, 'A=B' Strecke mit dem Boot (nur Nebelmeer) */ links: string; /** nur Ausschnitte (sites): Räume für Anfang und Ende, sonst S und X */ start?: string; end?: string; /** nicht spiegeln: Der Bossraum muss hinten im Bild bleiben (kleines x, kleines z) */ fixed?: true; /** nur für Aufträge: Freie Expeditionen behalten ihre Karten */ quest?: true; /** so weit rückt der Startwert einen Raum höchstens zur Seite, in Metern (sonst 2,2) */ sway?: number; /** gezeichneter Verlauf einer Verbindung ('A-B', Zwischenpunkte von A nach B); ohne Angabe sucht der Generator einen */ via?: Record<string, [number, number][]>; /** Start bleibt im Westen, das Ziel im Osten: Karte wird nur in Nord-Süd-Richtung gespiegelt */ east?: true; /** Wüste: Fuß des Leuchtturms, nur in festen Abschnitten */ tower?: readonly [number, number]; /** andere Wegführung als im Gebiet üblich, z. B. rechtwinklig durch gebaute Hallen */ route?: 'organic' | 'ortho' | 'straight' }

export const LAYOUTS: Record<Exclude<RegionId, 'hub' | /** eigener Kartenbau, siehe gen/sea */ 'mistsea'>, Layout[]> = {
  woods: [
    {
      name: 'Mäander', w: 204, h: 184,
      nodes: {
        S: ['start', 24, 158, 10], A: ['fight', 57, 142, 12], B: ['side', 40, 106, 8.5], C: ['fight', 88, 160, 12], D: ['side', 124, 166, 8.5], E: ['key', 100, 122, 13],
        F: ['fight', 68, 84, 12], G: ['camp', 32, 70, 8.5], H: ['fight', 140, 134, 12], I: ['side', 176, 152, 8.5], K: ['key', 42, 34, 13], L: ['fight', 84, 42, 12],
        M: ['fight', 142, 94, 12], N: ['side', 180, 114, 8.5], O: ['side', 122, 56, 8.5], X: ['boss', 164, 42, 17], Q: ['secret', 118, 20, 6],
      },
      links: 'S-A A-C C-E E-F F-G G-K K-L A~B B~F C~D D~H E-H H-M H~I I~N N~M F~L L-O O-X M-X L?Q',
    },
    {
      name: 'Schwarzer See', w: 208, h: 188,
      nodes: {
        S: ['start', 104, 170, 10], A: ['fight', 68, 152, 12], B: ['fight', 140, 152, 12], C: ['side', 30, 162, 8.5], D: ['key', 38, 118, 13], E: ['key', 170, 118, 13],
        F: ['side', 178, 160, 8.5], G: ['fight', 30, 74, 12], H: ['fight', 178, 74, 12], I: ['camp', 66, 92, 8.5], J: ['side', 144, 94, 8.5], K: ['fight', 60, 38, 12],
        L: ['side', 26, 34, 8], N: ['fight', 150, 40, 12], O: ['side', 184, 32, 8.5], X: ['boss', 104, 30, 17], Q: ['secret', 104, 96, 7],
      },
      links: 'S-A S-B A-D B-E D-G E-H G-K H-N K-X N-X A~C C~D B~F F~E D~I I~G E~J J~H G~L L~K N~O O~H J?Q',
    },
    {
      // Der Weg läuft außen um den Hang herum und dann nach innen auf die Lichtung zu.
      name: 'Rabenhang', quest: true, w: 208, h: 192,
      nodes: {
        S: ['start', 24, 146, 10], A: ['fight', 58, 154, 12], B: ['side', 90, 174, 8.5], C: ['fight', 114, 146, 12], D: ['key', 160, 154, 13], E: ['side', 186, 118, 8.5],
        F: ['fight', 162, 90, 12], G: ['camp', 184, 52, 8.5], H: ['fight', 146, 30, 12], I: ['side', 108, 20, 8.5], J: ['key', 70, 32, 13], K: ['fight', 32, 62, 12],
        L: ['side', 20, 102, 8.5], M: ['fight', 60, 104, 12], X: ['boss', 108, 86, 17], Q: ['secret', 22, 26, 6],
      },
      links: 'S-A A-C C-D D-F F-H H-J J-K K-M M-X A~B B~C D~E E~F F~G G~H H~I I~J K~L L~M A~M K?Q',
    },
  ],
  valtheris: [
    {
      name: 'Königsstraße', w: 206, h: 206,
      nodes: {
        S: ['start', 102, 186, 10], A: ['fight', 102, 152, 13], B: ['side', 64, 158, 8.5], C: ['fight', 56, 122, 12], D: ['key', 38, 84, 13], E: ['side', 140, 158, 8.5],
        F: ['fight', 148, 122, 12], G: ['key', 166, 84, 13], H: ['camp', 102, 114, 9.5], I: ['fight', 102, 78, 12], J: ['fight', 56, 44, 11], K: ['side', 150, 46, 8.5],
        L: ['side', 22, 46, 8.5], M: ['side', 184, 122, 8.5], X: ['boss', 102, 30, 17], Q: ['secret', 184, 26, 6],
      },
      links: 'S-A A-H H-C H-F C-D F-G D~I G~I H-I I-X A~B B~C A~E E~F F~M M~G D~L L~J D-J J-X G~K K-X K?Q',
    },
    {
      name: 'Terrassen', w: 210, h: 206,
      nodes: {
        S: ['start', 20, 104, 10], A: ['fight', 56, 104, 12], B: ['side', 56, 68, 8.5], C: ['fight', 56, 142, 12], D: ['key', 94, 154, 13], E: ['side', 56, 182, 8.5],
        F: ['key', 94, 50, 13], G: ['side', 54, 30, 8.5], H: ['camp', 96, 102, 9.5], I: ['fight', 134, 124, 12], J: ['fight', 134, 78, 12], K: ['side', 132, 164, 8.5],
        L: ['side', 132, 34, 8.5], M: ['fight', 172, 156, 12], N: ['side', 170, 48, 8.5], X: ['boss', 180, 102, 17], Q: ['secret', 192, 18, 6],
      },
      links: 'S-A A-H A-C A-B B-F C-D H-I H-J D-I F-J I-X J-X B~G G~F C~E E~D D~K K-M M-X F~L L~N N~X N?Q',
    },
    {
      // Außen zieht sich der Wehrgang um die Stadt, innen führen zwei Gassen quer zurück; das Königstor liegt am Ende des Wehrgangs.
      name: 'Stadtmauer', quest: true, w: 210, h: 206,
      nodes: {
        S: ['start', 24, 170, 10], A: ['fight', 64, 170, 12], B: ['side', 105, 176, 8.5], C: ['fight', 146, 172, 12], D: ['key', 184, 146, 13], E: ['camp', 64, 130, 9],
        F: ['fight', 105, 134, 12], G: ['side', 145, 130, 8.5], H: ['fight', 184, 100, 12], I: ['side', 24, 116, 8.5], J: ['fight', 64, 88, 12], K: ['key', 28, 56, 13],
        L: ['side', 105, 92, 8.5], M: ['fight', 146, 86, 12], N: ['fight', 184, 52, 12], O: ['side', 66, 30, 8.5], X: ['boss', 124, 38, 17], Q: ['secret', 186, 16, 6],
      },
      links: 'S-A A-B B-C C-D D-H H-N N-X A-E E-J J-K K-O O-X I~E I~K E~F F~G G~H F~L L~M M~H J~L M-X N?Q',
    },
  ],
  sanctum: [
    {
      name: 'Zisterne', w: 204, h: 208,
      nodes: {
        S: ['start', 102, 190, 10], A: ['fight', 102, 156, 11], C: ['fight', 102, 108, 15], B: ['fight', 58, 134, 11], D: ['key', 40, 90, 13], E: ['side', 24, 138, 8.5],
        F: ['fight', 146, 134, 11], G: ['key', 164, 90, 13], H: ['side', 180, 138, 8.5], I: ['camp', 26, 48, 8.5], J: ['side', 62, 56, 8.5], K: ['fight', 178, 46, 11],
        L: ['side', 142, 58, 8.5], X: ['boss', 102, 34, 17], Q: ['secret', 146, 20, 6],
      },
      links: 'S-A A-C A-B A-F B-D F-G C-D C-G C-X B~E E~D F~H H~G D~I I~J J~C G~K K~L L~C L?Q',
    },
    {
      name: 'Kaskade', w: 204, h: 204,
      nodes: {
        S: ['start', 22, 24, 10], A: ['fight', 58, 30, 11], B: ['side', 92, 20, 8.5], C: ['fight', 50, 68, 12], D: ['key', 92, 62, 13], E: ['side', 20, 100, 8.5],
        F: ['fight', 132, 38, 11], G: ['side', 170, 28, 8.5], H: ['key', 56, 114, 13], I: ['camp', 98, 104, 9], J: ['fight', 136, 82, 12], K: ['side', 178, 72, 8.5],
        L: ['fight', 92, 146, 12], M: ['side', 50, 160, 8.5], N: ['fight', 142, 122, 12], X: ['boss', 158, 166, 17], Q: ['secret', 98, 186, 6],
      },
      links: 'S-A A-C C-H A-D D-F D~I I~H F-J J-N N-X H-L L-X A~B B~D C~E E~H F~G G~K K~J H~M M~L I~N L?Q',
    },
    {
      // Der Damm läuft im Ring um das Becken, in dessen Mitte das Orakel wartet.
      name: 'Alter Damm', quest: true, w: 206, h: 206,
      nodes: {
        S: ['start', 24, 26, 10], A: ['fight', 64, 24, 11], B: ['side', 102, 20, 8.5], C: ['fight', 142, 28, 12], D: ['key', 180, 52, 13], E: ['side', 184, 94, 8.5],
        F: ['fight', 172, 134, 12], G: ['camp', 182, 178, 8.5], H: ['fight', 136, 170, 12], I: ['side', 98, 184, 8.5], J: ['key', 58, 168, 13], K: ['fight', 24, 136, 12],
        L: ['side', 20, 96, 8.5], M: ['fight', 48, 66, 12], N: ['fight', 66, 114, 12], X: ['boss', 118, 98, 17], Q: ['secret', 142, 62, 6],
      },
      links: 'S-A A-B B-C C-D D-E E-F F-H H-J J-K K-N N-X S-M M-N F-X A~M M~L L~K F~G G~H H~I I~J D?Q',
    },
  ],
  ashlands: [
    {
      name: 'Kraterrand', w: 206, h: 200,
      nodes: {
        S: ['start', 24, 176, 10], A: ['fight', 62, 170, 12], B: ['side', 97, 182, 8.5], C: ['key', 134, 168, 13], D: ['side', 174, 180, 8.5], E: ['fight', 174, 140, 12],
        F: ['fight', 184, 98, 12], G: ['fight', 172, 54, 12], H: ['camp', 182, 18, 8.5], I: ['fight', 134, 28, 12], J: ['side', 97, 16, 8.5], K: ['key', 62, 34, 13],
        L: ['side', 24, 22, 8.5], M: ['fight', 26, 66, 12], N: ['side', 20, 116, 8.5], X: ['boss', 102, 100, 17], Q: ['secret', 140, 132, 6],
      },
      links: 'S-A A-C C-E E-F F-G G-I I-K K-M M~N N~S A~B B~C C~D D~E G~H H~I I~J J~K K~L L~M G-X M-X E?Q',
    },
    {
      name: 'Glutader', w: 206, h: 204,
      nodes: {
        S: ['start', 182, 24, 10], A: ['fight', 146, 30, 12], B: ['side', 110, 18, 8.5], C: ['fight', 170, 68, 12], D: ['key', 126, 70, 13], E: ['fight', 82, 44, 12],
        F: ['side', 44, 22, 8.5], G: ['fight', 46, 66, 12], H: ['camp', 88, 92, 8.5], I: ['side', 188, 108, 8.5], J: ['fight', 152, 110, 12], K: ['key', 34, 110, 13],
        L: ['fight', 76, 132, 12], M: ['side', 122, 144, 8.5], N: ['side', 28, 152, 8.5], O: ['fight', 164, 154, 12], X: ['boss', 106, 182, 17], Q: ['secret', 52, 186, 6],
      },
      links: 'S-A S-C A-D C-D A~B B~E D-E E-G G-K K-L L-X E~F F~G D~H H~L C~I I~J J~D J-O O~M M-X K~N N~L N?Q',
    },
    {
      // Zwei Schleifen, die sich in der Mitte kreuzen: die Schmiedegassen im Osten, die Wohnhäuser im Westen
      name: 'Schmiedegassen', quest: true, w: 208, h: 196,
      nodes: {
        S: ['start', 104, 176, 10], A: ['fight', 66, 158, 12], B: ['fight', 142, 158, 12], C: ['side', 28, 150, 8.5], D: ['key', 36, 112, 13], E: ['fight', 78, 118, 12],
        F: ['side', 180, 152, 8.5], G: ['camp', 112, 124, 8.5], H: ['key', 172, 112, 13], I: ['fight', 134, 92, 12], J: ['fight', 92, 78, 12], K: ['side', 52, 74, 8.5],
        L: ['fight', 176, 66, 12], M: ['side', 184, 28, 8.5], N: ['fight', 142, 40, 12], O: ['side', 100, 36, 8.5], X: ['boss', 42, 30, 17], Q: ['secret', 14, 70, 6],
      },
      links: 'S-A S-B A-E D-E H-I B-I E-J I-J J-X H-L L-N O-X A~C C~D B~F F~H E~G G~I L~M M~N N~O J~K K~X D~K K?Q',
    },
  ],
  citadel: [
    {
      name: 'Doppelhelix', w: 204, h: 206,
      nodes: {
        S: ['start', 102, 190, 10], A: ['fight', 62, 168, 12], B: ['fight', 142, 168, 12], C: ['side', 22, 146, 8.5], D: ['key', 52, 120, 13], E: ['side', 102, 146, 8.5],
        F: ['key', 152, 120, 13], G: ['side', 182, 146, 8.5], H: ['camp', 102, 106, 9.5], I: ['fight', 34, 76, 12], J: ['fight', 170, 76, 12], M: ['fight', 102, 70, 12],
        N: ['side', 24, 34, 8.5], O: ['side', 180, 34, 8.5], X: ['boss', 102, 28, 17], Q: ['secret', 60, 22, 6],
      },
      links: 'S-A S-B A-D B-F D-I F-J I-M J-M M-X A~C C~D A~E E~B E~H D~H F~H H~M B~G G~F I~N J~O O~X N?Q',
    },
    {
      name: 'Das Auge', w: 214, h: 204,
      nodes: {
        S: ['start', 20, 102, 10], A: ['fight', 54, 82, 12], B: ['fight', 54, 122, 12], C: ['side', 38, 44, 8.5], D: ['fight', 92, 56, 12], E: ['fight', 92, 148, 12],
        F: ['side', 40, 160, 8.5], G: ['key', 136, 40, 13], H: ['key', 136, 164, 13], I: ['camp', 100, 102, 9.5], J: ['side', 180, 30, 8.5], K: ['side', 180, 174, 8.5],
        L: ['fight', 144, 102, 12], M: ['side', 98, 184, 8.5], N: ['side', 98, 20, 8.5], X: ['boss', 190, 102, 17], Q: ['secret', 196, 60, 6],
      },
      links: 'S-A S-B A-D B-E D-G E-H G-L H-L L-X A~I B~I I~L A~C C~D B~F F~E D~N N~G E~M M~H G~J H~K K~X J?Q',
    },
    {
      // Der Weg steigt schräg durch die Zitadelle; oben rechts der Nordturm, unten links die alten Kammern
      name: 'Nordturm', quest: true, w: 208, h: 204,
      nodes: {
        S: ['start', 184, 180, 10], A: ['fight', 146, 172, 12], B: ['side', 108, 184, 8.5], C: ['fight', 178, 136, 12], D: ['key', 134, 128, 13], E: ['fight', 90, 146, 12],
        F: ['side', 50, 172, 8.5], G: ['key', 44, 126, 13], H: ['camp', 92, 102, 9.5], I: ['fight', 176, 90, 12], J: ['side', 186, 48, 8.5], K: ['fight', 138, 74, 12],
        L: ['fight', 144, 28, 12], M: ['side', 104, 42, 8.5], N: ['fight', 60, 78, 12], O: ['side', 20, 84, 8.5], X: ['boss', 42, 30, 17], Q: ['secret', 98, 14, 6],
      },
      links: 'S-A S-C A-D C-D D-E E-G G-N D-H H-N N-X C-I I-K K-D K-L L-M M-X A~B B~E E~F F~G G~O O~N I~J J~L K~H M?Q',
    },
  ],
  morningland: [
    {
      // Zwei Flügel um den Mühlbach: im Westen Dunst und Felder, im Osten das Sommerhaus
      name: 'Bachtal', w: 210, h: 200, east: true,
      nodes: {
        S: ['start', 23, 102, 10], A: ['fight', 57, 76, 12], B: ['fight', 60, 132, 12], C: ['side', 28, 44, 8.5], D: ['fight', 92, 44, 12], E: ['side', 32, 170, 8.5],
        F: ['fight', 98, 158, 12], G: ['key', 136, 30, 13], H: ['key', 142, 172, 13], I: ['fight', 134, 98, 12], K: ['camp', 94, 102, 9], L: ['fight', 156, 66, 12],
        M: ['fight', 160, 136, 12], N: ['side', 180, 32, 8.5], O: ['side', 184, 170, 8.5], X: ['boss', 186, 100, 17], Q: ['secret', 62, 15, 6.5],
      },
      links: 'S-A S-B A-D B-F D-G F-H G-L H-M L-X M-X K-I I-X A~C C~D B~E E~F A~K B~K I~L I~M G~N N~L H~O O~M D?Q',
    },
    {
      // Terrassen: unten Höfe und Bleiche, oben Obstwiesen, Kapelle und die Gartentore
      name: 'Obsthang', w: 206, h: 206, east: true,
      nodes: {
        S: ['start', 24, 170, 10], A: ['fight', 58, 150, 12], B: ['side', 58, 188, 8.5], C: ['fight', 98, 174, 12], D: ['key', 142, 170, 13], E: ['side', 184, 174, 8.5],
        F: ['fight', 176, 132, 12], G: ['camp', 134, 126, 9], H: ['fight', 94, 128, 12], I: ['side', 54, 110, 8.5], J: ['key', 60, 68, 13], M: ['fight', 106, 86, 12],
        N: ['side', 24, 36, 8.5], O: ['fight', 100, 36, 12], P: ['side', 142, 22, 8.5], R: ['fight', 150, 84, 12], X: ['boss', 180, 50, 17], Q: ['secret', 20, 84, 6.5],
      },
      links: 'S-A A-C C-D D-F F-R R-X A-H H-M M-J J-O O-X M-R A~B B~C D~E E~F F~G G~H G~R A~I I~J J~N N~O O~P P~X I?Q',
    },
    {
      // Nur für Aufträge: von Norden hinunter in den Talgrund, durch die Dörfer und am Ententeich vorbei wieder hinauf zum Park
      name: 'Talgrund', w: 208, h: 206, east: true, quest: true,
      nodes: {
        S: ['start', 24, 28, 10], A: ['fight', 62, 40, 12], B: ['side', 28, 76, 8.5], C: ['fight', 66, 90, 12], D: ['side', 24, 122, 8.5], F: ['key', 62, 140, 13],
        G: ['side', 28, 180, 8.5], H: ['fight', 104, 124, 12], I: ['camp', 104, 164, 9], J: ['fight', 142, 178, 12], K: ['key', 178, 150, 13], L: ['fight', 146, 134, 12], O: ['side', 184, 186, 8.5],
        M: ['fight', 178, 104, 12], N: ['fight', 140, 88, 12], P: ['side', 104, 74, 8.5], X: ['boss', 172, 48, 17], Q: ['secret', 112, 22, 6.5],
      },
      links: 'S-A A-C C-F F-H H-L L-N N-X H-I I-J J-K K-M M-X S~B B~C C~D D~F F~G L~K J~O O~K C~P P~N P~H M~N A?Q',
    },
  ],
  undercity: [
    {
      // Zwei Kellerviertel, in der Mitte der Brunnenplatz, hinten die große Tür
      name: 'Kellerviertel', w: 206, h: 200,
      nodes: {
        S: ['start', 26, 172, 10], A: ['fight', 60, 158, 12], B: ['side', 34, 128, 8.5], C: ['fight', 96, 176, 12], D: ['key', 66, 112, 13], E: ['side', 134, 184, 8.5],
        F: ['fight', 132, 148, 12], G: ['camp', 100, 132, 9], H: ['key', 176, 136, 13], I: ['side', 184, 172, 8.5], J: ['fight', 36, 76, 12], K: ['side', 22, 40, 8.5],
        L: ['fight', 66, 42, 12], M: ['fight', 176, 92, 12], N: ['side', 188, 56, 8.5], O: ['fight', 118, 94, 12], X: ['boss', 134, 44, 17], Q: ['secret', 98, 18, 6.5],
      },
      links: 'S-A A-D D-J J-L L-X A-C C-F F-H H-M M-X A~B B~D C~E E~F F~G G~D G~O O-X H~I J~K K~L M~N O~L L?Q',
    },
    {
      // Ein langer Gang ringsum, dazwischen gegrabene Abkürzungen
      name: 'Ringgang', w: 210, h: 198,
      nodes: {
        S: ['start', 104, 180, 10], A: ['fight', 66, 164, 12], B: ['fight', 144, 164, 12], C: ['side', 30, 176, 8.5], D: ['key', 32, 126, 13], E: ['key', 180, 126, 13], F: ['side', 184, 172, 8.5],
        G: ['camp', 104, 136, 9.5], H: ['fight', 34, 80, 12], I: ['fight', 178, 80, 12], J: ['side', 24, 40, 8.5], K: ['side', 188, 40, 8.5], L: ['fight', 68, 46, 12], M: ['fight', 146, 40, 12],
        N: ['side', 72, 106, 8.5], O: ['side', 140, 104, 8.5], X: ['boss', 106, 64, 17], Q: ['secret', 106, 18, 6.5],
      },
      links: 'S-A S-B A-D B-E D-H E-I H-L I-M L-X M-X A~C C~D B~F F~E G~A G~B D~N N~G N~H E~O O~G O~I H~J J~L I~K K~M M?Q',
    },
  ],
  frostcrown: [
    {
      // Die Passstraße steigt in Kehren zur Burg; zwei Flügel, oben der Hof
      name: 'Kehren', w: 208, h: 204,
      nodes: {
        S: ['start', 24, 180, 10], A: ['fight', 62, 172, 12], B: ['side', 100, 185, 8.5], C: ['fight', 100, 154, 12], D: ['key', 143, 168, 13], E: ['side', 187, 172, 8.5],
        F: ['fight', 178, 130, 12], G: ['camp', 138, 122, 9], H: ['fight', 97, 109, 12], I: ['side', 58, 132, 8.5], J: ['key', 54, 92, 13], M: ['fight', 60, 47, 12],
        N: ['side', 21, 66, 8.5], O: ['fight', 164, 82, 12], P: ['side', 191, 49, 8.5], X: ['boss', 114, 46, 17], Q: ['secret', 164, 19, 6.5],
      },
      links: 'S-A A-C C-D D-F F-O O-X C-H H-J J-M M-X A~B B~D D~E E~F A~I I~J G~F G~H G~O J~N N~M O~P P?Q',
    },
    {
      // Am Torzwinger teilt sich der Weg: außen um die Mauer oder durch den alten Burghof
      name: 'Zwinger', w: 210, h: 200,
      nodes: {
        S: ['start', 24, 172, 10], A: ['fight', 60, 154, 12], C: ['fight', 98, 172, 12], D: ['key', 50, 110, 13], E: ['side', 133, 187, 8.5], F: ['fight', 141, 152, 12],
        G: ['key', 184, 150, 13], H: ['fight', 32, 68, 12], I: ['side', 24, 28, 8.5], J: ['fight', 70, 38, 12], K: ['camp', 97, 129, 9], L: ['side', 98, 84, 9.5],
        M: ['side', 142, 107, 8.5], N: ['fight', 186, 105, 12], O: ['fight', 114, 40, 12], R: ['side', 144, 14, 8], X: ['boss', 172, 54, 17], Q: ['secret', 172, 188, 6.5],
      },
      links: 'S-A A-C C-F F-G G-N N-X A-D D-H H-J J-O O-X D-L L-O A~K C~K K~L L~M F~M M~N C~E E~F H~I I~J O~R R~X E?Q',
    },
    {
      // Nur für Aufträge: vom Tal her unter dem Gletscher entlang. Links der lange Weg durch den Wald, rechts der kurze über den Felsen
      name: 'Talseite', w: 208, h: 208, quest: true,
      nodes: {
        S: ['start', 182, 184, 10], A: ['fight', 142, 172, 12], C: ['fight', 98, 182, 12], D: ['key', 50, 168, 13], F: ['fight', 32, 122, 12], G: ['camp', 76, 132, 9], H: ['fight', 118, 132, 12], I: ['side', 160, 134, 8.5],
        J: ['key', 180, 94, 13], K: ['side', 24, 78, 8.5], M: ['fight', 66, 86, 12], N: ['side', 112, 92, 8.5], O: ['fight', 158, 50, 12], L: ['fight', 62, 40, 12], P: ['side', 24, 28, 8.5], X: ['boss', 110, 36, 17], Q: ['secret', 186, 20, 6.5],
      },
      links: 'S-A A-C C-D D-F F-M M-L L-X A-H H-J J-O O-X C~G G~F G~H H~I I~J S~I F~K K~M M~N N~O N~H L~P O?Q',
    },
  ],
  lightsands: [
    {
      // Von vorn auf den Turm zu: Die Straße teilt sich am Hain, ein Flügel zieht links durch die Dünen, einer rechts durch die Stadt. `fixed` hält den Turm hinten im Bild.
      name: 'Karawanenstraße', w: 208, h: 206, fixed: true,
      nodes: {
        S: ['start', 186, 184, 10], A: ['fight', 148, 184, 12], B: ['side', 188, 142, 8.5], C: ['fight', 104, 172, 12], D: ['key', 60, 182, 13], E: ['side', 22, 164, 8.5],
        F: ['fight', 50, 134, 12], G: ['camp', 96, 128, 9], H: ['fight', 146, 138, 12], I: ['key', 182, 100, 13], J: ['fight', 160, 56, 12], L: ['side', 84, 90, 8.5],
        M: ['fight', 38, 92, 12], N: ['fight', 110, 48, 12], O: ['side', 190, 28, 8.5], P: ['side', 130, 94, 8.5], X: ['boss', 46, 46, 17], Q: ['secret', 134, 18, 6.5],
      },
      links: 'S-A A-C C-D D-F F-M M-X A-H H-I I-J J-N N-X C~G G~F G~H S~B B~I D~E E~F G~L L~N L~M H~P P~J J~O N?Q',
    },
    {
      // Der Turm ist vom Start aus ganz nah, aber der Weg führt in weitem Bogen um ihn herum
      name: 'Der weite Bogen', w: 206, h: 210, fixed: true,
      nodes: {
        S: ['start', 188, 26, 10], A: ['fight', 146, 34, 12], B: ['side', 106, 24, 8.5], C: ['fight', 184, 72, 12], D: ['key', 142, 86, 13], E: ['side', 190, 112, 8.5],
        F: ['fight', 168, 142, 12], G: ['side', 186, 184, 8.5], H: ['fight', 128, 164, 12], I: ['camp', 112, 122, 9], J: ['key', 84, 188, 13], K: ['side', 38, 192, 8.5],
        L: ['fight', 40, 152, 12], M: ['fight', 74, 110, 12], N: ['fight', 30, 106, 12], O: ['side', 96, 72, 8.5], X: ['boss', 46, 48, 17], Q: ['secret', 144, 194, 6.5],
      },
      links: 'S-A S-C A-D C-D D-F F-H H-J J-L L-N N-X M-X L-M A~B B~O O~M D~I I~M I~H C~E E~F F~G G~H J~K K~L H?Q',
    },
  ],
  skychain: [
    {
      // Ein Ring: zwei Rastplätze (S, R), dazwischen je vier Glieder und ein Amboss. Die Reihenfolge der Räume ist der Weg (data/chain, RING).
      name: 'Windung', w: 216, h: 188, end: 'L',
      nodes: {
        S: ['start', 22, 94, 10], A: ['fight', 34, 58, 12.5], B: ['fight', 65, 32, 12.5], C: ['fight', 108, 22, 12.5], D: ['fight', 151, 32, 12.5], K: ['key', 182, 58, 13.5],
        R: ['camp', 194, 94, 10], E: ['fight', 182, 130, 12.5], F: ['fight', 151, 156, 12.5], G: ['fight', 108, 166, 12.5], H: ['fight', 65, 156, 12.5], L: ['key', 34, 130, 13.5],
      },
      links: 'S-A A-B B-C C-D D-K K-R R-E E-F F-G G-H H-L L-S',
    },
  ],
};
