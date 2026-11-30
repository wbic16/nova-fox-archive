// ---------- player identity: the holographic ID + home (EE 1372) -------------
// PLAYER-IDENTITY-DESIGN.md; fixtures F-GAME-45/46/54/55/56/57/58.
// This module is pure logic: no DOM, no storage, no clock of its
// own — the same discipline as economy.js. The game glue (game3.js)
// owns persistence (localStorage "nova-phox-identity"), the network,
// and the rendering; tests drive this file directly.
//
// The coordinate: expand the username character by character,
// lowercased — a-z via Will's letter table (EE ~1370), digits spell
// out in place, every other character is a separator — then merge
// the DISTINCT expanded words holographically: average their
// Singular atlas positions component-wise (9 components), round
// half up, never below 1.
//
// The expansion emits only 36 possible words, so the 36 atlas
// positions are embedded here as constants. Provenance (EE 1372):
// precomputed ONCE from
//   ~/workspace/custom-skills/exo_singular/scripts/task_coordinate.py
//   + atlas.tsv, via ~/workspace/holographic-ids/atlas36.json
// and verified against the design's ten anchors (unit pins,
// F-GAME-45). No runtime atlas dependency.

export const IDENTITY_LETTER_WORDS = {
  a: "apple", b: "beta", c: "chores", d: "dolphin", e: "epsilon",
  f: "foxtrot", g: "gamma", h: "hell", i: "ink", j: "jaded",
  k: "kick", l: "llama", m: "mother", n: "nothing", o: "octopus",
  p: "pie", q: "quarter", r: "rust", s: "saved", t: "trill",
  u: "uniform", v: "voxel", w: "will", x: "xeet", y: "yellow",
  z: "zebra",
};
export const IDENTITY_DIGIT_WORDS = {
  0: "zero", 1: "one", 2: "two", 3: "three", 4: "four",
  5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine",
};
// word -> [9 components], the Singular atlas positions (see the
// provenance note above; EE 1372).
export const IDENTITY_ATLAS36 = {
  apple: [47, 2, 2, 2, 1, 4, 3, 2, 14],
  beta: [101, 44, 58, 53, 39, 24, 24, 24, 28],
  chores: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  dolphin: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  epsilon: [90, 1, 1, 1, 1, 6, 2, 1, 17],
  foxtrot: [90, 1, 1, 1, 1, 3, 1, 1, 7],
  gamma: [101, 44, 58, 53, 39, 24, 24, 24, 28],
  hell: [6, 5, 6, 7, 7, 7, 5, 9, 5],
  ink: [11, 13, 15, 7, 8, 10, 6, 8, 6],
  jaded: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  kick: [3, 9, 4, 9, 1, 1, 7, 7, 5],
  llama: [20, 20, 21, 21, 20, 21, 21, 20, 26],
  mother: [9, 3, 1, 4, 2, 2, 1, 1, 1],
  nothing: [33, 19, 21, 23, 8, 24, 5, 12, 8],
  octopus: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  pie: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  quarter: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  rust: [66, 2, 2, 2, 2, 3, 2, 2, 4],
  saved: [47, 2, 2, 2, 3, 13, 3, 3, 7],
  trill: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  uniform: [6, 4, 4, 3, 3, 3, 4, 7, 9],
  voxel: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  will: [28, 16, 16, 22, 16, 22, 15, 14, 15],
  xeet: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  yellow: [27, 1, 1, 4, 4, 6, 2, 8, 12],
  zebra: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  zero: [52, 2, 3, 3, 3, 6, 3, 2, 9],
  one: [19, 10, 14, 13, 8, 17, 7, 7, 9],
  two: [20, 7, 7, 7, 7, 13, 7, 6, 9],
  three: [20, 20, 12, 23, 12, 25, 16, 13, 9],
  four: [24, 11, 18, 16, 14, 20, 14, 8, 10],
  five: [13, 5, 29, 7, 6, 10, 12, 7, 12],
  six: [18, 5, 4, 5, 4, 4, 4, 5, 7],
  seven: [26, 4, 3, 5, 4, 12, 5, 5, 6],
  eight: [38, 7, 6, 5, 4, 4, 4, 3, 6],
  nine: [19, 7, 8, 7, 6, 7, 8, 9, 12],
};

