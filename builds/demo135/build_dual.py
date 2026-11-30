#!/usr/bin/env python3
"""Nova Fox dual-loader build (EE 1622 design, DUAL-LOADER-BUILD-DESIGN.md).

One command -> both artifacts + one manifest:

    python3 build_dual.py            # uses the NF_SHIP_EE stamp in game3.js
    NF_EE=1622 python3 build_dual.py # ship-time override, as in build3.py

Outputs (all under dual/, a self-contained site slot):

    dual/index.html               Lite (bundle) loader — the default page.
                                  Fetches per-module bundles in compose
                                  order, verifies each sha256, instantiates
                                  the one genuine wasm bundle, then hands
                                  the document to the assembled game.
    dual/bundles/<nn>-<name>.js   One bundle per existing source seam, in
                                  build3.py's PART_NAMES order. Bundle
                                  boundaries ride the source files 1:1;
                                  when the modularization programme's
                                  module split lands, these boundaries
                                  follow its modules 1:1.
    dual/bundles/shell.html       The page shell scroll (page3.html,
                                  stamped), carried as a bundle.
    dual/bundles/nova_core.wasm   The ONLY genuine wasm bundle today:
                                  core.rs kernels (hash_bytes / gen_foam /
                                  life_step), 1,496 bytes. Every other
                                  bundle is JavaScript and is labelled
                                  "kind": "js" in the manifest — never
                                  presented as wasm.
    dual/nova-fox-full.html       Full loader artifact: today's monolith,
                                  byte-identical to build3.py's index.html.
    dual/nova-fox-full.html.gz    The same monolith as one gzip artifact
                                  (gzip mtime=0, level 9 — deterministic).
    dual/lite-phext.html          The pre-existing T-3 lite loader
                                  (build3.py's lite.html), retained.
    dual/assets/<EE>/nova-fox.phext(.gz) + manifest.json
                                  The pre-existing scroll package the
                                  T-3 loader boots from, copied verbatim.
    dual/manifest-dual.json       The dual manifest: every artifact and
                                  bundle with bytes + sha256 + NF_SHIP_EE.

Determinism: same tree -> same bytes. gzip members carry mtime=0, the
manifest is key-sorted with no wall-clock fields, bundle order is the
fixed PART_NAMES order, and the only stamp is NF_SHIP_EE (from game3.js
or NF_EE). Verified by test_dual.mjs (build twice, compare hashes).
"""
import gzip
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fnv_scramble_probe() -> int:
    """core.rs hash_bytes over b"nova-fox-dual-probe", in Python.

    FNV-1a 32-bit then the xorshift scramble from core.rs — the loader
    checks the live wasm instance returns exactly this value, so the
    wasm bundle is exercised, not merely fetched."""
    h = 2166136261
    for b in b"nova-fox-dual-probe":
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    h ^= (h << 13) & 0xFFFFFFFF
    h ^= h >> 17
    h ^= (h << 5) & 0xFFFFFFFF
    return h & 0xFFFFFFFF


PHEXT_LEVEL_BYTES = [0x01, 0x1F, 0x1E, 0x1D, 0x1C, 0x1A, 0x19, 0x18, 0x17]


def phext_explode(data: bytes):
    levels = {b: i for i, b in enumerate(PHEXT_LEVEL_BYTES)}
    coord = [1] * 9
    scrolls = {}
    start = 0

    def key():
        return (f"{coord[0]}.{coord[1]}.{coord[2]}/{coord[3]}.{coord[4]}.{coord[5]}"
                f"/{coord[6]}.{coord[7]}.{coord[8]}")

    for i, b in enumerate(data):
        if b in levels:
            scrolls[key()] = data[start:i].decode("utf-8")
            lvl = levels[b]
            coord[lvl] += 1
            for j in range(lvl + 1, 9):
                coord[j] = 1
            start = i + 1
    scrolls[key()] = data[start:].decode("utf-8")
    return scrolls


