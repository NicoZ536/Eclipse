# Optimierung L1: Bildaufbau

Zweig `claude/opt-bild`. Ausgangsstand für alle Vergleiche: `d013a777` (Fassung 80 samt Nachträgen).

## Messwerkzeug für alle Bereiche: `e2e/bildlast.mjs`

```
node e2e/bildlast.mjs auf /tmp/vorher                      # neun Szenen, iPhone quer auf Mittel: Bild (.png) und Zahlen (.json)
node e2e/bildlast.mjs auf /tmp/nachher                     # nach der Änderung
node e2e/bildlast.mjs gegen /tmp/vorher /tmp/nachher       # Bildpunkt für Bildpunkt und Zahl für Zahl; Differenzbilder in /tmp/nachher/unterschied
node e2e/bildlast.mjs zeig /tmp/nachher gefecht            # Durchgänge, Hochladen und Programme einer Szene
```

- Szenen (`--szenen`): `hub` (Zuflucht), `woods`, `gefecht` (vier Helden, 22 Gegner), `boss:woods`, `boss:valtheris`, `boss:sanctum`, `boss:ashlands`, `boss:citadel` (jedes andere Gebiet geht auch), `film` („Die Laterne“).
- Geräte: `--geraet iphone` (852x393, Dichte 3, als iPhone 15 Pro erkannt) oder `pc` (1920x1080); `--q medium|high`; `--alle` nimmt beide Geräte in beiden Stufen. Für die Abnahme `--alle`, unterwegs genügt der Standard.
- Anderer Stand: `git worktree add ../alt <stand> && ln -s $PWD/node_modules ../alt/node_modules`, dann `--baum ../alt`.
- Nur Zahlen: `--nur zahl`. Quelltexte der benutzten Shader: `--shader`.
- Dauer: rund dreieinhalb Minuten für alle neun Szenen, eine Szene unter einer Minute. Höchstens zwei Läufe zugleich.
- Wiederholbar: Zwei Läufe desselben Standes waren in allen neun Szenen bildgleich, und alle Zahlen stimmten überein.
- Gezählt wird Arbeit, keine Zeit. „Laden“ und „speichern“ sind gerechnet, wie ein kachelnder Grafikchip arbeitet: Was zu Beginn eines Durchgangs nicht gelöscht ist, wird geladen, was danach nicht verworfen ist, gespeichert.
- Spalte `mittenImDurchgang` beim Hochladen: Dieser Puffer geht erst hinüber, während schon gezeichnet wird. Das kann den Durchgang unterbrechen. Vorher hochladen, siehe `src/render/core/uploads.ts`.
