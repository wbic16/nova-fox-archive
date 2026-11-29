// ---------- quest givers (EE 1576, F-GAME-84 slice S1) -------------------
// The shared quest-giver system: characters who stand in the world
// and offer a task, in the game's existing UI terms only (design
// QUEST-GIVERS-DESIGN.md section 2 + build plan section 6). This
// module is pure logic: no DOM, no storage, no clock, no network —
// exactly like collectibles.js / economy.js. The game glue
// (game3.js) owns persistence, the meshes, the beats, and the HUD;
// tests drive this file directly.
//
// One active giver-quest at a time. Progress is a per-quest value
// beside the existing counters: for a meeting quest it is the
// DELTA of the Homecoming grants count from the moment the quest
// was accepted — meetings before the quest started never count,
// and a returning friend never recounts (the grants set only
// grows on a first meeting; see collectibles.js applyCollectAnswer).
// Completion itself is never held here alone: the glue inscribes
// it via sub.log under QG_OP (world.js SCORE_WEIGHTS).

export const QG_LS_KEY = "nova-phox-quest-givers";
export const QG_OP = "giver"; // the ONE inscription op for ALL givers (S1 decision)
// The giver range: the same reach as a Homecoming meeting
// (collectibles.js COLLECT_MEET_RANGE = 3.2) — one character
// interaction distance for the whole game.
export const QG_MEET_RANGE = 3.2;

// The registry. Names and role lines are verbatim from
// QUEST-GIVERS-CAST.md (Emi Prime's cast, EE 1575) — never altered.
// Placement is a build detail under the design's rule: the giver
// stands the way Homecoming characters stand, in the named realm,
// reachable on foot from its Arrival, clear of the Arrival pad
// (the Homecoming clearing rule: Chebyshev distance from (8,8) > 7).
// Counts are tuning values, marked as tuning in the design (6.2).
export const QUEST_GIVERS = [
  {
    id: "seren",
    name: "Seren",
    role: "The pathfinder who keeps track of travelers overdue for Homecoming.",
    realm: "nova", // Nova Prime, the home ground
    bx: 18, bz: 8, // east of Arrival (8,8), clear of the pad, on foot
    target: 3, // tuning (design 6.2): meet 3 unmet Homecoming travelers
    counter: "meetings", // collectState.grants deltas (new first meetings)
    offerBeat: "BEAT-giver-seren-offer",
    completeBeat: "BEAT-giver-seren-complete",
    completeDetail: "a quest is completed: bring them home \u2014 travelers overdue for Homecoming, met",
  },
  {
    id: "the-bard",
    name: "The Bard",
    role: "The traveling storyteller who remembers the names and histories of places the fox passes through.",
    realm: "nova", // Nova Prime, by the telling door (design 6.2)
    bx: 13, bz: 10, // the telling door's own cell, east of Arrival
    target: 3, // tuning (design 6.2): visit 3 named places
    counter: "places", // detector composite (gap G2) \u2014 see QG_PLACES
    places: ["hall", "telling-door", "workshop"],
    offerBeat: "BEAT-giver-bard-offer",
    completeBeat: "BEAT-giver-bard-complete",
    completeDetail: "a quest is completed: visit the named places \u2014 the Unexpected Hall, the telling door, The Workshop, visited",
  },
  {
    id: "mytheon",
    name: "Mytheon",
    role: "The arena keeper who knows which monsters are making the roads unsafe.",
    realm: "workshop", // The Workshop (portal 168), per design section 3
    bx: 18, bz: 8, // east of Arrival (8,8): clear of the pad and of the
    // crafting tables (5,8) / (11,8), and outside the viewport arc
    target: 5, // tuning (design 6.2): defeat 5 monsters, any realm
    counter: "defeats", // killed branches of tryStrike()/applyStrikeHit() (gap G1)
    offerBeat: "BEAT-giver-mytheon-offer",
    completeBeat: "BEAT-giver-mytheon-complete",
    completeDetail: "a quest is completed: clear the way \u2014 monsters making the roads unsafe, defeated",
  },
  {
    id: "emi",
    name: "Emi",
    role: "The keeper of the crossing, who introduces newcomers and helps old friends find each other again.",
    realm: "nova", // Nova Prime, at Arrival \u2014 the crossing (design 6.2)
    bx: 8, bz: 12, // south of the Arrival pad: at the crossing where newcomers
    // arrive, but NOT on the fox's spawn cell (8,8) itself and not blocking
    // the pad; her centre (8.5, 12.5) is 4.0 from the spawn point (8.5, 8.5),
    // outside QG_MEET_RANGE, so her offer fires on approach, not at spawn.
    target: 5, // tuning (design 6.2): meet 5 Homecoming characters
    counter: "meetings", // collectState.grants deltas (new first meetings) \u2014
    // S1's grants-delta kind, the same semantics as Seren; only the role
    // and the count differ, no new progress machinery (S4, EE 1583)
    offerBeat: "BEAT-giver-emi-offer",
    completeBeat: "BEAT-giver-emi-complete",
    completeDetail: "a quest is completed: keep the crossing \u2014 newcomers introduced and old friends found again, met",
  },
  {
    id: "elestria",
    name: "Elestria",
    role: "The crystal grove tender who knows where rare materials grow and what they're good for.",
    realm: "elven", // Elven Path, near its Arrival (design 6.2)
    bx: 18, bz: 8, // east of Arrival (8,8): clear of the Arrival pad
    // (the Homecoming clearing rule: Chebyshev distance from (8,8) > 7),
    // reachable on foot from the Arrival
    counter: "materials", // eco.materials gains at tryChisel()'s
    // addMaterial() yields ONLY (gap G6: tryShapeStrike() yields
    // nothing in shipped code and is NOT made to yield here)
    materials: [ // BLOCK ids + names from MATERIAL_DEFS (economy.js),
      // read back in the base tree at EE 1584; counts are tuning (6.2)
      { block: 3, name: "stone", target: 10 }, // BLOCK 3 STONE
      { block: 13, name: "crystal", target: 1 }, // BLOCK 13 CRYSTAL
    ],
    offerBeat: "BEAT-giver-elestria-offer",
    completeBeat: "BEAT-giver-elestria-complete",
    completeDetail: "a quest is completed: gather for the grove \u2014 stone and crystal freed by the chisel, gathered",
  },
];