// ---------- the coordinate ---------------------------------------------------
// The distinct expanded words of a username, in first-seen order.
export function expandUsername(name) {
  const words = [], seen = new Set();
  for (const ch of String(name || "").toLowerCase()) {
    const w = IDENTITY_LETTER_WORDS[ch] || IDENTITY_DIGIT_WORDS[ch] || null;
    if (w && !seen.has(w)) { seen.add(w); words.push(w); }
  }
  return words;
}
// The holographic merge: component-wise average of the distinct
// words' atlas positions, round half up, never below 1. A name with
// no expandable characters merges no words; it reads as all-ones
// (the floor), never a crash.
export function holographicCoordinate(name) {
  const words = expandUsername(name);
  if (!words.length) return [1, 1, 1, 1, 1, 1, 1, 1, 1];
  const out = [];
  for (let i = 0; i < 9; i++) {
    let sum = 0;
    for (const w of words) sum += IDENTITY_ATLAS36[w][i];
    out.push(Math.max(1, Math.floor(sum / words.length + 0.5)));
  }
  return out;
}
export function formatCoordinate(c) {
  return `${c[0]}.${c[1]}.${c[2]}/${c[3]}.${c[4]}.${c[5]}/${c[6]}.${c[7]}.${c[8]}`;
}
export function parseCoordinate(str) {
  const parts = String(str || "").split(/[/.]/).map((x) => +x);
  if (parts.length !== 9 || parts.some((n) => !Number.isInteger(n) || n < 1)) return null;
  return parts;
}
export function coordsEqual(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === 9 && b.length === 9 &&
    a.every((v, i) => v === b[i]);
}
export function coordSum(c) { return c.reduce((s, v) => s + v, 0); }

// ---------- the epoch ----------------------------------------------------------
// EE 1 = 2026-11-22 00:00:00 CST = unix 1795327200; one epoch is
// 420 seconds (exo_exocortical_epoch).
export const IDENTITY_EE_ORIGIN_UNIX = 1795327200;
export function currentEE(nowMs) {
  const ee = Math.floor((nowMs / 1000 - IDENTITY_EE_ORIGIN_UNIX) / 420) + 1;
  return Math.max(1, ee);
}

// ---------- the ID -------------------------------------------------------------
// Form: $N:EE/coordinate. N is the player's number in the written
// record's purchase order, with Will the root at $1 — the purchase
// board numbers players from 1 (parsePurchaseBoard), so the ID
// number is the board number + 1: the first player is $2.
export function playerIdFor(boardNumber, ee, coord) {
  return `$${boardNumber + 1}:${ee}/${formatCoordinate(coord)}`;
}

// ---------- home registration: the inscription nudge ---------------------------
// A registered home is unique. If the coordinate is already
// registered to another player, the last component rises by 1
// until free (signup order is the caller's read-back order).
// `taken` is a Set of formatCoordinate strings of OTHER players'
// registered homes.
export function registerHome(coord, taken) {
  const out = [...coord];
  while (taken && taken.has(formatCoordinate(out))) out[8] += 1;
  return out;
}
// The choosable space (F-GAME-46; design open item 3 — the world's
// three-digit idiom): nine components, each an integer 1-999.
export const HOME_COMPONENT_MIN = 1;
export const HOME_COMPONENT_MAX = 999;
export function validHomeChoice(c) {
  return Array.isArray(c) && c.length === 9 &&
    c.every((v) => Number.isInteger(v) && v >= HOME_COMPONENT_MIN && v <= HOME_COMPONENT_MAX);
}

// ---------- the written record: identity lines ---------------------------------
// The purchase scroll (BACKEND.purchaseCoord) also carries, per
// player, an identity line: id + home. Append-only like the claim
// lines; the LATEST line per name is the standing record (a home
// change or a burn appends a fresh line, exactly as a claim's
// meaning is its position).
export function identityLine(name, id, home, ts) {
  return `identity|${name}|${id}|${formatCoordinate(home)}|${ts}`;
}
export function parseIdentityBoard(text) {
  const board = new Map();
  for (const ln of String(text || "").split("\n")) {
    const p = ln.split("|");
    if (p[0] !== "identity" || p.length < 5 || !p[2] || p[2][0] !== "$") continue;
    const home = parseCoordinate(p[3]);
    if (!home) continue;
    board.set(p[1], { name: p[1], id: p[2], home, ts: +p[4] || 0 });
  }
  return board;
}
export function registeredHomes(board, exceptName) {
  const taken = new Set();
  for (const [name, row] of board) {
    if (name === exceptName) continue;
    taken.add(formatCoordinate(row.home));
  }
  return taken;
}

