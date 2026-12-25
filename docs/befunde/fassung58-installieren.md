# Fassung 58: Eclipse als App einrichten

Stand der Quellen: 25.12.2026. Zweig `claude/eclipse-z1-installieren`. Bilder: `fassung58-installieren.jpg`.

## Was gebaut wurde
- **Fenster beim Öffnen.** Bei jedem Öffnen des Spiels einmal, auf dem ruhigen Titelbild, auch bei neuen Spielern. Mit Kästchen „Nicht mehr anzeigen“ und „Alles klar“. Erst kommen die Patchnotes, dann dieses Fenster. Es kommt nie über Film, Mission, Anmeldung, laufender Aktualisierung oder einem anderen Fenster, und nicht, wenn das Spiel schon als App gestartet ist. Wer sofort losspielt, bekommt es nicht nachträglich nach der Mission.
- **Erkennung** von Gerät und Browser als reine Funktion (`detect` in `src/app/install.ts`), auch iPads, die sich als Mac ausgeben, und Ansichten in Instagram, Facebook, TikTok, WhatsApp und anderen.
- **Anleitung** in drei Schritten mit gezeichneten Symbolen je Kombination, dazu „Stand kopieren“ oder „Adresse kopieren“, wo man es braucht.
- **Knopf „Installieren“**, sobald der Browser seinen Dialog anbietet. `index.html` fängt das Ereignis auf, bevor das Programm geladen ist.
- **Einstellungen → „Als App“**: dieselbe Anleitung für das eigene Gerät, Auswahl anderer Geräte und Browser, Schalter für das Fenster. Läuft das Spiel schon als App, steht dort, dass alles eingerichtet ist. In der App vom Home-Bildschirm (iPhone, iPad) und aus dem Dock (Safari am Mac) fehlt der Schalter: Sie hat einen eigenen Speicher, er träfe den Browser nicht.
- **Alter Hinweis `tip_install`** auf dem Titel ist ersetzt. Die Warnung vor dem eigenen Speicher steht jetzt im Fenster und in den Einstellungen.

### Entscheidungen
- Das Kästchen liegt unter `rd-install-hide` im Browserspeicher, nicht in `settings`: Die Einstellungen wandern mit dem Konto auf andere Geräte. Ist der Speicher gesperrt, gilt die Wahl bis zum Schließen.
- Lädt sich das Spiel für eine neue Fassung selbst neu, zählt das nicht als neues Öffnen. Ein Neuladen von Hand zählt als Öffnen.
- **Kein Service Worker.** Im echten Chromium 159 kam `beforeinstallprompt` ohne einen, unter `/Eclipse/`, mit unverändertem Manifest und ohne gemeldete Hindernisse. Die Selbstaktualisierung bleibt damit unberührt.
- Vollbild nach F11 gilt am Computer nicht mehr als „App“. Das betrifft auch den Menüpunkt „Spielstand laden“, dessen Unterzeile jetzt „Kopierten Stand einfügen“ heißt, weil der Weg nicht mehr nur über Safari führt.
- Die Einstellungen haben zehn Reiter; hochkant stehen sie auf dem Telefon in zwei Zeilen zu fünft.

## Gerät und Browser → Anleitung

**Wie belegt?** Die Hilfeseiten selbst waren aus der Arbeitsumgebung nicht abrufbar (Netzregeln). Grundlage sind Auszüge und Zusammenfassungen der Websuche aus diesen Seiten, für Chrome am Computer zusätzlich die deutschen Texte des hier installierten Chromium 159.
- **A** = offizielle Hilfeseite, deutscher Wortlaut · **B** = offizielle Hilfeseite, Weg belegt, deutscher Wortlaut aus deutschen Ratgebern oder übertragen · **C** = nur Ratgeber oder Foren · **D** = keine Quelle, allgemeine Anleitung mit Ausweg