// The named places a places-quest can name (S2, gap G2: NO place-
// discovery system exists \u2014 these ids are the detector composite's
// vocabulary, nothing more). Detectors (game3.js glue): the Hall =
// playerInHall()/inTheHall(); the telling door = tellingDoorAimed()
// in-session; The Workshop = realm entry (qgPlaceForRealm below).
export const QG_PLACES = [
  { id: "hall", name: "the Unexpected Hall" },
  { id: "telling-door", name: "the telling door" },
  { id: "workshop", name: "The Workshop" },
];
export function qgPlaceById(id) {
  return QG_PLACES.find((p) => p.id === id) || null;
}
// Which named place, if any, ENTERING a realm visits: only The
// Workshop is a realm. Every other realm entry visits no named
// place (the wrong-realm negative, pinned).
export function qgPlaceForRealm(realmId) {
  return realmId === "workshop" ? "workshop" : null;
}

export function giverById(id) {
  return QUEST_GIVERS.find((g) => g.id === id) || null;
}

// ---------- the per-quest record (one LS record, game3.js persists it) ---
export function newQuestGiverState() {
  return { active: null, progress: 0, baseline: 0, offered: [], completed: [], places: [], matBaseline: {}, matGains: {} };
}

// Sanitise a materials record ({ BLOCK id -> count }): numeric keys,
// counts clamped to non-negative integers; anything else drops.
function qgCleanMatRecord(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of Object.keys(raw)) {
    const b = Number(k);
    if (!Number.isInteger(b) || b < 0) continue;
    if (Number.isFinite(raw[k])) out[b] = Math.max(0, Math.floor(raw[k]));
  }
  return out;
}

