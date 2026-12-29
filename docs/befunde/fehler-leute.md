# Fehlersuche P2: Begleiter, Bewohner, Gäste, Filmfiguren, Filme

Auftrag: `fehlersuche-auftrag.md`. Zweig `claude/fehler-leute`. „Nachgeprüft“ heißt hier: dasselbe Bild nach der Änderung noch einmal angesehen. Den Haken der zweiten Session gibt es noch nicht.

## Gefunden und behoben

| Nr. | Wo | Was | Ursache und Behebung | Nachgeprüft |
|---|---|---|---|---|
| L1 | `k_woods` bis `k_citadel`, `m_close` | Tallas Schwertübung ging durch Brannoc und den Wächter, Brannocs Hammerschläge durch den Nachbarn | Bewohner spielten im Film zufällige Ruhegesten aus der Zuflucht. `filmRests` in `puppet.ts` lässt ausholende weg, volle Hände behalten ihre Haltung | ja |
| L2 | `k_sanctum` 11–16 s, `m_close` | Maeras Feuerschale stand vor ihrem Gesicht | wie L1, dazu hält sie die Schale im Film tiefer (`lowBowl`) | ja |
| L3 | `k_citadel` 36–38 s, `m_close`, `f_sands` | Der Wächter hielt dem Nachbarn die Klinge vor den Leib | Gruppe stand kampfbereit; jetzt gesenkte Waffe wie in der Zuflucht (`ease`) | ja |
| L4 | `kette` 64–65,5 s | Klinge und Parierstange verdeckten das Gesicht des Gefallenen Wächters | Gruß führt das Schwert jetzt neben den Kopf | ja |
| L5 | `kette` 68–71 s, `k_sanctum` 19–25 s | Karhaz schloss die Hand um den Splitter, hielt darin aber den Hammer; der Splitter schwebte neben der Faust | Hammer entfällt auf dem Thron, der Splitter hängt am Griffpunkt | ja |
| L6 | `f_open` 19–23 s, `f_close` 1–3 s | Eddas Laterne stand vor ihrem Gesicht | Sie trägt den Stab weiter außen | ja |
| L7 | `f_close` 3,5–5 s | Eddas Kopf oben angeschnitten | Blickpunkt der Kamera höher | ja |
| L8 | `m_close` 7,5–16 s | Albrecht stand in der Bank, die Latte ging durch ihn; „setzt er sich dazu“ war nicht zu sehen, niemand rückte | Edda und Halvar sitzen und rücken mit gesetzten Schritten, dann setzt sich Albrecht; Reihenfolge der Untertitel angepasst | ja |
| L9 | `m_close` 35 s | Untertitel nannte Decken, die nicht zu sehen sind | Text angepasst | ja |
| L10 | `f_sands` 17 s | Untertitel nannte einen Koffer, zu sehen sind Kisten und Krug | „Tarik hat schon gepackt.“ | ja |
