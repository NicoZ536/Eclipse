# Nebenhände aus dem 3D-Generator

Stand: 28.12.2026. 91 von 103 Nebenhänden haben ein Modell, 12 zeigen weiter den Bauplan. Satzdateien: `tools/modelle/saetze/set_ne_*.json`.

## Ersatzsätze: erzeugt und exportiert, noch nicht angesehen

| Datei | Export-Auftrag | Belegung von links nach rechts |
|---|---|---|
| `set_ne_j_2.glb` | `01a2bc91-f4f6-7ac0-ae37-2b8c159b582a` | `o_shroud_leaf`, `o_shroud_torn`, `o_shroud_scales`, `o_shroud_raven` |
| `set_ne_x_1.glb` | `01a2bc95-da4d-7b75-9f63-16f5a267be7d` | `o_tool_grapple`, `o_warhorn_ice`, `o_banner_caravan`, `o_poison_oil`, `o_bell_sleigh` |
| `set_ne_y_1.glb` | `01a2bc98-e2da-7e81-80c1-39f714a25f33` | `o_shield_barkface`, `o_shield_corona`, `o_shroud_net`, `o_urn_ash` |

`o_shield_corona` hat schon ein Modell; der neue Versuch zählt nur, wenn der Strahlenkranz besser zu erkennen ist.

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
| `o_shroud_leaf`, `torn`, `scales`, `raven` | vorn bis zum Kragen geschlitzt, wirken wie Hosen |
| `o_shroud_net` | das feine Netz braucht über 5.000 Dreiecke in jeder Stufe |
| `o_shield_barkface` | der Baum hebt sich in der Textur nicht vom Holz ab |
| `o_warhorn_ice` | als Wesen mit Gesicht geraten |
| `o_banner_caravan` | Wimpel zu klein |
| `o_poison_oil` | ein Krug mit dem Joch verwachsen, sieht aus wie eine Keule |
| `o_tool_grapple` | Karabiner statt Haken |
| `o_bell_sleigh` | Schellen und Riemen verschmelzen, wirkt wie ein Stiefel |
| `o_urn_ash` | mit der Nachbarurne verwachsen, der Schnitt geht durch den Bauch |
| sieben Bücher aus `set_bu_d_1`, `set_bu_e_1` | im Gepäck ohne Schrift und eigenen Umriss, Bauplan klar besser lesbar |

## Geprüft

- Zeichen im Gepäck: alle Stücke. Am Helden: fast alle. Im Lauf und von hinten: eine Auswahl, nicht jedes Stück von vier Seiten.
- Bodenform: alle Netze in einer Prüfansicht. Im laufenden Spiel erschien nur das Ersatzstück der Art; ob die eigenen Formen dort erscheinen, ist offen.
- `tsc` sowie `tests/modelle`, `tests/figures.sitz`, `tests/items`, `tests/laden.test.ts` ohne Fehler, mit frisch erzeugter Tabelle und Umrissen.

## Erfahrungen

- `window`, `drop`, `stretch` und `squash` verschieben die Texturfarben: danach `tones` neu zuordnen.
- Umhänge in der Tiefe stauchen (`stretch` rund 0,4), sonst stehen sie wie eine zweite Figur hinter dem Helden.
- Zu lange Bücher lassen sich an beiden Enden stauchen (`squash` mit `above` und `below`); so bleiben Schnitt und Deckel geschlossen.
