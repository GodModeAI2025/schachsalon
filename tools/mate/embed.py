"""Refresh the compressed, offline mate detector in index.html. Python 3.11+."""
from pathlib import Path
import base64
import gzip
import hashlib
import os
import re
import subprocess
import tempfile

engine = Path(__file__).resolve().parent
page = engine.parents[1] / "index.html"
cargo = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo")).expanduser()
target = "wasm32-unknown-unknown"
with tempfile.TemporaryDirectory(prefix="chess-engine-") as build:
    # Keep local paths out of panic metadata, including on macOS with /tmp symlinks.
    flags = []
    for path, dest in [(cargo, "/cargo"), (engine, "/engine"), (Path(build), "/target")]:
        for source in sorted({path.absolute(), path.resolve()}):
            flags.append(f"--remap-path-prefix={source}={dest}")
    subprocess.run(
        ["cargo", "build", "--locked", "--release", "--target", target, "--target-dir", build],
        cwd=engine,
        env={**os.environ, "CARGO_ENCODED_RUSTFLAGS": "\x1f".join(flags)},
        check=True,
    )
    module = (Path(build) / target / "release" / "schachsalon_mate.wasm").read_bytes()
if not module.startswith(b"\0asm") or os.fsencode(Path.home()) in module:
    raise ValueError("Unexpected module or unredacted home path")
print("SHA256", hashlib.sha256(module).hexdigest())
payload = base64.b64encode(gzip.compress(module, compresslevel=9, mtime=0)).decode("ascii")
html, count = re.subn(
    r'(<script type="application/octet-stream" id="mate-wasm">)\s*[A-Za-z0-9+/=]+\s*</script>',
    lambda match: match[1] + "\n" + payload + "\n</script>",
    page.read_text(encoding="utf-8"),
)
if count != 1:
    raise ValueError("Expected one embedded mate detector")
page.write_text(html, encoding="utf-8")
