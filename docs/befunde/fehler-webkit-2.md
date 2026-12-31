# Fehlersuche in WebKit, zweiter Durchgang (Paket Q2)

@OFFEN@

Grundlage: `fehler-webkit.md`. Geprüft in WebKitGTK 2.52.6 und Chromium, iPhone 15 Pro quer (852 × 393, sicherer Bereich 59/59/21) und PC (1440 × 900). **Auf einem echten iPhone oder Mac ist nichts geprüft.**

## Bekannte Punkte

| Nr. | Punkt | Ursache | Behebung | Nachweis |
|---|---|---|---|---|
| 1 | Land der Übersichtskarte erst nach 50 bis 80 Bildern | Zwischen den Strichen wurde ein Punkt des Blatts abgegriffen, damit Chromium in Häppchen zeichnet. WebKit kopiert dafür jedes Mal das ganze Blatt | P6 hatte das Abgreifen in Safari schon abgestellt, der alte Befund war davor gemessen. Neu ist nur der Test, damit es so bleibt | `KERN=webkit node e2e/webkit-karte.mjs`: mit Abgreifen 59 Bilder, heute 9 (Chromium 10). `tests/ui.mapsheet.test.ts` scheitert, wenn das Abgreifen zurückkehrt |
| 2 | Legendäre Rahmen in Safari als zwei Haarlinien | `double` unter 3 px: Chromium zeichnet eine volle Linie, WebKit teilt | Voller Rahmen in beiden Kernen (`bag.css`) | `node e2e/webkit-rahmen.mjs` bei 1, 2 und 3 Bildpunkten je Punkt; `tests/ui.base.test.ts` verlangt für jede Doppellinie genau 3 px |
| 3 | Neu dabei gefunden: Tastenkappen in den Einstellungen, an einfachen Bildschirmen in Safari unten ein dicker Balken | `double` mit 4 px geht dort nicht auf | 3 px (`settings.css`) | dieselben |
