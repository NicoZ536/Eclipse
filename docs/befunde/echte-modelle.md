# Figurentests gegen die echten Modelle

Bis zum 28.12. bauten 37 Testdateien die Figuren ohne `tests/modelle.dateien` und prüften damit die alten Baupläne statt der Modelle im Spiel. 24 Dateien sind umgestellt und bestehen. Die folgenden Prüfungen scheitern an den echten Modellen; die Ursache gehört in Modell, Bewegung oder Zeitpunkt behoben, danach bekommt die Datei `import './modelle.dateien'`.

- tests/figures.build.test.ts > Bau in Schritten > lost: Schritt für Schritt wie am Stück
- tests/figures.build.test.ts > Bau in Schritten > thorn_beast: Schritt für Schritt wie am Stück
  AssertionError: expected 15 to be greater than 40
- tests/figures.captains.a.test.ts > Hauptleute A > sechs Hauptleute, Hund und zwei Dinge; Budget, Auftritt und Wandlung
  AssertionError: war_hound: expected 6962 to be less than 6000
- tests/figures.captains.a.test.ts > Hauptleute A > bei jedem Treffer ist die Waffe vor der Figur
  AssertionError: im_sweep +0.05 seitlich: expected 1.7201979703733299 to be less than 1.5930140806292838
- tests/figures.clothbody.test.ts > Stoff springt nicht > arcanist
  AssertionError: Unruhe im Liegen: expected 0.033340573080709354 to be less than 0.015
- tests/figures.frostfoes.test.ts > Gegner der Frostkrone > rime_walker bleibt in seinen Grenzen
  AssertionError: expected 5732 to be less than or equal to 4500
- tests/figures.frostfoes.test.ts > Gegner der Frostkrone > verschwindet beim Eingraben und bricht von unten hervor
  AssertionError: expected 0.5840460049525739 to be greater than 0.6
- tests/figures.light.test.ts > Figuren der Wüste > trifft im Bild der Auslösung nach vorn
  AssertionError: dw_staff reicht vor: expected 1.452232771872094 to be greater than 1.5
- tests/figures.lod.test.ts > Vereinfachte Figurennetze > Gesichter behalten Brauen und Lippen, Nahtpunkte ihren Knochen
  AssertionError: npc_veyra: Kopfpunkte ohne Entsprechung gleicher Farbe: expected 1 to be +0 // Object.is equality
- tests/figures.morning.test.ts > Land im Morgen > hält die Grenzen für Dreiecke, Ketten und Knochen ein
  AssertionError: veil_walker: expected 6276 to be less than or equal to 4500
- tests/figures.morning.test.ts > Land im Morgen > trifft im Bild der Auslösung nach vorn
  AssertionError: scarecrow/slam: expected 0.8005049006676075 to be greater than 0.9
- tests/figures.morning.test.ts > Tuch, Laden und Falter > die Vogelscheuche hängt still am Kreuz, bis sie jemanden sieht
  AssertionError: expected 1.2078464594747922 to be greater than 1.5
- tests/figures.morning.test.ts > Mechthild und Albrecht > Albrecht wandelt sich sichtbar in drei Phasen
  AssertionError: expected 2.0228267750046856 to be greater than 2.0529274943532028
- tests/figures.motion.test.ts > Bewegung > Umkehr aus dem Lauf: Hüfte und Brust verdrehen sich nicht in einem Bild und springen nicht zur Seite
  AssertionError: soulcaller Kehrtwende bei 120: expected 20.314972158263778 to be less than 20
- tests/figures.motion.test.ts > Bewegung > Rolle, Kehrtwende und Drehen auf der Stelle: kein Fuß gleitet
  AssertionError: shade Rolle: expected 31.73371500163706 to be less than 24
- tests/figures.motion.test.ts > Bewegung > auch Arkanist, Hexe und Schattling setzen sauber auf, kein Bein schlägt um
  AssertionError: Schattling läuft: expected 98.27686504209422 to be less than 75
- tests/figures.motion.test.ts > Bewegung > Bossangriffe: keine Hand, keine Waffe und kein Glied springt von Bild zu Bild
  AssertionError: hs_kick Fassung 0: backLM bei -0.01 s: expected 763.1285482147058 to be less than 160
- tests/figures.seabosses.test.ts > Bosse des Nebelmeers > trifft im Bild der Auslösung nach vorn
  AssertionError: fr_drop Höhe: expected 0.822305360930473 to be less than 0.63
- tests/figures.seabosses.test.ts > Bosse des Nebelmeers > net_master sinkt im Taumeln und im Tod zusammen und bleibt über dem Boden
  AssertionError: expected 1.4325095367775424 to be less than 1.3865669622272638
- tests/figures.seabosses.test.ts > Bewohner der Inseln > swantje: die Kennung findet die Figur, Umfang wie die übrigen Bewohner
  AssertionError: expected 12607 to be less than 9485
- tests/figures.stages.test.ts > Dreiecke der Stufen > soulcaller: in der Spielansicht nicht mehr als früher, jede Stufe leichter als die vorige
  AssertionError: expected 7805 to be less than 7720
- tests/figures.wardens.b.test.ts > Wärter (Heiligtum, Aschelande) > bricht im eigenen Loch bis zur Brust ein, sonst nicht
  AssertionError: expected 0.4491859072128221 to be less than 0.4
- tests/meta.arsenal.test.ts > Aussehen am Helden > volle Familien und Waffen halten die Dreieckszahl ein (Teil 0)
  AssertionError: leaf: expected 8988 to be less than 7720
- tests/meta.arsenal.test.ts > Aussehen am Helden > volle Familien und Waffen halten die Dreieckszahl ein (Teil 1)
  AssertionError: stag: expected 8512 to be less than 7733
- tests/meta.arsenal.test.ts > Aussehen am Helden > volle Familien und Waffen halten die Dreieckszahl ein (Teil 2)
  AssertionError: fernwitch: expected 7769 to be less than 7590
- tests/world.hub.anvil.test.ts > Brannocs Amboss in der Zuflucht > bei der Arbeit trifft jeder Schlag das Stück flach und zum Klang
  AssertionError: mitten auf die Bahn: expected 0.19759793256296052 to be less than 0.1
- tests/world.hub.anvil.test.ts > Brannocs Amboss in der Zuflucht > erste Ruhegeste trifft jeder Schlag das Stück flach und zum Klang
  AssertionError: Bahn liegt flach auf: expected 0.9240972306531519 to be greater than 0.95
- tests/world.hub.anvil.test.ts > Brannocs Amboss in der Zuflucht > beim Klopfen trifft jeder Schlag das Stück flach und zum Klang
  AssertionError: mitten auf die Bahn: expected 0.18211318602355245 to be less than 0.1