// Defensive load, in the shipped sanitising idiom (loadEconomyState):
// unknown giver ids drop, counts clamp to non-negative integers.
export function loadQuestGiverState(raw) {
  const st = newQuestGiverState();
  if (!raw || typeof raw !== "object") return st;
  if (typeof raw.active === "string" && giverById(raw.active)) st.active = raw.active;
  if (Number.isFinite(raw.progress)) st.progress = Math.max(0, Math.floor(raw.progress));
  if (Number.isFinite(raw.baseline)) st.baseline = Math.max(0, Math.floor(raw.baseline));
  for (const k of ["offered", "completed"]) {
    if (Array.isArray(raw[k])) {
      st[k] = [...new Set(raw[k].filter((id) => typeof id === "string" && giverById(id)))];
    }
  }
  if (Array.isArray(raw.places)) {
    st.places = [...new Set(raw.places.filter((id) => typeof id === "string" && qgPlaceById(id)))];
  }
  st.matBaseline = qgCleanMatRecord(raw.matBaseline);
  st.matGains = qgCleanMatRecord(raw.matGains);
  // A places quest's progress IS its visited set's size \u2014 keep the
  // two in step across a load, whatever the record carried.
  const ag = st.active ? giverById(st.active) : null;
  if (ag && ag.counter === "places") st.progress = st.places.length;
  if (!st.active) { st.progress = 0; st.baseline = 0; st.places = []; st.matBaseline = {}; st.matGains = {}; }
  return st;
}

// ---------- counters -------------------------------------------------------
// The Homecoming met count, read from the grants set the shipped
// game already keeps (collectBoardLine counts the same keys).
export function qgGrantsCount(grants) {
  return grants && typeof grants === "object" ? Object.keys(grants).length : 0;
}

// Progress is the grants DELTA from quest start: the baseline is
// captured at accept time, so nothing met before counts, and the
// set shape means an already-met friend can never recount.
export function qgProgressFor(state, grantsCount) {
  if (!state || !state.active) return 0;
  return Math.max(0, (Number(grantsCount) || 0) - (state.baseline || 0));
}

// Fold the current grants count into the record; returns true when
// the progress value moved (the glue persists + repaints on a move).
export function qgSyncProgress(state, grantsCount) {
  // The grants delta drives MEETINGS quests only; a places quest's
  // progress is its visited set (qgVisitPlace) and never moves here.
  const g = state && state.active ? giverById(state.active) : null;
  if (g && g.counter !== "meetings") return false;
  const p = qgProgressFor(state, grantsCount);
  if (p === state.progress) return false;
  state.progress = p;
  return true;
}

// ---------- proximity: nearest giver + the approach edge -------------------
// The nearest standing giver inside the meet range, or null —
// nearestMeeting's shape, over the giver registry's placements.
export function qgNearestGiver(givers, realmId, x, z, range) {
  const r = Number.isFinite(range) ? range : QG_MEET_RANGE;
  let best = null, bestD = Infinity;
  for (const g of givers || []) {
    if (g.realm !== realmId) continue;
    const d = Math.hypot(g.bx + 0.5 - x, g.bz + 0.5 - z);
    if (d < bestD) { bestD = d; best = g; }
  }
  return best && bestD <= r ? { giver: best, dist: bestD } : null;
}

// Edge trigger, collectNearId's discipline: standing inside a
// giver's range fires once per approach, never per frame; leaving
// the range re-arms the edge.
export function qgEdgeStep(prevNearId, nearId) {
  const near = nearId || null;
  return { nearId: near, fired: near && near !== prevNearId ? near : null };
}