// ---------- state ----------------------------------------------------------------
// The client's local copy, in the save (game3.js owns the storage).
// id/n/ee/coord: the issued ID and its parts. home: the registered
// home (an array of 9). homeChosen: the standing home was CHOSEN
// (a selection act), not the default. hardcoreUnlocked: the act of
// choosing has been completed at least once (the Easter egg's
// unlock — earned by the act, kept through resets and burns:
// design open items 5). hardcore: the toggle itself.
// knows168: the tune has been learned (the table reveal, or keying
// it untaught). hasDied / deathMoment: the latest death, captured
// at the death branch before any re-route. visitedLife: the realms
// entered in the life in progress; lastLifeVisited: the ended
// life's frozen set, carried into a rescue visit. rescue: while a
// Joy's-rescue visit is live, { deathRealm } — the designed state
// that carries the silence and the browse-only mode.
export function newIdentityState() {
  return {
    v: 1,
    id: null, n: null, ee: null, coord: null,
    home: null, homeChosen: false,
    hardcoreUnlocked: false, hardcore: false,
    knows168: false,
    hasDied: false, deathMoment: null,
    visitedLife: [], lastLifeVisited: null,
    rescue: null,
  };
}
const idNum = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : d);
function loadCoord(raw) {
  if (!Array.isArray(raw) || raw.length !== 9) return null;
  const c = raw.map((v) => Math.floor(+v));
  return c.every((n) => Number.isFinite(n) && n >= 1) ? c : null;
}
function loadRealmList(raw) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x) => typeof x === "string" && x && x !== "workshop"))];
}
export function loadIdentityState(raw) {
  const s = newIdentityState();
  if (!raw || typeof raw !== "object") return s;
  if (typeof raw.id === "string" && raw.id.startsWith("$")) s.id = raw.id;
  if (Number.isInteger(raw.n) && raw.n >= 2) s.n = raw.n;
  if (Number.isInteger(raw.ee) && raw.ee >= 1) s.ee = raw.ee;
  s.coord = loadCoord(raw.coord);
  s.home = loadCoord(raw.home);
  if (s.id && !s.coord) s.id = null; // an ID without its coordinate is not an ID
  s.homeChosen = !!raw.homeChosen;
  s.hardcoreUnlocked = !!raw.hardcoreUnlocked;
  s.hardcore = !!raw.hardcore;
  s.knows168 = !!raw.knows168;
  s.hasDied = !!raw.hasDied;
  if (raw.deathMoment && typeof raw.deathMoment === "object" &&
      typeof raw.deathMoment.realm === "string") {
    s.deathMoment = {
      realm: raw.deathMoment.realm,
      x: +raw.deathMoment.x || 0, y: +raw.deathMoment.y || 0, z: +raw.deathMoment.z || 0,
      ts: idNum(raw.deathMoment.ts),
    };
  }
  s.visitedLife = loadRealmList(raw.visitedLife);
  s.lastLifeVisited = Array.isArray(raw.lastLifeVisited) ? loadRealmList(raw.lastLifeVisited) : null;
  if (raw.rescue && typeof raw.rescue === "object" &&
      typeof raw.rescue.deathRealm === "string") {
    s.rescue = { deathRealm: raw.rescue.deathRealm };
  }
  return s;
}

// ---------- issuance (F-GAME-45) -------------------------------------------------
// At the generator-grant read-back: the claim has landed, the board
// gives the purchase number, and the ID is issued — N and the
// record entry are one act. An issued ID never changes: a second
// call is a no-op returning the standing ID. Home defaults to the
// holographic coordinate, registered under the nudge.
export function issueIdentity(st, name, boardNumber, nowMs, takenHomes) {
  if (st.id) return st.id;
  if (!Number.isInteger(boardNumber) || boardNumber < 1) return null;
  const coord = holographicCoordinate(name);
  const ee = currentEE(nowMs);
  st.coord = coord;
  st.ee = ee;
  st.n = boardNumber + 1;
  st.id = playerIdFor(boardNumber, ee, coord);
  st.home = registerHome(coord, takenHomes);
  st.homeChosen = false;
  return st.id;
}

