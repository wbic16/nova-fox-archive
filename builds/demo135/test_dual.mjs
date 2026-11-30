// Nova Fox dual-loader build tests (EE 1622). Run AFTER build_dual.py:
//   node test_dual.mjs
// Checks the dual/ slot only — test3.mjs remains the game's unit suite.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const DUAL = join(HERE, "dual");
let pass = 0, fail = 0;
const check = (n, c, x = "") => { if (c) { pass++; console.log(`  ok  ${n}`); } else { fail++; console.log(`FAIL  ${n} ${x}`); } };
const sha = (b) => createHash("sha256").update(b).digest("hex");
check("dual slot exists", existsSync(join(DUAL, "manifest-dual.json")));
const man = JSON.parse(readFileSync(join(DUAL, "manifest-dual.json"), "utf8"));
check("manifest carries NF_SHIP_EE", /^\d+$/.test(String(man.NF_SHIP_EE)), String(man.NF_SHIP_EE));
for (const [name, a] of Object.entries(man.artifacts)) {
  const p = join(DUAL, name);
  check(`artifact ${name} exists`, existsSync(p));
  if (existsSync(p)) { const b = readFileSync(p); check(`artifact ${name} size+sha match manifest`, b.length === a.bytes && sha(b) === a.sha256); }
}
const full = readFileSync(join(DUAL, "nova-fox-full.html"));
const fullGz = readFileSync(join(DUAL, "nova-fox-full.html.gz"));
check("full.gz gunzips byte-identically to the full monolith", gunzipSync(fullGz).equals(full));
check("full.gz has a zero gzip mtime (deterministic)", fullGz[4] === 0 && fullGz[5] === 0 && fullGz[6] === 0 && fullGz[7] === 0);
check("full monolith is build3.py's index.html, byte-identical", full.equals(readFileSync(join(HERE, "index.html"))));
check("full monolith carries the stamp", full.toString("utf8").includes(`NF_SHIP_EE:${man.NF_SHIP_EE}`));
// Lite bundles
const bundles = man.lite.bundles;
check("lite has >=20 module bundles riding source seams", bundles.length >= 20, String(bundles.length));
const names = bundles.map((b) => b.name);
check("bundle order is build3.py PART_NAMES order", JSON.stringify(names) === JSON.stringify(["three","wasm-core","narration","intro","world","economy","identity","solver","forms","speedrun","banter","scheme","ideas","collectibles","questgivers","xfactor","gdial","feedback","shiplog","mp","game"]), names.join(","));
for (const b of [...bundles, man.lite.shell]) {
  const p = join(DUAL, b.file); const data = readFileSync(p);
  check(`bundle ${b.name} size+sha match manifest`, data.length === b.bytes && sha(data) === b.sha256);
}
check("every JS bundle is labelled kind js (no wasm claim)", bundles.every((b) => b.kind === "js"));
const joined = bundles.map((b) => readFileSync(join(DUAL, b.file), "utf8")).join("\n");
const pkgMan = JSON.parse(readFileSync(join(DUAL, `assets/${man.NF_SHIP_EE}/manifest.json`), "utf8"));
check("bundles joined reassemble the phext package's lite module (moduleSha256)", sha(Buffer.from(joined, "utf8")) === pkgMan.package.moduleSha256, sha(Buffer.from(joined, "utf8")) + " vs " + pkgMan.package.moduleSha256);
check("shell bundle carries the module mark", readFileSync(join(DUAL, man.lite.shell.file), "utf8").includes("/*__BUILT_MODULE__*/"));
// The one genuine wasm bundle
const wasm = readFileSync(join(DUAL, man.lite.wasm.file));
check("wasm bundle has the wasm magic", wasm.subarray(0, 4).toString("latin1") === "\0asm");
check("wasm bundle is byte-identical to nova_core.wasm", wasm.equals(readFileSync(join(HERE, "nova_core.wasm"))));
const inst = await WebAssembly.instantiate(wasm, {});
const ex = inst.instance.exports;
check("wasm exports the three core.rs kernels", ["hash_bytes", "gen_foam", "life_step"].every((k) => typeof ex[k] === "function"));
const probe = new TextEncoder().encode(man.lite.wasm.probe.input);
new Uint8Array(ex.memory.buffer).set(probe, ex.in_ptr());
check("wasm hash_bytes probe matches the manifest value", (ex.hash_bytes(probe.length) >>> 0) === man.lite.wasm.probe.hashBytesExpected);
// Lite loader page
const loader = readFileSync(join(DUAL, "index.html"), "utf8");
check("lite loader carries the stamp exactly once", (loader.match(/NF_SHIP_EE:/g) || []).length === 1);
check("lite loader names the full fallback", loader.includes(man.full.html) || loader.includes("nova-fox-full.html"));
console.log(`\nDUAL ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