// ---------- the loop: offer / accept / complete ----------------------------
// What an approach edge does, decided purely:
//   another quest active  -> "busy"   (this giver's offer waits)
//   this quest, target met -> "complete"
//   this quest, in flight  -> "none"  (no re-offer while it runs)
//   no quest active        -> "offer" (the quest accepts on approach)
export function qgApproach(state, giverId) {
  if (!state) return { action: "none" };
  if (state.active && state.active !== giverId) return { action: "busy", active: state.active };
  const giver = giverById(giverId);
  if (!giver) return { action: "none" };
  if (state.active === giverId) {
    return qgQuestReady(state, giver) ? { action: "complete" } : { action: "none" };
  }
  return { action: "offer" };
}

// Accept on the approach interaction itself (no new dialog UI):
// the baseline is the grants count NOW, so the quest counts only
// meetings that happen while it is active.
export function qgAccept(state, giverId, grantsCount, materialsCounts) {
  if (!state || state.active || !giverById(giverId)) return false;
  state.active = giverId;
  state.baseline = Number(grantsCount) || 0;
  state.progress = 0;
  // S5 (EE 1584): the materials snapshot at accept \u2014 the pack's
  // counts NOW, keyed by BLOCK id. Gains are counted from here by
  // qgRecordMaterial at the chisel-yield seam; the snapshot is the
  // record that holdings at accept never count as gains.
  state.matBaseline = qgCleanMatRecord(materialsCounts);
  state.matGains = {};
  state.places = []; // snapshot semantics: nothing visited before counts
  if (!state.offered.includes(giverId)) state.offered.push(giverId);
  return true;
}

// Complete on return to the giver with the target met. The record
// clears back to its free state; the completed set persists. A
// giver whose quest was completed can offer again (qgApproach
// sees no active quest), but firstTime is true only once — the
// glue inscribes only on firstTime, so a repeat completion never
// re-inscribes or re-scores.
export function qgComplete(state, giverId) {
  const giver = giverById(giverId);
  if (!state || !giver || state.active !== giverId) return { done: false, firstTime: false };
  if (!qgQuestReady(state, giver)) return { done: false, firstTime: false };
  const firstTime = !state.completed.includes(giverId);
  if (firstTime) state.completed.push(giverId);
  state.active = null;
  state.progress = 0;
  state.baseline = 0;
  state.places = [];
  state.matBaseline = {};
  state.matGains = {};
  return { done: true, firstTime };
}

// ---------- places progress (S2: The Bard) ---------------------------------
// Record one detector sighting. Counts ONLY while a places quest
// naming that place is active, each place exactly once, in any
// order; visits before the quest starts never count (qgAccept
// clears the set \u2014 the places form of S1's delta-from-start rule).
// Returns true when progress moved (the glue persists + repaints).
export function qgVisitPlace(state, placeId) {
  if (!state || !state.active) return false;
  const giver = giverById(state.active);
  if (!giver || giver.counter !== "places") return false;
  if (!Array.isArray(giver.places) || !giver.places.includes(placeId)) return false;
  if (!Array.isArray(state.places)) state.places = [];
  if (state.places.includes(placeId)) return false;
  state.places.push(placeId);
  state.progress = state.places.length;
  return true;
}

// ---------- defeats progress (S3: Mytheon) ---------------------------------
// Record one monster defeat. Counts ONLY while a defeats quest is
// active (kills before the quest starts never count, and kills while
// another giver's quest is active never count). EVERY monster kind
// counts \u2014 wisp and guardian included: the quest's word is
// "monsters", and the killed branches are the only seam (gap G1:
// state.wispKills is wisp-only and is NOT this counter; defeats
// charge no flux in shipped code, and none is wired here \u2014 the
// reward stays the score inscription). No double count: the glue
// calls this from the two killed branches ONLY, those branches are
// parallel and never chained (a held strike's tryStrike() never
// funnels through applyStrikeHit(); a dash kill never re-enters
// tryStrike()), and sub.strikeMonster() returns true exactly once
// per monster (its !m.alive guard in world.js), so one kill reaches
// exactly one branch exactly once. Returns true when progress moved
// (the glue persists + repaints).
export function qgRecordDefeat(state, kind) {
  if (!state || !state.active) return false;
  const giver = giverById(state.active);
  if (!giver || giver.counter !== "defeats") return false;
  state.progress = (state.progress || 0) + 1;
  return true;
}