| Gerät | Browser | Weg | Beleg |
|---|---|---|---|
| iPhone, ab iOS 26 | Safari | Drei Punkte → Teilen → „Mehr anzeigen“ → „Zum Home-Bildschirm“ → „Als Web-App öffnen“ → „Hinzufügen“; steht „Teilen“ schon in der Leiste, gleich dort | B [1], deutsch [2] |
| iPhone, bis iOS 18 | Safari | Teilen-Symbol unten → „Zum Home-Bildschirm“ → „Hinzufügen“ | B [1], deutsch [2] |
| iPad | Safari | Teilen-Symbol oben → „Mehr anzeigen“ → „Zum Home-Bildschirm“ → „Hinzufügen“ | B [3] |
| iPhone, iPad | Chrome | Teilen-Symbol rechts in der Adressleiste → „Zum Home-Bildschirm“ (Google schreibt „Zum Startbildschirm hinzufügen“, beides steht da) → „Hinzufügen“ | A [4] |
| iPhone, iPad | Firefox | Teilen-Symbol in der Adressleiste → „Zum Home-Bildschirm“ → „Hinzufügen“ | B [5] (älterer Artikel) |
| iPhone, iPad | Edge, Opera, Brave, andere | Menü → „Teilen“ → „Zum Home-Bildschirm“; sonst Safari | D; dass andere Browser es seit iOS 16.4 dürfen: [6] |
| Android | Chrome | Drei Punkte → „Installieren und Verknüpfung erstellen“ (sonst „Zum Startbildschirm hinzufügen“) → „Installieren“ | A [7] |
| Android | Samsung Internet | Drei Striche unten rechts → „Seite hinzufügen zu“ → „Startbildschirm“ → „Hinzufügen“; oder „Installieren“ | Lage des Menüs A [8], Einträge C [9] |
| Android | Edge | Drei Striche → „Zum Smartphone hinzufügen“ (je nach Fassung anders) | C [10] |
| Android | Firefox | Drei Punkte → „Installieren“ oder „Zum Startbildschirm hinzufügen“ → „Hinzufügen“ | A [11] (älterer Artikel) |
| Android | Opera | Drei Punkte → „Hinzufügen zu“ → „Startbildschirm“ | C [12] |
| Android | Brave | Drei Punkte → „Zum Startbildschirm hinzufügen“ oder „App installieren“ | C [13] |
| Windows, Mac, Linux, Chromebook | Chrome | Symbol in der Adressleiste, sonst Drei Punkte → „Streamen, speichern und teilen“ → „… installieren“ | A [14] und Texte in Chromium 159 |
| Windows, Mac, Linux | Edge | Symbol in der Adressleiste, sonst „Weitere Tools“ → „Apps“ → „Diese Website als App installieren“ | A [15] |
| Windows, Mac, Linux | Brave | Symbol in der Adressleiste, sonst Eintrag „… installieren“ im Menü | D (Chromium-Unterbau) |
| Windows | Firefox ab 143 | Web-Apps-Symbol in der Adressleiste → Taskleiste und Startmenü; nicht in privaten Fenstern, aus dem Microsoft Store ab 150 | A [16] |
| Windows bis 142, Mac, Linux | Firefox | Kann keine Apps. Schloss aus der Adressleiste auf den Desktop ziehen; als richtige App mit anderem Browser | A [16] [17] |
| Mac ab macOS 14 | Safari | „Ablage“ → „Zum Dock hinzufügen“ → „Hinzufügen“ | B [18], deutsch [19] |
| Mac davor | Safari | Kann es nicht; Chrome oder Edge | B [18] |
| Computer | Opera | Sagt, dass Opera es nicht anbietet; Edge, Chrome oder Safari | C [20], keine Aussage von Opera gefunden |
| überall | Ansicht in einer App | Menü der App → „Im Browser öffnen“, sonst Adresse kopieren | C [21], Wortlaut je App verschieden |

Eigener Speicher: Apple schreibt für das Symbol auf dem Home-Bildschirm nur, dass es auf diesem Gerät erscheint; die Trennung des Speichers ist aus dem bisherigen Spiel bekannt. Am Mac behält die App laut [19] eigene Website-Daten, übernimmt beim Anlegen aber oft vorhandene. Der Hinweis steht dort deshalb vorsorglich.