// ---------- home (F-GAME-46) -------------------------------------------------------
// Selection is offered to paid players only (the glue gates on the
// entitlement; this helper is the pin-able form of the offer).
export function homeSelectionOffered(st, isPaid) {
  return !!(isPaid && st && st.id);
}
// ---------- the account surface (F-GAME-45, EE 1611 fix) -----------------------
// What a player is shown about his own account, derived ONLY from
// the identity record — never placeholders. An unissued state
// reports issued:false with null fields; the glue renders the
// honest paid-pending / free-tier wording from `paid` + `issued`.
// n/ee fall back to parsing the standing ID string for saves that
// carry the ID without its parts.
export function accountSummary(st, name, isPaid) {
  const issued = !!(st && st.id);
  let n = st && Number.isInteger(st.n) ? st.n : null;
  let ee = st && Number.isInteger(st.ee) ? st.ee : null;
  if (issued && (n === null || ee === null)) {
    const m = /^\$(\d+):(\d+)\//.exec(st.id);
    if (m) { if (n === null) n = +m[1]; if (ee === null) ee = +m[2]; }
  }
  return {
    name: typeof name === "string" ? name : "",
    paid: !!isPaid,
    issued,
    id: issued ? st.id : null,
    n: issued ? n : null,
    ee: issued ? ee : null,
    coord: issued && st.coord ? [...st.coord] : null,
    home: issued && st.home ? [...st.home] : null,
    homeChosen: !!(st && st.homeChosen),
  };
}
export function chooseHome(st, choice, takenHomes) {
  if (!st || !st.id) return { ok: false, reason: "no-id" };
  if (!validHomeChoice(choice)) return { ok: false, reason: "bounds" };
  st.home = registerHome(choice, takenHomes);
  st.homeChosen = true;
  st.hardcoreUnlocked = true; // the act of choosing earns the unlock
  return { ok: true, home: st.home };
}
// Reset: always available to paid players; restores the holographic
// default, re-registered under the nudge if it was taken meanwhile.
export function resetHome(st, takenHomes) {
  if (!st || !st.id || !st.coord) return null;
  st.home = registerHome(st.coord, takenHomes);
  st.homeChosen = false;
  return st.home;
}

// ---------- Hardcore (F-GAME-54/55) --------------------------------------------------
// The settings entry exists only after a completed choice, and
// never for a free-tier player (never offered selection, so the
// unlock never fires).
export function hardcoreEntryVisible(st, isPaid) {
  return !!(isPaid && st && st.hardcoreUnlocked);
}
// The toggle: returns the world.js setter's mode word, so the glue
// is exactly setMonsterCeilingMode(setHardcore(st, on)).
export function setHardcore(st, on) {
  st.hardcore = !!on;
  return st.hardcore ? "hardcore" : "normal";
}
// The burn (design open item 4 reading — Hardcore's stake only):
// on a Hardcore death, a CHOSEN home reverts to the holographic
// default (re-nudged); its registration is released (the caller's
// fresh identity line carries the reverted home). The default
// itself never burns. Returns true when a coordinate burned.
export function burnChosenHome(st, takenHomes) {
  if (!st || !st.home || !st.coord) return false;
  if (coordsEqual(st.home, st.coord)) return false;
  st.home = registerHome(st.coord, takenHomes);
  st.homeChosen = false;
  return true;
}

// ---------- death, the rescue, and lives (F-GAME-55/56/57/58) -----------------------
// Capture first (the golden viewport's held moment): realm, the
// fox's position, the instant — recorded at the death branch,
// BEFORE any re-route. The latest death only: a later death
// replaces the moment.
export function captureDeath(st, realm, x, y, z, ts) {
  st.hasDied = true;
  st.deathMoment = { realm, x, y, z, ts };
}
// One realm entry in the life in progress. The Workshop is never a
// visited place (it is the room browsed from, not a place browsed
// to — and a rescue arrival in it is not a visit "in life").
export function noteVisited(st, realmId) {
  if (!realmId || realmId === "workshop") return;
  if (!st.visitedLife.includes(realmId)) st.visitedLife.push(realmId);
}
// A life begins: at spawn, and at the re-entry that follows a
// death. The first realm entered is its first entry.
export function beginLife(st, realmId) {
  st.visitedLife = [];
  noteVisited(st, realmId);
}
// The death branch's identity act, in the design's order: capture
// the moment; then (Hardcore only) the burn resolves and the ended
// life freezes for the rescue visit; the rescue state is set.
// Normal-mode deaths capture the moment too (the golden viewport
// persists for any player who has died) but neither burn nor
// rescue — their visited set resets at respawn (beginLife, called
// by the glue on the respawn path).
export function applyDeath(st, deathRealm, x, y, z, ts, takenHomes) {
  captureDeath(st, deathRealm, x, y, z, ts);
  if (!st.hardcore) return { burned: false, rescue: false };
  const burned = burnChosenHome(st, takenHomes);
  st.lastLifeVisited = [...st.visitedLife];
  st.visitedLife = [];
  st.rescue = { deathRealm };
  // Design open item 9 reading: the rescue fires on Hardcore death
  // generally — including when nothing burned.
  return { burned, rescue: true };
}
export function clearRescue(st) { st.rescue = null; }

