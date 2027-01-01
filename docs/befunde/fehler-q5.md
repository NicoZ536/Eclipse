@OFFEN@
# Fehlersuche: das ganze Spiel noch einmal durchgespielt (Paket Q5)

Zweig `claude/fehler-q5`, Grundlage Fassung 95. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| 1 | Jeder Bosskampf, allein ohne stehenden Begleiter oder wenn die ganze Gruppe zugleich fällt | **Fiel der letzte Held im selben Schritt wie der Boss, galt der gewonnene Kampf als Niederlage** | Die Niederlage wurde vor der Regie geprüft, der Sieg erst danach erkannt | Erst die Regie, dann die Frage, ob noch jemand steht (`updateDefeat`). Der Sieg richtet die Gefallenen wie vorgesehen auf; gilt ebenso für Auftragsende und Türen | `tests/world.lastblow.test.ts`, scheiterte vorher |
| 2 | Heiligtum, „sanctum_altars“, allein | **Programmfehler, wenn der Held am Boden lag, während sein Begleiter das letzte Siegel brach** | Der Höhepunkt suchte einen stehenden Helden und fand keinen | Jeder Höhepunkt wartet, bis wieder jemand steht (`quests/moments.ts`) | `tests/quests.downed.test.ts`, scheiterte vorher |
| 3 | Nach Sieg und Portal, in den drei Sekunden bis zur Abrechnung | Der Held konnte noch getroffen werden und umfallen; das zählte als Sturz, und durch den Gang ging es mit 40 % Leben weiter | Gegner kämpften weiter, Schaden galt weiter | Nach dem Sieg nehmen Helden keinen Schaden mehr (`damage.ts`) | `tests/world.lastblow.test.ts`, vorher nachgestellt |
| 4 | Bossansage am oberen Rand (Telefon und PC) | Beim Ausblenden lag die Tafel kurz auf Bossleiste, Zuständen und Ortstitel | Sie blendete erst aus, als die Leiste schon kam | Sie ist fort, bevor die Leiste erscheint (`INTRO_FADE`) | `tests/ui.intro.test.ts` |
| 5 | Volles Gepäck | Die Warnung „Dein Gepäck ist übervoll“ blieb aus, wenn zwei Funde zugleich über die Grenze führten oder es schon vorher darüber war | Verglichen wurde auf genau ein Stück zu viel | Einmal je Lauf, sobald die Grenze überschritten ist (`BagWatch`) | `tests/ui.bagwatch.test.ts` |