Quellen: [1] support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios · [2] iosapps.de/webseite-zum-homescreen-option-fehlt, tuckii.app/blog/add-website-to-home-screen · [3] support.apple.com/guide/ipad/open-as-web-app-ipad8f1f7a29/ipados · [4] support.google.com/chrome/answer/15085120 und 9658361 (hl=de, iOS) · [5] support.mozilla.org/en-US/kb/add-website-shortcut-your-home-screen-ios · [6] webkit.org/blog/13878 · [7] support.google.com/chrome/answer/9658361 (hl=de, Android) · [8] samsung.com/at/support/apps-services/wie-nutze-ich-samsung-internet · [9] eu.community.samsung.com, „Browser (Samsung) App erstellen“; techbone.de · [10] regisonline.de/de/ueber/webapp.html; learn.microsoft.com, Q&A „Edge on Android Add to Phone“ · [11] support.mozilla.org/de/kb/verwendung-von web-apps-in-firefox-fur-android · [12] browserhow.com/how-to-add-site-to-home-screen-in-opera-on-android · [13] browserhow.com/how-to-add-site-shortcut-to-home-screen-using-brave-on-android · [14] support.google.com/chrome/answer/9658361 (hl=de, Computer) · [15] support.microsoft.com/de-de/edge/install-manage-or-uninstall-apps-in-microsoft-edge · [16] support.mozilla.org/de/kb/verwendung-von-web-apps-in-firefox-unter-windows · [17] support.mozilla.org/de/kb/desktopverknuepfung-fuer-eine-webseite-erstellen · [18] support.apple.com/en-us/104996 · [19] sir-apfelot.de/mac-anleitung-web-app-dock-52000, websktop.net/de/posts/turn-website-into-mac-app · [20] forums.opera.com/topic/35269 · [21] social.ink/guides/instagram-in-app-browser, linkamy.io/blog/tiktok-facebook-in-app-browser-problems

## Geprüft
- `tests/ui.install.test.ts`: Erkennung für 37 Kennungen und 10 eingebettete Ansichten (Muster der echten Browser, nicht an Geräten abgelesen), Anleitung für jede Kombination, Regel „jedes Mal, außer angekreuzt“, Reihenfolge mit den Patchnotes, gesperrter Speicher, Dialog, Manifest unter einem Unterpfad.
- `node e2e/installieren.mjs` am fertigen Bau, Chromium mit fremden Kennungen: 17 Geräte ohne Überlaufen und ohne Rollen im Fenster (iPhone 393 × 852 und 852 × 393 mit Aussparung), Kästchen nach dem Neuladen, Tastatur, Patchnotes davor, Schalter in den Einstellungen, als App gestartet, gesperrter Speicher. Der Installationsdialog ist darin nachgestellt.
- Im vollen Chromium 159 mit festem Profil: echtes `beforeinstallprompt`, der Knopf erscheint.
- Ladegrenze: Titel 1477 kB wie vorher (Grenze 1500), Anleitung 5 kB, erst bei Bedarf.
- Die übrigen Browserläufe nehmen `chromium` aus `e2e/browser.mjs`, dort gilt das Fenster als abgewählt.
- `e2e/coop.mjs`, `e2e/konto.mjs` (samt Selbstaktualisierung am echten Dienst) grün. `e2e/update.mjs`: alles grün bis auf „Basis: Hinweis erscheint wieder“; dieser Schritt scheitert hier genauso am Stand vor diesen Änderungen.

## Nicht geprüft
- **Kein echtes Gerät**, kein echtes Safari, Firefox, Edge, Samsung Internet, Opera oder Brave. Menünamen mit B, C und D sollten einmal am Gerät nachgesehen werden, zuerst iPhone mit iOS 26 und Edge auf Android.
- Der echte Installationsdialog wurde nicht bis zum Ende durchgeklickt.
- Manche Apps öffnen Links am iPhone in einer Ansicht, die sich genau wie Safari meldet. Dort erscheint die Anleitung für Safari.
- Brave am iPhone ist nur erkennbar, wenn es sich über `navigator.brave` zu erkennen gibt; sonst gilt es als Safari.

## Vorschlag für die Patchnotes
- Beim Öffnen zeigt dir das Spiel jetzt, wie du es als App auf dein Gerät bekommst.
- Die Anleitung findest du auch in den Einstellungen unter „Als App“.
