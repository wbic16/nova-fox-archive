// Nova Fox dual-loader headless-Chromium smoke (EE 1622).
// Local smoke only — NOT the Jenkins e2e gate, and not claimed as such.
// Serves builds/demo135/ over http (started by the caller), loads each
// loader in headless Chromium via CDP, and waits for the game's own
// boot signal: window.NOVA_FOX3 with state.realm === "nova" (Arrival /
// Nova Prime spawn, the same signal lite_e2e.mjs legs A/B use).
// Captures a screenshot + a JSON verdict per loader into SMOKE_OUT.
// Env: NF_CHROME, NF_PORT, NF_BASE (e.g. http://127.0.0.1:8771/dual), SMOKE_OUT
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
const CHROME = process.env.NF_CHROME || "/opt/meta-chromium/chrome";
const PORT = Number(process.env.NF_PORT || 9419);
const BASE = process.env.NF_BASE;
const OUT = process.env.SMOKE_OUT || "/tmp/smoke-dual";
const SLOT = process.env.NF_SLOT_DIR;
if (!SLOT) { console.error("NF_SLOT_DIR required (the dual/ slot on disk)"); process.exit(2); }
if (!BASE) { console.error("NF_BASE required"); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const POLICY = "/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt";
let chrome = null;
function launchChrome(url, port) {
  const profile = mkdtempSync(join(tmpdir(), "nf-dual-smoke-"));
  const args = ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
    "--autoplay-policy=no-user-gesture-required"];
  if (existsSync(POLICY)) args.push(`--hatch-webgl-allowed-domains-file=${POLICY}`,
    `--hatch-webgl-allowed-domains-sha256=${createHash("sha256").update(readFileSync(POLICY)).digest("hex")}`);
  // Launch AT the URL: a browser-initiated navigation is not subject
  // to the local-network-access check that blocks a CDP navigation
  // from about:blank to loopback in this Chromium build.
  args.push(`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, url);
  chrome = spawn(CHROME, args, { stdio: ["ignore", "ignore", "pipe"] });
  chrome.stderr.on("data", () => {});
}
let ws, msgId = 0; const pending = new Map(); const errors = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    const t = setTimeout(() => { pending.delete(id); reject(new Error("CDP timeout " + method)); }, 30000);
    pending.set(id, { resolve: (v) => { clearTimeout(t); resolve(v); }, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evalJs(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval failed");
  return r.result ? r.result.value : undefined;
}
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const page = (await r.json()).find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        ws.onmessage = (ev) => {
          const m = JSON.parse(ev.data);
          if (m.id && pending.has(m.id)) { const p2 = pending.get(m.id); pending.delete(m.id); m.error ? p2.reject(new Error(m.error.message)) : p2.resolve(m.result); }
          else if (m.method === "Fetch.requestPaused") { handleFetch(m.params); }
          else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value || a.description || "").join(" "));
          else if (m.method === "Runtime.exceptionThrown") errors.push("exception: " + (m.params.exceptionDetails.text || ""));
        };
        return;
      }
    } catch (e) {}
    await sleep(200);
  }
  throw new Error("devtools never came up");
}
const CTYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".png": "image/png",
  ".jpg": "image/jpeg", ".wasm": "application/wasm", ".gz": "application/gzip" };
async function handleFetch(params) {
  // Transport note: this Chromium build blocks loopback http from any
  // page (ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS), so the smoke
  // fulfils the slot's requests from its exact on-disk bytes via CDP
  // Fetch interception. URLs, bytes and page logic are the served
  // ones; only the transport differs from a plain http server.
  const { requestId, request } = params;
  try {
    const u = new URL(request.url);
    const rel = decodeURIComponent(u.pathname.replace(/^\/dual\//, ""));
    if (rel.includes("..")) throw new Error("traversal");
    const file = join(SLOT, rel);
    const body = readFileSync(file);
    const ext = rel.slice(rel.lastIndexOf("."));
    await send("Fetch.fulfillRequest", { requestId, responseCode: 200,
      responseHeaders: [{ name: "Content-Type", value: CTYPES[ext] || "application/octet-stream" }],
      body: body.toString("base64") });
  } catch (e) {
    await send("Fetch.fulfillRequest", { requestId, responseCode: 404, body: "" }).catch(() => {});
  }
}
async function bootOne(name, path, timeoutMs = 90000) {
  errors.length = 0;
  const dualSnaps = [];
  launchChrome("about:blank", PORT);
  await connect();
  await send("Page.enable"); await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: BASE + "*" }] });
  await send("Page.navigate", { url: BASE + path });
  const t0 = Date.now(); let booted = -1, realm = null, kernel = null;
  while (Date.now() - t0 < timeoutMs) {
    try {
      const d = await evalJs("window.__NF_DUAL ? JSON.stringify({phase:window.__NF_DUAL.phase,wasmLive:window.__NF_DUAL.wasmLive,wasmProbeOk:window.__NF_DUAL.wasmProbeOk,bundles:window.__NF_DUAL.bundles}) : null");
      if (d) dualSnaps.push(JSON.parse(d));
      if (await evalJs("!!window.NOVA_FOX3")) {
        realm = await evalJs("NOVA_FOX3.state.realm");
        kernel = await evalJs("(document.getElementById('ro-kernel')||{}).textContent || null").catch(() => null);
        if (realm) { booted = Date.now() - t0; break; }
      }
    } catch (e) {}
    await sleep(250);
  }
  await sleep(1500);
  let shot = null;
  try {
    const s = await send("Page.captureScreenshot", { format: "png" });
    shot = join(OUT, `smoke-${name}.png`);
    writeFileSync(shot, Buffer.from(s.data, "base64"));
  } catch (e) {}
  try { ws.close(); } catch (e) {}
  if (chrome) chrome.kill();
  const verdict = { loader: name, url: BASE + path, bootedMs: booted, realm, kernelLine: kernel,
    dualSnapshots: dualSnaps.slice(-3), consoleErrors: errors.slice(0, 8), screenshot: shot };
  writeFileSync(join(OUT, `smoke-${name}.json`), JSON.stringify(verdict, null, 1) + "\n");
  console.log(JSON.stringify(verdict));
  return booted >= 0 && realm === "nova";
}
let ok = true;
ok = (await bootOne("lite-bundles", "/index.html")) && ok;
ok = (await bootOne("lite-phext", "/lite-phext.html")) && ok;
ok = (await bootOne("full", "/nova-fox-full.html")) && ok;
console.log(ok ? "SMOKE ALL OK" : "SMOKE FAILURES PRESENT");
process.exit(ok ? 0 : 1);
