# Nebenhände aus dem 3D-Generator

> Überholt, was die Auswahl angeht: Welche Stücke ihr Modell behalten, steht in [items-rest.md](items-rest.md).

Stand: 28.12.2026, nach den Ersatzsätzen. 94 von 103 Nebenhänden haben ein Modell, 9 zeigen weiter den Bauplan. Satzdateien: `tools/modelle/saetze/set_ne_*.json`.

**Beim Zusammenführen:** `buckler` (`o_shield_`), `tide` (`o_codex_`) und `conch` (`o_warhorn_`) von Hand aus `FAMILIES` in `table.ts` streichen, erst danach `gegenstand.mjs tabelle` und `umrisse.mjs`. Ihre Modelldateien gibt es nicht mehr, und `tabelle` streicht nichts von selbst.

## Ersatzsätze

| Datei | Export-Auftrag | Übernommen | Nicht übernommen |
|---|---|---|---|
| `set_ne_j_2.glb` | `01a2bc91-f4f6-7ac0-ae37-2b8c159b582a` | `o_shroud_torn`, `o_shroud_raven` | `o_shroud_leaf`, `o_shroud_scales` |
| `set_ne_x_1.glb` | `01a2bc95-da4d-7b75-9f63-16f5a267be7d` | `o_tool_grapple`, `o_warhorn_ice` | `o_banner_caravan`, `o_poison_oil`, `o_bell_sleigh` |
| `set_ne_y_1.glb` | `01a2bc98-e2da-7e81-80c1-39f714a25f33` | `o_shield_corona` (jetzt mit Strahlen), `o_shroud_net`, `o_urn_ash` | `o_shield_barkface` |

## Credit-Buch

Gerechnet nach der Vorgabe 40 je Satz (HD v3.5 mit 2K-Textur), nicht am Konto gemessen. Rahmen: 200.

| Satz | Erzeugungsauftrag | Credits | Summe |
|---|---|---|---|
| `set_ne_j_2` | `01a2bc8d-79be-7714-b301-218626c6cb65` | 40 | 40 |
| `set_ne_x_1` | `01a2bc94-6666-7e32-98b4-cacf5ccbc322` | 40 | 80 |
| `set_ne_y_1` | `01a2bc97-81e4-733d-a447-95fe5d8d8bfe` | 40 | 120 |

Frei: 80. Jeder Satz wurde einmal erzeugt; Kosten für die drei Ausgaben als GLB sind nicht geprüft.

## Beim Bauplan geblieben

| Stück | Grund |
|---|---|
| `o_shroud_leaf`, `o_shroud_scales` | Laub und Schuppen heben sich nicht ab, im Zeichen bleibt eine glatte Fläche |
| `o_shield_barkface` | erst Baum in der Holzfarbe, im zweiten Versuch sieht er aus wie ein Besen |
| `o_shield_buckler` | unten spitz und eiförmig, Strecken macht ihn nicht rund |
| `o_warhorn_conch` | wirkt im Zeichen wie ein Schädel, auch mit dunkleren Rippen |
| `o_banner_caravan` | Wimpel schmal und ineinander, die Laterne fehlt |
| `o_poison_oil`, `o_bell_sleigh` | in beiden Versuchen mit dem Nachbarn verwachsen |
| `o_codex_tide` | Farben jetzt sauber, die Welle bleibt ein Fleck |
| sieben Bücher aus `set_bu_d_1`, `set_bu_e_1` | im Gepäck ohne Schrift und eigenen Umriss, Bauplan klar besser lesbar |

Nachgebessert: `o_relic_dome` mit Kupferdach und Kupfersockel, damit sich Kuppel, Gehäuse und Fuß trennen.

## Geprüft

- Zeichen im Gepäck: alle Stücke. Am Helden: fast alle. Im Lauf und von hinten: eine Auswahl, nicht jedes Stück von vier Seiten.
- Bodenform: alle Netze des ersten Durchgangs in einer Prüfansicht. Im laufenden Spiel erscheinen die eigenen Formen, geprüft in Valtheris (Wächter) und im Wald (Seelenrufer). Zuerst liegt das Ersatzstück der Art: Das Spiel baut die Stücke der eigenen Klasse nacheinander, etwa eines je Bild (91 in Valtheris), im langsamen Prüfbrowser rund 30 s, bei 60 Bildern je Sekunde rechnerisch 1,5 s. Stücke fremder Klassen zeigen immer das Ersatzstück.
- `tsc` sowie `tests/modelle`, `tests/figures.sitz`, `tests/items`, `tests/laden.test.ts` ohne Fehler, mit frisch erzeugter Tabelle und Umrissen.

## Erfahrungen

- `window`, `drop`, `stretch` und `squash` verschieben die Texturfarben: danach `tones` neu zuordnen.
- Umhänge in der Tiefe stauchen (`stretch` rund 0,4), sonst stehen sie wie eine zweite Figur hinter dem Helden.
- Zu lange Bücher lassen sich an beiden Enden stauchen (`squash` mit `above` und `below`); so bleiben Schnitt und Deckel geschlossen.