def main() -> int:
    # 1. The existing build, exactly as the consumer runs it today.
    r = subprocess.run([sys.executable, str(HERE / "build3.py"), "--lite"],
                       cwd=HERE, capture_output=True, text=True)
    sys.stdout.write(r.stdout)
    if r.returncode != 0:
        sys.stderr.write(r.stderr)
        return r.returncode

    game3 = (HERE / "game3.js").read_text(encoding="utf-8")
    m = re.search(r"NF_SHIP_EE:(\d+)", game3)
    ee = os.environ.get("NF_EE") or (m.group(1) if m else "0")

    adir = HERE / "assets" / ee
    pkg_manifest = json.loads((adir / "manifest.json").read_text(encoding="utf-8"))
    pkg = pkg_manifest["package"]
    module_coords = pkg["modules"]
    module_names = pkg["moduleNames"]

    dual = HERE / "dual"
    if dual.exists():
        shutil.rmtree(dual)
    bundles_dir = dual / "bundles"
    bundles_dir.mkdir(parents=True)
    dual_assets = dual / "assets" / ee
    dual_assets.mkdir(parents=True)

    artifacts = {}

    def record(name, data: bytes, kind: str):
        artifacts[name] = {"bytes": len(data), "sha256": sha256(data), "kind": kind}

    # 2. Full loader: the monolith, raw and as one deterministic gzip.
    full = (HERE / "index.html").read_bytes()
    (dual / "nova-fox-full.html").write_bytes(full)
    record("nova-fox-full.html", full, "full-monolith-html")
    full_gz = gzip.compress(full, compresslevel=9, mtime=0)
    (dual / "nova-fox-full.html.gz").write_bytes(full_gz)
    record("nova-fox-full.html.gz", full_gz, "full-monolith-gzip")

    # 3. The pre-existing scroll package + its T-3 loader, verbatim,
    #    and the whole assets/<EE> tree (voice, music, film) so the
    #    dual slot is standalone-installable like the staged slot.
    assets_copied = {"files": 0, "bytes": 0}
    for src in sorted(adir.rglob("*")):
        if src.is_file():
            rel = src.relative_to(adir)
            dst = dual_assets / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            data = src.read_bytes()
            dst.write_bytes(data)
            assets_copied["files"] += 1
            assets_copied["bytes"] += len(data)
            if str(rel) in ("nova-fox.phext", "nova-fox.phext.gz", "manifest.json"):
                record(f"assets/{ee}/{rel}", data, "lite-phext-package")
    lite_phext_loader = (HERE / "lite.html").read_bytes()
    (dual / "lite-phext.html").write_bytes(lite_phext_loader)
    record("lite-phext.html", lite_phext_loader, "lite-loader-phext")

    # 4. Lite bundles: explode the phext package; its module scrolls are
    #    byte-exactly the stripped lite module parts (build3.py asserts
    #    the per-part strip reassembles into the lite module).
    phext_bytes = (adir / "nova-fox.phext").read_bytes()
    scrolls = phext_explode(phext_bytes)
    # Merge each "// =====" header part (named "join" in the package
    # map) into the named bundle that follows it: one bundle per
    # source seam, 21 in build3.py's PART_NAMES order. Joining the
    # bundles with "\n" still reassembles the lite module byte-exactly
    # (test_dual.mjs checks it against the package's moduleSha256).
    bundles = []
    pending = []
    for coord in module_coords:
        text = scrolls[coord]
        name = module_names[coord]
        if name == "join":
            pending.append(text)
            continue
        full_text = "\n".join(pending + [text])
        pending = []
        fname = f"{len(bundles):02d}-{name}.js"
        data = full_text.encode("utf-8")
        (bundles_dir / fname).write_bytes(data)
        entry = {"file": f"bundles/{fname}", "name": name, "coord": coord,
                 "bytes": len(data), "sha256": sha256(data), "kind": "js"}
        bundles.append(entry)
    assert not pending, "trailing header parts with no following module"
    shell = scrolls[pkg["shell"]]
    assert "/*__BUILT_MODULE__*/" in shell, "shell bundle lost its module mark"
    shell_data = shell.encode("utf-8")
    (bundles_dir / "shell.html").write_bytes(shell_data)
    shell_entry = {"file": "bundles/shell.html", "name": "shell",
                   "coord": pkg["shell"], "bytes": len(shell_data),
                   "sha256": sha256(shell_data), "kind": "html-shell"}

    # 5. The one genuine wasm bundle. Fail closed if the .wasm file and
    #    the embedded base64 copy ever disagree — they are one artifact.
    wasm = (HERE / "nova_core.wasm").read_bytes()
    assert wasm[:4] == b"\x00asm", "nova_core.wasm lacks the wasm magic"
    b64_src = (HERE / "nova_core_b64.js").read_text(encoding="utf-8")
    import base64 as _b64
    embedded = _b64.b64decode(re.search(r'"([A-Za-z0-9+/=]+)"', b64_src).group(1))
    assert embedded == wasm, "nova_core.wasm and nova_core_b64.js disagree"
    (bundles_dir / "nova_core.wasm").write_bytes(wasm)
    wasm_entry = {"file": "bundles/nova_core.wasm", "name": "wasm-core",
                  "bytes": len(wasm), "sha256": sha256(wasm), "kind": "wasm",
                  "source": "core.rs",
                  "exports": ["in_ptr", "out_ptr", "hash_bytes", "gen_foam", "life_step"],
                  "probe": {"input": "nova-fox-dual-probe",
                            "hashBytesExpected": fnv_scramble_probe()}}

    # 6. The bundle loader page, stamped exactly once.
    cfg = {"ee": ee, "shell": shell_entry, "bundles": bundles,
           "wasm": wasm_entry,
           "fullUrl": "nova-fox-full.html",
           "phextLoaderUrl": "lite-phext.html"}
    loader = (HERE / "loader_dual.html").read_text(encoding="utf-8")
    assert "/*__DUAL_CONFIG__*/" in loader
    loader = loader.replace("/*__DUAL_CONFIG__*/", json.dumps(cfg, sort_keys=True))
    loader = re.sub(r"NF_SHIP_EE:\d+", f"NF_SHIP_EE:{ee}", loader)
    assert loader.count("NF_SHIP_EE:") == 1, "dual loader must carry the stamp exactly once"
    loader_data = loader.encode("utf-8")
    (dual / "index.html").write_text(loader, encoding="utf-8")
    record("index.html", loader_data, "lite-loader-bundles")

    # 7. The dual manifest — key-sorted, no wall-clock fields.
    manifest = {
        "format": "nova-fox-dual-manifest/1",
        "NF_SHIP_EE": ee,
        "selection": {"default": "lite-bundles (index.html)",
                      "fallback": "lite-phext (lite-phext.html), then full (nova-fox-full.html)"},
        "artifacts": artifacts,
        "lite": {"loader": "index.html", "shell": shell_entry,
                 "bundles": bundles, "wasm": wasm_entry,
                 "firstLoadBytes": len(loader_data) + shell_entry["bytes"]
                 + sum(b["bytes"] for b in bundles) + wasm_entry["bytes"],
                 "note": "All bundles except nova_core.wasm are JavaScript. "
                         "See DUAL-LOADER-BUILD-DESIGN.md: the wasm leg is a "
                         "designed target; nova_core.wasm is its first, "
                         "already-real module."},
        "full": {"html": "nova-fox-full.html", "gzip": "nova-fox-full.html.gz",
                 "htmlBytes": len(full), "gzipBytes": len(full_gz)},
        "assetsCopied": assets_copied,
        "package": {"phextBytes": pkg["phextBytes"], "phextSha256": pkg["phextSha256"],
                    "gzBytes": pkg["gzBytes"], "scrolls": len(scrolls)},
    }
    man_data = (json.dumps(manifest, indent=1, sort_keys=True) + "\n").encode("utf-8")
    (dual / "manifest-dual.json").write_bytes(man_data)

    print(f"dual: EE {ee} -> {dual}")
    print(f"dual: full {len(full)} B, full.gz {len(full_gz)} B")
    print(f"dual: lite first load {manifest['lite']['firstLoadBytes']} B "
          f"(loader {len(loader_data)} + shell {shell_entry['bytes']} + "
          f"{len(bundles)} js bundles + wasm {wasm_entry['bytes']})")
    print(f"dual: manifest-dual.json {len(man_data)} B sha256 {sha256(man_data)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
