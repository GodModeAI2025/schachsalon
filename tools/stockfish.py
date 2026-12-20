#!/usr/bin/env python3
"""Verify the bundled Stockfish artifacts offline and optionally extract both binaries."""
import argparse
import base64
import hashlib
from pathlib import Path
import re
import tarfile

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "docs" / "stockfish"
SOURCE = "stockfish-19-lite-source.tar.gz"
TAG = "stockfish.js-19.0.2"
NET = "nn-61e7af4bb97d.nnue"
DIGESTS = {
    "js": "2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c",
    "wasm": "ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de",
    NET: "61e7af4bb97d51eeeb25d322916f86513b5cd3a827ce189c98c6e31946f99e5b",
    SOURCE: "1d66c0f9fc3dad09314f75795f171d4d68a221136959649fc5a8a20a9a767414",
    "COPYING.txt": "8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903",
}


def check(condition, name):
    if not condition:
        raise SystemExit("Prüfung fehlgeschlagen für " + name)


def digest(key, data):
    value = hashlib.sha256(data).hexdigest()
    check(value == DIGESTS[key], key)
    print(value, key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Prüfen, ohne Dateien zu schreiben (Standard)")
    parser.add_argument("--extract", type=Path, help="Nach der Prüfung in einen neuen Ordner entpacken")
    args = parser.parse_args()
    html = (ROOT / "index.html").read_text(encoding="utf-8")

    def block(name):
        parts = re.findall(r'<script [^>]*id="stockfish-' + name + r'">\n(.*?)</script>', html, re.S)
        check(len(parts) == 1, name)
        return parts[0].strip()

    binaries = {}
    for ext in ("js", "wasm"):
        data = base64.b64decode(block(ext), validate=True)
        digest(ext, data)
        binaries["stockfish-19-lite-single." + ext] = data
    loader = (DOC / "loader.js").read_text(encoding="utf-8")
    check(loader.strip() == block("loader"), "loader.js")
    license_text = (DOC / "COPYING.txt").read_text(encoding="utf-8")
    digest("COPYING.txt", license_text.encode())
    check(license_text.strip() == block("gpl"), "GPL im Spiel")
    digest(SOURCE, (DOC / SOURCE).read_bytes())
    with tarfile.open(DOC / SOURCE, "r:gz") as archive:
        def read(name):
            return archive.extractfile(TAG + "/" + name).read()

        digest(NET, read("src/" + NET))
        check(read("Copying.txt").decode().replace("\r\n", "\n").strip() == license_text.strip(), "GPL im Archiv")
        for file in ("AUTHORS", "package.json", "build.js", "src/Makefile",
                     "src/search.cpp", "src/emscripten/credits-lite.js", "MIT-NON-ENGINE.txt"):
            check(len(read(file)) > 0, file)
    if args.extract is not None:
        args.extract.mkdir(parents=True, exist_ok=False)
        for name, data in binaries.items():
            (args.extract / name).write_bytes(data)
    print("Stockfish 19 Lite, NNUE, Lader, Lizenz und Quellarchiv geprüft.")


if __name__ == "__main__":
    main()
