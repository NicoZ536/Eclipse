# ROGUE DUO – ECLIPSE
Isometrisches 3D-Action-RPG im Browser. Zuerst lesen: `docs/ARCHITECTURE.md`, `docs/WORKPACKAGES.md` (Zuständigkeiten, Regeln).
- Debugging-Modus (Editor): `docs/debugging/ARCHITEKTUR.md`, `SCHNITTSTELLEN.md`, `SICHERHEIT.md`.
- `npm run dev` · `npm run typecheck` · `npm test` · `npm run build` · `node e2e/shot.mjs ziel.png --region woods` (Screenshot)
- Simulation (`src/sim`) ohne DOM/Three.js/Math.random. Geteilte Typen nur additiv ändern.
- Spieltexte Deutsch, Bezeichner Englisch, Kommentare knapp auf Deutsch.
- Aussehen: `docs/GRAFIKSTIL.md` ist verbindlich, Zuordnung in `docs/GRAFIKSTIL-UMSETZUNG.md`.
