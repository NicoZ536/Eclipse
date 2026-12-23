# Prüfung L: Fassung 32 im echten Browser

Geprüft auf 3487633, ab 16:30 UTC auf 25f72d9 samt den Korrekturen dieses Zweigs. Softwaregrafik, also keine Aussage zur Bildrate auf dem iPhone.

## Vor der Veröffentlichung beheben
**Die erste Einstellung eines Films kann leer sein: nur Himmel, kein Boden, keine Figuren.** `src/render/film/film.ts`, daher nur gemeldet.
- Nachstellen: „Neues Spiel“, gleich „Erstellen“ (ohne zu warten). Einstellung 1a zeigt gut sechs Sekunden nur Himmel. Bei der „Laterne“ ebenso die ersten vier Sekunden, wenn ihr Vorbau noch läuft.
- Ursache: `build()` übersetzt den Schauplatz über mehrere Bilder. Dazwischen ruft `update()` schon `show()` auf, das den Schauplatz einblendet und sich den Schnitt merkt. Danach setzt `build()` ihn wieder auf unsichtbar, und bis zum nächsten Schnitt blendet ihn niemand mehr ein.
- Vorschlag, in einer Wegwerfkopie an beiden Filmen geprüft: nach `yield* this.compile();` statt `set.group.visible = false;`
  `if (!this.cut || this.sets.get(this.cut.set) !== set) set.group.visible = false;`

![Kette vorher, nachher; Laterne vorher, nachher](pruefung-l-leeres-bild.jpg)
