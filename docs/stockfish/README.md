# Stockfish 19 Lite im Schachsalon

**Gegen Computer** startet einen eigenen Web Worker. Darin läuft die Einzelthread-Fassung von [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2) für WebAssembly. Sie basiert auf [Stockfish 19](https://github.com/official-stockfish/Stockfish/tree/sf_19). Das kleinere neuronale Netz spart Platz und ist schwächer als das große Netz der Vollversion. Das Spiel benötigt weder einen Engine-Server noch einen Download während der Partie.

## Urheber und Lizenz

- Stockfish von Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott und [weiteren Mitwirkenden](https://github.com/nmrugg/stockfish.js/blob/6ab3d63f7fe06d609b113f1caff2eac039542843/AUTHORS).
- WebAssembly-Port von Nathan Rugg, © 2026 Chess.com, LLC. Die Engine einschließlich der veröffentlichten JS- und WASM-Dateien wird gemäß [GNU General Public License, Version 3](COPYING.txt) bereitgestellt, ohne Gewährleistung. Der vollständige Lizenztext ist auch im Spiel unter **Quellen & Lizenzen** enthalten.
- Das [kleine NNUE-Netz](https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d) stammt von Chris Bao (sscg13). [Originaldatei herunterladen](https://tests.stockfishchess.org/api/nn/nn-61e7af4bb97d.nnue).
- Für die mitgelieferten Hilfsprogramme außerhalb der Engine benennt [Stockfish.js](https://github.com/nmrugg/stockfish.js/blob/6ab3d63f7fe06d609b113f1caff2eac039542843/README.md#license) die MIT-Lizenz. Der Hinweis steht im Archiv unter `MIT-NON-ENGINE.txt`.
- Der eigene [Lader](loader.js) vom 20. Dezember 2026 steht unter GPL-3.0-only. Er stellt dem Worker das eingebettete WASM-Modul direkt aus dem Speicher bereit. Die beiden veröffentlichten Dateien der Engine bleiben im HTML bytegenau erhalten.

## Quellcode und Prüfsummen

Das [Quellpaket mit Bewertungsnetz](stockfish-19-lite-source.tar.gz) enthält die Quellen des [Browser-Ports vom Stand 6ab3d63](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843), die Bauprogramme, `AUTHORS`, `Copying.txt` und das Netz als `src/nn-61e7af4bb97d.nnue`. Die separaten Demo-Webseiten aus `examples` sind für die Engine entbehrlich und fehlen im Paket. [Die Spieloberfläche und die Anbindung über UCI](../../index.html) liegen im Klartext vor. Bei Weitergabe der Engine gehören der Lizenztext, die passenden Quellen, das Netz und die Bauanleitung dazu.

| Datei | SHA-256 |
| --- | --- |
| [stockfish-19-lite-single.js](https://github.com/nmrugg/stockfish.js/releases/download/v19.0.2/stockfish-19-lite-single.js) | `2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c` |
| [stockfish-19-lite-single.wasm](https://github.com/nmrugg/stockfish.js/releases/download/v19.0.2/stockfish-19-lite-single.wasm) | `ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de` |
| nn-61e7af4bb97d.nnue | `61e7af4bb97d51eeeb25d322916f86513b5cd3a827ce189c98c6e31946f99e5b` |
| stockfish-19-lite-source.tar.gz | `1d66c0f9fc3dad09314f75795f171d4d68a221136959649fc5a8a20a9a767414` |

Prüfe vom Projektordner aus mit Python 3 die eingebetteten Dateien, das Archiv, das Netz, den Lader und die Lizenz. Dieser Schritt funktioniert offline.

```sh
python3 tools/stockfish.py --check
```

## Engine neu bauen und vergleichen

Der Nachbau wurde auf macOS mit Apple Silicon, Node.js 24.19.0, GNU Make und [Emscripten 6.0.9](https://emscripten.org/docs/getting_started/downloads.html) geprüft. `emcc`, `em++`, `node`, `npm` und `make` müssen im Suchpfad liegen. Die Installation der Bauwerkzeuge und von Terser kann einen Internetzugang erfordern. `package.json` des Ports legt Terser auf 5.51.2 fest. Eine abweichende Version kann anderen JavaScript-Code erzeugen. Das explizite Ziel `TARGET_KERNEL=Emscripten` verhindert, dass Make auf dem Mac Schalter für native macOS-Programme an den WebAssembly-Compiler übergibt.

Beginne im Wurzelverzeichnis des Projekts. Das Beispiel arbeitet in einem neuen temporären Ordner und ändert die HTML-Datei nicht.

```sh
set -eu
build="$(mktemp -d)"
python3 tools/stockfish.py --extract "$build/original"
tar -xzf docs/stockfish/stockfish-19-lite-source.tar.gz -C "$build"
cd "$build/stockfish.js-19.0.2"
npm install --include=dev --ignore-scripts --no-package-lock --no-audit --no-fund
MAKEFLAGS="TARGET_KERNEL=Emscripten" node build.js --single-threaded --lite -f --strict-em-check
cmp "$build/original/stockfish-19-lite-single.js" src/stockfish-19-lite-single.js
cmp "$build/original/stockfish-19-lite-single.wasm" src/stockfish-19-lite-single.wasm
```

Beide Vergleiche ergaben am 20. Dezember 2026 identische Dateien. `cmp` bleibt bei Gleichheit still. Die im Browser ausgeführten Partietests stehen in [TESTS.md](../TESTS.md).