// ---------- Joy's rescue: the hidden coordinate (F-GAME-56) -------------------------
// Which crafting table hides 168 is fixed per player: the component
// sum's parity of the holographic DEFAULT coordinate picks the
// table (an index into the Workshop's table spots, world.js
// CRAFTING_TABLE_SPOTS order). Deterministic, stable across visits.
export function hidingTableIndex(coord) {
  return coordSum(coord) % 2;
}
export function tableShowsTune(st, spotIndex) {
  return !!(st && st.coord && hidingTableIndex(st.coord) === spotIndex);
}
export const IDENTITY_TUNE_LINE = "1 · 6 · 8";
// Knowing 168: set when the reveal is first seen, and when a player
// keys the tune untaught (the dial never gated the tune).
export function noteTuneRevealed(st) { st.knows168 = true; }
export function noteTuneKeyed(st, code) { if (code === 168) st.knows168 = true; }

// ---------- viewports (F-GAME-57/58) --------------------------------------------------
// One viewport per realm visited in the relevant life: the ended
// life in the broken (rescue) visit, the current life in a normal
// presence. The Workshop itself never gets a viewport. The golden
// viewport stands among them for a player who has died at least
// once, holding the LATEST death moment.
export function viewportList(st, broken) {
  const realms = broken ? (st.lastLifeVisited || []) : st.visitedLife;
  const list = realms.map((realmId) => ({ realmId, golden: false }));
  if (st.hasDied && st.deathMoment) {
    list.push({ realmId: st.deathMoment.realm, golden: true });
  }
  return list;
}
// The mode split (EE ~1435, ruled): in the broken state a viewport
// is browse-only — looking, never entering. In a normal presence,
// stepping through crosses to the shown realm's Arrival. The
// golden viewport follows the mode rule (design open item 14
// reading): in a normal presence it is a portal to the death
// realm's Arrival — the moment itself is never re-entered.
export function viewportUse(vp, broken) {
  if (broken) return { mode: "browse" };
  return { mode: "portal", realmId: vp.realmId };
}
// What looking shows: a plain viewport is a live window — the place
// as it stands now, seen from that realm's Arrival. The golden
// viewport holds its moment still: the death realm at the spot
// where the fox fell, frozen (design open item 15 reading).
export function viewportLookView(st, vp) {
  if (vp.golden && st.deathMoment) {
    return {
      realmId: st.deathMoment.realm, at: "death", held: true,
      x: st.deathMoment.x, y: st.deathMoment.y, z: st.deathMoment.z,
    };
  }
  return { realmId: vp.realmId, at: "arrival", held: false, x: null, y: null, z: null };
}
// Placement: the viewports hang in an arc around the waking point
// (the Workshop's Arrival, block 8,8 — world coords 8.5, 8.5), each
// facing the point it rings. Deterministic in the count alone.
export function viewportPlacements(count, cx = 8.5, cz = 8.5, radius = 4.6) {
  const out = [];
  const spread = count <= 1 ? 0 : Math.min(Math.PI * 1.25, (count - 1) * 0.55);
  for (let i = 0; i < count; i++) {
    const th = count <= 1 ? Math.PI : -spread / 2 + (spread * i) / (count - 1);
    const x = cx + radius * Math.sin(th), z = cz - radius * Math.cos(th);
    out.push({ x, z, yaw: Math.atan2(-(cx - x), -(cz - z)) });
  }
  return out;
}