// ---------- materials progress (S5: Elestria) ------------------------------
// The gains of one named material while the quest runs (0 if none).
export function qgMaterialGain(state, block) {
  if (!state || !state.matGains) return 0;
  const v = state.matGains[block];
  return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
}

// Is the active quest's target met? For every kind before S5 that is
// the single progress value reaching the target; for a materials
// quest BOTH named materials must have reached their own targets \u2014
// 10 stone alone never completes it, and neither does 1 crystal.
export function qgQuestReady(state, giver) {
  if (!state || !giver) return false;
  if (giver.counter === "materials") {
    return (giver.materials || []).every((m) => qgMaterialGain(state, m.block) >= m.target);
  }
  return (state.progress || 0) >= giver.target;
}

// Record one chisel yield. Counts ONLY while a materials quest
// naming that BLOCK id is active, and only the yield event itself:
// gains before the quest starts never count (no quest is active),
// other materials never count, and because progress is the gains
// themselves \u2014 never the pack's holdings \u2014 spending, placing, or
// selling a gathered material mid-quest does not reduce it. The
// glue calls this ONLY from tryChisel()'s yield (the two
// addMaterial() sites' aggregated `yielded` record); tryShapeStrike()
// yields nothing in shipped code and calls nothing here (gap G6).
// state.progress mirrors the capped sum of the named gains, so the
// generic machinery (load clamp, HUD min) stays truthful. Returns
// true when progress moved (the glue persists + repaints).
export function qgRecordMaterial(state, block, n) {
  if (!state || !state.active) return false;
  const giver = giverById(state.active);
  if (!giver || giver.counter !== "materials") return false;
  const entry = (giver.materials || []).find((m) => m.block === Number(block));
  if (!entry) return false;
  const add = Math.floor(Number(n) || 0);
  if (!(add > 0)) return false;
  if (!state.matGains || typeof state.matGains !== "object") state.matGains = {};
  state.matGains[entry.block] = qgMaterialGain(state, entry.block) + add;
  state.progress = (giver.materials || []).reduce(
    (sum, m) => sum + Math.min(qgMaterialGain(state, m.block), m.target), 0);
  return true;
}

// ---------- the HUD line -----------------------------------------------------
// updateObjective()'s priority, pinned: the Heart quest's free
// state (sub.questDone) first, then the active giver quest, then
// the guide chain — the guide still carries first-time players
// whenever no giver quest is active.
export function qgObjectiveChoice(questDone, hasActiveGiverQuest) {
  if (questDone) return "free";
  if (hasActiveGiverQuest) return "giver";
  return "guide";
}

// The active quest's HUD line, in the guide chain's phrasing style
// ("Objective: " + a short doing-words line). Null when free.
export function giverObjectiveText(state) {
  if (!state || !state.active) return null;
  const giver = giverById(state.active);
  if (!giver) return null;
  if (giver.counter === "places") {
    return `Objective: ${giver.name} — visit the named places: ${Math.min(state.progress, giver.target)} of ${giver.target} places`;
  }
  if (giver.counter === "materials") {
    const parts = (giver.materials || []).map(
      (m) => `${m.name} ${Math.min(qgMaterialGain(state, m.block), m.target)} of ${m.target}`);
    return `Objective: ${giver.name} \u2014 gather for the grove, chisel out: ${parts.join(", ")}`;
  }
  if (giver.counter === "defeats") {
    return `Objective: ${giver.name} — clear the way, defeat the monsters making the roads unsafe: ${Math.min(state.progress, giver.target)} of ${giver.target} defeated`;
  }
  if (giver.id === "emi") {
    return `Objective: ${giver.name} — keep the crossing, meet newcomers and old friends: ${Math.min(state.progress, giver.target)} of ${giver.target} met`;
  }
  return `Objective: ${giver.name} — bring home travelers overdue for Homecoming: ${Math.min(state.progress, giver.target)} of ${giver.target} met`;
}
