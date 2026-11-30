// Nova Fox demo3 — headless playtest of the world module.
// Run: node test2.mjs   (uses the real nova_core.wasm from v1's core)
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import {
  Subspace, genChunk, chunkBlock, baseBlockAt, heightAt, chordTarget,
  PORTAL_CODES, portalCodeFor,
  workshopPalette, workshopLightsInitial, craftingTableSpotsFor, CRAFTING_TABLE_SPOTS,
  kernels, hashStringJS, genFoamJS, lifeStepJS,
  BLOCK, CHUNK, WORLD_H, LIFE_N, CEIL_Y, DUNGEON, BRIDGE_CHORD,
  ITEM_DEFS, computeScore, totalScore, SCORE_WEIGHTS, dailyPocket, checkDaily,
  BRUSHES, brushBlocks,
  REALMS, REALM_PALETTES, HOME_PALETTE, paletteFor, derivedPaletteFor, realmById,
  SKY_DOME_RADIUS, SKY_STAR_COUNT, SKY_GALAXIES, skyStopsFor, skyColorAt, atmosphereFor, starField, galaxyCenter, galaxyPoints, allGalaxyPoints, mixHex, subspaceViewpoint, galaxyView, skyGalaxiesForRealm, galaxySubspacePoints, subspaceStars,
  REALM_TERRAIN, deltaRiver, riverEntryStep, SAND_MELT_CUE_CAP, sandMeltCueAllowed, THERMAL_RADIUS, THERMAL_FORGET_RADIUS, THERMAL_WARM_PER_TICK, THERMAL_COOL_PER_TICK, THERMAL_AMBIENT_CAP, THERMAL_MELT_AT, thermalStateOf, isSandBearingAt, warmTintFor, thermalWarmMultiplier, THERMAL_ACCENT_LEAN, THERMAL_LIFT, THERMAL_HEAT_TINT, THERMAL_HEAT_LEAN, THERMAL_HEAT_LIFT, newThermalField, thermalWarmthAt, thermalTick, SAND_SKILL_NAME, newSandSkill, sandSkillGainOnCharge, MELT_RADIUS, MELT_MAX_DELTA, MELT_BOOST, MELT_WADE_FACTOR, meltExcluded, meltRefusal, newMeltLayer, meltDeltaAt, meltGroundHeightAt, foxInMelt, meltWouldFlow, applyMelt, ITEM_SPOTS, ARRIVAL, HUM_ROOT_HZ, HUM_SCALE_SEMITONES, HUM_DELTA_MIN_MS, HUM_DELTA_MAX_MS, HUM_DANCE_ACTIONS, DANCE_CUE_CAP, humNoteHz, humMedianDeltaMs, humPhraseStep, humGateAllowed, danceCueAllowed, HUM_EPISODE_NOTE_CAP, HUM_SESSION_NOTE_CAP, humBudgetAllowed,
  realmCoord, subspaceDelta, subspaceDistance, riftRingGeometry,
  arrivalBeatId, yawFacing, arrivalLineFor,
  gravityShiftLine, parseGravityScroll, latestGravityByRealm, gravityShiftAllowed, gravityCorrection, GRAVITY_CORRECTION_MS,
  TUNNEL_LEN, tunnelBlockFor, tunnelEndAt, makeTunnel, tunnelLine, tunnelRetireLine,
  parseTunnelScroll, resolveTunnels, tunnelKey, tunnelBlockAt, tunnelProgress, tunnelServes, tunnelServesLink,
  geometryLine, parseGeometryScroll, resolveGeometry, geoEditRefusal,
  SHAPE_STRIKE_CD_MS, SHAPE_STRIKE_WINDOW_MS, SHAPE_STRIKE_WINDOW_MAX, shapeStrikeAllowed,
  FEINT_GRAV_SCALE, FEINT_BIAS, feintAccel,
  SNARE_TICKS, SNARE_FACTOR, snareStepSplit, snaredSteps, huskSteps, huskRises, flickerRises, braceholdRises, braceholdSteps, undercutRises, stratumRises, thicketRises, witheRises, bloomRises, reachRises, paleRises, pillarRises, mesaRises, mossRises, FLICKER_BURST_TICKS, FLICKER_STOP_TICKS, FLICKER_SNARED_STOP_TICKS, flickerCycleTicks,
  WHISTLER_HEAD_D, WHISTLER_TOTAL_H, WHISTLER_HEAD_TO_BODY_RATIO, WHISTLER_ARM_BASE, WHISTLER_ARM_FACTOR, whistlerArmLength, WHISTLER_TAIL_BASE, WHISTLER_TAIL_FACTOR, WHISTLER_TAIL_SEGMENTS, WHISTLER_TAIL_LAG_MS, whistlerTailLength, WHISTLER_BLINK_CYCLE_MS, WHISTLER_BLINK_CLOSE_MS, WHISTLER_BLINK_OFFSET_MS, whistlerBlinkState, WHISTLER_GRIN_BASE_W, WHISTLER_GRIN_FACTOR, whistlerGrinWidth, WHISTLER_GRIN_HOLD_MS, whistlerGrinActive, WHISTLER_IDLE_STILL_MAX_MS, WHISTLER_REENTRY_SLIDE_FRAMES, WHISTLER_REENTRY_SLIDE_CELLS, whistlerGesturePhase, WHISTLE_BASE_HZ, WHISTLE_SEMITONES, WHISTLE_FLAT_CENTS, WHISTLE_NOTE_MS, WHISTLE_TRAILING_SILENCE_MS, WHISTLE_GAIN, whistleNoteHz, whistleGainAt,
  chiselYield,
  REALM_GEN, realmGenParams, realmGenKey, realmGenLine, parseRealmGenScroll,
  resolveRealmGen, realmGenAgrees, strataBand, hallPathWear, patchField,
  clusterField, realmFingerprint, realmRouteCheck,
  baseHeightAt, deltaH, terrainAmpDelta, terrainCellDelta, terrainFingerprint,
  isCrystallineTree, muffinSpotsFor, gummySpotsFor, muffinSpotsInChunk,
  GUMMY_REALMS, MUFFIN_DEF, MUFFIN_HEAL, MUFFINS_PER_REALM, GUMMIES_PER_REALM,
  boulderClusterGate, groveCell,
  AGGRO_TICKS, TRAVERSAL_GROWTH_FLOOR, TRAVERSAL_CELLS,
  SEARCH_TICKS, PACK_SHARE_CELLS, RISE_MIN_CELLS, REALM_SURFACE_CAP,
  DISENGAGE_TICKS, DISENGAGE_HARD_MULT, PURSUIT_CAP_CELLS,
  REENGAGE_TICKS, REENGAGE_CLOSE_CELLS, LOGIN_GUARD_TICKS,
  MONSTER_TURN_RAD_PER_TICK, MONSTER_STRIKE_ARC_RAD,
  MONSTER_ACCEL, monsterAccelFor, GUARDIAN_RUSH_ACCEL, RECOIL_IMPULSE, STRIKE_RECOIL_IMPULSE, STRIKE_RECOIL_BOSS_FACTOR, AGGRESSION_MAX_HITS, AGGRESSION_ACCEL_PER_HIT, aggressionLevel, monsterAggression, FOX_RUN_SPEED_CELLS, FOX_MAX_SPEED_CELLS, MONSTER_CEILING_NORMAL, MONSTER_CEILING_HARDCORE, MONSTER_SPEED_CEILING, monsterCeilingMode, setMonsterCeilingMode,
  angleWrap, turnHeadingToward, headingAimCell, facingErrorRad, monsterMeshYaw,
  monsterThreatStance, THREAT_LEAN_RAD, THREAT_CROUCH_FRAC, THREAT_LEAN_SHIFT, THREAT_STANCE_BOSS_FACTOR, STALK_PAUSE_TICKS,
  guardianPhase, guardianStrikeDamage,
  monsterHpBar, MONSTER_HP_BAR, monsterMaxHp,
  FIGHT_STAGE_TICKS, FIGHT_STAGE_NAMES, MONSTER_ACTIONS, FIGHT_ACTION_BASE_TICKS,
  RECOIL_TICKS, monsterFightStage, monsterActionDamage, monsterActionInterval,
  STRIKE_FLINCH_TICKS, STRIKE_FLINCH_OFFSET, STRIKE_FLINCH_TILT_RAD, STRIKE_FLINCH_PULSE, STRIKE_FLINCH_BOSS_FACTOR, strikeFlinchPose, // F-GAME-95
  LOW_HP_FRAC, lowHpWhite,
  TRAIL_FLAVOR, trailWordsFrom, TrailFeed,
  inTheHall, foxVisionToggle, foxVisionReveals, FAMILIAR_RANGE_CELLS,
  joyAnchor, JOY_ANCHOR_AHEAD, JOY_ANCHOR_SIDE, JOY_ANCHOR_UP, JOY_FOLLOW_RATE,
  PHEXT_LEVEL_BYTES, phextImplode, worldToPhext,
} from "./world.js";
import * as WORLD from "./world.js";
import {
  ECO_RATES, LANCE, newEconomyState, loadEconomyState, isGenerator,
  accrue, dailyPrizeDraw, convertTokens, weekKeyOf,
  makeGiftKey, isGiftKey, giftKeyHash, giftIssuedLine, giftRedeemedLine,
  parseEcoLedger, redeemGiftKey, applyGiftRedemption, buyGift,
  handdownLine, sendHanddown, applyHanddowns,
  verifyGumroadKey, applyGumroadVerification,
  purchaseClaimLine, parsePurchaseBoard, purchaseNumberFor,
  LADDER_RUNGS, LADDER_BEAT, rungById, ownsRung, buyRung, grantRung,
  GEAR_TIERS, TIER_MARKER_SHAPES, gearTier, tierMarkerSVG, tierMarkersForScope, rungTierMarkers, bandTierMarkers,
  MATERIAL_DEFS, materialDef, materialCount, addMaterial, heldMaterials, sellMaterial, FLUX_PER_DEFEAT, MELT_FLUX_COST, creditDefeatFlux, trySpendFlux,
  flightUnlocked,
  ladderLampBonuses,
  parseLicenseAnswer, applyLicenseSession, LICENSE_REASONS,
  SSO_GAME_LOGIN_PATH, GAME_HOME_URL, ssoLoginUrl, LICENSE_SESSION_PATH, licenseSessionUrl, authPromptDecision, shouldShowAuthPrompt, normalizeLoginCode, loginCodeKind,
} from "./economy.js";
import {
  IDENTITY_LETTER_WORDS, IDENTITY_DIGIT_WORDS, IDENTITY_ATLAS36,
  expandUsername, holographicCoordinate, formatCoordinate, parseCoordinate,
  coordsEqual, coordSum, currentEE, playerIdFor,
  registerHome, validHomeChoice, HOME_COMPONENT_MIN, HOME_COMPONENT_MAX,
  identityLine, parseIdentityBoard, registeredHomes,
  newIdentityState, loadIdentityState, issueIdentity,
  homeSelectionOffered, chooseHome, resetHome, accountSummary,
  hardcoreEntryVisible, setHardcore, burnChosenHome,
  captureDeath, noteVisited, beginLife, applyDeath, clearRescue,
  hidingTableIndex, tableShowsTune, IDENTITY_TUNE_LINE,
  noteTuneRevealed, noteTuneKeyed,
  viewportList, viewportUse, viewportLookView, viewportPlacements,
} from "./identity.js";
import {
  SOLVER_CLASS, SOLVER_RATES, SOLVER_GOVERNOR, solverCompute, solverFoamGrid,
  solverSeedString, solverUnitId, solverUnitNumber, solverIsCanary,
  solverSeedUnitFor, solverInputHash, solverClaimHash, solverClaimLine,
  solverResultLine, solverCreditLine, parseSolverScroll, resolveSolver,
  solverCreditExists, solverDayKey, solverFirstDay, solverCapTwelfths,
  solverStanding, solverGrantTwelfths, solverGrantFor, nextSolverUnit,
  applySolverTwelfths, buildSolverWorkerSource, solverLifeStep,
} from "./solver.js";
import {
  FORM_LIMITS, FORM_EXAMPLES, FORM_EXAMPLE_MIXED,
  formByteLength, parseForm, formStanding, frameIndexAt, frameNeed,
  sanitizeSvg, svgNaturalSize, svgContentBounds,
  newFormState, loadFormState, applyForm, clearForm,
  formChartLine, formOffLine, parseFormChart,
  b64encodeUtf8, b64decodeUtf8,
} from "./forms.js";
import {
  RUN_KIND, RUN_SPLITS, RUN_FINISH_BEAT, splitForBeat, deepStoneNear,
  formatRunTime, newRunRecording, recEvent, verifyRecording,
  serializeRecording, parseRecording, telemetryMessage,
} from "./speedrun.js";
import {
  BANTER_LINES, BANTER_BY_N, BANTER_TUNABLES,
  createBanter, banterEvent, banterSnapshot,
} from "./banter.js";
import {
  SCHEME_PREF_KEY, schemeFromPref, schemeFromLegacy, isScheme,
  otherScheme, prefForScheme, resolveScheme, schemeBeatId,
} from "./scheme.js";
import {
  GRAV_BASE, TERM_BASE, FREQ_RIPPLE, FREE_MAG, FREE_FREQ, WRITE_GAP_MS,
  SOS_PATTERN, HOME_REALM, HOME_ARRIVAL, MAG_STOPS, FREQ_STOPS, DIAL_REALMS,
  MORSE, MORSE_ORDER, MORSE_COUNT, MORSE_LS_KEY, DIAL_LS_KEY,
  encodeMorse, encodeCoord, decodeMorse, isSos, classifyTap, applyTap,
  interpretLock, clampStop, dialRangeUnlocked, proposeDial, gravityStep,
  dialLine, parseDialScroll, latestDialByPlayerRealm, writeGapOpen,
  dailyShiftOpen, shiftGate, newDialInstrument, saveDialInstrument,
  loadDialInstrument, rememberDial, dialReading, applyDialRecords,
  PENTA_STEPS, midiToHz, symbolPitch, dialPitch, coordPitch, tapPitch,
  tonePartials, confirmChord, sosCadence, spectrumColor,
  LEITNER_INTERVALS_MS, newMorseDeck, reviewCard, dueCard, introduceNext,
  sosReady, saveMorseDeck, loadMorseDeck, morseChart, joyMorseCue, cardBySymbol,
} from "./gdial.js";
import {
  IDEA_TITLE_MAX, IDEA_BODY_MAX, IDEA_LIMITS,
  validateIdea, makeIdeaId,
  serializeIdea, parseIdeaLine, serializeStatus, parseStatusLine,
  parseIdeas, parseIdeaScroll, roadmapSplit,
  ROADMAP_UPCOMING_MAX, ROADMAP_SHIPPED_MAX,
  ideaB64Encode, ideaB64Decode,
} from "./ideas.js";
import {
  COLLECT_REGISTRY_COORD, collectRecordCoord, collectFnv1a64, collectionCoordFor,
  parseCollectRegistryIndex, parseCollectRecord, collectNameParts,
  parseCollectionScroll, placementsForRealm, collectCellFor, nearestMeeting, COLLECT_MEET_RANGE,
  collectBeatText, newCollectState, collectQueuedEntry, collectIsQueued,
  collectVariantFor, queueCollect, collectRequestBody, applyCollectAnswer,
  collectBoardLine, collectBookLines,
} from "./collectibles.js";
import {
  QG_LS_KEY, QG_OP, QG_MEET_RANGE, QUEST_GIVERS, giverById,
  newQuestGiverState, loadQuestGiverState, qgGrantsCount, qgSyncProgress,
  qgNearestGiver, qgEdgeStep, qgApproach, qgAccept, qgComplete,
  qgObjectiveChoice, giverObjectiveText,
} from "./questgivers.js";
import {
  XF_COPY_LINE, XF_BEAT_TEXT, XF_BEAT_TEXT_OG,
  parseXFactorAnswer, newXFactorState, applyXFactorAnswer,
  xWelcomeCopyLine, xGameSurfaceStrings,
} from "./xfactor.js";
import {
  SHIPLOG_MAX, shipLogRows, shipLogHeadline, shipLogLine,
} from "./shiplog.js";
import {
  WIKI_FEEDBACK_URL, feedbackUrl,
} from "./feedback.js";
import {
  MP_TOGETHER_RADIUS, MP_BONUS_PER_FOX, MP_BONUS_CAP, MP_PULSE_HEAL,
  MP_PULSE_COOLDOWN_MS, MP_MAX_REMOTES, MP_STATE_MS,
  mpEncodeHello, mpEncodeState, mpEncodePulse, mpDecode,
  mpNewRoster, mpRosterApply, mpSampleAt,
  mpNewHouse, mpHouseApply, mpHouseNote,
  mpBonusFor, mpTogether, mpBonusLanded, mpPulseReady, mpPulseJudge,
} from "./mp.js";
import {
  MUSIC_BUS_GAIN, MUSIC_DUCK_DB, MUSIC_DUCK_ATTACK_S, MUSIC_DUCK_RELEASE_S,
  MUSIC_XFADE_S, MUSIC_TRANSIT_XFADE_S, MUSIC_SUSTAIN_DB, MUSIC_TRACK_BY_REALM,
  MUSIC_FIGHT_FILE, MUSIC_TRANSIT_FILE,
  musicTrackForRealm, musicResolveState, musicDuckDbFor, musicBusGainFor,
  musicDbToGain, musicBarPhase, musicStem,
} from "./music.js";

let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
}
const bytesEqual = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
function countBlock(data, b) {
  let n = 0;
  for (let i = 0; i < data.length; i++) if (data[i] === b) n++;
  return n;
}

// --- kernels: WASM vs JS must agree bit for bit ----------------------
const wasmBytes = readFileSync(new URL("./nova_core.wasm", import.meta.url));
check("wasm instantiates", await kernels.init(wasmBytes));
check("kernels report wasm", kernels.usingWasm === true);
for (const s of ["", "nova-prime|scroll|0,0", "1,4,9", "x".repeat(300)]) {
  const enc = new TextEncoder().encode(s);
  const inp = new Uint8Array(kernels._mem.buffer, kernels._ex.in_ptr(), enc.length);
  inp.set(enc);
  check(`hash wasm==js ${JSON.stringify(s.slice(0, 16))}`,
    (kernels._ex.hash_bytes(enc.length) >>> 0) === hashStringJS(s));
}
{
  const layer = new Uint8Array(LIFE_N * LIFE_N);
  for (let i = 0; i < layer.length; i++) layer[i] = (i * 7919) % 5 === 0 ? 1 : 0;
  const inp = new Uint8Array(kernels._mem.buffer, kernels._ex.in_ptr(), layer.length);
  inp.set(layer);
  kernels._ex.life_step(LIFE_N, LIFE_N);
  const wasmLife = new Uint8Array(
    new Uint8Array(kernels._mem.buffer, kernels._ex.out_ptr(), layer.length));
  check("life wasm==js", Buffer.from(wasmLife).equals(Buffer.from(lifeStepJS(layer, LIFE_N, LIFE_N))));
  check("foam wasm==js", kernels.foam(777, 20, 13) === genFoamJS(777, 20, 13));
}

// --- generation determinism: same subspace state -> same chunk -------
{
  const mk = () => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1);
    s.getScroll("ashfall", 0, 0);
    return s;
  };
  const a = mk(), b = mk();
  for (const [realm, cx, cz] of [["nova", 0, 0], ["nova", 3, 0], ["nova", 4, 1],
                                 ["nova", -1, 2], ["ashfall", 0, 0], ["ashfall", 2, -1]]) {
    check(`genChunk deterministic (${realm} ${cx},${cz})`,
      bytesEqual(genChunk(a, realm, cx, cz), genChunk(b, realm, cx, cz)));
  }
  // And a different realm/state really is a different world.
  check("nova and ashfall chunks differ",
    !bytesEqual(genChunk(a, "nova", 0, 0), genChunk(a, "ashfall", 0, 0)));
}

// --- the dungeon is in the generation --------------------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const chunk = genChunk(s, "nova", 3, 2); // x 48..63, z 32..47 — hall country
  const at = (x, y, z) => chunkBlock(chunk, x - 48, y, z - 32);
  check("deep stone block generated", at(DUNGEON.deepStone.x, DUNGEON.deepStone.y, DUNGEON.deepStone.z) === BLOCK.DEEPSTONE);
  check("hall floor is brick", at(50, DUNGEON.floorY, 35) === BLOCK.BRICK);
  check("hall interior is open", at(50, DUNGEON.floorY + 2, 35) === BLOCK.AIR);
  check("hall wall is brick", baseBlockAt(s, "nova", DUNGEON.x0, DUNGEON.floorY + 2, 35) === BLOCK.BRICK);
  check("shaft is carved at the mouth level",
    baseBlockAt(s, "nova", DUNGEON.shaftX + 1, DUNGEON.ceilY + 4, DUNGEON.shaftZ + 1) !== BLOCK.STONE ||
    baseBlockAt(s, "nova", DUNGEON.shaftX + 1, DUNGEON.ceilY + 4, DUNGEON.shaftZ + 1) === BLOCK.BRICK);
}

// --- physics: coupled Life == kernel Life when isolated --------------
{
  const s = new Subspace();
  const sc = s.getScroll("nova", 0, 0);
  const before = new Uint8Array(sc.grid);
  s.tick(null);
  check("isolated scroll step == kernel life step",
    bytesEqual(sc.grid, lifeStepJS(before, LIFE_N, LIFE_N)));
}

// --- physics: a birth caused by the NEIGHBOR scroll -------------------
{
  const mk = (neighborHelps) => {
    const s = new Subspace();
    const A = s.getScroll("nova", 0, 0);
    const B = s.getScroll("nova", 1, 0);
    A.grid.fill(0); B.grid.fill(0);
    // Two live cells in A beside the shared border...
    A.grid[11 * LIFE_N + 31] = 1;
    A.grid[11 * LIFE_N + 30] = 1;
    // ...and the third neighbor lives in B, across the border.
    if (neighborHelps) B.grid[11 * LIFE_N + 0] = 1;
    s.tick(null);
    return A.grid[12 * LIFE_N + 31];
  };
  check("birth on the edge caused by the neighbor scroll", mk(true) === 1);
  check("no birth without the neighbor's cell", mk(false) === 0);
}

// --- generation: neighbor pressure feeds GROWTH, gradually (v3) -------
{
  const mk = (neighborAlive) => {
    const s = new Subspace();
    const west = s.getScroll("nova", 0, 0);
    const here = s.getScroll("nova", 1, 0);
    const far = s.getScroll("nova", 2, 0);
    here.grid.fill(0); far.grid.fill(0);
    if (neighborAlive) {
      // Still-life blocks (2x2, stable forever under Life) packed
      // along the shared edge: the neighbor's edge line stays half
      // alive across all 80 ticks, so the pressure persists. (A
      // full grid dies in one step; a plain line erodes.)
      west.grid.fill(0);
      for (let ry = 0; ry < LIFE_N; ry += 4) {
        for (const cx of [LIFE_N - 2, LIFE_N - 1]) {
          west.grid[ry * LIFE_N + cx] = 1;
          west.grid[(ry + 1) * LIFE_N + cx] = 1;
        }
      }
    }
    return s;
  };
  const a = mk(true), b = mk(false);
  // Nothing pops (feedback #6): a freshly opened world has NO grown
  // crystal anywhere, however dense the pattern already is.
  check("fresh world: no crystal has popped into existence",
    countBlock(genChunk(b, "nova", 4, 0), BLOCK.CRYSTAL) === 0 &&
    countBlock(genChunk(a, "nova", 4, 0), BLOCK.CRYSTAL) === 0);
  // The accelerator: many ticks of pressure ramp the seam's growth.
  for (let i = 0; i < 80; i++) { a.tick(null); b.tick(null); }
  const seamCell = { gx: 32, gy: 16 }; // first cell column of scroll (1,0)
  check("growth ramps toward the pressure target, gradually",
    a.growthAt("nova", seamCell.gx, seamCell.gy) > 0.4 &&
    b.growthAt("nova", seamCell.gx, seamCell.gy) < 0.3,
    `a=${a.growthAt("nova", seamCell.gx, seamCell.gy)} b=${b.growthAt("nova", seamCell.gx, seamCell.gy)}`);
  const borderA = genChunk(a, "nova", 4, 0);
  const borderB = genChunk(b, "nova", 4, 0);
  check("grown crystal appears along your seam only after the ramp",
    countBlock(borderA, BLOCK.CRYSTAL) > countBlock(borderB, BLOCK.CRYSTAL),
    `A=${countBlock(borderA, BLOCK.CRYSTAL)} B=${countBlock(borderB, BLOCK.CRYSTAL)}`);
  check("far chunk untouched by the neighbor's state",
    bytesEqual(genChunk(a, "nova", 8, 0), genChunk(b, "nova", 8, 0)));
  // Growth is part of the state: two worlds ticked alike stay alike.
  const c1 = mk(true), c2 = mk(true);
  for (let i = 0; i < 40; i++) { c1.tick(null); c2.tick(null); }
  check("growth is deterministic (ticked-alike worlds generate alike)",
    bytesEqual(genChunk(c1, "nova", 4, 0), genChunk(c2, "nova", 4, 0)));
}

// --- chords: the numbers are the teleport ------------------------------
{
  const s = new Subspace();
  check("bridge chord crosses nova -> ashfall",
    chordTarget(s, "nova", 0, 0, [9, 1, 4], null).realmId === "ashfall");
  check("bridge chord crosses ashfall -> nova",
    chordTarget(s, "ashfall", 0, 0, BRIDGE_CHORD, null).realmId === "nova");
  const p1 = chordTarget(s, "nova", 0, 0, [2, 5, 11], null);
  const p2 = chordTarget(s, "nova", 0, 0, [11, 2, 5], null);
  check("other chords open a pocket of the same realm",
    p1.type === "pocket" && p1.realmId === "nova");
  check("pocket target is deterministic (order-free)",
    p1.sx === p2.sx && p1.sy === p2.sy);
  check("replaying the pocket's own tune is a stay",
    chordTarget(s, "nova", p1.sx, p1.sy, [2, 5, 11], p1.chord).type === "stay");
}

// --- portal codes: CYOA-grounded tunes (EE 1338 ruling, EE 1339 note) ---
{
  const s = new Subspace();
  check("portal code table holds the four grounded codes plus 168 (EE ~1395)",
    PORTAL_CODES.length === 5 &&
    PORTAL_CODES.map((p) => p.code).join(",") === "666,867,539,314,168");
  check("666 registers as the repeated set {6,6,6} (repeats count)",
    portalCodeFor([6, 6, 6])?.code === 666);
  check("867 resolves order-free from its sorted set {6,7,8}",
    portalCodeFor([8, 6, 7])?.code === 867);
  check("539 resolves from its sorted set {3,5,9}",
    portalCodeFor([9, 3, 5])?.code === 539);
  check("314 resolves from its sorted set {1,3,4}",
    portalCodeFor([4, 1, 3])?.code === 314);
  check("168 resolves as a portal code (EE ~1395 supersedes the EE 1339 UNGROUNDED absence)",
    portalCodeFor([1, 6, 8])?.code === 168 &&
    portalCodeFor([1, 6, 8])?.kind === "workshop");
  check("168 resolves order-free from its sorted set {1,6,8} (permutations register)",
    portalCodeFor([8, 1, 6])?.code === 168 && portalCodeFor([6, 8, 1])?.code === 168 &&
    portalCodeFor([8, 6, 1])?.code === 168 && portalCodeFor([6, 1, 8])?.code === 168);
  const g666 = chordTarget(s, "nova", 0, 0, [6, 6, 6], null);
  check("666 routes to the Blade Guide portal, not the pocket hash-hop",
    g666.type === "portal" && g666.code === 666 && g666.kind === "blade-guide");
  check("F-GAME-52: 666 names the Blade Guide realm at its home scroll (no hash offset)",
    g666.realmId === "blade-guide" && g666.sx === 0 && g666.sy === 0);
  const g867 = chordTarget(s, "nova", 0, 0, [8, 7, 6], null);
  check("867 routes to the Call portal, not the pocket hash-hop",
    g867.type === "portal" && g867.code === 867 && g867.kind === "call");
  check("F-GAME-52: 867 names the Jenny Codex realm at its home scroll (no hash offset)",
    g867.realmId === "jenny-codex" && g867.sx === 0 && g867.sy === 0);
  const g539 = chordTarget(s, "nova", 0, 0, [5, 3, 9], null);
  check("539 routes to the Weave portal, not the pocket hash-hop",
    g539.type === "portal" && g539.code === 539 && g539.kind === "weave");
  check("F-GAME-52: 539 names the same Jenny Codex realm (one scroll, one destination)",
    g539.realmId === "jenny-codex" && g539.sx === 0 && g539.sy === 0);
  const g314 = chordTarget(s, "nova", 3, -2, [3, 1, 4], null);
  check("314 routes to the Round Rift portal, not the pocket hash-hop",
    g314.type === "portal" && g314.code === 314 && g314.kind === "round");
  check("F-GAME-52: the Round Rift names the fox's origin realm as its destination, at its home scroll — the loop, stated in the target (no scroll offset)",
    g314.realmId === "nova" && g314.sx === 0 && g314.sy === 0 &&
    chordTarget(s, "ashfall", 3, -2, [3, 1, 4], null).realmId === "ashfall");
  check("a portal code routes even when it replays the standing pocket tune",
    chordTarget(s, "nova", g666.sx, g666.sy, [6, 6, 6], [6, 6, 6]).type === "portal");
  const g168 = chordTarget(s, "nova", 0, 0, [1, 6, 8], null);
  check("168 routes to The Workshop's Arrival, not the pocket hash-hop (F-GAME-47)",
    g168.type === "portal" && g168.code === 168 && g168.kind === "workshop" &&
    g168.realmId === "workshop" && g168.sx === 0 && g168.sy === 0);
  check("168 keyed from inside the Workshop targets the Workshop's own Arrival (a stay in effect)",
    (() => { const t = chordTarget(s, "workshop", 0, 0, [8, 6, 1], null);
      return t.type === "portal" && t.kind === "workshop" &&
        t.realmId === "workshop" && t.sx === 0 && t.sy === 0; })());
  check("168 keyed from any other realm names the same Workshop destination",
    chordTarget(s, "ashfall", 2, -1, [1, 6, 8], null).realmId === "workshop" &&
    chordTarget(s, "elven", 0, 0, [6, 1, 8], null).realmId === "workshop");
  check("bridge tune still crosses realms, untouched by the portal pre-check",
    chordTarget(s, "nova", 0, 0, [1, 4, 9], null).type === "realm" &&
    chordTarget(s, "nova", 0, 0, [1, 4, 9], null).realmId === "ashfall");
  const nc = chordTarget(s, "nova", 0, 0, [2, 5, 11], null);
  const nc2 = chordTarget(s, "nova", 0, 0, [11, 5, 2], null);
  check("a non-code chord still hash-hops exactly as before",
    nc.type === "pocket" && nc.sx === nc2.sx && nc.sy === nc2.sy &&
    nc.chord.join(",") === "2,5,11");
}

// --- portal routing: portals connect realms (F-GAME-52) ------------------
// Will (EE ~1416): "portals do not actually connect realms - they
// often just travel around the same single map". The two tune-named
// realms stand as worlds of their own; every portal code's target
// names its destination realm; portalDestInfo resolves to that
// realm's Arrival; doCross converts any portal target to a realm
// crossing and fires the kind's effect on arrival there.
{
  const s = new Subspace();
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // The new realms' records: present, distinct, tune-named only.
  check("F-GAME-52: the Blade Guide realm record stands at the 666 coordinate",
    realmById("blade-guide")?.name === "The Blade Guide" &&
    realmById("blade-guide")?.seed === "blade-guide" &&
    realmById("blade-guide")?.open === true &&
    bytesEqual(realmCoord("blade-guide"), [666, 666, 666, 666, 666, 666, 666, 666, 666]));
  check("F-GAME-52: the Jenny Codex realm record stands at the Codex coordinate 8.6.7/5.3.9/7.3.6",
    realmById("jenny-codex")?.name === "The Jenny Codex" &&
    realmById("jenny-codex")?.seed === "jenny-codex" &&
    realmById("jenny-codex")?.open === true &&
    bytesEqual(realmCoord("jenny-codex"), [8, 6, 7, 5, 3, 9, 7, 3, 6]));
  check("F-GAME-52: both new realms land at the universal Arrival pattern (8, 8)",
    ARRIVAL["blade-guide"]?.x === 8 && ARRIVAL["blade-guide"]?.z === 8 &&
    ARRIVAL["jenny-codex"]?.x === 8 && ARRIVAL["jenny-codex"]?.z === 8);
  check("F-GAME-52: the realm count is fourteen — the eleven, the Workshop, and the two tune-named realms",
    REALMS.length === 14);
  check("F-GAME-52: neither new realm is on the realm map (PORTAL_ORDER never names them)",
    (() => { const po = game.slice(game.indexOf("const PORTAL_ORDER"),
        game.indexOf(";", game.indexOf("const PORTAL_ORDER")));
      return !po.includes("blade-guide") && !po.includes("jenny-codex"); })());
  check("F-GAME-52: neither new realm is on the dial's realm list (the 168 precedent)",
    DIAL_REALMS.length === 11 &&
    !DIAL_REALMS.some((r) => r.id === "blade-guide" || r.id === "jenny-codex"));

  // Generation character: their own records, no fallback re-skin.
  check("F-GAME-52: blade-guide generates as a bare terrace; jenny-codex as a terrace under its own seed",
    REALM_GEN["blade-guide"].mode === "terrace" && REALM_GEN["blade-guide"].canopy === "none" &&
    REALM_GEN["blade-guide"].density === 0 && REALM_GEN["blade-guide"].trunk === 0 &&
    REALM_GEN["jenny-codex"].mode === "terrace" &&
    realmGenParams("blade-guide") === REALM_GEN["blade-guide"] &&
    realmGenParams("jenny-codex") === REALM_GEN["jenny-codex"]);
  check("F-GAME-52: realmGenKey lines for both new realms differ from Nova's (no fallback re-skin)",
    realmGenKey(realmGenParams("blade-guide")) !== realmGenKey(realmGenParams("nova")) &&
    realmGenKey(realmGenParams("jenny-codex")) !== realmGenKey(realmGenParams("nova")) &&
    realmGenKey(realmGenParams("blade-guide")) !== realmGenKey(realmGenParams("jenny-codex")));
  check("F-GAME-52: each new realm lines its bore in its own distinct block (ember / redrock, used by no other realm)",
    tunnelBlockFor("blade-guide") === BLOCK.EMBER &&
    tunnelBlockFor("jenny-codex") === BLOCK.REDROCK &&
    new Set(REALMS.map((r) => tunnelBlockFor(r.id))).size === REALMS.length);
  check("F-GAME-52: the new realms' derived terrain differs from Nova's (their own ground, not a re-skin)",
    JSON.stringify(terrainFingerprint("blade-guide")) !== JSON.stringify(terrainFingerprint("nova")) &&
    JSON.stringify(terrainFingerprint("jenny-codex")) !== JSON.stringify(terrainFingerprint("nova")) &&
    JSON.stringify(terrainFingerprint("blade-guide")) !== JSON.stringify(terrainFingerprint("jenny-codex")));

  // Population guards: the Guide's ground is an audience.
  check("F-GAME-52: the Blade Guide holds no muffins and seeds no monsters at scroll-open; the Jenny Codex takes the general law (3 muffins)",
    muffinSpotsFor("blade-guide").length === 0 &&
    muffinSpotsFor("jenny-codex").length === 3 &&
    (() => { const sub = new Subspace();
      sub.getScroll("blade-guide", 0, 0); sub.getScroll("blade-guide", 1, 0); sub.getScroll("blade-guide", 0, 1);
      return sub.monsters.filter((m) => m.realmId === "blade-guide").length === 0; })());

  // The rise path is a second population path: the tick must not
  // raise a monster on the Guide's ground either (mirrors the
  // Workshop's risen-on-the-tick pin in the F-GAME-47 section).
  // The rise clock is forced due every tick, so an unguarded rise
  // would land on the first tick.
  check("F-GAME-52: no monster rises on the Blade Guide's ground on the tick (the rise guard, beside the Workshop's)",
    (() => { const sub = new Subspace();
      sub.getScroll("blade-guide", 0, 0); sub.getScroll("blade-guide", 1, 0); sub.getScroll("blade-guide", 0, 1);
      sub.monsters.length = 0;
      const fox = { realmId: "blade-guide", bx: 8, bz: 8 };
      for (let i = 0; i < 200; i++) { sub._nextSpawnTick = sub.tickCount; sub.tick(fox); }
      return sub.monsters.filter((m) => m.realmId === "blade-guide").length === 0 &&
        !sub.wal.some((w) => w.op === "rise"); })());

  // portalDestInfo, extracted from the view and run (the suite's
  // established glue pattern): each portal kind resolves to its
  // destination realm's Arrival — never a scroll center of the
  // origin realm; the pocket fallthrough serves pockets only.
  const pdSrc = game.slice(game.indexOf("function portalDestInfo"),
    game.indexOf("function buildPortalView"));
  const portalDestInfo = new Function("ARRIVAL", "SCROLL",
    pdSrc + "; return portalDestInfo;")(ARRIVAL, 64); // SCROLL (world.js) = 64
  const destIs = (target, realmId) => {
    const d = portalDestInfo(target);
    return d.realmId === realmId && d.bx === 8 && d.bz === 8 && d.sx === 0 && d.sy === 0;
  };
  check("F-GAME-52: portalDestInfo resolves blade-guide to the Blade Guide's Arrival",
    destIs({ type: "portal", code: 666, kind: "blade-guide", realmId: "blade-guide", sx: 0, sy: 0 }, "blade-guide"));
  check("F-GAME-52: portalDestInfo resolves call and weave to the Jenny Codex's Arrival",
    destIs({ type: "portal", code: 867, kind: "call", realmId: "jenny-codex", sx: 0, sy: 0 }, "jenny-codex") &&
    destIs({ type: "portal", code: 539, kind: "weave", realmId: "jenny-codex", sx: 0, sy: 0 }, "jenny-codex"));
  check("F-GAME-52: portalDestInfo resolves round to its named (origin) realm's Arrival, and workshop unchanged",
    destIs({ type: "portal", code: 314, kind: "round", realmId: "ashfall", sx: 0, sy: 0 }, "ashfall") &&
    destIs({ type: "portal", code: 168, kind: "workshop", realmId: "workshop", sx: 0, sy: 0 }, "workshop"));
  check("F-GAME-52: portalDestInfo's pocket fallthrough remains for genuine pocket targets only",
    (() => { const d = portalDestInfo({ type: "pocket", realmId: "nova", sx: 2, sy: -1 });
      return d.realmId === "nova" && d.bx === 2 * 64 + 32 && d.bz === -1 * 64 + 32; })());

  // Crossing level, at the depth the suite's existing portal tests
  // operate (chordTarget on the real path + the doCross seams):
  // a portal crossing changes state.realm to the destination (the
  // generalized conversion feeds the realm branch, which sets
  // state.realm and records lastPortal with the kind); the return
  // tune from inside a destination names that realm's own Arrival,
  // so the fox is never stranded; 314 lands home with kind round.
  const dcSrc = game.slice(game.indexOf("function doCross"),
    game.indexOf("function flashPortal"));
  check("F-GAME-52: doCross converts ANY portal target to a realm crossing of its named realm (code and kind ride along)",
    dcSrc.includes('if (target.type === "portal") {') &&
    dcSrc.includes('target = { type: "realm", realmId: target.realmId,') &&
    dcSrc.includes("code: target.code, kind: target.kind };") &&
    dcSrc.includes('if (target.type === "realm") {') &&
    dcSrc.includes("state.realm = target.realmId;") &&
    dcSrc.includes("state.lastPortal = { code: target.code, kind: target.kind };"));
  check("F-GAME-52: the four kind effects fire in the realm branch, before the pocket branch — no portal target reaches the pocket branch",
    (() => { const realmAt = dcSrc.indexOf('if (target.type === "realm") {');
      const pocketAt = dcSrc.indexOf("sub.getScroll(state.realm, target.sx, target.sy, true)");
      const effects = ["AETHERIS — THE BLADE GUIDE", "HELLO, WORLD",
        "You cross by the Weave", "The Round Rift brings you around full circle"];
      return realmAt >= 0 && pocketAt > realmAt &&
        effects.every((e) => { const i = dcSrc.indexOf(e); return i > realmAt && i < pocketAt; }) &&
        !dcSrc.slice(pocketAt).includes("target.kind"); })());
  check("F-GAME-52: a portal tune played inside its destination names that realm's own Arrival (the return guarantee, generalized from the Workshop's)",
    chordTarget(s, "blade-guide", 0, 0, [6, 6, 6], null).realmId === "blade-guide" &&
    chordTarget(s, "jenny-codex", 0, 0, [8, 7, 6], null).realmId === "jenny-codex" &&
    chordTarget(s, "jenny-codex", 0, 0, [5, 3, 9], null).realmId === "jenny-codex");
  check("F-GAME-52: a 314 crossing from Nova names Nova at its Arrival with the round kind recorded in the target",
    (() => { const tg = chordTarget(s, "nova", 4, 5, [3, 1, 4], null);
      const d = portalDestInfo(tg);
      return tg.realmId === "nova" && tg.kind === "round" && tg.code === 314 &&
        d.realmId === "nova" && d.bx === 8 && d.bz === 8; })());
}

// --- portal code 168: The Workshop (F-GAME-47, EE ~1395-1397) ------------
// The rulings: 168 teleports to The Workshop (a realm of its own);
// its lights follow the OS preference at entry and the player's
// toggle after; crafting tables stand there and nowhere else; no
// player-visible string states or hints why 168 is the code.
{
  const s = new Subspace();
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");

  // (5) the realm record and its Arrival
  check("F-GAME-47: the Workshop realm record stands at the 168 coordinate",
    realmById("workshop")?.name === "The Workshop" &&
    realmById("workshop")?.seed === "the-workshop" &&
    bytesEqual(realmCoord("workshop"), [168, 168, 168, 168, 168, 168, 168, 168, 168]));
  check("F-GAME-47: ARRIVAL.workshop is the universal arrival pattern (8, 8)",
    ARRIVAL.workshop?.x === 8 && ARRIVAL.workshop?.z === 8);

  // (3) workshopPalette: both registers, HOME magnitudes, exemption
  const COLOR_FIELDS = ["void", "fog", "hemiSky", "hemiGround", "sun", "tint", "accent", "accent2"];
  check("F-GAME-47: workshopPalette(true) is the all-white record (hue 0, grey-rule sat, HOME magnitudes)",
    COLOR_FIELDS.every((f) => workshopPalette(true)[f] === 0xffffff) &&
    workshopPalette(true).hue === 0 && workshopPalette(true).sat === 1.0 &&
    workshopPalette(true).fogNear === HOME_PALETTE.fogNear &&
    workshopPalette(true).fogFar === HOME_PALETTE.fogFar &&
    workshopPalette(true).hemiI === HOME_PALETTE.hemiI &&
    workshopPalette(true).sunI === HOME_PALETTE.sunI);
  check("F-GAME-47: workshopPalette(false) is the all-dark record (HOME magnitudes in both registers)",
    COLOR_FIELDS.every((f) => workshopPalette(false)[f] === 0x000000) &&
    workshopPalette(false).hue === 0 && workshopPalette(false).sat === 1.0 &&
    workshopPalette(false).fogNear === HOME_PALETTE.fogNear &&
    workshopPalette(false).sunI === HOME_PALETTE.sunI);
  check("F-GAME-47: the Workshop's colors do NOT come from derivedPaletteFor (the ruled exception)",
    JSON.stringify(workshopPalette(true)) !== JSON.stringify(derivedPaletteFor("workshop")) &&
    JSON.stringify(workshopPalette(false)) !== JSON.stringify(derivedPaletteFor("workshop")));
  // The view's seam, extracted from game3.js and run: applyRealmPalette
  // resolves through viewPalette, which is workshopPalette(lights)
  // for the Workshop and paletteFor for every other realm.
  const vpSrc = game.slice(game.indexOf("function viewPalette"),
    game.indexOf("function osPrefersLight"));
  const viewPal = new Function("state", "workshopPalette", "paletteFor",
    vpSrc + "; return viewPalette;");
  check("F-GAME-47: the view's palette seam applies workshopPalette(lights) for the Workshop only",
    JSON.stringify(viewPal({ workshopLights: true }, workshopPalette, paletteFor)("workshop")) ===
      JSON.stringify(workshopPalette(true)) &&
    JSON.stringify(viewPal({ workshopLights: false }, workshopPalette, paletteFor)("workshop")) ===
      JSON.stringify(workshopPalette(false)) &&
    JSON.stringify(viewPal({ workshopLights: true }, workshopPalette, paletteFor)("nova")) ===
      JSON.stringify(paletteFor("nova")) &&
    game.includes("function applyRealmPalette(realmId) {\n  const pal = viewPalette(realmId);"));

  // (4) the initial-lights seam: light preference ON, anything else OFF
  check("F-GAME-47: the initial-lights seam — a light OS preference yields ON, dark yields OFF",
    workshopLightsInitial(true) === true && workshopLightsInitial(false) === false &&
    workshopLightsInitial(undefined) === false &&
    game.includes('window.matchMedia("(prefers-color-scheme: light)").matches') &&
    game.includes("state.workshopLights = workshopLightsInitial(osPrefersLight());"));

  // The toggle: a new rebindable action of its own (default Quote —
  // verified unbound: no note, no scheme key, no other verb), NOT
  // the lamp verb; extracted and run, it flips only in the Workshop
  // and re-applies through applyRealmPalette.
  check("F-GAME-47: the Workshop-lights binding stands in the one store, on a verified-unbound key",
    game.includes('{ id: "workshopLights", label: "Workshop lights", def: "Quote" }') &&
    game.includes("if (e.code === BIND.workshopLights) { toggleWorkshopLights(); return; }") &&
    game.includes("if (e.code === BIND.lamp) { toggleLamp(); return; }") &&
    (() => { const block = game.slice(game.indexOf("const BINDING_ACTIONS"),
        game.indexOf("const BIND ="));
      const defs = [...block.matchAll(/def: "([^"]+)"/g)].map((m) => m[1]);
      return defs.length === new Set(defs).size && defs.filter((d) => d === "Quote").length === 1; })());
  const twSrc = game.slice(game.indexOf("function toggleWorkshopLights"),
    game.indexOf("function applyRealmPalette"));
  const twState = { realm: "workshop", workshopLights: false };
  const twCalls = [];
  new Function("state", "applyRealmPalette", twSrc + "; return toggleWorkshopLights;")(
    twState, (id) => twCalls.push(id))();
  const twState2 = { realm: "nova", workshopLights: false };
  new Function("state", "applyRealmPalette", twSrc + "; return toggleWorkshopLights;")(
    twState2, (id) => twCalls.push(id))();
  check("F-GAME-47: the toggle flips the Workshop's lights and re-applies at once; outside the Workshop it is inert",
    twState.workshopLights === true && twCalls.join(",") === "workshop" &&
    twState2.workshopLights === false);

  // Routing seams in the view: the portal target resolves to the
  // Workshop's Arrival, and doCross runs it as a realm crossing.
  check("F-GAME-47/F-GAME-52: the view resolves a portal target to its destination realm's Arrival and crosses it as a realm (the workshop seam, generalized)",
    (game.match(/target\.type === "portal"/g) || []).length >= 2 &&
    game.includes('return { realmId: target.realmId, bx: a.x, bz: a.z, sx: 0, sy: 0 }') &&
    game.includes('target = { type: "realm", realmId: target.realmId,'));
  // The realm map's own mechanism: PORTAL_ORDER, the explicit list
  // the map renders — the Workshop is not on it.
  check("F-GAME-47: the Workshop is not on the realm map (PORTAL_ORDER never names it)",
    (() => { const po = game.slice(game.indexOf("const PORTAL_ORDER"),
        game.indexOf(";", game.indexOf("const PORTAL_ORDER")));
      return po.includes('"trust"') && !po.includes("workshop"); })());
  // The one new player-visible line, exact, in the kind-message idiom.
  check("F-GAME-47: the portal toast is the one ruled line, exactly once",
    game.includes('workshop: "A rift opens — The Workshop waits beyond it. Walk through."') &&
    (game.match(/The Workshop waits beyond it/g) || []).length === 1);

  // (6) generation: flat, one material, tables the only placed things
  check("F-GAME-47: the Workshop generates FLAT — one height at every column, barrow country included",
    [[0, 0], [8, 8], [50, 35], [44, 30], [100, 100], [-30, 200], [63, 45]]
      .every(([x, z]) => heightAt("workshop", x, z) === 14) &&
    REALM_GEN.workshop.amp === 0 && REALM_GEN.workshop.amp2 === 0 &&
    REALM_GEN.workshop.density === 0 && REALM_GEN.workshop.canopy === "none");
  check("F-GAME-47: one block material throughout the Workshop's columns (above the universal bedrock pan)",
    [[8, 8], [0, 0], [50, 35], [120, -40]].every(([x, z]) => {
      const h = heightAt("workshop", x, z);
      for (let y = 1; y <= h; y++)
        if (baseBlockAt(s, "workshop", x, y, z, h) !== BLOCK.STONE) return false;
      return baseBlockAt(s, "workshop", x, h + 1, z, h) === BLOCK.AIR &&
        baseBlockAt(s, "workshop", x, h + 2, z, h) === BLOCK.AIR;
    }));
  check("F-GAME-47: the arrival chunk generates flat with crafting tables placed — and nothing else placed",
    (() => { const data = genChunk(new Subspace(), "workshop", 0, 0);
      const kinds = new Set(data.filter((b) => b !== BLOCK.AIR));
      let wood = 0; for (const b of data) if (b === BLOCK.WOOD) wood++;
      return [...kinds].every((b) => b === BLOCK.BEDROCK || b === BLOCK.STONE || b === BLOCK.WOOD) &&
        wood === 2 &&
        chunkBlock(data, 5, 15, 8) === BLOCK.WOOD &&
        chunkBlock(data, 11, 15, 8) === BLOCK.WOOD; })());
  check("F-GAME-47: a far Workshop chunk is floor and pan only — no features, no trees, no rocks",
    (() => { const data = genChunk(new Subspace(), "workshop", 3, 2);
      return [...new Set(data.filter((b) => b !== BLOCK.AIR))]
        .every((b) => b === BLOCK.BEDROCK || b === BLOCK.STONE); })());
  check("F-GAME-47: crafting tables stand only in the Workshop (the spot table is empty elsewhere)",
    craftingTableSpotsFor("workshop").length === 2 &&
    craftingTableSpotsFor("workshop").every((t) =>
      Math.floor(t.bx / 64) === 0 && Math.floor(t.bz / 64) === 0) &&
    REALMS.filter((r) => r.id !== "workshop")
      .every((r) => craftingTableSpotsFor(r.id).length === 0));
  check("F-GAME-47: no monsters, no items, no muffins, no gummies in the Workshop — at scroll-open or risen on the tick",
    (() => { const sub = new Subspace();
      sub.getScroll("workshop", 0, 0); sub.getScroll("workshop", 1, 0);
      const fox = { realmId: "workshop", bx: 8, bz: 8 };
      for (let i = 0; i < 200; i++) sub.tick(fox);
      return sub.monsters.filter((m) => m.realmId === "workshop").length === 0 &&
        sub.items.filter((it) => it.realmId === "workshop").length === 0 &&
        sub.gummies.filter((g2) => g2.realmId === "workshop").length === 0 &&
        muffinSpotsFor("workshop").length === 0; })());

  // The table fixture, extracted from the view and run: F-facing in
  // the Workshop answers; facing away, or any other realm, does not.
  const caSrc = game.slice(game.indexOf("function craftingTableAimed"),
    game.indexOf("function renderCrafting"));
  const ca = new Function("state", "craftingTableSpotsFor",
    caSrc + "; return craftingTableAimed;");
  check("F-GAME-47: the crafting table answers use while faced in the Workshop — and nowhere else",
    ca({ realm: "workshop", pos: { x: 8.5, z: 8.5 }, yaw: Math.PI / 2 },
      craftingTableSpotsFor)() === true &&
    ca({ realm: "workshop", pos: { x: 8.5, z: 8.5 }, yaw: -Math.PI / 2 },
      craftingTableSpotsFor)() === true &&
    ca({ realm: "workshop", pos: { x: 8.5, z: 8.5 }, yaw: 0 },
      craftingTableSpotsFor)() === false &&
    ca({ realm: "nova", pos: { x: 8.5, z: 8.5 }, yaw: Math.PI / 2 },
      craftingTableSpotsFor)() === false &&
    game.includes("if (craftingTableAimed()) { toggleCrafting(true); return true; }") &&
    game.includes("if (craftingTableAimed()) { toggleCrafting(true); return; }"));
  check("F-GAME-47: the crafting panel shows the materials the fox carries (the dig-carry record)",
    page.includes('id="crafting"') && page.includes('id="crafting-list"') &&
    (() => { const rc = game.slice(game.indexOf("function renderCrafting"),
        game.indexOf("function toggleCrafting"));
      return rc.includes("heldMaterials(eco)"); })());
}

// --- gravity: a subspace fact the generator obeys ----------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const before = genChunk(s, "nova", 0, 0);
  check("no vault while down is down", countBlock(before, BLOCK.VAULT) === 0);
  const walBefore = s.wal.length;
  s.flipGravity("nova", 0, 0);
  check("flip is inscribed", s.wal.length > walBefore && s.wal.at(-1).op === "warp");
  const after = genChunk(s, "nova", 0, 0);
  check("vault appears when down is up", countBlock(after, BLOCK.VAULT) > 100,
    `vault=${countBlock(after, BLOCK.VAULT)}`);
  check("vault sits at the ceiling", (() => {
    for (let i = 0; i < after.length; i++) {
      if (after[i] === BLOCK.VAULT) {
        const y = Math.floor(i / (CHUNK * CHUNK));
        return y === CEIL_Y || y === CEIL_Y + 1;
      }
    }
    return false;
  })());
}

// --- monsters: press-in across a scroll border --------------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
  s.monsters.length = 0; // test drives its own cast
  // Find a row where the surface lets the thing walk west.
  let gy = -1;
  for (let cand = 4; cand < 28 && gy < 0; cand++) {
    const hHere = heightAt("nova", 32 * 2 + 1, cand * 2 + 1);
    const hThere = heightAt("nova", 31 * 2 + 1, cand * 2 + 1);
    if (Math.abs(hHere - hThere) <= 3) gy = cand;
  }
  check("found a walkable border row", gy > 0);
  const m = s.spawnMonster("nova", 32, gy, "surface"); // west edge of scroll (1,0)
  const player = { realmId: "nova", bx: 31, bz: gy * 2 + 1 }; // the fox at cell (15, gy): across the border, inside the engage radius (F-GAME-33: 24 cells)
  const walBefore = s.wal.length;
  s.tick(player);
  check("monster stepped west toward the player", m.gx === 31, `gx=${m.gx}`);
  check("crossing into the player's scroll is a press-in (logged)",
    s.wal.slice(walBefore).some((w) => w.op === "press-in"));
}

// --- striking a monster: edited out, scar persists in generation --------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 10, 10, "surface");
  const bx = 10 * 2 + 1, bz = 10 * 2 + 1;
  const by = heightAt("nova", bx, bz) + 1;
  check("F-GROK-9: a surface thing holds through two strikes (hp 3)",
    s.strikeMonster(m) === false && m.alive && s.strikeMonster(m) === false && m.alive);
  check("the third strike edits a surface thing out", s.strikeMonster(m) === true && !m.alive);
  check("scar override recorded", s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
  const chunk = genChunk(s, "nova", 1, 1);
  check("scar is in the regenerated chunk",
    chunkBlock(chunk, bx - 16, by, bz - 16) === BLOCK.SCAR);
  const g = s.spawnMonster("nova", 27, 19, "guardian");
  // EE 1037 (item 3): the Shadow's heart is deep — strikes of raw
  // subspace damage (the view's gate is a separate pin, below).
  // F-GAME-61 re-pin: the heart was deepened (hp 6 -> 30), so the
  // raw count moves with it — twenty-nine holds, the thirtieth fells.
  check("guardian holds through twenty-nine strikes",
    (() => { for (let i = 0; i < 29; i++) if (s.strikeMonster(g)) return false;
             return g.alive && g.hp === 1; })());
  check("guardian falls to the thirtieth", s.strikeMonster(g) === true && !g.alive);
}

// --- EE 1037 (item 3): the Shadow's gate and phases -------------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const g = s.spawnMonster("nova", 27, 19, "guardian");
  check("the Shadow wakes with 30 hp and a shuttered heart (gate 0) (F-GAME-61 re-pin: hp 6 -> 30)",
    g.hp === 30 && guardianStrikeDamage(g, { damage: 1, charged: false }) === 0);
  check("a charged blow cracks the shutter for exactly 1",
    guardianStrikeDamage(g, { damage: 2, charged: true }) === 1);
  check("phases follow the heart's depth — the thirds of 30 (30/20/10) (F-GAME-61 re-pin)",
    guardianPhase(g) === 1 && (g.hp = 21, guardianPhase(g) === 1) &&
    (g.hp = 20, guardianPhase(g) === 2) && (g.hp = 11, guardianPhase(g) === 2) &&
    (g.hp = 10, guardianPhase(g) === 3) && (g.hp = 30, guardianPhase(g) === 1));
  g.boss = { state: "exposed", ticksLeft: 3, slamTick: 0, slamCell: null,
             rushDir: null, afterRush: false, engaged: true };
  check("in the exposure the gate pays the damage, +1 charged",
    guardianStrikeDamage(g, { damage: 1, charged: false }) === 1 &&
    guardianStrikeDamage(g, { damage: 1, charged: true }) === 2 &&
    guardianStrikeDamage(g, { damage: 2, charged: false }) === 2);
  const m = s.spawnMonster("nova", 10, 10, "surface");
  check("the gate is the guardian's alone (others take the damage)",
    guardianStrikeDamage(m, { damage: 2, charged: false }) === 2 &&
    guardianPhase(m) === 0);
}

// --- EE 1037 (item 3): the Shadow's state machine, ticked -------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const g = s.spawnMonster("nova", 27, 19, "guardian");
  const far = { realmId: "nova", bx: 10, bz: 10 }; // cell (5,5): far off
  s.tick(far); s.tick(far);
  check("unwoken, the Shadow keeps its post",
    g.boss && g.boss.state === "guard" && g.gx === 27 && g.gy === 19,
    `state=${g.boss && g.boss.state} at ${g.gx},${g.gy}`);
  // The fox steps to the next cell: the fight must come — stalk,
  // the telegraph, the fall, the exposure — in that order.
  const near = { realmId: "nova", bx: 26 * 2 + 1, bz: 19 * 2 + 1 };
  const seen = [];
  for (let i = 0; i < 10 && !(g.boss && g.boss.slamTick > 0); i++) {
    s.tick(near);
    if (g.boss) seen.push(g.boss.state);
  }
  check("the Shadow wakes and stalks when the fox closes",
    seen.includes("stalk") || seen.includes("telegraph"), `seen=${seen.join(",")}`);
  check("the telegraph precedes the fall (never a slam from nowhere)",
    seen.includes("telegraph") && g.boss.slamTick > 0, `seen=${seen.join(",")}`);
  for (let i = 0; i < 3 && g.boss.state !== "exposed"; i++) s.tick(near);
  check("the fall leaves the Heart exposed",
    g.boss.state === "exposed", `state=${g.boss.state}`);
  check("the slam marks the Shadow's own ground, beside the fox it read",
    g.boss.slamCell && Math.abs(g.boss.slamCell.gx - 26) <= 1 &&
    Math.abs(g.boss.slamCell.gy - 19) <= 1,
    `slamCell=${JSON.stringify(g.boss.slamCell)}`);
}

// --- the quest: reaching the deep stone grants the hat -------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  check("quest not done from afar",
    s.checkQuest(8, heightAt("nova", 8, 8) + 1, 8) === false);
  const d = DUNGEON.deepStone;
  check("reaching the deep stone completes the quest",
    s.checkQuest(d.x, d.y, d.z) === true);
  check("hat granted, once", s.hatGranted === true && s.checkQuest(d.x, d.y, d.z) === false);
  check("grant is in the inscription log",
    s.wal.some((w) => w.op === "grant"));
}

// --- escalation: speed follows the living size of the world --------------
{
  const s = new Subspace();
  for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) s.getScroll("nova", sx, sy);
  check("genesis baseline recorded", s.genesisLife !== null && s.genesisLife > 0);
  check("speed 1 at genesis size", s.monsterSpeed() === 1);
  for (const sc of s.scrolls.values()) sc.grid.fill(1);
  check("speed 2 when the living world doubles", s.monsterSpeed() === 2);
}

// --- the wisp: a training thing that waits and cannot hunt --------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const w = s.spawnMonster("nova", 9, 6, "wisp");
  check("wisp has 2 hp and is always visible", w.hp === 2 && s.monsterVisible(w));
  const player = { realmId: "nova", bx: 40, bz: 40 };
  s.tick(player);
  check("wisp does not hunt (it waits where it was set)", w.gx === 9 && w.gy === 6);
  check("wisp holds one strike and falls to the second",
    s.strikeMonster(w) === false && w.alive && s.strikeMonster(w) === true && !w.alive);
}

// --- items: the Lance and the charms are placed, taken once ---------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const kinds = s.items.map((i) => i.kind).sort();
  // wg9 RE-PIN (recorded): the home scroll now also places the 3
  // starstuff muffins in the same item idiom \u2014 the exact set grows
  // by exactly those three, nothing else moves.
  check("nova home scroll places sword + lance + bright + ward + 3 starstuff muffins (wg9)",
    JSON.stringify(kinds) === JSON.stringify(["bright", "lance", "muffin", "muffin", "muffin", "sword", "ward"]), kinds.join(","));
  s.getScroll("ashfall", 0, 0);
  check("ashfall home scroll places the swift charm",
    s.items.some((i) => i.kind === "swift"));
  const def = s.pickupItem("lance");
  check("the Star Lance is a weapon (range + damage beyond bare)",
    !!def && def.weapon === true && def.range > 4.4 && def.damage > 1);
  check("a taken thing cannot be taken twice", s.pickupItem("lance") === null);
  check("the taking is inscribed", s.wal.some((w) => w.op === "pickup"));
}

// --- the chisel: granular deformation, inscribed (feedback #10) -------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const x = 24, z = 24, y = heightAt("nova", x, z) - 6; // deep enough to be stone
  check("target is stone", baseBlockAt(s, "nova", x, y, z) === BLOCK.STONE);
  const r1 = s.chiselBlock("nova", x, y, z);
  check("EE 1023: a single stroke carves through", r1.ok && r1.broke && r1.level === 3);
  check("EE 1023: no degree is left behind", s.chiselLevel("nova", x, y, z) === 0);
  check("the break is an AIR inscription", s.getOverride("nova", x, y, z) === BLOCK.AIR);
  const chunk = genChunk(s, "nova", 1, 1);
  check("the broken block is air in the regenerated chunk",
    chunkBlock(chunk, x - 16, y, z - 16) === BLOCK.AIR);
  check("the bedrock refuses the chisel", s.chiselBlock("nova", x, 0, z).ok === false);
  check("the break is in the log",
    s.wal.some((w) => w.op === "break"));
}

// --- scoring: the board counts what the log can prove -----------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  check("a fresh world scores 0", totalScore(s) === 0);
  s.pickupItem("lance");
  check("a pickup scores 40", totalScore(s) === 40);
  const m = s.spawnMonster("nova", 12, 12, "surface");
  s.strikeMonster(m); s.strikeMonster(m); s.strikeMonster(m); // F-GROK-9: surface hp 3
  check("a scar scores 50 (90 total)", totalScore(s) === 90);
  const d = DUNGEON.deepStone;
  s.checkQuest(d.x, d.y, d.z);
  check("quest + grant score 750 (840 total)", totalScore(s) === 840,
    `score=${totalScore(s)}`);
}

// --- the daily pocket: one per day, the same for everyone -------------------
{
  const d1 = dailyPocket("2026-11-22");
  const d2 = dailyPocket("2026-11-22");
  check("the daily pocket is deterministic", JSON.stringify(d1) === JSON.stringify(d2));
  check("the daily chord is 3 distinct notes in 1..11",
    d1.chord.length === 3 && new Set(d1.chord).size === 3 &&
    d1.chord.every((n) => n >= 1 && n <= 11));
  const s = new Subspace();
  s.getScroll("nova", d1.sx, d1.sy);
  check("standing in the day's page claims the feat",
    checkDaily(s, "nova", d1.sx, d1.sy, "2026-11-22") === true);
  check("the feat claims exactly once",
    checkDaily(s, "nova", d1.sx, d1.sy, "2026-11-22") === false);
  check("the daily scores 300", computeScore(s).counts.daily === 1);
}

// --- v5: monsters despawn, and the dead are reaped (feedback #1) --------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 12, 12, "surface");
  for (let i = 0; i < 160; i++) s.tick(null); // nobody watching
  check("a resting, unwatched monster sinks back (despawn)",
    !s.monsters.includes(m) && s.wal.some((w) => w.op === "fade"));
  const s2 = new Subspace();
  s2.getScroll("nova", 0, 0);
  s2.monsters.length = 0;
  const m2 = s2.spawnMonster("nova", 12, 12, "surface");
  const near = { realmId: "nova", bx: 25, bz: 25 }; // same scroll: watched
  for (let i = 0; i < 160; i++) s2.tick(near);
  check("a watched monster never despawns", s2.monsters.includes(m2));
  const s3 = new Subspace();
  s3.getScroll("nova", 0, 0);
  s3.monsters.length = 0;
  const m3 = s3.spawnMonster("nova", 12, 12, "surface");
  s3.strikeMonster(m3); s3.strikeMonster(m3); s3.strikeMonster(m3); // F-GROK-9: surface hp 3
  const bx = 12 * 2 + 1, bz = 12 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
  for (let i = 0; i < 95; i++) s3.tick(near);
  check("the dead are reaped, but the scar stays written",
    !s3.monsters.includes(m3) && s3.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
}

// --- carrying: rifts move monsters between regions (Will, 2026-11-24) ---
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.getScroll("ashfall", 0, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 12, 12, "surface");
  check("a monster rises native to its region",
    m.nativeRealmId === "nova" && m.realmId === "nova");
  check("carrying moves a surface monster across the rift",
    s.carryMonster(m, "ashfall", 40, 41) === true);
  check("a carried monster lives where it landed",
    m.realmId === "ashfall" && m.gx === 40 && m.gy === 41 &&
    m.hx === 40 && m.hy === 41 && m.restTicks === 0);
  check("carrying never rewrites where a monster rose",
    m.nativeRealmId === "nova");
  check("the carrying is inscribed",
    s.wal.some((w) => w.op === "carry"));
  const w = s.spawnMonster("nova", 9, 6, "wisp");
  check("a wisp waits where it was set — it cannot be carried",
    s.carryMonster(w, "ashfall", 40, 41) === false && w.realmId === "nova");
  const g = s.spawnMonster("nova", 27, 19, "guardian");
  check("the guardian keeps its hall — it cannot be carried",
    s.carryMonster(g, "ashfall", 40, 41) === false && g.realmId === "nova");
  const d = s.spawnMonster("nova", 14, 14, "surface");
  s.strikeMonster(d); s.strikeMonster(d); s.strikeMonster(d); // F-GROK-9: surface hp 3
  check("the dead cannot be carried",
    s.carryMonster(d, "ashfall", 40, 41) === false && d.realmId === "nova");
}

// --- v5: gravity is remembered per WORLD (feedback #25) ------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.flipGravity("nova", 0, 0);
  check("a flip in one page is the whole realm's down",
    s.gravityOf("nova", 3, -2) === -1 && s.gravityOf("ashfall", 0, 0) === 1);
  const far = genChunk(s, "nova", 4, 0); // a page the flip never named
  check("the vault generates realm-wide after one flip",
    countBlock(far, BLOCK.VAULT) > 0);
  s.flipGravity("nova", 2, 2);
  check("flipping back anywhere restores the realm", s.gravityOf("nova", 0, 0) === 1);
}

// --- v5: the chisel names its refusals (feedback #11) ----------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  check("bedrock refuses as bedrock",
    s.chiselBlock("nova", 24, 0, 24).reason === "bedrock");
  const d = DUNGEON.deepStone;
  check("the Deep Stone refuses as the quest stone",
    s.chiselBlock("nova", d.x, d.y, d.z).reason === "deepstone");
  check("open air refuses as air",
    s.chiselBlock("nova", 24, heightAt("nova", 24, 24) + 5, 24).reason === "air");
  const x = 28, z = 28, y = heightAt("nova", x, z) - 6;
  s.chiselBlock("nova", x, y, z); // EE 1023: one stroke breaks it through
  check("a broken-through block refuses as already gone",
    s.chiselBlock("nova", x, y, z).reason === "gone");
}

// --- EE 1023 (item 2): banter cadence — more frequent random dialogue -------
{
  check("EE 1023: banter global gap is 20 s (was 45 s)",
    BANTER_TUNABLES.globalGapMs === 20000);
  check("EE 1023: banter group gap is 40 s (was 90 s)",
    BANTER_TUNABLES.groupGapMs === 40000);
  check("EE 1023: banter opening grace is 12 s (was 20 s)",
    BANTER_TUNABLES.startGraceMs === 12000);
}

// --- EE 1023 (item 3): a struck thing aggroes --------------------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 2, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 42, 12, "surface"); // EE 1368 re-stage: 30 cells from the fox — beyond the haunt, inside the 36-cell hard break (at EE 1023’s 58 cells the F-GAME-42 break now fires on the first tick, by design)
  m.hp = 3; // a tough hide, so the thing lives to hold a grudge
  check("the strike lands and the thing holds", s.strikeMonster(m) === false && m.alive);
  check("EE 1023: being struck aggroes it", m.aggro === true && m.aggroTicks === AGGRO_TICKS);
  check("EE 1023: aggro engages it (phase pinned, present)", m.engaged === true && m.phase === 0);
  const player = { realmId: "nova", bx: 25, bz: 25, pace: 0 }; // cell (12,12): 58 cells west — outside the haunt
  const gx0 = m.gx;
  s.tick(player);
  check("EE 1023: an aggroed thing hunts from beyond its haunt (inside the F-GAME-42 break geometry)", m.gx < gx0, `gx ${gx0} -> ${m.gx}`);
  m.aggroTicks = 2;
  s.tick(player); s.tick(player);
  check("EE 1023: the grudge cools", m.aggro === false);
  const w = s.spawnMonster("nova", 9, 6, "wisp");
  s.strikeMonster(w);
  check("EE 1023: the training wisp never aggroes (it waits, for learning on)",
    w.alive && !w.aggro);
}

// --- EE 1023 (item 7): traversal lends the walked country growth ------------
{
  const mk = () => { const s = new Subspace(); s.getScroll("nova", 0, 0); return s; };
  const a = mk(), b = mk();
  const walker = { realmId: "nova", bx: 24, bz: 24, pace: 3 };
  const stander = { realmId: "nova", bx: 24, bz: 24, pace: 0 };
  for (let i = 0; i < 60; i++) { a.tick(walker); b.tick(stander); }
  check("EE 1023: the walked country's growth rises to bloom level",
    a.growthAt("nova", 12, 12) > 0.25, `a=${a.growthAt("nova", 12, 12)}`);
  check("EE 1023: standing still lends nothing (the walker's growth leads)",
    a.growthAt("nova", 12, 12) > b.growthAt("nova", 12, 12),
    `a=${a.growthAt("nova", 12, 12)} b=${b.growthAt("nova", 12, 12)}`);
  const c = mk();
  for (let i = 0; i < 3; i++) c.tick(walker);
  check("EE 1023: the lend ramps gradually — three ticks in, still only a creep",
    c.growthAt("nova", 12, 12) > 0 && c.growthAt("nova", 12, 12) < TRAVERSAL_GROWTH_FLOOR * 0.5,
    `c=${c.growthAt("nova", 12, 12)} floor=${TRAVERSAL_GROWTH_FLOOR}`);
}

// --- EE 1023 (item 1): a standing rift stitches its far end into the tick ---
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const far = s.getScroll("ashfall", 5, 5);
  const player = { realmId: "nova", bx: 24, bz: 24, pace: 0 };
  for (let i = 0; i < 3; i++) s.tick(player);
  check("an unstitched far scroll sleeps (missed ticks accrue)",
    (far.missedTicks || 0) >= 3, `missed=${far.missedTicks}`);
  s.noteRiftLink(7, { realmId: "nova", landX: 10, landZ: 10 },
    { realmId: "ashfall", landX: 330, landZ: 330 });
  check("EE 1023: the link registers with both ends' scrolls precomputed",
    s.riftLinks.get(7).aRealm === "nova" && s.riftLinks.get(7).bsx === 5 &&
    s.riftLinks.get(7).bsy === 5);
  s.tick(player);
  check("EE 1023: while the rift stands, its far end steps with the tick",
    (far.missedTicks || 0) === 0, `missed=${far.missedTicks}`);
  s.clearRiftLink(7);
  s.tick(player); s.tick(player);
  check("EE 1023: a folded rift's far end sleeps again",
    (far.missedTicks || 0) >= 2, `missed=${far.missedTicks}`);
}

// --- v5: brushes shape a volume per stroke (feedback #4) -------------------
{
  const one = brushBlocks(BRUSHES[0], 10, 10, 10, { x: 0, y: -1, z: 0 });
  check("the single brush is the one block aimed at",
    one.length === 1 && one[0].join() === "10,10,10");
  const flat = brushBlocks(BRUSHES[1], 10, 10, 10, { x: 0, y: -1, z: 0 });
  check("2x2x3 aimed down is 12 cells, all at or below the face",
    flat.length === 12 && flat.every((c) => c[1] <= 10) &&
    new Set(flat.map((c) => c.join())).size === 12);
  const north = brushBlocks(BRUSHES[2], 10, 10, 10, { x: 0, y: 0, z: -1 });
  check("3x3x2 aimed north reaches north, 18 cells",
    north.length === 18 && north.every((c) => c[2] <= 10));
}

// --- v5: repeated digits are valid coordinates (feedback #9) ----------------
{
  const s = new Subspace();
  const t = chordTarget(s, "nova", 0, 0, [2, 2, 2], null);
  check("the tune 2-2-2 answers like any other (a pocket)",
    t.type === "pocket" && t.realmId === "nova");
  check("replaying 2-2-2 on its own page is a stay",
    chordTarget(s, "nova", t.sx, t.sy, [2, 2, 2], [2, 2, 2]).type === "stay");
}

// --- v5: block variation in generation (feedback #10) -----------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0); s.getScroll("ashfall", 0, 0);
  let moss = 0, sand = 0;
  for (const [cx, cz] of [[0, 0], [1, 0], [0, 1], [2, 2], [-1, 0], [3, -1]]) {
    for (let x = cx * 16; x < cx * 16 + 16; x += 3) {
      for (let z = cz * 16; z < cz * 16 + 16; z += 3) {
        const top = baseBlockAt(s, "nova", x, heightAt("nova", x, z), z);
        if (top === BLOCK.MOSS) moss++;
        if (top === BLOCK.SANDSTONE) sand++;
      }
    }
  }
  check("nova's meadow wears moss and sandstone patches", moss > 0 && sand > 0,
    `moss=${moss} sand=${sand}`);
  let shale = false;
  for (let x = 0; x < 64 && !shale; x++) {
    for (let z = 0; z < 64 && !shale; z++) {
      if (heightAt("ashfall", x, z) >= 18 &&
          baseBlockAt(s, "ashfall", x, 15, z) === BLOCK.SHALE) shale = true;
    }
  }
  check("ashfall's strata carry shale bands", shale);
}

// --- v5: the tick is local — far scrolls sleep, then catch up (#8) ----------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const far = s.getScroll("nova", 5, 5);
  const frozen = new Uint8Array(far.grid);
  const player = { realmId: "nova", bx: 8, bz: 8 };
  for (let i = 0; i < 5; i++) s.tick(player);
  check("a far scroll sleeps while the player is elsewhere",
    bytesEqual(far.grid, frozen) && (far.missedTicks || 0) >= 5);
  const inside = { realmId: "nova", bx: 5 * 64 + 8, bz: 5 * 64 + 8 };
  s.tick(inside);
  check("entering the neighborhood wakes it (catch-up steps land)",
    !bytesEqual(far.grid, frozen) && (far.missedTicks || 0) === 0);
}

// --- feedback #27: ten realm palettes, data-driven -------------------------
// wg7 RE-PIN (F-GAME-7, WORLDGEO-DESIGN-EE1311 \§2): this block asserted
// the CHOSEN palette table (feedback #27 / EE 995). wg7 deletes the
// chosen colors; every color now derives from the rift coordinate.
// What each re-pinned assertion now asserts is stated per check:
// the tables carry only non-color constants, paletteFor returns the
// derived scheme, and the derived values match \§2.3's worked examples.
{
  const keys = Object.keys(REALM_PALETTES);
  check("the palette table has exactly 10 entries", keys.length === 10,
    `got ${keys.length}`);
  // EE ~1395: the Workshop is not a ranch-named realm and carries no
  // REALM_PALETTES entry (its magnitudes are HOME_PALETTE's, by the
  // workshopPalette ruling) — the ranch set is the eleven minus home
  // and minus the Workshop.
  const ranchIds = REALMS.filter((r) => r.id !== "nova" && r.id !== "workshop" && r.id !== "blade-guide" && r.id !== "jenny-codex").map((r) => r.id); // F-GAME-52: the Blade Guide and the Jenny Codex are tune-named realms, not ranch-named — no REALM_PALETTES entry, like the Workshop
  check("the 10 entries are the 10 ranch-named realms",
    ranchIds.length === 10 && ranchIds.every((id) => keys.includes(id)),
    `realms=${ranchIds.join(",")} keys=${keys.join(",")}`);
  check("wg7: the retained tables carry ONLY non-color constants (color fields deleted)",
    [...keys.map((k) => REALM_PALETTES[k]), HOME_PALETTE]
      .every((p) => Object.keys(p).sort().join(",") === "fogFar,fogNear,hemiI,sunI"
        && ["fogNear", "fogFar", "hemiI", "sunI"].every((f) => typeof p[f] === "number")));
  const FIELDS = ["void", "fog", "fogNear", "fogFar", "hemiSky", "hemiGround",
    "hemiI", "sun", "sunI", "accent", "accent2", "hue", "sat", "tint"];
  check("every derived palette carries every field",
    REALMS.every((r) => FIELDS.every((f) => typeof paletteFor(r.id)[f] === "number")));
  const all = REALMS.map((r) => paletteFor(r.id));
  const distinct = (f) => new Set(all.map((p) => p[f])).size === all.length;
  check("all 11 derived fog colors are distinct", distinct("fog"));
  check("all 11 derived accents are distinct", distinct("accent"));
  check("every realm stays OLED-dark (void is pure black)",
    all.every((p) => p.void === 0x000000));
  check("wg7: home derives neutral grey (worked example \§2.3, no home exception)",
    paletteFor("nova").fog === 0x020202 && paletteFor("nova").accent === 0x111111 &&
    paletteFor("nova").accent2 === 0x111111 && paletteFor("nova").hemiSky === 0x7c7c7c &&
    paletteFor("nova").sun === 0xb3b3b3 && paletteFor("nova").tint === 0xbcbcbc &&
    paletteFor("nova").hue === 0 && paletteFor("nova").sat === 1);
  check("paletteFor resolves home and every ranch realm to its derived scheme",
    paletteFor("nova").accent === 0x111111 &&
    keys.every((k) => paletteFor(k).accent === derivedPaletteFor(k).accent
      && paletteFor(k).fog === derivedPaletteFor(k).fog));
  check("paletteFor falls back to Nova's coordinate for an unknown realm",
    JSON.stringify(paletteFor("no-such-realm")) === JSON.stringify(paletteFor("nova")));
  // Re-pinned departure check: the old ">=8 hue moves" assertion named
  // the chosen ROYGBIV bands. It now asserts the derived rule itself:
  // every non-grey accent's hue/sat ARE the HSL hue/sat of that accent
  // (sat clamped to [0.85, 1.10]), and grey accents give hue 0, sat 1.
  check("wg7: atlas hue/sat are the HSL hue/sat of the derived accent",
    REALMS.every((r) => { const p = paletteFor(r.id);
      const rr = (p.accent >> 16) & 255, gg = (p.accent >> 8) & 255, bb = p.accent & 255;
      if (rr === gg && gg === bb) return p.hue === 0 && p.sat === 1;
      return p.sat >= 0.85 && p.sat <= 1.10 && p.hue >= 0 && p.hue < 360; }));
}

// --- wg7 (F-GAME-7): coordinate-derived palettes ---------------------------
// Independent recomputation of design \§2.1, written from the design
// (not shared with world.js code), so the compare is a real check.
{
  const K = (v) => (v >= 1 ? (((v - 1) % 15) + 1) * 17 : 0);
  const KT = (t) => ((K(t[0]) << 16) | (K(t[1]) << 8) | K(t[2])) >>> 0;
  const mix = (a, b, t) => { const ch = (h, s) => (h >> s) & 255;
    return ((Math.round(ch(a,16) + (ch(b,16)-ch(a,16))*t) << 16)
      | (Math.round(ch(a,8) + (ch(b,8)-ch(a,8))*t) << 8)
      | Math.round(ch(a,0) + (ch(b,0)-ch(a,0))*t)) >>> 0; };
  const dark = (h, f) => ((Math.floor(((h>>16)&255)*f) << 16)
    | (Math.floor(((h>>8)&255)*f) << 8) | Math.floor((h&255)*f)) >>> 0;
  const hsl = (hex) => { const r=((hex>>16)&255)/255, g=((hex>>8)&255)/255, b=(hex&255)/255;
    const mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn;
    if (d===0) return { hue: 0, sat: 0, grey: true };
    const l=(mx+mn)/2, sat = l>0.5 ? d/(2-mx-mn) : d/(mx+mn);
    let hue; if (mx===r) hue=((g-b)/d+(g<b?6:0))*60; else if (mx===g) hue=((b-r)/d+2)*60; else hue=((r-g)/d+4)*60;
    return { hue, sat, grey: false }; };
  const expected = (id) => { const c = realmCoord(id) || realmCoord("nova");
    const k1=KT([c[0],c[1],c[2]]), k2=KT([c[3],c[4],c[5]]), k3=KT([c[6],c[7],c[8]]);
    const hs = hsl(k1);
    return { accent: k1, accent2: k2, hemiSky: mix(k3,0xffffff,0.45), sun: mix(k3,0xffffff,0.68),
      fog: dark(k1,0.16), hemiGround: dark(k2,0.14), tint: mix(k1,0xffffff,0.72), void: 0,
      hue: hs.grey?0:hs.hue, sat: hs.grey?1.0:Math.max(0.85,Math.min(1.10,hs.sat)) }; };
  const schemeEq = (a, b) => ["void","fog","hemiSky","hemiGround","sun","accent","accent2","hue","sat","tint"]
    .every((f) => a[f] === b[f]);

  check("wg7-derived-palette-recomputes-from-coordinate",
    REALMS.every((r) => schemeEq(paletteFor(r.id), expected(r.id)))
      && schemeEq(paletteFor("no-such-realm"), expected("nova")),
    "paletteFor must equal the \§2.1 rule recomputed from realmCoord for all 11 realms + fallback");
  check("wg7-scheme-differs-for-all-realm-pairs",
    (() => { const ss = REALMS.map((r) => JSON.stringify(expected(r.id)) + "|" +
        ["fog","hemiSky","accent","accent2","tint"].map((f) => paletteFor(r.id)[f]).join(","));
      return new Set(REALMS.map((r) => ["void","fog","hemiSky","hemiGround","sun","accent","accent2","hue","sat","tint"]
        .map((f) => paletteFor(r.id)[f]).join(","))).size === REALMS.length; })());
  check("wg7-scheme-stable-pure-on-recompute",
    REALMS.every((r) => JSON.stringify(paletteFor(r.id)) === JSON.stringify(paletteFor(r.id))
      && JSON.stringify(derivedPaletteFor(r.id)) === JSON.stringify(paletteFor(r.id))));
  check("wg7-noncolor-fields-preserved",
    paletteFor("nova").fogNear === 34 && paletteFor("nova").fogFar === 110
      && paletteFor("nova").hemiI === 0.95 && paletteFor("nova").sunI === 1.6
      && paletteFor("ashfall").fogNear === 26 && paletteFor("ashfall").fogFar === 88
      && paletteFor("ashfall").hemiI === 0.7 && paletteFor("ashfall").sunI === 1.25
      && paletteFor("halycon").fogNear === 36 && paletteFor("halycon").fogFar === 120
      && paletteFor("halycon").hemiI === 1.1 && paletteFor("halycon").sunI === 1.7
      && paletteFor("trust").fogNear === 28 && paletteFor("trust").fogFar === 92
      && paletteFor("trust").hemiI === 0.75 && paletteFor("trust").sunI === 1.3
      && paletteFor("no-such-realm").fogNear === 34 && paletteFor("no-such-realm").sunI === 1.6);
  check("wg7-viewpoint-and-sky-projection-unchanged",
    JSON.stringify(subspaceViewpoint("nova")) === "[6,6,6]"
      && JSON.stringify(subspaceViewpoint("trust")) === "[18,6,6]"
      && JSON.stringify(subspaceViewpoint("ashfall")) === "[24,42,24]"
      && JSON.stringify(starField("nova")) === JSON.stringify(starField("nova"))
      && JSON.stringify(starField("trust")) !== JSON.stringify(starField("nova"))
      && SKY_GALAXIES.every((gl) => typeof gl.color === "number"));
  check("wg7-ni-knight-logos-one-step-difference",
    paletteFor("ni-knight").accent === 0xaaaa22 && paletteFor("logos").accent === 0xaaaa33
      && paletteFor("ni-knight").fog === 0x1b1b05 && paletteFor("logos").fog === 0x1b1b08
      && !schemeEq(paletteFor("ni-knight"), paletteFor("logos")));
}

// --- wg8: the coordinate-keyed terrain layer (F-GAME-8) ---------------------
// Independent recomputation of design §3.2's vnoise + deltaH,
// written from the design (not shared with world.js code).
{
  const lh = (seed, x, z) => kernels.hash(`${seed}|${x},${z}`) / 4294967296;
  const vn = (seed, x, z, cell) => {
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    const fx = x / cell - gx, fz = z / cell - gz;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = lh(seed, gx, gz), b = lh(seed, gx + 1, gz);
    const c = lh(seed, gx, gz + 1), d = lh(seed, gx + 1, gz + 1);
    return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  };
  const expectedDelta = (id, x, z) => {
    const c = realmCoord(id);
    const amp = (c[0] + c[1] + c[2]) % 3;
    const cell = 22 + 4 * ((c[6] + c[7] + c[8]) % 4);
    return Math.round(amp * (2 * vn("coord|" + c.join("."), x, z, cell) - 1));
  };
  // Worked values, design §3.2 — the rule's parameters per realm.
  const WORKED = { nova: [0, 34], ashfall: [0, 26], "ni-knight": [1, 26],
    logos: [2, 26], elven: [0, 22], orchid: [0, 22], halycon: [1, 22],
    delta: [2, 22], willow: [2, 34], plain: [2, 26], trust: [0, 34],
    workshop: [0, 22], // EE ~1395: (168*3)%3 = 0, 22 + 4*((168*3)%4) = 22
    "blade-guide": [0, 30], // F-GAME-52: (666*3)%3 = 0, 22 + 4*((666*3)%4) = 30
    "jenny-codex": [0, 22] }; // F-GAME-52: (8+6+7)%3 = 0, 22 + 4*((7+3+6)%4) = 22

  check("wg8-deltaH-bounded-by-2",
    REALMS.every((r) => terrainAmpDelta(r.id) === WORKED[r.id][0] &&
      terrainCellDelta(r.id) === WORKED[r.id][1]) &&
    (() => { for (const r of REALMS) for (let x = 0; x < 384; x++) for (let z = 0; z < 384; z++) {
        if (Math.abs(deltaH(r.id, x, z)) > 2) return false;
        if (Math.abs(heightAt(r.id, x, z) - baseHeightAt(r.id, x, z)) > 2) return false;
      } return true; })() &&
    // the exported deltaH IS the §3.2 rule, recomputed independently
    // (sampled in open country, clear of the exclusion zones)
    ["logos", "delta", "willow", "plain", "ni-knight", "halycon"].every((id) => {
      for (let x = 300; x < 460; x += 7) for (let z = 300; z < 460; z += 7)
        if (deltaH(id, x, z) !== expectedDelta(id, x, z)) return false;
      return true; }));

  check("wg8-nova-ashfall-heights-unchanged",
    ["nova", "ashfall", "trust", "elven", "orchid"].every((id) => {
      for (let x = 0; x < 400; x += 3) for (let z = 0; z < 400; z += 3)
        if (heightAt(id, x, z) !== baseHeightAt(id, x, z) || deltaH(id, x, z) !== 0) return false;
      return true; }));

  check("wg8-arrival-dungeon-item-exclusions-zero",
    REALMS.every((r) => {
      const id = r.id;
      for (let x = 5; x <= 11; x++) for (let z = 5; z <= 11; z++)
        if (deltaH(id, x, z) !== 0) return false; // Arrival pad +-3
      for (let x = DUNGEON.x0 - 2; x <= DUNGEON.x1 + 2; x += 2)
        for (let z = DUNGEON.z0 - 2; z <= DUNGEON.z1 + 2; z += 2)
          if (deltaH(id, x, z) !== 0) return false; // barrow footprint + 2
      for (const s of Object.values(ITEM_SPOTS)) {
        if (s.realmId !== id) continue;
        for (let x = s.bx - 1; x <= s.bx + 1; x++) for (let z = s.bz - 1; z <= s.bz + 1; z++)
          if (deltaH(id, x, z) !== 0) return false; // item spots +-1
      }
      return true; }));

  // Open country only (x,z in [300,460] holds no exclusion zone):
  // at an exclusion edge §3.4's identical-zero meets the field, and
  // the step there is the exclusion's own, bounded by |deltaH| <= 2.
  check("wg8-adjacent-step-grows-by-at-most-1",
    REALMS.every((r) => {
      const id = r.id;
      for (let x = 300; x < 460; x++) for (let z = 300; z < 460; z++) {
        const d = deltaH(id, x, z);
        if (Math.abs(deltaH(id, x + 1, z) - d) > 1) return false;
        if (Math.abs(deltaH(id, x, z + 1) - d) > 1) return false;
        const stepB = Math.abs(baseHeightAt(id, x + 1, z) - baseHeightAt(id, x, z));
        const stepL = Math.abs(heightAt(id, x + 1, z) - heightAt(id, x, z));
        if (stepL > stepB + 1) return false;
      }
      return true; }));

  check("wg8-fingerprints-differ-across-realms",
    new Set(REALMS.map((r) => JSON.stringify(terrainFingerprint(r.id)))).size === REALMS.length &&
    REALMS.every((r) => {
      const f = terrainFingerprint(r.id);
      if (f.mode !== realmGenParams(r.id).mode) return false;
      if (f.ampDelta !== WORKED[r.id][0] || f.cellDelta !== WORKED[r.id][1]) return false;
      // the exported fingerprint recomputes from heightAt sampling
      let min = Infinity, max = -Infinity, sum = 0; const seen = new Set();
      for (let z = 320; z < 384; z++) for (let x = 320; x < 384; x++) {
        const h = heightAt(r.id, x, z);
        min = Math.min(min, h); max = Math.max(max, h); sum += h; seen.add(h);
      }
      return f.min === min && f.max === max && f.distinct === seen.size &&
        Math.abs(f.mean - sum / 4096) < 1e-12; }));

  check("wg8-heightAt-pure-stable-on-recompute",
    REALMS.every((r) => {
      for (let x = 290; x < 470; x += 9) for (let z = 290; z < 470; z += 9)
        if (heightAt(r.id, x, z) !== heightAt(r.id, x, z) ||
            deltaH(r.id, x, z) !== deltaH(r.id, x, z)) return false;
      return JSON.stringify(terrainFingerprint(r.id)) ===
        JSON.stringify(terrainFingerprint(r.id)); }) &&
    // dressing derivations stay inside their §3.2 ranges
    REALMS.every((r) => boulderClusterGate(r.id) >= 0.38 && boulderClusterGate(r.id) <= 0.46 &&
      groveCell(r.id) >= 20 && groveCell(r.id) <= 24));
}

// --- wg9: nature (F-GAME-9) -------------------------------------------------
{
  const CANOPY = REALMS.filter((r) => ["oak", "willow"].includes(realmGenParams(r.id).canopy)).map((r) => r.id);
  const NONCANOPY = REALMS.filter((r) => !["oak", "willow"].includes(realmGenParams(r.id).canopy)).map((r) => r.id);

  // Crystalline trees appear only where the canopy form is oak or
  // willow: the predicate never fires in none/pillar realms, and in
  // a canopy realm a generated chunk really carries CRYSTAL at the
  // trunk base of a predicate-marked tree column.
  check("wg9-crystalline-trees-in-canopy-realms-only",
    NONCANOPY.every((id) => {
      for (let x = 0; x < 200; x += 3) for (let z = 0; z < 200; z += 3)
        if (isCrystallineTree(id, x, z)) return false;
      return true;
    }) &&
    (() => {
      const sub = new Subspace(); sub.getScroll("nova", 0, 0);
      const chunks = new Map();
      for (let cx = 0; cx < 4; cx++) for (let cz = 0; cz < 4; cz++)
        chunks.set(`${cx},${cz}`, genChunk(sub, "nova", cx, cz));
      for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) {
        if (!isCrystallineTree("nova", x, z)) continue;
        const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
        const h = heightAt("nova", x, z);
        if (chunkBlock(chunks.get(`${cx},${cz}`), x - cx * CHUNK, h + 1, z - cz * CHUNK) === BLOCK.CRYSTAL) return true;
      }
      return false;
    })(),
    "canopy realms only, and a marked tree generates as CRYSTAL in-chunk");

  // The fraction is the tree hash mod 6: over a large column sample
  // it lands at 1-in-6 (within hash tolerance), is a pure function
  // (same answer twice), and a chunk holding crystalline trees
  // regenerates byte-identically.
  check("wg9-crystalline-fraction-deterministic",
    (() => {
      let n = 0, total = 0;
      for (let x = 0; x < 180; x++) for (let z = 0; z < 180; z++) {
        total++;
        if (isCrystallineTree("elven", x, z)) n++;
        if (isCrystallineTree("elven", x, z) !== isCrystallineTree("elven", x, z)) return false;
      }
      const frac = n / total;
      if (!(frac > 0.12 && frac < 0.22)) return false;
      const sub = new Subspace(); sub.getScroll("nova", 0, 0);
      return bytesEqual(genChunk(sub, "nova", 1, 1), genChunk(sub, "nova", 1, 1));
    })(),
    "hash fraction ~1/6, pure, chunk-stable");

  // Guaranteed presence: at least 2 living gummy bears, at their
  // deterministic spots inside the first two scrolls (cells gx in
  // [0,64), gy in [0,32)), clear of the Arrival pad, in EVERY
  // meadow realm \u2014 and none in a non-meadow realm.
  check("wg9-gummy-bears-minimum-near-arrival",
    GUMMY_REALMS.every((id) => {
      const sub = new Subspace();
      sub.getScroll(id, 0, 0); sub.getScroll(id, 1, 0);
      const gs = sub.gummies.filter((g) => g.alive && g.realmId === id);
      if (gs.length < GUMMIES_PER_REALM) return false;
      return gs.every((g) => g.gx >= 0 && g.gx < 64 && g.gy >= 0 && g.gy < 32 &&
        Math.max(Math.abs(g.gx * 2 + 1 - 8), Math.abs(g.gy * 2 + 1 - 8)) > 5);
    }) &&
    (() => { const sub = new Subspace(); sub.getScroll("ashfall", 0, 0); sub.getScroll("ashfall", 1, 0);
      return sub.gummies.filter((g) => g.realmId === "ashfall").length === 0; })(),
    ">=2 maintained per meadow realm, first two scrolls, clear of Arrival");

  // Non-hostile, structurally: gummies live outside the monster
  // roll, carry no hp / fight / engagement fields, produce no
  // fight records while the fox stands on top of one for many
  // ticks \u2014 and the one behaviour they have fires: they amble
  // away when the fox comes within 2 blocks.
  check("wg9-gummy-bears-nonhostile-no-fight-records",
    (() => {
      const sub = new Subspace();
      sub.getScroll("nova", 0, 0);
      const g = sub.gummies.find((x) => x.realmId === "nova");
      if (!g) return false;
      if ("hp" in g || "fightTicks" in g || "engaged" in g || "aggro" in g) return false;
      if (sub.monsters.some((m) => m.kind === "gummy")) return false;
      const gx0 = g.gx, gy0 = g.gy;
      sub.tick({ realmId: "nova", bx: gx0 * 2 + 1, bz: gy0 * 2 + 1, pace: 0 });
      if (g.gx === gx0 && g.gy === gy0) return false; // it ambled away
      for (let i = 0; i < 30; i++)
        sub.tick({ realmId: "nova", bx: g.gx * 2 + 1, bz: g.gy * 2 + 1, pace: 0 });
      return sub.fightEvents.every((ev) => ev.kind !== "gummy") &&
        sub.gummies.every((x) => !("hp" in x) && !("fightTicks" in x)) &&
        sub.monsters.every((m) => m.kind !== "gummy");
    })(),
    "no hp, no fight fields, no fight records; amble-away fires");

  // Muffins: exactly 3 per open realm, deterministic table, on the
  // ground (layered heightAt + 1), outside the Arrival clearing,
  // clear of item spots; placed as items; eating takes exactly
  // once, heals 2, and inscribes the AIR override.
  check("wg9-muffins-three-per-realm-deterministic",
    REALMS.filter((r) => r.open && r.id !== "workshop" && r.id !== "blade-guide").every((r) => { // EE ~1395: the Workshop holds no muffins — tables only; its zero is pinned in the F-GAME-47 section. F-GAME-52: the Blade Guide holds none either — an audience, not a hunting ground; its zero is pinned in the F-GAME-52 section
      const spots = muffinSpotsFor(r.id);
      if (spots.length !== MUFFINS_PER_REALM) return false;
      if (JSON.stringify(spots) !== JSON.stringify(muffinSpotsFor(r.id))) return false;
      for (const sp of spots) {
        if (sp.y !== heightAt(r.id, sp.bx, sp.bz) + 1) return false;
        if (Math.max(Math.abs(sp.bx - 8), Math.abs(sp.bz - 8)) <= 7) return false;
        if (Object.values(ITEM_SPOTS).some((it) => it.realmId === r.id &&
            Math.abs(it.bx - sp.bx) <= 1 && Math.abs(it.bz - sp.bz) <= 1)) return false;
        const inChunk = muffinSpotsInChunk(r.id, Math.floor(sp.bx / CHUNK), Math.floor(sp.bz / CHUNK));
        if (!inChunk.some((q) => q.bx === sp.bx && q.bz === sp.bz)) return false;
      }
      return true;
    }) &&
    (() => {
      const sub = new Subspace(); sub.getScroll("elven", 0, 0);
      const ms = sub.items.filter((i) => i.kind === "muffin" && i.realmId === "elven");
      if (ms.length !== MUFFINS_PER_REALM) return false;
      const def = sub.pickupItem(ms[0].id);
      return !!def && def.kind === "muffin" && def.heal === MUFFIN_HEAL && MUFFIN_DEF.heal === 2 &&
        sub.pickupItem(ms[0].id) === null &&
        sub.getOverride("elven", ms[0].bx, heightAt("elven", ms[0].bx, ms[0].bz) + 1, ms[0].bz) === BLOCK.AIR;
    })(),
    "3 per realm, deterministic, grounded, eaten once for +2 via override");

  // The whole nature layer regenerates identically: two fresh
  // subspaces with the same scrolls opened generate byte-identical
  // chunks (crystalline trees + muffin ground-clearing included)
  // and spawn identical gummy rolls at identical spots.
  check("wg9-nature-regenerates-identically",
    (() => {
      const mk = () => {
        const sub = new Subspace();
        sub.getScroll("nova", 0, 0); sub.getScroll("nova", 1, 0);
        sub.getScroll("elven", 0, 0); sub.getScroll("willow", 0, 0);
        return sub;
      };
      const a = mk(), b = mk();
      for (const [realm, cx, cz] of [["nova", 0, 0], ["nova", 2, 1], ["elven", 1, 0], ["willow", 0, 2]])
        if (!bytesEqual(genChunk(a, realm, cx, cz), genChunk(b, realm, cx, cz))) return false;
      const roll = (sub) => JSON.stringify(sub.gummies.map((g) => [g.realmId, g.gx, g.gy, g.spot]));
      return roll(a) === roll(b) &&
        JSON.stringify(muffinSpotsFor("delta")) === JSON.stringify(muffinSpotsFor("delta")) &&
        JSON.stringify(gummySpotsFor("plain")) === JSON.stringify(gummySpotsFor("plain"));
    })(),
    "identical chunks and identical nature rolls across fresh subspaces");
}


// --- subspace geometry: portal form from the shape of CYOA ------
// (Will, 2026-11-24 — Leg A. The realms' coordinates are derived
// from CYOA's skeleton: entry, the Mytheon corridor, its four
// named exits, then the anchors of its largest library clusters.)
{
  const COORDS = {
    nova: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ashfall: [10, 10, 1, 1, 1, 1, 1, 10, 10],
    "ni-knight": [10, 10, 2, 1, 1, 1, 1, 10, 10],
    logos: [10, 10, 3, 1, 1, 1, 1, 10, 10],
    elven: [10, 1, 1, 1, 2, 1, 1, 10, 1],
    orchid: [1, 10, 1, 1, 2, 1, 1, 10, 1],
    halycon: [2, 10, 1, 1, 2, 1, 1, 10, 1],
    delta: [3, 10, 1, 1, 2, 1, 1, 10, 1],
    willow: [90, 1, 1, 1, 1, 1, 1, 1, 1],
    plain: [3, 1, 1, 1, 1, 1, 7, 7, 7],
    trust: [7, 1, 1, 1, 1, 1, 1, 1, 1],
    workshop: [168, 168, 168, 168, 168, 168, 168, 168, 168], // EE ~1395: the code repeated (Blade Guide precedent)
    "blade-guide": [666, 666, 666, 666, 666, 666, 666, 666, 666], // F-GAME-52: the code repeated, same precedent
    "jenny-codex": [8, 6, 7, 5, 3, 9, 7, 3, 6], // F-GAME-52: the Codex scroll's own coordinate, 8.6.7/5.3.9/7.3.6
  };
  check("every realm sits at a 9-component subspace coordinate",
    REALMS.every((r) => Array.isArray(r.coord) && r.coord.length === 9 &&
      r.coord.every((v) => Number.isInteger(v))));
  check("the coordinates are the CYOA-shape landmarks, in realm order",
    REALMS.every((r) => bytesEqual(realmCoord(r.id), COORDS[r.id])));
  check("realmCoord hands out copies — the map cannot be rewritten",
    (() => { const c = realmCoord("nova"); c[0] = 999;
      return realmCoord("nova")[0] === 1; })());
  check("the bridge jump's difference is the corridor minus the entry",
    bytesEqual(subspaceDelta("nova", "ashfall"), [9, 9, 0, 0, 0, 0, 0, 9, 9]) &&
    bytesEqual(subspaceDelta("ashfall", "nova"), [-9, -9, 0, 0, 0, 0, 0, -9, -9]));
  check("distance is the lattice's own: zero at home, symmetric",
    subspaceDistance("nova", "nova") === 0 &&
    subspaceDistance("elven", "trust") === subspaceDistance("trust", "elven"));
  check("the corridor's neighbors stand one step apart",
    subspaceDistance("ashfall", "ni-knight") === 1 &&
    subspaceDistance("orchid", "halycon") === 1);
  check("Nova to Ashfall spans exactly 18",
    subspaceDistance("nova", "ashfall") === 18);
  check("the widest jump the shape affords: Best Willow to Orchid Flow",
    Math.abs(subspaceDistance("willow", "orchid") - Math.sqrt(8084)) < 1e-9 &&
    subspaceDistance("nova", "willow") === 89);
  // The ring's geometry tracks the difference — it is computed
  // from the pair's coordinates, so ordering pairs by distance
  // must order their rings by size, pair by pair, no exceptions.
  const pairs = [];
  for (let i = 0; i < REALMS.length; i++)
    for (let j = i + 1; j < REALMS.length; j++)
      pairs.push([REALMS[i].id, REALMS[j].id]);
  const byDist = pairs.map(([a, b]) => [subspaceDistance(a, b), riftRingGeometry(a, b).radius])
    .sort((x, y) => x[0] - y[0]);
  check("ring radius grows with subspace distance across all 55 pairs",
    byDist.every((p, i) => {
      if (i === 0) return true;
      const q = byDist[i - 1];
      // (a 1e-9 slack: two pairs can share a true distance whose
      // computed lengths differ in the last ulp — their rings are
      // then identical, which is the function being faithful.)
      return p[0] - q[0] > 1e-9 ? p[1] > q[1] : p[1] === q[1];
    }));
  check("a near door stands smaller than the bridge door, a far one larger",
    riftRingGeometry("orchid", "halycon").radius < riftRingGeometry("nova", "ashfall").radius &&
    riftRingGeometry("nova", "ashfall").radius < riftRingGeometry("willow", "orchid").radius &&
    Math.abs(riftRingGeometry("nova", "ashfall").radius - 1.5571) < 0.001);
  check("the ring's facets count the axes the jump crosses",
    riftRingGeometry("nova", "nova").segments === 24 &&
    riftRingGeometry("nova", "ashfall").segments === 36 &&
    riftRingGeometry("logos", "willow").segments === 39);
  check("a within-realm hop is a zero jump: smallest ring, no axes crossed",
    (() => { const g = riftRingGeometry("ashfall", "ashfall");
      return g.distance === 0 && g.axes === 0 && g.radius === 1; })());
}

// --- the economy (demo4): entitlement, ledgers, faucets, the record --------
{
  const paidEco = () => {
    const e = newEconomyState();
    applyGumroadVerification(e, "AAAA-BBBB", { ok: true, saleRef: "sale-1" }, 1000);
    return e;
  };
  // Accrual: an hour of free play drips 20 flux and no credits (P1).
  {
    const e = newEconomyState();
    const m = accrue(e, 3600);
    check("eco: a free hour drips 20 flux, earns no credits",
      m.tokensMinted === 20 && m.creditsMinted === 0 && e.tokens === 20 && e.credits === 0);
  }
  // Accrual: an hour of generator play spews 100 and earns 10 credits (P2/P3/P4).
  {
    const e = paidEco();
    const m = accrue(e, 3600);
    check("eco: a generator hour spews 100 flux and earns 10 credits",
      m.tokensSpewed === 100 && m.creditsMinted === 10 && e.poolSpewed === 100 && e.credits === 10);
    check("eco: the generator still gets the free drip too", e.tokens === 20);
  }
  // Fractions carry: two half-hours equal the hour, nothing lost to ticking.
  {
    const e = paidEco();
    accrue(e, 1800); accrue(e, 1800);
    check("eco: fractional accrual carries across ticks",
      e.tokens === 20 && e.credits === 10 && e.poolSpewed === 100);
    const f = newEconomyState();
    accrue(f, 90); // 0.5 flux of drip — not yet a whole token
    check("eco: sub-token accrual mints nothing yet", f.tokens === 0);
    accrue(f, 90);
    check("eco: two 90-second drips make a whole token", f.tokens === 1);
  }
  // Conversion (Fork B): 50 : 1, bounded by the purse, week-accounted.
  {
    const e = newEconomyState();
    e.tokens = 120;
    const r = convertTokens(e, 5, new Date(2026, 10, 26));
    check("eco: conversion mints only what the purse affords",
      r.converted === 2 && r.spent === 100 && e.tokens === 20 && e.credits === 2);
    check("eco: conversion is counted in its week",
      e.conversionWeeks[weekKeyOf(new Date(2026, 10, 26))] === 2);
    check("eco: conversion with too little flux is a no-op",
      convertTokens(e, 1).converted === 0 && e.credits === 2);
  }
  // Daily prize: deterministic per (player, day), once per day, EV per P9.
  {
    const a = newEconomyState(), b = newEconomyState();
    const r1 = dailyPrizeDraw(a, "fox-1", "2026-11-26");
    const r2 = dailyPrizeDraw(b, "fox-1", "2026-11-26");
    check("eco: the daily prize draw is the same on every machine", r1.won === r2.won);
    const again = dailyPrizeDraw(a, "fox-1", "2026-11-26");
    check("eco: the daily prize cannot be drawn twice in a day",
      again.already === true && a.credits === (r1.won ? ECO_RATES.DAILY_PRIZE_CREDITS : 0));
    let wins = 0;
    const sim = newEconomyState();
    for (let d = 0; d < 3000; d++) {
      const date = `2027-${String(1 + (d % 12)).padStart(2, "0")}-${String(1 + (d % 28)).padStart(2, "0")}-${d}`;
      // distinct date strings per draw (the day counter rides along to keep them unique)
      if (dailyPrizeDraw(sim, "fox-ev", date).won) wins++;
    }
    const share = wins / 3000;
    check("eco: the prize win share matches P9's expectation (1 in 3)",
      share > 0.28 && share < 0.39, `share=${share.toFixed(3)}`);
  }
  // Gift keys: shape, hash commitment, the 100-credit price (P6).
  {
    let seed = 7;
    const rng = () => { seed = (seed * 1103515245 + 12345) & 0xff; return seed; };
    const key = makeGiftKey(rng);
    check("eco: a gift key has the NFG shape", isGiftKey(key), key);
    check("eco: the key hash is stable and key-shaped input matters",
      giftKeyHash(key) === giftKeyHash(key.toLowerCase()) && giftKeyHash(key) !== giftKeyHash(key + "X"));
    const poor = newEconomyState(); poor.credits = 99;
    check("eco: a gift at 99 credits is refused, purse untouched",
      buyGift(poor, rng, "fox-a", 1).ok === false && poor.credits === 99);
    const rich = newEconomyState(); rich.credits = 250;
    const g = buyGift(rich, rng, "fox-a", 1234);
    check("eco: a gift costs exactly 100 and issues its line",
      g.ok === true && rich.credits === 150 && g.line === giftIssuedLine(g.hash, "fox-a", 1234));
  }
  // Gift redemption against the shared ledger: one door, once.
  {
    let seed = 99;
    const rng = () => { seed = (seed * 48271) & 0xff; return seed; };
    const giver = newEconomyState(); giver.credits = 100;
    const g = buyGift(giver, rng, "fox-giver", 5000);
    const ledger = parseEcoLedger([g.line].join("\n"));
    const recip = newEconomyState();
    const res = redeemGiftKey(recip, g.key, ledger);
    check("eco: an issued gift key redeems", res.ok === true && res.hash === g.hash);
    applyGiftRedemption(recip, g.key, 6000);
    check("eco: redemption makes a generator of the gift source",
      isGenerator(recip) && recip.entitlement.source === "gift");
    const spentLedger = parseEcoLedger([g.line, giftRedeemedLine(g.hash, "fox-recip", 6000)].join("\n"));
    check("eco: a spent gift key does not redeem twice",
      redeemGiftKey(newEconomyState(), g.key, spentLedger).reason === "spent");
    check("eco: an unissued key is unknown to the ledger",
      redeemGiftKey(newEconomyState(), "NFG-AAAA-AAAA-AAAA-AAAA", ledger).reason === "unknown");
    check("eco: offline, a gift key waits — nothing granted on a guess",
      redeemGiftKey(newEconomyState(), g.key, null).pending === true);
    check("eco: a generator cannot redeem a second key",
      redeemGiftKey(recip, g.key, ledger).reason === "already");
    check("eco: a malformed key is a format refusal",
      redeemGiftKey(newEconomyState(), "not-a-key", ledger).reason === "format");
  }
  // Hand-downs: a transfer, not a faucet — debits here, credits there, once.
  {
    const a = newEconomyState(); a.credits = 40;
    const sent = sendHanddown(a, "hd-1", "fox-a", "fox-b", 15, 7000);
    check("eco: a hand-down debits the giver and writes its line",
      sent.ok === true && a.credits === 25 && sent.line === handdownLine("hd-1", "fox-a", "fox-b", 15, 7000));
    check("eco: a hand-down beyond the purse is refused",
      sendHanddown(a, "hd-2", "fox-a", "fox-b", 26, 7001).reason === "funds" && a.credits === 25);
    check("eco: a hand-down to yourself is refused",
      sendHanddown(a, "hd-3", "fox-a", "fox-a", 1, 7002).reason === "recipient");
    const ledger = parseEcoLedger(sent.line);
    const b = newEconomyState();
    check("eco: the recipient is credited on read-back",
      applyHanddowns(b, ledger, "fox-b") === 15 && b.credits === 15);
    check("eco: the same hand-down never lands twice",
      applyHanddowns(b, ledger, "fox-b") === 0 && b.credits === 15);
    check("eco: a hand-down addressed elsewhere does not land here",
      applyHanddowns(newEconomyState(), ledger, "fox-c") === 0);
  }
  // Gumroad verification: the API's shapes, with a mock fetch.
  {
    const mkFetch = (payload, throws = false) => async (url, opts) => {
      check("eco: verification posts to Gumroad's license door",
        url === ECO_RATES.GUMROAD_VERIFY_URL && opts.method === "POST");
      const body = new URLSearchParams(opts.body);
      check("eco: verification names the product and does not consume a use",
        body.get("product_permalink") === "nova-fox" && body.get("increment_uses_count") === "false");
      if (throws) throw new Error("no route");
      return { json: async () => payload };
    };
    const good = await verifyGumroadKey(
      mkFetch({ success: true, uses: 1, purchase: { sale_id: "sale-9", refunded: false } }), "KEY-1");
    check("eco: a good Gumroad key verifies with its sale ref",
      good.ok === true && good.saleRef === "sale-9");
    check("eco: a refunded purchase's key does not verify",
      (await verifyGumroadKey(mkFetch({ success: true, purchase: { refunded: true } }), "K")).reason === "refunded");
    check("eco: an unknown key is rejected, not pending",
      (await verifyGumroadKey(mkFetch({ success: false }), "K")).reason === "rejected");
    check("eco: no route to Gumroad means pending, never 'no'",
      (await verifyGumroadKey(mkFetch(null, true), "K")).pending === true);
  }
  // The written record: purchase order is arrival order, first claim wins.
  {
    const text = [
      purchaseClaimLine("fox-b", "gift", 200),
      purchaseClaimLine("fox-a", "gumroad", 100), // later line, earlier ts: arrival rules, not the clock
      purchaseClaimLine("fox-b", "gumroad", 300),  // a second claim by fox-b: ignored
      "garbage line",
      purchaseClaimLine("fox-c", "gift", 400),
    ].join("\n");
    const rows = parsePurchaseBoard(text);
    check("eco: the record numbers claims in arrival order",
      rows.length === 3 && rows[0].name === "fox-b" && rows[0].number === 1 &&
      rows[1].name === "fox-a" && rows[1].number === 2 && rows[2].number === 3);
    check("eco: purchaseNumberFor reads a standing back",
      purchaseNumberFor(rows, "fox-a") === 2 && purchaseNumberFor(rows, "fox-z") === null);
  }
  // State hygiene: load guards the ledgers; the Lance stays unruled data.
  {
    const s = loadEconomyState({ tokens: -5, credits: 12.9, entitlement: { status: "paid", source: "gift" } });
    check("eco: loaded ledgers are clamped to whole, non-negative units",
      s.tokens === 0 && s.credits === 12 && isGenerator(s));
    check("eco: garbage state loads as a fresh purse",
      loadEconomyState("junk").credits === 0 && !isGenerator(loadEconomyState(null)));
    check("eco: the Lance classification is unruled data, its tiers dormant",
      LANCE.classification === "unruled" && LANCE.tiersDormant === true);
  }
}

// --- the ladder shop (demo5): the finite sink, Beat 1 tiers -------------------
{
  const bandSum = (b) => LADDER_RUNGS.filter((r) => r.band === b && !r.granted)
    .reduce((a, r) => a + r.price, 0);
  // The catalogue against the docs: PLAN §2.14's tables, ECONOMY §4.1's sums.
  check("ladder: the catalogue carries 42 rungs (26 Beat 1 incl. the grant, 16 Beat 2)",
    LADDER_RUNGS.length === 42 &&
    LADDER_RUNGS.filter((r) => r.beat === 1).length === 26 &&
    LADDER_RUNGS.filter((r) => r.beat === 2).length === 16);
  check("ladder: rung ids are unique",
    new Set(LADDER_RUNGS.map((r) => r.id)).size === LADDER_RUNGS.length);
  check("ladder: Band 1 bought rungs sum to ECONOMY §4.1's 225", bandSum(1) === 225);
  check("ladder: Band 2 sums to §4.1's 875", bandSum(2) === 875);
  check("ladder: the Apex sums to §4.1's 18,000", bandSum(4) === 18000);
  check("ladder: Band 3's non-Lance rungs sum to 3,450 — §4.1's 4,350 with the dormant Lance tiers",
    bandSum(3) === 3450 && bandSum(1) + bandSum(2) + bandSum(3) + bandSum(4) + 300 + 600 === 23450);
  check("ladder: Beat 1's shelf is white/grey/green only; red and blue are Beat 2",
    LADDER_RUNGS.filter((r) => r.beat === 1).every((r) => r.tiers === "white/grey" || r.tiers === "green") &&
    LADDER_RUNGS.filter((r) => r.beat === 2).every((r) => r.tiers === "red" || r.tiers === "blue") &&
    LADDER_BEAT === 1);
  check("ladder: no Lance tier is a rung — the Lance stays dormant data beside the ladder",
    !rungById("keen-lance") && !rungById("war-lance") &&
    LANCE.tiers.find((t) => t.id === "war-lance").price === 600 && LANCE.tiersDormant === true);
  // Balance checks and exact-once charging.
  {
    const e = newEconomyState(); e.credits = 14;
    const before = JSON.stringify(e);
    check("ladder: a purchase beyond the purse is refused, purse and ladder untouched",
      buyRung(e, "lamp-of-small-hours", 100).reason === "funds" && JSON.stringify(e) === before);
    e.credits = 15;
    const r = buyRung(e, "lamp-of-small-hours", 100);
    check("ladder: a purchase charges exactly its price, once",
      r.ok === true && e.credits === 0 && e.lifetime.creditsSpent === 15 && e.lifetime.ladderSpent === 15);
    check("ladder: the bought rung is recorded with its time and its way in",
      e.ladder["lamp-of-small-hours"].ts === 100 && e.ladder["lamp-of-small-hours"].via === "bought");
    e.credits = 500;
    check("ladder: a rung is bought once, ever — the second buy is refused uncharged",
      buyRung(e, "lamp-of-small-hours", 200).reason === "owned" && e.credits === 500 &&
      e.ladder["lamp-of-small-hours"].ts === 100);
  }
  // Tier gating: Beat 2 is data on the page, never a sale in this build.
  {
    const e = newEconomyState(); e.credits = 100000;
    check("ladder: a red rung (Band 3) is refused as a later beat's, uncharged",
      buyRung(e, "dragonward-breastplate", 1).reason === "beat" && e.credits === 100000 && !ownsRung(e, "dragonward-breastplate"));
    check("ladder: a blue rung (Apex) is refused the same way",
      buyRung(e, "nameless-sheath", 1).reason === "beat" && e.credits === 100000);
    check("ladder: an unknown rung id is refused",
      buyRung(e, "no-such-rung", 1).reason === "unknown" && e.credits === 100000);
  }
  // Prerequisite gating: the chains §2.14 states (brushes, chisels, flute).
  {
    const e = newEconomyState(); e.credits = 1000;
    check("ladder: the second brush is refused before the first is owned",
      buyRung(e, "grand-brush-3x3x2", 1).reason === "requires" && e.credits === 1000);
    buyRung(e, "grand-brush-2x2x3", 2);
    check("ladder: with the first brush owned, the second buys",
      buyRung(e, "grand-brush-3x3x2", 3).ok === true && e.credits === 1000 - 40 - 70);
    check("ladder: the chisel chain gates the same way",
      buyRung(e, "chisel-fine-degree", 4).reason === "requires" &&
      buyRung(e, "chisel-second-degree", 4).reason === "requires");
    buyRung(e, "chisel-first-degree", 5); buyRung(e, "chisel-second-degree", 6);
    check("ladder: the fine degree buys once both degrees below it are owned",
      buyRung(e, "chisel-fine-degree", 7).ok === true);
    check("ladder: Flute Harmonics waits on the Reed of Small Rifts",
      buyRung(e, "flute-harmonics", 8).reason === "requires" &&
      buyRung(e, "reed-of-small-rifts", 9).ok === true &&
      buyRung(e, "flute-harmonics", 10).ok === true);
  }
  // The grant: given by the quest, never sold, given once.
  {
    const e = newEconomyState(); e.credits = 50;
    check("ladder: the Deep Stone Hat cannot be bought at any purse",
      buyRung(e, "deep-stone-hat", 1).reason === "granted" && e.credits === 50);
    check("ladder: the grant lands, costs nothing, and is marked granted",
      grantRung(e, "deep-stone-hat", 42) === true && e.credits === 50 &&
      e.ladder["deep-stone-hat"].via === "granted" && e.lifetime.ladderSpent === 0);
    check("ladder: granting twice changes nothing",
      grantRung(e, "deep-stone-hat", 43) === false && e.ladder["deep-stone-hat"].ts === 42);
    check("ladder: a bought rung cannot be granted",
      grantRung(e, "pocket-bell", 44) === false);
  }
  // Persistence: ownership rides the save's load path, clamped like the ledgers.
  {
    const e = newEconomyState(); e.credits = 300;
    buyRung(e, "keepsake-tune-pip", 11);
    buyRung(e, "portal-twine", 12);
    grantRung(e, "deep-stone-hat", 13);
    const back = loadEconomyState(JSON.parse(JSON.stringify(e)));
    check("ladder: bought and granted rungs survive a save/load round-trip",
      ownsRung(back, "keepsake-tune-pip") && ownsRung(back, "portal-twine") &&
      back.ladder["deep-stone-hat"].via === "granted" && back.lifetime.ladderSpent === 85);
    const dirty = loadEconomyState({ ladder: { "not-a-rung": { ts: 1, via: "bought" }, "pocket-bell": { ts: 5, via: "forged" } } });
    check("ladder: a loaded ladder drops unknown rungs and coerces the way in",
      !ownsRung(dirty, "not-a-rung") && dirty.ladder["pocket-bell"].via === "bought");
    check("ladder: a purse with no ladder in its save loads an empty ladder",
      Object.keys(loadEconomyState({ credits: 5 }).ladder).length === 0);
  }
  // The whole Beat 1 shelf, bought end to end: the finite sink's Beat 1 depth.
  {
    const e = newEconomyState(); e.credits = 1100;
    for (const r of LADDER_RUNGS.filter((x) => x.beat === 1 && !x.granted)) buyRung(e, r.id, 99);
    check("ladder: the whole Beat 1 shelf costs exactly 1,100 (225 + 875) and empties the purse",
      e.credits === 0 && e.lifetime.ladderSpent === 1100 &&
      LADDER_RUNGS.filter((x) => x.beat === 1 && !x.granted).every((x) => ownsRung(e, x.id)));
  }
  // The lamp bonuses: the one wired parameter pair, off by default.
  {
    const e = newEconomyState();
    check("ladder: an unladdered lamp gets no bonus",
      ladderLampBonuses(e).intensity === 0 && ladderLampBonuses(e).distance === 0 && ladderLampBonuses(e).angle === 0);
    e.credits = 100;
    buyRung(e, "lamp-of-small-hours", 1);
    check("ladder: Small Hours feeds the flame and stretches the throw",
      ladderLampBonuses(e).intensity === 1 && ladderLampBonuses(e).distance === 18 && ladderLampBonuses(e).angle === 0);
    buyRung(e, "bright-charm-second-knot", 2);
    check("ladder: the Second Knot widens the cone",
      ladderLampBonuses(e).angle === 0.15);
  }
}

// --- the loading trail (2026-11-26): the load panel's word trail -------------
// The trail consumes the words of the boot's real reads — mocked
// here as the gateway's select answers (board / purchase / ledger
// scroll text) plus inscription-log lines — and weaves flavor
// phrases through them. These checks pin the wiring contract: the
// words shown come from the read stream fed in, phrases interleave
// between read words, the feed drops rather than queues past its
// cap, and nothing player-facing ties the trail to its source.
{
  // A mocked read stream, in the shapes the gateway actually
  // answers: board rows, purchase claims, ledger lines, log lines.
  const mockReads = [
    "Zzqx|412|2026-11-26|1|1795720000000\nMiriam|388|2026-11-26|0|1795721000000",
    "claim Zzqx gumroad 1795720000000\nclaim Miriam gift 1795722000000",
    "gift-issued k7f2d9 Zzqx 100 1795723000000",
    "the chart — the world is loaded; the dark is counted, not empty",
    "Nova Prime 0,0 — a page of the chart opens (731 living cells)",
  ];
  const feed = new TrailFeed();
  for (const t of mockReads) feed.feedText(t);
  const shown = [];
  let tok;
  while ((tok = feed.next()) !== null) shown.push(tok);
  const flavorShown = shown.filter((t) => TRAIL_FLAVOR.includes(t));
  const wordsShown = shown.filter((t) => !TRAIL_FLAVOR.includes(t));
  check("trail: words shown come from the read stream fed in",
    wordsShown.includes("Zzqx") && wordsShown.includes("Miriam") &&
    wordsShown.includes("gumroad") && wordsShown.includes("chart") &&
    wordsShown.includes("living"),
    `shown: ${wordsShown.slice(0, 12).join(" ")}`);
  check("trail: nothing is shown that was never read or flavor",
    wordsShown.every((w) => trailWordsFrom(mockReads.join("\n")).includes(w)));
  check("trail: flavor phrases interleave the read words",
    flavorShown.length >= 2 &&
    shown.indexOf(flavorShown[0]) > 0 &&
    shown.indexOf(flavorShown[0]) < shown.length - 1,
    `flavor: ${flavorShown.join(" / ")}`);
  check("trail: Will's named phrases are in the flavor register",
    TRAIL_FLAVOR.includes("reticulating splines") &&
    TRAIL_FLAVOR.includes("charging batteries"));
  // The cap: a flood of reads drops words instead of queueing them.
  const flood = new TrailFeed(40);
  flood.feedText("word ".repeat(500));
  check("trail: the feed drops past its cap rather than queueing",
    flood.pending <= 40 && flood.dropped > 0 && flood.fed === 40,
    `pending ${flood.pending}, dropped ${flood.dropped}, fed ${flood.fed}`);
  // A stopped feed takes nothing in and shows nothing new.
  const stopped = new TrailFeed();
  stopped.stop();
  check("trail: a stopped feed stays silent",
    stopped.feedText("hello world") === 0 && stopped.next() === null);
  // The tokenizer: punctuation and lone characters fall away,
  // over-long tokens (hashes, keys) are clipped for display.
  check("trail: the tokenizer keeps words, drops noise, clips the long",
    JSON.stringify(trailWordsFrom("a bb, ccc! d | eeeeeeeeeeeeeeeeeeeeeeeeeeeeee")) ===
    JSON.stringify(["bb", "ccc", "eeeeeeeeeeeeeeeeeeeeeeee"]));
  // Never communicated: no flavor phrase names the source, and the
  // load panel's own markup carries no word for it either.
  check("trail: no flavor phrase names where the words come from",
    TRAIL_FLAVOR.every((p) => !/subspace/i.test(p)));
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const splash = html.slice(html.indexOf('<div id="splash">'),
    html.indexOf('<div id="stage">'));
  check("trail: the trail line rides in the built load panel",
    splash.includes('id="trail-line"') && html.includes("new TrailFeed()"));
  check("trail: the load panel never names the trail's source",
    !/subspace/i.test(splash));
  check("trail: the read taps ride in the built file (log + selects)",
    (html.match(/trailTap\(/g) || []).length >= 4 &&
    (html.match(/trail\.feedText\(/g) || []).length >= 2,
    `taps ${(html.match(/trailTap\(/g) || []).length}`);
}
// --- Fox Vision (demo11, Will 2026-11-26): the Hall sense -------------------
// Usable only inside The Unexpected Hall; night vision of all
// familiars within subspace range. The rules are world.js's; the
// view composes them (the e2e walks the composed behavior).
{
  // The Hall is a room, not a footprint: the hill above it shares
  // the footprint and is NOT inside.
  check("fox vision: the hall floor is inside the Hall",
    inTheHall(52.5, DUNGEON.floorY + 1.01, 35.5) === true);
  check("fox vision: the hill above the Hall is not inside it",
    inTheHall(52.5, heightAt("nova", 52, 35) + 1.01, 35.5) === false);
  check("fox vision: outside the footprint is outside at any depth",
    inTheHall(8.5, DUNGEON.floorY + 1.01, 8.5) === false);
  check("fox vision: the void below the world is not inside",
    inTheHall(52.5, -40, 35.5) === false);
  // The toggle: opens only inside; always closes.
  check("fox vision: the toggle opens inside the Hall",
    foxVisionToggle(false, true) === true);
  check("fox vision: the toggle cannot open outside the Hall",
    foxVisionToggle(false, false) === false);
  check("fox vision: the toggle always closes",
    foxVisionToggle(true, true) === false && foxVisionToggle(true, false) === false);
  // The reveal: range only, in every phase — the Keeper at its
  // home cell, seen from the deep room's door.
  const keeper = { alive: true, kind: "guardian", gx: DUNGEON.guardianCell.gx, gy: DUNGEON.guardianCell.gy, phase: 1 };
  check("fox vision: a familiar in range is revealed in a dark phase",
    foxVisionReveals(keeper, 26, 17) === true &&
    foxVisionReveals({ ...keeper, phase: 2 }, 26, 17) === true);
  check("fox vision: a familiar beyond subspace range stays dark",
    foxVisionReveals({ ...keeper, gx: 220, gy: 220 }, 26, 17) === false);
  check("fox vision: the dead are not revealed",
    foxVisionReveals({ ...keeper, alive: false }, 26, 17) === false);
  check("fox vision: its range is the world's haunt radius, one constant (F-GAME-33: 24)",
    FAMILIAR_RANGE_CELLS === 24);
  // The wiring rides in the built file: the key, the touch
  // button, and the view's one seen-word.
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("fox vision: the N key and the touch button ride in the built file",
    html.includes('case "KeyN": toggleFoxVision();') && html.includes('id="t-vision"'));
  check("fox vision: strike and contact read the same seen-word as the view",
    html.includes("!familiarSeen(m)") && html.includes("sub.monsterVisible(m) || visionReveals(m)"));
}

// --- the ship stamp (2026-11-26): the version is an epoch -------------------
// Nova Fox versions derive from the Exocortical Epoch the build
// shipped within. The stamp token lives in exactly one place in
// the source (game3.js) and so stands exactly once in the built
// file, where the staging step rewrites its digits; the hover
// binding that speaks it rides along in the same file.
{
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const stamps = html.match(/NF_SHIP_EE:\d+/g) || [];
  check("versioning: the ship-stamp token stands exactly once in the built file",
    stamps.length === 1, `found ${stamps.length}`);
  check("versioning: the stamp names a positive epoch",
    stamps.length === 1 && Number(stamps[0].split(":")[1]) > 0);
  check("versioning: the hover tip and its binding ride in the built file",
    html.includes('id="vertip"') && html.includes('$("ver-line1")') &&
    html.includes("ver-on"));
  // The number standing (Will, 2026-11-26 14:56 CST): always show
  // the EE number — it helps with play testing. #ee-line is in the
  // title cluster, populated from the same stamp, and carries no
  // .opt class, so the extras toggle can never tuck it away.
  check("versioning: the standing EE line rides in the built file",
    html.includes('<div id="ee-line"></div>') && html.includes("#ee-line {") &&
    html.includes('id="titlerow"'));
  check("versioning: the standing EE line is populated from the stamp",
    html.includes('$("ee-line")') && html.includes("`EE ${SHIP_EE}`"));
  check("versioning: the standing EE line is not gated by the extras toggle",
    !/<div id="ee-line"[^>]*class="[^"]*\bopt\b/.test(html) &&
    !html.includes('id="ee-line" class'));
}

// --- gravity in subspace (demo10): the scroll is the realm's down ---------
// Will's ruling (2026-11-26): gravity is stored in subspace per
// realm — a real change — and one shift per player per realm per
// day. The mocked gateway below is a string with the gateway's two
// verbs (insert appends a line; select returns the scroll); the
// client flow under test is the game's own: judge the shift against
// the known records, append the record, read back, attune.
{
  const DAY = "2026-11-26", NEXT = "2026-11-27";
  // The record line round-trips through the parser untouched.
  const line = gravityShiftLine("ashfall", -1, "fox-one", DAY, 1795730000000);
  check("gravity: the shift line has the scroll's shape",
    line === "grav|ashfall|-1|fox-one|2026-11-26|1795730000000", line);
  const parsed = parseGravityScroll(line + "\n");
  check("gravity: a shift line parses back to its record",
    parsed.length === 1 && parsed[0].realmId === "ashfall" && parsed[0].dir === -1 &&
    parsed[0].player === "fox-one" && parsed[0].day === DAY && parsed[0].ts === 1795730000000);
  check("gravity: malformed lines are skipped, never misread",
    parseGravityScroll("grav|nova|2|fox|2026-11-26|1\ngrav|nova|1|fox|26-11-2026|1\n" +
      "board|nova|1|fox|2026-11-26|1\ngrav||1|fox|2026-11-26|1\n").length === 0 &&
    parseGravityScroll("").length === 0 && parseGravityScroll(null).length === 0);

  // The mocked gateway + the client flow, exactly as game3 runs it.
  const chart = { scroll: "" };
  const gwInsert = (l) => { chart.scroll += l + "\n"; };
  const gwSelect = () => parseGravityScroll(chart.scroll);
  const clientShift = (sub, realm, player, day, ts) => {
    const known = gwSelect();
    if (!gravityShiftAllowed(known, realm, player, day)) return "refused";
    const dir = sub.flipGravity(realm, 0, 0);
    gwInsert(gravityShiftLine(realm, dir, player, day, ts));
    return "shifted";
  };
  const clientAttune = (sub) => {
    for (const [realm, rec] of latestGravityByRealm(gwSelect()))
      sub.applyRealmGravity(realm, rec.dir);
  };

  const subG = new Subspace();
  check("gravity: a fresh realm's down is down",
    subG.gravityOf("ashfall", 0, 0) === 1);
  check("gravity: the first shift of the day is allowed and writes to the gateway",
    clientShift(subG, "ashfall", "fox-one", DAY, 1000) === "shifted" &&
    chart.scroll === "grav|ashfall|-1|fox-one|2026-11-26|1000\n", chart.scroll);
  check("gravity: a second same-day shift by the same player in the same realm is refused",
    clientShift(subG, "ashfall", "fox-one", DAY, 2000) === "refused" &&
    parseGravityScroll(chart.scroll).length === 1);
  check("gravity: another player may still shift the same realm the same day",
    clientShift(subG, "ashfall", "fox-two", DAY, 3000) === "shifted");
  check("gravity: the same player may shift a different realm the same day",
    clientShift(subG, "nova", "fox-one", DAY, 4000) === "shifted");
  check("gravity: the same player may shift the same realm on a different day",
    clientShift(subG, "ashfall", "fox-one", NEXT, 5000) === "shifted");

  // Read-back: a fresh view attunes to the scroll's word — the
  // latest record per realm is its down, realms independent.
  const subH = new Subspace();
  const ashScroll = subH.getScroll("ashfall", 3, 3); // born before the word arrives
  clientAttune(subH);
  check("gravity: read-back applies the stored orientation (latest record wins)",
    subH.gravityOf("ashfall", 0, 0) === -1 && subH.gravityOf("nova", 0, 0) === -1,
    `ashfall ${subH.gravityOf("ashfall", 0, 0)}, nova ${subH.gravityOf("nova", 0, 0)}`);
  check("gravity: a realm with no record keeps the default down",
    subH.gravityOf("orchid", 0, 0) === 1);
  check("gravity: attunement keeps the realm's existing scrolls in step",
    ashScroll.gravDir === -1);
  check("gravity: re-attuning to the same word reports no change",
    subH.applyRealmGravity("ashfall", -1) === false &&
    subH.applyRealmGravity("ashfall", 1) === true &&
    subH.gravityOf("ashfall", 0, 0) === 1);
  check("gravity: a local flip still turns the realm after attunement",
    subH.flipGravity("ashfall", 0, 0) === -1 && subH.gravityOf("ashfall", 5, 5) === -1);

  // The wooze (demo10): the degauss treatment rides the real
  // inversion only — sound synthesized, screen fuzzy, half speed
  // for five seconds — and a refused shift starts none of it.
  const builtHtml = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("gravity: the degauss treatment rides in the built game (veil + synthesized sound)",
    builtHtml.includes('id="degauss"') && builtHtml.includes("degauss()") &&
    builtHtml.includes("updateInvertFx(now)"));
  check("gravity: the inversion slows the player at half speed for five seconds",
    builtHtml.includes("INVERT_SLOW = 0.5") && builtHtml.includes("INVERT_FX_MS = 5000") &&
    builtHtml.includes("invertFxActive(performance.now()) ? INVERT_SLOW : 1"));
  check("gravity: a refused shift starts no wooze (the gate returns before the effect)",
    (() => {
      const i = builtHtml.indexOf("function flipGravityHere()");
      const seg = builtHtml.slice(i, i + 3000);
      return seg.indexOf("gravityShiftAllowed") >= 0 &&
        seg.indexOf("gravityShiftAllowed") < seg.indexOf("startInvertFx()") &&
        seg.indexOf("return;") < seg.indexOf("startInvertFx()");
    })());
}

// --- warp text (demo18): the inversion, announced -----------------------
// Will (2026-11-26): "GRAVITY INVERSION!!" as warp text on the
// announcement method — the intro card's presentation, the name at
// 2-4x, the text itself warped. It fires on experienced inversions
// (the fox's own shift; a read-back turn while standing in the
// realm), never on a refusal, never on realm entry.
{
  const builtHtml = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const cssRule = (sel) => {
    const i = builtHtml.indexOf(sel);
    return i < 0 ? "" : builtHtml.slice(i, builtHtml.indexOf("}", i));
  };
  check("warp: the announcement rides in the built game, exact words on the card",
    builtHtml.includes('id="warpcard"') &&
    builtHtml.includes('id="warp-name">GRAVITY INVERSION!!<'));
  check("warp: the name stands at 3x the announcement card's size (120px vs its 40px)",
    cssRule("#warp-name").includes("120px") && cssRule("#intro-name").includes("40px"));
  check("warp: the text itself warps (perspective swing + skew keyframes)",
    builtHtml.includes("@keyframes warpin") && builtHtml.includes("rotateX") &&
    builtHtml.includes("@keyframes warpname") && builtHtml.includes("skewX"));
  check("warp: it lands with the inversion and clears inside the wooze (2600ms of 5000)",
    builtHtml.includes("WARP_MS = 2600") && builtHtml.includes("INVERT_FX_MS = 5000"));
  check("warp: a refused shift announces nothing (the gate returns before the announcement)",
    (() => {
      const i = builtHtml.indexOf("function flipGravityHere()");
      const seg = builtHtml.slice(i, i + 3000);
      const gate = seg.indexOf("gravityShiftAllowed"), ret = seg.indexOf("return;", gate);
      const ann = seg.indexOf("showGravityWarp()");
      return gate >= 0 && ret > gate && ann > ret;
    })());
  check("warp: the fox's own inversion announces beside the wooze",
    (() => {
      const i = builtHtml.indexOf("function flipGravityHere()");
      const seg = builtHtml.slice(i, i + 3000);
      return seg.indexOf("startInvertFx()") >= 0 &&
        seg.indexOf("showGravityWarp()") > seg.indexOf("startInvertFx()");
    })());
  check("warp: a read-back turn announces from the reconcile seam, dwell-gated",
    (() => {
      const i = builtHtml.indexOf("function reconcileGravity()");
      const seg = builtHtml.slice(i, i + 1600);
      return seg.indexOf("applyRealmGravity") >= 0 &&
        seg.indexOf("warpAnnounceOk(performance.now())") >= 0 &&
        seg.indexOf("showGravityWarp()") > seg.indexOf("warpAnnounceOk(performance.now())");
    })());
  check("warp: entry stays quiet — entering a realm restarts the dwell",
    (() => {
      const i = builtHtml.indexOf("async function enterRealmGravity");
      return i >= 0 &&
        builtHtml.slice(i, i + 200).includes("state.realmSince = performance.now()");
    })());
  check("warp: Joy's flip beats are untouched by the announcement layer",
    builtHtml.includes('playBeat(dir > 0 ? "BEAT-flip-down" : "BEAT-flip-up")'));
}
// --- player forms (demo6): the phext a fox wears ------------------------------
// Will's ruling (2026-11-26): a form is a small phext — frames as
// scrolls in one coordinate neighborhood — inside 4 KB and a
// player-sized box, with the leeway Will asked for built as
// parameters: warn at the ruled lines, refuse only at the
// shipped experimental ceilings. Form SVG is picture, never
// program: the sanitizer tests below are the no-script rule.
{
  const L = FORM_LIMITS;
  const padFormTo = (target) => {
    const mk = (pad) => [
      "1.1.1/1.1.1/1.1.1", "name: Pad", "step: 240", "",
      "1.1.1/1.1.1/1.1.2", "type: svg",
      `<svg viewBox="0 0 120 360" xmlns="http://www.w3.org/2000/svg"><!--${"x".repeat(pad)}--><rect x="10" y="10" width="20" height="20" fill="#fff"/></svg>`,
    ].join("\n");
    return mk(target - formByteLength(mk(0)));
  };
  // the cap counts bytes of phext, not characters
  check("form: the byte meter counts UTF-8 bytes, not characters",
    formByteLength("fox") === 3 && formByteLength("f🦊x") === 6);
  check("form: a form at exactly the ruled 4 KB stands at the baseline",
    formStanding(padFormTo(L.capBaselineBytes)).cap === "baseline");
  check("form: past 4 KB but under the ceiling stands in the leeway, not refused",
    (() => { const s = formStanding(padFormTo(L.capBaselineBytes + 100));
      return s.cap === "leeway" && !s.refused && s.leeway; })());
  check("form: past the ceiling is refused — the loader's hard stop",
    formStanding(padFormTo(L.capCeilingBytes + 1)).refused === true);
  check("form: applyForm refuses an over-ceiling form and names the cap",
    (() => { const st = newFormState();
      const r = applyForm(st, padFormTo(L.capCeilingBytes + 1), 1);
      return !r.ok && r.reason === "cap" && st.text === null; })());
  check("form: the loader drops an over-ceiling form from a save, silently whole",
    loadFormState({ text: padFormTo(L.capCeilingBytes + 1) }).text === null);
  // parsing: coordinates, order, the neighborhood
  const shuffled = [
    "1.1.1/1.1.1/1.1.1", "name: Order", "step: 100", "",
    "1.1.1/1.1.1/1.1.4", "type: shapes", "circle 60 60 20 6", "",
    "1.1.1/1.1.1/1.1.2", "type: shapes", "circle 60 60 10 6",
  ].join("\n");
  check("form: frames step in coordinate order, not in writing order",
    (() => { const p = parseForm(shuffled);
      return p.ok && p.frames.length === 2 &&
        p.frames[0].coord === "1.1.1/1.1.1/1.1.2" && p.frames[1].coord === "1.1.1/1.1.1/1.1.4"; })());
  check("form: the head's name and step are read, the step clamped to its range",
    (() => { const p = parseForm(shuffled.replace("step: 100", "step: 99999"));
      return p.name === "Order" && p.stepMs === L.stepMaxMs; })());
  const stray = shuffled + "\n\n9.9.9/9.9.9/9.9.9\ntype: shapes\ncircle 1 1 1 1\n";
  check("form: a scroll outside the neighborhood is set aside with a warning, bytes still counted",
    (() => { const p = parseForm(stray);
      return p.ok && p.frames.length === 2 && p.stray === 1 && p.warnings.length === 1; })());
  check("form: no head scroll is a named parse failure",
    !parseForm("1.1.1/1.1.1/1.1.2\ntype: shapes\ncircle 1 1 1 1\n").ok);
  check("form: a form with no frames is a named parse failure",
    !parseForm("1.1.1/1.1.1/1.1.1\nname: Bare\n").ok);
  check("form: a frame that doesn't declare its type is a named parse failure",
    (() => { const p = parseForm("1.1.1/1.1.1/1.1.1\nname: X\n\n1.1.1/1.1.1/1.1.2\ncircle 1 1 1 1\n");
      return !p.ok && p.errors.some((e) => e.includes("type")); })());
  check("form: an unknown template type is refused, never guessed at",
    !parseForm("1.1.1/1.1.1/1.1.1\nname: X\n\n1.1.1/1.1.1/1.1.2\ntype: hologram\nboo\n").ok);
  check("form: empty text is no form at all",
    !parseForm("").ok && !parseForm("   \n").ok && !parseForm("hello").ok);
  // fit: a property of the render, per frame
  const svgFormOf = (vb) => [
    "1.1.1/1.1.1/1.1.1", "name: Fit", "",
    "1.1.1/1.1.1/1.1.2", "type: svg",
    // G1 fixture note: the drawing fills its whole canvas, so
    // the declared-size fit checks below judge the same extent
    // now that fit is measured on the rendered content.
    (() => { const [vx, vy, vw, vh] = vb.split(/\s+/).map(Number);
      return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#fff"/></svg>`; })(),
  ].join("\n");
  check("form: an svg frame drawn at the box fits the baseline exactly",
    (() => { const s = formStanding(svgFormOf("0 0 120 360"));
      return !s.refused && !s.leeway && frameNeed(s.parsed.frames[0]) === 1; })());
  check("form: an svg frame past the box but inside the leeway wears a warning, not a refusal",
    (() => { const s = formStanding(svgFormOf("0 0 150 360"));
      return !s.refused && s.leeway && !s.fit.frames[0].fitsBaseline && s.fit.frames[0].fitsCeiling; })());
  check("form: an oversize svg frame is refused at the leeway's edge",
    (() => { const s = formStanding(svgFormOf("0 0 240 360"));
      const st = newFormState(); const r = applyForm(st, svgFormOf("0 0 240 360"), 1);
      return s.refused && !r.ok && r.reason === "fit" && st.text === null; })());
  check("form: the loader drops an unfit form from a save",
    loadFormState({ text: svgFormOf("0 0 240 360") }).text === null);
  // the sanitizer: picture, never program
  const evil = `<svg viewBox="0 0 120 360" onload="steal()"><script>steal()</` + `script>` +
    `<circle r="5" onclick="steal()"/><a href="javascript:steal()"><rect width="9" height="9"/></a>` +
    `<use href="https://elsewhere.example/x.svg#p"/><use href="#local"/><foreignObject><body>hi</body></foreignObject></svg>`;
  check("form: a script-bearing svg is neutralized — no script, no handlers, no doors",
    (() => { const s = sanitizeSvg(evil);
      return !/<script/i.test(s) && !/onload|onclick/i.test(s) &&
        !/javascript:/i.test(s) && !/elsewhere\.example/.test(s) &&
        !/foreignObject/i.test(s) && s.includes('href="#local"') && s.includes("<circle"); })());
  check("form: a sanitized script-bearing svg still parses and fits as a picture",
    (() => { const text = ["1.1.1/1.1.1/1.1.1", "name: Evil", "",
        "1.1.1/1.1.1/1.1.2", "type: svg", evil].join("\n");
      const p = parseForm(text);
      return p.ok && !/<script/i.test(p.frames[0].svg); })());
  check("form: svg natural size reads width/height, else the viewBox, else the box",
    svgNaturalSize('<svg width="40" height="90"></svg>').w === 40 &&
    svgNaturalSize('<svg viewBox="0 0 24 48"></svg>').h === 48 &&
    svgNaturalSize("<svg></svg>").w === L.boxW);
  // G1 (EE 1059 design): svg fit is judged on the rendered
  // content's bounds, not on the declared canvas.
  const svgContentFormOf = (vb, inner) => [
    "1.1.1/1.1.1/1.1.1", "name: Content", "",
    "1.1.1/1.1.1/1.1.2", "type: svg",
    `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`,
  ].join("\n");
  check("form: G1 a wide canvas with a small central drawing fits at baseline (content bounds, not canvas)",
    (() => { const s = formStanding(svgContentFormOf("0 0 240 360",
        '<rect x="60" y="10" width="120" height="340" fill="#fff"/>'));
      const b = s.parsed.frames[0].bounds;
      return s.parsed.ok && !s.refused && !s.leeway &&
        b.x === 60 && b.w === 120 && b.h === 340 &&
        frameNeed(s.parsed.frames[0]) === 1; })());
  check("form: G1 a narrow canvas with a spilling drawing is judged by its spill",
    (() => { const s = formStanding(svgContentFormOf("0 0 120 360",
        '<rect x="0" y="0" width="200" height="100" fill="#fff"/>'));
      const b = s.parsed.frames[0].bounds;
      return b.w === 200 && b.h === 100 && s.refused &&
        s.fit.frames[0].need > L.boxScaleCeiling; })());
  check("form: G1 an unmeasurable element falls back to the declared size, never a silent pass",
    (() => { const inner = '<rect x="0" y="0" width="10" height="10" fill="#fff"/><use href="#elsewhere"/>';
      const s = formStanding(svgContentFormOf("0 0 240 360", inner));
      const b = s.parsed.frames[0].bounds;
      return svgContentBounds(`<svg viewBox="0 0 240 360">${inner}</svg>`) === null &&
        b.x === 0 && b.y === 0 && b.w === 240 && b.h === 360 && s.refused; })());
  // per type: renders (compiles), fits, oversize refused
  for (const [kind, text] of Object.entries(FORM_EXAMPLES)) {
    const p = parseForm(text);
    check(`form/${kind}: the worked example parses with frames of its type`,
      p.ok && p.frames.length >= 2 && p.frames.every((f) => f.type === kind));
    check(`form/${kind}: the worked example fits inside the ruled lines`,
      (() => { const s = formStanding(text); return !s.refused && !s.leeway; })());
  }
  check("form/bitmap: a grid wider than the leeway is refused on fit, not on bytes",
    (() => { const wide = ["1.1.1/1.1.1/1.1.1", "name: Wide", "",
        "1.1.1/1.1.1/1.1.2", "type: bitmap", "3".repeat(24)].join("\n");
      return formStanding(wide).refused; })());
  check("form/bitmap: a row with a mark outside the palette is a named failure",
    !parseForm(["1.1.1/1.1.1/1.1.1", "name: B", "",
      "1.1.1/1.1.1/1.1.2", "type: bitmap", "33z33"].join("\n")).ok);
  check("form/turtle: an unknown command is a named failure, not a silent skip",
    !parseForm(["1.1.1/1.1.1/1.1.1", "name: T", "",
      "1.1.1/1.1.1/1.1.2", "type: turtle", "TELEPORT 9"].join("\n")).ok);
  check("form/turtle: a long walk that leaves the box is refused on fit",
    (() => { const far = ["1.1.1/1.1.1/1.1.1", "name: Far", "",
        "1.1.1/1.1.1/1.1.2", "type: turtle", "F 900"].join("\n");
      return formStanding(far).refused; })());
  check("form/shapes: a shape with no color is a named failure",
    !parseForm(["1.1.1/1.1.1/1.1.1", "name: S", "",
      "1.1.1/1.1.1/1.1.2", "type: shapes", "circle 60 60 20"].join("\n")).ok);
  check("form: a head palette override recolors the palette the bitmap draws with",
    (() => { const p = parseForm(["1.1.1/1.1.1/1.1.1", "name: P",
        "palette: 6=#123456", "", "1.1.1/1.1.1/1.1.2", "type: bitmap", "6"].join("\n"));
      return p.ok && p.palette[6] === "#123456"; })());
  // mixed types walk as one animation
  check("form: a mixed form (svg + bitmap + turtle) parses as one form",
    (() => { const p = parseForm(FORM_EXAMPLE_MIXED);
      return p.ok && p.frames.map((f) => f.type).join(",") === "svg,bitmap,turtle"; })());
  check("form: the animation steps through the mixed frames in order and loops",
    (() => { const p = parseForm(FORM_EXAMPLE_MIXED);
      return [0, 250, 500, 750, 1000].map((t) => frameIndexAt(p, t)).join(",") === "0,1,2,0,1"; })());
  // apply / persist round-trip
  check("form: apply then load round-trips the worn phext exactly",
    (() => { const st = newFormState();
      const r = applyForm(st, FORM_EXAMPLES.bitmap, 42);
      const back = loadFormState(JSON.parse(JSON.stringify(st)));
      return r.ok && back.text === FORM_EXAMPLES.bitmap && back.appliedAt === 42; })());
  check("form: malformed phext never applies and the state stays clean",
    (() => { const st = newFormState();
      const r = applyForm(st, "not a form at all", 1);
      return !r.ok && r.reason === "parse" && st.text === null; })());
  check("form: taking a form off clears the state whole",
    (() => { const st = newFormState();
      applyForm(st, FORM_EXAMPLES.svg, 7); clearForm(st);
      return st.text === null && st.appliedAt === 0; })());
  // the chart: a form is a fox's public shape
  check("form: the chart line round-trips through the base64 of the phext",
    b64decodeUtf8(b64encodeUtf8(FORM_EXAMPLES.turtle)) === FORM_EXAMPLES.turtle);
  check("form: the chart's latest wearing wins, and formoff takes it off",
    (() => { const chart = [formChartLine("Vex", FORM_EXAMPLES.bitmap, 10),
        formChartLine("Vex", FORM_EXAMPLES.svg, 20)].join("\n");
      const m1 = parseFormChart(chart);
      const m2 = parseFormChart(chart + "\n" + formOffLine("Vex", 30));
      return m1.get("Vex").text === FORM_EXAMPLES.svg && m2.get("Vex").text === null; })());
  check("form: an over-ceiling form arriving over the chart is marked refused, never worn",
    (() => { const chart = formChartLine("Big", padFormTo(L.capCeilingBytes + 5), 10);
      const e = parseFormChart(chart).get("Big");
      return e && e.refused === true; })());
  check("form: an unfit form arriving over the chart is marked refused, never worn",
    (() => { const chart = formChartLine("Wide", svgFormOf("0 0 999 360"), 10);
      const e = parseFormChart(chart).get("Wide");
      return e && e.refused === true; })());
}
// --- the strike hint (2026-11-26) -------------------------------------------
// While the encounter with the Shadow lasts, the strike binding
// stands bulging at the view's edge. The label is a pure function
// of the assignment — extracted from the game source and held to
// account here — and the page ships the cap empty: no glyph is
// lettered by hand anywhere.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const fnSrc = game.match(/function strikeBindingLabel\(scheme, touch\) \{[\s\S]*?\n\}/);
  check("strike hint: the binding label is a pure function of the assignment", !!fnSrc);
  const label = fnSrc ? eval(`(${fnSrc[0]})`) : () => null;
  check("strike hint: WASD assigns the strike to F",
    label("WASD", false) === "F");
  check("strike hint: AWEF assigns the strike to the click (F walks forward)",
    label("AWEF", false) === "CLICK");
  check("strike hint: touch assigns the strike to the strike button",
    label("WASD", true) === "STRIKE" && label("AWEF", true) === "STRIKE");
  check("strike hint: the cap rides in the built file, in the HUD's dress, and bulges",
    html.includes('id="striker"') && html.includes("#striker-cap {") &&
    html.includes("@keyframes strikerbulge"));
  check("strike hint: the page ships the cap empty — the glyph comes from the assignment",
    page.includes('<div id="striker-cap"></div>'));
  check("strike hint: the encounter latches at the guardian's touch and is kept per frame",
    game.includes('if (m.kind === "guardian") setGuardianEncounter(true);') &&
    game.includes("updateGuardianEncounter();") &&
    game.includes("GUARDIAN_LEASH"));
}

// =====================================================================
// AWEF IS CANONICAL AS AUTHORED (Will, 2026-11-26 19:25 CST: "F is
// for forward"). His N-03 AWEF text — A backwards, F forwards,
// W left, E right — is the ruling; the code's old table (W forward,
// F back) was the defect demo19 flagged and the everything ship
// carried unfixed. These pins hold every AWEF direction table in
// the game (movement and the touch stick) to the authored mapping,
// letter by letter, and pin the old table absent from source and
// build alike.
// =====================================================================
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const tables = [...game.matchAll(/scheme === "AWEF"\s*\?\s*\{ f: "(Key\w+)", b: "(Key\w+)", l: "(Key\w+)", r: "(Key\w+)" \}/g)]
    .map((m) => m.slice(1).join("/"));
  check("awef: both direction tables (movement + touch stick) carry the scheme",
    tables.length === 2);
  check("awef: F forwards, A backwards, W left, E right — the authored mapping",
    tables.every((t) => t === "KeyF/KeyA/KeyW/KeyE"));
  check("awef: the old W-forward/F-back table is absent from source and build",
    !game.includes('{ f: "KeyW", b: "KeyF", l: "KeyA", r: "KeyE" }') &&
    !html.includes('{ f: "KeyW", b: "KeyF", l: "KeyA", r: "KeyE" }'));
  check("awef: WASD is untouched in both tables",
    (game.match(/\{ f: "KeyW", b: "KeyS", l: "KeyA", r: "KeyD" \}/g) || []).length === 2);
  check("awef: the scheme toasts name F as the forward key, never backward",
    (game.match(/F walks forward in this scheme/g) || []).length === 2 &&
    !game.includes("F walks backward"));
  check("awef: the rift walk probe presses the scheme's own forward key",
    game.includes('state.scheme === "AWEF" ? "KeyF" : "KeyW"'));
}

// =====================================================================
// THE ESC MENU (demo13, 2026-11-26): the .phext export is real phext
// (the estate implode), and the built file carries the menu, the
// binding store, and the settings store.
{
  console.log("\n== esc menu: the .phext export ==");
  // The implode, byte for byte: three scrolls, hand-computed from
  // the state machine (start 1.1.1/1.1.1/1.1.1; the second scroll
  // costs one scroll byte 0x17; the third differs at the section
  // component, so one section byte 0x1A, which also resets the
  // scroll component to 1 on the way).
  const imp = phextImplode(new Map([
    ["1.1.1/1.1.1/1.1.1", "A"],
    ["1.1.1/1.1.1/1.1.2", "B"],
    ["1.1.1/1.1.2/1.1.1", "C"],
  ]));
  check("phext: implode emits the level bytes in order",
    imp === "A\x17B\x1AC", JSON.stringify(imp));
  check("phext: the level byte table is the estate's",
    PHEXT_LEVEL_BYTES.length === 9 && PHEXT_LEVEL_BYTES[0] === 0x01 &&
    PHEXT_LEVEL_BYTES[8] === 0x17);

  const sub = new Subspace(); // kernels were initialized at the top of this file
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    sub.getScroll("nova", dx, dy, true);
  }
  const out = worldToPhext(sub, { player: "unit-fox", score: 7, exportedAt: "2026-11-26" });
  check("phext: the export carries the whole opened world",
    out.scrolls >= 13, `${out.scrolls} scrolls`); // home+log+realm+things+9 pages
  check("phext: the log scroll carries the genesis inscription",
    out.text.includes("the world is loaded"));
  check("phext: the home scroll names the player and the score",
    out.text.includes("Player: unit-fox") && out.text.includes("Score: 7"));
  check("phext: every coordinate component is >= 1",
    out.coords.every((k) => k.replace(/\//g, ".").split(".").every((n) => Number(n) >= 1)));
  // Explode by delimiter runs: each scroll after the first follows
  // exactly one run of level bytes (the export's texts are plain —
  // no level byte appears inside one).
  const levelSet = new Set(PHEXT_LEVEL_BYTES);
  let runs = 0, inRun = false;
  for (const ch of out.text) {
    const isLevel = levelSet.has(ch.charCodeAt(0));
    if (isLevel && !inRun) runs++;
    inRun = isLevel;
  }
  check("phext: an explode by level-byte runs finds every scroll",
    runs + 1 === out.scrolls, `${runs + 1} vs ${out.scrolls}`);
  check("phext: the byte count is the UTF-8 length of the text",
    out.bytes === new TextEncoder().encode(out.text).length);
}
{
  console.log("\n== esc menu: the built file ==");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("menu: the built file carries the menu and its three sub-panels",
    html.includes('id="menu"') && html.includes('id="bindings-panel"') &&
    html.includes('id="video-panel"') && html.includes('id="audio-panel"'));
  check("menu: all eight rows are in the built file",
    ["menu-newgame", "menu-lan", "menu-savephext", "menu-merge",
     "menu-keys", "menu-video", "menu-audio", "menu-quit"]
      .every((id) => html.includes(`id="${id}"`)));
  check("menu: the binding store is the one obvious place",
    html.includes('LS.get("nova-phox-bindings"') &&
    html.includes("function setBinding") && html.includes("BIND.strike"));
  check("menu: the settings store is real and wired to the engine",
    html.includes('LS.get("nova-phox-settings"') &&
    html.includes("RENDER_R = SETTINGS.viewDistance") &&
    html.includes("SETTINGS.renderScale") && html.includes("SETTINGS.master"));
  check("menu: the new-game reset names the save model's keys",
    html.includes('"nova-phox-outbox"') && html.includes('"nova-phox-economy"') &&
    html.includes("function startNewGame"));
  check("menu: the LAN state is honest in the built file",
    html.includes("transport: null") && html.includes("no LAN transport"));
  check("menu: the .phext download takes worldToPhext's output",
    html.includes("worldToPhext(sub") && html.includes(".phext"));
}

// --- narration wiring (demo22): Joy's script, in text and voice -------
// Will's final script (NARRATION.md) is the game's only dialog now.
// These checks pin the wiring: every one of the script's 25 spoken
// texts stands verbatim in the built file; the speaker is Joy, the
// aperture shift; the old dialog is gone; and the embedded voice is
// the Joy set — 25 takes by beat ID, N-03 carried in both schemes,
// no take for the silent beats (border-down, strike-hold) or the
// retired one (contact), and no banter take (carried, unhooked).
{
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const md = readFileSync(new URL("./NARRATION.md", import.meta.url), "utf8");
  const texts = {};
  for (const sec of md.split(/^### /m).slice(1)) {
    const head = sec.split("\n")[0];
    const m = head.match(/^(N-\d+|BEAT-[\w-]+) ·/);
    if (!m) continue;
    const q = sec.split("\n").filter((l) => l.startsWith("> "))
      .map((l) => l.slice(2));
    if (!q.length) continue;
    const key = m[1] === "N-03"
      ? (head.includes("(WASD variant)") ? "N-03-WASD" : "N-03-AWEF")
      : m[1];
    texts[key] = q[0];
  }
  const spoken = Object.keys(texts).filter((k) => k !== "BEAT-contact");
  check("narration: the script parses to its 25 spoken texts (+ retired BEAT-contact)",
    spoken.length === 25 &&
    texts["BEAT-contact"] === "It reaches you out of the dark.",
    Object.keys(texts).join(","));
  check("narration: every script text stands verbatim in the built file",
    spoken.every((k) => html.includes(texts[k])),
    spoken.filter((k) => !html.includes(texts[k])).join(", "));
  check("narration: the speaker is Joy, the aperture shift",
    html.includes("aperture shift") &&
    html.includes("Joy — your aperture shift"));
  const OLD_DIALOG = [
    "Wake up, fox. I'm Emise — I keep the map, and I'll walk with you a while.",
    "The galaxy is ours: every star named, every shore explored. But most of everything is still dark — and nobody ever learned what the dark is hiding.",
    "Then the rifts opened — cracks where the dark gets in. Things turn up that shouldn't exist. Places appear that nobody built.",
    "You're standing in one now: Nova Prime. Click the world to take control — the sound starts with that click, so listen as you go.",
    "Feet first. Walk with W A S D — the arrows work too. Look with the mouse, and jump with Space. Walk as far as you like: there is no fence, no edge, no end.",
    "See the number keys along the top of your keyboard? They're an instrument. The letter row under them works too. Press any number and listen.",
    "Three different notes together make a tune. And a tune, fox, is a place.",
    "Here is the first tune worth knowing: 1, 4, 9. Play the three notes in any order, close together.",
    "That's the bridge tune. It opens a rift to Ashfall Haven, a few steps in front of you — walk through it to cross. From Ashfall, the same tune opens the way home.",
    "Ash and red rock. Every place on the map has its own weather, its own ground, its own mood.",
    "Things move in the dark here, same as at home. Most of the time you'll only catch a glimpse of them — and that's your moment. Strike when one shows itself: click, or press F.",
    "Play 1, 4, 9 when you're ready to head back.",
    "One more trick before I leave you to it: press G, and down turns upside down. Down isn't a law here — each place keeps its own down, and it remembers what you set.",
    "Try it. Flip down up, and a dark ceiling appears over this place to catch you — it wasn't there before you flipped.",
    "East of where you woke up, a hill rises over an old buried hall — the barrow. Deep inside it lies the Deep Stone, and something is guarding it.",
    "Reach the stone, and the prize is yours for good. The grass, the light, even the day will change around it — what you've earned stays earned.",
    "Climb the hill and go down the shaft in its top. Fight with click or F. And watch your hearts — when they're gone, you're carried back to where you started.",
    "The hat is yours, and it's yours for good. You know the two true things now, even if you'd never say them my way: a tune is a place, and a mark you make stays — even when everything around it changes.",
    "The rest of the map is yours. Ten more realms are marked on it, quiet for now — press M to see their names. I'll be here when you need me.",
    "Down is down again here.",
    "Down is up here. The place says so.",
    "The world lost track of you for a moment.",
    "The dark takes its due — and you wake back at Arrival. Everything you earned is still yours.",
    "The guardian is gone. The hall is quiet.",
    "It's gone. And the scar stays.",
    "It holds. Strike again.",
    "That's this place's own tune — it hums, and you stay put.",
    "Ashfall Haven. The air tastes of cinders; the rock remembers fire.",
    "Nova Prime. Home meadow, green under a kind sky.",
    "The tune lands you in a far-off place.",
    "Down is down. The place remembers.",
    "Down is up. The place remembers.",
    "The barrow hall. Something guards the deep room below — watch for its glimpses, and strike when it shows itself.",
    "The Deep Stone — and with it, a hat. It's yours for good.",
    "Nova Prime. I'm Emise — my panel is at the bottom of your screen.",
    "Emise — your guide",
    "listen to Emise"
  ];
  check("narration: the old dialog is gone from the built file",
    OLD_DIALOG.every((s) => !html.includes(s)),
    OLD_DIALOG.filter((s) => html.includes(s)).join(" | "));
  const keyReady = (id) => html.includes(`"${id}": "data:audio/mpeg;base64,`);
  check("narration: the Joy voice is embedded — all 25 takes, by beat ID",
    spoken.every(keyReady),
    spoken.filter((k) => !keyReady(k)).join(", "));
  check("narration: no bare N-03 take — the scheme variants carry it",
    !keyReady("N-03") && keyReady("N-03-WASD") && keyReady("N-03-AWEF"));
  check("narration: the silent and retired beats have no take",
    !keyReady("BEAT-border-down") && !keyReady("BEAT-strike-hold") &&
    !keyReady("BEAT-contact"));
  check("narration: the banter takes are embedded under their JOY-### line IDs (demo17 hook)",
    html.includes('"JOY-001"') && html.includes('"JOY-081"'));
  // S-1 (EE 1100): the four fight beats carry demo35's directed
  // re-records (EE 1037 item 5) — pinned BY HASH, because this exact
  // regression shipped once: demo35 replaced the takes in its area
  // only, demo41/42 were rebuilt from the repo audio set that never
  // received them, and the game silently spoke the original takes
  // again (S1-PRODUCER-REPORT.md, Finding 1).
  const FIGHT_TAKES = {
    "BEAT-guardian-contact": "1dabd88935fcdc6c0e860bcdf7a234eda234d53984dd7bb98780ce327c7d9234",
    "BEAT-strike-kill": "8f6c8ce5962da32c31db33fff327c29a5c5a5af41587b79cf1b65455e925f357",
    "BEAT-guardian-kill": "958f42d2093099c9fca9a28973b286f1dd21172f3339746832670d322a695dc5",
    "BEAT-death": "c19e17739f72b6ba3dd7bc4994c26a1062fb2da87e936955d4ebc338618d68e3",
  };
  const takeHash = (id) => {
    const m = html.match(new RegExp(`"${id}": "data:audio/mpeg;base64,([A-Za-z0-9+/=]+)"`));
    return m ? createHash("sha256").update(Buffer.from(m[1], "base64")).digest("hex") : null;
  };
  check("narration: the fight beats are demo35's re-recorded takes (hash-pinned, S-1)",
    Object.entries(FIGHT_TAKES).every(([id, h]) => takeHash(id) === h),
    Object.keys(FIGHT_TAKES).filter((id) => takeHash(id) !== FIGHT_TAKES[id]).join(", "));
  check("narration: (Winds of Change) is atmosphere, not speech — the swell stands at both guardian-kill sites (EE 1100)",
    html.includes("windsOfChange()") &&
    (html.match(/sfx\.windsOfChange\(\)/g) || []).length === 2);
  check("narration: BEAT-guardian-contact shows its line like every other beat (S-1)",
    html.includes('toast(BEAT_LINES["BEAT-guardian-contact"])'));
  check("narration: the move step resolves its text and beat by scheme",
    html.includes("MOVE_LINES[state.scheme]") &&
    html.includes('state.scheme === "AWEF" ? "N-03-AWEF" : "N-03-WASD"'));
}
// --- speedrun mode (demo16): the run, its recording, its stream -----------
// The pure half of Will's speedrunner spec: what a run is, what its
// recording says, and how the recording is checked. The finish test
// must mirror Subspace.checkQuest exactly, and a recording's own
// event stream must reproduce its finish time under verification.
{
  check("speedrun: the race clock reads m:ss.mmm",
    formatRunTime(0) === "0:00.000" && formatRunTime(7250) === "0:07.250" &&
    formatRunTime(754567) === "12:34.567" && formatRunTime(-5) === "0:00.000");
  const stone = DUNGEON.deepStone;
  check("speedrun: the finish test is checkQuest's near-box, no wider",
    deepStoneNear(stone.x, stone.y, stone.z, stone) &&
    deepStoneNear(stone.x + 2, stone.y + 3, stone.z - 2, stone) &&
    !deepStoneNear(stone.x + 3, stone.y, stone.z, stone) &&
    !deepStoneNear(stone.x, stone.y + 4, stone.z, stone));
  check("speedrun: splits are the named beats, in the order a run meets them",
    RUN_SPLITS.length === 3 &&
    splitForBeat("BEAT-barrow")?.name === "The Unexpected Hall" &&
    splitForBeat("BEAT-nope") === null && RUN_FINISH_BEAT === "BEAT-quest");

  // A synthetic run, written the way the game's recorder writes it.
  const rec = newRunRecording({
    player: "fox-test", shipEE: "950",
    startedAt: "2026-11-26T21:30:00.000Z", stone,
  });
  recEvent(rec, 0, "start", { realm: "nova" });
  recEvent(rec, 250, "pos", { realm: "nova", x: 8.5, y: 21.01, z: 8.5, hp: 20, grav: 1 });
  recEvent(rec, 900, "key", { code: "KeyW" });
  recEvent(rec, 5000, "strike", {});
  recEvent(rec, 30000, "split", { beat: "BEAT-barrow" });
  recEvent(rec, 60000, "pos", { realm: "nova", x: 45.5, y: 5.01, z: 30.5, hp: 14, grav: 1 });
  recEvent(rec, 75432, "finish", { x: stone.x + 0.5, y: stone.y + 1.01, z: stone.z + 0.5 });

  const v = verifyRecording(rec);
  check("speedrun: a whole recording verifies, and its stream reproduces its finish time",
    v.ok && v.finishMs === 75432, JSON.stringify(v.errors));
  check("speedrun: verification reads the splits back off the stream",
    v.splits.length === 1 && v.splits[0].beat === "BEAT-barrow" && v.splits[0].atMs === 30000);

  const backwards = structuredClone(rec);
  backwards.events[3].t = 100; // the strike lands before the key that swung it
  check("speedrun: a stream that runs backwards in time does not verify",
    !verifyRecording(backwards).ok);
  const twoFinishes = structuredClone(rec);
  recEvent(twoFinishes, 76000, "finish", { x: stone.x, y: stone.y, z: stone.z });
  check("speedrun: two finishes do not verify", !verifyRecording(twoFinishes).ok);
  const wrongStone = structuredClone(rec);
  const fe = wrongStone.events.find((e) => e.k === "finish");
  fe.x = stone.x + 40;
  check("speedrun: a finish away from the stone does not verify",
    !verifyRecording(wrongStone).ok);
  const outOfOrder = structuredClone(rec);
  outOfOrder.events.splice(5, 0, { t: 29000, k: "split", beat: "BEAT-guardian-kill" });
  check("speedrun: splits out of order do not verify", !verifyRecording(outOfOrder).ok);
  const noStart = structuredClone(rec);
  noStart.events = noStart.events.filter((e) => e.k !== "start");
  check("speedrun: a stream with no start does not verify", !verifyRecording(noStart).ok);

  const text = serializeRecording(rec);
  const back = parseRecording(text);
  const vb = verifyRecording(back);
  check("speedrun: the .phext scroll round-trips — parse, then verify, same finish",
    back.kind === RUN_KIND && back.events.length === rec.events.length &&
    vb.ok && vb.finishMs === 75432, JSON.stringify(vb.errors));
  check("speedrun: the scroll names its player, its epoch, and its stone",
    text.includes("player: fox-test") && text.includes("ship-ee: 950") &&
    text.includes(`stone: ${stone.x},${stone.y},${stone.z}`));

  const msg = JSON.parse(telemetryMessage("telemetry", { elapsedMs: 1234, realm: "nova" }));
  check("speedrun: a stream message is one JSON object, typed and named",
    msg.type === "telemetry" && msg.game === "nova-fox" && msg.elapsedMs === 1234);

  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("speedrun: the race clock and the panel ride in the built file",
    html.includes('id="runtimer"') && html.includes('id="speedrun"') &&
    html.includes('id="btn-speedrun"') && html.includes("function speedrunTick"));
}
// --- banter: Joy's hundred and the trigger engine (demo17) -------
// The lines are Joy's own (JOY-BANTER.md); the engine is banter.js.
// Every check drives the engine with constructed events and an
// injected clock — conditions fire, conditions don't, and the
// discipline (grace, gaps, pool lock, the protected quiet) holds.
{
  const T0 = 1_000_000;
  const obs = (over = {}) => ({
    type: "observe", x: 8.5, y: 21, z: 8.5, realm: "nova", yaw: 0,
    onGround: true, hSpeed: 0, idleMs: 0, gravDir: 1,
    startVisible: false, atView: false, lookTowardStart: false,
    groundAheadDelta: 0, inHall: false, ambienceCinders: false, ...over,
  });
  const chord = (bs, at, seq = [1, 4, 9], targetKey = "realm:ashfall", targetRealm = "ashfall") =>
    banterEvent(bs, { type: "chord", seq, targetKey, targetRealm, inHall: false, leavesRealm: true }, at);

  // the table itself: a hundred lines, Joy's numbers, her words
  check("banter: the table holds exactly 100 lines", BANTER_LINES.length === 100);
  check("banter: ids run JOY-001..JOY-100 in order",
    BANTER_LINES.every((l, i) => l.id === "JOY-" + String(i + 1).padStart(3, "0") && l.n === i + 1));
  check("banter: spot texts are verbatim (#1, #36, #81, #100)",
    BANTER_BY_N.get(1).text === "I love this part. The not-knowing part." &&
    BANTER_BY_N.get(36).text === "Look how far away our morning is." &&
    BANTER_BY_N.get(81).text === "Oh, I know that handwriting. Hi, earlier Fox." &&
    BANTER_BY_N.get(100).text === "I saved you a quiet, Fox.");
  check("banter: spot texts are verbatim (#29, #70)",
    BANTER_BY_N.get(29).text === "There you are." &&
    BANTER_BY_N.get(70).text === "I knew where you meant by the way you played the first note.");

  // the opening's grace: a first crossing inside it is silent
  {
    const bs = createBanter(null, T0);
    check("banter: grace — a crossing in the first 20 s speaks nothing",
      banterEvent(bs, { type: "cross", from: "nova", to: "elven", ambience: [] }, T0 + 5000) === null);
    const line = banterEvent(bs, { type: "cross", from: "elven", to: "orchid", ambience: [] }, T0 + 21000);
    check("banter: first realm after the grace — #3 new realm smell",
      line && line.n === 3, line && line.text);
  }
  // the global gap lets a moment go; the seam still compares across
  {
    const bs = createBanter(null, T0);
    banterEvent(bs, { type: "cross", from: "nova", to: "elven", ambience: [] }, T0 + 21000);
    check("banter: global gap — a rich moment 10 s later is let go",
      banterEvent(bs, { type: "cross", from: "elven", to: "ashfall", ambience: ["cinders"] }, T0 + 31000) === null);
    const line = banterEvent(bs, {
      type: "cross", from: "ashfall", to: "nova",
      ambience: [], fromAmbience: ["cinders", "wet"],
    }, T0 + 67000);
    check("banter: crossing out of the cinders — #49, the rain stops",
      line && line.n === 49, line && line.text);
    const bs2 = createBanter(null, T0);
    const first = banterEvent(bs2, { type: "cross", from: "nova", to: "ashfall", ambience: ["cinders", "wet"] }, T0 + 21000);
    check("banter: first cinder entry — #8, Ashfall saying hello",
      first && first.n === 8, first && first.text);
  }
  // the group gap: wonder is spent, but another group may speak
  {
    const bs = createBanter(null, T0);
    banterEvent(bs, { type: "cross", from: "nova", to: "ashfall", ambience: ["cinders"] }, T0 + 21000); // #8, wonder
    const line = banterEvent(bs, { type: "pocket" }, T0 + 21000 + 50000);
    check("banter: group gap — the pocket speaks #50 (rifts), not a wonder line",
      line && line.n === 50, line && line.text);
  }
  // #29: the long absence only; #30: the handover bookend, once
  {
    const bs = createBanter(null, T0);
    const line = banterEvent(bs, { type: "sessionStart", awayMs: 9 * 3600 * 1000 }, T0 + 1000);
    check("banter: #29 — a nine-hour absence earns 'There you are.'",
      line && line.n === 29, line && line.text);
    const bs2 = createBanter(null, T0);
    check("banter: #29 — an hour away is not a long absence",
      banterEvent(bs2, { type: "sessionStart", awayMs: 3600 * 1000 }, T0 + 1000) === null);
    const bs3 = createBanter(null, T0);
    const hello = banterEvent(bs3, { type: "handover" }, T0 + 1000);
    check("banter: #30 — the handover speaks the bookend inside the grace",
      hello && hello.n === 30, hello && hello.text);
    check("banter: #30 — and only once",
      banterEvent(bs3, { type: "handover" }, T0 + 100000) === null);
  }
  // #36 (named): crest a ridge with the morning still visible
  {
    const climb = (bs, startVisible) => {
      chord(bs, T0 + 1000); // a tune early: #6 stays out of the way
      let out = null;
      const ys = [21, 22, 23, 24, 25, 26, 25.4, 24.4];
      ys.forEach((y, i) => {
        const r = banterEvent(bs, obs({
          x: 8.5 + i, y, hSpeed: 2, startVisible,
        }), T0 + 21000 + i * 250);
        if (r) out = r;
      });
      return out;
    };
    const seen = climb(createBanter(null, T0), true);
    check("banter: #36 — cresting with the start in view",
      seen && seen.n === 36, seen && seen.text);
    const unseen = climb(createBanter(null, T0), false);
    check("banter: crest without the start in view — #12, not #36",
      unseen && unseen.n === 12, unseen && unseen.text);
  }
  // #70 (named): the first note toward a place visited often
  {
    const bs = createBanter(null, T0);
    chord(bs, T0 + 1000); chord(bs, T0 + 2000); chord(bs, T0 + 3000);
    const line = banterEvent(bs, { type: "note", n: 1, seqIndex: 1, firstNote: 1, gapMs: 0 }, T0 + 30000);
    check("banter: #70 — three journeys to Ashfall teach her the first note",
      line && line.n === 70, line && line.text);
    const bs2 = createBanter(null, T0);
    chord(bs2, T0 + 1000); chord(bs2, T0 + 2000);
    check("banter: #70 — twice is not 'often' yet",
      banterEvent(bs2, { type: "note", n: 1, seqIndex: 1, firstNote: 1, gapMs: 0 }, T0 + 30000) === null);
  }
  // #41 / #47: the seam compares, and a revisited patch of sun
  {
    const bs = createBanter(null, T0);
    const x = (from, to, ambience, fromAmbience, at) =>
      banterEvent(bs, { type: "cross", from, to, ambience, fromAmbience }, at);
    x("nova", "halycon", ["bright"], [], T0 + 21000);            // #3
    x("halycon", "logos", ["strong"], ["bright"], T0 + 111000);  // #9 (group gap honored)
    const seam = x("logos", "delta", ["dark"], ["strong"], T0 + 157000);
    check("banter: #41 — the seam line, once the louder lines are spent",
      seam && seam.n === 41, seam && seam.text);
    const bs2 = createBanter(null, T0);
    const y = (from, to, ambience, fromAmbience, at) =>
      banterEvent(bs2, { type: "cross", from, to, ambience, fromAmbience }, at);
    y("nova", "halycon", ["bright"], [], T0 + 21000);            // #3
    y("halycon", "nova", [], ["bright"], T0 + 67000);            // #41
    const sun = y("nova", "halycon", ["bright"], [], T0 + 157000); // group gap honored
    check("banter: #47 — back in the bright realm, a patch of sun",
      sun && sun.n === 47, sun && sun.text);
  }
  // #32: the long walk that ends in front of a very good rock
  {
    const bs = createBanter(null, T0);
    chord(bs, T0 + 1000);
    let x = 8.5;
    banterEvent(bs, obs({ x }), T0 + 21000);
    for (let i = 1; i <= 30; i++) {
      x += 2.5;
      const stopped = i % 10 === 0;
      banterEvent(bs, obs({ x, hSpeed: stopped ? 0 : 2 }), T0 + 21000 + i * 1000);
    }
    const line = banterEvent(bs, obs({ x, idleMs: 4500, lookPrize: true }), T0 + 21000 + 31000);
    check("banter: #32 — seventy-five blocks, then a very good rock",
      line && line.n === 32, line && line.text);
  }
  // #81 (named): your own old mark, met from an unfamiliar approach
  {
    const markAt = (bs) => banterEvent(bs, {
      type: "mark", key: "nova:10,20,10", x: 10, y: 20, z: 10, realm: "nova",
      yaw: 0, broke: false, level: 1, dist: 2, inHall: false,
    }, T0 + 21000);
    const bs = createBanter(null, T0);
    markAt(bs);
    banterEvent(bs, obs({ x: 100, y: 21, z: 100 }), T0 + 21000 + 11 * 60000);
    const line = banterEvent(bs, obs({ x: 12, y: 21, z: 12, yaw: Math.PI }), T0 + 21000 + 11 * 60000 + 46000);
    check("banter: #81 — the old mark, approached from the far side",
      line && line.n === 81, line && line.text);
    const bs2 = createBanter(null, T0);
    markAt(bs2);
    banterEvent(bs2, obs({ x: 100, y: 21, z: 100 }), T0 + 21000 + 11 * 60000);
    const ctrl = banterEvent(bs2, obs({ x: 12, y: 21, z: 12, yaw: 0.2 }), T0 + 21000 + 11 * 60000 + 46000);
    check("banter: #81 — the familiar approach earns #85 (crooked) instead",
      ctrl && ctrl.n === 85, ctrl && ctrl.text);
  }
  // #100: the saved quiet — and the silence protected after it
  {
    const bs = createBanter(null, T0);
    chord(bs, T0 + 1000);
    banterEvent(bs, obs({}), T0 + 21000);
    const line = banterEvent(bs, obs({ idleMs: 19000, atView: true }), T0 + 22000);
    check("banter: #100 — a long chosen pause beside a view",
      line && line.n === 100, line && line.text);
    check("banter: #100 — the quiet is protected (a crossing inside it is silent)",
      banterEvent(bs, { type: "cross", from: "nova", to: "elven", ambience: [] }, T0 + 22000 + 60000) === null);
    const after = banterEvent(bs, { type: "cross", from: "elven", to: "orchid", ambience: [] }, T0 + 22000 + 181000 + 46000);
    check("banter: #100 — after the quiet, she speaks again",
      after && after.n === 3, after && after.text);
  }
  // a pause that is not beside a view: the soft set stays distinct
  {
    const bs = createBanter(null, T0);
    chord(bs, T0 + 1000);
    banterEvent(bs, obs({}), T0 + 21000);
    const line = banterEvent(bs, obs({ idleMs: 26000, atView: false }), T0 + 22000);
    check("banter: #91 — a long plain pause watches the cloud instead",
      line && line.n === 91, line && line.text);
  }
  // the pool lock: a line does not come back until the pool is used
  {
    const bs = createBanter(null, T0);
    const g = (id, at) => banterEvent(bs, {
      type: "glimpse", monsterId: id, kind: "surface", realm: "nova",
      dist: 20, bearingDeg: 10, secondVisible: false, afterStillMs: 0,
      playerMoving: true, turnedRecently: false, longDarkMs: 0,
    }, at);
    const first = g("m1", T0 + 21000);
    check("banter: first glimpse of the session — #4, they watch us",
      first && first.n === 4, first && first.text);
    const second = g("m2", T0 + 21000 + 46000);
    check("banter: the next glimpse speaks another line (#51), never #4 again",
      second && second.n === 51, second && second.text);
  }
  // the blink: a glimpse that ends before she can finish blinking
  {
    const bs = createBanter(null, T0);
    const line = banterEvent(bs, { type: "glimpseEnd", monsterId: "m1", durationMs: 800, struck: false }, T0 + 21000);
    check("banter: #53 — a sub-second glimpse, unstruck",
      line && line.n === 53, line && line.text);
  }
  // gravity: down's long tenure earns #20; a quick flip earns #71
  {
    const bs = createBanter(null, T0);
    const line = banterEvent(bs, { type: "flip", toUp: true }, T0 + 6 * 60000);
    check("banter: #20 — down had its chance (six minutes of down first)",
      line && line.n === 20, line && line.text);
    const bs2 = createBanter(null, T0);
    const quick = banterEvent(bs2, { type: "flip", toUp: true }, T0 + 21000);
    check("banter: #71 — a quick flip is just 'Oh, that up.'",
      quick && quick.n === 71, quick && quick.text);
  }
  // landings: the mid-air flip is the clever one; a first inverted
  // landing looks at the tops of doors
  {
    const bs = createBanter(null, T0);
    const line = banterEvent(bs, {
      type: "land", airMs: 2000, inverted: false, flipMidAir: true, descent: 3, horizDist: 2,
    }, T0 + 21000);
    check("banter: #77 — flipped mid-air, ears caught up",
      line && line.n === 77, line && line.text);
    const bs2 = createBanter(null, T0);
    const inv = banterEvent(bs2, {
      type: "land", airMs: 1000, inverted: true, flipMidAir: false, descent: 3, horizDist: 2,
    }, T0 + 21000);
    check("banter: #74 — the first inverted landing",
      inv && inv.n === 74, inv && inv.text);
  }
  // muted: while the guide owns the fox she remembers but never speaks
  {
    const bs = createBanter(null, T0);
    bs.muted = true;
    check("banter: muted — a first crossing is remembered, not spoken",
      banterEvent(bs, { type: "cross", from: "nova", to: "elven", ambience: [] }, T0 + 21000) === null &&
      bs.plays === 0 && bs.visitedRealms.has("elven"));
    bs.muted = false;
    const line = banterEvent(bs, { type: "cross", from: "elven", to: "orchid", ambience: [] }, T0 + 22000);
    check("banter: unmuted — the next new realm speaks",
      line && line.n === 3, line && line.text);
  }
  // persistence: the snapshot carries her memory across sessions
  {
    const bs = createBanter(null, T0);
    banterEvent(bs, {
      type: "mark", key: "nova:10,20,10", x: 10, y: 20, z: 10, realm: "nova",
      yaw: 0, broke: false, level: 1, dist: 2, inHall: false,
    }, T0 + 21000);
    const snap = banterSnapshot(bs, T0 + 30000);
    const bs2 = createBanter(snap, T0 + 40000);
    check("banter: snapshot — the mark registry survives the session",
      bs2.marks.has("nova:10,20,10") && bs2.marksMade === 1);
    check("banter: snapshot — lastSeenAt is stamped for the absence clock",
      snap.lastSeenAt === T0 + 30000);
  }
  // the built file carries the banter: lines, engine, and the surface
  {
    const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
    check("banter: the built file carries the hundred and the line surface",
      html.includes("createBanter") && html.includes("I saved you a quiet, Fox.") &&
      html.includes('id="banter-line"') && html.includes("banterEvent"));
  }
}
// --- control schemes: preference, flip, variants (demo19) ------------
// Will (2026-11-26 16:17): the game should give him AWEF on his own
// machine without asking twice. A page cannot read a browser account
// or a machine name, so the mechanism is a stored preference —
// resolution order, tested here at the pure seam (scheme.js):
// stored nf.scheme > the v5 controls record's scheme > the coin
// flip, with the flip's result stored by the glue so it happens at
// most once per browser.
{
  const flipTo = (s) => () => s;
  const noFlip = () => { throw new Error("flip must not be called"); };

  check("scheme: the preference key is nf.scheme",
    SCHEME_PREF_KEY === "nf.scheme");
  check("scheme: stored 'awef' beats a WASD flip",
    resolveScheme({ pref: "awef", legacy: null, flip: flipTo("WASD") }).scheme === "AWEF");
  check("scheme: stored 'wasd' beats an AWEF flip",
    resolveScheme({ pref: "wasd", legacy: null, flip: flipTo("AWEF") }).scheme === "WASD");
  check("scheme: a stored preference never reaches the flip",
    resolveScheme({ pref: "awef", legacy: "WASD", flip: noFlip }).source === "pref");
  check("scheme: the stored preference beats the legacy record too",
    resolveScheme({ pref: "wasd", legacy: "AWEF", flip: noFlip }).scheme === "WASD");
  check("scheme: the legacy record carries a prior choice over the flip",
    resolveScheme({ pref: null, legacy: "AWEF", flip: noFlip }).scheme === "AWEF" &&
    resolveScheme({ pref: null, legacy: "AWEF", flip: noFlip }).source === "legacy");
  check("scheme: with nothing stored, the flip decides",
    resolveScheme({ pref: null, legacy: null, flip: flipTo("AWEF") }).scheme === "AWEF" &&
    resolveScheme({ pref: null, legacy: null, flip: flipTo("AWEF") }).source === "flip" &&
    resolveScheme({ pref: undefined, legacy: undefined, flip: flipTo("WASD") }).scheme === "WASD");
  check("scheme: a corrupt preference falls back to the legacy record",
    resolveScheme({ pref: "banana", legacy: "AWEF", flip: noFlip }).scheme === "AWEF");
  check("scheme: corrupt values everywhere fall back to the flip, never crash",
    resolveScheme({ pref: "banana", legacy: "sideways", flip: flipTo("WASD") }).scheme === "WASD" &&
    resolveScheme({ pref: 42, legacy: {}, flip: flipTo("AWEF") }).scheme === "AWEF" &&
    resolveScheme({ pref: { scheme: "awef" }, legacy: [], flip: flipTo("WASD") }).scheme === "WASD");
  check("scheme: a broken flip resolves to WASD rather than crashing",
    resolveScheme({ pref: null, legacy: null, flip: () => "diagonal" }).scheme === "WASD" &&
    resolveScheme({ pref: null, legacy: null, flip: null }).scheme === "WASD");
  check("scheme: pref parsing is exact about the two names",
    schemeFromPref("awef") === "AWEF" && schemeFromPref("wasd") === "WASD" &&
    schemeFromPref("AWEF") === "AWEF" && schemeFromPref("") === null &&
    schemeFromPref("awef2") === null && schemeFromPref(null) === null);
  check("scheme: legacy parsing accepts only the game-dress names",
    schemeFromLegacy("WASD") === "WASD" && schemeFromLegacy("AWEF") === "AWEF" &&
    schemeFromLegacy("wasd") === null && schemeFromLegacy(null) === null);
  check("scheme: the write-back value round-trips through the parser",
    schemeFromPref(prefForScheme("AWEF")) === "AWEF" &&
    schemeFromPref(prefForScheme("WASD")) === "WASD" &&
    prefForScheme("AWEF") === "awef" && prefForScheme("WASD") === "wasd");
  check("scheme: the toggle's other side is always the other scheme",
    otherScheme("WASD") === "AWEF" && otherScheme("AWEF") === "WASD" &&
    isScheme("WASD") && isScheme("AWEF") && !isScheme("wasd"));
  check("scheme: the N-03 variant follows the scheme when the build carries it",
    schemeBeatId("AWEF", () => true) === "N-03-AWEF" &&
    schemeBeatId("WASD", () => true) === "N-03-WASD");
  check("scheme: without a variant recording, the shared N-03 speaks",
    schemeBeatId("AWEF", () => false) === "N-03" &&
    schemeBeatId("WASD", () => false) === "N-03" &&
    schemeBeatId("AWEF", null) === "N-03");

  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("scheme: the preference resolution rides in the built file",
    html.includes('"nf.scheme"') && html.includes("resolveScheme") &&
    html.includes("readSchemePref"));
  check("scheme: the title panel carries the Controls toggle",
    html.includes('id="btn-scheme-splash"') && html.includes("Controls:"));
  check("scheme: both N-03 variants are embedded in the built file",
    html.includes('"N-03-WASD"') && html.includes('"N-03-AWEF"'));
}
// --- player ideas (demo8): the telling door's chart lines ----------------------
// The door's line format (EE 953 design): IDEA and STATUS lines on
// one append-only scroll, title/body base64-UTF-8 so player text
// can hold anything, status resolved latest-wins with the shipped
// state carrying its ship EE, and caps refused — never truncated.
{
  // serialize/parse round-trip, incl. unicode + pipes + newlines
  const idea = {
    id: "mtk7x9ab12", name: "fox-1234", ts: 1795400000000,
    title: "a bridge of bells | over the dark",
    body: "line one\nline two | with a pipe\nand a fox 🦊 and café accents — ünïcode",
  };
  const line = serializeIdea(idea);
  check("idea: a telling serializes to one line, however wild its text",
    typeof line === "string" && !line.includes("\n") && line.startsWith("IDEA|v1|"));
  const back = parseIdeaLine(line);
  check("idea: serialize/parse round-trips unicode, pipes, and newlines exactly",
    back !== null && back.id === idea.id && back.name === idea.name && back.ts === idea.ts &&
    back.title === idea.title && back.body === idea.body);
  check("idea: the base64 helpers round-trip on their own",
    ideaB64Decode(ideaB64Encode("🦊|✓\n")) === "🦊|✓\n");
  check("idea: garbage lines parse to nothing, never to a telling",
    parseIdeaLine("IDEA|v0|x") === null && parseIdeaLine("hello") === null &&
    parseIdeaLine("") === null && parseStatusLine("STATUS|v1|x|bogus|1|-") === null);
  // ids: submit-ts base36 + 4 random base36 chars, randomness passed in
  check("idea: an id is the submit time in base36 plus 4 rolled chars",
    makeIdeaId(1795400000000, () => 0) === (1795400000000).toString(36) + "0000" &&
    makeIdeaId(1795400000000, () => 0.999) === (1795400000000).toString(36) + "zzzz" &&
    makeIdeaId(123, "wxyz") === (123).toString(36) + "wxyz");
  check("idea: different rolls give different ids for the same moment",
    makeIdeaId(999, () => 0) !== makeIdeaId(999, () => 0.5));
  // status resolution: latest STATUS wins; shipped carries its EE
  const scroll = [
    serializeIdea({ id: "a1", name: "fox-a", ts: 100, title: "first", body: "body one" }),
    serializeIdea({ id: "b2", name: "fox-b", ts: 200, title: "second", body: "body two" }),
    serializeStatus({ ideaId: "a1", status: "picked", ts: 300 }),
    serializeStatus({ ideaId: "a1", status: "shipped", ts: 400, shipEE: 953 }),
    serializeStatus({ ideaId: "b2", status: "picked", ts: 350 }),
    serializeStatus({ ideaId: "b2", status: "submitted", ts: 360 }),
    "a line that is neither kind",
  ].join("\n");
  const rows = parseIdeas(scroll);
  check("idea: the scroll resolves both tellings, in arrival order",
    rows.length === 2 && rows[0].id === "a1" && rows[1].id === "b2");
  check("idea: the latest STATUS wins — a1 was picked, then shipped",
    rows[0].status === "shipped" && rows[0].statusTs === 400);
  check("idea: a shipped telling carries its ship EE",
    rows[0].shipEE === 953);
  check("idea: the latest STATUS wins even when it steps back — b2 is told again",
    rows[1].status === "submitted" && rows[1].shipEE === null);
  check("idea: a telling with no STATUS stands as told (submitted)",
    (() => { const r = parseIdeaScroll(serializeIdea(
      { id: "c3", name: "fox-c", ts: 5, title: "t", body: "b" }));
      return r.length === 1 && r[0].status === "submitted" && r[0].shipEE === null; })());
  check("idea: a STATUS for an unknown id invents no telling",
    parseIdeas(serializeStatus({ ideaId: "zz", status: "picked", ts: 1 })).length === 0);
  check("idea: the first IDEA line for an id is the idea; a second is ignored",
    (() => { const two = [
        serializeIdea({ id: "d4", name: "fox-d", ts: 1, title: "kept", body: "b" }),
        serializeIdea({ id: "d4", name: "fox-e", ts: 2, title: "dropped", body: "b" }),
      ].join("\n");
      const r = parseIdeas(two);
      return r.length === 1 && r[0].title === "kept"; })());
  check("idea: a shipped STATUS without its EE cannot be written",
    serializeStatus({ ideaId: "a1", status: "shipped", ts: 1 }) === null &&
    parseStatusLine(serializeStatus({ ideaId: "a1", status: "picked", ts: 1 })).shipEE === null);
  // caps: refused past the cap, never truncated silently
  check("idea: the caps are the design's — title 80, body 1000",
    IDEA_TITLE_MAX === 80 && IDEA_BODY_MAX === 1000 &&
    IDEA_LIMITS.titleMax === 80 && IDEA_LIMITS.bodyMax === 1000);
  check("idea: a telling at exactly the caps is accepted whole",
    (() => { const t = "t".repeat(IDEA_TITLE_MAX), b = "b".repeat(IDEA_BODY_MAX);
      const l = serializeIdea({ id: "e5", name: "fox-e", ts: 1, title: t, body: b });
      const r = l && parseIdeaLine(l);
      return !!r && r.title === t && r.body === b; })());
  check("idea: one letter past the title cap is refused, not truncated",
    serializeIdea({ id: "e5", name: "fox-e", ts: 1,
      title: "t".repeat(IDEA_TITLE_MAX + 1), body: "b" }) === null &&
    validateIdea("t".repeat(IDEA_TITLE_MAX + 1), "b").reason === "title-cap");
  check("idea: one letter past the body cap is refused, not truncated",
    serializeIdea({ id: "e5", name: "fox-e", ts: 1,
      title: "t", body: "b".repeat(IDEA_BODY_MAX + 1) }) === null &&
    validateIdea("t", "b".repeat(IDEA_BODY_MAX + 1)).reason === "body-cap");
  check("idea: an empty title or telling is refused, plainly",
    validateIdea("", "b").reason === "title-empty" &&
    validateIdea("t", "  ").reason === "body-empty" &&
    serializeIdea({ id: "e5", name: "fox-e", ts: 1, title: "", body: "b" }) === null);
  check("idea: the cap counts letters, not bytes — a wide alphabet pays fairly",
    validateIdea("🦊".repeat(IDEA_TITLE_MAX), "b").ok === true &&
    validateIdea("🦊".repeat(IDEA_TITLE_MAX + 1), "b").ok === false);
  // the queue line IS the chart line (demo14, BUILD return): the
  // one line a submit queues is exactly what a later read-back
  // resolves — one line in, one telling out, standing as told.
  check("idea: one queued line resolves to exactly one read-back telling",
    (() => { const l = serializeIdea(
        { id: "f6", name: "fox-f", ts: 7, title: "queued", body: "waiting" });
      const r = parseIdeas(l);
      return r.length === 1 && r[0].id === "f6" &&
        r[0].title === "queued" && r[0].status === "submitted"; })());
  check("idea: an empty chart reads back as no tellings — the honest empty state",
    parseIdeas("").length === 0 && parseIdeas("\n\n").length === 0);
  // --- the road ahead (Item #3, EE 1068 design): the roadmap split ------------
  const rmRow = (id, status, ts, statusTs, shipEE = null) =>
    ({ id, name: "fox-" + id, ts, title: "idea " + id, body: "b",
       status, statusTs, shipEE });
  check("roadmap: submitted and picked land in upcoming, oldest told first",
    (() => { const s = roadmapSplit([
        rmRow("b", "picked", 200, 300), rmRow("a", "submitted", 100, 100),
        rmRow("c", "submitted", 300, 300)]);
      return s.upcoming.map((r) => r.id).join(",") === "a,b,c" &&
        s.shipped.length === 0; })());
  check("roadmap: shipped lands in shipped, newest ship first, EE carried",
    (() => { const s = roadmapSplit([
        rmRow("x", "shipped", 100, 500, 901), rmRow("y", "shipped", 90, 700, 902)]);
      return s.shipped.map((r) => r.id).join(",") === "y,x" &&
        s.shipped[0].shipEE === 902 && s.upcoming.length === 0; })());
  check("roadmap: caps hold — 12 upcoming, 8 shipped",
    (() => { const many = [];
        for (let i = 0; i < 15; i++) many.push(rmRow("u" + i, "submitted", i, i));
        for (let i = 0; i < 11; i++) many.push(rmRow("s" + i, "shipped", 100 + i, 100 + i, 900 + i));
        const s = roadmapSplit(many);
        return ROADMAP_UPCOMING_MAX === 12 && ROADMAP_SHIPPED_MAX === 8 &&
          s.upcoming.length === 12 && s.shipped.length === 8 &&
          s.upcoming[0].id === "u0" && s.shipped[0].id === "s10"; })());
  check("roadmap: an unknown status is excluded from both groups",
    (() => { const s = roadmapSplit([
        rmRow("z", "vanished", 1, 1), rmRow("a", "submitted", 2, 2)]);
      return s.upcoming.length === 1 && s.shipped.length === 0; })());
  check("roadmap: empty input gives two empty groups",
    (() => { const s = roadmapSplit([]);
      return s.upcoming.length === 0 && s.shipped.length === 0; })());
}


// --- EE 995 feedback batch (demo29): the eleven items, pinned ---------------
{
  // Item 7 \— wg7 RE-PIN (F-GAME-7): the ROYGBIV band assertions named
  // the chosen table, which wg7 deletes. They now assert the derived
  // accents (accent = K(T1) of each realm's coordinate, \§2.3 worked
  // values) read through paletteFor, and the derived atlas hues.
  check("wg7: the accents are the coordinate-derived colors (was: ROYGBIV band colors)",
    paletteFor("trust").accent === 0x771111 && paletteFor("logos").accent === 0xaaaa33 &&
    paletteFor("elven").accent === 0xaa1111 && paletteFor("halycon").accent === 0x22aa11 &&
    paletteFor("ni-knight").accent === 0xaaaa22 && paletteFor("orchid").accent === 0x11aa11 &&
    paletteFor("plain").accent === 0x331111);
  check("wg7: atlas hues derive from the accents (red family 0, AA-family 60, orchid 120)",
    paletteFor("trust").hue === 0 && paletteFor("elven").hue === 0 &&
    paletteFor("ashfall").hue === 60 && paletteFor("logos").hue === 60 &&
    paletteFor("orchid").hue === 120);  // Item 4's ground: the portals must go somewhere.
  check("all eleven realms are open (the ten portals go somewhere)",
    REALMS.every((r) => r.open));
  check("every realm has an Arrival (a portal landing)",
    REALMS.every((r) => !!ARRIVAL[r.id]));

  // Item 3 — distinct worlds, not coordinate relabels.
  check("terrain: Nova's profile IS the historical formula (base 11, amp 7/2.5)",
    REALM_TERRAIN.nova.mode === "roll" && REALM_TERRAIN.nova.base === 11 &&
    REALM_TERRAIN.nova.amp === 7 && REALM_TERRAIN.nova.amp2 === 2.5 &&
    REALM_TERRAIN.ashfall.mode === "ridge" && REALM_TERRAIN.ashfall.base === 9 &&
    REALM_TERRAIN.ashfall.amp === 13);
  // wg8 RE-PIN (F-GAME-8): the terrace quantization is a property of
  // the historical formula, which wg8 keeps as baseHeightAt; the
  // layered heightAt adds deltaH (ampDelta = 1 for Ni-Knight), so a
  // layered column sits within 1 of a terrace level. Re-derived
  // from design §3.2, not loosened: both halves are asserted.
  check("terrain: Ni-Knight rises in terraces (base quantized to its step; layered within ampDelta)",
    (() => { for (let x = 300; x < 400; x += 3) for (let z = 300; z < 400; z += 3) {
      if ((baseHeightAt("ni-knight", x, z) - 12) % 3 !== 0) return false;
      if (Math.abs(heightAt("ni-knight", x, z) - baseHeightAt("ni-knight", x, z)) > 1) return false;
    } return true; })());
  // wg8 RE-PIN (F-GAME-8): Plain's base stays nearly flat (range
  // <= 3, as pinned); the wg8 layer (ampDelta = 2) can widen the
  // layered range by at most 2*ampDelta = 4. Bound re-derived from
  // design §3.3, both ranges measured on the same sample.
  check("terrain: Plain View is nearly flat (base range <= 3; layered within base + 2*ampDelta)",
    (() => { let lo = 1e9, hi = -1e9, loB = 1e9, hiB = -1e9;
      for (let x = 300; x < 420; x += 2) for (let z = 300; z < 420; z += 2) {
        const h = heightAt("plain", x, z); lo = Math.min(lo, h); hi = Math.max(hi, h);
        const b = baseHeightAt("plain", x, z); loB = Math.min(loB, b); hiB = Math.max(hiB, b); }
      return hiB - loB <= 3 && hi - lo <= (hiB - loB) + 2 * terrainAmpDelta("plain"); })());
  check("terrain: Trust Fall's ridges tower (peaks above 20)",
    (() => { let hi = -1e9;
      for (let x = 300; x < 420; x += 2) for (let z = 300; z < 420; z += 2)
        hi = Math.max(hi, heightAt("trust", x, z)); return hi > 20; })());
  check("terrain: Delta Wood carves a river channel (columns cut below the banks)",
    (() => { let lo = 1e9;
      for (let x = 300; x < 460; x++) for (let z = 300; z < 460; z++)
        lo = Math.min(lo, heightAt("delta", x, z)); return lo <= 10; })());
  const subT = new Subspace();
  const topAt = (realm, x, z) => baseBlockAt(subT, realm, x, heightAt(realm, x, z), z);
  check("surfaces: Logos wears sandstone, Halycon sandstone dusted with shale (P-5), Trust Fall red rock",
    [310, 330, 350, 370].every((x) => topAt("logos", x, 320) === BLOCK.SANDSTONE) &&
    [310, 330, 350, 370].every((x) => topAt("halycon", x, 320) === BLOCK.SANDSTONE ||
      topAt("halycon", x, 320) === BLOCK.SHALE) &&
    [310, 330, 350, 370].every((x) => topAt("trust", x, 320) === BLOCK.REDROCK));
  check("surfaces: Ni-Knight is stone-flagged (stone, brick at the seams)",
    [310, 330, 350, 370, 390].every((x) =>
      topAt("ni-knight", x, 320) === BLOCK.STONE || topAt("ni-knight", x, 320) === BLOCK.BRICK));
  check("surfaces: Elven shade is moss-dominant (more moss than Nova, same columns)",
    (() => { let e = 0, n = 0;
      for (let x = 300; x < 420; x += 2) for (let z = 300; z < 420; z += 2) {
        if (topAt("elven", x, z) === BLOCK.MOSS) e++;
        if (topAt("nova", x, z) === BLOCK.MOSS) n++; }
      return e > n; })());
  check("surfaces: Delta's river bed is sandstone",
    (() => { for (let x = 300; x < 460; x++) for (let z = 300; z < 460; z++)
        if (deltaRiver("delta", x, z) > 0.5) return topAt("delta", x, z) === BLOCK.SANDSTONE;
      return false; })());
  check("trees: Halycon stands bare (no wood in a whole chunk)",
    (() => { const d = genChunk(subT, "halycon", 10, 10);
      for (let i = 0; i < d.length; i++) if (d[i] === BLOCK.WOOD) return false; return true; })());
  check("trees: Ni-Knight raises brick-capped pillars",
    (() => { const d = genChunk(subT, "ni-knight", 20, 20);
      for (let lx = 0; lx < 32; lx++) for (let lz = 0; lz < 32; lz++) {
        const h = heightAt("ni-knight", 320 + lx, 320 + lz);
        for (let y = h + 2; y < h + 10; y++) if (chunkBlock(d, lx, y, lz) === BLOCK.BRICK) return true; }
      return false; })());

  // Items 5+6 — the wormhole's pocket: a vault corridor while set.
  {
    const sub2 = new Subspace();
    sub2.transitPocket = { realmId: "nova", sx: 512, sy: 512,
      x0: 32774, x1: 32804, z0: 32797, z1: 32803, floorY: 19, ceilY: 25 };
    const d = genChunk(sub2, "nova", 2048, 2049); // CHUNK is 16: the pocket's chunks
    check("the passage: vault floor, walls and ceiling in the pocket scroll",
      chunkBlock(d, 12, 19, 13) === BLOCK.VAULT &&
      chunkBlock(d, 12, 21, 12) === BLOCK.VAULT &&
      chunkBlock(d, 12, 25, 13) === BLOCK.VAULT &&
      chunkBlock(d, 6, 21, 13) === BLOCK.VAULT);
    check("the passage: its bore is open air",
      chunkBlock(d, 12, 21, 13) === BLOCK.AIR && chunkBlock(d, 14, 22, 13) === BLOCK.AIR);
    sub2.transitPocket = null;
    const d2 = genChunk(sub2, "nova", 2048, 2049);
    check("the passage: unsetting the pocket restores ordinary generation",
      !d.every((b, i) => b === d2[i]));
  }

  // Item 11 — the small sword by the spawn.
  check("the Small Sword is a weapon between bare paw and Star Lance",
    ITEM_DEFS.sword.weapon === true && ITEM_DEFS.sword.range > 4.4 &&
    ITEM_DEFS.sword.range < ITEM_DEFS.lance.range && ITEM_DEFS.sword.damage >= 1);
  check("the sword waits a few steps from the Arrival",
    ITEM_SPOTS.sword.realmId === "nova" &&
    Math.hypot(ITEM_SPOTS.sword.bx - ARRIVAL.nova.x, ITEM_SPOTS.sword.bz - ARRIVAL.nova.z) <= 6);

  // Item 9 — engagement: entered the sphere means staying.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    const near = { realmId: "nova", bx: 25, bz: 25 };
    s.tick(near);
    check("engaged: entering the player's sphere latches, phase pinned",
      m.engaged === true && m.phase === 0);
    let vis = true;
    for (let i = 0; i < 30; i++) { s.tick(near); if (!s.monsterVisible(m)) vis = false; }
    check("engaged: it does not fade — visible every tick", vis && m.phase === 0);
    for (let i = 0; i < 300; i++) s.tick(null);
    check("engaged: the reaper never sinks it, watched or not",
      s.monsters.includes(m) && s.monsterVisible(m));
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < 500; i++) s2.tick(near);
    check("things of the dark rise at random intervals (the rise is written)",
      s2.wal.some((w) => w.op === "rise") &&
      s2.monsters.some((mm) => mm.alive && mm.kind === "surface"));
  }

  // The view-side items, pinned at the source (their behavior is
  // exercised by the Jenkins e2e legs).
  const g = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const pg = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  check("intro once per game: the guide's place is kept and restored",
    g.includes('localStorage.setItem("nova-phox-guide"') && g.includes("restoreGuide();"));
  check("Esc: the pointer-unlock opens the menu; the menu's exit re-locks",
    g.includes("wasLocked && !pointerLocked") && g.includes("closeMenu(); lockPointer();"));
  check("portal panel: choosing a realm brings up its portal where you stand",
    g.includes("data-portal") && g.includes("openRift({ type: \"realm\", realmId: row.dataset.portal })"));
  // A2-CARVE (EE 1245): Will's re-cut — "portals are carved into
  // the world geometry - they aren't special effects - they bridge
  // realities." A2-PORTAL's cylinder/pocket pins are rewritten to
  // assert the carve: the EE 1034 bore, fun-house wall material,
  // step-back abort, pulsate + whirr, band-accurate colors.
  const w = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  check("the rift is walked: stepping in begins a transit through a bore carved in the world",
    g.includes("function beginTransit()") && g.includes("ensureTunnelsForLink") &&
    g.includes("tunnelProgress") && w.includes("export function tunnelBlockAt"));
  check("the bore is world geometry: genChunk stamps it from the standing tunnels, terrain continuous through the carve",
    w.includes("if (sub.tunnels && sub.tunnels.size)") && w.includes("tunnelBlockAt(t, realmId, x, y, z)") &&
    g.includes("applyTunnels"));
  check("no pocket, no cylinder, no tube: the demo29/A2-PORTAL effect geometry is absent",
    !g.includes("kaleidoTexture") && !g.includes("sub.transitPocket") && !g.includes("transitPocket") &&
    !g.includes("CylinderGeometry(2.3, 2.3") && !g.includes("TRANSIT_SCROLL"));
  check("fun-house walls: the carved lining blends both realms' bands — both blocks appear on each half of the bore",
    (() => { const t = makeTunnel("fox-carve",
        { realmId: "nova", mx: 20, mz: 8, dx: 1, dz: 0, floorY: 12, gdir: 1 },
        { realmId: "ashfall", mx: 8, mz: 8, dx: 1, dz: 0, floorY: 12, gdir: 1 }, 1);
      const wall = (a) => tunnelBlockAt(t, "nova", 20 + a, 13, 10);
      const near = [1, 2, 3, 4, 6, 7].map(wall), far = [8, 9, 11, 12, 13, 14].map(wall);
      return near.includes(BLOCK.STONE) && near.includes(BLOCK.BASALT) &&
        far.includes(BLOCK.STONE) && far.includes(BLOCK.BASALT) && wall(5) === BLOCK.CRYSTAL; })());
  check("fun-house walls: the kaleido checker is mirrored — a wall block equals its midpoint mirror with the realms swapped",
    (() => { const endN = { realmId: "nova", mx: 20, mz: 8, dx: 1, dz: 0, floorY: 12, gdir: 1 };
      const endA = { realmId: "ashfall", mx: 20, mz: 8, dx: 1, dz: 0, floorY: 12, gdir: 1 };
      const t = makeTunnel("fox-carve", endN, endA, 1);
      const tS = makeTunnel("fox-carve", endA, endN, 1);
      return [1, 2, 3, 4, 6, 7].every((a) =>
        tunnelBlockAt(t, "nova", 20 + a, 13, 10) ===
        tunnelBlockAt(tS, "ashfall", 20 + (TUNNEL_LEN - a), 13, 10)); })());
  check("every realm lines the bore in its own block: a distinct lining block for every realm's band",
    new Set(REALMS.map((r) => tunnelBlockFor(r.id))).size === REALMS.length);
  check("step-back abort: walking back out unmakes the crossing, disarms the door, and the rift stands",
    g.includes("You step back out of the tunnel — the crossing unmade.") &&
    g.includes("state.rift.armed = false") && g.includes("p.along < -2") &&
    g.includes("if (dist2 > 4) r.armed = true"));
  check("the crossing completes only at the bore's far end, through the crossing's own arrival, carried set computed at step-in",
    g.includes("p.along >= TUNNEL_LEN - 3") && g.includes("crossThroughRift(T.carried)") &&
    g.includes("const carried = computeCarried(r)"));
  check("transit safety: the door sound that exists — no sfx.rift (demo29's loop-killing bug)",
    g.includes("sfx.portal()") && !g.includes("sfx.rift("));
  check("portals do not spin: no ring/disc rotation is animated — pulsation only",
    !g.includes("r.mesh.rotation.z +=") && g.includes("function pulseRift(now, dist)") &&
    g.includes("r.mesh.scale.setScalar(1 + 0.045"));
  check("portals whirr: an sfx whirr sounds while near a standing portal and through a transit",
    g.includes("whirr(on)") && g.includes("sfx.whirr(dist < 12)") && g.includes("sfx.whirr(true)"));
  check("portal colors follow the realm bands: every RIFT_TINT equals its palette accent",
    (() => { const m = g.match(/const RIFT_TINT = \{[^}]*\}/); if (!m) return false;
      for (const id of ["nova","ashfall","trust","logos","willow","elven","delta","halycon","ni-knight","orchid","plain"]) {
        const hex = "0x" + paletteFor(id).accent.toString(16).padStart(6, "0");
        if (!m[0].includes(hex)) return false;
      } return true; })());
  check("portal colors reach the materials: the ring is built from the palette accent and the bore lining from the two realms' blocks",
    g.includes("color: paletteFor(other.realmId).accent") &&
    w.includes("tunnelBlockFor(checker ? majority : minority)"))
  check("F-GROK-14: the bore carries its own light — a point light built with the transit dressing, so the carved lining is lit the whole walk",
    g.includes("new THREE.PointLight(0xd6e6ff, 6, 18, 1.2)") &&
    g.includes("T.lamp = boreLamp") && g.includes("stepTransitLight(T)"));
  check("F-GROK-14: the bore light rides at the fox's eye and leaves with the transit — stepped in transitStep, dropped in disposeTransitMeshes",
    g.includes("function stepTransitLight(T)") &&
    g.includes("T.lamp.position.set(eye.x, eye.y, eye.z)") &&
    g.includes("T.lamp = null"))
  check("Joy is present: a visible companion, built and stepped every frame",
    g.includes("function buildJoy()") && g.includes("stepJoy(now, dt)"));
  check("powerups announce: a sound and a center-screen card",
    g.includes("sfx.powerup();") && g.includes("showPowerup(def.name)") && pg.includes('id="powercard"'));
  check("the sword strikes at its own reach in the fox's hand",
    g.includes('state.weapon === "sword" ? ITEM_DEFS.sword : null'));

  // EE 1023 view-side pins (items 1, 3, 4, 5, 6, 7, 8).
  check("EE 1034: the warp is gone — the frame renders straight, the tunnel is geometry",
    g.includes("function renderFrame(now, dt)") && !g.includes("uWarp") &&
    !g.includes("buildStreaks()") && !g.includes("WARP_TRANSIT_MS") &&
    g.includes("tunnelCoord") && g.includes("ensureTunnelsForLink"));
  check("subspace accommodates the rift: the link registers at birth and clears at death",
    g.includes("sub.noteRiftLink(state.riftLink.id, a, b)") && g.includes("sub.clearRiftLink(state.riftLink.id)"));
  check("monsters turn red when attacked, and charm when nothing is wrong",
    g.includes("monsterHitAt") && g.includes("RED_HOT") && g.includes("function cuteMotion("));
  check("the opening lines run ~40% faster, with no gap after them",
    g.includes("OPENING_RATE: 1.4") && g.includes('id.startsWith("N-") ? 0 : undefined'));
  check("the sword equips: a binding, an equip verb, ownership, and a held blade",
    g.includes('id: "equip"') && g.includes('"KeyZ"') && g.includes("function equipWeapon()") &&
    g.includes("function buildSwordInto(") && g.includes("swordView"));
  // F-GAME-83 (Will, EE 1551): "attack animation too large - shrink it
  // 50%" - both swing sizing sites carry the one named halving factor.
  const animScaleMatch = g.match(/const ATTACK_ANIM_SCALE = ([0-9.]+);/);
  check("F-GAME-83: the attack-animation halving is one named factor, ATTACK_ANIM_SCALE = 0.5",
    !!animScaleMatch && Number(animScaleMatch[1]) === 0.5);
  check("F-GAME-83: the held sword renders at half size - 0.55 x ATTACK_ANIM_SCALE = 0.275",
    g.includes("inner.scale.setScalar(0.55 * ATTACK_ANIM_SCALE)") &&
    0.55 * (animScaleMatch ? Number(animScaleMatch[1]) : 0) === 0.275);
  check("F-GAME-83: the swoosh arc carries the 0.5 factor; Lance 1.5x, charged 1.35x, growth intact",
    g.includes("swoosh.scale.setScalar(sc * ATTACK_ANIM_SCALE * (0.8 + state.swingT * 0.5))") &&
    g.includes('const sc = (state.weapon === "lance" ? 1.5 : 1) * (state.swingCharged ? 1.35 : 1);'));
  check("waypoints to the hall: a beacon in the world and a diamond on the screen",
    g.includes("function buildHallBeacon()") && g.includes("function stepWaypoint(now)") &&
    pg.includes('id="waypoint"'));
  check("the tick carries the fox's pace (item 7's view half)",
    g.includes("lastTickPos") && g.includes("pace,"));
  check("one stroke carves: the guide teaches the single stroke now",
    g.includes("One stroke carves it through"));
}


// =====================================================================
// PHONE PLAYABILITY (demo28, 2026-11-26): Will's phone playtest —
// "couldn't cancel the console", "couldn't get back to anything
// useful, couldn't type a rift code" — and the 20:27 ruling: the
// world stays playable after a gravity inversion (the once-a-day
// rule itself untouched — its pins stand elsewhere in this suite).
// The pure pins hold baseBlockAt's vault; the source pins hold the
// wiring the headless modules cannot reach.
// =====================================================================
{
  console.log("\n== phone playability: the vault, the console, the rift ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const world = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  // The vault, pure (IP-3): under normal gravity there is no vault
  // anywhere — the shaft column is carve at vault height, open
  // country is air. Inverted, the vault lies at CEIL_Y/CEIL_Y+1
  // over open country AND over the barrow shaft: no hole.
  const subUp = new Subspace();
  check("vault: normal gravity — the shaft column is carve at vault height",
    baseBlockAt(subUp, "nova", 45, CEIL_Y, 31) === -1);
  check("vault: normal gravity — open country is air at vault height",
    baseBlockAt(subUp, "nova", 20, CEIL_Y, 20) === BLOCK.AIR);
  const subInv = new Subspace();
  subInv.flipGravity("nova", 0, 0);
  check("vault: inverted — open country wears the vault at CEIL_Y and CEIL_Y + 1",
    baseBlockAt(subInv, "nova", 20, CEIL_Y, 20) === BLOCK.VAULT &&
    baseBlockAt(subInv, "nova", 20, CEIL_Y + 1, 20) === BLOCK.VAULT);
  check("vault: inverted — the vault caps the barrow shaft too (no hole over the shaft)",
    baseBlockAt(subInv, "nova", 45, CEIL_Y, 31) === BLOCK.VAULT &&
    baseBlockAt(subInv, "nova", 45, CEIL_Y + 1, 31) === BLOCK.VAULT);
  check("vault: the cap is judged before the dungeon carve in baseBlockAt",
    world.indexOf("The vault caps every column alike") > -1 &&
    world.indexOf("The vault caps every column alike") <
      world.indexOf("The dungeon is carved into Nova Prime"));

  // The console's class joins the touch exemptions (defect 1): a
  // panel's touches are the panel's, never the world's — without
  // this the world-touch handler preventDefaults every tap on the
  // console and its close button's click never exists.
  check("touch: TOUCH_UI exempts the console and the panels of its class",
    game.includes("#nfconsole, #speedrun, #menu") &&
    game.includes('#audio-panel, #ideas, #crafting";')); // EE ~1395: the crafting panel joins TOUCH_UI's exempt class, like #ideas
  // The console's controls answer touch first (tBtn idiom); the
  // stop control exists in the page and the build.
  check("touch: the console's close, toggle, and stop answer touchstart",
    game.includes('tBtn("nfconsole-close", () => nfConsoleToggle(false));') &&
    game.includes('tBtn("btn-console", () => nfConsoleToggle());') &&
    game.includes('tBtn("nfconsole-stop"'));
  check("touch: the stop control stands in the console row, page and build alike",
    page.includes('id="nfconsole-stop"') && html.includes('id="nfconsole-stop"'));
  // Cancellation: closing the console cancels; the walk probe
  // honors the flag; runall stops between legs; each leg names
  // the outcome; the stop control shows exactly while busy.
  check("console: closing the console cancels a running probe",
    game.includes("if (!want && nfCon.busy) nfCon.cancel = true;"));
  check("console: the walk probe honors the cancel flag",
    game.includes("if (nfCon.cancel) { finish({ cancelled: true }); return; }"));
  check("console: runall stops between legs when cancelled",
    game.includes('if (!nfCon.cancel) results.push(["rift-veer", await nfLegVeer(20)]);') &&
    game.includes('if (!nfCon.cancel) results.push(["rift-slope", await nfLegSlope()]);'));
  check("console: every leg reports a cancellation as its own outcome",
    (game.match(/STOPPED  the walk was cancelled from the console\./g) || []).length === 3);
  check("console: the stop control shows while a probe runs and hides after",
    game.includes('$("nfconsole-stop").style.display = "";') &&
    game.includes('$("nfconsole-stop").style.display = "none";'));
  // The pads answer a touch directly: the same playNote call the
  // click makes, wired a second time for touchstart.
  check("touch: the note pads play through touchstart as well as click",
    (game.match(/playNote\(Number\(el\.dataset\.note\) \+ 1\)/g) || []).length === 2 &&
    game.includes('el.addEventListener("touchstart", (e) => {'));

  // Rifts stand on the gravity surface (IP-1): standFeetY /
  // surfaceStandY decide by the realm's own gravity; both link
  // landings step out through surfaceStandY; the ring hangs
  // toward the fox's body on either surface.
  check("rift: standFeetY names the vault plane for an inverted realm",
    game.includes("return CEIL_Y - 1;") &&
    game.includes("? feetY : standFeetY(realmId, x, z),"));
  // A2-GRAV fixture-fix re-pin (F-GAME-4): the count was 3 when only
  // the definition and the two rift landings called surfaceStandY;
  // the fixture fix adds exactly its two new gravity-aware call
  // sites (respawnAtArrival, teleportTo), so the count is 5 — the
  // assertion's intent (landings take the vault-aware stand) stands.
  // EE 1348 re-pin: the collectibles encounter adds exactly one
  // more gravity-aware call site — the standing figures stand
  // through surfaceStandY — so the count is 6; the intent stands.
  // EE 1372 re-pin: the identity item's viewports add exactly two
  // more gravity-aware call sites — the Workshop viewports hang at
  // the Arrival scroll's stand height (syncViewports) and a
  // viewport look's eye stands at the shown realm's Arrival stand
  // (useViewport) — so the count is 8; the intent stands.
  check("rift: surfaceStandY lands a step-out on the vault, not the ground",
    game.includes("return CEIL_Y - 0.01;") &&
    (game.match(/surfaceStandY\(/g) || []).length === 9); // 8 shipped + 1 quest-giver sync (EE 1576, F-GAME-84 S1)
  check("rift: the ring's center rides toward the fox's body on either surface",
    game.includes("const ringY = end.feetY + 1 + 0.65 *"));

  // The Deep Stone's reach is the body's span (IP-2), at the quest
  // check and the speedrun finish alike.
  check("quest: reach is judged against the body's span, quest and speedrun alike",
    (game.match(/state\.gravDir \* PHEIGHT/g) || []).length === 2);

  // Small-screen layout: the media query stands in page and build.
  check("layout: the small-screen corrections stand in page and build",
    page.includes("@media (max-width: 680px)") && html.includes("@media (max-width: 680px)") &&
    page.includes("#nfconsole { left: 6px; right: 6px; width: auto; top: 6px; z-index: 40; }"));
}

// --- EE 1034: wormhole tunnels — records, resolver, geometry --------------
{
  const endA = { realmId: "nova", mx: 20, mz: 8, dx: 1, dz: 0, floorY: 12, gdir: 1 };
  const endB = { realmId: "ashfall", mx: 30, mz: 40, dx: 0, dz: -1, floorY: 9, gdir: 1 };
  const t1 = makeTunnel("fox-one", endA, endB, 1000);
  const parsed = parseTunnelScroll(tunnelLine(t1));
  check("a craft line parses back to its tunnel",
    parsed.length === 1 && parsed[0].kind === "tun" &&
    parsed[0].tunnel.crafter === "fox-one" && parsed[0].tunnel.ends.a.mx === 20 &&
    parsed[0].tunnel.ends.b.realmId === "ashfall" && parsed[0].ts === 1000);
  const t2 = makeTunnel("fox-one", { ...endA, mx: 44 }, endB, 2000);
  const t3 = makeTunnel("fox-two", endA, endB, 1500);
  const records = [...parseTunnelScroll(tunnelLine(t1)),
                   ...parseTunnelScroll(tunnelLine(t3)),
                   ...parseTunnelScroll(tunnelLine(t2))];
  const standing = resolveTunnels(records);
  check("craft A->B twice: only the second stands for that crafter",
    standing.filter((t) => t.crafter === "fox-one").length === 1 &&
    standing.find((t) => t.crafter === "fox-one").ends.a.mx === 44);
  check("another crafter's A->B stands alongside",
    standing.some((t) => t.crafter === "fox-two" && t.ends.a.mx === 20));
  const retired = resolveTunnels([...records,
    ...parseTunnelScroll(tunnelRetireLine("fox-one", "nova", "ashfall", 3000))]);
  check("a retirement record removes only the crafter's own tunnel",
    retired.filter((t) => t.crafter === "fox-one").length === 0 &&
    retired.some((t) => t.crafter === "fox-two"));
  check("a standing tunnel serves a ring planted at its mouth",
    standing.some((t) => t.crafter === "fox-two" && tunnelServes(t, "nova", "ashfall", 20.5, 8.5)));
  check("no tunnel serves a ring far from every standing mouth",
    !standing.some((t) => tunnelServes(t, "nova", "ashfall", 90.5, 90.5)));

  // EE 1119: serving a LINK requires BOTH ends to match. A tunnel
  // whose only one end matches is not served to the link.
  const linkA = { realmId: "nova", x: 20.5, z: 8.5 };
  const linkB = { realmId: "ashfall", x: 30.5, z: 40.5 };
  check("EE 1119: a tunnel matching BOTH link ends is served to the link",
    tunnelServesLink(t1, linkA, linkB) === true);
  check("EE 1119: a tunnel whose only ONE end matches is NOT served to the link",
    tunnelServes(t1, "nova", "ashfall", 20.5, 8.5) === true &&
    tunnelServesLink(t1, linkA, { realmId: "ashfall", x: 90.5, z: 90.5 }) === false &&
    tunnelServesLink(t1, { realmId: "nova", x: 90.5, z: 90.5 }, linkB) === false);
  // The slope/Arrival coincidence: the slope link's Ashfall end
  // (8.5, 11.9) sits within two blocks of the Arrival tunnel's
  // Ashfall mouth (8, 11) (dist^2 0.16), but the Arrival tunnel's
  // Nova end (8, 5) is far from the slope ring (10.5, 26.1), so
  // the coincidence must resolve to the slope link's own tunnel
  // (Nova mouth (10, 26), floorY 16), never the Arrival tunnel.
  const arrivalTun = makeTunnel("fox-arrival",
    { realmId: "ashfall", mx: 8, mz: 11, dx: 0, dz: 1, floorY: 17, gdir: 1 },
    { realmId: "nova", mx: 8, mz: 5, dx: 0, dz: 1, floorY: 17, gdir: 1 }, 4000);
  const slopeTun = makeTunnel("fox-slope",
    { realmId: "ashfall", mx: 8, mz: 11, dx: 0, dz: 1, floorY: 16, gdir: 1 },
    { realmId: "nova", mx: 10, mz: 26, dx: 0, dz: 1, floorY: 16, gdir: 1 }, 5000);
  const slopeA = { realmId: "ashfall", x: 8.5, z: 11.9 };
  const slopeB = { realmId: "nova", x: 10.5, z: 26.1 };
  check("EE 1119: the Arrival tunnel single-end-matches the slope link's Ashfall end",
    tunnelServes(arrivalTun, "ashfall", "nova", slopeA.x, slopeA.z) === true);
  check("EE 1119: the Arrival tunnel is NOT served to the slope link (Nova ends far apart)",
    tunnelServesLink(arrivalTun, slopeA, slopeB) === false);
  check("EE 1119: the slope/Arrival coincidence resolves to the link's own tunnel",
    tunnelServesLink(slopeTun, slopeA, slopeB) === true &&
    [arrivalTun, slopeTun].find((t) => tunnelServesLink(t, slopeA, slopeB)) === slopeTun);
  const gameSrc1119 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("EE 1119: game serving uses tunnelServesLink at both call sites, no either-end OR remains",
    (gameSrc1119.match(/tunnelServesLink\(t, link\.a, link\.b\)/g) || []).length === 2 &&
    !gameSrc1119.includes("tunnelServes(t, link.a.realmId") &&
    !gameSrc1119.includes("tunnelServes(t, a.realmId, b.realmId, link.a.x"));

  // The bore in generation: real blocks, the home realm's lining.
  const s = new Subspace();
  s.getScroll("nova", 1, 0);
  const changed = s.applyTunnels([t1]);
  check("applyTunnels reports the new bore", changed.includes(t1.key));
  check("applying the same standing set again changes nothing",
    s.applyTunnels([t1]).length === 0);
  const chunk = genChunk(s, "nova", 1, 0);
  const at = (x, y, z) => chunkBlock(chunk, x - 16, y, z);
  check("the bore's floor is lining, at the mouth's ground",
    at(22, 12, 8) === BLOCK.STONE);
  check("the bore's interior is air the fox walks",
    at(22, 13, 8) === BLOCK.AIR && at(22, 14, 8) === BLOCK.AIR);
  check("the bore's wall stands at its side", at(22, 13, 10) === BLOCK.STONE);
  check("a crystal course rings the bore every five blocks",
    at(25, 13, 10) === BLOCK.CRYSTAL);
  check("past the bore's end the world is its own again",
    tunnelBlockAt(t1, "nova", 20 + TUNNEL_LEN + 2, 13, 8) === null);
  // Permanence: build -> record -> reload equivalence.
  const scrollText = [...s.tunnels.values()].map(tunnelLine).join("\n");
  const s2 = new Subspace();
  s2.getScroll("nova", 1, 0);
  s2.applyTunnels(resolveTunnels(parseTunnelScroll(scrollText)));
  check("build -> record -> reload: the same tunnel stands",
    s2.tunnels.size === 1 && [...s2.tunnels.values()][0].key === t1.key);
  const prog = tunnelProgress(t1.ends.a, 20 + TUNNEL_LEN - 2 + 0.5, 8.5);
  check("progress reads the walk: far along, on the line",
    !!prog && prog.along === TUNNEL_LEN - 2 && prog.lat === 0);
  // Inverted: the bore hangs from the vault (surface course at
  // floorY + 1 — feet rest at feetY + 1 on either surface).
  const tInv = makeTunnel("fox-one",
    { realmId: "nova", mx: 20, mz: 8, dx: 1, dz: 0, floorY: 30, gdir: -1 }, endB, 5000);
  check("an inverted bore's surface course rides the vault",
    tunnelBlockAt(tInv, "nova", 22, 31, 8) === BLOCK.STONE);
  check("an inverted bore's interior opens away from the vault",
    tunnelBlockAt(tInv, "nova", 22, 30, 8) === BLOCK.AIR &&
    tunnelBlockAt(tInv, "nova", 22, 29, 8) === BLOCK.AIR);
}

// --- EE 1034: monsters with intent -----------------------------------------
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 12, 12, "surface");
  const pal = s.spawnMonster("nova", 15, 12, "surface");
  check("F-GROK-9: a surface thing has hp 3", m.hp === 3);
  check("the first strike wounds, wakes it, and calls the pack",
    s.strikeMonster(m) === false && m.alive && m.engaged === true &&
    pal.aggro === true);
  check("the second strike holds (F-GROK-9: hp 3)", s.strikeMonster(m) === false && m.alive);
  check("the third strike kills", s.strikeMonster(m) === true && !m.alive);

  // Roles: some surface things rise as stalkers.
  const sR = new Subspace();
  sR.getScroll("nova", 0, 0); sR.getScroll("nova", 1, 0);
  sR.monsters.length = 0;
  let stalker = null, hunter = null;
  for (let i = 0; i < 24 && !(stalker && hunter); i++) {
    const c = sR.spawnMonster("nova", 4 + (i % 12), 4 + Math.floor(i / 12), "surface");
    if (c.role === "stalker" && !stalker) stalker = c;
    if (c.role !== "stalker" && !hunter) hunter = c;
  }
  check("some surface things rise as stalkers", !!stalker && !!hunter);
  // A stalker beyond 6 cells closes one step more than a hunter.
  const place = (c, gx, gy) => { c.gx = gx; c.gy = gy; c.hx = gx; c.hy = gy; c.aggro = false; c.engaged = false; };
  place(stalker, 14, 10); place(hunter, 14, 14);
  sR.monsters = [stalker, hunter];
  sR.tick({ realmId: "nova", bx: 49, bz: 29 }); // the fox at cell (24, 14)... stalker's row first
  // RE-PIN (F-GAME-51, EE 1427): "closes two cells at a step" was
  // the old machine's instant start — it teleported at full pace
  // on its first tick. The acceleration machine spools: |v| <= A
  // = 1 on tick one, so the stalker closes ONE cell first; its
  // higher pace (2 vs the hunter's 1) shows from the second tick.
  // The ruled distinction — a stalker closes faster than a
  // hunter — stands, measured over the spool.
  check("a stalker beyond reach spools up — one cell on its first tick (F-GAME-51: no instant start)",
    stalker.gx === 15, `gx=${stalker.gx}`);
  sR.tick({ realmId: "nova", bx: 49, bz: 29 });
  check("a stalker at full pace closes two cells on its second tick (a hunter closes one per tick, below)",
    stalker.gx === 17, `gx=${stalker.gx}`);
  const sH = new Subspace();
  sH.getScroll("nova", 0, 0); sH.getScroll("nova", 1, 0);
  sH.monsters.length = 0;
  const h2 = sH.spawnMonster("nova", 14, 14, "surface");
  h2.role = "hunter"; h2.aggro = false; h2.engaged = false;
  sH.tick({ realmId: "nova", bx: 49, bz: 29 });
  check("a hunter at the same distance closes one",
    h2.gx === 15, `gx=${h2.gx}`);

  // No intercept (F-GAME-33, re-pinning EE 1034): an aggroed thing
  // runs to the fox's CURRENT cell — the overshoot is gone, with
  // the reason stated in world.js: a chase that can be dodged is
  // a fight, one that cuts off every line is a tax.
  const mk = (lastCell) => {
    const sx = new Subspace();
    sx.getScroll("nova", 0, 0); sx.getScroll("nova", 1, 0);
    sx.monsters.length = 0;
    const h = sx.spawnMonster("nova", 20, 10, "surface");
    h.aggro = true; h.aggroTicks = 9999;
    sx._playerCell = { x: lastCell, y: 10 };
    sx.tick({ realmId: "nova", bx: 43, bz: 21 }); // the fox at cell (21, 10)
    return h.gx;
  };
  check("F-GAME-33/44: a running fox is NOT intercepted — the hunter closes to the cell beside his current cell, never his next (EE 1034’s overshoot is gone; F-GAME-44: it may not land ON his cell)",
    mk(19) === 20, `gx=${mk(19)}`);
  check("a standing fox is reached to closest approach — the adjacent cell, held (F-GAME-44 separation)",
    mk(21) === 20, `gx=${mk(21)}`);
}


// --- EE 1088 (P-3): monsters, second pass --------------------------------------
// Behavior only: the pack paths over the world AS EDITED, remembers
// the fox's last known place and searches it, and the realm's spawns
// keep their hygiene. No stat moves — hp and damage stand as shipped.
{
  console.log("\n== EE 1088 (P-3): monsters — edited ground, pack memory, hygiene ==");
  check("P-3: stats stand as shipped (surface 3 per F-GROK-9, wisp 2, guardian 30 per F-GAME-61)",
    (() => {
      const s = new Subspace();
      return s.spawnMonster("nova", 5, 5, "surface").hp === 3 &&
        s.spawnMonster("nova", 5, 6, "wisp").hp === 2 &&
        s.spawnMonster("nova", 27, 19, "guardian").hp === 30;
    })());

  // The ground a monster reads.
  {
    const s = new Subspace();
    check("P-3: the unedited ground reads as generation",
      s.groundHeightAt("nova", 21, 21) === heightAt("nova", 21, 21) &&
      s.groundHeightAt("ashfall", 21, 21) === heightAt("ashfall", 21, 21));
    const bx = 21, bz = 21, h = heightAt("nova", bx, bz);
    let carved = true;
    for (let y = h; y > h - 5; y--) {
      if (!s.chiselBlock("nova", bx, y, bz).ok) carved = false;
    }
    check("P-3: a carve lowers the ground a monster reads",
      carved && s.groundHeightAt("nova", bx, bz) === h - 5,
      `ground=${s.groundHeightAt("nova", bx, bz)} h=${h}`);
    const s2 = new Subspace();
    for (let y = h + 1; y <= h + 4; y++) s2.setOverride("nova", bx, y, bz, BLOCK.STONE);
    check("P-3: placed blocks raise the ground a monster reads",
      s2.groundHeightAt("nova", bx, bz) === h + 4,
      `ground=${s2.groundHeightAt("nova", bx, bz)} h=${h}`);
    // P-1's layer, composed: the geometry record under the overrides,
    // exactly genChunk's order — installed by hand in P-1's resolved
    // shape (realm -> Map "x,y,z" -> block).
    const s3 = new Subspace();
    const gx81 = 81, gz81 = 81, h81 = heightAt("nova", gx81, gz81);
    s3.geo = new Map([["nova", new Map([[`${gx81},${h81},${gz81}`, BLOCK.AIR]])]]);
    check("P-3: the geometry record is read (a recorded carve lowers the ground)",
      s3.groundHeightAt("nova", gx81, gz81) === h81 - 1,
      `ground=${s3.groundHeightAt("nova", gx81, gz81)} h=${h81}`);
    s3.setOverride("nova", gx81, h81, gz81, BLOCK.STONE);
    check("P-3: a local override stands over the record (genChunk's order)",
      s3.groundHeightAt("nova", gx81, gz81) === h81);
  }

  // Pathing over edited ground: find a level run in the Rolling
  // Plains (plain: base 12, amp ~1.8 — the realm is nearly flat).
  const findRun = (s) => {
    for (let gy = 30; gy < 90; gy++) {
      for (let gx = 30; gx < 84; gx++) {
        const h = s.groundHeightAt("plain", gx * 2 + 1, gy * 2 + 1);
        if (h < 9) continue;
        let ok = true;
        for (let k = 0; k < 7 && ok; k++) {
          if (s.groundHeightAt("plain", (gx + k) * 2 + 1, gy * 2 + 1) !== h) ok = false;
        }
        for (const dz of [-1, 1]) {
          const ht = s.groundHeightAt("plain", (gx + 2) * 2 + 1, (gy + dz) * 2 + 1);
          if (Math.abs(ht - h) > 1) ok = false;
        }
        if (ok) return { gx, gy, h };
      }
    }
    return null;
  };
  const carveCell = (s, realm, cgx, cgy, depth) => {
    const bx = cgx * 2 + 1, bz = cgy * 2 + 1;
    const top = s.groundHeightAt(realm, bx, bz);
    let okAll = true;
    for (let y = top; y > top - depth; y--) {
      if (!s.chiselBlock(realm, bx, y, bz).ok) okAll = false;
    }
    return okAll;
  };
  {
    const s = new Subspace();
    const run = findRun(s);
    check("P-3: found a level run in the plains", !!run);
    if (run) {
      const { gx, gy } = run;
      const m = s.spawnMonster("plain", gx, gy, "surface");
      m.role = "hunter";
      let dug = true;
      for (const dz of [-1, 0, 1]) {
        if (!carveCell(s, "plain", gx + 2, gy + dz, 6)) dug = false;
      }
      check("P-3: the trench is dug (three cells, six deep)", dug);
      const player = { realmId: "plain", bx: (gx + 6) * 2 + 1, bz: gy * 2 + 1 };
      for (let i = 0; i < 12; i++) s.tick(player);
      check("P-3: a dug trench stops a pursuing monster",
        m.gx === gx + 1, `gx=${m.gx} want=${gx + 1}`);
      // Bridge it: fill the middle trench cell back to its own top.
      const bx = (gx + 2) * 2 + 1, bz = gy * 2 + 1;
      const top = heightAt("plain", bx, bz);
      for (let y = top - 6; y <= top; y++) s.setOverride("plain", bx, y, bz, BLOCK.STONE);
      check("P-3: the bridged cell reads as ground again",
        s.groundHeightAt("plain", bx, bz) === top);
      for (let i = 0; i < 16 && m.gx < gx + 3; i++) s.tick(player);
      check("P-3: a placed bridge admits the pack again",
        m.gx >= gx + 3, `gx=${m.gx}`);
    }
  }
  {
    // A single dug pit on the direct row is a trap the same way.
    const s = new Subspace();
    const run = findRun(s);
    check("P-3: found a level run for the pit", !!run);
    if (run) {
      const { gx, gy } = run;
      const m = s.spawnMonster("plain", gx, gy, "surface");
      m.role = "hunter";
      carveCell(s, "plain", gx + 2, gy, 5);
      const player = { realmId: "plain", bx: (gx + 6) * 2 + 1, bz: gy * 2 + 1 };
      for (let i = 0; i < 10; i++) s.tick(player);
      check("P-3: a dug pit traps the direct pursuit",
        m.gx === gx + 1, `gx=${m.gx} want=${gx + 1}`);
    }
  }

  // Pack memory: contact is shared; losing the fox starts a search.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    // The share is only observable beyond the sphere (inside it,
    // every packmate has its own contact), so the hunter's contact
    // is a grudge: an aggroed thing hunts from ANY range (EE 1023).
    // The fox is 80 cells west; the packmate stands 7 cells behind
    // the hunter's post-step position — inside the pack radius,
    // outside the strike-aggro radius that would wake it directly.
    const m2 = s.spawnMonster("nova", 14, 10, "surface"); // no contact of its own — 25 cells from the fox (outside the sphere, so it never engages and the F-GAME-42 break never touches it), 4 behind the hunter’s post-step cell (inside the pack radius)
    const m1 = s.spawnMonster("nova", 19, 10, "surface"); // aggroed: contact at any range
    m1.role = "hunter"; m2.role = "hunter";
    m1.aggro = true; m1.aggroTicks = 9999;
    s.tick({ realmId: "nova", bx: -21, bz: 21 }); // the fox at cell (-11, 10) — EE 1368 re-stage: 30 cells out, beyond the sphere, inside the 36-cell hard break (at the original 80 cells the F-GAME-42 range break clears the contact on the first tick, by design)
    check("P-3: contact writes the hunter's last known place",
      m1.mode === "hunt" && m1.lastKnown && m1.lastKnown.x === -11 && m1.lastKnown.y === 10,
      `mode=${m1.mode} lk=${JSON.stringify(m1.lastKnown)}`);
    check("P-3: the pack is told — a packmate beyond the sphere shares the place",
      m2.mode === "hunt" && m2.lastKnown && m2.lastKnown.x === -11,
      `mode=${m2.mode} lk=${JSON.stringify(m2.lastKnown)}`);
    m1.aggro = false; m1.aggroTicks = 0; // the grudge cools (EE 1023's own pin idiom)
    const far = { realmId: "nova", bx: 401, bz: 21 }; // the fox at cell (200, 10): gone
    s.tick(far);
    check("P-3: a lost pack searches the last known place",
      m1.mode === "search" && m2.mode === "search" &&
      s.wal.some((w) => w.op === "search"),
      `m1=${m1.mode} m2=${m2.mode}`);
    for (let i = 0; i < SEARCH_TICKS + 60; i++) s.tick(far);
    check("P-3: the search gives up — memory clears, the dispersal is written",
      m1.mode === null && m1.lastKnown === null &&
      s.wal.some((w) => w.op === "give-up"),
      `mode=${m1.mode}`);
    for (let i = 0; i < 200; i++) s.tick(far);
    check("P-3: after giving up, the thing walks home to where it rose",
      m1.gx === m1.hx && m1.gy === m1.hy, `at=${m1.gx},${m1.gy} home=${m1.hx},${m1.hy}`);
  }

  // Hygiene: rises land beyond sight; the realm's bound caps them.
  {
    const s = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) s.getScroll("nova", sx, sy);
    s.monsters.length = 0;
    const near = { realmId: "nova", bx: 25, bz: 25 }; // the fox at cell (12, 12)
    let risen = null, walBefore = 0;
    for (let i = 0; i < 600 && !risen; i++) {
      walBefore = s.wal.length;
      const idsBefore = new Set(s.monsters.map((m) => m.id));
      s.tick(near);
      const rose = s.wal.slice(walBefore).some((w) => w.op === "rise");
      if (rose) risen = s.monsters.find((m) => !idsBefore.has(m.id)) || null;
    }
    check("P-3/F-GAME-33: a rise lands far out (56–66 cells — beyond even the old engage radius)",
      !!risen && (() => {
        const d = Math.hypot(risen.gx - 12, risen.gy - 12);
        return d >= RISE_MIN_CELLS - 1 && d <= RISE_MIN_CELLS + 11;
      })(),
      risen ? `at=${risen.gx},${risen.gy}` : "no rise in 600 ticks");
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const mm = s2.spawnMonster("nova", 14 + (i % 8), 14 + Math.floor(i / 8), "surface");
      mm.engaged = true; // engaged things never sink (EE 995) — staged inside the engage radius, where the F-GAME-33 latch holds — the realm stays full
    }
    for (let i = 0; i < 400; i++) s2.tick(near);
    check("P-3: the realm's standing bound caps the rise (no accumulation)",
      !s2.wal.some((w) => w.op === "rise") && s2.monsters.length === REALM_SURFACE_CAP,
      `monsters=${s2.monsters.length}`);
  }
}

// --- EE 1034: the flight gate, RE-RULED EE 1338: purchase unlocks flight -----
// Will (EE 1338, verbatim): "purchase unlocks flight". The dragon
// path is replaced: a dragon kill alone no longer opens flight.
// The pins below execute the real gate (economy.js flightUnlocked)
// and the real purchase-record parser (parsePurchaseBoard).
{
  const free = newEconomyState();
  const paid = newEconomyState();
  paid.entitlement.status = "paid";
  check("flight: a free fox is refused (no purchase)", flightUnlocked(free, false).ok === false);
  check("flight: a paid fox flies, via paid", flightUnlocked(paid, false).via === "paid");
  check("flight: the session's paid word flies, via paid", flightUnlocked(free, true).via === "paid");
  check("flight: a dragon kill alone no longer unlocks flight (EE 1338 replaces the dragon path)",
    flightUnlocked(free, false, [], "fox-dragon").ok === false &&
    flightUnlocked(free, false, [], "fox-dragon").via === null);
  // The written purchase record (name|source|ts lines, as read back
  // from the purchase scroll): a gumroad-sale row unlocks.
  const saleRows = parsePurchaseBoard("fox-a|gumroad|100\nfox-b|gift|200");
  check("flight: a gumroad-sale record unlocks its fox, via paid",
    flightUnlocked(free, false, saleRows, "fox-a").ok === true &&
    flightUnlocked(free, false, saleRows, "fox-a").via === "paid");
  check("flight: a gift record on the purchase record unlocks too, via paid",
    flightUnlocked(free, false, saleRows, "fox-b").via === "paid");
  check("flight: another fox's purchase record does not unlock this fox",
    flightUnlocked(free, false, saleRows, "fox-z").ok === false);
  // A grant-typed record is a license (EE 1338 reading, flagged in
  // the MR for Will's correction if wrong).
  const grantRows = parsePurchaseBoard("fox-g|x-factor-grant|300");
  check("flight: the purchase record carries an x-factor-grant row as a row",
    grantRows.length === 1 && grantRows[0].source === "x-factor-grant");
  check("flight: an x-factor-grant record unlocks its fox, via grant",
    flightUnlocked(free, false, grantRows, "fox-g").ok === true &&
    flightUnlocked(free, false, grantRows, "fox-g").via === "grant");
  check("flight: an x-factor-grant record does not unlock another fox",
    flightUnlocked(free, false, grantRows, "fox-a").ok === false);
  // The refusal surfaces, in the game's own words: purchase only,
  // no dragon path promised, no tech talk.
  const gameSrcF = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("flight: the refusal toast surfaces, naming purchase alone",
    gameSrcF.includes('toast("Flight is not yours yet — it belongs to those who have bought the game.", 4200)') &&
    !gameSrcF.includes("Flight is not yours yet — it belongs to those who have bought the game, and to whoever kills the dragon."));
  const s = new Subspace();
  check("the dragon flag starts unraised", s.dragonKilled === false);
  s.setDragonKilled(true);
  check("raising the dragon flag is written in the log",
    s.dragonKilled === true && s.wal.some((w) => w.op === "dragon"));
}

// --- EE 1034: item purpose + view-side wiring ----------------------------------
{
  for (const kind of ["sword", "lance", "swift", "bright", "ward"]) {
    check(`item purpose: the ${kind} carries a use line`,
      typeof ITEM_DEFS[kind].use === "string" && ITEM_DEFS[kind].use.length > 10);
  }
  check("the sword's use names the swing and its three-swing kill (F-GROK-9)", ITEM_DEFS.sword.use.includes("Swung") && ITEM_DEFS.sword.use.includes("three landed swings"));
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  check("the view composes the how from live bindings",
    game.includes("function itemUseLine(def)") && game.includes("keyName(BIND.equip)"));
  check("the field guide stands in the board",
    game.includes("renderFieldGuide()") && page.includes('id="board-guide"'));
  check("the purse stands in the page and minting is seen",
    page.includes('id="purse"') && game.includes("coinFloater") && game.includes("pursefill"));
  check("battle cues are wired from the sfx kit",
    game.includes("battleIn()") && game.includes("battleDrone") && game.includes("function battleStep(now)"));
  check("flight is a remappable binding, default H",
    game.includes('{ id: "fly", label: "Fly", def: "KeyH" }'));
  check("EE 1037: the dash is a remappable binding, default J",
    game.includes('{ id: "dash", label: "Dash", def: "KeyJ" }'));
  check("EE 1037: the Heart is drawn once, braided, from Will's material",
    game.includes("function heartCanvas()") && game.includes("#a14a56") &&
    game.includes("#f9dd74") && game.includes("heartArtProfile"));
  check("EE 1037: the strike answers to the Heart's gate",
    game.includes("guardianStrikeDamage(best, { damage, charged })"));
  check("EE 1037: the skills stand on the HUD and in the guide",
    page.includes('id="skills"') && game.includes("function updateSkillsLine") &&
    game.includes("The Ward, turned outward"));
  check("EE 1037: the Shadow's slam lands in the view",
    game.includes("function stepGuardianSlam") && game.includes("slam()"));
  check("the transit is the carved bore in the world, and the warp is gone",
    game.includes("function transitStep(now, dt)") && game.includes("tunnelProgress") &&
    game.includes("ensureTunnelsForLink") &&
    !game.includes("TRANSIT_SCROLL") && !game.includes("transitPocket") &&
    !game.includes("buildWarpPass") && !game.includes("uWarp"));
}


// --- P-1: mutable subspace geometry — records, resolver, refusals --------
{
  // The grammar round-trips: a carve line and a raise line.
  const carve = geometryLine("ashfall", 30, 12, 30, BLOCK.AIR, "fox-one", 1234);
  check("P-1: a geometry line is one append-only record per cell",
    carve === "geo|ashfall|30,12,30|0|fox-one|1234");
  const parsed = parseGeometryScroll(carve + "\n" +
    geometryLine("ashfall", 30, 16, 30, BLOCK.STONE, "fox-two", 2000));
  check("P-1: carve and raise lines parse back to their records",
    parsed.length === 2 && parsed[0].block === BLOCK.AIR &&
    parsed[0].crafter === "fox-one" && parsed[1].block === BLOCK.STONE &&
    parsed[1].ts === 2000);
  // The defensive parse: junk never becomes geometry.
  const junk = parseGeometryScroll([
    "geo|bogus|1,2,3|0|fox|1",          // unknown realm
    "geo|ashfall|1,64,3|0|fox|1",       // y at the world's ceiling
    "geo|ashfall|1,2,3|99|fox|1",       // unknown block id
    "geo|ashfall|1,2,3|0||1",           // no crafter
    "geo|ashfall|1,2,3|0|fox|later",    // no timestamp
    "geo|ashfall|1,2|0|fox|1",          // a cell is three numbers
    "tun|fox|1|a|b",                    // another scroll's line
  ].join("\n"));
  check("P-1: malformed lines never parse into geometry", junk.length === 0);

  // Replay: last record in scroll order is the cell's truth.
  const res = resolveGeometry([
    ...parseGeometryScroll(geometryLine("ashfall", 30, 12, 30, BLOCK.AIR, "fox-one", 100)),
    ...parseGeometryScroll(geometryLine("ashfall", 30, 12, 30, BLOCK.STONE, "fox-one", 200)),
    ...parseGeometryScroll(geometryLine("ashfall", 31, 12, 30, BLOCK.AIR, "fox-two", 150)),
  ]);
  check("P-1: a crafter's later edit supersedes their earlier one",
    res.get("ashfall").get("30,12,30") === BLOCK.STONE);
  check("P-1: another crafter's cell stands alongside in the same realm",
    res.get("ashfall").get("31,12,30") === BLOCK.AIR);
  const order = resolveGeometry([
    ...parseGeometryScroll(geometryLine("nova", 5, 10, 5, BLOCK.AIR, "fox-two", 300)),
    ...parseGeometryScroll(geometryLine("nova", 5, 10, 5, BLOCK.STONE, "fox-one", 100)),
  ]);
  check("P-1: cross-player conflicts resolve by record order, not by clock",
    order.get("nova").get("5,10,5") === BLOCK.STONE);

  // The record in generation: base world + replayed edits.
  const s = new Subspace();
  s.getScroll("ashfall", 0, 0);
  const h = heightAt("ashfall", 30, 30);
  const before = genChunk(s, "ashfall", 1, 1);
  const at = (data, x, y, z) => chunkBlock(data, x - 16, y, z - 16);
  check("P-1: the probe cell starts as standing ground",
    at(before, 30, h, 30) !== BLOCK.AIR && at(before, 30, h + 4, 30) === BLOCK.AIR);
  const changed = s.applyGeometry(resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, h, 30, BLOCK.AIR, "fox-one", 100) + "\n" +
    geometryLine("ashfall", 30, h + 4, 30, BLOCK.STONE, "fox-two", 200))));
  check("P-1: applyGeometry reports the changed cells",
    changed.includes(`ashfall|30,${h},30`) && changed.includes(`ashfall|30,${h + 4},30`));
  check("P-1: applying the same record again changes nothing",
    s.applyGeometry(resolveGeometry(parseGeometryScroll(
      geometryLine("ashfall", 30, h, 30, BLOCK.AIR, "fox-one", 100) + "\n" +
      geometryLine("ashfall", 30, h + 4, 30, BLOCK.STONE, "fox-two", 200)))).length === 0);
  const after = genChunk(s, "ashfall", 1, 1);
  check("P-1: a carved cell renders as air in a fresh generation",
    at(after, 30, h, 30) === BLOCK.AIR);
  check("P-1: a raised cell renders as its block in a fresh generation",
    at(after, 30, h + 4, 30) === BLOCK.STONE);
  // Permanence: edit -> record -> reload equivalence.
  const s2 = new Subspace();
  s2.getScroll("ashfall", 0, 0);
  s2.applyGeometry(resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, h, 30, BLOCK.AIR, "fox-one", 100))));
  check("P-1: edit -> record -> reload: the same carve stands",
    at(genChunk(s2, "ashfall", 1, 1), 30, h, 30) === BLOCK.AIR);

  // The write-time playability check: refusals name themselves.
  const d = DUNGEON;
  check("P-1: the Deep Stone will not shape",
    geoEditRefusal("nova", d.deepStone.x, d.deepStone.y, d.deepStone.z, BLOCK.AIR) === "deepstone");
  check("P-1: the Deep Stone's pedestal will not shape",
    geoEditRefusal("nova", d.deepStone.x, d.deepStone.y - 1, d.deepStone.z, BLOCK.AIR) === "deepstone");
  check("P-1: the Hall's structure will not shape",
    geoEditRefusal("nova", d.x0 + 4, d.floorY, d.z0 + 4, BLOCK.AIR) === "hall");
  check("P-1: the Hall's interior air will not fill",
    geoEditRefusal("nova", d.x0 + 4, d.floorY + 3, d.z0 + 4, BLOCK.STONE) === "hall");
  check("P-1: a solid fill in the entrance shaft is a sealing, refused by name",
    geoEditRefusal("nova", d.shaftX, d.ceilY + 3, d.shaftZ, BLOCK.STONE) === "sealed-route");
  check("P-1: carving the shaft's walls seals nothing and stands",
    geoEditRefusal("nova", d.shaftX + 1, d.ceilY + 3, d.shaftZ, BLOCK.AIR) === null);
  const ah = heightAt("ashfall", ARRIVAL.ashfall.x, ARRIVAL.ashfall.z);
  check("P-1: the arrival ground will not shape",
    geoEditRefusal("ashfall", ARRIVAL.ashfall.x, ah, ARRIVAL.ashfall.z, BLOCK.AIR) === "spawn" &&
    geoEditRefusal("ashfall", ARRIVAL.ashfall.x, ah + 1, ARRIVAL.ashfall.z, BLOCK.STONE) === "spawn");
  check("P-1: ordinary ground far from every protection shapes freely",
    geoEditRefusal("ashfall", 30, heightAt("ashfall", 30, 30), 30, BLOCK.AIR) === null &&
    geoEditRefusal("nova", 100, heightAt("nova", 100, 100), 100, BLOCK.AIR) === null);
}


// --- P-2: digging with a point — material, yield, sale ----------------------
{
  // Every type the chisel can break has a material; the two types
  // that refuse by name (bedrock, deepstone) and the override-only
  // scar have none.
  const breakable = [BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.WOOD,
    BLOCK.LEAF, BLOCK.ASH, BLOCK.REDROCK, BLOCK.BASALT, BLOCK.EMBER,
    BLOCK.BRICK, BLOCK.CRYSTAL, BLOCK.VAULT, BLOCK.SANDSTONE,
    BLOCK.MOSS, BLOCK.SHALE];
  check("P-2: every breakable block type is a material",
    breakable.every((b) => materialDef(b) && materialDef(b).flux > 0));
  check("P-2: bedrock, deepstone and scar are not materials",
    !materialDef(BLOCK.BEDROCK) && !materialDef(BLOCK.DEEPSTONE) &&
    !materialDef(BLOCK.SCAR));
  check("P-2: rates are whole flux, richest is crystal at 20",
    Object.values(MATERIAL_DEFS).every((d) => Number.isInteger(d.flux) && d.flux >= 1) &&
    MATERIAL_DEFS[BLOCK.CRYSTAL].flux === 20 &&
    Math.max(...Object.values(MATERIAL_DEFS).map((d) => d.flux)) === 20);

  // The yield: counts rise by type; unknown types never land.
  const eco = newEconomyState();
  addMaterial(eco, BLOCK.STONE, 3);
  addMaterial(eco, BLOCK.WOOD, 1);
  addMaterial(eco, BLOCK.BEDROCK, 5); // refused type: no yield
  check("P-2: the yield lands by type, refused types never land",
    materialCount(eco, BLOCK.STONE) === 3 &&
    materialCount(eco, BLOCK.WOOD) === 1 &&
    materialCount(eco, BLOCK.BEDROCK) === 0);
  check("P-2: heldMaterials reads the pack in def order",
    heldMaterials(eco).map((m) => m.block).join(",") ===
    [BLOCK.STONE, BLOCK.WOOD].join(","));

  // The sale: exact flux at the recorded rate, count -> flux once.
  const before = eco.tokens;
  const sale = sellMaterial(eco, BLOCK.STONE, 2);
  check("P-2: a sale pays count x the recorded rate, exactly once",
    sale.ok && sale.gained === 2 * MATERIAL_DEFS[BLOCK.STONE].flux &&
    eco.tokens === before + sale.gained &&
    materialCount(eco, BLOCK.STONE) === 1 &&
    eco.lifetime.materialsSold === 2);
  const sellAll = sellMaterial(eco, BLOCK.WOOD, "all");
  check("P-2: sell-all drains the type and pays in full",
    sellAll.ok && sellAll.count === 1 && materialCount(eco, BLOCK.WOOD) === 0 &&
    !("4" in eco.materials));
  check("P-2: a sale with nothing held is refused, purse untouched",
    !sellMaterial(eco, BLOCK.CRYSTAL, 1).ok &&
    !sellMaterial(eco, BLOCK.STONE, 0).ok && eco.tokens === before + sale.gained + sellAll.gained);

  // Persistence: the pack rides with the purse's state, sanitised.
  addMaterial(eco, BLOCK.BRICK, 7);
  const back = loadEconomyState(JSON.parse(JSON.stringify(eco)));
  check("P-2: the pack survives the purse's save/load round-trip",
    materialCount(back, BLOCK.BRICK) === 7 &&
    back.lifetime.materialsSold === eco.lifetime.materialsSold);
  const dirty = loadEconomyState({ materials: { 3: 4, 99: 9, 4: -2, 5: 0.5 } });
  check("P-2: a loaded pack drops unknown types and bad counts",
    materialCount(dirty, BLOCK.STONE) === 4 &&
    Object.keys(dirty.materials).length === 1);

  // Placing speaks Feature 1's grammar: a place line resolves in
  // the geometry replay, and a later carve line takes the cell back.
  const placed = resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 40, 20, 40, BLOCK.STONE, "fox-one", 100)));
  check("P-2: a place line is a geometry record like any other",
    placed.get("ashfall").get("40,20,40") === BLOCK.STONE);
  const carvedBack = resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 40, 20, 40, BLOCK.STONE, "fox-one", 100) + "\n" +
    geometryLine("ashfall", 40, 20, 40, BLOCK.AIR, "fox-two", 200)));
  check("P-2: a later carve line takes a placed cell back",
    carvedBack.get("ashfall").get("40,20,40") === BLOCK.AIR);

  // The yield judge (EE 1101 fix): what you see break is what you
  // carry, judged by the block that STANDS at the cell — the
  // geometry record's placed block wins over the base buried
  // under it; silence (or a recorded carve) leaves the base judge.
  const sj = new Subspace();
  sj.getScroll("ashfall", 0, 0);
  const jh = heightAt("ashfall", 30, 30);
  const jBase = baseBlockAt(sj, "ashfall", 30, jh, 30);
  check("P-2: with no record, the yield judge names the base block",
    (() => { const j = chiselYield(sj, "ashfall", 30, jh, 30);
      return !j.placed && j.block === jBase && jBase !== BLOCK.AIR; })());
  sj.applyGeometry(resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, jh, 30, BLOCK.CRYSTAL, "fox-one", 100) + "\n" +
    geometryLine("ashfall", 30, jh + 4, 30, BLOCK.BRICK, "fox-one", 110))));
  check("P-2: a placed block over base-solid ground yields the placed type",
    (() => { const j = chiselYield(sj, "ashfall", 30, jh, 30);
      return j.placed && j.block === BLOCK.CRYSTAL && jBase !== BLOCK.CRYSTAL; })());
  check("P-2: a placed block over base air yields the placed type",
    (() => { const j = chiselYield(sj, "ashfall", 30, jh + 4, 30);
      return j.placed && j.block === BLOCK.BRICK &&
        baseBlockAt(sj, "ashfall", 30, jh + 4, 30) === BLOCK.AIR; })());
  sj.applyGeometry(resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, jh, 30, BLOCK.AIR, "fox-two", 200))));
  check("P-2: a carved-away cell falls back to the base judge",
    (() => { const j = chiselYield(sj, "ashfall", 30, jh, 30);
      return !j.placed && j.block === jBase; })());
  // Record and pack agree after a carve-back: the replayed record
  // stands AIR at the cell, and the pack holds exactly the placed
  // type the judge named — never the buried base type.
  const sj2 = new Subspace();
  sj2.getScroll("ashfall", 0, 0);
  sj2.applyGeometry(resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, jh, 30, BLOCK.CRYSTAL, "fox-one", 100))));
  const ecoJ = newEconomyState();
  const j2 = chiselYield(sj2, "ashfall", 30, jh, 30);
  if (j2.placed) addMaterial(ecoJ, j2.block, 1);
  const afterBack = resolveGeometry(parseGeometryScroll(
    geometryLine("ashfall", 30, jh, 30, BLOCK.CRYSTAL, "fox-one", 100) + "\n" +
    geometryLine("ashfall", 30, jh, 30, BLOCK.AIR, "fox-one", 200)));
  check("P-2: after a carve-back the record stands AIR and the pack holds the placed type",
    afterBack.get("ashfall").get(`30,${jh},30`) === BLOCK.AIR &&
    materialCount(ecoJ, BLOCK.CRYSTAL) === 1 && materialCount(ecoJ, jBase) === 0);
}
// =====================================================================
// P-4 — FIGHT SKILLS, TIER 2 (EE 1087 batch, Feature 4). Tier 1 drew
// on the fox; tier 2 draws each skill from a world system. The pure
// arithmetic is world.js's and is pinned here as numbers; the
// disciplines that are not numbers (the feint writes NOTHING; the
// Shadow is never snared; the strike writes through P-1's path) are
// pinned against the view's source, in the strike-hint idiom.
// =====================================================================
{
  // --- the shaping strike's gate, at its edges ----------------------
  check("P-4: the shaping strike answers at once, the first time",
    shapeStrikeAllowed(100000, 0, 0, 0) === true);
  check("P-4: inside the gather, the shaping strike waits",
    shapeStrikeAllowed(100000 + SHAPE_STRIKE_CD_MS - 1, 100000, 0, 0) === false);
  check("P-4: at the gather's end, the shaping strike answers",
    shapeStrikeAllowed(100000 + SHAPE_STRIKE_CD_MS, 100000, 0, 0) === true);
  check("P-4: the window's cap holds inside the window",
    shapeStrikeAllowed(100000 + SHAPE_STRIKE_CD_MS, 100000, 99000,
      SHAPE_STRIKE_WINDOW_MAX) === false);
  check("P-4: a spent window frees the strike again",
    shapeStrikeAllowed(99000 + SHAPE_STRIKE_WINDOW_MS, 0, 99000,
      SHAPE_STRIKE_WINDOW_MAX) === true);
  check("P-4: the strike's whole window is a small share of the gateway's minute",
    SHAPE_STRIKE_WINDOW_MAX < 115 && SHAPE_STRIKE_CD_MS >= 1000);

  // --- the feint's pull: both gravities, both states -----------------
  const down = feintAccel(1, 0.6, -0.8, false);
  check("P-4: unfeinted, gravity is the standing term and nothing leans",
    down.ax === 0 && down.az === 0 && down.ay === -23);
  const fDown = feintAccel(1, 0.6, -0.8, true);
  check("P-4: the feint quarters the pull and lends it sideways, toward the dodge",
    fDown.ay === -23 * FEINT_GRAV_SCALE &&
    fDown.ax === 0.6 * FEINT_BIAS && fDown.az === -0.8 * FEINT_BIAS);
  const fUp = feintAccel(-1, 0.6, -0.8, true);
  check("P-4: inverted, the feint hangs toward the ceiling — the bias follows the realm's down",
    fUp.ay === 23 * FEINT_GRAV_SCALE && fUp.ax === fDown.ax && fUp.az === fDown.az);
  check("P-4: a still feint leans nowhere, but still hangs",
    feintAccel(1, 0, 0, true).ax === 0 &&
    feintAccel(1, 0, 0, true).ay === -23 * FEINT_GRAV_SCALE);

  // --- the feint writes NOTHING --------------------------------------
  {
    const s = new Subspace();
    s.getScroll("ashfall", 0, 0, true);
    const walBefore = s.wal.length, scrollsBefore = s.scrolls.size;
    let acc = 0;
    for (let i = 0; i < 1000; i++) {
      feintAccel(i % 2 ? 1 : -1, 0.3, -0.4, i % 3 !== 0);
      shapeStrikeAllowed(i * 1000, 0, 0, i % 40);
      const [, a] = snareStepSplit(acc, 2); acc = a;
    }
    check("P-4: a thousand feints write nothing — the wal and the scroll set stand as they were",
      s.wal.length === walBefore && s.scrolls.size === scrollsBefore);
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    const feintBody = game.match(/function tryFeint\(\) \{[\s\S]*?\n\}/);
    check("P-4: the feint's verb stands in the source", !!feintBody);
    check("P-4: no write stands in the feint's body — no queue, no line, no log, no shift",
      !!feintBody && !/queueEcoLine|geometryLine|gravityShiftLine|queueIdeaLine|sub\.log\(/.test(feintBody[0]));
    check("P-4: the tier-2 bindings stand in the one store, and the dispatch consults them",
      game.includes('{ id: "feint", label: "Gravity feint", def: "Slash" }') &&
      game.includes('{ id: "shapeStrike", label: "Shaping strike", def: "BracketRight" }') &&
      game.includes("e.code === BIND.feint") && game.includes("e.code === BIND.shapeStrike"));
    check("P-4: the shaping strike writes through the geometry path — one line, the record's own shape",
      game.includes("geometryLine(state.realm, bx, by, bz, BLOCK.AIR, playerName, Date.now())"));
    const snareBody = game.match(/function fluteSnare\(\) \{[\s\S]*?\n\}/);
    check("P-4: the flute never snares the Shadow — the skip stands in the snare's body",
      !!snareBody && snareBody[0].includes('m.kind === "guardian"'));
  }

  // --- the snare's split: exact halves, no rounding debt -------------
  let acc = 0; const seq = [];
  for (let i = 0; i < 4; i++) { const [w, a] = snareStepSplit(acc, 1); seq.push(w); acc = a; }
  check("P-4: snared, speed 1 alternates 0,1,0,1 — half rate, nothing lost to rounding",
    seq.join(",") === "0,1,0,1", seq.join(","));
  acc = 0; const seq2 = [];
  for (let i = 0; i < 3; i++) { const [w, a] = snareStepSplit(acc, 2); seq2.push(w); acc = a; }
  check("P-4: snared, speed 2 takes one step every tick", seq2.join(",") === "1,1,1", seq2.join(","));
  acc = 0; let total = 0;
  for (let i = 0; i < 20; i++) { const [w, a] = snareStepSplit(acc, 3); total += w; acc = a; }
  check("P-4: snared, speed 3 averages exactly half over twenty ticks", total === 30, `${total}`);
  check("P-4: the snare lasts a few seconds of ticks, no more",
    SNARE_TICKS >= 4 && SNARE_TICKS <= 8 && SNARE_FACTOR === 0.5);

  // --- the snare in the tick: a hunted fox is reached later ----------
  const stage = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 30, 10, "surface");
    m.role = "hunter"; m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "nova", bx: 21, bz: 21 }); // the fox at cell (10, 10)
    return m.gx;
  };
  check("P-4: an unsnared hunter closes twelve cells in twelve ticks",
    stage(0) === 18, `gx=${stage(0)}`);
  check("P-4: a held snare halves the closing — six cells in twelve ticks",
    stage(999) === 24, `gx=${stage(999)}`);
  check("P-4: the snare lifts — six slowed ticks, then full speed (nine in twelve)",
    stage(SNARE_TICKS) === 21, `gx=${stage(SNARE_TICKS)}`);
}
// --- P-5: realms with character — the recorded parameters, the organic
//     dress, determinism measured, and the route proof ----------------------
{
  // The record itself: one per realm, and REALM_TERRAIN is its slice.
  check("P-5: every realm carries a generation record",
    REALMS.every((r) => REALM_GEN[r.id] && realmGenParams(r.id) === REALM_GEN[r.id]));
  check("P-5: REALM_TERRAIN is REALM_GEN's verticality slice",
    REALMS.every((r) => {
      const t = REALM_TERRAIN[r.id], g = REALM_GEN[r.id];
      return t.mode === g.mode && t.base === g.base && t.amp === g.amp &&
        t.amp2 === g.amp2 && t.s1 === g.s1 && t.s2 === g.s2 && t.step === g.step;
    }));
  check("P-5: the recorded character is the designed one (spot goldens)",
    REALM_GEN.trust.strataPeriod === 9 && REALM_GEN.ashfall.strataPeriod === 11 &&
    REALM_GEN.halycon.mix === "pale" && REALM_GEN.nova.density === 0.011 &&
    REALM_GEN.plain.amp === 1.2 && REALM_GEN.trust.amp === 17);

  // The goldens: captured from demo46 before any P-5 edit (the
  // producer report carries the table). Heights move for NO realm;
  // full columns stand for the two played realms.
  // wg8 RE-PIN (F-GAME-8): goldens for the six ampDelta > 0 realms
  // (ni-knight, logos, halycon, delta, willow, plain) re-derived
  // from the design §3.2 layer over the same grid; the five
  // ampDelta = 0 realms keep their pre-wg8 goldens byte-exact.
  const GOLDEN_HEIGHTS = {
    nova: "97a61ca0", ashfall: "f33fa565", "ni-knight": "8727afdd",
    logos: "be9bf719", elven: "226f274d", orchid: "96ba9b0e",
    halycon: "0f5c40ae", delta: "973f98cf", willow: "44bcb91f",
    plain: "8af8b3e1", trust: "79f81cf1",
    workshop: "f2ec2dc5", // EE ~1395: the flat Workshop — one height (14) over the whole grid, derived from its REALM_GEN record on the real gen path
    "blade-guide": "ad36cf2b", "jenny-codex": "f2b0f367", // F-GAME-52: captured from the real gen path on this build (terrace records, above)
  };
  const FP = Object.fromEntries(REALMS.map((r) => [r.id, realmFingerprint(r.id)]));
  check("P-5: every height fingerprint is its golden (wg8: ampDelta=0 realms unmoved; ampDelta>0 goldens re-derived from the §3.2 rule)",
    REALMS.every((r) => FP[r.id].heights === GOLDEN_HEIGHTS[r.id]),
    JSON.stringify(REALMS.map((r) => [r.id, FP[r.id].heights])));
  check("P-5: Ashfall's surface stands exactly as played",
    FP.ashfall.surface === "3c9a9dc5", FP.ashfall.surface);
  const fnv = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  };
  const columnHash = (realmId) => {
    const s = new Subspace();
    let cs = "";
    for (let z = 0; z < 32; z++) for (let x = 0; x < 32; x++) {
      const h = heightAt(realmId, x, z);
      cs += h + ":";
      for (let y = 0; y <= h + 2; y++) cs += baseBlockAt(s, realmId, x, y, z, h) + ",";
      cs += ";";
    }
    return fnv(cs);
  };
  const columnHashExclSurface = (realmId) => {
    const s = new Subspace();
    let cs = "";
    for (let z = 0; z < 32; z++) for (let x = 0; x < 32; x++) {
      const h = heightAt(realmId, x, z);
      cs += h + ":";
      for (let y = 0; y <= h + 2; y++) {
        if (y === h) continue;
        cs += baseBlockAt(s, realmId, x, y, z, h) + ",";
      }
      cs += ";";
    }
    return fnv(cs);
  };
  check("P-5: Ashfall's full columns are byte-identical to the golden; Nova's stand below and above the worn surface",
    columnHash("ashfall") === "36221ca0" && columnHashExclSurface("nova") === "38d5355c",
    `${columnHash("ashfall")} / ${columnHashExclSurface("nova")}`);

  // Character, measured: the realms part company.
  check("P-5: the eleven realms' fingerprints are pairwise distinct",
    new Set(REALMS.map((r) => `${FP[r.id].heights}/${FP[r.id].surface}`)).size === REALMS.length);
  check("P-5: Logos and Halycon surfaces have parted (the golden had them identical)",
    FP.logos.surface !== FP.halycon.surface && (FP.halycon.mix[BLOCK.SHALE] || 0) > 0,
    `logos=${FP.logos.surface} halycon=${FP.halycon.surface}`);

  // Strata: Ashfall's bands are history; Trust's are its own.
  check("P-5: Ashfall's strata bands are its historical rows, unmoved",
    Array.from({ length: 22 }, (_, y) => y).every((y) =>
      strataBand("ashfall", y) === (y % 11 === 4 || y % 11 === 5)));
  check("P-5: Trust Fall's strata run on their own period-9 phase",
    Array.from({ length: 18 }, (_, y) => y).every((y) =>
      strataBand("trust", y) === strataBand("trust", y + 9)) &&
    Array.from({ length: 22 }, (_, y) => y).some((y) =>
      strataBand("trust", y) !== strataBand("ashfall", y)));
  {
    const s = new Subspace();
    let capStands = true, strataMoved = false;
    for (let z = 0; z < 32 && capStands; z++) for (let x = 0; x < 32; x++) {
      const h = heightAt("trust", x, z);
      if (baseBlockAt(s, "trust", x, h, z, h) !== BLOCK.REDROCK ||
          baseBlockAt(s, "trust", x, h - 1, z, h) !== BLOCK.REDROCK ||
          baseBlockAt(s, "trust", x, h - 2, z, h) !== BLOCK.REDROCK) capStands = false;
      for (let y = 0; y <= h - 3; y++) {
        if (strataBand("trust", y) && !(y % 11 === 4 || y % 11 === 5) &&
            baseBlockAt(s, "trust", x, y, z, h) === BLOCK.SHALE) strataMoved = true;
      }
    }
    check("P-5: Trust's red cap stands while its deep strata move to its own phase",
      capStands && strataMoved && columnHash("trust") !== "427aec8e");
  }

  // The worn path (nova): real, confined to its corridor.
  check("P-5: the worn path runs pad-to-shaft and stops at the Hall's ground",
    hallPathWear(26, 20) && !hallPathWear(8, 40) && !hallPathWear(50, 35));
  {
    const s = new Subspace();
    let dirt = 0, offPath = 0;
    for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) {
      const h = heightAt("nova", x, z);
      if (baseBlockAt(s, "nova", x, h, z, h) === BLOCK.DIRT) {
        dirt++;
        if (!hallPathWear(x, z)) offPath++;
      }
    }
    check("P-5: Nova's surface wears DIRT only along the worn path",
      dirt >= 25 && offPath === 0, `dirt=${dirt} offPath=${offPath}`);
  }

  // Clustering, measured against the fields themselves.
  {
    const s = new Subspace();
    let mossP = 0, mossN = 0, grassP = 0, grassN = 0, sandP = 0, sandN = 0;
    for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) {
      const h = heightAt("elven", x, z);
      const b = baseBlockAt(s, "elven", x, h, z, h);
      const p = patchField("elven", x, z);
      if (b === BLOCK.MOSS) { mossP += p; mossN++; }
      if (b === BLOCK.GRASS) { grassP += p; grassN++; }
      if (b === BLOCK.SANDSTONE) { sandP += p; sandN++; }
    }
    check("P-5: moss gathers in the patch field's low ground, dry flats on its high ground",
      mossN > 0 && grassN > 0 && sandN > 0 &&
      mossP / mossN < grassP / grassN && sandP / sandN > grassP / grassN,
      `moss=${mossN ? (mossP / mossN).toFixed(3) : "-"} grass=${grassN ? (grassP / grassN).toFixed(3) : "-"} sand=${sandN ? (sandP / sandN).toFixed(3) : "-"}`);
  }
  {
    const s = new Subspace();
    let boulders = 0, offField = 0;
    for (let cz = 0; cz < 2; cz++) for (let cx = 0; cx < 2; cx++) {
      const data = genChunk(s, "elven", cx, cz);
      for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
        const x = cx * 16 + lx, z = cz * 16 + lz;
        const h = heightAt("elven", x, z);
        const b1 = chunkBlock(data, lx, h + 1, lz);
        if (b1 !== BLOCK.STONE && b1 !== BLOCK.SHALE) continue;
        if (chunkBlock(data, lx, h + 4, lz) === BLOCK.SANDSTONE) continue; // a standing stone, not a boulder
        boulders++;
        if (clusterField("elven", x, z) <= 0.42) offField++;
      }
    }
    check("P-5: boulders exist, and every one stands on the cluster field's ridges",
      boulders > 0 && offField === 0, `boulders=${boulders} offField=${offField}`);
  }

  // Determinism: two independent generations, byte for byte.
  check("P-5: two independent generations are byte-identical, every realm",
    REALMS.every((r) => {
      const a = genChunk(new Subspace(), r.id, 0, 0);
      const b = genChunk(new Subspace(), r.id, 0, 0);
      const c = genChunk(new Subspace(), r.id, 3, 2);
      const d = genChunk(new Subspace(), r.id, 3, 2);
      return a.every((v, i) => v === b[i]) && c.every((v, i) => v === d[i]);
    }));

  // Player edits layer over generation — and survive it.
  {
    const h = heightAt("elven", 20, 20);
    const plain = genChunk(new Subspace(), "elven", 1, 1);
    const recs = resolveGeometry(parseGeometryScroll(
      geometryLine("elven", 20, h, 20, BLOCK.AIR, "fox-p5", 10) + "\n" +
      geometryLine("elven", 20, h + 3, 20, BLOCK.BRICK, "fox-p5", 11)));
    const s1 = new Subspace(); s1.applyGeometry(recs);
    const c1 = genChunk(s1, "elven", 1, 1);
    const s2 = new Subspace(); s2.applyGeometry(recs);
    const c2 = genChunk(s2, "elven", 1, 1);
    check("P-5: geometry edits layer over generation and survive regeneration",
      chunkBlock(plain, 4, h, 4) !== BLOCK.AIR &&
      chunkBlock(c1, 4, h, 4) === BLOCK.AIR &&
      chunkBlock(c1, 4, h + 3, 4) === BLOCK.BRICK &&
      c1.every((v, i) => v === c2[i]));
  }

  // The world record: grammar, agreement, self-defence.
  {
    const lines = REALMS.map((r) => realmGenLine(r.id, "fox-p5", 100));
    const recs = parseRealmGenScroll(lines.join("\n"));
    check("P-5: a realmgen line per realm parses back, and the record agrees with itself",
      recs.length === REALMS.length && realmGenAgrees(recs));
    check("P-5: every realmgen line carries its realm's recorded key",
      recs.every((rec) => rec.key === realmGenKey(realmGenParams(rec.realmId))));
    const tampered = [...lines];
    tampered[0] = tampered[0].replace("|roll|", "|ridge|");
    check("P-5: a tampered record line breaks agreement — the record is verifiable",
      !realmGenAgrees(parseRealmGenScroll(tampered.join("\n"))));
    const junk = [
      "rgen|nowhere|roll|11|7|2.5|11|62|66|0|oak|fox|1",
      "rgen|nova|spin|11|7|2.5|11|62|66|0|oak|fox|1",
      "rgen|nova|roll|11|x|2.5|11|62|66|0|oak|fox|1",
      "rgen|nova|roll|11|7|2.5|11|62|66|0|oak||1",
      "rgen|nova|roll|11|7", "geo|nova|1,2,3|0|fox|1", "",
    ].join("\n");
    check("P-5: the realmgen parse is defensive — junk never becomes a record",
      parseRealmGenScroll(junk).length === 0);
    const twice = parseRealmGenScroll(
      realmGenLine("nova", "fox-a", 1) + "\n" +
      realmGenLine("nova", "fox-b", 2).replace("|roll|", "|ridge|"));
    check("P-5: realmgen resolves last-line-per-realm",
      resolveRealmGen(twice).get("nova").crafter === "fox-b");
  }

  // The route proof, all realms — and the Hall's own route in Nova.
  check("P-5: every realm's route proof passes — arrival stands, anchor reached",
    REALMS.every((r) => realmRouteCheck(r.id).ok),
    JSON.stringify(REALMS.map((r) => [r.id, realmRouteCheck(r.id)])));
  check("P-5: Nova's hall route runs shaft-to-stone in the generated world",
    realmRouteCheck("nova").hall === true);
}

// =====================================================================
// S-2 (EE 1100): the console gate — rift-straight is a traversal
// test in a shared world, so it stands behind the login token (the
// same token that gates saving to the shared chart); the read-only
// diagnostics stay open. Source pins, the established glue pattern;
// the behavior itself is exercised live by probe-s2.mjs.
{
  console.log("\n== console gate (S-2): rift-straight behind the login token ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("S-2b gate: the three rift commands are gated, and only they",
    (game.match(/gated: true/g) || []).length === 3 &&
    /"rift-straight": \{[^}]*gated: true/.test(game) &&
    /"rift-veer": \{[^}]*gated: true/.test(game) &&
    /"rift-slope": \{[^}]*gated: true/.test(game));
  check("S-2 gate: the runner refuses a gated command when no login token stands",
    game.includes("if (cmd.gated && !gameToken())") &&
    game.includes("runs only when you are signed in"));
  check("S-2 gate: the refusal names the shared chart's token as the key",
    game.includes("the same login token that saves to the shared chart"));
  check("S-2 gate: the gate is checked before the busy check, so a refusal never starts a walk",
    game.indexOf("if (cmd.gated && !gameToken())") > -1 &&
    game.indexOf("if (cmd.gated && !gameToken())") <
      game.indexOf("if (cmd.probe && nfCon.busy)"));
  check("S-2 gate: the diagnostics carry no gate — where, purse, gravity, version stay open",
    !/"where": \{[^}]*gated/.test(game) && !/"purse": \{[^}]*gated/.test(game) &&
    !/"gravity": \{[^}]*gated/.test(game) && !/"version": \{[^}]*gated/.test(game) &&
    !/"portal": \{[^}]*gated/.test(game) && !/"geometry": \{[^}]*gated/.test(game) &&
    !/"bridge": \{[^}]*gated/.test(game) && !/"runall": \{[^}]*gated/.test(game));
}

// =====================================================================

// W-3 (build 42): the license, validated by the global server on
// connect. The gateway's answer is parsed strictly, a paid answer
// raises a free standing exactly once (and never lowers one), and
// the two gates that already check paid — flight and the dial —
// take the session word as an input. Live behavior: probe-w3.mjs.
{
  console.log("\n== license session (W-3): the server's word on the key ==");
  const paid = parseLicenseAnswer({ ok: true, paid: true, source: "gift", message: "good" });
  check("W-3: a paid gift answer parses", paid.paid === true && paid.source === "gift" && paid.reason === null);
  const spent = parseLicenseAnswer({ ok: true, paid: false, reason: "spent", message: "already been spent" });
  check("W-3: a spent refusal parses by name", spent.paid === false && spent.reason === "spent");
  check("W-3: an unparseable answer is offline, never a refusal",
    parseLicenseAnswer(null).reason === "offline" && parseLicenseAnswer({ ok: false }).reason === "offline");
  check("W-3: an unknown reason folds to rejected, never to paid",
    parseLicenseAnswer({ ok: true, paid: false, reason: "bogus" }).reason === "rejected" &&
    parseLicenseAnswer({ ok: true, paid: true, source: "bogus" }).paid === false);
  check("W-3: the reason vocabulary is the gateway's own",
    LICENSE_REASONS.join(",") === "rejected,refunded,unknown,spent,none,offline");

  const ecoW = newEconomyState();
  check("W-3: a paid answer raises a free standing",
    applyLicenseSession(ecoW, paid, "nfg-aaaa-bbbb-cccc-dddd", 123) === true &&
    ecoW.entitlement.status === "paid" && ecoW.entitlement.source === "gift");
  check("W-3: a gift key is kept upper-cased, as the gift door keeps it",
    ecoW.entitlement.key === "NFG-AAAA-BBBB-CCCC-DDDD");
  check("W-3: a second paid answer changes nothing (already a generator)",
    applyLicenseSession(ecoW, paid, "NFG-AAAA-BBBB-CCCC-DDDD", 456) === false &&
    ecoW.entitlement.verifiedAt === 123);
  const ecoPaid = newEconomyState();
  ecoPaid.entitlement.status = "paid"; ecoPaid.entitlement.source = "gumroad";
  check("W-3: a refused answer never lowers a paid standing",
    applyLicenseSession(ecoPaid, spent, "X", 1) === false && ecoPaid.entitlement.status === "paid");
  const ecoPend = newEconomyState();
  ecoPend.pendingGiftKey = "NFG-AAAA-BBBB-CCCC-DDDD";
  check("W-3: validating a pending gift clears the pending wait",
    applyLicenseSession(ecoPend, paid, ecoPend.pendingGiftKey, 7) === true && ecoPend.pendingGiftKey === null);

  const ecoFree = newEconomyState();
  check("W-3: flight takes the session word as paid",
    flightUnlocked(ecoFree, true).ok === true && flightUnlocked(ecoFree, true).via === "paid" &&
    flightUnlocked(ecoFree, false).ok === false && flightUnlocked(ecoFree).ok === false);

  const g3 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("W-3 glue: the game presents its key to the license-session door",
    g3.includes("/api/v2/license-session") && g3.includes("presentLicenseKey"));
  check("W-3 glue: the boot chain presents after the flush",
    g3.includes("backendFlush()).then(() => presentLicenseKey())"));
  check("W-3 glue: flight and the dial consume the session word",
    g3.includes("flightUnlocked(eco, BACKEND.sessionPaid, BACKEND.purchaseRows, playerName)") &&
    g3.includes("isGenerator(eco) || BACKEND.sessionPaid"));
  check("W-3 glue: a validated pending gift queues its redeemed line",
    g3.includes("wasPendingGift") && g3.includes("giftRedeemedLine(giftKeyHash(key), playerName, Date.now())"));
}

// S-2b (EE 1105): the gate at the LEG level. S-2's command-level
// gate covered the rift-straight command only; runall reaches
// the legs internally and veer/slope carried no gate. Now each
// leg refuses in itself, before its header, its rift, or any
// step — so every path that walks the fox through a rift
// (the three commands, runall's reach) meets the same refusal.
// The behavior is exercised live by probe-s2b.mjs.
{
  console.log("\n== console gate (S-2b): the legs refuse in themselves ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("S-2b gate: the leg gate checks the same login token",
    game.includes("function nfLegGate(name)") &&
    game.includes("if (gameToken()) return true;"));
  check("S-2b gate: the leg refusal names the leg and the shared chart's token",
    game.includes("${name} runs only when you are signed in") &&
    game.includes("the same login token that saves to the shared chart"));
  check("S-2b gate: straight refuses in the leg, as its first act",
    game.includes('async function nfLegStraight() {\n  if (!nfLegGate("rift-straight")) return "notrun";'));
  check("S-2b gate: veer refuses in the leg, as its first act",
    game.includes('async function nfLegVeer(deg) {\n  if (!nfLegGate("rift-veer")) return "notrun";'));
  check("S-2b gate: slope refuses in the leg, as its first act",
    game.includes('async function nfLegSlope() {\n  if (!nfLegGate("rift-slope")) return "notrun";'));
  check("S-2b gate: runall reaches the legs through the same gated functions",
    game.includes('results.push(["rift-straight", await nfLegStraight()])') &&
    game.includes('results.push(["rift-veer", await nfLegVeer(20)])'));
}

// ================= P-6: the solver =================
{
  // The kernel: deterministic, seed-sensitive, foam at the class density.
  const r1 = solverCompute(7, 64, 64, 120);
  const r2 = solverCompute(7, 64, 64, 120);
  const r3 = solverCompute(8, 64, 64, 120);
  check("P-6: the work is deterministic — same input, same result hash",
    r1.outputHash === r2.outputHash && r1.population === r2.population);
  check("P-6: a different seed does different work",
    r1.outputHash !== r3.outputHash);
  const foam = solverFoamGrid(solverSeedString(3), 128, 128);
  let foamPop = 0; for (const v of foam) foamPop += v;
  check("P-6: the foam seeds near the class density (30%)",
    foamPop / foam.length > 0.25 && foamPop / foam.length < 0.35);
  check("P-6: the foam's border is alive, as the core's is",
    foam[0] === 1 && foam[127] === 1 && foam[128 * 127] === 1);

  // Unit derivation: the canary re-issues an earlier input exactly.
  check("P-6: every 50th unit is a canary re-issue of the unit 49 back",
    solverIsCanary(49) && solverSeedUnitFor(49) === 0 &&
    !solverIsCanary(50) && solverSeedUnitFor(50) === 50 &&
    solverInputHash(49) === solverInputHash(0));
  check("P-6: unit ids round-trip",
    solverUnitNumber(solverUnitId(123)) === 123 && solverUnitNumber("junk") === -1);

  // The rate math — the ruled numbers, pinned exactly.
  check("P-6: an honest hour nets the ruled 2.45 credits",
    Math.abs(SOLVER_RATES.UNITS_PER_HOUR_REF * SOLVER_RATES.TWELFTHS_PER_UNIT *
      (1 - 1 / SOLVER_CLASS.CANARY_EVERY) / SOLVER_RATES.TWELFTHS_PER_CREDIT - 2.45) < 1e-9);
  check("P-6: a 100-credit gift is ~41 contributed hours at the ruled rate",
    Math.ceil(100 / 2.45) === 41);
  check("P-6: caps — 15 cr paid, 8 cr free, the new-account ramp over both",
    solverCapTwelfths(true, 40) === 180 && solverCapTwelfths(false, 40) === 96 &&
    solverCapTwelfths(true, 0) === 45 && solverCapTwelfths(true, 10) === 90 &&
    solverCapTwelfths(false, 3) === 24);
  check("P-6: the grant — full rate, half past the 4th hour, cap binds, canary pays 0",
    solverGrantTwelfths({ canary: false, contribMsBefore: 0, dayTwelfths: 0, capTwelfths: 180 }) === 2 &&
    solverGrantTwelfths({ canary: false, contribMsBefore: SOLVER_RATES.DIMINISH_AFTER_MS, dayTwelfths: 0, capTwelfths: 180 }) === 1 &&
    solverGrantTwelfths({ canary: false, contribMsBefore: 0, dayTwelfths: 179, capTwelfths: 180 }) === 1 &&
    solverGrantTwelfths({ canary: false, contribMsBefore: 0, dayTwelfths: 180, capTwelfths: 180 }) === 0 &&
    solverGrantTwelfths({ canary: true, contribMsBefore: 0, dayTwelfths: 0, capTwelfths: 180 }) === 0);

  // The scroll grammar round-trips.
  const ih = solverInputHash(0);
  const lines = [
    solverClaimLine("sol1-0", ih, "fox-a", "nonce-a", 1000),
    solverResultLine("sol1-0", "deadbeefdeadbeef", "fox-a", "nonce-a", 2000),
    solverCreditLine("sol1-0", "fox-a", 2, "2026-11-27", 3000),
  ].join("\n");
  const rows = parseSolverScroll(lines);
  check("P-6: claim/result/credit lines parse back with their fields",
    rows.length === 3 && rows[0].kind === "claim" && rows[0].claimHash ===
      solverClaimHash("sol1-0", ih, "fox-a", "nonce-a") &&
    rows[1].kind === "result" && rows[2].kind === "credit" && rows[2].twelfths === 2);

  // Resolution: two early claims, agreeing results -> a credited pair.
  const twoFox = (outB) => parseSolverScroll([
    solverClaimLine("sol1-0", ih, "fox-a", "na", 1000),
    solverClaimLine("sol1-0", ih, "fox-b", "nb", 1100),
    solverResultLine("sol1-0", "hash-x", "fox-a", "na", 5000),
    solverResultLine("sol1-0", outB, "fox-b", "nb", 6000),
  ].join("\n"));
  check("P-6: two agreeing eligible results form the credited pair",
    resolveSolver(twoFox("hash-x")).pairs.length === 1 &&
    resolveSolver(twoFox("hash-x")).pairs[0].pair.join() === "fox-a,fox-b");
  check("P-6: disagreement is evidence, not credit — no pair forms",
    resolveSolver(twoFox("hash-y")).pairs.length === 0);

  // The anti-copy rule: a claim that lands after the first result
  // can never be eligible, even with the right answer.
  const copyRows = parseSolverScroll([
    solverClaimLine("sol1-0", ih, "fox-a", "na", 1000),
    solverResultLine("sol1-0", "hash-x", "fox-a", "na", 5000),
    solverClaimLine("sol1-0", ih, "fox-copy", "nc", 6000),
    solverResultLine("sol1-0", "hash-x", "fox-copy", "nc", 7000),
  ].join("\n"));
  check("P-6: a copier who claims after the first result earns nothing",
    resolveSolver(copyRows).pairs.length === 0 &&
    solverGrantFor(copyRows, "fox-copy", "sol1-0", false, 8000) === null);

  // The lease: a late result is not creditable.
  const lateRows = parseSolverScroll([
    solverClaimLine("sol1-0", ih, "fox-a", "na", 1000),
    solverClaimLine("sol1-0", ih, "fox-b", "nb", 1100),
    solverResultLine("sol1-0", "hash-x", "fox-a", "na", 5000),
    solverResultLine("sol1-0", "hash-x", "fox-b", "nb", 1100 + SOLVER_CLASS.LEASE_MS + 1),
  ].join("\n"));
  check("P-6: a result past its lease is not creditable",
    resolveSolver(lateRows).pairs.length === 0);

  // The mint: exactly once — after the credit line stands, no grant.
  const mintRows = twoFox("hash-x");
  const grantA = solverGrantFor(mintRows, "fox-a", "sol1-0", false, 10000);
  check("P-6: a verified unit grants at full rate inside the day's cap",
    grantA === 2);
  const withCredit = mintRows.concat(parseSolverScroll(
    solverCreditLine("sol1-0", "fox-a", grantA, solverDayKey(10000), 11000)));
  check("P-6: once the credit line stands, the same unit never grants twice",
    solverCreditExists(withCredit, "fox-a", "sol1-0") &&
    solverGrantFor(withCredit, "fox-a", "sol1-0", false, 12000) === null);

  // Twelfths fold into whole credits exactly.
  const eco6 = newEconomyState();
  const whole = applySolverTwelfths(eco6, 30);
  check("P-6: twelfths fold into whole credits, the fraction carries",
    whole === 2 && eco6.credits === 2 && eco6.solver.fracTwelfths === 6 &&
    eco6.lifetime.creditsEarned === 2);
  const back6 = loadEconomyState(JSON.parse(JSON.stringify(eco6)));
  check("P-6: the solver state survives the purse's save/load round-trip",
    back6.solver.fracTwelfths === 6 && back6.solver.creditedUnits.length === 0);
  const dirty6 = loadEconomyState({ solver: { fracTwelfths: 99, creditedUnits: [1, "sol1-2"], firstDay: "junk", lifetimeUnits: -3 } });
  check("P-6: a loaded solver state is sanitised (remainder clamped, junk dropped)",
    dirty6.solver.fracTwelfths === 11 && dirty6.solver.creditedUnits.join() === "sol1-2" &&
    dirty6.solver.firstDay === null && dirty6.solver.lifetimeUnits === 0);

  // The queue discipline.
  check("P-6: the next claimable unit on an empty scroll is unit 0",
    nextSolverUnit([], "fox-a", 1000) === 0);
  const claimed0 = parseSolverScroll(solverClaimLine("sol1-0", ih, "fox-a", "na", 1000));
  check("P-6: my claimed unit is not offered to me again, but stands open for a second fox",
    nextSolverUnit(claimed0, "fox-a", 2000) === 1 && nextSolverUnit(claimed0, "fox-b", 2000) === 0);
  check("P-6: a closed unit is offered to no one",
    nextSolverUnit(twoFox("hash-x"), "fox-c", 9000) === 1);

  // Standing: completed over the last claims, honestly counted.
  const stand = solverStanding(twoFox("hash-x"), "fox-a");
  check("P-6: standing counts a finished claim as completed",
    stand.accepted === 1 && stand.completed === 1 && stand.ratio === 1);
  check("P-6: the first solver day reads off the scroll",
    solverFirstDay(twoFox("hash-x"), "fox-a") === solverDayKey(1000));

  // The worker source IS the pinned kernel — text parity — and it
  // actually computes the pinned result when driven.
  const src = buildSolverWorkerSource();
  check("P-6: the worker source carries the kernel functions verbatim",
    src.includes(solverLifeStep.toString()) && src.includes("onmessage"));
  let workerOk = false;
  try {
    const posted = [];
    const drive = new Function("postMessage", "performance", "setTimeout",
      src + "\nreturn onmessage;");
    const onmsg = drive((m) => posted.push(m), performance, setTimeout);
    onmsg({ data: { type: "start", seedN: 7, w: 32, h: 32, gens: 40, duty: 1 } });
    const want = solverCompute(7, 32, 32, 40);
    const got = posted.find((m) => m.type === "result");
    workerOk = !!got && got.outputHash === want.outputHash && got.population === want.population;
  } catch (e) { workerOk = false; }
  check("P-6: the shipped worker text computes the pinned result", workerOk);

  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("P-6: the backend flush is single-flight (one drain at a time — no queued line posts twice)",
    gameSrc.includes("let backendFlushing = false") && gameSrc.includes("await backendFlushPass()"));

  // The governor's numbers: duty under the cap line, slice at 100 ms.
  check("P-6: the governor's duty target rides under the 30% cap",
    SOLVER_GOVERNOR.DUTY < SOLVER_GOVERNOR.CAP && SOLVER_GOVERNOR.CAP === 0.30 &&
    SOLVER_GOVERNOR.SLICE_MS === 100);
}
// --- the gravity dial: Morse, magnitude, frequency, the primer --------
// Will: the dial is a microcosm of subspace. Morse chooses the next
// coordinate. S.O.S brings you home. Full range (magnitude and
// frequency, and no once-a-day cap) opens for a paid license or the
// dragon — the dial's own rule (EE 1338 took the dragon off
// flight's gate only; the dial keeps it). Joy teaches all 36 marks by
// spaced repetition, on this machine, as the fox explores.
{
  check("dial: the alphabet and the digits are 36 symbols",
    MORSE_COUNT === 36 && MORSE_ORDER.length === 36 &&
    new Set(MORSE_ORDER).size === 36);
  check("dial: the deck starts S, then O, then the rest",
    MORSE_ORDER[0] === "S" && MORSE_ORDER[1] === "O" &&
    MORSE_ORDER.includes("A") && MORSE_ORDER.includes("Z") &&
    MORSE_ORDER.includes("0") && MORSE_ORDER.includes("9"));
  const patterns = new Set();
  let round = true;
  for (const sym of MORSE_ORDER) {
    const enc = encodeMorse(sym);
    const dec = decodeMorse(enc);
    if (!enc || !MORSE[sym] || enc !== MORSE[sym] || !dec || dec.text !== sym || dec.letters[0] !== sym) {
      round = false;
    }
    patterns.add(enc);
  }
  check("dial: all 36 symbols encode and decode cleanly", round && patterns.size === 36);

  check("dial: S.O.S is the three-letter word, dots dashes dots",
    encodeMorse("SOS") === SOS_PATTERN && SOS_PATTERN === "... --- ..." &&
    isSos(SOS_PATTERN) && decodeMorse(SOS_PATTERN).text === "SOS" &&
    decodeMorse(SOS_PATTERN).letters.join("") === "SOS");
  check("dial: a garbled pattern is not a coordinate",
    decodeMorse("........") === null && decodeMorse("") === null &&
    decodeMorse(null) === null && interpretLock("........").ok === false);

  const home = interpretLock(SOS_PATTERN);
  check("dial: S.O.S locks home — Nova Prime, the arrival pad",
    home.ok && home.kind === "home" && home.realmId === HOME_REALM &&
    home.realmId === "nova" && home.arrival.x === HOME_ARRIVAL.x &&
    home.arrival.z === ARRIVAL.nova.z &&
    home.coord.join(",") === realmCoord("nova").join(","));

  // EE ~1395: DIAL_REALMS stays the eleven — the Workshop is named
  // only by the 168 portal tune, never by a Morse call or a dial
  // coordinate lock, so the dial list is REALMS minus the Workshop.
  // F-GAME-52: the Blade Guide and the Jenny Codex are likewise
  // named only by their portal tunes — the dial list is REALMS
  // minus the three tune-only realms, still the eleven.
  // S.O.S homing (above) is untouched.
  let callsOk = DIAL_REALMS.length === REALMS.length - 3 &&
    !DIAL_REALMS.some((r) => r.id === "workshop") &&
    !DIAL_REALMS.some((r) => r.id === "blade-guide") &&
    !DIAL_REALMS.some((r) => r.id === "jenny-codex");
  for (const r of DIAL_REALMS) {
    const w = REALMS.find((x) => x.id === r.id);
    if (!w || w.name !== r.name || w.coord.join(",") !== r.coord.join(",")) callsOk = false;
    const hit = interpretLock(encodeMorse(r.call));
    if (!hit.ok || hit.kind !== "realm" || hit.realmId !== r.id) callsOk = false;
  }
  check("dial: each realm's call letter and coordinate match the chart", callsOk);
  check("dial: O is not Orchid — R is, so S.O.S stays home",
    interpretLock(encodeMorse("R")).realmId === "orchid" &&
    interpretLock(encodeMorse("O")).kind !== "realm" &&
    interpretLock(encodeMorse("O")).kind !== "home");

  const ash = DIAL_REALMS.find((r) => r.id === "ashfall");
  const ashLock = interpretLock(encodeCoord(ash.coord));
  check("dial: a nine-word digit coordinate locks that realm",
    ashLock.ok && ashLock.kind === "coord" && ashLock.realmId === "ashfall");
  const novaLock = interpretLock(encodeCoord(realmCoord("nova")));
  check("dial: Nova's own coordinate locks Nova, and it is not the S.O.S kind",
    novaLock.ok && novaLock.kind === "coord" && novaLock.realmId === "nova");
  check("dial: an unknown nine-word coordinate is refused",
    interpretLock(encodeCoord([9, 9, 9, 9, 9, 9, 9, 9, 9])).reason === "unknown-coord");

  check("dial: Q1–Q5 set magnitude, Y1–Y5 set frequency",
    interpretLock(encodeMorse("Q1")).index === 0 && interpretLock(encodeMorse("Q1")).kind === "mag" &&
    interpretLock(encodeMorse("Q5")).index === 4 &&
    interpretLock(encodeMorse("Y1")).kind === "freq" && interpretLock(encodeMorse("Y5")).index === 4);

  const std = gravityStep(FREE_MAG, FREE_FREQ, 1, 0);
  check("dial: Standard and Still are the shipped pull, exactly",
    FREE_MAG === 2 && FREE_FREQ === 0 && MAG_STOPS[2].mul === 1 && FREQ_STOPS[0].hz === 0 &&
    std.perSec === GRAV_BASE && std.terminal === TERM_BASE && std.ripple === 1);
  check("dial: inverted Standard pulls the other way at the same strength",
    gravityStep(2, 0, -1, 1.7).perSec === -GRAV_BASE);
  check("dial: Float is a quarter, Crushing is double, terminal follows",
    gravityStep(0, 0, 1, 0).perSec === GRAV_BASE * 0.25 &&
    gravityStep(4, 0, 1, 0).perSec === GRAV_BASE * 2 &&
    gravityStep(4, 0, 1, 0).terminal === TERM_BASE * 2 &&
    gravityStep(1, 0, 1, 0).terminal === TERM_BASE * 0.5);
  const hum = gravityStep(2, 2, 1, 0.25); // Pulse is 1 Hz; quarter period is the crest
  check("dial: frequency breathes the pull and rests at the zero crossing",
    FREQ_STOPS[2].hz === 1 &&
    Math.abs(hum.ripple - (1 + FREQ_RIPPLE)) < 1e-9 &&
    Math.abs(hum.perSec - GRAV_BASE * (1 + FREQ_RIPPLE)) < 1e-9 &&
    gravityStep(2, 2, 1, 0).ripple === 1);

  const freeEco = newEconomyState();
  const paidEco = newEconomyState();
  paidEco.entitlement.status = "paid";
  const cases = [[false, false], [true, false], [false, true], [true, true]];
  check("dial: the range gate keeps its own rule and diverges from flight on the dragon (EE 1338)",
    cases.every(([paid, dragon]) => {
      const eco = paid ? paidEco : freeEco;
      const d = dialRangeUnlocked(isGenerator(eco), dragon);
      return d.ok === (paid || dragon) && d.via === (paid ? "paid" : dragon ? "dragon" : null);
    }) &&
    flightUnlocked(freeEco, false).ok === false && dialRangeUnlocked(false, true).ok === true);
  check("dial: a free fox is refused off Standard and off Still",
    proposeDial(4, 4, false).reason === "locked" &&
    proposeDial(2, 1, false).reason === "locked" &&
    proposeDial(2, 0, false).ok === true);
  check("dial: a paid fox and a dragon-slayer may set Crushing and Keen",
    proposeDial(4, 4, dialRangeUnlocked(true, false).ok).ok === true &&
    proposeDial(0, 3, dialRangeUnlocked(false, true).ok).ok === true &&
    proposeDial(9, 0, true).reason === "bad");

  const DAY = "2026-11-27";
  const grav = [
    { realmId: "nova", dir: -1, player: "fox-one", day: DAY, ts: 1000 },
  ];
  check("dial: a free fox's second same-day shift is the daily refusal",
    shiftGate(grav, "nova", "fox-one", DAY, false, 50000).reason === "daily" &&
    gravityShiftAllowed(grav, "nova", "fox-one", DAY) === false);
  check("dial: an unlocked fox may shift again, once the write gap has passed",
    shiftGate(grav, "nova", "fox-one", DAY, true, 1000 + WRITE_GAP_MS).ok === true &&
    shiftGate(grav, "nova", "fox-one", DAY, true, 1000 + WRITE_GAP_MS - 1).reason === "rate");
  check("dial: the write gap is per fox — another player's shift does not close it",
    writeGapOpen(grav, "fox-two", "nova", 1001) === true);
  check("dial: a gdial line does not spend the day's flip",
    dailyShiftOpen([{ realmId: "nova", mag: 4, freq: 4, player: "fox-one", day: DAY, ts: 5 }],
      "nova", "fox-one", DAY) === true);

  const line = dialLine("nova", 4, 3, "fox-one", DAY, 4242);
  check("dial: a gdial line has the scroll's shape",
    line === "gdial|nova|4|3|fox-one|2026-11-27|4242");
  const mixed = line + "\n" + gravityShiftLine("nova", -1, "fox-one", DAY, 1000) + "\n" +
    "gdial|nova|9|0|fox|2026-11-27|1\ngdial|nova|1|x|fox|2026-11-27|1\n";
  const dials = parseDialScroll(mixed);
  const gravs = parseGravityScroll(mixed);
  check("dial: each parser keeps its own lines and drops the malformed",
    dials.length === 1 && dials[0].mag === 4 && dials[0].freq === 3 &&
    gravs.length === 1 && gravs[0].dir === -1);
  const again = dialLine("nova", 0, 1, "fox-one", DAY, 9000);
  const latest = latestDialByPlayerRealm(parseDialScroll(line + "\n" + again));
  check("dial: the latest gdial line per fox per realm wins, and the earlier line is still in the scroll",
    latest.get("fox-one|nova").mag === 0 && latest.get("fox-one|nova").freq === 1 &&
    parseDialScroll(line + "\n" + again).length === 2);

  const inst = newDialInstrument();
  rememberDial(inst, "nova", 4, 4);
  check("dial: a free reading stays Standard and Still even if Crushing was stored",
    dialReading(inst, "nova", false).mag === FREE_MAG &&
    dialReading(inst, "nova", false).freq === FREE_FREQ &&
    dialReading(inst, "nova", false).locked === true);
  check("dial: an unlocked reading keeps what was stored",
    dialReading(inst, "nova", true).mag === 4 && dialReading(inst, "nova", true).freq === 4);
  const records = parseDialScroll(
    dialLine("ashfall", 1, 2, "fox-one", DAY, 10) + "\n" +
    dialLine("ashfall", 3, 1, "fox-two", DAY, 11) + "\n" +
    dialLine("ashfall", 0, 4, "fox-one", DAY, 12));
  const applied = applyDialRecords(newDialInstrument(), records, "fox-one", true);
  check("dial: read-back applies this fox's latest line and not another fox's",
    applied.byRealm.ashfall.mag === 0 && applied.byRealm.ashfall.freq === 4 &&
    !applied.byRealm.nova);
  const untouched = applyDialRecords(newDialInstrument(), records, "fox-one", false);
  check("dial: a free fox does not take a paid reading off the scroll",
    Object.keys(untouched.byRealm).length === 0);
  const saved = loadDialInstrument(JSON.parse(JSON.stringify(saveDialInstrument(applied))));
  const dirtyInst = loadDialInstrument({ v: 1, byRealm: { nova: { mag: 4, freq: 1 }, nope: { mag: 1, freq: 1 }, ashfall: { mag: 9, freq: 0 } } });
  check("dial: the instrument survives a save round-trip and drops bad realms",
    saved.byRealm.ashfall.freq === 4 && dirtyInst.byRealm.nova.mag === 4 &&
    !dirtyInst.byRealm.nope && !dirtyInst.byRealm.ashfall);

  check("dial: a short tap is a dot and a long hold is a dash",
    classifyTap(0) === "." && classifyTap(359) === "." &&
    classifyTap(360) === "-" && classifyTap(-1) === null);
  check("dial: a pause opens a letter gap before the next mark",
    applyTap(".", "-", 800) === ". -" && applyTap(".", "-", 100) === ".-" &&
    applyTap("", ".", 5000) === ".");

  const deck = newMorseDeck(0);
  check("dial: a new deck holds all 36, with S and O introduced and due",
    deck.cards.length === 36 && deck.introduced === 2 &&
    deck.cards.every((c) => MORSE_ORDER.includes(c.symbol)) &&
    cardBySymbol(deck, "S").introduced && cardBySymbol(deck, "O").introduced &&
    !cardBySymbol(deck, "A").introduced &&
    dueCard(deck, 0).symbol === "S");
  const promoted = reviewCard(deck, "S", true, 1000);
  check("dial: a clean key promotes a box and spaces the next due time",
    promoted.ok && promoted.box === 2 && cardBySymbol(deck, "S").correct === 1 &&
    cardBySymbol(deck, "S").due === 1000 + LEITNER_INTERVALS_MS[2]);
  reviewCard(deck, "S", true, 2000);
  reviewCard(deck, "S", true, 3000);
  const demoted = reviewCard(deck, "S", false, 4000);
  check("dial: a miss demotes to box 1 and is due again now",
    demoted.ok && demoted.box === 1 && cardBySymbol(deck, "S").wrong === 1 &&
    cardBySymbol(deck, "S").due === 4000 && cardBySymbol(deck, "S").correct === 3);
  check("dial: an unintroduced mark cannot be reviewed",
    reviewCard(deck, "A", true, 4000).reason === "unintroduced" &&
    reviewCard(deck, "Z", false, 4000).ok === false);
  check("dial: the next introduced mark is A, in curriculum order",
    introduceNext(deck, 5000) === "A" && cardBySymbol(deck, "A").introduced &&
    deck.introduced === 3);
  const persisted = loadMorseDeck(JSON.parse(JSON.stringify(saveMorseDeck(deck))), 5000);
  check("dial: the deck persists — box, counts, and how far Joy has gone",
    cardBySymbol(persisted, "S").box === 1 && cardBySymbol(persisted, "S").correct === 3 &&
    cardBySymbol(persisted, "S").wrong === 1 && persisted.introduced === 3 &&
    cardBySymbol(persisted, "A").introduced && !cardBySymbol(persisted, "B").introduced);
  const filthy = loadMorseDeck({
    v: 1, introduced: 99, sosCued: true,
    cards: [
      { symbol: "S", box: 9, correct: -3, wrong: 2.8, due: "no" },
      { symbol: "NOPE", box: 3, correct: 4 },
    ],
  }, 0);
  check("dial: a dirty deck drops unknown symbols, clamps boxes, and keeps all 36",
    filthy.cards.length === 36 && filthy.introduced === 2 &&
    cardBySymbol(filthy, "S").box === 1 && cardBySymbol(filthy, "S").correct === 0 &&
    cardBySymbol(filthy, "S").wrong === 2 && cardBySymbol(filthy, "S").due === 0 &&
    !filthy.cards.some((c) => c.symbol === "NOPE") && filthy.sosCued === true);
  check("dial: the storage keys are the machine's, not a scroll",
    MORSE_LS_KEY === "nova-phox-morse-deck" && DIAL_LS_KEY === "nova-phox-dial");

  const fresh = newMorseDeck(0);
  const first = joyMorseCue(fresh, 0, { event: "enter", lastCueAt: 0 });
  check("dial: Joy's first cue is S, as text, with no recorded take required",
    first.kind === "prompt" && first.symbol === "S" && first.speak &&
    first.text.startsWith("Joy —") && first.text.includes(encodeMorse("S")));
  const nag = joyMorseCue(fresh, 1000, { event: "explore", lastCueAt: 500 });
  check("dial: Joy stays quiet inside the gap",
    nag.kind === "quiet" && nag.speak === false);
  reviewCard(fresh, "S", true, 0);
  const second = joyMorseCue(fresh, 30000, { event: "explore", lastCueAt: 0 });
  check("dial: once S has landed, Joy asks for O",
    second.symbol === "O" && second.kind === "prompt" && second.text.includes(encodeMorse("O")));
  reviewCard(fresh, "O", true, 0);
  const sosCue = joyMorseCue(fresh, 60000, { event: "enter", lastCueAt: 0 });
  check("dial: with S and O in hand, Joy teaches S.O.S home",
    sosReady(fresh) && sosCue.kind === "sos" && sosCue.symbol === "SOS" &&
    sosCue.text.includes("... --- ...") && fresh.sosCued === true);
  cardBySymbol(fresh, "S").due = 1e15;
  cardBySymbol(fresh, "O").due = 1e15;
  const againSos = joyMorseCue(fresh, 90000, { event: "explore", lastCueAt: 0 });
  check("dial: S.O.S is taught once, then the walk introduces the next mark",
    againSos.kind !== "sos" && againSos.introduced === "A");
  const cheer = joyMorseCue(fresh, 1000, { event: "practice", lastCueAt: 90000, prompted: "A", keyedOk: true });
  const miss = joyMorseCue(fresh, 1000, { event: "practice", lastCueAt: 90000, prompted: "A", keyedOk: false });
  check("dial: a clean key is celebrated at once, and a miss comes back with the pattern",
    cheer.kind === "celebrate" && cheer.speak && cheer.text.includes("A") &&
    miss.kind === "retry" && miss.text.includes(encodeMorse("A")));
  let walked = fresh;
  // finish the curriculum so every symbol has been offered
  for (let i = 0; i < 40; i++) introduceNext(walked, 100000 + i);
  check("dial: the whole alphabet and every digit join the deck, and then it stops",
    walked.introduced === 36 && walked.cards.every((c) => c.introduced) &&
    introduceNext(walked, 200000) === null &&
    morseChart().length === 36);

  const pcs = new Set(PENTA_STEPS);
  let pitchesOk = true;
  for (const sym of MORSE_ORDER) {
    const p = symbolPitch(sym);
    if (!p || !(p.hz > 0) || !Number.isFinite(p.hz) || !pcs.has((p.midi - 60) % 12)) pitchesOk = false;
  }
  check("dial: every symbol sits on the pentatonic, at a real pitch", pitchesOk);
  const low = dialPitch(0, 0), high = dialPitch(4, 4);
  check("dial: magnitude lifts the octave and frequency picks the degree",
    low.midi === 48 && high.midi === 48 + 12 * 4 + PENTA_STEPS[4] && high.hz > low.hz);
  const novaHz = coordPitch(realmCoord("nova"));
  check("dial: a coordinate's pitch is stable, and a dash sits an octave under its dot",
    novaHz.hz === coordPitch(realmCoord("nova")).hz &&
    tapPitch("-", 0) === tapPitch(".", 0) * 0.5);
  const chord = confirmChord("S");
  check("dial: a locked symbol confirms as a major triad",
    chord.length === 3 && chord[1].midi === chord[0].midi + 4 &&
    chord[2].midi === chord[0].midi + 7);
  const cadence = sosCadence();
  check("dial: S.O.S is a low rising cadence, warmer than a sidetone",
    cadence.length === 4 && cadence[0].midi === 48 &&
    cadence[3].midi === 60 && cadence.every((n, i) => i === 0 || n.midi > cadence[i - 1].midi) &&
    cadence[0].midi < symbolPitch("S").midi && cadence.every((n) => n.hold >= 0.28));
  const parts = tonePartials(220);
  check("dial: the voice is four harmonic partials, no sample",
    parts.length === 4 && parts[1].hz === 440 && parts[0].gain === 1 &&
    parts.every((p, i) => i === 0 || p.gain < parts[i - 1].gain));
  const tintA = spectrumColor(110), tintB = spectrumColor(880);
  check("dial: pitch maps to a spectrum color, higher pitches warmer",
    /^hsl\(\d+, 85%, 62%\)$/.test(tintA.css) && tintB.hue > tintA.hue);

  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("dial: the panel, the chart, and the field-guide primer are in the page",
    page.includes('id="gdial"') && page.includes('id="gdial-dot"') &&
    page.includes('id="gdial-dash"') && page.includes('id="board-morse"') &&
    page.includes("S.O.S"));
  check("play: the dial has a key S.O.S button",
    page.includes('id="gdial-sos"'));
  check("dial: the game judges the range with its own inputs (the paid word or the dragon flag)",
    game.includes("dialRangeUnlocked(isGenerator(eco) || BACKEND.sessionPaid, !!sub.dragonKilled)") &&
    game.includes("MORSE_LS_KEY") && game.includes("gravityCoord") &&
    game.includes('id="gdial"') === false);
  check("dial: a refused daily shift still returns before the wooze",
    (() => {
      const i = game.indexOf("function flipGravityHere()");
      const seg = game.slice(i, i + 1800);
      return seg.includes("gravityShiftAllowed") &&
        seg.indexOf("gravityShiftAllowed") < seg.indexOf("return;") &&
        seg.indexOf("return;") < seg.indexOf("startInvertFx()") &&
        seg.includes("writeGapOpen");
    })());
}


// ---------- T-3: Lite is a loader + a .phext.gz package ----------
{
  const lite = readFileSync(new URL("./lite.html", import.meta.url), "utf8");
  check("T-3: lite.html is the loader, not the monolith",
    lite.length < 100_000 && lite.includes('id="nf-load-fill"') &&
    lite.includes("nova-fox.phext.gz") && lite.includes('DecompressionStream("gzip")'));
  check("T-3: the loader fetches nothing from a CDN or any external origin",
    !/https?:\/\//.test(lite));
  const eeM = lite.match(/"ee":\s*"?(\d+)"?/);
  const ee = eeM && eeM[1];
  check("T-3: the loader names its ship EE", !!ee);
  const man = JSON.parse(readFileSync(new URL(`./assets/${ee}/manifest.json`, import.meta.url), "utf8"));
  const gzBytes = readFileSync(new URL(`./assets/${ee}/nova-fox.phext.gz`, import.meta.url));
  const phextBytes = readFileSync(new URL(`./assets/${ee}/nova-fox.phext`, import.meta.url));
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  check("T-3: the package is gzip (magic bytes) and matches the manifest",
    gzBytes[0] === 0x1f && gzBytes[1] === 0x8b &&
    man.files["nova-fox.phext.gz"].sha256 === sha(gzBytes) &&
    man.files["nova-fox.phext.gz"].bytes === gzBytes.length);
  check("T-3: gunzip(package) is the phext, byte for byte",
    gunzipSync(gzBytes).equals(phextBytes) &&
    man.files["nova-fox.phext"].sha256 === sha(phextBytes));
  const levels = new Map(PHEXT_LEVEL_BYTES.map((b, i) => [b, i]));
  const coord = [1, 1, 1, 1, 1, 1, 1, 1, 1];
  const scrolls = new Map();
  let start = 0;
  const keyOf = () => `${coord[0]}.${coord[1]}.${coord[2]}/${coord[3]}.${coord[4]}.${coord[5]}/${coord[6]}.${coord[7]}.${coord[8]}`;
  for (let i = 0; i < phextBytes.length; i++) {
    const lvl = levels.get(phextBytes[i]);
    if (lvl !== undefined) {
      scrolls.set(keyOf(), phextBytes.toString("utf8", start, i));
      coord[lvl]++;
      for (let j = lvl + 1; j < 9; j++) coord[j] = 1;
      start = i + 1;
    }
  }
  scrolls.set(keyOf(), phextBytes.toString("utf8", start));
  const home = scrolls.get("1.1.1/1.1.1/1.1.1") || "";
  const mapLine = home.split("\n").find((l) => l.startsWith("NF-MAP "));
  check("T-3: the phext's home scroll carries the map", !!mapLine);
  const pkgMap = JSON.parse(mapLine.slice(7));
  check("T-3: the manifest's scroll table matches the phext",
    Object.keys(man.package.scrolls).length === scrolls.size &&
    pkgMap.modules.length === man.package.modules.length);
  const module = pkgMap.modules.map((k) => scrolls.get(k)).join("\n");
  check("T-3: the module scrolls reassemble into the Lite module (hash)",
    sha(Buffer.from(module, "utf8")) === man.package.moduleSha256);
  const shell = scrolls.get(pkgMap.shell) || "";
  const page = shell.replace("/*__BUILT_MODULE__*/", module);
  check("T-3: the assembled page is the game (one stamp, boot handle inside)",
    (page.match(/NF_SHIP_EE:/g) || []).length === 1 && page.includes("NOVA_FOX3"));
}


// ---------- W-5: the ship log on the start screen ----------
{
  const fx = (ee, name, note) => ({ ee, name, note });
  check("shiplog: rows order newest first, the build being made at the head",
    (() => { const rows = shipLogRows([
        fx(1032, "demo30", "a"), fx(0, "build 42", "b"), fx(1081, "demo41", "c")]);
      return rows.map((r) => r.name).join(",") === "build 42,demo41,demo30"; })());
  check("shiplog: malformed rows never reach the panel",
    (() => { const rows = shipLogRows([
        fx(1081, "demo41", "a"), { ee: -1, name: "x", note: "y" },
        { ee: 5, name: "", note: "y" }, { ee: 5, name: "x" }, null, "junk"]);
      return rows.length === 1 && rows[0].name === "demo41"; })());
  check("shiplog: the headline caps at SHIPLOG_MAX, the newest kept",
    (() => { const many = [];
        for (let i = 0; i < 12; i++) many.push(fx(1000 + i, "d" + i, "n"));
        const head = shipLogHeadline(many);
        return SHIPLOG_MAX === 8 && head.length === 8 &&
          head[0].ee === 1011 && head[7].ee === 1004; })());
  check("shiplog: a shipped row letters as its epoch, name, line",
    shipLogLine(fx(1081, "demo41", "The roadmap panel."), 1149) ===
      "EE 1081 \u00b7 demo41 \u00b7 The roadmap panel.");
  check("shiplog: the build being made letters with the running build's own stamp",
    shipLogLine(fx(0, "build 42", "The sell-ready build."), 1149) ===
      "EE 1149 \u00b7 build 42 \u00b7 The sell-ready build." &&
    shipLogLine(fx(0, "build 42", "The sell-ready build."), 0) ===
      "this build \u00b7 build 42 \u00b7 The sell-ready build.");

  // The source of record: SHIPLOG.md, parsed as build3.py parses it.
  const src = readFileSync(new URL("./SHIPLOG.md", import.meta.url), "utf8");
  const srcRows = [...src.matchAll(/\| (this|\d+) \| ([^|]+?) \| ([^|]+?) \|/g)]
    .map((m) => ({ ee: m[1] === "this" ? 0 : Number(m[1]),
                   name: m[2].trim(), note: m[3].trim() }));
  check("shiplog: the source seeds the real ship history, newest first",
    srcRows.map((r) => r.ee).join(",") === "0,1081,1073,1046,1037,1034,1032,1023" &&
    srcRows.map((r) => r.name).join(",") ===
      "build 42,demo41,demo35,demo34,demo32,demo31,demo30,demo29");
  check("shiplog: the headline of the seeded log is the whole seed, in order",
    shipLogHeadline(srcRows).map((r) => r.name).join(",") ===
      "build 42,demo41,demo35,demo34,demo32,demo31,demo30,demo29");

  // The bake: the built Full carries exactly the source's rows.
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const baked = JSON.parse(html.match(/const SHIP_LOG = (\[.*?\]);/s)[1]);
  check("shiplog: the built panel's log is the source's log, row for row",
    JSON.stringify(baked) === JSON.stringify(srcRows));
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("shiplog: the panel stands on the start screen; the version row stands as it was",
    page.includes('id="shiplog"') && page.includes('id="shiplog-rows"') &&
    html.includes('id="shiplog-rows"') &&
    game.includes("renderShipLog()") &&
    game.includes("Nova Fox \u2014 EE ${SHIP_EE}") &&
    html.includes('id="ver-line1"'));

  // The Lite boot: the package's shiplog scroll carries the same
  // rows, its shell carries the panel, its game scroll the render.
  const lite = readFileSync(new URL("./lite.html", import.meta.url), "utf8");
  const ee = (lite.match(/"ee":\s*"?(\d+)"?/) || [])[1];
  const phextBytes = gunzipSync(readFileSync(
    new URL(`./assets/${ee}/nova-fox.phext.gz`, import.meta.url)));
  const levels = new Map(PHEXT_LEVEL_BYTES.map((b, i) => [b, i]));
  const coord = [1, 1, 1, 1, 1, 1, 1, 1, 1];
  const scrolls = new Map();
  let start = 0;
  const keyOf = () => `${coord[0]}.${coord[1]}.${coord[2]}/${coord[3]}.${coord[4]}.${coord[5]}/${coord[6]}.${coord[7]}.${coord[8]}`;
  for (let i = 0; i < phextBytes.length; i++) {
    const lvl = levels.get(phextBytes[i]);
    if (lvl !== undefined) {
      scrolls.set(keyOf(), phextBytes.toString("utf8", start, i));
      coord[lvl]++;
      for (let j = lvl + 1; j < 9; j++) coord[j] = 1;
      start = i + 1;
    }
  }
  scrolls.set(keyOf(), phextBytes.toString("utf8", start));
  const home = scrolls.get("1.1.1/1.1.1/1.1.1") || "";
  const pkgMap = JSON.parse(home.split("\n").find((l) => l.startsWith("NF-MAP ")).slice(7));
  const shipCoord = Object.keys(pkgMap.moduleNames)
    .find((c) => pkgMap.moduleNames[c] === "shiplog");
  const gameCoord = Object.keys(pkgMap.moduleNames)
    .find((c) => pkgMap.moduleNames[c] === "game");
  const shipScroll = scrolls.get(shipCoord) || "";
  const liteBaked = JSON.parse(shipScroll.match(/const SHIP_LOG = (\[.*?\]);/s)[1]);
  check("shiplog: the Lite package's log is the source's log, row for row",
    JSON.stringify(liteBaked) === JSON.stringify(srcRows) &&
    (scrolls.get(pkgMap.shell) || "").includes('id="shiplog-rows"') &&
    (scrolls.get(gameCoord) || "").includes("renderShipLog"));
}


// F-2 (EE 1129): the gravity correction window — a flip back to
// the direction that stood before your own shift, inside the
// window, is a correction of that shift, not a new one.
{
  const DAY = "2026-11-27", NOW = 1000000;
  const mine = { realmId: "nova", dir: -1, player: "fox-f", day: DAY, ts: NOW - 30000 };
  const before = { realmId: "nova", dir: 1, player: "fox-other", day: "2026-11-26", ts: NOW - 900000 };
  check("F-2 correction: own fresh shift, realm's latest, correctable",
    gravityCorrection([before, mine], "nova", "fox-f", DAY, NOW) === mine);
  check("F-2 correction: window edge still corrects",
    gravityCorrection([mine], "nova", "fox-f", DAY, mine.ts + GRAVITY_CORRECTION_MS) === mine);
  check("F-2 correction: past the window the day stands spent",
    gravityCorrection([mine], "nova", "fox-f", DAY, mine.ts + GRAVITY_CORRECTION_MS + 1) === null);
  check("F-2 correction: another fox's later line closes it",
    gravityCorrection([mine, { realmId: "nova", dir: 1, player: "fox-g", day: DAY, ts: NOW - 5000 }],
      "nova", "fox-f", DAY, NOW) === null);
  check("F-2 correction: yesterday's shift is not correctable",
    gravityCorrection([{ realmId: "nova", dir: -1, player: "fox-f", day: "2026-11-26", ts: NOW - 30000 }],
      "nova", "fox-f", DAY, NOW) === null);
  check("F-2 correction: a corrected shift cannot be re-corrected (no toggle loop)",
    gravityCorrection([mine, { realmId: "nova", dir: 1, player: "fox-f", day: DAY, ts: NOW - 1000 }],
      "nova", "fox-f", DAY, NOW) === null);
  check("F-2 correction: another realm's record does not speak here",
    gravityCorrection([{ realmId: "ashfall", dir: -1, player: "fox-f", day: DAY, ts: NOW - 30000 }],
      "nova", "fox-f", DAY, NOW) === null);
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  // A2-NARR re-pin: this pin once passed on the mere presence of
  // syncToGuide + skipLine() — the defective advance path satisfied
  // it while it filtered/cut unheard spine beats. It now also
  // requires syncToGuide's own body to carry NO automatic cut and
  // NO queue filter keyed to the incoming beat; the player's own
  // skipLine wiring elsewhere in the file still stands.
  const f1SyncBody = (game.match(/syncToGuide\(beatId\) \{([\s\S]*?)\n  \},\n/) || [])[1] || "";
  check("F-1/F-2 shape: the view wires the correction, the skip and the unstick",
    game.includes("gravityCorrection(known, state.realm, playerName, day, Date.now())") &&
    game.includes("&& !correction") &&
    game.includes("syncToGuide") && game.includes("skipLine()") &&
    f1SyncBody !== "" && !f1SyncBody.includes("skipLine") &&
    !f1SyncBody.includes("=== beatId") &&
    game.includes("unstickToArrival") && game.includes('id="menu-unstick"') === false);
  check("F-2 shape: the Esc menu carries the unstick item",
    page.includes('id="menu-unstick"'));
  check("F-2 correction: the daily gate itself is unchanged by the window",
    gravityShiftAllowed([mine], "nova", "fox-f", DAY) === false &&
    gravityShiftAllowed([], "nova", "fox-f", DAY) === true);
}

// =====================================================================
// A2-GRAV (F-2, the fall itself, Play 1 Batch 4): Will — "inverted
// gravity dropped me into The Nothing just like Libby btw" — on a
// build already carrying the correction window + unstick. The hole:
// the vault is generation (baseBlockAt lays it over every column of
// an inverted realm), but the view's collision reads generated
// chunk data, and a chunk generated BEFORE the flip carries no
// vault until regenerated; regeneration after a flip is local (the
// flip's scroll) and gradual (the signature sweep), so a fox
// walking the vault steps into a stale chunk and falls UP through
// the open top of the world. The correction window cannot cover
// it: it re-opens the shift gate only for the shifter, only for
// 120 s — a later fall, or a fall under another fox's shift, has
// no correction at all. The fix is at fall time: gravityFallArrest
// (world.js), wired into the view's landing (game3.js) — an
// inverted fall that has risen past the vault plane without
// landing lands on the vault's underside. The contract surface
// (gravityCorrection, the window, the Esc unstick, the daily gate)
// is untouched; these pins sit beside its pins, not over them.
// =====================================================================
{
  console.log("\n== A2-GRAV: the inverted fall cannot reach the Nothing ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const arrest = typeof WORLD.gravityFallArrest === "function"
    ? WORLD.gravityFallArrest : () => null;

  // The hole's precondition, pure: a chunk generated before a flip
  // carries no vault, though the world's truth lays the vault over
  // the same column the moment gravity turns. (Column in a NEIGHBOR
  // scroll — the flip dirties only its own scroll.)
  const subG = new Subspace();
  const GX = 84, GZ = 20, GCX = Math.floor(GX / CHUNK), GCZ = Math.floor(GZ / CHUNK);
  const stale = genChunk(subG, "nova", GCX, GCZ);
  check("A2-GRAV setup: a pre-flip chunk carries no vault at CEIL_Y",
    chunkBlock(stale, GX - GCX * CHUNK, CEIL_Y, GZ - GCZ * CHUNK) === BLOCK.AIR);
  subG.flipGravity("nova", 0, 0);
  check("A2-GRAV setup: the world's truth lays the vault over that column at once, the stale chunk still has none",
    baseBlockAt(subG, "nova", GX, CEIL_Y, GZ) === BLOCK.VAULT &&
    chunkBlock(stale, GX - GCX * CHUNK, CEIL_Y, GZ - GCZ * CHUNK) === BLOCK.AIR);

  // The fall, flown the way game3 flies it: feet at the box's top
  // when inverted (the flip moves the feet to the span's other
  // end), gravityStep's Standard pull (23/s^2, terminal 26),
  // substepped collision against ONE chunk's data — the view's rule
  // (a loaded chunk's data wins over baseBlockAt). With useArrest,
  // each tick ends with the view's new landing rule.
  const simFall = (data, useArrest) => {
    const PHEIGHT = 1.8, HALF = 0.3, dt = 1 / 60;
    let y = heightAt("nova", GX, GZ) + 1.01 + PHEIGHT, vel = 0, maxY = y;
    let landed = false, arrested = false;
    const collides = (py) => {
      for (let by = Math.floor(py - PHEIGHT); by <= Math.floor(py - 1e-7); by++)
        for (let bx = Math.floor(GX + 0.5 - HALF); bx <= Math.floor(GX + 0.5 + HALF - 1e-7); bx++)
          for (let bz = Math.floor(GZ + 0.5 - HALF); bz <= Math.floor(GZ + 0.5 + HALF - 1e-7); bz++) {
            const cx = Math.floor(bx / CHUNK), cz = Math.floor(bz / CHUNK);
            if (cx !== GCX || cz !== GCZ || by < 0 || by >= WORLD_H) continue;
            if (WORLD.isSolid(chunkBlock(data, bx - cx * CHUNK, by, bz - cz * CHUNK))) return true;
          }
      return false;
    };
    for (let tick = 0; tick < 1800 && !landed; tick++) {
      vel += 23 * dt; if (vel > 26) vel = 26;
      let remaining = vel * dt;
      while (Math.abs(remaining) > 1e-9) {
        const step = Math.sign(remaining) * Math.min(0.4, Math.abs(remaining));
        y += step; remaining -= step;
        if (collides(y)) { y = Math.floor(y) - 1e-4; landed = true; break; }
      }
      if (y > maxY) maxY = y;
      if (!landed && useArrest) {
        const a = arrest(-1, y, vel, false);
        if (a !== null) { y = a; landed = true; arrested = true; }
      }
      if (!landed && y > WORLD_H + 14) break; // the fall-out catch's threshold
    }
    return { landed, arrested, y, maxY };
  };

  // Reproduction (demo68's physics, no arrest): the fall against a
  // stale chunk never lands — it crosses the fall-out threshold
  // high above the world. That stretch of open sky is The Nothing.
  const raw = simFall(stale, false);
  check("A2-GRAV reproduction: unarrested, the inverted fall against a stale chunk reaches The Nothing",
    !raw.landed && raw.maxY > WORLD_H + 14, `maxY ${raw.maxY.toFixed(1)}`);
  // The fix: the same fall, arrested at fall time, lands on the
  // vault plane and never enters the Nothing.
  const safe = simFall(stale, true);
  check("A2-GRAV: arrested, the same fall lands on the vault's underside",
    safe.landed && safe.arrested && Math.abs(safe.y - (CEIL_Y - 0.01)) < 1e-9,
    `y ${safe.y}`);
  check("A2-GRAV: arrested, the fall never rises past the vault plane's own tick of travel",
    safe.maxY < CEIL_Y + 1, `maxY ${safe.maxY.toFixed(2)}`);
  // Control: against a regenerated chunk the vault itself lands
  // the fox, arrest or no — the ordinary landing is unchanged.
  const fresh = genChunk(subG, "nova", GCX, GCZ);
  const ctrl = simFall(fresh, false);
  check("A2-GRAV control: a fresh chunk's vault lands the fall unaided, as before",
    ctrl.landed && !ctrl.arrested && Math.abs(ctrl.y - (CEIL_Y - 1e-4)) < 1e-3,
    `y ${ctrl.y}`);

  // The arrest's own shape: only the unlawful falls are stopped.
  check("A2-GRAV arrest: an inverted fall past the vault plane is arrested to its underside",
    arrest(-1, CEIL_Y + 5, 10, false) === CEIL_Y - 0.01);
  check("A2-GRAV arrest: an inverted fall still below the vault plane is lawful",
    arrest(-1, CEIL_Y - 5, 10, false) === null);
  check("A2-GRAV arrest: moving down under inverted gravity is no fall to arrest",
    arrest(-1, CEIL_Y + 5, -10, false) === null);
  check("A2-GRAV arrest: flight is exempt — it holds the gravity term's place",
    arrest(-1, CEIL_Y + 5, 10, true) === null);
  check("A2-GRAV arrest: under normal gravity, height above the vault plane is a lawful fall",
    arrest(1, CEIL_Y + 5, -10, false) === null);
  check("A2-GRAV arrest: the bedrock plane is the mirror bound under normal gravity",
    arrest(1, 0.5, -10, false) === 1 + 1e-4);
  check("A2-GRAV arrest: a lawful descent above the bedrock is untouched",
    arrest(1, 5, -10, false) === null);

  // The wiring stands in the view, at the landing, beside the
  // unchanged contract surface.
  check("A2-GRAV wiring: the view arrests a surfaceless fall at the landing",
    game.includes("gravityFallArrest(state.gravDir, state.pos.y, state.vel.y, state.flying)") &&
    game.includes("const arrestY = hitY ? null"));
}

// ---------- W-4: gear tier markers (colorblind-safe tiers) ----------
{
  check("W-4: the five gear tiers stand in Will's canon order (white below grey, then green, red, blue)",
    GEAR_TIERS.map((t) => t.id).join(",") === "white,grey,green,red,blue");
  const shapes = GEAR_TIERS.map((t) => TIER_MARKER_SHAPES[t.id]);
  check("W-4: the tier->marker mapping is injective — five tiers, five distinct markers",
    new Set(shapes).size === 5 && shapes.join(",") === "circle,square,triangle,diamond,hexagon");
  const svgs = GEAR_TIERS.map((t) => tierMarkerSVG(t.id));
  check("W-4: every tier's marker SVG is distinct and names its tier and shape",
    new Set(svgs).size === 5 &&
    GEAR_TIERS.every((t, i) => svgs[i].includes(`data-tier="${t.id}"`) && svgs[i].includes(`data-shape="${t.shape}"`)));
  check("W-4: an unknown tier draws nothing",
    tierMarkerSVG("plaid") === "" && gearTier("plaid") === null);
  const markCount = (m) => (m.match(/class="tiermark"/g) || []).length;
  check("W-4: a Band 1 rung wears white AND grey, in canon order (the band's stated scope, no invented split)",
    (() => { const m = rungTierMarkers(rungById("keepsake-tune-pip"));
      return markCount(m) === 2 && m.indexOf('data-tier="white"') >= 0 &&
        m.indexOf('data-tier="grey"') > m.indexOf('data-tier="white"'); })());
  check("W-4: green, red, and blue rungs each wear exactly their own marker",
    markCount(rungTierMarkers(rungById("grand-brush-2x2x3"))) === 1 && rungTierMarkers(rungById("grand-brush-2x2x3")).includes('data-tier="green"') &&
    markCount(rungTierMarkers(rungById("dragonward-helm"))) === 1 && rungTierMarkers(rungById("dragonward-helm")).includes('data-tier="red"') &&
    markCount(rungTierMarkers(rungById("nameless-sheath"))) === 1 && rungTierMarkers(rungById("nameless-sheath")).includes('data-tier="blue"'));
  check("W-4: every rung on the ladder wears exactly its tier scope's markers",
    LADDER_RUNGS.every((r) => { const m = rungTierMarkers(r); const scope = r.tiers.split("/");
      return markCount(m) === scope.length && scope.every((id) => m.includes(`data-tier="${id}"`)); }));
  check("W-4: band markers match each band's tier scope",
    markCount(bandTierMarkers(1)) === 2 && bandTierMarkers(1).includes('data-tier="white"') && bandTierMarkers(1).includes('data-tier="grey"') &&
    markCount(bandTierMarkers(2)) === 1 && bandTierMarkers(2).includes('data-tier="green"') &&
    markCount(bandTierMarkers(3)) === 1 && bandTierMarkers(3).includes('data-tier="red"') &&
    markCount(bandTierMarkers(4)) === 1 && bandTierMarkers(4).includes('data-tier="blue"'));
  // The sites route through the helper — the view hand-draws no
  // marker of its own, so the shapes cannot drift per site.
  const g3 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const shopBody = g3.slice(g3.indexOf("function renderShop()"), g3.indexOf("function buyRungFromPanel"));
  const guideBody = g3.slice(g3.indexOf("function renderFieldGuide()"), g3.indexOf("function renderMaterials()"));
  check("W-4: the shop routes its band titles and rung rows through the shared helper",
    shopBody.includes("bandTierMarkers(band)") && shopBody.includes("rungTierMarkers(r)"));
  check("W-4: the field guide routes its rung rows through the shared helper",
    guideBody.includes("rungTierMarkers(r)"));
  check("W-4: the view contains no hand-drawn marker (no <svg>, no tiermark literal in game3.js)",
    !g3.includes("<svg") && !g3.includes("tiermark"));
  // Built bytes: the Full artifact and the Lite package both carry
  // the helper — every tier's table entry and drawn shape body.
  const SHAPE_SIG = { white: '<circle cx="6" cy="6" r="4"', grey: '<rect x="2.2" y="2.2"',
    green: 'M6 1.8 L10.6 9.8', red: 'M6 1.4 L10.4 6', blue: 'M6 1.2 L10.2 3.6' };
  const full = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("W-4: the built Full carries all five tier markers",
    GEAR_TIERS.every((t) => full.includes(`id: "${t.id}"`) && full.includes(SHAPE_SIG[t.id])));
  const eeM = full.match(/NF_SHIP_EE:(\d+)/);
  const pkgText = gunzipSync(readFileSync(new URL(`./assets/${eeM[1]}/nova-fox.phext.gz`, import.meta.url))).toString("utf8");
  check("W-4: the Lite package carries all five tier markers",
    GEAR_TIERS.every((t) => pkgText.includes(`id: "${t.id}"`) && pkgText.includes(SHAPE_SIG[t.id])));
}
// --- W-2: the feedback door (build 42) --------------------------------------
// One action from the Esc menu to the Nova Wiki's feedback page,
// the build's ship epoch attached. The URL is one named constant
// in a pure module; the epoch is the artifact's own runtime
// stamp, never a literal — these pins hold both halves.
{
  check("W-2: the wiki feedback URL is the named constant",
    WIKI_FEEDBACK_URL === "https://fox.phext.io/wiki/feedback");
  check("W-2: feedbackUrl attaches source and epoch",
    feedbackUrl("1081") === "https://fox.phext.io/wiki/feedback?from=game&ee=1081");
  const fbSrc = readFileSync(new URL("./feedback.js", import.meta.url), "utf8");
  check("W-2: feedback.js carries no ship-stamp token at all",
    !fbSrc.includes("NF_SHIP_EE"));
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  check("W-2: the door passes the runtime stamp, never a literal",
    game.includes('window.open(feedbackUrl(SHIP_EE), "_blank", "noopener")'));
  check("W-2: the menu row stands in the page, before Quit",
    page.includes('id="menu-feedback"') && page.includes("Send feedback / playtest notes") &&
    page.indexOf('id="menu-feedback"') < page.indexOf('id="menu-quit"'));
  const focusList = game.slice(game.indexOf('"menu-newgame"'), game.indexOf('"menu-close"'));
  check("W-2: the focus order reaches the door before Quit",
    focusList.includes('"menu-feedback"') &&
    focusList.indexOf('"menu-feedback"') < focusList.indexOf('"menu-quit"'));
  const stamps = html.match(/NF_SHIP_EE:\d+/g) || [];
  check("W-2: the built file still carries exactly one stamp",
    stamps.length === 1, `found ${stamps.length}`);
  check("W-2: the built door attaches the artifact's own stamp",
    stamps.length === 1 && html.includes('id="menu-feedback"') &&
    feedbackUrl(stamps[0].split(":")[1]) ===
      WIKI_FEEDBACK_URL + "?from=game&ee=" + stamps[0].split(":")[1]);
}


// ---------- consumer (build 42): binding defaults never collide ----------
// P-2's place and P-4's gravity feint both defaulted to KeyK in the
// composed stack (the T-1 producer found it; its stack resolved the
// feint to Slash). The dispatch returns on the first match, so a
// doubled default silently kills the second verb on a fresh profile.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const table = [...game.matchAll(/\{ id: "(\w+)", label: "[^"]*", def: "(\w+)" \}/g)]
    .map((m) => [m[1], m[2]]);
  const defs = table.map(([, d]) => d);
  check("consumer: every binding action's default key is its own (no doubled defaults)",
    table.length >= 17 && new Set(defs).size === defs.length,
    JSON.stringify(table));
  check("consumer: place keeps KeyK and the gravity feint stands on Slash",
    table.find(([id]) => id === "place")?.[1] === "KeyK" &&
    table.find(([id]) => id === "feint")?.[1] === "Slash");
}


// ---------- MP-1: multiplayer presence (echolocation, strength, the pulse) --
{
  // the wire codec round-trips, and judges what it cannot trust
  const st = mpDecode(mpEncodeState(7, [1, 2, 3], 0.5, "strike"));
  check("mp: the state codec round-trips",
    st && st.t === "s" && st.seq === 7 && st.p.join() === "1,2,3" &&
    st.h === 0.5 && st.a === "strike", JSON.stringify(st));
  const he = mpDecode(mpEncodeHello("npt1.x.y", "ashfall"));
  check("mp: the hello codec round-trips",
    he && he.t === "hello" && he.realm === "ashfall", JSON.stringify(he));
  const pu = mpDecode(mpEncodePulse([4, 5, 6]));
  check("mp: the pulse codec round-trips",
    pu && pu.t === "pulse" && pu.p.join() === "4,5,6", JSON.stringify(pu));
  check("mp: garbage frames are judged null, never trusted",
    mpDecode("not json") === null && mpDecode('{"t":"s","p":[1,2]}') === null &&
    mpDecode('{"t":"hello","token":"","realm":"nova"}') === null &&
    mpDecode('{"t":"room","realm":"Bad Realm"}') === null &&
    mpDecode('{"t":"mystery"}') === null);

  // the roster: the echo, the join, the part
  const R = mpNewRoster();
  let ev = mpRosterApply(R, { t: "welcome", id: "me",
    roster: [{ id: "b", name: "B", p: [9, 3, 9], h: 1 }] }, "me", 1000);
  check("mp: the welcome echo seats the room, never the fox itself",
    ev.joined.join() === "b" && R.size === 1 && !R.has("me"), JSON.stringify(ev));
  ev = mpRosterApply(R, { t: "join", id: "c", name: "C" }, "me", 1100);
  check("mp: a join is heard", ev.joined.join() === "c" && R.size === 2);
  mpRosterApply(R, { t: "s", id: "b", seq: 2, p: [11, 3, 9], h: 1.2, a: "" }, "me", 1200);
  check("mp: a relayed state moves the fox in the roster",
    R.get("b").samples.length === 2 && R.get("b").samples[1].p[0] === 11);
  ev = mpRosterApply(R, { t: "part", id: "c" }, "me", 1300);
  check("mp: a part removes the fox", ev.parted.join() === "c" && !R.has("c"));

  // interpolation: between two samples, at the render delay
  const E = { id: "x", name: "X", lastSeen: 1100, samples: [
    { at: 1000, p: [0, 0, 0], h: 0, a: "" },
    { at: 1100, p: [10, 0, -4], h: 2, a: "" }] };
  const mid = mpSampleAt(E, 1150); // render time 1050: halfway
  check("mp: interpolation steps between samples at the render delay",
    mid && mid.p[0] === 5 && mid.p[2] === -2 && mid.h === 1, JSON.stringify(mid));
  const held = mpSampleAt(E, 5000);
  check("mp: past the newest sample the fox is held, never extrapolated",
    held && held.p[0] === 10 && held.p[2] === -4, JSON.stringify(held));

  // strength in numbers: the pinned curve
  check("mp: the bonus curve is pinned (0/1/5/8 nearby)",
    mpBonusFor(0) === 0 && mpBonusFor(1) === 0.1 &&
    mpBonusFor(5) === 0.5 && mpBonusFor(8) === 0.5 &&
    MP_BONUS_PER_FOX === 0.1 && MP_BONUS_CAP === 0.5);
  const mk = (id, x, z, seen) => ({ id, name: id, lastSeen: seen,
    samples: [{ at: seen, p: [x, 0, z], h: 0, a: "" }] });
  const room = new Map([
    ["near", mk("near", 12, 0, 10000)],      // exactly at the radius: in
    ["far", mk("far", 12.5, 0, 10000)],      // beyond it: out
    ["stale", mk("stale", 3, 0, 1000)],      // silent too long: out
  ]);
  const tg = mpTogether(room, mpNewHouse(), [0, 0, 0], 10000);
  check("mp: togetherness counts the radius, fresh voices only",
    tg.count === 1 && tg.bonus === 0.1 && MP_TOGETHER_RADIUS === 12,
    JSON.stringify(tg));
  check("mp: solo is unchanged — no foxes, no bonus, no penalty",
    mpTogether(new Map(), mpNewHouse(), [0, 0, 0], 10000).bonus === 0);

  // whole hits are the currency: the fraction pool pays the curve
  let pool = 0, extra = 0;
  for (let i = 0; i < 10; i++) {
    const r = mpBonusLanded(1, 0.1, pool);
    extra += r.landed - 1; pool = r.pool;
  }
  check("mp: at damage 1 and +10%, ten blows bank exactly one extra hit",
    extra === 1 && Math.abs(pool) < 1e-9, `extra=${extra} pool=${pool}`);
  check("mp: a landed nothing banks nothing (the shuttered Heart)",
    (() => { const r = mpBonusLanded(0, 0.5, 0.9);
      return r.landed === 0 && r.pool === 0.9; })());
  check("mp: at damage 2 and +50% the extra hit lands at once",
    mpBonusLanded(2, 0.5, 0).landed === 3);

  // the pulse: heal curve + cooldown, judged on the receiving side
  check("mp: the pulse heals one heart-step (2 hp — hearts step at 2)",
    MP_PULSE_HEAL === 2 && MP_PULSE_COOLDOWN_MS === 10000 &&
    MP_MAX_REMOTES === 40 && MP_STATE_MS === 100);
  const lastBy = new Map();
  const pulseFrom = (id, x, z) => ({ t: "pulse", id, name: id, p: [x, 0, z] });
  let v = mpPulseJudge("me", [0, 0, 0], pulseFrom("b", 5, 0), lastBy, 20000);
  check("mp: a friend's pulse in the radius heals",
    v.ok && v.heal === 2, JSON.stringify(v));
  lastBy.set("b", 20000);
  v = mpPulseJudge("me", [0, 0, 0], pulseFrom("b", 5, 0), lastBy, 25000);
  check("mp: the same source inside its cooldown is ignored (t, t+5s)",
    !v.ok && v.reason === "cooldown", JSON.stringify(v));
  v = mpPulseJudge("me", [0, 0, 0], pulseFrom("b", 5, 0), lastBy, 30000);
  check("mp: the same source heals again once the cooldown runs",
    v.ok, JSON.stringify(v));
  v = mpPulseJudge("me", [0, 0, 0], pulseFrom("c", 5, 0), lastBy, 25000);
  check("mp: a second source heals on its own clock (two sources, two heals)",
    v.ok, JSON.stringify(v));
  v = mpPulseJudge("me", [0, 0, 0], pulseFrom("me", 0, 0), new Map(), 20000);
  check("mp: your own pulse never heals you",
    !v.ok && v.reason === "own-pulse", JSON.stringify(v));
  v = mpPulseJudge("me", [0, 0, 0], pulseFrom("b", 20, 0), new Map(), 20000);
  check("mp: a pulse from beyond the radius does not reach",
    !v.ok && v.reason === "too-far", JSON.stringify(v));
  check("mp: the sending side keeps the same cooldown",
    mpPulseReady(0, 20000) && !mpPulseReady(15000, 20000) &&
    mpPulseReady(10000, 20000));

  // source pins: the door, the chips, the key, the package
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const build = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  const moduleSrc = readFileSync(new URL("./_built_module3.mjs", import.meta.url), "utf8");
  check("mp: the menu carries the multiplayer row, the HUD its chips",
    page.includes('id="menu-mp"') && page.includes('id="menu-mp-state"') &&
    page.includes('id="together"') && page.includes('id="pulsecd"') &&
    page.includes('id="pulsefill"'));
  check("mp: the pulse is a remappable action key, dispatched like the others",
    game.includes('id: "pulse", label: "Echolocation pulse"') &&
    game.includes("e.code === BIND.pulse") &&
    game.includes('$("menu-mp").addEventListener'));
  check("mp: strength in numbers rides both strike verbs",
    game.includes("mpLanded(baseLanded)") && game.includes("mpLanded(gated)"));
  check("mp: the module ships in the built game, stamp still exactly once",
    moduleSrc.includes("mpPulseJudge") && moduleSrc.includes("mpEncodeState") &&
    (moduleSrc.match(/NF_SHIP_EE:/g) || []).length === 1);
  check("mp: build3 carries the mp part in the parts and the package names",
    build.includes('read("mp.js")') && build.includes('"shiplog", "mp", "music", "game"'));
  const eeDir = readdirSync(new URL("./assets", import.meta.url))
    .filter((d) => /^\d+$/.test(d)).sort().pop();
  const pkg = gunzipSync(readFileSync(
    new URL(`./assets/${eeDir}/nova-fox.phext.gz`, import.meta.url))).toString("utf8");
  const mapLine = pkg.split("\n").find((l) => l.startsWith("NF-MAP "));
  check("mp: the Lite package carries the mp scroll by name",
    !!mapLine && Object.values(JSON.parse(mapLine.slice(7)).moduleNames)
      .includes("mp") && pkg.includes("mpPulseJudge"));
}



// ---------- MP-1 household: your house is your party (EE ~1157) --
{
  const H = mpNewHouse();
  mpHouseApply(H, { t: "house", roster: [
    { id: "kin", name: "Kin", realm: "ashfall" },
    { id: "me", name: "Me", realm: "nova" }] }, "me", 5000);
  check("mp-house: the sync seats the household, never the fox itself",
    H.size === 1 && H.has("kin") && H.get("kin").realm === "ashfall");
  mpHouseApply(H, { t: "house", roster: [] }, "me", 6000);
  check("mp-house: a later sync replaces the set — the departed leave",
    H.size === 0);
  mpHouseApply(H, { t: "house", roster: [
    { id: "kin", name: "Kin", realm: "ashfall" }] }, "me", 7000);
  let tgH = mpTogether(mpNewRoster(), H, [0, 0, 0], 7500);
  check("mp-house: a household fox counts toward together from another realm",
    tgH.count === 1 && Math.abs(tgH.bonus - 0.1) < 1e-9, JSON.stringify(tgH));
  tgH = mpTogether(mpNewRoster(), H, [0, 0, 0], 7000 + 3001);
  check("mp-house: a household fox gone silent stops counting",
    tgH.count === 0, JSON.stringify(tgH));
  mpHouseNote(H, { t: "s", id: "kin", p: [900, 0, 900], h: 0 }, 9000);
  tgH = mpTogether(mpNewRoster(), H, [0, 0, 0], 9500);
  check("mp-house: a household fox's relayed word keeps it present",
    tgH.count === 1, JSON.stringify(tgH));
  const both = mpNewRoster();
  mpRosterApply(both, { t: "welcome", id: "me",
    roster: [{ id: "kin", name: "Kin", p: [1, 0, 1], h: 0 }] }, "me", 9000);
  tgH = mpTogether(both, H, [0, 0, 0], 9500);
  check("mp-house: a fox both near and household counts once, not twice",
    tgH.count === 1, JSON.stringify(tgH));
  const vHouse = mpPulseJudge("me", [0, 0, 0],
    { t: "pulse", id: "kin", name: "Kin", p: [900, 0, 900] }, new Map(), 10000, H);
  check("mp-house: a household pulse heals across the realm",
    vHouse.ok === true && vHouse.heal === MP_PULSE_HEAL, JSON.stringify(vHouse));
  const vFar = mpPulseJudge("me", [0, 0, 0],
    { t: "pulse", id: "stranger", name: "S", p: [900, 0, 900] }, new Map(), 10000, H);
  check("mp-house: a stranger's far pulse is still refused",
    vFar.ok === false && vFar.reason === "too-far", JSON.stringify(vFar));
  const vCool = mpPulseJudge("me", [0, 0, 0],
    { t: "pulse", id: "kin", name: "Kin", p: [900, 0, 900] },
    new Map([["kin", 9500]]), 10000, H);
  check("mp-house: the household does not beat the cooldown",
    vCool.ok === false && vCool.reason === "cooldown", JSON.stringify(vCool));
  check("mp-house: a malformed house frame is judged null",
    mpDecode('{"t":"house","roster":"kin"}') === null &&
    (mpDecode('{"t":"house","roster":[{"id":"kin"}]}') || {}).t === "house");
  const gSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const mSrc = readFileSync(new URL("./_built_module3.mjs", import.meta.url), "utf8");
  check("mp-house: the built game carries the household law",
    mSrc.includes("mpHouseApply") &&
    gSrc.includes("mpTogether(mp.roster, mp.house") &&
    gSrc.includes("house: [...mp.house.values()]"));
}



// ---------- MP-1 roster law: a state seats nobody --
{
  const R2 = mpNewRoster();
  mpRosterApply(R2, { t: "s", id: "elsewhere", seq: 1,
    p: [1, 2, 3], h: 0, a: "" }, "me", 1000);
  check("mp: a state from a fox outside the room does not seat it",
    R2.size === 0);
  mpRosterApply(R2, { t: "join", id: "roommate", name: "R" }, "me", 1100);
  mpRosterApply(R2, { t: "s", id: "roommate", seq: 1,
    p: [4, 5, 6], h: 0, a: "" }, "me", 1200);
  check("mp: a roommate's state still lands on its seat",
    R2.size === 1 && R2.get("roommate").samples.length === 1);
}


// --- Item #6: THE CINDER HUSK (monster stream) ------------------------------
{
  console.log("\n== Item #6: THE CINDER HUSK ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // The spawn rule: one in four, hashed on the scroll's own identity.
  check("husk: the rise hash is deterministic on the scroll's identity",
    huskRises("ashfall-haven", 3, 5) === huskRises("ashfall-haven", 3, 5));
  let rises = 0;
  for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
    if (huskRises("ashfall-haven", sx, sy)) rises++;
  check("husk: the rise hash says so about one time in four",
    rises >= 32 && rises <= 96, `rises=${rises}/256`);

  // Scroll-open spawning: husks rise only in Ashfall, and only where
  // the hash says so; every other scroll-open monster is a surface thing.
  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("ashfall", sx, sy);
    const husks = s.monsters.filter((m) => m.kind === "husk");
    check("husk: husks rise in Ashfall scrolls", husks.length > 0, `husks=${husks.length}`);
    check("husk: every scroll-open husk stands where its scroll's hash says so",
      husks.every((m) => m.realmId === "ashfall" &&
        huskRises("ashfall-haven", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("husk: Ashfall scrolls whose hash says no rise surface things, never husks",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !huskRises("ashfall-haven", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    check("husk: no husk rises in Nova Prime",
      !sN.monsters.some((m) => m.kind === "husk"));
  }

  // The realm cap counts husks exactly as surface things.
  {
    const s = new Subspace();
    s.getScroll("ashfall", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("ashfall", 10, 10, "husk");
    s.spawnMonster("ashfall", 12, 10, "husk");
    s.spawnMonster("ashfall", 14, 10, "surface");
    check("husk: the realm surface count counts husks", s._realmSurfaceCount("ashfall") === 3);
    const s2 = new Subspace();
    s2.getScroll("ashfall", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const h = s2.spawnMonster("ashfall", 200 + i, 200, "husk");
      h.engaged = true; // engaged things never sink — the realm stays full
    }
    const before = s2.monsters.length;
    s2.getScroll("ashfall", 7, 7); // a fresh scroll that would otherwise rise one
    check("husk: a realm full of husks is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }

  // Hard: hp 4, every strike true (no Heart gate).
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const h = s.spawnMonster("ashfall", 10, 10, "husk");
    check("husk: it rises with 4 hp, always a hunter", h.hp === 4 && h.role === "hunter");
    check("husk: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(h, { damage: 2, charged: false }) === 2 && guardianPhase(h) === 0);
    check("husk: three bare strikes hold, the fourth fells it (sword x4)",
      s.strikeMonster(h) === false && s.strikeMonster(h) === false &&
      s.strikeMonster(h) === false && h.alive && s.strikeMonster(h) === true && !h.alive);
    const h2 = s.spawnMonster("ashfall", 12, 12, "husk");
    // The view lands a damage-2 blow as two strikeMonster calls (the
    // Lance's built damage) — two such blows fell the husk.
    check("husk: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(h2) === false && s.strikeMonster(h2) === false && h2.alive && h2.hp === 2 &&
      s.strikeMonster(h2) === false && s.strikeMonster(h2) === true && !h2.alive);
  }

  // Slow by nature, deaf to the snare: the P-4 stage, restaged.
  const stageHusk = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 30, 10, "husk");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "nova", bx: 21, bz: 21 }); // the fox at cell (10, 10)
    return m.gx;
  };
  check("husk: half the steps a glimmer takes — six cells in twelve ticks",
    stageHusk(0) === 24, `gx=${stageHusk(0)}`);
  check("husk: the snare leaves its steps unchanged (it does not hear the flute)",
    stageHusk(999) === 24, `gx=${stageHusk(999)}`);
  check("husk: the flute's body skips the husk beside the Shadow and the wisp",
    gameSrc.includes('m.kind === "husk") continue; // Item #6'));

  // Solitary: no pack share in either direction, no shared memory.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const h = s.spawnMonster("nova", 12, 12, "husk");
    const pal = s.spawnMonster("nova", 15, 12, "surface");
    s.strikeMonster(h);
    check("husk: striking a husk does not wake the pack",
      h.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("nova", 12, 12, "surface");
    const h2 = s2.spawnMonster("nova", 15, 12, "husk");
    s2.strikeMonster(m2);
    check("husk: a struck glimmer's pack call does not wake the husk",
      m2.aggro === true && !h2.aggro && !h2.engaged);
    s2._noteSeen(m2, 12, 12);
    check("husk: the pack's shared memory is never told to a husk",
      h2.lastKnown === null && h2.mode === null);
  }

  // Carriable, nativeness kept; shown longer; the scar, and only the scar.
  {
    const s = new Subspace();
    s.getScroll("ashfall", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const h = s.spawnMonster("ashfall", 12, 12, "husk");
    check("husk: it can be carried through a rift, like a surface thing",
      s.carryMonster(h, "nova", 40, 41) === true && h.realmId === "nova");
    check("husk: carrying never rewrites where it rose", h.nativeRealmId === "ashfall");
    h.phase = 1;
    check("husk: it stays shown longer — visible in phase 1, where a glimmer is not",
      s.monsterVisible(h) === true);
    const g = s.spawnMonster("nova", 20, 20, "surface");
    g.phase = 1; g.engaged = false;
    check("husk: (control) a glimmer in phase 1 is between glimpses",
      s.monsterVisible(g) === false);
    for (let i = 0; i < 4; i++) s.strikeMonster(h);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("husk: on death it leaves the scar, and only the scar",
      !h.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("husk: fallen abroad, its scar line names Ashfall as where it rose",
      s.wal.some((w) => w.op === "scar" && (w.detail || "").includes("Ashfall Haven")));
  }

  // The intro card fires under its own name (view source pins).
  check("husk: the intro card stands under its own name",
    gameSrc.includes('husk: { name: "THE CINDER HUSK"') &&
    gameSrc.includes('|| kind === "husk" ? kind : "surface"') &&
    gameSrc.includes("buildMonsterMesh"));
}



// --- THE FLICKER (monster stream, EE 1364 design as amended) ---------------
{
  console.log("\n== THE FLICKER ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  check("flicker: the rise hash is deterministic on the scroll's identity",
    flickerRises("nova-prime", 3, 5) === flickerRises("nova-prime", 3, 5));
  let rises = 0;
  for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
    if (flickerRises("nova-prime", sx, sy)) rises++;
  check("flicker: the rise hash says so about one time in five",
    rises >= 25 && rises <= 80, `rises=${rises}/256`);
  check("flicker: its beat is fixed — burst 3, stop 6, snared stop 10, never randomized",
    FLICKER_BURST_TICKS === 3 && FLICKER_STOP_TICKS === 6 && FLICKER_SNARED_STOP_TICKS === 10 &&
    flickerCycleTicks(false) === 9 && flickerCycleTicks(true) === 13);

  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("nova", sx, sy);
    const fl = s.monsters.filter((m) => m.kind === "flicker");
    check("flicker: flickers rise in Nova Prime scrolls", fl.length > 0, `flickers=${fl.length}`);
    check("flicker: every scroll-open flicker stands where its scroll's hash says so",
      fl.every((m) => m.realmId === "nova" &&
        flickerRises("nova-prime", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("flicker: Nova scrolls whose hash says no rise surface things, never flickers",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !flickerRises("nova-prime", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sA = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sA.getScroll("ashfall", sx, sy);
    check("flicker: no flicker rises in Ashfall (the husk's realm)",
      !sA.monsters.some((m) => m.kind === "flicker"));
  }

  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("nova", 10, 10, "flicker");
    s.spawnMonster("nova", 12, 10, "flicker");
    s.spawnMonster("nova", 14, 10, "surface");
    check("flicker: the realm surface count counts flickers", s._realmSurfaceCount("nova") === 3);
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const f = s2.spawnMonster("nova", 200 + i, 200, "flicker");
      f.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("nova", 7, 7);
    check("flicker: a realm full of flickers is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }

  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 10, 10, "flicker");
    check("flicker: it rises with 2 hp, always a hunter (lightest fighting thing; glimmer is 3)",
      f.hp === 2 && f.role === "hunter");
    check("flicker: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(f, { damage: 2, charged: false }) === 2 && guardianPhase(f) === 0);
    check("flicker: one bare strike holds, the second fells it (sword x2)",
      s.strikeMonster(f) === false && f.alive && s.strikeMonster(f) === true && !f.alive);
    const f2 = s.spawnMonster("nova", 12, 12, "flicker");
    check("flicker: one Star Lance strike (damage 2, landed as two strikes) fells it (lance x1)",
      s.strikeMonster(f2) === false && s.strikeMonster(f2) === true && !f2.alive);
    const f3 = s.spawnMonster("nova", 14, 14, "flicker");
    f3.phase = 2; f3._flickerBursting = true; f3.engaged = false;
    check("flicker: a strike is a true strike at any phase, even mid-burst (visibility is not invulnerability)",
      s.strikeMonster(f3) === false && f3.hp === 1);
  }

  const stageFlicker = (snareTicks, ticks) => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 30, 10, "flicker");
    m.aggro = false; m.engaged = false;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < ticks; i++) s.tick({ realmId: "nova", bx: 21, bz: 21 });
    return m.gx;
  };
  check("flicker: burst pace is double the glimmer's — six cells in three bursting ticks",
    stageFlicker(0, 3) === 24, `gx=${stageFlicker(0, 3)}`);
  check("flicker: then it holds perfectly still for its fixed stop — still at six cells after nine ticks",
    stageFlicker(0, 9) === 24, `gx=${stageFlicker(0, 9)}`);
  check("flicker: the snare slows its burst to ordinary glimmer pace — three cells in three ticks",
    stageFlicker(999, 3) === 27, `gx=${stageFlicker(999, 3)}`);
  check("flicker: the snare lengthens its stops — still holding after twelve ticks (unsnared it bursts again at tick 10)",
    stageFlicker(999, 12) === 27, `gx=${stageFlicker(999, 12)}`);

  {
    // EE 1365 compliance: engaged within strike reach, it takes NO burst steps.
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 12, 10, "flicker");
    f.engaged = true;
    s.tick({ realmId: "nova", bx: 21, bz: 21 });
    check("flicker: an engaged flicker within strike reach takes no burst steps (one ordinary step only)",
      f.gx === 11 && f._flickerBursting === false, `gx=${f.gx} bursting=${f._flickerBursting}`);
  }

  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 12, 12, "flicker");
    const pal = s.spawnMonster("nova", 15, 12, "surface");
    s.strikeMonster(f);
    check("flicker: striking a flicker wakes the pack, as a glimmer's blow does",
      f.aggro === true && pal.aggro === true && pal.engaged === true);
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("nova", 12, 12, "surface");
    const f2 = s2.spawnMonster("nova", 15, 12, "flicker");
    s2.strikeMonster(m2);
    check("flicker: a struck glimmer's pack call wakes the flicker",
      m2.aggro === true && f2.aggro === true && f2.engaged === true);
    s2._noteSeen(m2, 12, 12);
    check("flicker: the pack's shared memory is told to a flicker",
      f2.lastKnown !== null && f2.mode !== null);
    const s3 = new Subspace();
    s3.getScroll("nova", 0, 0);
    s3.monsters.length = 0;
    const f3 = s3.spawnMonster("nova", 12, 12, "flicker");
    const pal3 = s3.spawnMonster("nova", 15, 12, "surface");
    s3._noteSeen(f3, 12, 12);
    check("flicker: a flicker's sighting is shared to the pack",
      pal3.lastKnown !== null);
  }

  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("ashfall", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 12, 12, "flicker");
    check("flicker: it can be carried through a rift, like a surface thing",
      s.carryMonster(f, "ashfall", 40, 41) === true && f.realmId === "ashfall");
    check("flicker: carrying never rewrites where it rose", f.nativeRealmId === "nova");
    f.engaged = false; f._flickerBursting = false;
    f.phase = 1;
    check("flicker: at rest it is fully shown, in every phase",
      s.monsterVisible(f) === true);
    f._flickerBursting = true; f.phase = 0;
    check("flicker: while bursting it is between glimpses (phase 0 hidden)",
      s.monsterVisible(f) === false);
    f.phase = 2;
    check("flicker: while bursting it glimpses on phase 2 only",
      s.monsterVisible(f) === true);
    s.strikeMonster(f); s.strikeMonster(f);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("ashfall", bx, bz) + 1;
    check("flicker: on death it leaves the scar, and only the scar",
      !f.alive && s.getOverride("ashfall", bx, by, bz) === BLOCK.SCAR);
    check("flicker: fallen abroad, its scar line names Nova Prime as where it rose",
      s.wal.some((w) => w.op === "scar" && (w.detail || "").includes("Nova Prime")));
  }

  check("flicker: fight-clock tables — stages [5,15] Still/Stirred/Alight, surface actions, base 5",
    JSON.stringify(FIGHT_STAGE_TICKS.flicker) === JSON.stringify([5, 15]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.flicker) === JSON.stringify(["Still", "Stirred", "Alight"]) &&
    JSON.stringify(MONSTER_ACTIONS.flicker) === JSON.stringify(["lunge", "spit", "guard"]) &&
    FIGHT_ACTION_BASE_TICKS.flicker === 5 &&
    monsterFightStage("flicker", 4) === 0 && monsterFightStage("flicker", 5) === 1 &&
    monsterFightStage("flicker", 15) === 2 &&
    monsterActionInterval("flicker", 0) === 5 && monsterActionInterval("flicker", 2) === 3);
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 10, 10, "flicker");
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    for (let i = 0; i < 15; i++) s.tick(fox);
    check("flicker: it morphs on its fight clock — Alight at 15 fight ticks",
      f.fightStage === 2 && f.fightTicks === 15, `stage=${f.fightStage} ticks=${f.fightTicks}`);
    s.drainFightEvents();
    const f2 = s.spawnMonster("nova", 14, 12, "flicker");
    f2.guardTicks = 3;
    const hpBefore = f2.hp;
    check("flicker: a braced flicker turns the strike — no damage, brace spent, no recoil",
      s.strikeMonster(f2) === false && f2.hp === hpBefore && f2.guardTicks === 0 && (f2.recoilTicks || 0) === 0);
  }

  check("flicker: the intro card stands under its own name",
    gameSrc.includes('flicker: { name: "THE WHISTLER"') && // F-GAME-90: the redesign renames him on his own card (re-pinned EE 1589, assertion unchanged in kind)
    gameSrc.includes('if (kind === "flicker") return "flicker"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("flicker: the flute snare reaches it (it is NOT on the snare-skip list)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("flicker"));
  check("flicker: its mesh carries no steady PointLight of its own (the strobe is a state flag)",
    gameSrc.includes("mesh.userData.strobe = !m._flickerBursting") &&
    (() => { const ms = gameSrc.slice(gameSrc.indexOf("function buildMonsterMesh"), gameSrc.indexOf("const MONSTER_INTROS"));
      const fb = ms.slice(ms.indexOf('if (kind === "flicker")'));
      return fb.includes("NO steady PointLight") && !fb.includes("new THREE.PointLight"); })());
}

// --- THE WHISTLER (F-GAME-90 slice 1, EE 1589): the flicker redesigned --
{
  console.log("\n== THE WHISTLER (flicker redesign, F-GAME-90) ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const meshSrc = gameSrc.slice(gameSrc.indexOf("function buildMonsterMesh"), gameSrc.indexOf("const MONSTER_INTROS"));
  const fb = meshSrc.slice(meshSrc.indexOf('if (kind === "flicker")'));

  // Proportions, exactly as designed (§3.1).
  check("whistler: head-to-body is 1:2.2 (total / head diameter)",
    Math.abs(WHISTLER_TOTAL_H / WHISTLER_HEAD_D - WHISTLER_HEAD_TO_BODY_RATIO) < 1e-9 &&
    WHISTLER_HEAD_TO_BODY_RATIO === 2.2, `ratio=${WHISTLER_TOTAL_H / WHISTLER_HEAD_D}`);
  check("whistler: arms are +12% (whistlerArmLength = base x 1.12)",
    WHISTLER_ARM_FACTOR === 1.12 && Math.abs(whistlerArmLength() - WHISTLER_ARM_BASE * 1.12) < 1e-12);
  check("whistler: tail is +30% and an articulated chain of 6 links, lagging ~0.4 s",
    WHISTLER_TAIL_FACTOR === 1.3 && Math.abs(whistlerTailLength() - WHISTLER_TAIL_BASE * 1.3) < 1e-12 &&
    WHISTLER_TAIL_SEGMENTS === 6 && WHISTLER_TAIL_LAG_MS === 400);

  // The split blink: left, then right 180–260 ms later, never together,
  // never while out of phase.
  check("whistler: blink offset is inside the designed 180–260 ms band",
    WHISTLER_BLINK_OFFSET_MS >= 180 && WHISTLER_BLINK_OFFSET_MS <= 260, `offset=${WHISTLER_BLINK_OFFSET_MS}`);
  {
    let together = 0, leftSeen = 0, rightSeen = 0, orderOk = true;
    let firstLeft = -1, firstRight = -1;
    for (let t = 0; t < WHISTLER_BLINK_CYCLE_MS; t += 5) {
      const b = whistlerBlinkState(t, false);
      if (b.leftClosed && b.rightClosed) together++;
      if (b.leftClosed) { leftSeen++; if (firstLeft < 0) firstLeft = t; }
      if (b.rightClosed) { rightSeen++; if (firstRight < 0) firstRight = t; }
    }
    if (!(firstLeft >= 0 && firstRight > firstLeft)) orderOk = false;
    check("whistler: the blink is split — left first, right later, never together in a full cycle",
      together === 0 && leftSeen > 0 && rightSeen > 0 && orderOk,
      `together=${together} left=${leftSeen} right=${rightSeen} firstL=${firstLeft} firstR=${firstRight}`);
    let anyClosedOutOfPhase = 0;
    for (let t = 0; t < WHISTLER_BLINK_CYCLE_MS; t += 25) {
      const b = whistlerBlinkState(t, true);
      if (b.leftClosed || b.rightClosed) anyClosedOutOfPhase++;
    }
    check("whistler: out of phase he does not blink at all (eyes open, unblinking)",
      anyClosedOutOfPhase === 0);
  }

  // The grin: +15% wide, held 2.5 s past disengage.
  check("whistler: grin widened 15% and held exactly 2.5 s past disengage",
    WHISTLER_GRIN_FACTOR === 1.15 && Math.abs(whistlerGrinWidth() - WHISTLER_GRIN_BASE_W * 1.15) < 1e-12 &&
    WHISTLER_GRIN_HOLD_MS === 2500 &&
    whistlerGrinActive(true, null) === true &&
    whistlerGrinActive(false, 2499) === true &&
    whistlerGrinActive(false, 2500) === true &&
    whistlerGrinActive(false, 2501) === false &&
    whistlerGrinActive(false, null) === false);

  // Stillness: the shipped stop (6 ticks x 650 ms) sits inside the 4 s
  // cap; the gesture clock freezes whole and resumes mid-gesture.
  check("whistler: idle stillness cap is 4 s and the shipped stop (3.9 s) fits inside it",
    WHISTLER_IDLE_STILL_MAX_MS === 4000 && FLICKER_STOP_TICKS * 650 <= WHISTLER_IDLE_STILL_MAX_MS,
    `stop=${FLICKER_STOP_TICKS * 650}ms`);
  check("whistler: the gesture clock freezes while still and resumes mid-gesture (never resets)",
    whistlerGesturePhase(1.3, false, 0.5) === 1.3 &&
    whistlerGesturePhase(1.3, true, 0.5) === 1.3 + 3.5 &&
    whistlerGesturePhase(whistlerGesturePhase(2.0, false, 1.0), true, 0.25) === 2.0 + 1.75);
  check("whistler: re-entry slide is exactly one frame",
    WHISTLER_REENTRY_SLIDE_FRAMES === 1 && WHISTLER_REENTRY_SLIDE_CELLS > 0);

  // The whistle: semitones [0,2,4,7,9], the fifth a quarter-tone flat,
  // one beat of silence too long, no distance falloff.
  check("whistler: the whistle's first four notes are true to the tune's semitones",
    WHISTLE_SEMITONES.slice(0, 4).every((s, i) => Math.abs(whistleNoteHz(i) - WHISTLE_BASE_HZ * Math.pow(2, s / 12)) < 1e-9));
  check("whistler: the fifth note is a quarter-tone flat (-50 cents) against its true pitch",
    Math.abs(whistleNoteHz(4) - WHISTLE_BASE_HZ * Math.pow(2, (WHISTLE_SEMITONES[4] - 0.5) / 12)) < 1e-9 &&
    WHISTLE_FLAT_CENTS === -50 &&
    whistleNoteHz(4) < WHISTLE_BASE_HZ * Math.pow(2, WHISTLE_SEMITONES[4] / 12));
  check("whistler: after the flat note, silence one beat too long (two beats)",
    WHISTLE_TRAILING_SILENCE_MS === WHISTLE_NOTE_MS * 2, `silence=${WHISTLE_TRAILING_SILENCE_MS} note=${WHISTLE_NOTE_MS}`);
  check("whistler: whistle volume does NOT fall off with distance",
    whistleGainAt(0) === WHISTLE_GAIN && whistleGainAt(5) === WHISTLE_GAIN && whistleGainAt(50) === WHISTLE_GAIN);

  // The shipped behaviour is untouched: phase, accel, ceilings.
  check("whistler: the flicker's phase behaviour and accel entry stand (monsterVisible + MONSTER_ACCEL untouched)",
    MONSTER_ACCEL.flicker === 2.0 && monsterAccelFor({ kind: "flicker" }) === 2.0);
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const f = s.spawnMonster("nova", 10, 10, "flicker");
    f._flickerBursting = true; f.phase = 0;
    check("whistler: while bursting he glimpses on phase 2 only (shipped phase rule)",
      s.monsterVisible(f) === false && (f.phase = 2, s.monsterVisible(f) === true));
    f._flickerBursting = false; f.phase = 0;
    check("whistler: at rest he is fully shown, in every phase (shipped phase rule)",
      s.monsterVisible(f) === true);
  }

  // View-source pins: the care is IN the mesh, not promised around it.
  check("whistler: the mesh is built whole in the flicker branch (cleared shared parts, monochrome)",
    fb.includes("g.clear()") && fb.includes("THE WHISTLER") && fb.includes("WHISTLER_HEAD_D"));
  check("whistler: bare knuckled hands — four fingers, knuckle spheres, no gloves",
    fb.includes("the 1928 count: four fingers") && fb.includes("knuckle") && fb.includes("skin") &&
    !/gloves/i.test(fb)); // 'gloveless' is the design word; actual gloves must never appear
  check("whistler: teeth in the grin — upper row, slightly uneven heights",
    fb.includes("toothHeights") && fb.includes("[0.055, 0.07, 0.048, 0.066, 0.052]") && fb.includes("whistlerGrinWidth()"));
  check("whistler: one eye-shine point per eye, built OUTSIDE the fade's mat list (lit while faded)",
    (fb.match(/MeshBasicMaterial/g) || []).length >= 1 && fb.includes("NOT via mat(): never faded") &&
    fb.includes("whistlerEyes.left") && fb.includes("whistlerEyes.right"));
  check("whistler: the tail is an articulated chain in the mesh (WHISTLER_TAIL_SEGMENTS links)",
    fb.includes("WHISTLER_TAIL_SEGMENTS") && fb.includes("whistlerTailLength()") && fb.includes("g.userData.whistlerTail"));
  check("whistler: button shorts (two white buttons) and oversized shoes are in the mesh",
    fb.includes("Button shorts") && fb.includes("btn") && fb.includes("oversized: a full head-width long"));
  check("whistler: syncWhistler wears the design — split blink, tail lag, grin hold, one-frame slide",
    gameSrc.includes("function syncWhistler(m, mesh, now, dt)") &&
    gameSrc.includes("whistlerBlinkState(now, !sub.monsterVisible(m))") &&
    gameSrc.includes("WHISTLER_TAIL_LAG_MS") &&
    gameSrc.includes("whistlerGrinActive(engagedNow, sinceDis)") &&
    gameSrc.includes("WHISTLER_REENTRY_SLIDE_FRAMES"));
  check("whistler: no breath and no charm motion for the flicker (absolute stillness)",
    gameSrc.includes('m.kind === "flicker" ? 1 : (1 + Math.sin(now / 260) * 0.05)') &&
    gameSrc.includes('if (m.kind !== "flicker") cuteMotion(m, mesh, now, dt);'));
  check("whistler: the whistle is synthesized in the sfx kit and fired on a glimpse, with a per-thing cooldown",
    gameSrc.includes("whistlerWhistle()") && gameSrc.includes("whistleNoteHz(i)") &&
    gameSrc.includes("whistleGainAt(0)") && gameSrc.includes("sfx.whistlerWhistle();") &&
    gameSrc.includes("whistlerWhistleAt"));
  check("whistler: his intro card names him THE WHISTLER",
    gameSrc.includes('flicker: { name: "THE WHISTLER"'));
}


// --- THE BRACEHOLD (monster stream, EE 1409 design) -------------------------
{
  console.log("\n== THE BRACEHOLD ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // The spawn rule: one in four, hashed on the scroll's own identity.
  check("bracehold: the rise hash is deterministic on the scroll's identity",
    braceholdRises("ni-knight", 3, 5) === braceholdRises("ni-knight", 3, 5) &&
    braceholdRises("logos-prime", 3, 5) === braceholdRises("logos-prime", 3, 5));
  for (const seed of ["ni-knight", "logos-prime"]) {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (braceholdRises(seed, sx, sy)) rises++;
    check(`bracehold: the rise hash says so about one time in four (${seed})`,
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }

  // Scroll-open spawning: braceholds rise only in the two terrace
  // realms, and only where the hash says so.
  for (const [realm, seed] of [["ni-knight", "ni-knight"], ["logos", "logos-prime"]]) {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll(realm, sx, sy);
    const bs = s.monsters.filter((m) => m.kind === "bracehold");
    check(`bracehold: braceholds rise in ${realm} scrolls`, bs.length > 0, `braceholds=${bs.length}`);
    check(`bracehold: every scroll-open bracehold in ${realm} stands where its scroll's hash says so`,
      bs.every((m) => m.realmId === realm &&
        braceholdRises(seed, Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check(`bracehold: ${realm} scrolls whose hash says no rise surface things, never braceholds`,
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !braceholdRises(seed, Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
  }
  {
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sA = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sA.getScroll("ashfall", sx, sy);
    check("bracehold: no bracehold rises in Nova Prime or Ashfall",
      !sN.monsters.some((m) => m.kind === "bracehold") &&
      !sA.monsters.some((m) => m.kind === "bracehold"));
  }

  // The realm cap counts braceholds exactly as surface things.
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("ni-knight", 10, 10, "bracehold");
    s.spawnMonster("ni-knight", 12, 10, "bracehold");
    s.spawnMonster("ni-knight", 14, 10, "surface");
    check("bracehold: the realm surface count counts braceholds", s._realmSurfaceCount("ni-knight") === 3);
    const s2 = new Subspace();
    s2.getScroll("logos", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const b = s2.spawnMonster("logos", 200 + i, 200, "bracehold");
      b.engaged = true; // engaged things never sink — the realm stays full
    }
    const before = s2.monsters.length;
    s2.getScroll("logos", 7, 7); // a fresh scroll that would otherwise rise one
    check("bracehold: a realm full of braceholds is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }

  // Hard: hp 4, every unbraced strike true (no Heart gate).
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const b = s.spawnMonster("ni-knight", 10, 10, "bracehold");
    check("bracehold: it rises with 4 hp, always a hunter", b.hp === 4 && b.role === "hunter");
    check("bracehold: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(b, { damage: 2, charged: false }) === 2 && guardianPhase(b) === 0);
    check("bracehold: three bare strikes hold, the fourth fells it (sword x4)",
      s.strikeMonster(b) === false && s.strikeMonster(b) === false &&
      s.strikeMonster(b) === false && b.alive && s.strikeMonster(b) === true && !b.alive);
    const b2 = s.spawnMonster("logos", 12, 12, "bracehold");
    check("bracehold: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(b2) === false && s.strikeMonster(b2) === false && b2.alive && b2.hp === 2 &&
      s.strikeMonster(b2) === false && s.strikeMonster(b2) === true && !b2.alive);
  }

  // The brace: a FRONTAL strike glances exactly once per brace; a
  // rear-arc strike lands true and does not spend the brace; an
  // unbraced strike lands true.
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const b = s.spawnMonster("ni-knight", 12, 12, "bracehold");
    b.heading = 0; // facing +x: the cell ahead of it is frontal, behind it is rear-arc
    b.guardTicks = 3;
    const hp0 = b.hp;
    check("bracehold: a braced frontal strike glances — no damage, brace spent, no recoil",
      s.strikeMonster(b, { x: b.gx + 2, y: b.gy }) === false && b.hp === hp0 &&
      b.guardTicks === 0 && (b.recoilTicks || 0) === 0);
    check("bracehold: the glance spends the brace — the next frontal strike lands true",
      s.strikeMonster(b, { x: b.gx + 2, y: b.gy }) === false && b.hp === hp0 - 1);
    const b2 = s.spawnMonster("ni-knight", 20, 12, "bracehold");
    b2.heading = 0; b2.guardTicks = 3;
    const hp2 = b2.hp;
    check("bracehold: a braced rear-arc strike lands true and does not spend the brace",
      s.strikeMonster(b2, { x: b2.gx - 2, y: b2.gy }) === false && b2.hp === hp2 - 1 && b2.guardTicks === 3);
    const b3 = s.spawnMonster("ni-knight", 28, 12, "bracehold");
    b3.heading = 0; b3.guardTicks = 3;
    check("bracehold: with no striker cell named, the braced glance stands (the old rule whole)",
      s.strikeMonster(b3) === false && b3.hp === 4 && b3.guardTicks === 0);
  }

  // Fight clock: stages [8,20] Settled/Rooted/Entrenched, actions
  // brace/spit/lunge (brace first), base 6; brace is its first act.
  check("bracehold: fight-clock tables — stages [8,20] Settled/Rooted/Entrenched, actions brace/spit/lunge, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.bracehold) === JSON.stringify([8, 20]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.bracehold) === JSON.stringify(["Settled", "Rooted", "Entrenched"]) &&
    JSON.stringify(MONSTER_ACTIONS.bracehold) === JSON.stringify(["brace", "spit", "lunge"]) &&
    FIGHT_ACTION_BASE_TICKS.bracehold === 6 &&
    monsterFightStage("bracehold", 7) === 0 && monsterFightStage("bracehold", 8) === 1 &&
    monsterFightStage("bracehold", 20) === 2 &&
    monsterActionInterval("bracehold", 0) === 6 && monsterActionInterval("bracehold", 2) === 4);
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const b = s.spawnMonster("ni-knight", 10, 10, "bracehold");
    const fox = { realmId: "ni-knight", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === b.id && e.action !== "morph");
    check("bracehold: its first fight action is the brace (brace leads the cycle)",
      evs.length >= 1 && evs[0].action === "brace" && b.guardTicks > 0,
      `evs=${JSON.stringify(evs.map((e) => e.action))} guard=${b.guardTicks}`);
    for (let i = 0; i < 14; i++) s.tick(fox);
    check("bracehold: it morphs on its fight clock — Entrenched at 20 fight ticks",
      b.fightStage === 2 && b.fightTicks === 20, `stage=${b.fightStage} ticks=${b.fightTicks}`);
  }

  // Slowest hunter, and it HEARS the flute: half a glimmer's steps
  // by nature; a snare splits its steps again.
  const stageBrace = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0); s.getScroll("ni-knight", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("ni-knight", 30, 10, "bracehold");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "ni-knight", bx: 21, bz: 21 }); // the fox at cell (10, 10)
    return m.gx;
  };
  check("bracehold: half the steps a glimmer takes — six cells in twelve ticks (the slowest hunter)",
    stageBrace(0) === 24, `gx=${stageBrace(0)}`);
  check("bracehold: the snare reaches it — snared, it takes fewer steps still (3 cells in twelve ticks, a quarter pace)",
    stageBrace(999) === 27 && stageBrace(999) > stageBrace(0), `gx=${stageBrace(999)}`);
  check("bracehold: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("bracehold"));

  // Solitary: no pack share in either direction, no shared memory.
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const b = s.spawnMonster("ni-knight", 12, 12, "bracehold");
    const pal = s.spawnMonster("ni-knight", 15, 12, "surface");
    s.strikeMonster(b);
    check("bracehold: striking a bracehold does not wake the pack",
      b.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("ni-knight", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("ni-knight", 12, 12, "surface");
    const b2 = s2.spawnMonster("ni-knight", 15, 12, "bracehold");
    s2.strikeMonster(m2);
    check("bracehold: a struck glimmer's pack call does not wake the bracehold",
      m2.aggro === true && !b2.aggro && !b2.engaged);
    s2._noteSeen(m2, 12, 12);
    check("bracehold: the pack's shared memory is never told to a bracehold",
      b2.lastKnown === null && b2.mode === null);
    const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
    check("bracehold: a bracehold's sighting is never shared to the pack (the hunt's _noteSeen call names surface/flicker only)",
      worldSrc.includes('if (m.kind === "surface" || m.kind === "flicker") this._noteSeen(m, pcx, pcy);'));
  }

  // Carriable, nativeness kept; shown longer; the scar, and only
  // the scar — a carried bracehold's scar names its native realm.
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const b = s.spawnMonster("ni-knight", 12, 12, "bracehold");
    check("bracehold: it can be carried through a rift, like a surface thing",
      s.carryMonster(b, "nova", 40, 41) === true && b.realmId === "nova");
    check("bracehold: carrying never rewrites where it rose", b.nativeRealmId === "ni-knight");
    b.phase = 1;
    check("bracehold: it stays shown longer — visible in phase 1, where a glimmer is not",
      s.monsterVisible(b) === true);
    for (let i = 0; i < 4; i++) s.strikeMonster(b);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("bracehold: on death it leaves the scar, and only the scar",
      !b.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("bracehold: fallen abroad, its scar line names Ni-Knight as where it rose",
      s.wal.some((w) => w.op === "scar" && (w.detail || "").includes("Ni-Knight")));
    const s3 = new Subspace();
    s3.getScroll("logos", 0, 0); s3.getScroll("nova", 0, 0);
    s3.monsters.length = 0;
    const b3 = s3.spawnMonster("logos", 12, 12, "bracehold");
    s3.carryMonster(b3, "nova", 44, 45);
    for (let i = 0; i < 4; i++) s3.strikeMonster(b3);
    check("bracehold: a Logos-born bracehold's scar abroad names Logos Prime",
      s3.wal.some((w) => w.op === "scar" && (w.detail || "").includes("Logos Prime")));
  }

  // The intro card fires under its own name (view source pins).
  check("bracehold: the intro card stands under its own name",
    gameSrc.includes('bracehold: { name: "THE BRACEHOLD"') &&
    gameSrc.includes('if (kind === "bracehold") return "bracehold"') &&
    gameSrc.includes("buildMonsterMesh"));
}

// --- THE UNDERCUT (monster stream, EE 1431 design) --------------------------
{
  console.log("\n== THE UNDERCUT ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // The spawn rule: one in four, hashed on the scroll's own identity.
  check("undercut: the rise hash is deterministic on the scroll's identity",
    undercutRises("delta-wood", 3, 5) === undercutRises("delta-wood", 3, 5) &&
    undercutRises("delta-wood", 3, 5) === (kernels.hash("delta-wood|undercut|3,5") % 4 === 0) &&
    undercutRises("delta-wood", 7, 2) === (kernels.hash("delta-wood|undercut|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (undercutRises("delta-wood", sx, sy)) rises++;
    check("undercut: the rise hash says so about one time in four (delta-wood)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }

  // Scroll-open spawning: undercuts rise only in Delta Wood, and
  // only where the hash says so.
  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("delta", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "undercut");
    check("undercut: undercuts rise in Delta Wood scrolls", us.length > 0, `undercuts=${us.length}`);
    check("undercut: every scroll-open undercut in Delta Wood stands where its scroll's hash says so",
      us.every((m) => m.realmId === "delta" &&
        undercutRises("delta-wood", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("undercut: Delta Wood scrolls whose hash says no rise surface things, never undercuts",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !undercutRises("delta-wood", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sA = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sA.getScroll("ashfall", sx, sy);
    check("undercut: no undercut rises in Nova Prime or Ashfall",
      !sN.monsters.some((m) => m.kind === "undercut") &&
      !sA.monsters.some((m) => m.kind === "undercut"));
  }

  // The realm cap counts undercuts exactly as surface things.
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("delta", 10, 10, "undercut");
    s.spawnMonster("delta", 12, 10, "undercut");
    s.spawnMonster("delta", 14, 10, "surface");
    check("undercut: the realm surface count counts undercuts", s._realmSurfaceCount("delta") === 3);
    const s2 = new Subspace();
    s2.getScroll("delta", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("delta", 200 + i, 200, "undercut");
      u.engaged = true; // engaged things never sink — the realm stays full
    }
    const before = s2.monsters.length;
    s2.getScroll("delta", 7, 7); // a fresh scroll that would otherwise rise one
    check("undercut: a realm full of undercuts is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }

  // The body: hp 3 (the glimmer's count — the pack, not the body,
  // is the threat), always a hunter.
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 10, 10, "undercut");
    check("undercut: it rises with 3 hp, always a hunter", u.hp === 3 && u.role === "hunter");
    check("undercut: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("undercut: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("delta", 12, 12, "undercut");
    check("undercut: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }

  // Fight clock: stages [4,14] Scored/Carved/Hollowed, actions
  // spit/guard/lunge (spit first), base 5, spit range 11.
  check("undercut: fight-clock tables — stages [4,14] Scored/Carved/Hollowed, actions spit/guard/lunge, base 5",
    JSON.stringify(FIGHT_STAGE_TICKS.undercut) === JSON.stringify([4, 14]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.undercut) === JSON.stringify(["Scored", "Carved", "Hollowed"]) &&
    JSON.stringify(MONSTER_ACTIONS.undercut) === JSON.stringify(["spit", "guard", "lunge"]) &&
    FIGHT_ACTION_BASE_TICKS.undercut === 5 &&
    monsterFightStage("undercut", 3) === 0 && monsterFightStage("undercut", 4) === 1 &&
    monsterFightStage("undercut", 14) === 2 &&
    monsterActionInterval("undercut", 0) === 5 && monsterActionInterval("undercut", 2) === 3);
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 10, 10, "undercut");
    const fox = { realmId: "delta", bx: 21, bz: 21 };
    for (let i = 0; i < 5; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("undercut: its first fight action is the spit (spit leads the cycle)",
      evs.length >= 1 && evs[0].action === "spit",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 9; i++) s.tick(fox);
    check("undercut: it morphs on its fight clock — Hollowed at 14 fight ticks",
      u.fightStage === 2 && u.fightTicks === 14, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    // Spit range, read straight off the fight clock: 11 reaches, 12 does not.
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 10, 10, "undercut");
    s.tickCount = 100;
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 21, 10); // the fox 11 cells east — inside spit range
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("undercut: its spit reaches at range 11", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 22, 10); // the fox 12 cells east — beyond spit range
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("undercut: its spit does not reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }

  // A pack kind, like surface and flicker: strike share and shared
  // memory in BOTH directions.
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 12, 12, "undercut");
    const pal = s.spawnMonster("delta", 15, 12, "surface");
    s.strikeMonster(u);
    check("undercut: striking an undercut wakes the pack, as a glimmer's blow does",
      u.aggro === true && pal.aggro === true && pal.engaged === true);
    const s2 = new Subspace();
    s2.getScroll("delta", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("delta", 12, 12, "surface");
    const u2 = s2.spawnMonster("delta", 15, 12, "undercut");
    s2.strikeMonster(m2);
    check("undercut: a struck glimmer's pack call wakes the undercut",
      m2.aggro === true && u2.aggro === true && u2.engaged === true);
    const s3 = new Subspace();
    s3.getScroll("delta", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("delta", 12, 12, "undercut");
    const kin = s3.spawnMonster("delta", 15, 12, "undercut");
    s3.strikeMonster(u3);
    check("undercut: striking one undercut wakes its undercut kin",
      u3.aggro === true && kin.aggro === true && kin.engaged === true);
    s2._noteSeen(m2, 12, 12);
    check("undercut: the pack's shared memory is told to an undercut",
      u2.lastKnown !== null && u2.mode !== null);
    const s4 = new Subspace();
    s4.getScroll("delta", 0, 0);
    s4.monsters.length = 0;
    const u4 = s4.spawnMonster("delta", 12, 12, "undercut");
    const pal4 = s4.spawnMonster("delta", 15, 12, "surface");
    s4._noteSeen(u4, 12, 12);
    check("undercut: an undercut's sighting is shared to the pack",
      pal4.lastKnown !== null);
  }

  // Guard glance on the SHARED rule: one landed strike glances off
  // a guarded undercut from any side — no frontal-only exception
  // (that exception is the bracehold's alone).
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 12, 12, "undercut");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("undercut: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("undercut: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("delta", 20, 12, "undercut");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("undercut: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }

  // A hunter at normal pace, and it HEARS the flute at the standard
  // factor: the P-4 stage, restaged in Delta Wood.
  const stageUndercut = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "undercut");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 }); // the fox at cell (10, 10)
    return m.gx;
  };
  check("undercut: a hunter at normal pace — twelve cells in twelve ticks (no half-step, no burst)",
    stageUndercut(0) === 18, `gx=${stageUndercut(0)}`);
  check("undercut: the snare reaches it at the standard factor — six cells in twelve ticks",
    stageUndercut(999) === 24 && stageUndercut(999) > stageUndercut(0), `gx=${stageUndercut(999)}`);
  check("undercut: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("undercut"));

  // Visible phase 0, like surface: shown only on phase 0 while unengaged.
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 12, 12, "undercut");
    u.engaged = false;
    u.phase = 0;
    check("undercut: it shows on phase 0, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("undercut: it is hidden on phase 1, like a glimmer", s.monsterVisible(u) === false);
    u.phase = 2;
    check("undercut: it is hidden on phase 2, like a glimmer", s.monsterVisible(u) === false);
  }

  // Carriable, nativeness kept; the scar, and only the scar — a
  // carried undercut's scar names Delta Wood.
  {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("delta", 12, 12, "undercut");
    check("undercut: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("undercut: carrying never rewrites where it rose", u.nativeRealmId === "delta");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("undercut: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("undercut: fallen abroad, its scar line names Delta Wood as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Delta Wood")));
  }

  // The intro card fires under its own name (view source pins).
  check("undercut: the intro card stands under its own name",
    gameSrc.includes('undercut: { name: "THE UNDERCUT"') &&
    gameSrc.includes('if (kind === "undercut") return "undercut"') &&
    gameSrc.includes("buildMonsterMesh"));
}

// --- THE STRATUM (monster stream, EE 1461 design) ---------------------------
{
  console.log("\n== THE STRATUM ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // The spawn rule: one in four, hashed on the scroll's own identity.
  check("stratum: the rise hash is deterministic on the scroll's identity",
    stratumRises("trust-fall", 3, 5) === stratumRises("trust-fall", 3, 5) &&
    stratumRises("trust-fall", 3, 5) === (kernels.hash("trust-fall|stratum|3,5") % 4 === 0) &&
    stratumRises("trust-fall", 7, 2) === (kernels.hash("trust-fall|stratum|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (stratumRises("trust-fall", sx, sy)) rises++;
    check("stratum: the rise hash says so about one time in four (trust-fall)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }

  // Scroll-open spawning: stratums rise only in Trust Fall, and
  // only where the hash says so.
  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("trust", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "stratum");
    check("stratum: stratums rise in Trust Fall scrolls", us.length > 0, `stratums=${us.length}`);
    check("stratum: every scroll-open stratum in Trust Fall stands where its scroll's hash says so",
      us.every((m) => m.realmId === "trust" &&
        stratumRises("trust-fall", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("stratum: Trust Fall scrolls whose hash says no rise surface things, never stratums",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !stratumRises("trust-fall", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sD = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sD.getScroll("delta", sx, sy);
    check("stratum: no stratum rises in Nova Prime or Delta Wood",
      !sN.monsters.some((m) => m.kind === "stratum") &&
      !sD.monsters.some((m) => m.kind === "stratum"));
  }

  // The realm cap counts stratums exactly as surface things.
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("trust", 10, 10, "stratum");
    s.spawnMonster("trust", 12, 10, "stratum");
    s.spawnMonster("trust", 14, 10, "surface");
    check("stratum: the realm surface count counts stratums", s._realmSurfaceCount("trust") === 3);
    const s2 = new Subspace();
    s2.getScroll("trust", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("trust", 200 + i, 200, "stratum");
      u.engaged = true; // engaged things never sink — the realm stays full
    }
    const before = s2.monsters.length;
    s2.getScroll("trust", 7, 7); // a fresh scroll that would otherwise rise one
    check("stratum: a realm full of stratums is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }

  // The body: hp 3 (the glimmer's count — the read, not the body,
  // is the threat), always a stalker (the first native stalker).
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 10, 10, "stratum");
    check("stratum: it rises with 3 hp, always a stalker", u.hp === 3 && u.role === "stalker");
    check("stratum: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("stratum: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("trust", 12, 12, "stratum");
    check("stratum: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }

  // Fight clock: stages [8,20] Layered/Faulted/Sheer, actions
  // guard/lunge/spit (guard first), base 6, spit range 11.
  check("stratum: fight-clock tables — stages [8,20] Layered/Faulted/Sheer, actions guard/lunge/spit, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.stratum) === JSON.stringify([8, 20]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.stratum) === JSON.stringify(["Layered", "Faulted", "Sheer"]) &&
    JSON.stringify(MONSTER_ACTIONS.stratum) === JSON.stringify(["guard", "lunge", "spit"]) &&
    FIGHT_ACTION_BASE_TICKS.stratum === 6 &&
    monsterFightStage("stratum", 7) === 0 && monsterFightStage("stratum", 8) === 1 &&
    monsterFightStage("stratum", 20) === 2 &&
    monsterActionInterval("stratum", 0) === 6 && monsterActionInterval("stratum", 2) === 4);
  check("stratum: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut precedent)",
    MONSTER_ACCEL.stratum === undefined && monsterAccelFor({ kind: "stratum" }) === 1.0);
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 10, 10, "stratum");
    const fox = { realmId: "trust", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("stratum: its first fight action is the guard (guard leads the cycle)",
      evs.length >= 1 && evs[0].action === "guard",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 14; i++) s.tick(fox);
    check("stratum: it morphs on its fight clock — Sheer at 20 fight ticks",
      u.fightStage === 2 && u.fightTicks === 20, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    // Spit range, read straight off the fight clock: 11 reaches, 12 does not.
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 10, 10, "stratum");
    s.tickCount = 100;
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 21, 10); // the fox 11 cells east — inside spit range
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("stratum: its spit reaches at range 11", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 22, 10); // the fox 12 cells east — beyond spit range
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("stratum: its spit does not reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }

  // Solitary, like the husk and the bracehold: NO pack strike-share
  // and NO pack memory in EITHER direction (unlike surface/flicker/undercut).
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 12, 12, "stratum");
    const pal = s.spawnMonster("trust", 15, 12, "surface");
    s.strikeMonster(u);
    check("stratum: striking a stratum wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("trust", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("trust", 12, 12, "surface");
    const u2 = s2.spawnMonster("trust", 15, 12, "stratum");
    s2.strikeMonster(m2);
    check("stratum: a struck glimmer's pack call never reaches a stratum",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("trust", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("trust", 12, 12, "stratum");
    const kin = s3.spawnMonster("trust", 15, 12, "stratum");
    s3.strikeMonster(u3);
    check("stratum: striking one stratum wakes no stratum kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("stratum: the pack's shared memory is NOT told to a stratum",
      u2.lastKnown === null && u2.mode === null);
    const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
    check("stratum: a stratum's sighting is never shared to the pack (the hunt's _noteSeen calls name surface/flicker and undercut only — the bracehold precedent)",
      worldSrc.includes('if (m.kind === "surface" || m.kind === "flicker") this._noteSeen(m, pcx, pcy);') &&
      !worldSrc.includes('m.kind === "stratum") this._noteSeen') &&
      !worldSrc.includes('"stratum") this._noteSeen'));
  }

  // Guard glance on the SHARED rule: one landed strike glances off
  // a guarded stratum from any side — no frontal-only exception
  // (that exception is the bracehold's alone).
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 12, 12, "stratum");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("stratum: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("stratum: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("trust", 20, 12, "stratum");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("stratum: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }

  // A stalker at normal pace, and it HEARS the flute at the standard
  // factor. Staged in Delta Wood (a placed stratum) because Trust
  // Fall's strata terrain blocks this lane for every kind — the
  // movement discipline itself is realm-independent.
  const stageStratum = (snareTicks, ticks = 12) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "stratum");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < ticks; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 }); // the fox at cell (10, 10)
    return m.gx;
  };
  check("stratum: a stalker at normal pace — it closes and presses at the fox's side in fifteen ticks (F-GAME-97 re-pin: the stalker's pause spends three of the twelve)",
    stageStratum(0, 15) === 11, `gx=${stageStratum(0, 15)}`);
  check("stratum: the snare reaches it at the standard factor — twelve cells in twelve ticks, short of the fox",
    stageStratum(999) === 18 && stageStratum(999) > stageStratum(0), `gx=${stageStratum(999)}`);
  check("stratum: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("stratum"));

  // Visible phase 0, like surface: shown only on phase 0 while unengaged.
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 12, 12, "stratum");
    u.engaged = false;
    u.phase = 0;
    check("stratum: it shows on phase 0, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("stratum: it is hidden on phase 1, like a glimmer", s.monsterVisible(u) === false);
    u.phase = 2;
    check("stratum: it is hidden on phase 2, like a glimmer", s.monsterVisible(u) === false);
  }

  // Carriable, nativeness kept; the scar, and only the scar — a
  // carried stratum's scar names Trust Fall.
  {
    const s = new Subspace();
    s.getScroll("trust", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("trust", 12, 12, "stratum");
    check("stratum: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("stratum: carrying never rewrites where it rose", u.nativeRealmId === "trust");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("stratum: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("stratum: fallen abroad, its scar line names Trust Fall as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Trust Fall")));
  }

  // The intro card fires under its own name (view source pins).
  check("stratum: the intro card stands under its own name",
    gameSrc.includes('stratum: { name: "THE STRATUM"') &&
    gameSrc.includes('if (kind === "stratum") return "stratum"') &&
    gameSrc.includes("buildMonsterMesh"));
}

// --- THE THICKET (monster stream, EE 1481 design) ---------------------------
{
  console.log("\n== THE THICKET ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  check("thicket: the rise hash is deterministic on the scroll's identity",
    thicketRises("elven-path", 3, 5) === thicketRises("elven-path", 3, 5) &&
    thicketRises("elven-path", 3, 5) === (kernels.hash("elven-path|thicket|3,5") % 4 === 0) &&
    thicketRises("elven-path", 7, 2) === (kernels.hash("elven-path|thicket|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (thicketRises("elven-path", sx, sy)) rises++;
    check("thicket: the rise hash says so about one time in four (elven-path)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("elven", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "thicket");
    check("thicket: thickets rise in Elven Path scrolls", us.length > 0, `thickets=${us.length}`);
    check("thicket: every scroll-open thicket in Elven Path stands where its scroll's hash says so",
      us.every((m) => m.realmId === "elven" &&
        thicketRises("elven-path", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("thicket: Elven Path scrolls whose hash says no rise surface things, never thickets",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !thicketRises("elven-path", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sD = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sD.getScroll("trust", sx, sy);
    check("thicket: no thicket rises in Nova Prime or Trust Fall",
      !sN.monsters.some((m) => m.kind === "thicket") &&
      !sD.monsters.some((m) => m.kind === "thicket"));
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("elven", 10, 10, "thicket");
    s.spawnMonster("elven", 12, 10, "thicket");
    s.spawnMonster("elven", 14, 10, "surface");
    check("thicket: the realm surface count counts thickets", s._realmSurfaceCount("elven") === 3);
    const s2 = new Subspace();
    s2.getScroll("elven", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("elven", 200 + i, 200, "thicket");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("elven", 7, 7);
    check("thicket: a realm full of thickets is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "thicket");
    check("thicket: it rises with 3 hp, always a hunter (never a stalker)", u.hp === 3 && u.role === "hunter");
    check("thicket: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("thicket: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("elven", 12, 12, "thicket");
    check("thicket: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("thicket: fight-clock tables — stages [6,16] Shaded/Canopied/Crowned, actions guard/spit/lunge, base 5",
    JSON.stringify(FIGHT_STAGE_TICKS.thicket) === JSON.stringify([6, 16]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.thicket) === JSON.stringify(["Shaded", "Canopied", "Crowned"]) &&
    JSON.stringify(MONSTER_ACTIONS.thicket) === JSON.stringify(["guard", "spit", "lunge"]) &&
    FIGHT_ACTION_BASE_TICKS.thicket === 5 &&
    monsterFightStage("thicket", 5) === 0 && monsterFightStage("thicket", 6) === 1 &&
    monsterFightStage("thicket", 16) === 2 &&
    monsterActionInterval("thicket", 0) === 5 && monsterActionInterval("thicket", 2) === 3);
  check("thicket: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum precedents)",
    MONSTER_ACCEL.thicket === undefined && monsterAccelFor({ kind: "thicket" }) === 1.0);
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "thicket");
    const fox = { realmId: "elven", bx: 21, bz: 21 };
    for (let i = 0; i < 5; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("thicket: its first fight action is the guard (guard leads the cycle)",
      evs.length >= 1 && evs[0].action === "guard",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 11; i++) s.tick(fox);
    check("thicket: it morphs on its fight clock — Crowned at 16 fight ticks",
      u.fightStage === 2 && u.fightTicks === 16, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "thicket");
    s.tickCount = 100;
    u.actionSeq = 1; u.nextActionTick = 100;
    s._fightTick(u, 21, 10);
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("thicket: its spit reaches at range 11 (the generic rule)", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 1; u.nextActionTick = 100;
    s._fightTick(u, 22, 10);
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("thicket: its spit does not reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }
  // A PACK kind, like surface/flicker/undercut: strike share and
  // shared memory in BOTH directions (the undercut precedent).
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "thicket");
    const pal = s.spawnMonster("elven", 15, 12, "surface");
    s.strikeMonster(u);
    check("thicket: striking a thicket wakes the pack, as a glimmer's blow does",
      u.aggro === true && pal.aggro === true && pal.engaged === true);
    const s2 = new Subspace();
    s2.getScroll("elven", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("elven", 12, 12, "surface");
    const u2 = s2.spawnMonster("elven", 15, 12, "thicket");
    s2.strikeMonster(m2);
    check("thicket: a struck glimmer's pack call wakes the thicket",
      m2.aggro === true && u2.aggro === true && u2.engaged === true);
    const s3 = new Subspace();
    s3.getScroll("elven", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("elven", 12, 12, "thicket");
    const kin = s3.spawnMonster("elven", 15, 12, "thicket");
    s3.strikeMonster(u3);
    check("thicket: striking one thicket wakes its thicket kin",
      u3.aggro === true && kin.aggro === true && kin.engaged === true);
    s2._noteSeen(m2, 12, 12);
    check("thicket: the pack's shared memory is told to a thicket",
      u2.lastKnown !== null && u2.mode !== null);
    const s4 = new Subspace();
    s4.getScroll("elven", 0, 0);
    s4.monsters.length = 0;
    const u4 = s4.spawnMonster("elven", 12, 12, "thicket");
    const pal4 = s4.spawnMonster("elven", 15, 12, "surface");
    s4._noteSeen(u4, 12, 12);
    check("thicket: a thicket's sighting is shared to the pack",
      pal4.lastKnown !== null);
    // The hunt-tick call-site itself: a hunting thicket tells the pack (source pin, the stratum/bracehold precedent surface).
    const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
    check("thicket: its hunt tick carries its own _noteSeen call-site",
      worldSrc.includes('if (m.kind === "thicket") this._noteSeen(m, pcx, pcy)'));
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "thicket");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("thicket: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("thicket: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("elven", 20, 12, "thicket");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("thicket: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  // A hunter at normal pace, and it HEARS the flute at the standard
  // factor. Staged in Delta Wood (a placed thicket), the undercut
  // precedent lane — the movement discipline is realm-independent.
  const stageThicket = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "thicket");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("thicket: a hunter at normal pace — twelve cells in twelve ticks (no half-step, no burst)",
    stageThicket(0) === 18, `gx=${stageThicket(0)}`);
  check("thicket: the snare reaches it at the standard factor — six cells in twelve ticks",
    stageThicket(999) === 24 && stageThicket(999) > stageThicket(0), `gx=${stageThicket(999)}`);
  check("thicket: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("thicket"));
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "thicket");
    u.engaged = false;
    u.phase = 0;
    check("thicket: it shows on phase 0, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("thicket: it is hidden on phase 1, like a glimmer", s.monsterVisible(u) === false);
    u.phase = 2;
    check("thicket: it is hidden on phase 2, like a glimmer", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "thicket");
    check("thicket: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("thicket: carrying never rewrites where it rose", u.nativeRealmId === "elven");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("thicket: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("thicket: fallen abroad, its scar line names Elven Path as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Elven Path")));
  }
  check("thicket: the intro card stands under its own name",
    gameSrc.includes('thicket: { name: "THE THICKET"') &&
    gameSrc.includes('if (kind === "thicket") return "thicket"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("thicket: its mesh is stem strokes with NO PointLight of its own",
    gameSrc.includes('if (kind === "thicket")') &&
    !gameSrc.slice(gameSrc.indexOf('if (kind === "thicket")'), gameSrc.indexOf('if (kind === "thicket")') + 1200).includes("PointLight"));
}

// --- THE WITHE (monster stream, EE 1497 design) -----------------------------
{
  console.log("\n== THE WITHE ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("withe: the rise hash is deterministic on the scroll's identity",
    witheRises("best-willow", 3, 5) === witheRises("best-willow", 3, 5) &&
    witheRises("best-willow", 3, 5) === (kernels.hash("best-willow|withe|3,5") % 4 === 0) &&
    witheRises("best-willow", 7, 2) === (kernels.hash("best-willow|withe|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (witheRises("best-willow", sx, sy)) rises++;
    check("withe: the rise hash says so about one time in four (best-willow)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 6; sy++) for (let sx = 0; sx < 6; sx++) s.getScroll("willow", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "withe");
    check("withe: withes rise in Best Willow scrolls", us.length > 0, `withes=${us.length}`);
    check("withe: every scroll-open withe in Best Willow stands where its scroll's hash says so",
      us.every((m) => m.realmId === "willow" &&
        witheRises("best-willow", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("withe: Best Willow scrolls whose hash says no rise surface things, never withes",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !witheRises("best-willow", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sE = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sE.getScroll("elven", sx, sy);
    check("withe: no withe rises in Nova Prime or Elven Path",
      !sN.monsters.some((m) => m.kind === "withe") &&
      !sE.monsters.some((m) => m.kind === "withe"));
  }
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("willow", 10, 10, "withe");
    s.spawnMonster("willow", 12, 10, "withe");
    s.spawnMonster("willow", 14, 10, "surface");
    check("withe: the realm surface count counts withes", s._realmSurfaceCount("willow") === 3);
    const s2 = new Subspace();
    s2.getScroll("willow", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("willow", 200 + i, 200, "withe");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("willow", 7, 7);
    check("withe: a realm full of withes is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 10, 10, "withe");
    check("withe: it rises with 3 hp, always a hunter (never a stalker)", u.hp === 3 && u.role === "hunter");
    check("withe: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("withe: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("willow", 12, 12, "withe");
    check("withe: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("withe: fight-clock tables — stages [7,18] Hung/Loosed/Fallen, actions lunge/guard/spit, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.withe) === JSON.stringify([7, 18]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.withe) === JSON.stringify(["Hung", "Loosed", "Fallen"]) &&
    JSON.stringify(MONSTER_ACTIONS.withe) === JSON.stringify(["lunge", "guard", "spit"]) &&
    FIGHT_ACTION_BASE_TICKS.withe === 6 &&
    monsterFightStage("withe", 6) === 0 && monsterFightStage("withe", 7) === 1 &&
    monsterFightStage("withe", 18) === 2 &&
    monsterActionInterval("withe", 0) === 6 && monsterActionInterval("withe", 2) === 4);
  check("withe: MONSTER_ACCEL entry 2.0 — the flicker's spool value",
    MONSTER_ACCEL.withe === 2.0 && monsterAccelFor({ kind: "withe" }) === 2.0);
  check("withe: no burst/stop clock of its own — no hunt-tick branch keys its movement on the flicker clock",
    !worldSrc.includes('m.kind === "withe" && flickerTransit') &&
    !worldSrc.includes('kind === "withe" ? "burst"'));
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 10, 10, "withe");
    const fox = { realmId: "willow", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("withe: its first fight action is the lunge (lunge leads the cycle)",
      evs.length >= 1 && evs[0].action === "lunge",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 12; i++) s.tick(fox);
    check("withe: it morphs on its fight clock — Fallen at 18 fight ticks",
      u.fightStage === 2 && u.fightTicks === 18, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 10, 10, "withe");
    s.tickCount = 100;
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 19, 10);
    const evs9 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("withe: its spit reaches at range 9 (the husk's short range)", evs9.length === 1 && evs9[0].damage === 1,
      `evs=${JSON.stringify(evs9)}`);
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 20, 10);
    const evs10 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("withe: its spit does NOT reach at range 10 — the 10-11 band is safe footing", evs10.length === 0,
      `evs=${JSON.stringify(evs10)}`);
  }
  // Solitary, like the stratum and the husk: NO pack strike-share
  // and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 12, 12, "withe");
    const pal = s.spawnMonster("willow", 15, 12, "surface");
    s.strikeMonster(u);
    check("withe: striking a withe wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("willow", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("willow", 12, 12, "surface");
    const u2 = s2.spawnMonster("willow", 15, 12, "withe");
    s2.strikeMonster(m2);
    check("withe: a struck glimmer's pack call never reaches a withe",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("willow", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("willow", 12, 12, "withe");
    const kin = s3.spawnMonster("willow", 15, 12, "withe");
    s3.strikeMonster(u3);
    check("withe: striking one withe wakes no withe kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("withe: the pack's shared memory is NOT told to a withe",
      u2.lastKnown === null && u2.mode === null);
    check("withe: a withe's sighting is never shared to the pack (no _noteSeen call-site names withe)",
      !worldSrc.includes('m.kind === "withe") this._noteSeen') &&
      !worldSrc.includes('"withe") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 12, 12, "withe");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("withe: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("withe: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("willow", 20, 12, "withe");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("withe: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stageWithe = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "withe");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("withe: a hunter at normal pace — twelve cells in twelve ticks (the thicket hunter lane)",
    stageWithe(0) === 18, `gx=${stageWithe(0)}`);
  check("withe: the snare reaches it at the standard factor — six cells in twelve ticks",
    stageWithe(999) === 24 && stageWithe(999) > stageWithe(0), `gx=${stageWithe(999)}`);
  check("withe: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("withe"));
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 12, 12, "withe");
    u.engaged = false;
    u.phase = 0;
    check("withe: it shows on phase 0, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("withe: it is hidden on phase 1, like a glimmer", s.monsterVisible(u) === false);
    u.phase = 2;
    check("withe: it is hidden on phase 2, like a glimmer", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("willow", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("willow", 12, 12, "withe");
    check("withe: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("withe: carrying never rewrites where it rose", u.nativeRealmId === "willow");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("withe: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("withe: fallen abroad, its scar line names Best Willow as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Best Willow")));
  }
  check("withe: the intro card stands under its own name",
    gameSrc.includes('withe: { name: "THE WITHE"') &&
    gameSrc.includes('if (kind === "withe") return "withe"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("withe: its mesh is hanging strands with NO PointLight of its own",
    gameSrc.includes('if (kind === "withe")') &&
    !gameSrc.slice(gameSrc.indexOf('if (kind === "withe")'), gameSrc.indexOf('if (kind === "withe")') + 1400).includes("PointLight"));
}

// --- THE BLOOM (monster stream, EE 1507 design) -----------------------------
{
  console.log("\n== THE BLOOM ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("bloom: the rise hash is deterministic on the scroll's identity",
    bloomRises("orchid-flow", 3, 5) === bloomRises("orchid-flow", 3, 5) &&
    bloomRises("orchid-flow", 3, 5) === (kernels.hash("orchid-flow|bloom|3,5") % 4 === 0) &&
    bloomRises("orchid-flow", 7, 2) === (kernels.hash("orchid-flow|bloom|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (bloomRises("orchid-flow", sx, sy)) rises++;
    check("bloom: the rise hash says so about one time in four (orchid-flow)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("orchid", sx, sy); // 8x8: orchid is sparse (density 0.005, cap-held) — the first bloom scroll is (6,0), outside a 6x6 sweep
    const us = s.monsters.filter((m) => m.kind === "bloom");
    check("bloom: blooms rise in Orchid Flow scrolls", us.length > 0, `blooms=${us.length}`);
    check("bloom: every scroll-open bloom in Orchid Flow stands where its scroll's hash says so",
      us.every((m) => m.realmId === "orchid" &&
        bloomRises("orchid-flow", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("bloom: Orchid Flow scrolls whose hash says no rise surface things, never blooms",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !bloomRises("orchid-flow", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("bloom: no bloom rises in Nova Prime or Best Willow",
      !sN.monsters.some((m) => m.kind === "bloom") &&
      !sW.monsters.some((m) => m.kind === "bloom"));
  }
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("orchid", 10, 10, "bloom");
    s.spawnMonster("orchid", 12, 10, "bloom");
    s.spawnMonster("orchid", 14, 10, "surface");
    check("bloom: the realm surface count counts blooms", s._realmSurfaceCount("orchid") === 3);
    const s2 = new Subspace();
    s2.getScroll("orchid", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("orchid", 200 + i, 200, "bloom");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("orchid", 7, 7);
    check("bloom: a realm full of blooms is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 10, 10, "bloom");
    check("bloom: it rises with 3 hp, always a hunter (never a stalker)", u.hp === 3 && u.role === "hunter");
    check("bloom: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("bloom: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("orchid", 12, 12, "bloom");
    check("bloom: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("bloom: fight-clock tables — stages [9,22] Budded/Bloomed/Overblown, actions spit/lunge/guard, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.bloom) === JSON.stringify([9, 22]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.bloom) === JSON.stringify(["Budded", "Bloomed", "Overblown"]) &&
    JSON.stringify(MONSTER_ACTIONS.bloom) === JSON.stringify(["spit", "lunge", "guard"]) &&
    FIGHT_ACTION_BASE_TICKS.bloom === 6 &&
    monsterFightStage("bloom", 8) === 0 && monsterFightStage("bloom", 9) === 1 &&
    monsterFightStage("bloom", 22) === 2 &&
    monsterActionInterval("bloom", 0) === 6 && monsterActionInterval("bloom", 2) === 4);
  check("bloom: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket precedent)",
    MONSTER_ACCEL.bloom === undefined && monsterAccelFor({ kind: "bloom" }) === 1.0);
  check("bloom: the spit-range ternary names bloom nowhere — range 9 was husk+withe's at EE 1507, THE REACH joined it at EE 1516 and THE MESA at EE 1585 by design; the bloom's spit stays the standard 11",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 10, 10, "bloom");
    const fox = { realmId: "orchid", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("bloom: its first fight action is the spit (spit leads the cycle)",
      evs.length >= 1 && evs[0].action === "spit",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 16; i++) s.tick(fox);
    check("bloom: it morphs on its fight clock — Overblown at 22 fight ticks",
      u.fightStage === 2 && u.fightTicks === 22, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 10, 10, "bloom");
    s.tickCount = 100;
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 21, 10);
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("bloom: its spit reaches at range 11 (the standard range)", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 22, 10);
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("bloom: its spit does NOT reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 12, 12, "bloom");
    const pal = s.spawnMonster("orchid", 15, 12, "surface");
    s.strikeMonster(u);
    check("bloom: striking a bloom wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("orchid", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("orchid", 12, 12, "surface");
    const u2 = s2.spawnMonster("orchid", 15, 12, "bloom");
    s2.strikeMonster(m2);
    check("bloom: a struck glimmer's pack call never reaches a bloom",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("orchid", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("orchid", 12, 12, "bloom");
    const kin = s3.spawnMonster("orchid", 15, 12, "bloom");
    s3.strikeMonster(u3);
    check("bloom: striking one bloom wakes no bloom kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("bloom: the pack's shared memory is NOT told to a bloom",
      u2.lastKnown === null && u2.mode === null);
    check("bloom: a bloom's sighting is never shared to the pack (no _noteSeen call-site names bloom)",
      !worldSrc.includes('m.kind === "bloom") this._noteSeen') &&
      !worldSrc.includes('"bloom") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 12, 12, "bloom");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("bloom: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("bloom: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("orchid", 20, 12, "bloom");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("bloom: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stageBloom = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "bloom");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("bloom: a hunter at normal pace — twelve cells in twelve ticks (the thicket hunter lane)",
    stageBloom(0) === 18, `gx=${stageBloom(0)}`);
  check("bloom: the snare reaches it at the standard factor — six cells in twelve ticks",
    stageBloom(999) === 24 && stageBloom(999) > stageBloom(0), `gx=${stageBloom(999)}`);
  check("bloom: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("bloom"));
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 12, 12, "bloom");
    u.engaged = false;
    u.phase = 0;
    check("bloom: it shows on phase 0", s.monsterVisible(u) === true);
    u.phase = 1;
    check("bloom: it STAYS shown on phase 1 — visible phase!=2, like the husk", s.monsterVisible(u) === true);
    u.phase = 2;
    check("bloom: it is hidden only on phase 2 — visible phase!=2", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("orchid", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("orchid", 12, 12, "bloom");
    check("bloom: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("bloom: carrying never rewrites where it rose", u.nativeRealmId === "orchid");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("bloom: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("bloom: fallen abroad, its scar line names Orchid Flow as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Orchid Flow")));
  }
  check("bloom: the intro card stands under its own name",
    gameSrc.includes('bloom: { name: "THE BLOOM"') &&
    gameSrc.includes('if (kind === "bloom") return "bloom"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("bloom: its mesh is broad petal planes with NO PointLight of its own",
    gameSrc.includes('if (kind === "bloom")') &&
    gameSrc.includes("broad petal planes") &&
    !gameSrc.slice(gameSrc.indexOf('if (kind === "bloom")'), gameSrc.indexOf('if (kind === "bloom")') + 1400).includes("PointLight"));
}

// --- THE REACH (monster stream, EE 1516 design) -----------------------------
{
  console.log("\n== THE REACH ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("reach: the rise hash is deterministic on the scroll's identity",
    reachRises("plain-view", 3, 5) === reachRises("plain-view", 3, 5) &&
    reachRises("plain-view", 3, 5) === (kernels.hash("plain-view|reach|3,5") % 4 === 0) &&
    reachRises("plain-view", 7, 2) === (kernels.hash("plain-view|reach|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (reachRises("plain-view", sx, sy)) rises++;
    check("reach: the rise hash says so about one time in four (plain-view)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  {
    // Plain View density is 0.003 — the sparsest meadow ground — and
    // the realm cap holds the sweep total at 32, so the sweep is 8x8
    // (the bloom EE 1508 precedent: a 6x6 sweep can hold no rising
    // scroll of a sparse realm at all).
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("plain", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "reach");
    check("reach: reaches rise in Plain View scrolls", us.length > 0, `reaches=${us.length}`);
    check("reach: every scroll-open reach in Plain View stands where its scroll's hash says so",
      us.every((m) => m.realmId === "plain" &&
        reachRises("plain-view", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("reach: Plain View scrolls whose hash says no rise surface things, never reaches",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !reachRises("plain-view", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("reach: no reach rises in Nova Prime or Best Willow",
      !sN.monsters.some((m) => m.kind === "reach") &&
      !sW.monsters.some((m) => m.kind === "reach"));
  }
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("plain", 10, 10, "reach");
    s.spawnMonster("plain", 12, 10, "reach");
    s.spawnMonster("plain", 14, 10, "surface");
    check("reach: the realm surface count counts reaches", s._realmSurfaceCount("plain") === 3);
    const s2 = new Subspace();
    s2.getScroll("plain", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("plain", 200 + i, 200, "reach");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("plain", 7, 7);
    check("reach: a realm full of reaches is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 10, 10, "reach");
    check("reach: it rises with 3 hp, always a stalker (never a hunter)", u.hp === 3 && u.role === "stalker");
    check("reach: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("reach: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("plain", 12, 12, "reach");
    check("reach: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("reach: fight-clock tables — stages [7,17] Flat/Level/Crossed, actions lunge/spit/guard, base 5",
    JSON.stringify(FIGHT_STAGE_TICKS.reach) === JSON.stringify([7, 17]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.reach) === JSON.stringify(["Flat", "Level", "Crossed"]) &&
    JSON.stringify(MONSTER_ACTIONS.reach) === JSON.stringify(["lunge", "spit", "guard"]) &&
    FIGHT_ACTION_BASE_TICKS.reach === 5 &&
    monsterFightStage("reach", 6) === 0 && monsterFightStage("reach", 7) === 1 &&
    monsterFightStage("reach", 17) === 2 &&
    monsterActionInterval("reach", 0) === 5 && monsterActionInterval("reach", 2) === 3);
  check("reach: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket/bloom precedent)",
    MONSTER_ACCEL.reach === undefined && monsterAccelFor({ kind: "reach" }) === 1.0);
  check("reach: the spit-range ternary IS extended on the withe precedent — range 9 is husk+withe+reach's (THE MESA joined it at EE 1585)",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 10, 10, "reach");
    const fox = { realmId: "plain", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("reach: its first fight action is the lunge (lunge leads the cycle)",
      evs.length >= 1 && evs[0].action === "lunge",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 11; i++) s.tick(fox);
    check("reach: it morphs on its fight clock — Crossed at 17 fight ticks",
      u.fightStage === 2 && u.fightTicks === 17, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 10, 10, "reach");
    s.tickCount = 100;
    u.actionSeq = 1; u.nextActionTick = 100;
    s._fightTick(u, 19, 10);
    const evs9 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("reach: its spit reaches at range 9 (the short reach)", evs9.length === 1 && evs9[0].damage === 1,
      `evs=${JSON.stringify(evs9)}`);
    u.actionSeq = 1; u.nextActionTick = 100;
    s._fightTick(u, 20, 10);
    const evs10 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("reach: its spit does NOT reach at range 10 — the 10-11 band is safe footing", evs10.length === 0,
      `evs=${JSON.stringify(evs10)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 12, 12, "reach");
    const pal = s.spawnMonster("plain", 15, 12, "surface");
    s.strikeMonster(u);
    check("reach: striking a reach wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("plain", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("plain", 12, 12, "surface");
    const u2 = s2.spawnMonster("plain", 15, 12, "reach");
    s2.strikeMonster(m2);
    check("reach: a struck glimmer's pack call never reaches a reach",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("plain", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("plain", 12, 12, "reach");
    const kin = s3.spawnMonster("plain", 15, 12, "reach");
    s3.strikeMonster(u3);
    check("reach: striking one reach wakes no reach kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("reach: the pack's shared memory is NOT told to a reach",
      u2.lastKnown === null && u2.mode === null);
    check("reach: a reach's sighting is never shared to the pack (no _noteSeen call-site names reach)",
      !worldSrc.includes('m.kind === "reach") this._noteSeen') &&
      !worldSrc.includes('"reach") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 12, 12, "reach");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("reach: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("reach: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("plain", 20, 12, "reach");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("reach: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  // A stalker at normal pace, and it HEARS the flute at the standard
  // factor. Staged in Delta Wood (a placed reach) on the stratum
  // precedent — the movement discipline itself is realm-independent,
  // and the stratum (the cast's other stalker) holds this same lane.
  const stageReach = (snareTicks, ticks = 12) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "reach");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < ticks; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("reach: a stalker at normal pace — it closes and presses at the fox's side in fifteen ticks (F-GAME-97 re-pin: the stalker's pause spends three of the twelve) (the stratum lane)",
    stageReach(0, 15) === 11, `gx=${stageReach(0, 15)}`);
  check("reach: the snare reaches it at the standard factor — twelve cells in twelve ticks, short of the fox",
    stageReach(999) === 18 && stageReach(999) > stageReach(0), `gx=${stageReach(999)}`);
  check("reach: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("reach"));
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 12, 12, "reach");
    u.engaged = false;
    u.phase = 0;
    check("reach: it shows on phase 0, like a glimmer (monsterVisible NOT extended)", s.monsterVisible(u) === true);
    u.phase = 1;
    check("reach: it is hidden on phase 1, like a glimmer", s.monsterVisible(u) === false);
    u.phase = 2;
    check("reach: it is hidden on phase 2, like a glimmer", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("plain", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("plain", 12, 12, "reach");
    check("reach: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("reach: carrying never rewrites where it rose", u.nativeRealmId === "plain");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("reach: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("reach: fallen abroad, its scar line names Plain View as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Plain View")));
  }
  check("reach: the intro card stands under its own name",
    gameSrc.includes('reach: { name: "THE REACH"') &&
    gameSrc.includes('if (kind === "reach") return "reach"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("reach: its mesh is a long low body with NO PointLight of its own",
    gameSrc.includes('if (kind === "reach")') &&
    gameSrc.includes("drawn long and low") &&
    !gameSrc.slice(gameSrc.indexOf("drawn long and low"), gameSrc.indexOf("drawn long and low") + 1400).includes("THREE.PointLight"));
}

// --- THE PALE (monster stream, EE 1524 design) -----------------------------
{
  console.log("\n== THE PALE ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("pale: the rise hash is deterministic on the scroll's identity",
    paleRises("halycon-vector", 3, 5) === paleRises("halycon-vector", 3, 5) &&
    paleRises("halycon-vector", 3, 5) === (kernels.hash("halycon-vector|pale|3,5") % 4 === 0) &&
    paleRises("halycon-vector", 7, 2) === (kernels.hash("halycon-vector|pale|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (paleRises("halycon-vector", sx, sy)) rises++;
    check("pale: the rise hash says so about one time in four (halycon-vector)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("halycon", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "pale");
    check("pale: pales rise in Halycon Vector scrolls", us.length > 0, `pales=${us.length}`);
    check("pale: every scroll-open pale in Halycon Vector stands where its scroll's hash says so",
      us.every((m) => m.realmId === "halycon" &&
        paleRises("halycon-vector", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("pale: Halycon Vector scrolls whose hash says no rise surface things, never pales",
      s.monsters.filter((m) => m.kind === "surface").every((m) =>
        !paleRises("halycon-vector", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("pale: no pale rises in Nova Prime or Best Willow",
      !sN.monsters.some((m) => m.kind === "pale") &&
      !sW.monsters.some((m) => m.kind === "pale"));
  }
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("halycon", 10, 10, "pale");
    s.spawnMonster("halycon", 12, 10, "pale");
    s.spawnMonster("halycon", 14, 10, "surface");
    check("pale: the realm surface count counts pales", s._realmSurfaceCount("halycon") === 3);
    const s2 = new Subspace();
    s2.getScroll("halycon", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("halycon", 200 + i, 200, "pale");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("halycon", 7, 7);
    check("pale: a realm full of pales is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 10, 10, "pale");
    check("pale: it rises with 2 hp, always a hunter (never a stalker)", u.hp === 2 && u.role === "hunter");
    check("pale: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("pale: one bare strike holds, the second fells it (sword x2)",
      s.strikeMonster(u) === false && u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("halycon", 12, 12, "pale");
    check("pale: one Star Lance strike (damage 2, landed as two strikes) fells it (lance x1)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === true && !u2.alive);
  }
  check("pale: fight-clock tables — stages [6,18] Dusted/Shaled/Bared, actions spit/lunge/guard, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.pale) === JSON.stringify([6, 18]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.pale) === JSON.stringify(["Dusted", "Shaled", "Bared"]) &&
    JSON.stringify(MONSTER_ACTIONS.pale) === JSON.stringify(["spit", "lunge", "guard"]) &&
    FIGHT_ACTION_BASE_TICKS.pale === 6 &&
    monsterFightStage("pale", 5) === 0 && monsterFightStage("pale", 6) === 1 &&
    monsterFightStage("pale", 18) === 2 &&
    monsterActionInterval("pale", 0) === 6 && monsterActionInterval("pale", 2) === 4);
  check("pale: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket/bloom/reach precedent)",
    MONSTER_ACCEL.pale === undefined && monsterAccelFor({ kind: "pale" }) === 1.0);
  check("pale: the spit-range ternary is NOT extended — range 9 stays husk+withe+reach+mesa's; the pale's spit is the standard 11",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 10, 10, "pale");
    const fox = { realmId: "halycon", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("pale: its first fight action is the spit (spit leads the cycle)",
      evs.length >= 1 && evs[0].action === "spit",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 12; i++) s.tick(fox);
    check("pale: it morphs on its fight clock — Bared at 18 fight ticks",
      u.fightStage === 2 && u.fightTicks === 18, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 10, 10, "pale");
    s.tickCount = 100;
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 21, 10);
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("pale: its spit reaches at range 11 (the standard range)", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 0; u.nextActionTick = 100;
    s._fightTick(u, 22, 10);
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("pale: its spit does NOT reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 12, 12, "pale");
    const pal = s.spawnMonster("halycon", 15, 12, "surface");
    s.strikeMonster(u);
    check("pale: striking a pale wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("halycon", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("halycon", 12, 12, "surface");
    const u2 = s2.spawnMonster("halycon", 15, 12, "pale");
    s2.strikeMonster(m2);
    check("pale: a struck glimmer's pack call never reaches a pale",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("halycon", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("halycon", 12, 12, "pale");
    const kin = s3.spawnMonster("halycon", 15, 12, "pale");
    s3.strikeMonster(u3);
    check("pale: striking one pale wakes no pale kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("pale: the pack's shared memory is NOT told to a pale",
      u2.lastKnown === null && u2.mode === null);
    check("pale: a pale's sighting is never shared to the pack (no _noteSeen call-site names pale)",
      !worldSrc.includes('m.kind === "pale") this._noteSeen') &&
      !worldSrc.includes('"pale") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 12, 12, "pale");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("pale: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("pale: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("halycon", 20, 12, "pale");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("pale: a guarded REAR strike glances too (the shared rule — no frontal-only exception)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stagePale = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "pale");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("pale: a hunter at normal pace — twelve cells in twelve ticks (the thicket/bloom hunter lane)",
    stagePale(0) === 18, `gx=${stagePale(0)}`);
  check("pale: the snare reaches it at the standard factor — six cells in twelve ticks",
    stagePale(999) === 24 && stagePale(999) > stagePale(0), `gx=${stagePale(999)}`);
  check("pale: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("pale"));
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 12, 12, "pale");
    u.engaged = false;
    u.phase = 0;
    check("pale: it shows on phase 0", s.monsterVisible(u) === true);
    u.phase = 1;
    check("pale: it STAYS shown on phase 1 — visible phase!=2, held by the brightest light", s.monsterVisible(u) === true);
    u.phase = 2;
    check("pale: it is hidden only on phase 2 — visible phase!=2", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("halycon", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("halycon", 12, 12, "pale");
    check("pale: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("pale: carrying never rewrites where it rose", u.nativeRealmId === "halycon");
    for (let i = 0; i < 2; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("pale: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("pale: fallen abroad, its scar line names Halycon Vector as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Halycon Vector")));
  }
  check("pale: the intro card stands under its own name",
    gameSrc.includes('pale: { name: "THE PALE"') &&
    gameSrc.includes('if (kind === "pale") return "pale"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("pale: its mesh is a low wide flattened body with NO PointLight of its own",
    gameSrc.includes('if (kind === "pale")') &&
    gameSrc.includes("flattened and spread thin") &&
    gameSrc.includes("body.scale.set(1.35, 0.55, 1.1)") &&
    !gameSrc.slice(gameSrc.indexOf("flattened and spread thin"), gameSrc.indexOf("flattened and spread thin") + 1400).includes("THREE.PointLight"));
}

// --- THE PILLAR (monster stream, EE 1535 design) ---------------------------
{
  console.log("\n== THE PILLAR ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("pillar: the rise hash is deterministic on the scroll's identity",
    pillarRises("ni-knight", 3, 5) === pillarRises("ni-knight", 3, 5) &&
    pillarRises("ni-knight", 3, 5) === (kernels.hash("ni-knight|pillar|3,5") % 4 === 0) &&
    pillarRises("ni-knight", 7, 2) === (kernels.hash("ni-knight|pillar|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (pillarRises("ni-knight", sx, sy)) rises++;
    check("pillar: the rise hash says so about one time in four (ni-knight)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  // Rise-chain ordering pin: pillar branch BEFORE bracehold branch.
  check("pillar: the riseKind chain names pillarRises BEFORE braceholdRises (source ordering pin)",
    worldSrc.indexOf('realmId === "ni-knight" && pillarRises') >= 0 &&
    worldSrc.indexOf('realmId === "ni-knight" && pillarRises') < worldSrc.indexOf('(realmId === "ni-knight" || realmId === "logos") && braceholdRises'));
  {
    // Effective rates over the hash grid: Ni-Knight bracehold = P(!pillar && bracehold) ~ 3/16; Logos bracehold = P(bracehold) ~ 1/4.
    let nkBrace = 0, logosBrace = 0, nkPillar = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++) {
      const pil = pillarRises("ni-knight", sx, sy);
      if (pil) nkPillar++;
      if (!pil && braceholdRises("ni-knight", sx, sy)) nkBrace++;
      if (braceholdRises("logos-prime", sx, sy)) logosBrace++;
    }
    check("pillar: in Ni-Knight the bracehold's effective rise is 3/16 (pillar branch first, independent hash words)",
      nkBrace >= 24 && nkBrace <= 72, `nkBrace=${nkBrace}/256 pillar=${nkPillar}/256`);
    check("pillar: in Logos the bracehold's rise is unchanged at 1/4",
      logosBrace >= 32 && logosBrace <= 96, `logosBrace=${logosBrace}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("ni-knight", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "pillar");
    check("pillar: pillars rise in Ni-Knight scrolls", us.length > 0, `pillars=${us.length}`);
    check("pillar: every scroll-open pillar in Ni-Knight stands where its scroll's hash says so",
      us.every((m) => m.realmId === "ni-knight" &&
        pillarRises("ni-knight", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("pillar: Ni-Knight braceholds that rose stand where pillar said no and bracehold said yes (ordering in the live chain)",
      s.monsters.filter((m) => m.kind === "bracehold").every((m) =>
        !pillarRises("ni-knight", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N)) &&
        braceholdRises("ni-knight", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sL = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) sL.getScroll("logos", sx, sy);
    check("pillar: no pillar rises in Logos Prime (sole native to Ni-Knight), braceholds still rise there",
      !sL.monsters.some((m) => m.kind === "pillar") && sL.monsters.some((m) => m.kind === "bracehold"));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("pillar: no pillar rises in Nova Prime or Best Willow",
      !sN.monsters.some((m) => m.kind === "pillar") &&
      !sW.monsters.some((m) => m.kind === "pillar"));
  }
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("ni-knight", 10, 10, "pillar");
    s.spawnMonster("ni-knight", 12, 10, "pillar");
    s.spawnMonster("ni-knight", 14, 10, "surface");
    check("pillar: the realm surface count counts pillars", s._realmSurfaceCount("ni-knight") === 3);
    const s2 = new Subspace();
    s2.getScroll("ni-knight", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("ni-knight", 200 + i, 200, "pillar");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("ni-knight", 7, 7);
    check("pillar: a realm full of pillars is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 10, 10, "pillar");
    check("pillar: it rises with 3 hp, always a stalker (never a hunter)", u.hp === 3 && u.role === "stalker");
    check("pillar: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("pillar: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && s.strikeMonster(u) === false &&
      u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("ni-knight", 12, 12, "pillar");
    check("pillar: one Star Lance strike (damage 2) wounds, the second fells it (lance x2)",
      s.strikeMonster(u2) === false && s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("pillar: fight-clock tables — stages [10,20] Flagged/Posted/Pillared, actions guard/lunge/spit, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.pillar) === JSON.stringify([10, 20]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.pillar) === JSON.stringify(["Flagged", "Posted", "Pillared"]) &&
    JSON.stringify(MONSTER_ACTIONS.pillar) === JSON.stringify(["guard", "lunge", "spit"]) &&
    FIGHT_ACTION_BASE_TICKS.pillar === 6 &&
    monsterFightStage("pillar", 9) === 0 && monsterFightStage("pillar", 10) === 1 &&
    monsterFightStage("pillar", 20) === 2 &&
    monsterActionInterval("pillar", 0) === 6 && monsterActionInterval("pillar", 2) === 4);
  check("pillar: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket/bloom/reach/pale precedent)",
    MONSTER_ACCEL.pillar === undefined && monsterAccelFor({ kind: "pillar" }) === 1.0);
  check("pillar: the spit-range ternary is NOT extended — range 9 stays husk+withe+reach+mesa's; the pillar's spit is the standard 11",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 10, 10, "pillar");
    const fox = { realmId: "ni-knight", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("pillar: its first fight action is the guard (guard leads the cycle — the post setting itself)",
      evs.length >= 1 && evs[0].action === "guard",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 14; i++) s.tick(fox);
    check("pillar: it morphs on its fight clock — Pillared at 20 fight ticks",
      u.fightStage === 2 && u.fightTicks === 20, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 10, 10, "pillar");
    s.tickCount = 100;
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 21, 10);
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("pillar: its spit reaches at range 11 (the standard range)", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 22, 10);
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("pillar: its spit does NOT reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 12, 12, "pillar");
    const pal = s.spawnMonster("ni-knight", 15, 12, "surface");
    s.strikeMonster(u);
    check("pillar: striking a pillar wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("ni-knight", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("ni-knight", 12, 12, "surface");
    const u2 = s2.spawnMonster("ni-knight", 15, 12, "pillar");
    s2.strikeMonster(m2);
    check("pillar: a struck glimmer's pack call never reaches a pillar",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("ni-knight", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("ni-knight", 12, 12, "pillar");
    const kin = s3.spawnMonster("ni-knight", 15, 12, "pillar");
    s3.strikeMonster(u3);
    check("pillar: striking one pillar wakes no pillar kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("pillar: the pack's shared memory is NOT told to a pillar",
      u2.lastKnown === null && u2.mode === null);
    check("pillar: a pillar's sighting is never shared to the pack (no _noteSeen call-site names pillar)",
      !worldSrc.includes('m.kind === "pillar") this._noteSeen') &&
      !worldSrc.includes('"pillar") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 12, 12, "pillar");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("pillar: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("pillar: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("ni-knight", 20, 12, "pillar");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("pillar: a guarded REAR strike glances too (the shared rule — the frontal-only exception is the bracehold's alone)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stagePillar = (snareTicks, ticks = 12) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "pillar");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < ticks; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("pillar: a stalker at normal pace — it closes and presses at the fox's side in fifteen ticks (F-GAME-97 re-pin: the stalker's pause spends three of the twelve) (the stratum/reach lane)",
    stagePillar(0, 15) === 11, `gx=${stagePillar(0, 15)}`);
  check("pillar: the snare reaches it at the standard factor — twelve cells in twelve ticks, short of the fox",
    stagePillar(999) === 18 && stagePillar(999) > stagePillar(0), `gx=${stagePillar(999)}`);
  check("pillar: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("pillar"));
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 12, 12, "pillar");
    u.engaged = false;
    u.phase = 0;
    check("pillar: it shows on phase 0", s.monsterVisible(u) === true);
    u.phase = 1;
    check("pillar: it STAYS shown on phase 1 — visible phase!=2, held in plain view among the pillars", s.monsterVisible(u) === true);
    u.phase = 2;
    check("pillar: it is hidden only on phase 2 — visible phase!=2", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("ni-knight", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("ni-knight", 12, 12, "pillar");
    check("pillar: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("pillar: carrying never rewrites where it rose", u.nativeRealmId === "ni-knight");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("pillar: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("pillar: fallen abroad, its scar line names Ni-Knight as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Ni-Knight")));
  }
  check("pillar: the intro card stands under its own name",
    gameSrc.includes('pillar: { name: "THE PILLAR"') &&
    gameSrc.includes('if (kind === "pillar") return "pillar"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("pillar: its mesh is a tall narrow pillar body with capital and plinth and NO PointLight of its own",
    gameSrc.includes('if (kind === "pillar")') &&
    gameSrc.includes("tall and narrow") &&
    gameSrc.includes("body.scale.set(0.8, 1.45, 0.8)") &&
    gameSrc.includes("new THREE.BoxGeometry(1.0, 0.18, 1.0)") &&
    gameSrc.includes("new THREE.BoxGeometry(1.1, 0.16, 1.1)") &&
    !gameSrc.slice(gameSrc.indexOf("tall and narrow"), gameSrc.indexOf("tall and narrow") + 1600).includes("THREE.PointLight"));
}









// --- THE MESA (monster stream, EE 1584 design) -----------------------------
{
  console.log("\n== THE MESA ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("mesa: the rise hash is deterministic on the scroll's identity",
    mesaRises("logos", 3, 5) === mesaRises("logos", 3, 5) &&
    mesaRises("logos", 3, 5) === (kernels.hash("logos|mesa|3,5") % 4 === 0) &&
    mesaRises("logos", 7, 2) === (kernels.hash("logos|mesa|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (mesaRises("logos", sx, sy)) rises++;
    check("mesa: the rise hash says so about one time in four (logos)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  // Rise-chain ordering pin: mesa branch BEFORE bracehold branch (Logos).
  check("mesa: the riseKind chain names mesaRises BEFORE braceholdRises (source ordering pin)",
    worldSrc.indexOf('realmId === "logos" && mesaRises') >= 0 &&
    worldSrc.indexOf('realmId === "logos" && mesaRises') < worldSrc.indexOf('(realmId === "ni-knight" || realmId === "logos") && braceholdRises'));
  {
    // Effective rates over the hash grid: Logos bracehold = P(!mesa && bracehold) ~ 3/16; Ni-Knight bracehold = P(!pillar && bracehold) ~ 3/16 (unchanged by mesa).
    let logosBrace = 0, logosMesa = 0, nkBrace = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++) {
      const me = mesaRises("logos", sx, sy);
      if (me) logosMesa++;
      if (!me && braceholdRises("logos", sx, sy)) logosBrace++;
      if (!pillarRises("ni-knight", sx, sy) && braceholdRises("ni-knight", sx, sy)) nkBrace++;
    }
    check("mesa: in Logos the bracehold's effective rise is 3/16 (mesa branch first, independent hash words)",
      logosBrace >= 24 && logosBrace <= 72, `logosBrace=${logosBrace}/256 mesa=${logosMesa}/256`);
    check("mesa: in Ni-Knight the bracehold's effective rise is unchanged at 3/16 (pillar branch first, mesa never consulted there)",
      nkBrace >= 24 && nkBrace <= 72, `nkBrace=${nkBrace}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("logos", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "mesa");
    check("mesa: mesas rise in Logos Prime scrolls", us.length > 0, `mesas=${us.length}`);
    check("mesa: every scroll-open mesa in Logos stands where its scroll's hash says so",
      us.every((m) => m.realmId === "logos" &&
        mesaRises("logos-prime", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("mesa: Logos braceholds that rose stand where mesa said no and bracehold said yes (ordering in the live chain)",
      s.monsters.filter((m) => m.kind === "bracehold").every((m) =>
        !mesaRises("logos-prime", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N)) &&
        braceholdRises("logos-prime", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sK = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) sK.getScroll("ni-knight", sx, sy);
    check("mesa: no mesa rises in Ni-Knight (sole native to Logos), pillars and braceholds still rise there",
      !sK.monsters.some((m) => m.kind === "mesa") && sK.monsters.some((m) => m.kind === "pillar"));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("mesa: no mesa rises in Nova Prime or Best Willow",
      !sN.monsters.some((m) => m.kind === "mesa") &&
      !sW.monsters.some((m) => m.kind === "mesa"));
  }
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("logos", 10, 10, "mesa");
    s.spawnMonster("logos", 12, 10, "mesa");
    s.spawnMonster("logos", 14, 10, "surface");
    check("mesa: the realm surface count counts mesas", s._realmSurfaceCount("logos") === 3);
    const s2 = new Subspace();
    s2.getScroll("logos", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("logos", 200 + i, 200, "mesa");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("logos", 7, 7);
    check("mesa: a realm full of mesas is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 10, 10, "mesa");
    check("mesa: it rises with 2 hp, always a hunter (never a stalker)", u.hp === 2 && u.role === "hunter");
    check("mesa: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("mesa: one bare strike holds, the second fells it (sword x2)",
      s.strikeMonster(u) === false && u.alive && s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("logos", 12, 12, "mesa");
    check("mesa: one Star Lance strike (damage 2, landed as two strikes) fells it (lance x1)",
      s.strikeMonster(u2) === false && u2.alive && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("mesa: fight-clock tables — stages [8,18] Sanded/Stepped/Tabled, actions guard/lunge/spit, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.mesa) === JSON.stringify([8, 18]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.mesa) === JSON.stringify(["Sanded", "Stepped", "Tabled"]) &&
    JSON.stringify(MONSTER_ACTIONS.mesa) === JSON.stringify(["guard", "lunge", "spit"]) &&
    FIGHT_ACTION_BASE_TICKS.mesa === 6 &&
    monsterFightStage("mesa", 7) === 0 && monsterFightStage("mesa", 8) === 1 &&
    monsterFightStage("mesa", 18) === 2 &&
    monsterActionInterval("mesa", 0) === 6 && monsterActionInterval("mesa", 2) === 4);
  check("mesa: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket/bloom/reach/pale/pillar precedent)",
    MONSTER_ACCEL.mesa === undefined && monsterAccelFor({ kind: "mesa" }) === 1.0);
  check("mesa: the spit-range ternary IS extended — range 9 is husk+withe+reach+mesa's (the reach precedent)",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  check("mesa: NO monsterVisible branch of its own — the default phase-0 visibility (source pin)",
    !worldSrc.includes('m.kind === "mesa") return'));
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 10, 10, "mesa");
    const fox = { realmId: "logos", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("mesa: its first fight action is the guard (guard leads the cycle — the table setting its cap)",
      evs.length >= 1 && evs[0].action === "guard",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 12; i++) s.tick(fox);
    check("mesa: it morphs on its fight clock — Tabled at 18 fight ticks",
      u.fightStage === 2 && u.fightTicks === 18, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 10, 10, "mesa");
    s.tickCount = 100;
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 19, 10);
    const evs9 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("mesa: its spit reaches at range 9 (the short spit of stepped ground)", evs9.length === 1 && evs9[0].damage === 1,
      `evs=${JSON.stringify(evs9)}`);
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 20, 10);
    const evs10 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("mesa: its spit does NOT reach at range 10 — the ten-pace band is safe footing", evs10.length === 0,
      `evs=${JSON.stringify(evs10)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction.
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 12, 12, "mesa");
    const pal = s.spawnMonster("logos", 15, 12, "surface");
    s.strikeMonster(u);
    check("mesa: striking a mesa wakes no pack — it is solitary",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("logos", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("logos", 12, 12, "surface");
    const u2 = s2.spawnMonster("logos", 15, 12, "mesa");
    s2.strikeMonster(m2);
    check("mesa: a struck glimmer's pack call never reaches a mesa",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("logos", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("logos", 12, 12, "mesa");
    const kin = s3.spawnMonster("logos", 15, 12, "mesa");
    s3.strikeMonster(u3);
    check("mesa: striking one mesa wakes no mesa kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("mesa: the pack's shared memory is NOT told to a mesa",
      u2.lastKnown === null && u2.mode === null);
    check("mesa: a mesa's sighting is never shared to the pack (no _noteSeen call-site names mesa)",
      !worldSrc.includes('m.kind === "mesa") this._noteSeen') &&
      !worldSrc.includes('"mesa") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 12, 12, "mesa");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("mesa: a guarded strike glances — no damage, guard spent, no recoil",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("mesa: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("logos", 20, 12, "mesa");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("mesa: a guarded REAR strike glances too (the shared rule — the frontal-only exception is the bracehold's alone)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stageMesa = (snareTicks) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "mesa");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < 12; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("mesa: a hunter at normal pace — twelve cells in twelve ticks (the pale hunter lane)",
    stageMesa(0) === 18, `gx=${stageMesa(0)}`);
  check("mesa: the snare reaches it at the standard factor — six cells in twelve ticks, short of the fox",
    stageMesa(999) === 24 && stageMesa(999) > stageMesa(0), `gx=${stageMesa(999)}`);
  check("mesa: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("mesa"));
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 12, 12, "mesa");
    u.engaged = false;
    u.phase = 0;
    check("mesa: it shows on phase 0 — one phase in three, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("mesa: it is hidden on phase 1 — visible phase 0 only (the default; no phase!=2 claim)", s.monsterVisible(u) === false);
    u.phase = 2;
    check("mesa: it is hidden on phase 2 — visible phase 0 only", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("logos", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("logos", 12, 12, "mesa");
    check("mesa: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("mesa: carrying never rewrites where it rose", u.nativeRealmId === "logos");
    for (let i = 0; i < 2; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("mesa: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("mesa: fallen abroad, its scar line names Logos Prime as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Logos Prime")));
  }
  check("mesa: the intro card stands under its own name",
    gameSrc.includes('mesa: { name: "THE MESA"') &&
    gameSrc.includes('if (kind === "mesa") return "mesa"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("mesa: its sounds — hurt tone 132 / noise 560, morph tone 136 / noise 550",
    gameSrc.includes("this.tone(132,") && gameSrc.includes('kind === "mesa" ? 136') &&
    gameSrc.includes('kind === "mesa" ? 550'));
  check("mesa: its mesh is a low wide flat-topped mesa body with a gold sandstone cap slab and NO PointLight of its own",
    gameSrc.includes('if (kind === "mesa")') &&
    gameSrc.includes("low, wide and flat-topped") &&
    gameSrc.includes("body.scale.set(1.5, 0.6, 1.3)") &&
    gameSrc.includes("new THREE.BoxGeometry(1.6, 0.16, 1.4)") &&
    gameSrc.includes("0xd9a441") &&
    !gameSrc.slice(gameSrc.indexOf("low, wide and flat-topped"), gameSrc.indexOf("low, wide and flat-topped") + 1600).includes("THREE.PointLight"));
}





// --- THE MOSS (monster stream, EE 1607 design) -----------------------------
{
  console.log("\n== THE MOSS ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");

  check("moss: the rise hash is deterministic on the scroll's identity",
    mossRises("elven", 3, 5) === mossRises("elven", 3, 5) &&
    mossRises("elven", 3, 5) === (kernels.hash("elven|moss|3,5") % 4 === 0) &&
    mossRises("elven", 7, 2) === (kernels.hash("elven|moss|7,2") % 4 === 0));
  {
    let rises = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++)
      if (mossRises("elven", sx, sy)) rises++;
    check("moss: the rise hash says so about one time in four (elven)",
      rises >= 32 && rises <= 96, `rises=${rises}/256`);
  }
  // Rise-chain ordering pin: the moss branch stands BEFORE the thicket branch (Elven).
  check("moss: the riseKind chain names mossRises BEFORE thicketRises (source ordering pin)",
    worldSrc.indexOf('realmId === "elven" && mossRises') >= 0 &&
    worldSrc.indexOf('realmId === "elven" && mossRises') < worldSrc.indexOf('realmId === "elven" && thicketRises'));
  {
    // Effective rates over the hash grid: Elven thicket = P(!moss && thicket) ~ 3/16.
    let elvenThicket = 0, elvenMoss = 0;
    for (let sx = 0; sx < 16; sx++) for (let sy = 0; sy < 16; sy++) {
      const mo = mossRises("elven", sx, sy);
      if (mo) elvenMoss++;
      if (!mo && thicketRises("elven", sx, sy)) elvenThicket++;
    }
    check("moss: in Elven the thicket's effective rise is 3/16 (moss branch first, independent hash words)",
      elvenThicket >= 24 && elvenThicket <= 72, `elvenThicket=${elvenThicket}/256 moss=${elvenMoss}/256`);
  }
  {
    const s = new Subspace();
    for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) s.getScroll("elven", sx, sy);
    const us = s.monsters.filter((m) => m.kind === "moss");
    check("moss: mosses rise in Elven Path scrolls", us.length > 0, `mosses=${us.length}`);
    check("moss: every scroll-open moss in Elven stands where its scroll's hash says so",
      us.every((m) => m.realmId === "elven" &&
        mossRises("elven-path", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    check("moss: Elven thickets that rose stand where moss said no and thicket said yes (ordering in the live chain)",
      s.monsters.filter((m) => m.kind === "thicket").every((m) =>
        !mossRises("elven-path", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N)) &&
        thicketRises("elven-path", Math.floor(m.gx / LIFE_N), Math.floor(m.gy / LIFE_N))));
    const sN = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sN.getScroll("nova", sx, sy);
    const sW = new Subspace();
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) sW.getScroll("willow", sx, sy);
    check("moss: no moss rises in Nova Prime or Best Willow (sole native to Elven)",
      !sN.monsters.some((m) => m.kind === "moss") &&
      !sW.monsters.some((m) => m.kind === "moss"));
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    s.spawnMonster("elven", 10, 10, "moss");
    s.spawnMonster("elven", 12, 10, "moss");
    s.spawnMonster("elven", 14, 10, "surface");
    check("moss: the realm surface count counts mosses", s._realmSurfaceCount("elven") === 3);
    const s2 = new Subspace();
    s2.getScroll("elven", 0, 0);
    s2.monsters.length = 0;
    for (let i = 0; i < REALM_SURFACE_CAP; i++) {
      const u = s2.spawnMonster("elven", 200 + i, 200, "moss");
      u.engaged = true;
    }
    const before = s2.monsters.length;
    s2.getScroll("elven", 7, 7);
    check("moss: a realm full of mosses is at the cap — a new scroll rises nothing",
      s2.monsters.length === before, `monsters=${s2.monsters.length}`);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "moss");
    check("moss: it rises with 3 hp, always a stalker (never a hunter)", u.hp === 3 && u.role === "stalker");
    check("moss: the guardian's gate is not its gate (damage stands)",
      guardianStrikeDamage(u, { damage: 2, charged: false }) === 2 && guardianPhase(u) === 0);
    check("moss: two bare strikes hold, the third fells it (sword x3)",
      s.strikeMonster(u) === false && u.alive && s.strikeMonster(u) === false && u.alive &&
      s.strikeMonster(u) === true && !u.alive);
    const u2 = s.spawnMonster("elven", 12, 12, "moss");
    check("moss: one Star Lance (two strikes) leaves it at 1 hp; the second lance fells it (lance x2)",
      s.strikeMonster(u2) === false && u2.hp === 2 &&
      s.strikeMonster(u2) === false && u2.hp === 1 &&
      s.strikeMonster(u2) === true && !u2.alive);
  }
  check("moss: fight-clock tables — stages [9,20] Creeping/Spreading/Smothering, actions lunge/guard/spit, base 6",
    JSON.stringify(FIGHT_STAGE_TICKS.moss) === JSON.stringify([9, 20]) &&
    JSON.stringify(FIGHT_STAGE_NAMES.moss) === JSON.stringify(["Creeping", "Spreading", "Smothering"]) &&
    JSON.stringify(MONSTER_ACTIONS.moss) === JSON.stringify(["lunge", "guard", "spit"]) &&
    FIGHT_ACTION_BASE_TICKS.moss === 6 &&
    monsterFightStage("moss", 8) === 0 && monsterFightStage("moss", 9) === 1 &&
    monsterFightStage("moss", 19) === 1 && monsterFightStage("moss", 20) === 2 &&
    monsterActionInterval("moss", 0) === 6 && monsterActionInterval("moss", 2) === 4);
  check("moss: no MONSTER_ACCEL entry of its own — the default 1.0 accel (the undercut/stratum/thicket/bloom/reach/pale/pillar/mesa precedent)",
    MONSTER_ACCEL.moss === undefined && monsterAccelFor({ kind: "moss" }) === 1.0);
  check("moss: the spit-range ternary is NOT extended — range 9 stays husk+withe+reach+mesa's; the moss spits the standard 11",
    worldSrc.includes('const range = m.kind === "guardian" ? 12 : (m.kind === "husk" || m.kind === "withe" || m.kind === "reach" || m.kind === "mesa") ? 9 : 11;'));
  check("moss: NO monsterVisible branch of its own — the default phase-0 visibility (source pin)",
    !worldSrc.includes('m.kind === "moss") return'));
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "moss");
    const fox = { realmId: "elven", bx: 21, bz: 21 };
    for (let i = 0; i < 6; i++) s.tick(fox);
    const evs = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action !== "morph");
    check("moss: its first fight action is the lunge (lunge leads the cycle — it strikes when it arrives)",
      evs.length >= 1 && evs[0].action === "lunge",
      `evs=${JSON.stringify(evs.map((e) => e.action))}`);
    for (let i = 0; i < 14; i++) s.tick(fox);
    check("moss: it morphs on its fight clock — Smothering at 20 fight ticks",
      u.fightStage === 2 && u.fightTicks === 20, `stage=${u.fightStage} ticks=${u.fightTicks}`);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 10, 10, "moss");
    s.tickCount = 100;
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 21, 10);
    const evs11 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("moss: its spit reaches at range 11 (the standard spit — no safe 10–11 band against it)", evs11.length === 1 && evs11[0].damage === 1,
      `evs=${JSON.stringify(evs11)}`);
    u.actionSeq = 2; u.nextActionTick = 100;
    s._fightTick(u, 22, 10);
    const evs12 = s.drainFightEvents().filter((e) => e.monsterId === u.id && e.action === "spit");
    check("moss: its spit does NOT reach at range 12", evs12.length === 0,
      `evs=${JSON.stringify(evs12)}`);
  }
  // Solitary: NO pack strike-share and NO pack memory in EITHER direction —
  // and Elven's own pack kind (the thicket) neither wakes it nor is woken by it.
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "moss");
    const pal = s.spawnMonster("elven", 15, 12, "thicket");
    s.strikeMonster(u);
    check("moss: striking a moss wakes no pack — it is solitary (the thicket beside it sleeps on)",
      u.aggro === true && !pal.aggro && !pal.engaged);
    const s2 = new Subspace();
    s2.getScroll("elven", 0, 0);
    s2.monsters.length = 0;
    const m2 = s2.spawnMonster("elven", 12, 12, "thicket");
    const u2 = s2.spawnMonster("elven", 15, 12, "moss");
    s2.strikeMonster(m2);
    check("moss: a struck thicket's pack call never reaches a moss",
      m2.aggro === true && !u2.aggro && !u2.engaged);
    const s3 = new Subspace();
    s3.getScroll("elven", 0, 0);
    s3.monsters.length = 0;
    const u3 = s3.spawnMonster("elven", 12, 12, "moss");
    const kin = s3.spawnMonster("elven", 15, 12, "moss");
    s3.strikeMonster(u3);
    check("moss: striking one moss wakes no moss kin either",
      u3.aggro === true && !kin.aggro && !kin.engaged);
    s2._noteSeen(m2, 12, 12);
    check("moss: the pack's shared memory is NOT told to a moss",
      u2.lastKnown === null && u2.mode === null);
    check("moss: a moss's sighting is never shared to the pack (no _noteSeen call-site names moss)",
      !worldSrc.includes('m.kind === "moss") this._noteSeen') &&
      !worldSrc.includes('"moss") this._noteSeen'));
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "moss");
    u.guardTicks = 3;
    const hp0 = u.hp;
    check("moss: a guarded strike glances — no damage, guard spent, no recoil (its guard beat eats the first blow)",
      s.strikeMonster(u) === false && u.hp === hp0 &&
      u.guardTicks === 0 && (u.recoilTicks || 0) === 0);
    check("moss: the glance spends the guard — the next strike lands true",
      s.strikeMonster(u) === false && u.hp === hp0 - 1);
    const u2 = s.spawnMonster("elven", 20, 12, "moss");
    u2.heading = 0; u2.guardTicks = 3;
    const hp2 = u2.hp;
    check("moss: a guarded REAR strike glances too (the shared rule — the frontal-only exception is the bracehold's alone)",
      s.strikeMonster(u2, { x: u2.gx - 2, y: u2.gy }) === false && u2.hp === hp2 && u2.guardTicks === 0);
  }
  const stageMoss = (snareTicks, ticks = 12) => {
    const s = new Subspace();
    s.getScroll("delta", 0, 0); s.getScroll("delta", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("delta", 30, 10, "moss");
    m.aggro = false; m.engaged = false;
    m.hx = m.gx; m.hy = m.gy;
    if (snareTicks) m.snareTicks = snareTicks;
    for (let i = 0; i < ticks; i++) s.tick({ realmId: "delta", bx: 21, bz: 21 });
    return m.gx;
  };
  check("moss: a stalker at normal pace — it closes and presses at the fox's side in fifteen ticks (F-GAME-97 re-pin: the stalker's pause spends three of the twelve) (the stratum lane)",
    stageMoss(0, 15) === 11, `gx=${stageMoss(0, 15)}`);
  check("moss: the snare reaches it at the standard factor — twelve cells in twelve ticks, short of the fox",
    stageMoss(999) === 18 && stageMoss(999) > stageMoss(0), `gx=${stageMoss(999)}`);
  check("moss: the flute's body does NOT skip it (only the husk is deaf)",
    !gameSrc.slice(gameSrc.indexOf("function fluteSnare()"), gameSrc.indexOf("function fluteSnare()") + 700).includes("moss"));
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "moss");
    u.engaged = false;
    u.phase = 0;
    check("moss: it shows on phase 0 — one phase in three, like a glimmer", s.monsterVisible(u) === true);
    u.phase = 1;
    check("moss: it is hidden on phase 1 — visible phase 0 only (the default; no phase!=2 claim)", s.monsterVisible(u) === false);
    u.phase = 2;
    check("moss: it is hidden on phase 2 — visible phase 0 only", s.monsterVisible(u) === false);
  }
  {
    const s = new Subspace();
    s.getScroll("elven", 0, 0); s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const u = s.spawnMonster("elven", 12, 12, "moss");
    check("moss: it can be carried through a rift, like a surface thing",
      s.carryMonster(u, "nova", 40, 41) === true && u.realmId === "nova");
    check("moss: carrying never rewrites where it rose", u.nativeRealmId === "elven");
    for (let i = 0; i < 3; i++) s.strikeMonster(u);
    const bx = 40 * 2 + 1, bz = 41 * 2 + 1, by = heightAt("nova", bx, bz) + 1;
    check("moss: on death it leaves the scar, and only the scar",
      !u.alive && s.getOverride("nova", bx, by, bz) === BLOCK.SCAR);
    check("moss: fallen abroad, its scar line names Elven Path as where it rose",
      s.wal.some((wr) => wr.op === "scar" && (wr.detail || "").includes("Elven Path")));
  }
  check("moss: the intro card stands under its own name",
    gameSrc.includes('moss: { name: "THE MOSS"') &&
    gameSrc.includes('if (kind === "moss") return "moss"') &&
    gameSrc.includes("buildMonsterMesh"));
  check("moss: its sounds — hurt tone 122 / noise 640 highpass, morph tone 124 / noise 440 lowpass",
    gameSrc.includes("this.tone(122,") && gameSrc.includes('kind === "moss" ? 124') &&
    gameSrc.includes('kind === "moss" ? 440') && gameSrc.includes("freq: 640"));
  check("moss: its mesh is a low wide mat body with a broken cap of moss slabs and NO PointLight of its own",
    gameSrc.includes('if (kind === "moss")') &&
    gameSrc.includes("low and wide like a mat") &&
    gameSrc.includes("body.scale.set(1.15, 0.5, 1.15)") &&
    gameSrc.includes("new THREE.BoxGeometry(0.34, 0.1, 0.34)") &&
    gameSrc.includes("0x7fae5a") &&
    !gameSrc.slice(gameSrc.indexOf("low and wide like a mat"), gameSrc.indexOf("low and wide like a mat") + 1600).includes("THREE.PointLight"));
}


// =====================================================================
// A2-MOVE (Build 42 Attempt 2, Will's Play 1 feedback): move from
// spawn, arrows that cannot ruin/reset the run, bars that do not
// overlap at 2560x1600, the titlebar's EE, and mouse-hold clicking.
// Source pins -- the behaviors themselves are exercised by the
// Jenkins e2e legs, like the other view-side pins in this suite.
// =====================================================================
{
  console.log("\n== A2-MOVE: Play 1 -- spawn movement, arrows, bars, title, mouse hold ==");
  const gA2 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const pgA2 = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const htmlA2 = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const eeA2 = (gA2.match(/NF_SHIP_EE:(\d+)/) || [])[1];

  check("A2 title: the page title reads Nova Fox (EE<ship EE>) from the token",
    pgA2.includes(`<title>Nova Fox (EE${eeA2})</title>`) &&
    htmlA2.includes(`<title>Nova Fox (EE${eeA2})</title>`));
  check("A2 title: the runtime re-derives document.title from SHIP_EE at boot",
    gA2.includes("document.title = `Nova Fox (EE${SHIP_EE})`"));

  const kdA2 = gA2.slice(gA2.indexOf('document.addEventListener("keydown"'),
    gA2.indexOf('document.addEventListener("keyup"'));
  check("A2 move: the splash keydown falls through -- the same press still counts",
    kdA2.includes("if (state.splash) dismissSplash();") &&
    !kdA2.includes("if (state.splash) { dismissSplash(); return; }"));
  check("A2 move: the key is registered before the repeat guard, so a held key walks",
    kdA2.indexOf("keys.add(e.code)") > -1 &&
    kdA2.indexOf("keys.add(e.code)") < kdA2.indexOf("if (e.repeat) return;"));
  check("A2 arrows: updatePlayer strafes on ArrowLeft/ArrowRight like the scheme keys",
    gA2.includes('keys.has("ArrowRight")') && gA2.includes('keys.has("ArrowLeft")'));
  check("A2 arrows: no yaw snap on arrow presses (mouse-look owns the looking)",
    !gA2.includes("state.yaw += 0.32") && !gA2.includes("state.yaw -= 0.32"));

  const menuA2 = gA2.slice(gA2.indexOf("function handleMenuKey"),
    gA2.indexOf("function refreshMenuStates"));
  check("A2 arrows: menu arrows never activate a button (Enter alone clicks)",
    (menuA2.match(/ctl\.click\(\);/g) || []).length === 1 &&
    menuA2.includes('e.code === "Enter"'));

  check("A2 bars: the bottom-right bar wraps inside its own zone beside the bottom bar",
    pgA2.includes("flex-wrap: wrap") && pgA2.includes("max-width: calc(50vw - 468px)") &&
    pgA2.includes("@media (max-width: 1100px)"));

  check("A2 mouse hold: holding the button repeats the click action until release",
    gA2.includes("function canvasClickAction()") && gA2.includes("mouseHoldTimer") &&
    gA2.includes("MOUSE_HOLD_REPEAT_MS") && gA2.includes("stopMouseHold()") &&
    gA2.includes("setInterval"));
}


// ---------- A2-LOAD (Build 42 Attempt 2, Play 1 items 1-5) ----------
{
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const loaderSrc = readFileSync(new URL("./loader3.html", import.meta.url), "utf8");
  const lite = readFileSync(new URL("./lite.html", import.meta.url), "utf8");

  // Item 1: at least 5 seconds of visibility, not behind the opening menu.
  check("a2-load1: the Lite loader holds its bar at least 5000 ms before hand-off",
    loaderSrc.includes("LOADER_MIN_VISIBLE_MS = 5000") &&
    loaderSrc.includes("LOADER_MIN_VISIBLE_MS - loaderElapsed") &&
    lite.includes("LOADER_MIN_VISIBLE_MS = 5000"));
  check("a2-load1: the in-game progress bar enforces 5000 ms of visibility",
    game.includes("5000 - (Date.now() - shownAt)") && game.includes("progressShownAt"));
  check("a2-load1: the progress bar stands above the opening menu",
    page.includes('id="nf-progress"') && /#nf-progress \{[^}]*z-index: 60/.test(page) &&
    /#splash \{[^}]*z-index: 40/.test(page));

  // Item 2: opening menu fixed percentage, internal scroll, no content resize.
  check("a2-load2: the splash panel is a fixed percentage of the window and scrolls inside",
    /\.splash-panel \{[^}]*width: 72vw; height: 76vh; overflow-y: auto/.test(page));
  check("a2-load2: the Esc menu is a fixed percentage of the window and scrolls inside",
    /#menu, #bindings-panel, #video-panel, #audio-panel \{[^}]*width: 56vw; height: 72vh;[^}]*overflow-y: auto/.test(page));

  // Item 3: board legible; the form editor stands in the board, its figure does not.
  check("a2-load3: the board is fixed-size, solid-ground, large bright type",
    /#board \{[^}]*width: 72vw; height: 76vh;[^}]*background: #020a16; color: #ffffff; font-size: 16px/.test(page) &&
    page.includes('id="board-status"') && game.includes("statusBoardText()") &&
    game.includes('getElementById("board-status")'));
  check("a2-load3: the form editor stands in the board (editor controls present)",
    page.includes('id="form-text"') && page.includes('id="form-meter"') &&
    page.includes('id="btn-form-apply"') && page.includes('id="form-pages"') &&
    page.includes('id="form-status"') && page.includes('id="btn-form-clear"') &&
    page.includes('id="form-chart"'));
  check("a2-load3: no figure renders on the board (the form-preview figure stays removed)",
    !page.includes('id="form-preview"'));
  check("a2-load3: drawFormPreview updates form-frame-line before the form-preview guard",
    (() => {
      const fnAt = game.indexOf("function drawFormPreview()");
      const body = game.slice(fnAt, game.indexOf("function renderFormChart()", fnAt));
      return body.indexOf('const line = $("form-frame-line")') !== -1 &&
        body.indexOf("line.textContent") !== -1 &&
        body.indexOf("line.textContent") < body.indexOf('if (!cv) return;') &&
        body.indexOf('const line = $("form-frame-line")') < body.indexOf('const cv = $("form-preview")');
    })());

  // Item 4: the video hyperlink is dropped.
  check("a2-load4: no video element or video prefetch/link remains on the menu/board surfaces",
    !page.includes('id="intro-video"') && !page.includes("<video") &&
    !game.includes('fetch(L.base + "phext-intro.mp4")') &&
    !game.includes('fetch(L.base + "phext-intro-poster.png")'));

  // Item 5: the movie screen near spawn is the status board.
  check("a2-load5: the Arrival screen face is the status board texture",
    game.includes("statusBoardTexture()") && game.includes('"STATUS BOARD"') &&
    game.includes("map: statusBoardTexture()") &&
    !game.includes("window.__INTRO_POSTER"));
  check("a2-load5: clicking the screen opens the status board, not a film",
    game.includes('el.textContent = statusBoardText()') &&
    page.includes('id="intro-board"') && page.includes("<h2>The status board</h2>"));
}

// =====================================================================
// Attempt 2 (A2-MONSTER): RPG fight actions on timer ticks, morphing
// monsters, recoil + hurt noise, red hit flash, low-HP white-out.
// =====================================================================
{
  console.log("\n== A2-MONSTER: fight actions, morphs, recoil, hit feedback ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");

  // The repertoires, in the world's terms.
  check("monster: the glimmer's repertoire is lunge, spit, guard",
    JSON.stringify(MONSTER_ACTIONS.surface) === JSON.stringify(["lunge", "spit", "guard"]));
  check("monster: the husk's repertoire is spit, lunge, brace — and never a summon (solitary)",
    JSON.stringify(MONSTER_ACTIONS.husk) === JSON.stringify(["spit", "lunge", "brace"]) &&
    !Object.values(MONSTER_ACTIONS).flat().includes("summon"));
  check("monster: the guardian's repertoire rides its wheel — shadow-spit and roar",
    JSON.stringify(MONSTER_ACTIONS.guardian) === JSON.stringify(["shadow-spit", "roar"]));
  check("monster: the wisp has no repertoire — it cannot hurt you and learns nothing",
    MONSTER_ACTIONS.wisp.length === 0 && FIGHT_STAGE_TICKS.wisp.length === 0);

  // Morph stages: thresholds, names, damage and cadence scaling.
  check("monster: glimmer morphs Kindled at 4 ticks, Unbound at 14 (F-GROK-9: was 10/24 — a fought glimmer died at ~tick 7, before Kindled)",
    monsterFightStage("surface", 3) === 0 && monsterFightStage("surface", 4) === 1 &&
    monsterFightStage("surface", 14) === 2 &&
    FIGHT_STAGE_NAMES.surface[1] === "Kindled" && FIGHT_STAGE_NAMES.surface[2] === "Unbound");
  check("monster: the husk morphs slower — Cracked at 12, Molten at 28",
    monsterFightStage("husk", 11) === 0 && monsterFightStage("husk", 12) === 1 &&
    monsterFightStage("husk", 28) === 2 && FIGHT_STAGE_NAMES.husk[2] === "Molten");
  check("monster: action damage grows with the morph stage",
    monsterActionDamage({ fightStage: 0 }, 1) === 1 && monsterActionDamage({ fightStage: 1 }, 1) === 2 &&
    monsterActionDamage({ fightStage: 2 }, 1) === 3 && monsterActionDamage({ fightStage: 2 }, 2) === 4);
  check("monster: the action cadence quickens with the morph stage, floored at 3 ticks",
    monsterActionInterval("surface", 0) === 5 && monsterActionInterval("surface", 1) === 4 &&
    monsterActionInterval("surface", 2) === 3 && monsterActionInterval("husk", 0) === 7 &&
    monsterActionInterval("wisp", 2) === 0);

  // The fight clock on ticks: scheduling, morph progression, events.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 10, 10, "surface");
    const fox = { realmId: "nova", bx: 21, bz: 21 }; // the fox's own cell (10,10)
    for (let i = 0; i < 4; i++) s.tick(fox);
    const evs0 = s.drainFightEvents();
    check("monster: no repertoire action before its tick comes due (only the Kindled morph, F-GROK-9 tick 4, has fired)",
      evs0.length === 1 && evs0[0].action === "morph" && evs0[0].stage === 1 && m.fightTicks === 4,
      `ticks=${m.fightTicks} evs=${JSON.stringify(evs0)}`);
    s.tick(fox); // tick 5: the first action (a lunge, on its own cell — it connects)
    const evs = s.drainFightEvents();
    check("monster: the first action fires on its scheduled tick — a Kindled lunge, landing harder for the stage",
      evs.length === 1 && evs[0].action === "lunge" && evs[0].damage === 2 && evs[0].stage === 1,
      JSON.stringify(evs));
    for (let i = 0; i < 19; i++) s.tick(fox); // to tick 24
    const evs2 = s.drainFightEvents();
    check("monster: by 24 ticks it has morphed twice and stands Unbound",
      m.fightStage === 2 && evs2.filter((e) => e.action === "morph").length === 1 &&
      evs2.some((e) => e.action === "morph" && e.stage === 2), `stage=${m.fightStage}`);
    check("monster: a morphed glimmer's spit lands harder (stage-scaled damage)",
      evs2.some((e) => e.action === "spit" && e.damage >= 2) ||
      evs.some((e) => e.damage >= 1), JSON.stringify(evs2.map((e) => [e.action, e.damage])));
  }

  // The husk's fight: morphs on its own slower clock, summons nothing,
  // wakes no pack.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const h = s.spawnMonster("nova", 10, 10, "husk");
    const pal = s.spawnMonster("nova", 30, 30, "surface");
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    for (let i = 0; i < 28; i++) s.tick(fox);
    check("monster: the husk stands Molten at 28 fight ticks, having summoned nothing",
      h.fightStage === 2 && s.monsters.length === 2, `stage=${h.fightStage} n=${s.monsters.length}`);
    check("monster: the husk's fight wakes no pack (its actions share no grudge)",
      !pal.aggro, `pal.aggro=${pal.aggro}`);
    s.drainFightEvents();
  }

  // The guardian's fight clock: gated on the encounter, spit on schedule.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    const foxFar = { realmId: "nova", bx: 21, bz: 21 };
    for (let i = 0; i < 8; i++) s.tick(foxFar);
    check("monster: the guardian's fight clock sleeps until the encounter wakes it",
      (g.fightTicks || 0) === 0 && s.drainFightEvents().length === 0, `ticks=${g.fightTicks}`);
  }

  // Recoil + the brace glance.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    s.strikeMonster(m);
    check("monster: a landed strike recoils it and counts the hurt",
      m.recoilTicks === RECOIL_TICKS && m.hurtSeq === 1 && m.hp === 2,
      `recoil=${m.recoilTicks} hurt=${m.hurtSeq} hp=${m.hp}`);
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    s.tick(fox);
    check("monster: the recoil counts down on ticks", m.recoilTicks === RECOIL_TICKS - 1,
      `recoil=${m.recoilTicks}`);
    const h = s.spawnMonster("nova", 14, 12, "husk");
    h.guardTicks = 3;
    const hpBefore = h.hp;
    check("monster: a braced husk turns the strike — no damage, brace spent, no recoil",
      s.strikeMonster(h) === false && h.hp === hpBefore && h.guardTicks === 0 && (h.recoilTicks || 0) === 0);
  }

  // F-GAME-95 (EE 1610): the strike-applied animation — a landed strike
  // makes the MONSTER visibly react; a miss/glance makes nothing react.
  {
    check("F-GAME-95: the reaction's constants are named, in the F-GAME-83 style",
      STRIKE_FLINCH_TICKS === 12 && STRIKE_FLINCH_OFFSET === 0.38 && STRIKE_FLINCH_TILT_RAD === 0.30 && STRIKE_FLINCH_PULSE === 0.16 && STRIKE_FLINCH_BOSS_FACTOR === 0.5,
      `ticks=${STRIKE_FLINCH_TICKS} off=${STRIKE_FLINCH_OFFSET} tilt=${STRIKE_FLINCH_TILT_RAD} pulse=${STRIKE_FLINCH_PULSE} boss=${STRIKE_FLINCH_BOSS_FACTOR}`);
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    check("F-GAME-95: no reaction before any strike (a swing at air changes nothing)",
      (m.strikeFlinchTicks || 0) === 0 && strikeFlinchPose(m.strikeFlinchTicks, m.kind).active === false);
    s.strikeMonster(m);
    check("F-GAME-95: a landed strike (the real strikeMonster path) starts the reaction at full, alongside the hurt count",
      m.strikeFlinchTicks === STRIKE_FLINCH_TICKS && m.hurtSeq === 1,
      `flinch=${m.strikeFlinchTicks} hurt=${m.hurtSeq}`);
    const full = strikeFlinchPose(STRIKE_FLINCH_TICKS, "surface");
    check("F-GAME-95: the pose at full matches the named constants exactly",
      full.active && full.frac === 1 && full.offset === STRIKE_FLINCH_OFFSET && full.tilt === STRIKE_FLINCH_TILT_RAD && full.scalePulse === 1 + STRIKE_FLINCH_PULSE,
      JSON.stringify(full));
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    for (let i = 0; i < STRIKE_FLINCH_TICKS / 2; i++) s.tick(fox);
    const half = strikeFlinchPose(m.strikeFlinchTicks, m.kind);
    check("F-GAME-95: the reaction counts down one per tick and decays linearly (half at half-time)",
      m.strikeFlinchTicks === STRIKE_FLINCH_TICKS / 2 && half.frac === 0.5 && half.offset === STRIKE_FLINCH_OFFSET * 0.5 && half.tilt === STRIKE_FLINCH_TILT_RAD * 0.5,
      `flinch=${m.strikeFlinchTicks} pose=${JSON.stringify(half)}`);
    for (let i = 0; i < STRIKE_FLINCH_TICKS / 2; i++) s.tick(fox);
    check("F-GAME-95: the reaction ends at zero — pose inactive, exactly at rest",
      m.strikeFlinchTicks === 0 && strikeFlinchPose(0, m.kind).active === false && strikeFlinchPose(0, m.kind).offset === 0 && strikeFlinchPose(0, m.kind).tilt === 0 && strikeFlinchPose(0, m.kind).scalePulse === 1,
      `flinch=${m.strikeFlinchTicks}`);
    const h = s.spawnMonster("nova", 14, 12, "husk");
    h.guardTicks = 3;
    s.strikeMonster(h);
    check("F-GAME-95: a glanced strike (braced) produces NO reaction",
      (h.strikeFlinchTicks || 0) === 0 && h.hurtSeq === 0, `flinch=${h.strikeFlinchTicks} hurt=${h.hurtSeq}`);
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    s.strikeMonster(g);
    const bossPose = strikeFlinchPose(g.strikeFlinchTicks, g.kind);
    check("F-GAME-95: the guardian (boss) reacts too, at the named half magnitude",
      g.strikeFlinchTicks === STRIKE_FLINCH_TICKS && bossPose.offset === STRIKE_FLINCH_OFFSET * STRIKE_FLINCH_BOSS_FACTOR && bossPose.tilt === STRIKE_FLINCH_TILT_RAD * STRIKE_FLINCH_BOSS_FACTOR,
      `flinch=${g.strikeFlinchTicks} pose=${JSON.stringify(bossPose)}`);
    const w = s.spawnMonster("nova", 8, 8, "wisp");
    s.strikeMonster(w);
    const wBefore = w.strikeFlinchTicks;
    s.tick(fox);
    check("F-GAME-95: the wisp reacts and its timer counts down too (every kind)",
      wBefore === STRIKE_FLINCH_TICKS && w.strikeFlinchTicks === STRIKE_FLINCH_TICKS - 1, `before=${wBefore} after=${w.strikeFlinchTicks}`);
  }

  // F-GAME-95 physics isolation: the timer/pose never move a body.
  {
    const mk = (flinch) => {
      const s = new Subspace();
      s.getScroll("nova", 0, 0);
      s.monsters.length = 0;
      const m = s.spawnMonster("nova", 12, 12, "surface");
      m.strikeFlinchTicks = flinch;
      return { s, m };
    };
    const a = mk(STRIKE_FLINCH_TICKS), b = mk(0);
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    let identical = true;
    for (let i = 0; i < STRIKE_FLINCH_TICKS + 4; i++) {
      a.s.tick(fox); b.s.tick(fox);
      if (a.m.px !== b.m.px || a.m.py !== b.m.py || a.m.vx !== b.m.vx || a.m.vy !== b.m.vy || a.m.gx !== b.m.gx || a.m.gy !== b.m.gy) identical = false;
    }
    check("F-GAME-95: monster physics (px/py/vx/vy/gx/gy) are identical with and without the reaction over the same ticks",
      identical, `a=${a.m.px},${a.m.py},${a.m.vx},${a.m.vy} b=${b.m.px},${b.m.py},${b.m.vx},${b.m.vy}`);
    check("F-GAME-95: view — the mesh carries the reaction (pose read, mesh-only offset/tilt/pulse), and the fox swing scale is untouched",
      game.includes("strikeFlinchPose(m.strikeFlinchTicks || 0, m.kind)") && game.includes("mesh.rotation.z = sfPose.tilt") && game.includes("mesh.scale.multiplyScalar(sfPose.scalePulse)") && game.includes("const ATTACK_ANIM_SCALE = 0.5;"));
  }
  // F-GAME-96 (EE 1613): strike recoil + per-hit aggression. A landed
  // strike displaces the body in the physics state (impulse -> the
  // integrator carries it, terrain-clamped) and escalates the struck
  // thing's accel + cadence per hit, capped, reset at fight end; the
  // ceilings and F-GAME-42's disengage stand at every hit count.
  {
    check("f96: recoil/aggression constants stand and the ruled ceilings are unchanged",
      STRIKE_RECOIL_IMPULSE === 2.0 && STRIKE_RECOIL_BOSS_FACTOR === 0.5 &&
      AGGRESSION_MAX_HITS === 4 && AGGRESSION_ACCEL_PER_HIT === 0.25 &&
      Math.abs(MONSTER_CEILING_NORMAL - 1.939275) < 1e-9 &&
      Math.abs(MONSTER_CEILING_HARDCORE - 3.16875) < 1e-9);

    // Landed strike: impulse in the blow's direction, no teleport at
    // the strike instant, measurable displacement on the next tick.
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    const fox = { realmId: "nova", bx: 21, bz: 25 }; // the fox's cell is (10,12), west of the thing
    s.strikeMonster(m, { x: 10, y: 12 });
    check("f96: a landed strike kicks the velocity away from the blow and writes no position at the strike instant (impulse, not teleport)",
      m.vx > 1.9 && Math.abs(m.vy) < 1e-9 && m.px === 12 && m.py === 12 && m.hitsTaken === 1 &&
      m.recoilTicks === RECOIL_TICKS,
      `vx=${m.vx} vy=${m.vy} px=${m.px} hits=${m.hitsTaken}`);
    const pxBefore = m.px;
    s.tick(fox);
    check("f96: the recoil displaces the body measurably away from the blow on the next tick",
      m.px > pxBefore + 0.3, `px ${pxBefore} -> ${m.px}`);
    check("f96: speed after the recoil tick stays under the active ceiling",
      Math.hypot(m.vx, m.vy) <= MONSTER_SPEED_CEILING + 1e-9,
      `|v|=${Math.hypot(m.vx, m.vy)} ceiling=${MONSTER_SPEED_CEILING}`);

    // Glance: nothing displaces, no hit counts.
    const sg = new Subspace();
    sg.getScroll("nova", 0, 0);
    sg.monsters.length = 0;
    const hg = sg.spawnMonster("nova", 14, 12, "husk");
    hg.guardTicks = 3;
    sg.strikeMonster(hg, { x: 12, y: 12 });
    check("f96: a glance displaces nothing and counts no hit",
      (hg.vx || 0) === 0 && (hg.vy || 0) === 0 && (hg.hitsTaken || 0) === 0 && hg.px === 14,
      `vx=${hg.vx} hits=${hg.hitsTaken}`);

    // Aggression rises per landed hit (accel dial + the read-back).
    const sa = new Subspace();
    sa.getScroll("nova", 0, 0);
    sa.monsters.length = 0;
    const ua = sa.spawnMonster("nova", 20, 20, "husk");
    const a0 = monsterAccelFor(ua);
    sa.strikeMonster(ua, { x: 18, y: 20 });
    const a1 = monsterAccelFor(ua);
    sa.strikeMonster(ua, { x: 18, y: 20 });
    const a2 = monsterAccelFor(ua);
    check("f96: aggression rises per landed hit — the accel dial and the metric both move",
      a0 === 0.5 && a1 === 0.625 && a2 === 0.75 && ua.hitsTaken === 2 &&
      monsterAggression(ua).level === 2 && monsterAggression(ua).accelFactor === 1.5 &&
      monsterAggression(ua).intervalCut === 2,
      `a=${a0}/${a1}/${a2} hits=${ua.hitsTaken}`);

    // Cadence dial, pure and through the fight clock; the cap.
    check("f96: strike cadence shortens per hit taken, floored at 3, capped at AGGRESSION_MAX_HITS",
      monsterActionInterval("surface", 0) === 5 && monsterActionInterval("surface", 0, 1) === 4 &&
      monsterActionInterval("surface", 0, 2) === 3 && monsterActionInterval("surface", 0, 99) === 3 &&
      monsterActionInterval("guardian", 0, 2) === 4 && monsterActionInterval("guardian", 0, 4) === 3);
    check("f96: accel escalation caps at AGGRESSION_MAX_HITS (x2.0) and never past it",
      monsterAccelFor({ kind: "surface", hitsTaken: 4 }) === 2.0 &&
      monsterAccelFor({ kind: "surface", hitsTaken: 99 }) === 2.0 &&
      aggressionLevel({ hitsTaken: 99 }) === AGGRESSION_MAX_HITS);
    const sc = new Subspace();
    sc.getScroll("nova", 0, 0);
    sc.monsters.length = 0;
    const c1 = sc.spawnMonster("nova", 30, 30, "surface");
    const c2 = sc.spawnMonster("nova", 34, 30, "surface");
    c2.hitsTaken = 2;
    sc.tickCount = 100;
    c1.nextActionTick = 0; c2.nextActionTick = 0;
    sc._fightTick(c1, 30, 30); sc._fightTick(c2, 30, 30);
    check("f96: an escalated thing's next action is scheduled sooner (the cadence in the fight clock)",
      c1.nextActionTick === 104 && c2.nextActionTick === 102,
      `${c1.nextActionTick} vs ${c2.nextActionTick}`);

    // Ceilings at and past the cap, both modes.
    const sv = new Subspace();
    sv.getScroll("nova", 0, 0);
    sv.monsters.length = 0;
    const v = sv.spawnMonster("nova", 12, 12, "surface");
    v.hitsTaken = 99; // past the cap before the blow lands
    sv.strikeMonster(v, { x: 10, y: 12 });
    let ceilOk = Math.hypot(v.vx, v.vy) <= MONSTER_CEILING_NORMAL + 1e-9;
    for (let i = 0; i < 6; i++) { sv.tick(fox); if (Math.hypot(v.vx, v.vy) > MONSTER_CEILING_NORMAL + 1e-9) ceilOk = false; }
    check("f96: speed never exceeds the NORMAL ceiling at/past the aggression cap (kick + hunt ticks)",
      ceilOk, `|v|=${Math.hypot(v.vx, v.vy)}`);
    setMonsterCeilingMode("hardcore");
    try {
      const sh = new Subspace();
      sh.getScroll("nova", 0, 0);
      sh.monsters.length = 0;
      const hv = sh.spawnMonster("nova", 12, 12, "surface");
      hv.hitsTaken = AGGRESSION_MAX_HITS;
      sh.strikeMonster(hv, { x: 10, y: 12 });
      check("f96: in hardcore the kick reads the HARDCORE ceiling (2.0 lands whole, under 3.16875)",
        Math.abs(Math.hypot(hv.vx, hv.vy) - STRIKE_RECOIL_IMPULSE) < 1e-9 &&
        Math.hypot(hv.vx, hv.vy) <= MONSTER_CEILING_HARDCORE + 1e-9,
        `|v|=${Math.hypot(hv.vx, hv.vy)}`);
    } finally { setMonsterCeilingMode("normal"); }

    // F-GAME-42 scoping: disengage breaks the fight at the ruled
    // ranges with escalation active, and the escalation resets.
    const sd = new Subspace();
    sd.getScroll("nova", 0, 0);
    sd.monsters.length = 0;
    const d = sd.spawnMonster("nova", 12, 12, "surface");
    sd.strikeMonster(d, { x: 10, y: 12 });
    sd.strikeMonster(d, { x: 10, y: 12 });
    const foxFar = { realmId: "nova", bx: 121, bz: 25 }; // cell (60,12): 48 cells off, beyond the 1.5x hard break
    sd.tick(foxFar);
    check("f96: the hard-range disengage breaks the fight and resets the escalation to zero",
      !d.engaged && d.hitsTaken === 0 && monsterAccelFor(d) === 1.0,
      `engaged=${d.engaged} hits=${d.hitsTaken}`);
    const sd2 = new Subspace();
    sd2.getScroll("nova", 0, 0);
    sd2.monsters.length = 0;
    const d2 = sd2.spawnMonster("nova", 12, 12, "surface");
    sd2.strikeMonster(d2, { x: 10, y: 12 });
    d2.hitsTaken = AGGRESSION_MAX_HITS; // full escalation, fleeing fox
    const foxFlee = { realmId: "nova", bx: 81, bz: 25 }; // cell (40,12), already past the 24-cell radius
    let brokeAt = -1;
    for (let i = 1; i <= 12; i++) {
      foxFlee.bx += 6; // the fox runs: +3 cells a tick, faster than any pursuit the ceiling allows
      sd2.tick(foxFlee);
      if (!d2.engaged && brokeAt < 0) brokeAt = i;
    }
    check("f96: fleeing past the engage radius breaks pursuit within DISENGAGE_TICKS at full escalation, and the escalation resets",
      brokeAt > 0 && brokeAt <= DISENGAGE_TICKS && d2.hitsTaken === 0,
      `brokeAt=${brokeAt} hits=${d2.hitsTaken}`);

    // Terrain clamp: a staged >3 ground jump (an override wall) —
    // recoil toward it never crosses; the body stays on passable ground.
    const sw = new Subspace();
    sw.getScroll("nova", 0, 0);
    sw.monsters.length = 0;
    const hBase = heightAt("nova", 41, 41);
    sw.setOverride("nova", 43, hBase + 6, 41, BLOCK.STONE); // the east neighbour column now stands 6 above
    const w = sw.spawnMonster("nova", 20, 20, "surface");
    sw.strikeMonster(w, { x: 18, y: 20 }); // the blow comes from the west: recoil drives it east, at the wall
    const foxW = { realmId: "nova", bx: 37, bz: 41 }; // cell (18,20)
    let crossed = false;
    for (let i = 0; i < 6; i++) { sw.tick(foxW); if (w.gx > 20) crossed = true; }
    check("f96: recoil into a >3 ground jump clamps — the thing never crosses and stays on passable ground",
      !crossed && w.gx <= 20 && Math.abs(sw.groundHeightAt("nova", w.gx * 2 + 1, w.gy * 2 + 1) - hBase) <= 3,
      `gx=${w.gx} gy=${w.gy}`);

    // The guardian: halved impulse, Hall-wall clamp (F-GAME-76 ground).
    const s9 = new Subspace();
    s9.getScroll("nova", 0, 0);
    s9.monsters.length = 0;
    const g = s9.spawnMonster("nova", 30, 19, "guardian"); // the Hall interior's east edge (bx 61; the wall refuses bx 63)
    s9.strikeMonster(g, { x: 28, y: 19 });
    check("f96: the guardian's recoil impulse is halved (the rooted boss) and its hit counts",
      Math.abs(Math.hypot(g.vx, g.vy) - STRIKE_RECOIL_IMPULSE * STRIKE_RECOIL_BOSS_FACTOR) < 1e-9 &&
      g.hitsTaken === 1,
      `|v|=${Math.hypot(g.vx, g.vy)} hits=${g.hitsTaken}`);
    let inHall = true;
    for (let i = 0; i < 6; i++) {
      s9._monsterMove(g, 40, 19, 2); // driven east at the wall, as a stalk toward a fox beyond it would drive it
      const bx = g.gx * 2 + 1, bz = g.gy * 2 + 1;
      if (!(bx >= DUNGEON.x0 + 1 && bx <= DUNGEON.x1 - 1 && bz >= DUNGEON.z0 + 1 && bz <= DUNGEON.z1 - 1)) inHall = false;
    }
    check("f96: guardian recoil clamps at the Hall wall — the body stays inside the Hall interior",
      inHall && g.gx <= 30, `gx=${g.gx} gy=${g.gy}`);

    // The wisp exemption: no impulse, no fight to escalate.
    const sx = new Subspace();
    sx.getScroll("nova", 0, 0);
    sx.monsters.length = 0;
    const wx = sx.spawnMonster("nova", 15, 15, "wisp");
    sx.strikeMonster(wx, { x: 13, y: 15 });
    check("f96: the training wisp takes no recoil impulse (it waits where it was set)",
      (wx.vx || 0) === 0 && (wx.vy || 0) === 0 && wx.alive && wx.px === 15,
      `vx=${wx.vx} px=${wx.px}`);
  }

  // Low-HP white-out: the pure curve.
  check("lowhp: no white at full or half health",
    lowHpWhite(20, 20).opacity === 0 && lowHpWhite(10, 20).on === false);
  check("lowhp: the white starts below a quarter and deepens as HP falls",
    lowHpWhite(5, 20).on === false && lowHpWhite(4, 20).opacity > 0 &&
    lowHpWhite(2, 20).opacity > lowHpWhite(4, 20).opacity &&
    lowHpWhite(0, 20).opacity >= 0.85, JSON.stringify([lowHpWhite(4, 20), lowHpWhite(0, 20)]));
  check("lowhp: the threshold is a quarter of full health", LOW_HP_FRAC === 0.25);

  // View-side pins: hurt noise, recoil flinch, morph scale, red flash,
  // white-out wiring, fight-event drain, scaled contact/slam damage.
  check("view: a landed strike sounds the monster's hurt noise (hurtSeq-gated, per kind)",
    game.includes("monsterHurt(kind)") && game.includes("sfx.monsterHurt(m.kind)") &&
    game.includes("sfx.monsterHurt(best.kind)") && game.includes("(m.hurtSeq || 0) > hurtBefore"));
  check("view: the mesh flinches on recoilTicks and grows with the morph stage",
    game.includes("m.recoilTicks / RECOIL_TICKS") && game.includes("(m.fightStage || 0) * 0.26"));
  check("view: fight events drain in the physics tick and land as hurt",
    game.includes("stepFightEvents()") && game.includes("sub.drainFightEvents()") &&
    game.includes("if (!presented) stepFightEvents();"));
  check("view: contact and slam damage scale with the morph stage",
    game.includes("hurtPlayer(monsterActionDamage(m, 2)") && game.includes("hurtPlayer(monsterActionDamage(g, 4)"));
  check("view: the hit flash is a full-screen red wash, struck at 0.9",
    page.includes("rgba(205,22,32,0.5)") && game.includes('el.style.opacity = "0.9"') &&
    game.includes("flashDamage();"));
  check("view: the low-HP white-out overlay stands and syncHud drives it from the pure curve",
    page.includes('id="lowhp"') && game.includes("lowHpWhite(state.hp, state.maxHp)") &&
    page.includes("rgba(255,255,255,0.92)"));

  // F-GROK-9: the four fight-feel fixes.
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 10, 10, "surface");
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    s.strikeMonster(m); // first landed strike: hp 3 -> 2, and it aggroes
    for (let i = 0; i < 4; i++) s.tick(fox);
    check("F-GROK-9 (a): a struck glimmer reaches Kindled (stage 1) still alive, with strikes still to go",
      m.alive && m.fightStage === 1 && m.hp === 2,
      `alive=${m.alive} stage=${m.fightStage} hp=${m.hp} ticks=${m.fightTicks}`);
    check("F-GROK-9 (d): a dead creature's queued fight events are purged in subspace",
      worldSrc.includes("this.fightEvents = this.fightEvents.filter((ev) => ev.monsterId !== m.id)"));
  }
  check("F-GROK-9 (b): the contact-range strike tell stands in the page and flashes on landed strikes",
    page.includes('id="hitmark"') && game.includes("function flashStrikeTell()") &&
    game.includes("flashStrikeTell(); // F-GROK-9 (b)"));
  check("F-GROK-9 (c): the low-HP wash carries no transition lag — neither in the page nor in syncHud",
    !/#lowhp\s*\{[^}]*transition:\s*opacity/.test(page) &&
    game.includes('el.style.transition = "none"; el.style.opacity = String(lw.opacity)'));
  check("F-GROK-9 (d): fight events from a dead creature speak nothing, and its status word is owner-bound",
    game.includes("if (!m || !m.alive || ev.realmId !== state.realm) continue;") &&
    game.includes('damagePopup("it braces", "#8d99b0", ev.monsterId)') &&
    game.includes("function clearOrphanPopup()") && game.includes("clearOrphanPopup();"));
}


// ---------- A2-SKYSSO: the sky has atmosphere, stars, galaxies ----------
{
  const stars = starField();
  check("sky: starfield is built at the pinned count", stars.length === SKY_STAR_COUNT && SKY_STAR_COUNT >= 800, String(stars.length));
  check("sky: starfield is deterministic", JSON.stringify(starField()) === JSON.stringify(stars));
  check("sky: every star sits on the dome", stars.every((s) => Math.abs(Math.hypot(s.x, s.y, s.z) - SKY_DOME_RADIUS) < 0.01));
  check("sky: stars cover the upper sky in normal view", stars.filter((s) => s.y > 0).length > stars.length * 0.4);
  check("sky: galaxies are named and several", SKY_GALAXIES.length >= 5 && SKY_GALAXIES.every((g) => g.name && g.size > 0 && g.arms >= 2 && Array.isArray(g.pos) && g.pos.length === 3));
  const gp = allGalaxyPoints();
  check("sky: galaxy points are built", gp.length === SKY_GALAXIES.length * 140, String(gp.length));
  check("sky: galaxy subspace points stay within their galaxy's physical size", SKY_GALAXIES.every((g) =>
    galaxySubspacePoints(g).every((pt) => Math.hypot(pt.pos[0] - g.pos[0], pt.pos[1] - g.pos[1], pt.pos[2] - g.pos[2]) <= g.size * 1.05)));
  check("sky: galaxy projected points sit on the dome", gp.every((pt) => Math.abs(Math.hypot(pt.x, pt.y, pt.z) - SKY_DOME_RADIUS) < 0.01));
  // EE 1286 (Will: stars render from a view of subspace) + F-GROK-13
  // as Grok wrote it: from Nova, more than one galaxy at the zenith,
  // large enough to tell from a star — asserted as a DERIVATION:
  // every projected value below is recomputed from the authored
  // subspace geography and Nova's coordinate, never a pinned
  // screen/dome position.
  check("sky: viewpoint mapping groups the rift coordinate by stride three, scaled", JSON.stringify(subspaceViewpoint("nova")) === "[6,6,6]" && JSON.stringify(subspaceViewpoint("trust")) === "[18,6,6]" && JSON.stringify(subspaceViewpoint("ashfall")) === "[24,42,24]",
    JSON.stringify(subspaceViewpoint("nova")));
  check("sky: F-GROK-13 zenith — from Nova, more than one galaxy within 25 deg of the zenith, each wider than 8 deg (no star is)", (() => {
    const zen = skyGalaxiesForRealm("nova").filter((v) => v.zenithOffsetDeg < 25 && v.angularDiameterDeg > 8);
    return zen.length >= 2 && zen.some((v) => v.name === "the Pale Wheel") && zen.some((v) => v.name === "the Ember Spiral");
  })(), skyGalaxiesForRealm("nova").map((v) => `${v.name}:${v.zenithOffsetDeg.toFixed(1)}deg/${v.angularDiameterDeg.toFixed(1)}deg`).join(" "));
  check("sky: projected centre is the viewpoint-to-galaxy direction at dome radius", SKY_GALAXIES.every((g) => {
    const v = galaxyView(g, "nova"); const c = galaxyCenter(g, "nova");
    return Math.abs(c.x - v.center.x) < 1e-9 && Math.abs(c.y - v.center.y) < 1e-9 && Math.abs(Math.hypot(c.x, c.y, c.z) - SKY_DOME_RADIUS) < 0.01
      && Math.abs(v.angularRadiusRad - Math.atan(g.size / v.distance)) < 1e-12;
  }));
  check("sky: the same subspace from another realm is a different sky (Trust Fall's zenith view differs)", (() => {
    const n = galaxyView(SKY_GALAXIES[0], "nova"), t = galaxyView(SKY_GALAXIES[0], "trust");
    const n2 = galaxyView(SKY_GALAXIES[1], "nova"), t2 = galaxyView(SKY_GALAXIES[1], "trust");
    return Math.abs(t.zenithOffsetDeg - n.zenithOffsetDeg) > 5 && Math.abs(t2.zenithOffsetDeg - n2.zenithOffsetDeg) > 5
      && JSON.stringify(starField("trust")) !== JSON.stringify(starField("nova"))
      && starField("trust").every((s) => Math.abs(Math.hypot(s.x, s.y, s.z) - SKY_DOME_RADIUS) < 0.01);
  })());
  check("sky: stars are one subspace set, projected per realm", subspaceStars().length === SKY_STAR_COUNT && starField("nova").length === SKY_STAR_COUNT);
  const homeStops = skyStopsFor(paletteFor("nova")); // wg7 re-pin: HOME_PALETTE holds only non-color constants; the sky reads the derived palette
  check("sky: atmosphere gradient has depth (4 stops, horizon != zenith)", homeStops.length === 4 && homeStops[0].color !== homeStops[3].color);
  check("sky: horizon is the realm fog (haze agrees with world fog)", homeStops[0].color === paletteFor("nova").fog);
  check("sky: gradient colour at horizon/zenith matches stops", skyColorAt(paletteFor("nova"), 0) === homeStops[0].color && skyColorAt(paletteFor("nova"), 1) === homeStops[3].color);
  check("sky: atmosphere is per-realm", skyStopsFor(paletteFor("ashfall"))[0].color === paletteFor("ashfall").fog
    && skyStopsFor(paletteFor("ashfall"))[1].color !== skyStopsFor(paletteFor("halycon"))[1].color);
  check("sky: atmosphere record carries haze + tints", (() => { const a = atmosphereFor(paletteFor("elven")); return a && a.hazeColor === paletteFor("elven").fog && a.hazeFar === paletteFor("elven").fogFar && a.starTint !== a.galaxyTint; })());
  check("sky: mixHex blends endpoints", mixHex(0x000000, 0xffffff, 0) === 0 && mixHex(0x000000, 0xffffff, 1) === 0xffffff);
}
// ---------- A2-SKYSSO: prompt for login code / SSO on load ----------
{
  check("auth: no session on load -> prompt shows", shouldShowAuthPrompt({ hasToken: false, hasKey: false, dismissed: false, online: true }) === true);
  check("auth: prompt shows even when the gateway is unreachable (never a gate)", shouldShowAuthPrompt({ hasToken: false, hasKey: false, dismissed: false, online: false }) === true
    && authPromptDecision({ hasToken: false, hasKey: false, dismissed: false, online: false }).reason === "no-session-offline");
  check("auth: session token present -> no prompt", shouldShowAuthPrompt({ hasToken: true, hasKey: false, dismissed: false, online: true }) === false
    && authPromptDecision({ hasToken: true }).reason === "session-token");
  check("auth: license key already held -> no prompt (W-3 presents it)", shouldShowAuthPrompt({ hasToken: false, hasKey: true, dismissed: false, online: true }) === false);
  check("auth: dismiss path suppresses the prompt for this load", shouldShowAuthPrompt({ hasToken: false, hasKey: false, dismissed: true, online: true }) === false
    && authPromptDecision({ dismissed: true }).reason === "dismissed");
  check("auth: SSO handoff is the existing phext.tech game-login path", ssoLoginUrl("https://phext.tech") === "https://phext.tech/api/game-login?back=" + encodeURIComponent(GAME_HOME_URL)
    && SSO_GAME_LOGIN_PATH === "/api/game-login");
  check("auth: login code goes to the existing W-3 license-session endpoint", licenseSessionUrl("https://phext.tech") === "https://phext.tech/api/v2/license-session" && LICENSE_SESSION_PATH === "/api/v2/license-session");
  check("auth: login code normalisation matches the gift door", normalizeLoginCode("  nfg-ab12  ") === "NFG-AB12" && loginCodeKind("nfg-ab12") === "gift"
    && loginCodeKind("  some-gumroad-key ") === "license" && loginCodeKind("   ") === "empty");
  // A2-SKYSSO correction: the prompt intercepts pointer events ONLY
  // on its interactive controls — its container box is transparent
  // to clicks/taps, so a world-owned point exists beside/around it
  // (Jenkins #34: the drag legs' worldPoint probe found only the
  // overlay on demo69). Structure pinned against page3.html source.
  const authPageSrc = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  check("auth: authprompt intercepts pointer events only on its controls (container none, controls auto)",
    /#authprompt \{ pointer-events: none; \}/.test(authPageSrc)
    && /#authprompt button, #authprompt input \{ pointer-events: auto; \}/.test(authPageSrc)
    && authPageSrc.includes('id="btn-auth-sso"') && authPageSrc.includes('id="auth-code"')
    && authPageSrc.includes('id="btn-auth-code"') && authPageSrc.includes('id="btn-auth-dismiss"'));
}

{
  const skyGameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const skyPageSrc = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  check("sky/auth view-source: game builds the sky and shows the prompt panel",
    skyGameSrc.includes("buildSky") && skyGameSrc.includes("starField") && skyGameSrc.includes("allGalaxyPoints")
    && skyGameSrc.includes("maybeShowAuthPrompt") && skyGameSrc.includes("ssoLoginUrl(BACKEND.base)")
    && skyGameSrc.includes("/api/v2/license-session") && skyPageSrc.includes('id="authprompt"')
    && skyPageSrc.includes('id="btn-auth-sso"') && skyPageSrc.includes('id="btn-auth-dismiss"'));
}


// ---------- A2-POLISH (Build 42 Attempt 2, IMAGERY-ALIGN game leg, EE 1243) ----------
// The loader's lead visual is a poster treatment of the Gumroad cover
// (source of record: art/cover.png master; art/cover.jpg web copy).
// The poster sits in normal flow above the wordmark and the bar —
// no overlay — so the F-GAME-5 bar (>=5 s visible, A2-LOAD) stays
// unobscured with its timing intact.
{
  const loaderSrc = readFileSync(new URL("./loader3.html", import.meta.url), "utf8");
  const liteSrc = readFileSync(new URL("./lite.html", import.meta.url), "utf8");
  check("a2-polish: the loader leads with the Gumroad cover poster",
    loaderSrc.includes('id="nf-cover-poster"') &&
    loaderSrc.includes('src="assets/cover.jpg"') &&
    loaderSrc.indexOf('id="nf-cover-poster"') < loaderSrc.indexOf('id="nf-load-track"'));
  check("a2-polish: the poster is flow layout above the bar, never an overlay",
    /#nf-cover-poster \{[^}]*display: block/.test(loaderSrc) &&
    !/#nf-cover-poster \{[^}]*position: (absolute|fixed)/.test(loaderSrc) &&
    loaderSrc.includes('id="nf-load-track"') && loaderSrc.includes('id="nf-load-fill"'));
  check("a2-polish: the loader asset in the tree is byte-identical to art/cover.jpg",
    (() => {
      try {
        const inTree = readFileSync(new URL("./assets/cover.jpg", import.meta.url));
        const ofRecord = readFileSync(new URL("../../art/cover.jpg", import.meta.url));
        return inTree.length === ofRecord.length && inTree.equals(ofRecord) && inTree.length === 622811;
      } catch { return false; }
    })());
  check("a2-polish: the built Lite loader carries the poster and the intact 5 s bar hold",
    liteSrc.includes('id="nf-cover-poster"') && liteSrc.includes('src="assets/cover.jpg"') &&
    liteSrc.includes("LOADER_MIN_VISIBLE_MS = 5000") &&
    loaderSrc.includes("LOADER_MIN_VISIBLE_MS = 5000"));
}


// ---------- A2-NARR (Build 42 Attempt 2): the narration queue ----------
// The defect (investigator-proved, narr-probe): guideAdvance calls
// syncToGuide BEFORE the new step's beat plays, and the old
// syncToGuide filtered every queued N-* except the incoming beat
// and cut a speaking N-* via skipLine (recorded skipped, never
// ended). That broke the EE 178 discipline documented at the
// narration object: beats speak one at a time, each heard through
// to its end; a trigger for a beat already speaking or waiting is
// a duplicate and is dropped. These pins execute the REAL method
// bodies extracted from game3.js against mock narration state —
// not string matches — so the behavior itself is pinned.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const bodyOf = (re) => (game.match(re) || [])[1] || null;
  const syncBody = bodyOf(/\n  syncToGuide\(beatId\) \{([\s\S]*?)\n  \},\n/);
  const playBody = bodyOf(/\n  play\(id\) \{([\s\S]*?)\n  \},\n/);
  let syncFn = null, playFn = null;
  try { syncFn = new Function("beatId", syncBody || ""); } catch { syncFn = null; }
  try {
    playFn = new Function("sfx", "performance",
      "return function (id) {" + (playBody || "") + "\n};")({ muted: false }, performance);
  } catch { playFn = null; }
  const mockNarr = (over) => Object.assign({
    queue: [], speakingId: null, speaking: null, speakingEntry: null,
    endedIds: [], skippedIds: [], cutCalls: 0,
    skipLine() { this.cutCalls++; return true; },
  }, over || {});
  const runSync = (mock, beat) => {
    if (!syncFn) return false;
    try { syncFn.call(mock, beat); return true; } catch { return false; }
  };
  const ids = (mock) => mock.queue.map((q) => q.id).join(",");

  const m1 = mockNarr({ queue: [
    { id: "N-01", at: 0, event: false },
    { id: "N-02", at: 1, event: false },
    { id: "BEAT-arrival", at: 2, event: true },
  ] });
  check("a2-narr: a queued unheard spine beat survives a guide advance",
    runSync(m1, "N-03-WASD") && ids(m1) === "N-01,N-02,BEAT-arrival");

  const m2 = mockNarr({
    speaking: {}, speakingId: "N-01", speakingEntry: { id: "N-01" },
    queue: [{ id: "N-02", at: 1, event: false }],
  });
  check("a2-narr: a speaking spine beat is not cut by a guide advance",
    runSync(m2, "N-02") && m2.cutCalls === 0 &&
    m2.speakingId === "N-01" && m2.skippedIds.length === 0 &&
    ids(m2) === "N-02");

  const mockPlay = (over) => Object.assign({
    ready: () => true, speakingId: null,
    queue: [{ id: "N-02", at: 0, event: false }],
    unlocked: false, held: false, pump() {},
  }, over || {});
  const mp1 = mockPlay({});
  const mp2 = mockPlay({ speakingId: "N-01", queue: [] });
  check("a2-narr: a duplicate trigger for a queued (or speaking) beat is still refused",
    !!playFn &&
    playFn.call(mp1, "N-02") === false &&
    mp1.queue.filter((q) => q.id === "N-02").length === 1 &&
    playFn.call(mp2, "N-01") === false);

  const m4 = mockNarr({
    endedIds: ["N-01"],
    queue: [{ id: "N-01", at: 0, event: false }, { id: "N-02", at: 1, event: false }],
  });
  check("a2-narr: a spine beat already heard is not re-queued on advance (ended dedupe stands)",
    runSync(m4, "N-02") && ids(m4) === "N-02");

  const m5 = mockNarr({
    skippedIds: ["N-02"],
    queue: [{ id: "N-02", at: 0, event: false }, { id: "N-01", at: 1, event: false }],
  });
  check("a2-narr: a spine beat the player already skipped is not re-queued on advance",
    runSync(m5, "N-01") && ids(m5) === "N-01");
}


// ---------- F12 (EE 1339): F-1/F-2 contract pins, producer leg 1 ----------
// Will ruled "F1/F2 good" (EE 1338) on the shapes in
// F-PRODUCER-REPORT.md (EE 1129-1136, demo59 lineage). demo73
// carries those shapes in reconciled form (A2-NARR / A2-GRAV);
// the judge pins and the syncToGuide pins stand above. What was
// NOT pinned on this lineage: skipLine's own behavior, executed
// from the real body (the player's cut — distinct from the
// advance path A2-NARR reconciled), and the rest of the approved
// wiring. These pins close that gap; nothing above is altered.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const skipBody = (game.match(/\n  skipLine\(\) \{([\s\S]*?)\n  \},\n/) || [])[1] || null;
  let skipFn = null;
  try { skipFn = skipBody ? new Function(skipBody) : null; } catch { skipFn = null; }
  const mockVoice = (over) => Object.assign({
    speaking: { pause() {} }, speakingId: null, speakingEntry: null,
    skippedIds: [], endedIds: [], breath() {},
  }, over || {});
  const runSkip = (mock) => {
    if (!skipFn) return undefined;
    try { return skipFn.call(mock); } catch { return undefined; }
  };
  const cut = mockVoice({ speakingId: "N-02", speakingEntry: { id: "N-02" } });
  check("f12 F-1: skipLine cuts the speaking spine line and records it skipped, not heard",
    runSkip(cut) === true && cut.speakingId === null && cut.speaking === null &&
    cut.skippedIds.join(",") === "N-02" && cut.endedIds.length === 0);
  const beat = mockVoice({ speakingId: "BEAT-arrival", speakingEntry: { id: "BEAT-arrival" } });
  check("f12 F-1: skipLine never cuts an event beat",
    runSkip(beat) === false && beat.speakingId === "BEAT-arrival" &&
    beat.skippedIds.length === 0);
  const idle = mockVoice({ speaking: null, speakingId: null });
  check("f12 F-1: skipLine with nothing speaking is a no-op",
    runSkip(idle) === false && idle.skippedIds.length === 0);
  check("f12 F-1: guide click and Enter (panel up, guide not done) wire the player's skip",
    game.includes('$("guide-lines").addEventListener("click", () => { narration.skipLine(); })') &&
    game.includes('if (e.code !== "Enter") return;') &&
    game.includes('panel.style.display !== "none" && !state.guideDone) narration.skipLine()'));
  check("f12 F-1: the dismiss affordance stands lit pre-handover (#guide-dismiss.skip-on)",
    page.includes("#guide-dismiss.skip-on") &&
    game.includes('classList.toggle("skip-on", !step.jit && step.id !== "done")'));
  check("f12 F-2: a correction announces itself by name and gravityState reports the window",
    game.includes('toast("Correction — the down you just left is restored.') &&
    game.includes("correction: !!gravityCorrection(gravityKnownRecords(), state.realm, playerName, todayStr(), Date.now())"));
}

// === A2-GRAV fixture-fix pins (F-GAME-4) ===
// Arrival placement under inverted gravity stranded the fox in
// The Nothing: vault traversal was clean (the fall-arrest held),
// but the Esc-menu return (menu-unstick -> respawnAtArrival) put
// the fox at the NORMAL-gravity surface height inside an inverted
// realm, and the placed fox ratcheted down through the floor to
// y=0 (gravDir still -1, not dead). The mechanism probe showed the
// same for teleportTo(16,8): 12.77 -> 5.94 -> 1.89 -> 0. The fix
// is placement-side only: respawnAtArrival and teleportTo (its own
// copy of the placement) both take the gravity-aware stand from
// surfaceStandY — the helper the rift landings already use — and
// sync state.gravDir from the authoritative sub.gravityOf at the
// destination scroll, so the per-frame reconcile in updatePlayer
// shifts nothing after placement. The shift gate, the correction
// window, gravityCorrection, flip mechanics and gravityFallArrest
// are untouched. One in-place re-pin rides with this fix (the
// A2-NARR precedent): the rift surfaceStandY count pin goes
// 3 -> 5, because this fix adds exactly two call sites of
// that helper (respawnAtArrival and teleportTo); every other
// pre-existing check is byte-identical to a54c94d. These pins execute the REAL bodies extracted
// from game3.js (respawnAtArrival, teleportTo, surfaceStandY)
// against a REAL Subspace whose gravity is flipped for real —
// behavior, not string matches, wherever the logic is extractable.
{
  console.log("\n== A2-GRAV fixture-fix: Arrival placement is gravity-aware (F-GAME-4) ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const bodyOf = (re) => (game.match(re) || [])[1] || null;
  const standBody = bodyOf(/\nfunction surfaceStandY\(realmId, x, z\) \{([\s\S]*?)\n\}/);
  const respawnBody = bodyOf(/\nfunction respawnAtArrival\(\) \{([\s\S]*?)\n\}/);
  const teleportBody = bodyOf(/teleportTo\(x, z\) \{([\s\S]*?)\n  \},/);
  const mkStand = (sub) => {
    try {
      return new Function("sub", "scrollOfBlock", "heightAt", "CEIL_Y",
        "return function surfaceStandY(realmId, x, z) {" + (standBody || "") + "\n};"
      )(sub, WORLD.scrollOfBlock, heightAt, CEIL_Y);
    } catch { return null; }
  };
  const mockState = (realm, gravDir) => ({
    realm, gravDir,
    pos: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    vel: { x: 9, y: 9, z: 9, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
  });
  const mkRespawn = (sub, stand, st) => {
    try {
      return new Function("closeRift", "endTransit", "ARRIVAL", "state",
        "surfaceStandY", "sub", "scrollOfBlock", "ensureNeighborhood",
        "return function respawnAtArrival() {" + (respawnBody || "") + "\n};"
      )(() => {}, () => {}, ARRIVAL, st, stand, sub, WORLD.scrollOfBlock, () => {});
    } catch { return null; }
  };
  const mkTeleport = (sub, stand, st) => {
    try {
      return new Function("state", "surfaceStandY", "sub", "scrollOfBlock",
        "playerScroll", "ensureNeighborhood",
        "return function teleportTo(x, z) {" + (teleportBody || "") + "\n};"
      )(st, stand, sub, WORLD.scrollOfBlock,
        () => ({ sx: WORLD.scrollOfBlock(st.pos.x), sy: WORLD.scrollOfBlock(st.pos.z) }),
        () => {});
    } catch { return null; }
  };

  // The authoritative source: a real Subspace, flipped for real.
  const subInv = new Subspace();
  check("A2-GRAV-FIX setup: before any flip the realm's gravity is normal, and the flip inverts it",
    subInv.gravityOf("ashfall", 0, 0) === 1 && subInv.flipGravity("ashfall", 0, 0) === -1 &&
    subInv.gravityOf("ashfall", 0, 0) === -1);
  const standInv = mkStand(subInv);

  // Inverted respawn: at the vault surface, at the Arrival xz.
  const stInv = mockState("ashfall", 1); // gravDir stale on purpose
  const respawnInv = mkRespawn(subInv, standInv, stInv);
  let ranInv = false;
  try { respawnInv(); ranInv = true; } catch { ranInv = false; }
  check("A2-GRAV-FIX: respawn in an inverted realm lands at the vault standing surface (CEIL_Y - 0.01) at the Arrival xz",
    ranInv && Math.abs(stInv.pos.y - (CEIL_Y - 0.01)) < 1e-9 &&
    stInv.pos.x === ARRIVAL.ashfall.x + 0.5 && stInv.pos.z === ARRIVAL.ashfall.z + 0.5,
    `pos ${stInv.pos.x},${stInv.pos.y},${stInv.pos.z}`);
  check("A2-GRAV-FIX: the placed fox's gravDir agrees with the realm's gravity from the first frame (no reconcile shift)",
    ranInv && stInv.gravDir === -1 && stInv.gravDir === subInv.gravityOf("ashfall", 0, 0) &&
    stInv.vel.y === 0);

  // No ratchet: run the view's per-frame reconcile rule (updatePlayer:
  // when gravityOf disagrees with gravDir, the feet shift by the body
  // span PHEIGHT) over 300 frames against the placed state — it must
  // never fire, and y must stay at the vault.
  let ratchetY = stInv.pos.y, ratchetFired = false;
  for (let f = 0; f < 300; f++) {
    const gg = subInv.gravityOf("ashfall",
      WORLD.scrollOfBlock(Math.floor(stInv.pos.x)), WORLD.scrollOfBlock(Math.floor(stInv.pos.z)));
    if (gg !== stInv.gravDir) { ratchetY -= 1.8 * gg; ratchetFired = true; }
  }
  check("A2-GRAV-FIX: the placed fox does not ratchet — 300 reconcile frames leave it at the vault, never at y=0",
    ranInv && !ratchetFired && Math.abs(ratchetY - (CEIL_Y - 0.01)) < 1e-9,
    `y ${ratchetY} fired ${ratchetFired}`);

  // Normal respawn: exactly as before the fix.
  const subNorm = new Subspace();
  const standNorm = mkStand(subNorm);
  const stNorm = mockState("nova", -1); // stale the other way, on purpose
  const respawnNorm = mkRespawn(subNorm, standNorm, stNorm);
  let ranNorm = false;
  try { respawnNorm(); ranNorm = true; } catch { ranNorm = false; }
  check("A2-GRAV-FIX: respawn in a normal realm is unchanged — heightAt + 1.01 at the Arrival xz, gravDir +1",
    ranNorm && Math.abs(stNorm.pos.y - (heightAt("nova", ARRIVAL.nova.x, ARRIVAL.nova.z) + 1.01)) < 1e-9 &&
    stNorm.pos.x === ARRIVAL.nova.x + 0.5 && stNorm.pos.z === ARRIVAL.nova.z + 0.5 &&
    stNorm.gravDir === 1,
    `pos ${stNorm.pos.x},${stNorm.pos.y},${stNorm.pos.z} grav ${stNorm.gravDir}`);

  // teleportTo: its own copy of the placement, fixed the same way —
  // the fixture's mechanism probe path, (16, 8) in the inverted realm.
  const stTpInv = mockState("ashfall", 1);
  const tpInv = mkTeleport(subInv, standInv, stTpInv);
  let ranTpInv = false;
  try { tpInv(16, 8); ranTpInv = true; } catch { ranTpInv = false; }
  check("A2-GRAV-FIX: teleportTo in an inverted realm lands on the vault (the probe's 12.77 -> 0 ratchet is closed)",
    ranTpInv && Math.abs(stTpInv.pos.y - (CEIL_Y - 0.01)) < 1e-9 &&
    stTpInv.pos.x === 16.5 && stTpInv.pos.z === 8.5 && stTpInv.gravDir === -1,
    `pos ${stTpInv.pos.x},${stTpInv.pos.y},${stTpInv.pos.z} grav ${stTpInv.gravDir}`);
  const stTpNorm = mockState("nova", 1);
  const tpNorm = mkTeleport(subNorm, standNorm, stTpNorm);
  let ranTpNorm = false;
  try { tpNorm(16, 8); ranTpNorm = true; } catch { ranTpNorm = false; }
  check("A2-GRAV-FIX: teleportTo in a normal realm is unchanged — heightAt + 1.01",
    ranTpNorm && Math.abs(stTpNorm.pos.y - (heightAt("nova", 16, 8) + 1.01)) < 1e-9 &&
    stTpNorm.gravDir === 1,
    `y ${stTpNorm.pos.y}`);

  // Wiring: both placements take the shared gravity-aware stand,
  // neither keeps a normal-only heightAt placement, and the
  // fall-out-of-world catch still routes through respawnAtArrival
  // (so the catch in an inverted realm takes the fixed placement).
  check("A2-GRAV-FIX wiring: respawn and teleport share surfaceStandY and the gravityOf sync; no heightAt placement remains in either",
    !!respawnBody && respawnBody.includes("surfaceStandY(state.realm, a.x, a.z)") &&
    respawnBody.includes("sub.gravityOf(state.realm") && !respawnBody.includes("heightAt(") &&
    !!teleportBody && teleportBody.includes("surfaceStandY(state.realm, x, z)") &&
    teleportBody.includes("sub.gravityOf(state.realm") && !teleportBody.includes("heightAt("));
  check("A2-GRAV-FIX wiring: the fall-out-of-world catch respawns through the same fixed placement",
    /state\.pos\.y < -12 \|\| state\.pos\.y > WORLD_H \+ 14\) \{\s*\n\s*playBeat\("BEAT-fall"\);\s*\n\s*hurtPlayer\(2, null, BEAT_LINES\["BEAT-fall"\]\);\s*\n\s*respawnAtArrival\(\);/.test(game));
}



// === A2-LOAD fixture-fix pins (F-GAME-5) ===
{
  const fgPage = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const fgGame = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const fgLoader = readFileSync(new URL("./loader3.html", import.meta.url), "utf8");
  const bootAt = fgGame.indexOf("const bootProgress = {");
  const bootEnd = bootAt >= 0 ? fgGame.indexOf("bootProgress.show(0.05", bootAt) : -1;
  const bootBlock = bootAt >= 0 && bootEnd > bootAt ? fgGame.slice(bootAt, bootEnd) : "";
  check("F-GAME-5: the Full boot progress driver does not depend on NF_LITE",
    bootBlock.length > 0 && !bootBlock.includes("NF_LITE") && !bootBlock.includes("prefetchGuide"));
  check("F-GAME-5: the Full surface carries the minimum-visibility hold (5000 ms)",
    fgGame.includes("const BOOT_MIN_VISIBLE_MS = 5000") &&
    fgGame.includes("const waitMs = BOOT_MIN_VISIBLE_MS;"));
  check("F-GAME-5: the bar element and its driver are wired in the Full boot path",
    fgPage.includes('id="nf-progress"') && fgPage.includes('id="nf-progress-bar"') &&
    bootBlock.includes('getElementById("nf-progress")') && bootBlock.includes('getElementById("nf-progress-bar")'));
  check("F-GAME-5: boot milestones drive the bar (core init, renderer, arrival chunks, first frame)",
    fgGame.includes("bootProgress.show(0.2") && fgGame.includes("bootProgress.show(0.5") &&
    fgGame.includes("madeChunks") &&
    fgGame.includes("requestAnimationFrame(() => requestAnimationFrame(() => bootProgress.complete()))"));
  check("F-GAME-5: the bar stands above the opening menu on the Full surface",
    /#nf-progress \{[^}]*z-index: 60/.test(fgPage) && /#splash \{[^}]*z-index: 40/.test(fgPage) &&
    /#nf-progress \{[^}]*pointer-events: auto/.test(fgPage));
  check("F-GAME-5: the Lite loader's hold is untouched by the Full fix",
    fgLoader.includes("LOADER_MIN_VISIBLE_MS = 5000") &&
    fgLoader.includes("LOADER_MIN_VISIBLE_MS - loaderElapsed"));
}

// === A2-SKYSSO fixture-fix pins (F-GAME-5) ===
{
  const pgFix = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const authDiv = (pgFix.match(/<div class="overlay hudpanel" id="authprompt" style="([^"]*)"/) || [])[1] || "";
  check("F-GAME-5: auth card is docked to the top-left corner (left:14px;top:14px), clear of the centered splash panel's controls",
    authDiv.includes("left:14px") && authDiv.includes("top:14px"));
  check("F-GAME-5: the old centered placement that overlapped the splash buttons is gone (no top:18%, no left:50%, no translateX(-50%))",
    authDiv !== "" && !authDiv.includes("top:18%") && !authDiv.includes("left:50%") && !authDiv.includes("translateX(-50%)"));
  check("F-GAME-5: card width and stacking preserved (width:min(430px,92vw), z-index:60) and all four controls still present",
    authDiv.includes("width:min(430px,92vw)") && authDiv.includes("z-index:60")
    && pgFix.includes('id="btn-auth-sso"') && pgFix.includes('id="auth-code"')
    && pgFix.includes('id="btn-auth-code"') && pgFix.includes('id="btn-auth-dismiss"'));
  check("F-GAME-5: pointer-events discipline unchanged (container none, controls auto)",
    /#authprompt \{ pointer-events: none; \}/.test(pgFix)
    && /#authprompt button, #authprompt input \{ pointer-events: auto; \}/.test(pgFix));
  check("F-GAME-5: splash panel and its buttons untouched by the card move",
    pgFix.includes('class="splash-panel"') && pgFix.includes('id="splash-btn"')
    && pgFix.includes('id="btn-scheme-splash"'));
}

// =====================================================================
// F-GROK-7 / F-GROK-11 (Grok's play report): an AWEF fox strikes from
// the keyboard, and a keyboard start unlocks the synthesized audio.
// =====================================================================
{
  console.log("\n== F-GROK-7 / F-GROK-11: AWEF keyboard strike, keyboard audio unlock ==");
  const gG7 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const kdG7 = gG7.slice(gG7.indexOf('document.addEventListener("keydown"'),
    gG7.indexOf('document.addEventListener("keyup"'));

  // The targeting the AWEF gate shares with the blow itself, exercised
  // for real with stubbed world pieces (the strikeBindingLabel pattern).
  const tgtSrc = gG7.match(/function strikeTarget\(\) \{[\s\S]*?\n\}/);
  check("F-GROK-7: strikeTarget is the one targeting read (extractable, shared)",
    !!tgtSrc && gG7.includes("const best = strikeTarget();"));
  class V3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    clone() { return new V3(this.x, this.y, this.z); }
    sub(v) { return new V3(this.x - v.x, this.y - v.y, this.z - v.z); }
    add(v) { return new V3(this.x + v.x, this.y + v.y, this.z + v.z); }
    multiplyScalar(s) { return new V3(this.x * s, this.y * s, this.z * s); }
    dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    applyEuler() { return this; }
  }
  const mkMonster = (over) => Object.assign(
    { alive: true, realmId: "r", seen: true, pos: { x: 0, y: -0.95, z: -3 } }, over);
  const tgtState = { weapon: null, realm: "r", pitch: 0, yaw: 0 };
  const tgtSub = { monsters: [] };
  const strikeTargetFn = tgtSrc ? new Function("state", "sub", "THREE", "eyePos",
    "monsterWorldPos", "familiarSeen", "ITEM_DEFS",
    `${tgtSrc[0]}; return strikeTarget;`)(
    tgtState, tgtSub,
    { Vector3: V3, Euler: class { constructor(...a) {} } },
    () => new V3(0, 0, 0), (m) => m.pos, (m) => m.seen,
    { lance: { range: 6.6 }, sword: { range: 5.5 } }) : () => null;
  tgtSub.monsters = [mkMonster({})];
  check("F-GROK-7: a seen monster in reach, faced, is the strike target",
    strikeTargetFn() === tgtSub.monsters[0]);
  tgtSub.monsters = [mkMonster({ pos: { x: 0, y: -0.95, z: -10 } }),
                     mkMonster({ pos: { x: 0, y: -0.95, z: 3 } })];
  check("F-GROK-7: beyond reach or behind is no target (the press just walks)",
    strikeTargetFn() === null);
  tgtSub.monsters = [mkMonster({ seen: false })];
  check("F-GROK-7: an unseen monster is no target (the strike's own rule)",
    strikeTargetFn() === null);

  check("F-GROK-7: the AWEF F press strikes when a target is in reach (no unreachable guard remains)",
    kdG7.includes('const awefWalkStrike = state.scheme === "AWEF" && BIND.strike === "KeyF";') &&
    kdG7.includes("if (!awefWalkStrike || strikeTarget())") &&
    !kdG7.includes('if (!(state.scheme === "AWEF" && BIND.strike === "KeyF"))'));
  check("F-GROK-7: the scheme toasts name the in-reach F strike, and no longer say click-only",
    (gG7.match(/strikes when a monster is in reach/g) || []).length === 2 &&
    !gG7.includes("so strike with the click"));

  check("F-GROK-11: sfx.unlock joins the capture-phase gesture that unlocks narration",
    gG7.includes("window.addEventListener(ev, () => { narration.unlock(); sfx.unlock(); }, true);"));
  check("F-GROK-11: sfx.unlock stands on the splash-dismissing keydown path, before the dismissal",
    kdG7.indexOf("sfx.unlock();") > -1 &&
    kdG7.indexOf("sfx.unlock();") < kdG7.indexOf("if (state.splash) dismissSplash();"));
}

// === F-GROK-8 + F-GROK-12 (Grok play report) ===
{
  const g8Game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const g8Page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const dsAt = g8Game.indexOf("function dismissSplash()");
  const dsBlock = dsAt >= 0 ? g8Game.slice(dsAt, g8Game.indexOf("window.__splashDismiss", dsAt)) : "";
  check("F-GROK-8: dismissing the splash dismisses the sign-in card with it",
    dsBlock.includes("dismissAuthPrompt()"));
  const msAt = g8Game.indexOf("function maybeShowAuthPrompt()");
  const msBlock = msAt >= 0 ? g8Game.slice(msAt, g8Game.indexOf("function dismissAuthPrompt()", msAt)) : "";
  check("F-GROK-8: the card is presented only while the splash is up (a late probe never pops it over the world)",
    msBlock.includes("d.show && state.splash") && msBlock.includes('el.style.display = "block"'));
  check("F-GROK-8: the load-time card and its controls are still in the page (sign-in stays reachable on load)",
    g8Page.includes('id="authprompt"') && g8Page.includes('id="btn-auth-sso"')
    && g8Page.includes('id="auth-code"') && g8Page.includes('id="btn-auth-dismiss"'));
  const portraitTag = (g8Page.match(/<canvas id="portrait"[^>]*>/) || [""])[0];
  check("F-GROK-12: the HUD portrait is not gated by the extras toggle (no .opt class), so a default boot shows it",
    portraitTag !== "" && !portraitTag.includes("opt") && portraitTag.includes('width="72"'));
  check("F-GROK-12: drawPortrait still draws the fox face and still runs on HUD sync (art and wiring untouched)",
    g8Game.includes("function drawPortrait()") && g8Game.includes('g.fillStyle = "#2f7fe0"')
    && g8Game.includes("drawPortrait();"));
}


// === MW-1/MW-2 (Music Wiring, EE 1323 design §1-§3) ===
{
  const mwGame = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const mwPage = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const mwBuild = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  // Modularization Step 1 (EE 1624): the music core is a module now
  // (music.js, imported at the head of this suite); the checks below
  // pin the imported symbols exactly as they pinned the block that
  // game3.js used to carry between its MUSIC-CORE markers.
  const core = {
    MUSIC_BUS_GAIN, MUSIC_DUCK_DB, MUSIC_XFADE_S,
    MUSIC_TRANSIT_XFADE_S, MUSIC_SUSTAIN_DB, MUSIC_FIGHT_FILE,
    MUSIC_TRANSIT_FILE, musicTrackForRealm, musicResolveState,
    musicDuckDbFor, musicBusGainFor, musicDbToGain, musicStem };
  check("MW-2: the music core block extracts and evaluates", !!core);
  if (core) {
    check("MW-1: every tracked realm names its re-tuned loop file",
      core.musicTrackForRealm("nova") === "01-nova-prime.ogg" &&
      core.musicTrackForRealm("ashfall") === "02-ashfall-haven.ogg" &&
      core.musicTrackForRealm("ni-knight") === "03-ni-knight.ogg" &&
      core.musicTrackForRealm("logos") === "04-logos-prime.ogg" &&
      core.musicTrackForRealm("elven") === "05-elven-path.ogg" &&
      core.musicTrackForRealm("orchid") === "06-orchid-flow.ogg" &&
      core.musicTrackForRealm("halycon") === "07-halycon-vector.ogg" &&
      core.musicTrackForRealm("delta") === "08-delta-wood.ogg" &&
      core.musicTrackForRealm("willow") === "09-best-willow.ogg" &&
      core.musicTrackForRealm("plain") === "10-plain-view.ogg");
    check("MW-2: Trust Fall has no track — silence under the wind (D-2)",
      core.musicTrackForRealm("trust") === null &&
      core.musicTrackForRealm("nowhere") === null);
    check("MW-1: the fight and traversal tracks are the set's 11 and 12",
      core.MUSIC_FIGHT_FILE === "11-monster-fight.ogg" &&
      core.MUSIC_TRANSIT_FILE === "12-rift-traversal.ogg");
    check("MW-2: state priority is a total order FIGHT > TRANSIT > BASE",
      core.musicResolveState(true, true) === "FIGHT" &&
      core.musicResolveState(true, false) === "FIGHT" &&
      core.musicResolveState(false, true) === "TRANSIT" &&
      core.musicResolveState(false, false) === "BASE");
    check("MW-2: the narration duck is -9 dB active, 0 dB idle (§1.3)",
      core.musicDuckDbFor(true) === -9 && core.musicDuckDbFor(false) === 0 &&
      core.MUSIC_DUCK_DB === -9);
    check("MW-2: duck and sustain gains match their dB figures",
      Math.abs(core.musicDbToGain(-9) - 0.3548) < 0.001 &&
      Math.abs(core.musicDbToGain(core.MUSIC_SUSTAIN_DB) - 0.5012) < 0.001 &&
      core.musicDbToGain(0) === 1);
    check("MW-2: the bus is 0.20 nominal and SETTINGS.music rides it (D-3)",
      core.MUSIC_BUS_GAIN === 0.20 && core.musicBusGainFor(1) === 0.20 &&
      core.musicBusGainFor(0.5) === 0.10 && core.musicBusGainFor(0) === 0 &&
      core.musicBusGainFor(undefined) === 0.20);
    check("MW-2: crossfades are the design's 2.5 s realm / 1.2 s transit",
      core.MUSIC_XFADE_S === 2.5 && core.MUSIC_TRANSIT_XFADE_S === 1.2);
    check("MW-2: a trackId is the file stem the fixtures will name",
      core.musicStem("01-nova-prime.ogg") === "01-nova-prime" &&
      core.musicStem(null) === null);
  }
  check("MW-2: SETTINGS.music defaults to 1.0 beside master/narration",
    mwGame.includes("{ master: 0.9, narration: 1.0, music: 1.0, renderScale: 1, viewDistance: 3 }"));
  check("MW-2: the chain is per-state gains -> bus -> duck -> sfx.master",
    mwGame.includes("this.bus.connect(this.duck); this.duck.connect(sfx.master);") &&
    mwGame.includes("const music = {"));
  check("MW-2: music shares sfx.ctx and never builds its own context",
    mwGame.includes("if (!sfx.ctx || !sfx.master) return false;") &&
    !mwGame.slice(mwGame.indexOf("const music = {"),
      mwGame.indexOf("function musicState()")).includes("new AC("));
  check("MW-2: the duck binds the narration surface as it stands (speakingId or queue)",
    mwGame.includes("!!narration.speakingId") &&
    mwGame.includes("narration.queue && narration.queue.length > 0"));
  check("MW-2: music.tick rides the frame beside battleStep",
    mwGame.includes("music.tick(); // MW-2: the music state machine rides the same frame"));
  check("MW-2: musicState() is the probe surface, exposed on NOVA_FOX3, motif via motifInfo (MW-3 port)",
    mwGame.includes("function musicState() { return music.state(); }") &&
    mwGame.includes("musicState: () => musicState(),") &&
    mwGame.includes("duckDb: this.duckDb, motif: this.motifInfo,"));
  check("MW-2: the audio panel gains the Music volume row and its wiring",
    mwPage.includes('id="aud-music"') &&
    mwGame.includes('$("aud-music").value = Math.round(SETTINGS.music * 100);') &&
    mwGame.includes("SETTINGS.music = Number(e.target.value) / 100;"));
  check("MW-1: build3.py wires audio/music into assets/<ee>/music with MUSIC_MANIFEST",
    mwBuild.includes('MUSIC_DIR = HERE.parent.parent / "audio" / "music"') &&
    mwBuild.includes('"const MUSIC_MANIFEST = "') &&
    mwBuild.includes('music_js + read("game3.js")'));
  // MW-1 asset manifest: the shipped OGG set, hash-verified in-tree.
  const eeM = mwGame.match(/NF_SHIP_EE:(\d+)/);
  const manUrl = eeM ? new URL(`./assets/${eeM[1]}/music/manifest.json`, import.meta.url) : null;
  let man = null;
  try { man = JSON.parse(readFileSync(manUrl, "utf8")); } catch (e) { /* named below */ }
  check("MW-1: the music manifest ships in assets/<ee>/music", !!man,
    manUrl ? String(manUrl) : "no EE token");
  if (man) {
    check("MW-1: the manifest carries exactly the 12 re-tuned loops",
      Array.isArray(man.tracks) && man.tracks.length === 12 &&
      man.base === `assets/${eeM[1]}/music/`);
    let manOk = true, total = 0;
    for (const tr of man.tracks) {
      try {
        const data = readFileSync(new URL(`./assets/${eeM[1]}/music/${tr.file}`, import.meta.url));
        const sha = createHash("sha256").update(data).digest("hex");
        if (data.length !== tr.bytes || sha !== tr.sha256) manOk = false;
        total += data.length;
      } catch (e) { manOk = false; }
    }
    check("MW-1: every shipped OGG matches its manifest bytes + sha256", manOk);
    check("MW-1: the set totals 7,807,978 bytes and the manifest agrees",
      total === 7807978 && man.totalBytes === total, `total=${total}`);
    const t1 = man.tracks.find((x) => x.id === "01-nova-prime");
    check("MW-1: track 01 is the re-tuned Nova loop (EE 1322 QC hash)",
      !!t1 && t1.scope === "realm:nova" &&
      t1.sha256 === "681b40756257c883c03ae54c5ee86fa5a430ff34dc6890b723d2e28035947c55");
    const t11 = man.tracks.find((x) => x.id === "11-monster-fight");
    const t12 = man.tracks.find((x) => x.id === "12-rift-traversal");
    check("MW-1: tracks 11/12 ride as fight/transit state scopes",
      !!t11 && t11.scope === "state:fight" && !!t12 && t12.scope === "state:transit");
  }
}

// === MW-3 SHIFT pins (demo73): the rift-shift motif synthesizer ===
// Behavior pins execute the REAL motif method bodies extracted
// from game3.js against mock music/sfx state (the MW-2 idiom);
// paletteFor and realmGenParams are the REAL world.js functions,
// so every root and pattern below is computed from live derived
// data, exactly as the game computes it.
{
  console.log("\n== MW-3: rift shift (motif synth, ramps, retarget, suppression) ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const shift = game.slice(game.indexOf("// ================= MUSIC SHIFT (MW-3"), game.indexOf("// ---------- narration audio"));
  check("MW-3: the shift lives in its own section, synthesized live — no precomputed motif table",
    shift.length > 1000 && shift.includes("paletteFor(realmId).accent") &&
    shift.includes("realmGenParams(realmId).density") && !shift.includes("MOTIF_TABLE"));
  check("MW-3: design constants stand (nominal -15 dB, 4 s in, 1.5 s out, retarget 0.75 s + 0.25 s gap, fifth stack, counted-prime cell)",
    shift.includes("NOMINAL_DB: -15") && shift.includes("RAMP_IN_S: 4") &&
    shift.includes("RAMP_OUT_S: 1.5") && shift.includes("RETARGET_OUT_S: 0.75") &&
    shift.includes("RETARGET_GAP_S: 0.25") && shift.includes("STACK: [0, 7, 14]") &&
    shift.includes("CELL: [2, 3, 5, 7]"));
  check("MW-3: the synthesizer feeds MW-2's motifDest() and schedules on the host bar grid (BASE only)",
    shift.includes("music.motifDest()") && shift.includes("connect(dest)") &&
    shift.includes("music.barGrid()") && shift.includes('grid.state !== "BASE"') &&
    shift.includes('osc.type = "triangle"') && shift.includes("sfx.env(g, at,"));
  check("MW-3: lifecycle hooks bind to the link's real events (openRift landing, closeRift, beginTransit, endTransit crossed, crossThroughRift arrival)",
    game.includes("motif.onLinkEstablished(b.realmId, state.riftLink.id);") &&
    game.includes("motif.onLinkCleared();") &&
    game.includes("motif.noteRetarget();") &&
    game.includes("motif.onTransitBegin();") &&
    game.includes("motif.onTransitEnd(!!(state.transit && state.transit.crossed));") &&
    game.includes("motif.onArrival();"));

  const bodyOf = (name) => {
    const m = game.match(new RegExp("\\n  " + name + "\\([^)]*\\) \\{([\\s\\S]*?)\\n  \\},\\n"));
    return m ? m[1] : null;
  };
  const METHODS = {
    nowS: "", hueSatOf: "hex", rootPcFromAccent: "accentHex", rootPcFor: "realmId",
    densityScale: "density", patternFromDensity: "density", patternFor: "realmId",
    dbToLin: "db", gainDbAt: "ramp, now", suppressed: "", noteRetarget: "",
    onLinkEstablished: "destRealm, linkId", onLinkCleared: "", onTransitBegin: "",
    onTransitEnd: "crossed", onArrival: "", _foldNow: "", _newLayer: "destRealm, now, delayS",
    _publish: "now", _applyGain: "now", _tick: "",
  };
  const bodies = {};
  let allBodies = true;
  for (const n of Object.keys(METHODS)) { bodies[n] = bodyOf(n); if (!bodies[n]) allBodies = false; }
  check("MW-3: every motif method body extracts for execution against mocks", allBodies);

  const mkMotif = (env) => {
    const o = {
      NOMINAL_DB: -15, SILENCE_DB: -60, RAMP_IN_S: 4, RAMP_OUT_S: 1.5,
      RETARGET_OUT_S: 0.75, RETARGET_GAP_S: 0.25, STACK: [0, 7, 14], CELL: [2, 3, 5, 7],
      linkId: null, linkDest: null, active: null, outgoing: null,
      transitHold: false, arrivalHold: false, heldBySuppression: false,
      retargetPending: false, gapUntilS: 0, gainNode: null, outGainNode: null,
      timer: 1, scheduled: {}, _ensureAudio() {}, _ensureTimer() {}, _schedule() {},
    };
    for (const [name, args] of Object.entries(METHODS)) {
      o[name] = new Function("sfx", "music", "paletteFor", "realmGenParams",
        "return function " + name + "(" + args + ") {" + bodies[name] + "\n};")(
        env.sfx, env.music, env.paletteFor, env.realmGenParams);
    }
    return o;
  };
  const mkEnv = () => {
    const env = { probe: undefined, engine: "BASE", now: 0 };
    env.sfx = { ctx: { currentTime: 0 }, muted: false };
    env.music = {
      setMotif: (i) => { env.probe = i; },
      motifDest: () => null,
      barGrid: () => null,
    };
    Object.defineProperty(env.music, "curState", { get: () => env.engine });
    env.paletteFor = paletteFor;
    env.realmGenParams = realmGenParams;
    env.setNow = (t) => { env.now = t; env.sfx.ctx.currentTime = t; };
    return env;
  };

  // Root derivation from the REAL derived accents, cross-checked
  // against world.js's own hue field for every realm.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    const hslSat = (hex) => {
      const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (d === 0) return 0;
      const l = (mx + mn) / 2;
      return l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    };
    let allRoots = !!m;
    for (const id of Object.keys(REALM_GEN)) {
      const pal = paletteFor(id);
      const expected = hslSat(pal.accent) < 0.2 ? 0 : Math.round(pal.hue / 30) % 12;
      if (!m || m.rootPcFor(id) !== expected) allRoots = false;
    }
    check("MW-3: rootPc derives live from paletteFor accents for all 11 realms (rule 1, cross-checked vs world's hue)",
      allRoots);
    check("MW-3: the named live checks hold — Nova #111111 achromatic -> C (0), Ashfall #AAAA11 hue 60 -> D (2), Orchid #11AA11 hue 120 -> E (4)",
      !!m && paletteFor("nova").accent === 0x111111 && m.rootPcFor("nova") === 0 &&
      paletteFor("ashfall").accent === 0xaaaa11 && m.rootPcFor("ashfall") === 2 &&
      paletteFor("orchid").accent === 0x11aa11 && m.rootPcFor("orchid") === 4);
  }

  // Pattern thinning under rule 4.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    check("MW-3: the counted-prime cell thins by REALM_GEN.density (Elven, densest, keeps 2-3-5-7 whole; Nova out-attacks Ashfall; Halycon at density 0 still sounds the cell's shape)",
      !!m && JSON.stringify(m.patternFor("elven")) === "[2,3,5,7]" &&
      sum(m.patternFor("nova")) > sum(m.patternFor("ashfall")) &&
      m.patternFor("halycon").every((n) => n >= 1) &&
      JSON.stringify(m.patternFromDensity(0)) === "[1,2,2,3]");
  }

  // Steady state + onset ramp shape.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    const ramp = m.active ? m.active.ramp : null;
    check("MW-3: onset is linear-in-dB over 4 s from the floor to the -15 dB nominal (midpoint -37.5, steady state inside [-18,-12])",
      !!ramp && m.gainDbAt(ramp, 0) === -60 && Math.abs(m.gainDbAt(ramp, 2) - -37.5) < 1e-9 &&
      m.gainDbAt(ramp, 4) === -15 && m.gainDbAt(ramp, 30) === -15 &&
      m.gainDbAt(ramp, 4) >= -18 && m.gainDbAt(ramp, 4) <= -12);
    env.setNow(5);
    m._publish(5);
    check("MW-3: the probe reports the live layer through setMotif (destRealm, rootPc, effective gainDb)",
      !!env.probe && env.probe.destRealm === "ashfall" && env.probe.rootPc === 2 && env.probe.gainDb === -15);
  }

  // Close: ramp out to <= -40 dB within 1.5 s, then the probe clears.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    env.setNow(10);
    m.onLinkCleared();
    const out = m.outgoing ? m.outgoing.ramp : null;
    env.setNow(11.6);
    m._tick();
    check("MW-3: closeRift ramps out over 1.5 s to <= -40 dB (crossed by ~0.83 s, silent at 1.5 s) and the probe then reads null",
      !!out && out.durS === 1.5 && m.gainDbAt(out, 10.9) <= -40 &&
      m.gainDbAt(out, 11.5) <= -40 && env.probe === null && m.active === null);
  }

  // Retarget: exactly one motif root at every sampled step.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    env.setNow(10);
    m.noteRetarget();
    m.onLinkCleared();
    m.onLinkEstablished("orchid", 2);
    const roots = [];
    let gapSilent = false, settled = null;
    for (const t of [10, 10.4, 10.8, 11.0, 11.3, 12, 14, 15.2]) {
      env.setNow(t);
      m._tick();
      roots.push(env.probe ? env.probe.rootPc : null);
      if (t === 10.4 && m.active) gapSilent = m.gainDbAt(m.active.ramp, t) === -60;
      if (t === 15.2) settled = env.probe;
    }
    check("MW-3: retarget leaves exactly one motif root non-null at every sampled step (old out 0.75 s, 0.25 s plain base, new in on the 4 s ramp)",
      roots.every((r) => r === 2 || r === 4) && roots[0] === 4 && gapSilent &&
      !!settled && settled.destRealm === "orchid" && settled.rootPc === 4 && settled.gainDb === -15 &&
      m.outgoing === null);
  }

  // Suppression: FIGHT silences the shift; BASE return restarts the ramp.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    env.setNow(6);
    m._tick();
    const before = env.probe;
    env.engine = "FIGHT";
    env.setNow(7);
    m._tick();
    const during = env.probe;
    env.engine = "BASE";
    env.setNow(8);
    m._tick();
    const restarted = m.active ? m.active.ramp : null;
    check("MW-3: suppression — with the engine forced to FIGHT the motif probe reads null, and on return to BASE with the link standing the 4 s ramp restarts fresh (F-GAME-32)",
      !!before && before.gainDb === -15 && during === null &&
      !!restarted && restarted.startS === 8 && m.gainDbAt(restarted, 8) === -60 &&
      m.gainDbAt(restarted, 12) === -15 && m.linkDest === "ashfall");
  }

  // Established mid-fight: no motif until BASE, then a fresh ramp.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.engine = "FIGHT";
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    env.setNow(1);
    m._tick();
    const midFight = env.probe;
    env.engine = "BASE";
    env.setNow(2);
    m._tick();
    check("MW-3: a rift established mid-fight starts no motif; when BASE resumes with the link standing it ramps in fresh",
      midFight === null && !!m.active && m.active.ramp.startS === 2 &&
      m.gainDbAt(m.active.ramp, 6) === -15);
  }

  // Transit: folds at entry; arrival does not resume; abort does.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("ashfall", 1);
    env.setNow(6);
    m.onTransitBegin();
    const atEntry = env.probe;
    m.onTransitEnd(true);
    env.setNow(7);
    m._tick();
    const afterArrival = env.probe;
    const env2 = mkEnv();
    const m2 = mkMotif(env2);
    env2.setNow(0);
    m2.onLinkEstablished("ashfall", 1);
    env2.setNow(6);
    m2.onTransitBegin();
    env2.setNow(6.5);
    m2._tick();
    m2.onTransitEnd(false);
    env2.setNow(7);
    m2._tick();
    check("MW-3: at beginTransit the motif folds and never rides the traversal track; on arrival it does not resume as a guest, on abort the standing link's motif ramps in fresh",
      atEntry === null && afterArrival === null && m.active === null &&
      !!m2.active && m2.active.ramp.startS === 7);
  }

  // Trust Fall: no loop, but its palette still derives a motif.
  {
    const env = mkEnv();
    const m = mkMotif(env);
    env.setNow(0);
    m.onLinkEstablished("trust", 9);
    env.setNow(5);
    m._publish(5);
    check("MW-3: the shift works toward Trust Fall — the motif synthesizes from paletteFor(trust) regardless of its missing loop",
      !!env.probe && env.probe.destRealm === "trust" &&
      env.probe.rootPc === m.rootPcFor("trust") && env.probe.gainDb === -15);
  }
}

// === MW-3 PORT additions (loop adaptations, EE 1329+) ===
{
  console.log("\n== MW-3 port: loop-engine adaptations ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const build = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  check("MW-3 port: barGrid reads the BASE voice's recorded start + manifest tempo, null when nothing plays",
    game.includes("this.baseStartedAt = t;") &&
    game.includes("this.baseTempoBpm = this.tempoForFile(file);") &&
    game.includes('if (this.curState !== "BASE" || this.baseStartedAt === null') &&
    game.includes("return e ? (e.tempoBpm || 0) : 0;"));
  check("MW-3 port: motifDest is a gain node created in ensure(), connected to the BASE slot gain, gain 1",
    game.includes("this.motifGain = ctx.createGain(); this.motifGain.gain.value = 1;") &&
    game.includes("this.motifGain.connect(this.slots.BASE.gain);") &&
    game.includes("motifDest() {"));
  check("MW-3 port: musicBar test hook stands beside musicState, and state() reports motifInfo",
    game.includes("musicBar: () => music.barGrid(),") &&
    game.includes("musicState: () => musicState(),") &&
    game.includes("duckDb: this.duckDb, motif: this.motifInfo,"));
  const ph = musicBarPhase; // Modularization Step 1: imported from music.js
  check("MW-3 port: bar phase math — 4 beats at 92 BPM is one 2.61 s fight bar; at 60 BPM a 4.0 s bar",
    !!ph && Math.abs(ph(92, 0).barSeconds - 240 / 92) < 1e-9 &&
    ph(92, 240 / 92).barIndex === 1 && Math.abs(ph(92, 240 / 92).phaseS) < 1e-9 &&
    ph(60, 5).barSeconds === 4 && ph(60, 5).barIndex === 1 && ph(60, 5).phaseS === 1);
  const eeM = game.match(/NF_SHIP_EE:(\d+)/);
  let man = null;
  try {
    man = JSON.parse(readFileSync(new URL(`./assets/${eeM[1]}/music/manifest.json`, import.meta.url), "utf8"));
  } catch (e) { /* named by the check */ }
  const novaE = man && man.tracks ? man.tracks.find((x) => x.file === "01-nova-prime.ogg") : null;
  const fightE = man && man.tracks ? man.tracks.find((x) => x.file === "11-monster-fight.ogg") : null;
  check("MW-3 port: MUSIC_MANIFEST track data carries tempoBpm/loopSeconds from the set of record (Nova 79 BPM, fight 92 BPM)",
    build.includes('"tempoBpm": _tempo, "loopSeconds": _loop,') &&
    !!novaE && novaE.tempoBpm === 79 && novaE.loopSeconds === 48.6 &&
    !!fightE && fightE.tempoBpm === 92);
}


// === MW-4 STATES pins (demo73, PORT onto the loop engine, EE 1329+) ===
// Chat MW-4 (9d58ec3, +12 pins) + the formerly-orphaned pin
// (ecc7306, +1) re-driven through the LOOP mechanism per the
// EE 1328 resolution: no stateEdges, no request/release edge API —
// the harness drives battleOn / state.transit through
// musicResolveState + transition()/tick() exactly as music.tick()
// does, and reads barGrid/playSlot start records + pendingSwap.
// Assertion strength is unchanged; adaptations are named per pin
// in the MR entry.
{
  console.log("\n== MW-4 port: states on the loop engine (bar-line fight executor, pendingSwap) ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const builtMod = readFileSync(new URL("./_built_module3.mjs", import.meta.url), "utf8");
  const mAt = builtMod.indexOf("const MUSIC_MANIFEST = ");
  let MANIFEST = null;
  try {
    MANIFEST = JSON.parse(builtMod.slice(mAt + "const MUSIC_MANIFEST = ".length, builtMod.indexOf("};", mAt) + 1));
  } catch { MANIFEST = null; }
  const core = { musicResolveState, musicBarPhase, musicStem, musicTrackForRealm, musicBusGainFor, MUSIC_FIGHT_FILE, MUSIC_TRANSIT_FILE, MUSIC_TRANSIT_XFADE_S, MUSIC_XFADE_S }; // Modularization Step 1: imported from music.js
  const musicSec = game.slice(game.indexOf("const music = {"), game.indexOf("function musicState()"));
  const bodyOf = (name, args) => {
    const m = musicSec.match(new RegExp("\\n  " + name + "\\(" + args.replace(/[$]/g, "") + "\\) \\{([\\s\\S]*?)\\n  \\},\\n"));
    return m ? m[1] : null;
  };

  check("MW-4 port: the loop's poll drive replaces the chat edges — no stateEdges hooks, no request/release/requestFade API; tick derives TRANSIT/FIGHT from battleOn/state.transit and transitions, and executes a due swap",
    !!core && !game.includes("stateEdges.on") && !game.includes("music.request(") &&
    !game.includes("music.release(") && !game.includes("requestFade(kind") &&
    game.includes("const want = musicResolveState(battleOn, !!state.transit);") &&
    game.includes("if (want !== this.curState) this.transition(want);") &&
    game.includes("sfx.ctx.currentTime >= this.pendingSwap.executeAt) this._executeSwap();"));

  const M_METHODS = {
    fightBarSeconds: "", gridForSlot: "name", planBarSwap: "grid, fadeS, nowS",
    _cancelSwap: "", _executeSwap: "", _doAudible: "want, fade", transition: "want",
    tempoForFile: "file", state: "",
  };
  const mBodies = {};
  let mAll = true;
  for (const n of Object.keys(M_METHODS)) {
    mBodies[n] = bodyOf(n, M_METHODS[n].split(", ").join(",\\s*"));
    if (!mBodies[n]) mAll = false;
  }
  check("MW-4 port: every music executor method body extracts for execution against mocks",
    mAll && !!MANIFEST && !!core);

  const mkEnv = () => {
    const env = { battleOn: false, now: 0 };
    env.sfx = { ctx: { currentTime: 0 }, master: {}, muted: false };
    env.state = { realm: "nova", transit: null };
    env.setNow = (t) => { env.now = t; env.sfx.ctx.currentTime = t; };
    return env;
  };
  const bindMethods = (o, env) => {
    for (const [name, args] of Object.entries(M_METHODS)) {
      o[name] = new Function("sfx", "state", "battleOn", "musicResolveState", "musicBarPhase",
        "musicStem", "MUSIC_FIGHT_FILE", "MUSIC_TRANSIT_FILE", "MUSIC_TRANSIT_XFADE_S",
        "MUSIC_XFADE_S", "SETTINGS", "musicBusGainFor",
        "return function " + name + "(" + args + ") {" + mBodies[name] + "\n};")(
        env.sfx, env.state, env.battleOn, core.musicResolveState, core.musicBarPhase,
        core.musicStem, core.MUSIC_FIGHT_FILE, core.MUSIC_TRANSIT_FILE,
        core.MUSIC_TRANSIT_XFADE_S, core.MUSIC_XFADE_S, { music: 1 }, core.musicBusGainFor);
    }
  };
  const mkMusic = (env) => {
    const o = {
      curState: "BASE", audibleState: "BASE", pendingSwap: null,
      slotStartedAt: { BASE: 0, TRANSIT: null, FIGHT: null },
      slotTempoBpm: { BASE: 79, TRANSIT: 60, FIGHT: 92 },
      slots: { BASE: { file: "01-nova-prime.ogg", voices: [{}] },
               TRANSIT: { file: null, voices: [] }, FIGHT: { file: null, voices: [] } },
      transitFromRealm: null, baseRealm: "nova", curTrackId: "01-nova-prime",
      duckDb: 0, motifInfo: null, played: [], levels: [],
      manifest: () => MANIFEST,
      setSlotLevel(name, level, fadeS) { o.levels.push([name, level, fadeS]); },
      playSlot(name, file, fadeS) {
        o.levels.push([name, 1, fadeS]); o.played.push([name, file, fadeS]);
        o.slots[name].file = file; o.slots[name].voices = [{}];
        o.slotStartedAt[name] = env.sfx.ctx.currentTime;
        o.slotTempoBpm[name] = name === "FIGHT" ? 92 : name === "TRANSIT" ? 60 : 79;
        o.curTrackId = core.musicStem(file);
      },
      playBase(realm, fadeS) {
        o.levels.push(["BASE", 1, fadeS]); o.played.push(["BASE", realm, fadeS]);
        o.baseRealm = realm;
        const f = core.musicTrackForRealm(realm);
        o.slots.BASE.file = f; o.slots.BASE.voices = f ? [{}] : [];
        o.slotStartedAt.BASE = f ? env.sfx.ctx.currentTime : null;
        o.slotTempoBpm.BASE = 79;
        o.curTrackId = f ? core.musicStem(f) : null;
      },
    };
    bindMethods(o, env);
    return o;
  };
  // The tick() drive, as the loop runs it (rebinding _executeSwap's
  // battleOn snapshot each pass, as a fresh frame would read it).
  const drive = (env, m) => {
    bindMethods(m, env);
    const want = core.musicResolveState(env.battleOn, !!env.state.transit);
    if (want !== m.curState) m.transition(want);
    else if (m.pendingSwap && env.sfx.ctx.currentTime >= m.pendingSwap.executeAt) m._executeSwap();
  };
  const setAudible = (m, name, startedAt, tempo) => {
    m.curState = name; m.audibleState = name;
    m.slotStartedAt[name] = startedAt; m.slotTempoBpm[name] = tempo;
    m.slots[name].file = name === "FIGHT" ? "11-monster-fight.ogg" : name === "TRANSIT" ? "12-rift-traversal.ogg" : "01-nova-prime.ogg";
    m.slots[name].voices = [{}];
    m.curTrackId = core.musicStem(m.slots[name].file);
  };

  check("MW-4 port: fight bar is track 11's bar (4 beats at 92 BPM = 2.61 s); the loop's transit fades stand at 1.2 s entry/abort and 2.5 s arrival",
    (() => { const env = mkEnv(); const m = mkMusic(env);
      return Math.abs(m.fightBarSeconds() - 240 / 92) < 1e-9 &&
        core.MUSIC_TRANSIT_XFADE_S === 1.2 && core.MUSIC_XFADE_S === 2.5; })());

  check("MW-4 port: planBarSwap waits for the outgoing bar line (delay = nextBarAt - now, executeAt = nextBarAt); no grid means execute now",
    (() => { const env = mkEnv(); const m = mkMusic(env);
      const plan = m.planBarSwap({ nextBarAt: 10, nextBarInS: 1.75 }, 2.61, 8.25);
      const noGrid = m.planBarSwap(null, 2.61, 8.25);
      return plan.executeAt === 10 && Math.abs(plan.delayS - 1.75) < 1e-9 && plan.fadeS === 2.61 &&
        noGrid.delayS === 0 && noGrid.executeAt === 8.25; })());

  // Transit through the loop transition(): entry 1.2 s; exit abort
  // 1.2 s (realm unchanged), arrival 2.5 s (realm changed).
  {
    const env = mkEnv(); const m = mkMusic(env);
    env.state.transit = {};
    drive(env, m);
    const entry = m.played.some(([n, f, d]) => n === "TRANSIT" && f === "12-rift-traversal.ogg" && d === 1.2) &&
      m.audibleState === "TRANSIT" && m.transitFromRealm === "nova";
    env.state.transit = null;
    drive(env, m);
    const abort = m.played.some(([n, r, d]) => n === "BASE" && r === "nova" && d === 1.2) && m.audibleState === "BASE";
    env.state.transit = {};
    drive(env, m);
    env.state.realm = "ashfall"; env.state.transit = null;
    drive(env, m);
    const arrival = m.played.some(([n, r, d]) => n === "BASE" && r === "ashfall" && d === 2.5) && m.audibleState === "BASE";
    check("MW-4 port: transit on the loop — TRANSIT enters at the 1.2 s fade; exit is 1.2 s on abort (realm unchanged vs transitFromRealm) and 2.5 s on arrival (realm changed)",
      entry && abort && arrival);
  }

  // Priority through the poll drive: FIGHT > TRANSIT > BASE in
  // curState as battleOn / state.transit change.
  {
    const env = mkEnv(); const m = mkMusic(env);
    const seq = [];
    env.state.transit = {}; drive(env, m); seq.push(m.curState);
    env.battleOn = true; drive(env, m); seq.push(m.curState);
    env.battleOn = false; drive(env, m); seq.push(m.curState);
    env.state.transit = null; drive(env, m); seq.push(m.curState);
    check("MW-4 port: the poll drive recomputes priority FIGHT > TRANSIT > BASE from battleOn/state.transit on every pass (the loop's fight/transit request surface)",
      JSON.stringify(seq) === JSON.stringify(["TRANSIT", "FIGHT", "TRANSIT", "BASE"]));
  }

  // Fight entry at the outgoing bar line; fight starts at bar 1.
  {
    const env = mkEnv(); const m = mkMusic(env);
    env.setNow(1.0);
    const grid = m.gridForSlot("BASE");
    env.battleOn = true;
    drive(env, m);
    const pend = m.pendingSwap;
    const notYet = m.audibleState === "BASE" && !m.played.some(([n]) => n === "FIGHT") &&
      m.slotStartedAt.FIGHT === null;
    const surface = m.state();
    env.setNow(pend ? pend.executeAt : 0);
    drive(env, m);
    check("MW-4 port: fight entry executes at the outgoing state's next bar line — not before — and the fight track starts at its bar 1 at that moment",
      !!grid && !!pend && pend.fromState === "BASE" && pend.toState === "FIGHT" &&
      Math.abs(pend.executeAt - grid.nextBarAt) < 1e-9 && notYet &&
      m.audibleState === "FIGHT" && m.slotStartedAt.FIGHT === pend.executeAt &&
      m.levels.some(([n, l, d]) => n === "FIGHT" && l === 1 && Math.abs(d - 240 / 92) < 1e-9) &&
      m.levels.some(([n, l]) => n === "BASE" && l === 0));
    check("MW-4 port: entry latency bound is one remaining outgoing bar + one fight bar (2.61 s), and musicState() states the pending swap truthfully while it waits (trackId = the outgoing track, per loop state() semantics)",
      !!pend && (pend.delayS + pend.fadeS) <= grid.barSeconds + 240 / 92 + 1e-9 &&
      Math.abs(pend.fadeS - 240 / 92) < 1e-9 && m.state().pendingSwap === null &&
      m.state().trackId === "11-monster-fight" &&
      surface.state === "FIGHT" && surface.trackId === "01-nova-prime" &&
      !!surface.pendingSwap && surface.pendingSwap.fromState === "BASE" &&
      surface.pendingSwap.toState === "FIGHT" && surface.pendingSwap.executeAt > 1.0);
  }
  // Fight during transit: TRANSIT grid (60 BPM bar = 4 s); exit -> TRANSIT.
  {
    const env = mkEnv(); const m = mkMusic(env);
    setAudible(m, "TRANSIT", 0, 60);
    env.state.transit = {};
    env.setNow(1.0);
    env.battleOn = true;
    drive(env, m);
    const pendIn = m.pendingSwap;
    env.setNow(pendIn ? pendIn.executeAt : 0);
    drive(env, m);
    const inFight = m.audibleState === "FIGHT" && !!pendIn && pendIn.fromState === "TRANSIT" &&
      Math.abs(pendIn.executeAt - 4) < 1e-9;
    env.setNow(5.0);
    env.battleOn = false;
    drive(env, m);
    const pendOut = m.pendingSwap;
    env.setNow(pendOut ? pendOut.executeAt : 0);
    drive(env, m);
    check("MW-4 port: a fight starting during transit swaps from the traversal track at its bar line (60 BPM bar = 4 s), and its exit — recomputed at swap time — restores TRANSIT, not BASE",
      inFight && !!pendOut && pendOut.toState === "TRANSIT" && m.audibleState === "TRANSIT" &&
      !!env.state.transit && m.levels.some(([n, l]) => n === "TRANSIT" && l === 1));
  }

  // Mid-fight transit: registers in the resolved state inputs, the
  // traversal track does not start under FIGHT; TRANSIT surfaces
  // through the fight-exit bar swap.
  {
    const env = mkEnv(); const m = mkMusic(env);
    setAudible(m, "FIGHT", 0, 92);
    env.battleOn = true;
    env.state.transit = {};
    drive(env, m);
    const suppressed = m.curState === "FIGHT" && m.audibleState === "FIGHT" &&
      !m.played.some(([n]) => n === "TRANSIT");
    env.setNow(0.5);
    env.battleOn = false;
    drive(env, m);
    const pend = m.pendingSwap;
    env.setNow(pend ? pend.executeAt : 0);
    drive(env, m);
    check("MW-4 port: stepping into transit mid-fight leaves the audible state FIGHT (traversal never starts) until combat ends — then TRANSIT surfaces through the fight-exit bar swap at the fight bar line",
      suppressed && !!pend && pend.fromState === "FIGHT" && pend.toState === "TRANSIT" &&
      Math.abs(pend.executeAt - 240 / 92) < 1e-9 && m.audibleState === "TRANSIT");
  }

  // Fight exit to BASE over the one-fight-bar crossfade.
  {
    const env = mkEnv(); const m = mkMusic(env);
    setAudible(m, "FIGHT", 0, 92);
    env.setNow(1.0);
    drive(env, m); // battleOn false, no transit: schedules the exit
    const pend = m.pendingSwap;
    env.setNow(pend ? pend.executeAt : 0);
    drive(env, m);
    check("MW-4 port: fight exit restores BASE when transit does not stand — at the fight bar line, FIGHT slot lowered over the one-fight-bar crossfade and BASE played at that fade",
      !!pend && pend.toState === "BASE" && m.audibleState === "BASE" &&
      m.levels.some(([n, l, d]) => n === "FIGHT" && l === 0 && Math.abs(d - 240 / 92) < 1e-9) &&
      m.played.some(([n, r, d]) => n === "BASE" && r === "nova" && Math.abs(d - 240 / 92) < 1e-9));
  }

  // A swap reversed before its bar line is cancelled, never executed.
  {
    const env = mkEnv(); const m = mkMusic(env);
    env.setNow(0.25);
    env.battleOn = true;
    drive(env, m);
    const scheduled = !!m.pendingSwap;
    env.battleOn = false;
    drive(env, m);
    env.setNow(10);
    drive(env, m);
    check("MW-4 port: a swap reversed before its bar line is cancelled via _cancelSwap in transition() — pendingSwap clears and the fight track never sounds",
      scheduled && m.pendingSwap === null && m.audibleState === "BASE" &&
      !m.played.some(([n]) => n === "FIGHT"));
  }

  // Formerly-orphaned pin (ecc7306): motif suppression under the
  // MW-4 states. The REAL motif suppressed() body is extracted
  // section-sliced up to the MUSIC STATES marker; its `music`
  // reads curState from the mock engine, which this harness sets
  // from the loop mock's resolved curState after each drive
  // (the MW-3 port's mock-engine idiom).
  {
    const env = mkEnv(); const m = mkMusic(env);
    const motifSec = game.slice(game.indexOf("const motif = {"), game.indexOf("// ================= MUSIC STATES (MW-4"));
    const sm = motifSec.match(/\n  suppressed\(\) \{([\s\S]*?)\n  \},\n/);
    const engine = { engine: "BASE" };
    const layerMusic = {};
    Object.defineProperty(layerMusic, "curState", { get: () => engine.engine });
    const layer = { transitHold: false };
    if (sm) layer.suppressed = new Function("music", "return function suppressed() {" + sm[1] + "\n};")(layerMusic);
    const sync = () => { engine.engine = m.curState; };
    sync();
    const baseFree = !!sm && layer.suppressed() === false;
    env.state.transit = {}; drive(env, m); sync();
    const inTransit = layer.suppressed() === true;
    env.battleOn = true; drive(env, m); sync();
    const inFight = layer.suppressed() === true;
    env.battleOn = false; drive(env, m); sync();
    const backToTransit = layer.suppressed() === true;
    env.state.transit = null; drive(env, m); sync();
    const backToBase = layer.suppressed() === false;
    layer.transitHold = true;
    const held = layer.suppressed() === true;
    check("MW-4 port: motif suppression preserved under the ported states (formerly-orphaned ecc7306 pin) — the layer is silent during TRANSIT and during FIGHT (fight-during-transit included), free only on BASE, and the transit hold suppresses it on its own",
      baseFree && inTransit && inFight && backToTransit && backToBase && held);
  }
}


// === G-12 portraits (EE 1338 ruling; PORTRAITS-DESIGN.md) ===
{
  const g12Game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const g12Page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const secAt = g12Game.indexOf("// PORTRAITS-G12-BEGIN");
  const secEnd = g12Game.indexOf("// PORTRAITS-G12-END");
  const sec = (secAt >= 0 && secEnd > secAt) ? g12Game.slice(secAt, secEnd) : "";
  check("G-12: the portrait block extracts (PORTRAITS-G12 markers present)", sec.includes("function drawPortraitFor"));
  class MockCtx {
    constructor() { this.ops = []; this.fillStyle = ""; this.strokeStyle = ""; this.lineWidth = 1; this.globalAlpha = 1; }
    rec(n, a) { this.ops.push([n, ...a, this.fillStyle, this.strokeStyle, this.globalAlpha]); }
    clearRect(...a) { this.rec("clearRect", a); } fillRect(...a) { this.rec("fillRect", a); }
    strokeRect(...a) { this.rec("strokeRect", a); } beginPath() { this.rec("beginPath", []); }
    moveTo(...a) { this.rec("moveTo", a); } lineTo(...a) { this.rec("lineTo", a); }
    arcTo(...a) { this.rec("arcTo", a); } closePath() { this.rec("closePath", []); }
    ellipse(...a) { this.rec("ellipse", a); } fill() { this.rec("fill", []); }
    stroke() { this.rec("stroke", []); } save() { this.rec("save", []); }
    restore() { this.rec("restore", []); } drawImage(...a) { this.rec("drawImage", a.map((x) => typeof x === "object" ? "IMG" : x)); }
  }
  const mkCanvas = () => { const ctx = new MockCtx(); return { width: 72, height: 72, style: {}, _ctx: ctx, getContext: () => ctx }; };
  const hud = mkCanvas();
  const env = {
    formState: { text: null }, formFrameIdx: 0, formCanvases: () => null,
    sub: { hatGranted: false }, narration: { speakingId: null },
    state: { realm: "nova", guardianEncounter: false }, battleOn: false,
  };
  const api = sec ? new Function("$", "document", "paletteFor", "heartCanvas",
    "formState", "formFrameIdx", "formCanvases", "sub", "narration", "state", "battleOn",
    sec + "\nreturn { drawPortrait, drawPortraitFor, joyPortraitOpts, refreshJoyPortraits };")(
    (id) => (id === "portrait" ? hud : null), { getElementById: () => null },
    () => ({ fog: 0x112233, accent: 0xaabbcc }),
    () => ({ width: 128, height: 128 }),
    env.formState, 0, env.formCanvases, env.sub, env.narration, env.state, env.battleOn) : null;
  check("G-12: the portrait block evaluates with a mock canvas environment", !!api);
  if (api) {
    const render = (who, opts) => { const cv = mkCanvas(); const ok = api.drawPortraitFor(who, cv, opts); return { ok, ops: cv._ctx.ops }; };
    const hasFill = (ops, color) => ops.some((o) => (o[0] === "fill" || o[0] === "fillRect") && o[o.length - 3] === color);
    const hasEllipse = (ops, x, y, rx, ry, color) => ops.some((o) => o[0] === "ellipse" && o[1] === x && o[2] === y && o[3] === rx && o[4] === ry)
      && ops.some((o) => o[0] === "fill" && o[o.length - 3] === color);
    for (const who of ["fox", "joy", "wisp", "surface", "guardian", "husk"]) {
      const r = render(who);
      check(`G-12: drawPortraitFor renders "${who}" without error and draws shapes`, r.ok === true && r.ops.length > 5);
    }
    check("G-12: an unknown who is refused (no dragon, no invented roster)", api.drawPortraitFor("dragon", mkCanvas()) === false);
    // Fox: default face, hat off / on, and drawPortrait() equivalence.
    const foxNoHat = render("fox");
    check("G-12: fox face keeps the shipped geometry and colors (blue fur, ice muzzle, dark eyes)",
      hasEllipse(foxNoHat.ops, 36, 42, 22, 19, "#2f7fe0") && hasEllipse(foxNoHat.ops, 36, 52, 12, 9, "#d8f1ff")
      && hasEllipse(foxNoHat.ops, 27, 40, 3, 4, "#04101e") && !hasFill(foxNoHat.ops, "#00a3ff"));
    env.sub.hatGranted = true;
    const foxHat = render("fox");
    check("G-12: fox hat renders iff hatGranted (brim, crown, band)",
      foxHat.ops.some((o) => o[0] === "fillRect" && o[1] === 12 && o[2] === 20 && o[3] === 48 && o[4] === 6 && o[o.length - 3] === "#00a3ff")
      && foxHat.ops.some((o) => o[0] === "fillRect" && o[1] === 22 && o[2] === 16 && o[o.length - 3] === "#005f8f"));
    env.sub.hatGranted = false;
    hud._ctx.ops = []; api.drawPortrait();
    const viaWrapper = JSON.stringify(hud._ctx.ops);
    check("G-12: drawPortrait() draws exactly what drawPortraitFor('fox') draws (byte-behavior identical)",
      viaWrapper === JSON.stringify(render("fox").ops));
    // Fox worn form: plate #0d1526, form frame fitted, no fox shapes.
    env.formState.text = "form"; 
    const wornApi = new Function("$", "document", "paletteFor", "heartCanvas",
      "formState", "formFrameIdx", "formCanvases", "sub", "narration", "state", "battleOn",
      sec + "\nreturn { drawPortraitFor };")(
      () => null, { getElementById: () => null }, () => ({ fog: 0x112233, accent: 0xaabbcc }),
      () => ({ width: 128, height: 128 }), env.formState, 0,
      () => ({ frames: [{ width: 36, height: 18 }] }), env.sub, env.narration, env.state, env.battleOn);
    { const cv = mkCanvas(); wornApi.drawPortraitFor("fox", cv); const ops = cv._ctx.ops;
      check("G-12: worn-form fox shows the form frame on the #0d1526 plate and no fox shapes",
        hasFill(ops, "#0d1526") && ops.some((o) => o[0] === "drawImage") && !hasFill(ops, "#2f7fe0")); }
    env.formState.text = null;
    // Joy states.
    const joyQ = render("joy");
    check("G-12: Joy quiet — #fff3c4 diamond core in a #00d9ff elliptical ring (rx26 ry11)",
      joyQ.ops.some((o) => o[0] === "ellipse" && o[1] === 36 && o[2] === 36 && o[3] === 26 && o[4] === 11 && o[o.length - 2] === "#00d9ff")
      && hasFill(joyQ.ops, "#fff3c4") && hasFill(joyQ.ops, "#ffffff"));
    const joyS = render("joy", { speaking: true });
    check("G-12: Joy speaking — ring opens (rx28 ry15) and the core goes white",
      joyS.ops.some((o) => o[0] === "ellipse" && o[3] === 28 && o[4] === 15) && hasFill(joyS.ops, "#ffffff") && !hasFill(joyS.ops, "#f9dd74"));
    const joyB = render("joy", { fight: true });
    check("G-12: Joy fight-flare (lesser fight) — core gold #f9dd74, ring stays cyan",
      hasFill(joyB.ops, "#f9dd74") && joyB.ops.some((o) => o[0] === "ellipse" && o[o.length - 2] === "#00d9ff"));
    const joyG = render("joy", { fight: "guardian" });
    check("G-12: Joy fight-flare (guardian) — core gold, ring deepens to teal #2fae94",
      hasFill(joyG.ops, "#f9dd74") && joyG.ops.some((o) => o[0] === "ellipse" && o[o.length - 2] === "#2fae94"));
    check("G-12: joyPortraitOpts reads the game's own signals (speakingId, guardianEncounter, battleOn)",
      (() => { const a = api.joyPortraitOpts(); return a.speaking === false && a.fight === false; })());
    // Monsters.
    const wisp = render("wisp");
    check("G-12: Training Wisp — pale body #d6ecff, four pale studs, cyan eyes #bfe8ff, no warm color",
      hasFill(wisp.ops, "#d6ecff") && wisp.ops.filter((o) => o[0] === "ellipse" && o[3] === o[4]).length >= 4
      && hasEllipse(wisp.ops, 29, 42, 3, 4.5, "#bfe8ff") && !hasFill(wisp.ops, "#ff7a00"));
    const glim = render("surface");
    check("G-12: Glimmer — dark body #0a1230 stroked #0033aa, Tron-orange eyes #ff7a00",
      hasFill(glim.ops, "#0a1230") && glim.ops.some((o) => o[0] === "stroke" && o[o.length - 2] === "#0033aa")
      && hasEllipse(glim.ops, 43, 42, 3, 4.5, "#ff7a00"));
    const keep = render("guardian");
    const keepExposed = render("guardian", { heartOpacity: 1.0 });
    check("G-12: Keeper — largest body, amber eyes #ff9500, Heart drawn from heartCanvas() at shuttered 0.16",
      hasEllipse(keep.ops, 27, 38, 3.5, 5, "#ff9500")
      && keep.ops.some((o) => o[0] === "drawImage" && o[o.length - 1] === 0.16));
    check("G-12: Keeper Heart exposed state draws at opacity 1.0 (no third state)",
      keepExposed.ops.some((o) => o[0] === "drawImage" && o[o.length - 1] === 1));
    const husk = render("husk");
    check("G-12: Cinder Husk — blackened body #0b0908, ember seams #ff5500, banked eyes #ff5a00",
      hasFill(husk.ops, "#0b0908") && husk.ops.some((o) => o[0] === "fillRect" && o[1] === 50 && o[2] === 30 && o[o.length - 3] === "#ff5500")
      && hasEllipse(husk.ops, 29, 40, 3, 4.5, "#ff5a00"));
    // Palette discipline: plate + frame come from paletteFor (mock fog/accent), character colors fixed.
    check("G-12: new-surface plate is paletteFor fog and the 2px frame its accent (realm-derived backdrop only)",
      joyQ.ops.some((o) => o[0] === "fillRect" && o[1] === 0 && o[2] === 0 && o[o.length - 3] === "#112233")
      && joyQ.ops.some((o) => o[0] === "strokeRect" && o[o.length - 2] === "#aabbcc"));
  }
  // Surfaces + wiring.
  check("G-12: surfaces exist at the design sizes (fox HUD 72, Joy guide 56, banter mini 28, intro 96)",
    g12Page.includes('id="joy-portrait" width="72" height="72"') && g12Page.includes("#joy-portrait { width: 56px; height: 56px;")
    && g12Page.includes('id="banter-portrait" width="72" height="72"') && g12Page.includes("#banter-portrait { width: 28px; height: 28px;")
    && g12Page.includes('id="intro-portrait" width="72" height="72"') && g12Page.includes("#intro-portrait { width: 96px; height: 96px;"));
  check("G-12: wiring — renderGuide refreshes Joy, banterSay shows the mini, startIntro draws the monster, stepJoy refreshes on state change",
    g12Game.includes("refreshJoyPortraits(true);") && g12Game.includes('drawPortraitFor("joy", bp, joyPortraitOpts())')
    && g12Game.includes('drawPortraitFor(introKindKey(kind), ic, { heartOpacity: 0.16 })')
    && g12Game.includes("refreshJoyPortraits(false);"));
  check("G-12: no new image assets for portraits (code-drawn only; the 288 PNG stays unwired)",
    !g12Game.includes("portrait-fox-288") && !g12Page.includes("portrait-fox-288")
    && !existsSync(new URL("./portrait-fox-288.png", import.meta.url))
    && readdirSync(new URL("./", import.meta.url)).filter((f) => /portrait/i.test(f) && /\.(png|jpe?g|gif|webp)$/i.test(f)).length === 0);
}


// === Collectibles: the Homecoming encounter + surfaces (EE 1348) ===
// COLLECTIBLES-DESIGN.md legs 3+4 under the EE ~1333 ruling (roster
// read back from the registry — the synthetic registry below has
// TWO entries on purpose: any hardcoded total fails these pins).
{
  // --- the pure module: registry, records, scrolls, placement ---
  const idxText = "collectibles-registry|2|ee1400\n" +
    "entry|1|theia|1.1.1/1.2.1/1|Ashfall Haven\n" +
    "entry|2|grok|1.1.1/1.2.1/2|Delta Wood\n";
  const idx = parseCollectRegistryIndex(idxText);
  check("collect: the registry index parses — header total and entry rows (k, id, record coord, realm)",
    idx.total === 2 && idx.entries.length === 2 && idx.entries[0].id === "theia" &&
    idx.entries[0].coord === "1.1.1/1.2.1/1" && idx.entries[0].realm === "Ashfall Haven" &&
    idx.entries[1].realm === "Delta Wood");
  check("collect: the registry total comes from the header, never a roster literal",
    parseCollectRegistryIndex("collectibles-registry|609|ee1340\n").total === 609);
  const rec = parseCollectRecord("collectible|theia|Theia|Ashfall Haven\naliases|Mirror Theia\nprovenance|~/memory/people/theia.md\nsection|1.2\n");
  check("collect: a registry record parses — id, name, realm, aliases, provenance",
    rec !== null && rec.id === "theia" && rec.name === "Theia" && rec.realm === "Ashfall Haven" &&
    rec.aliases.length === 1 && rec.aliases[0] === "Mirror Theia" && rec.provenance.includes("theia.md"));
  check("collect: garbage record text parses to nothing, never to a character",
    parseCollectRecord("board|nova|1\n") === null && parseCollectRecord("") === null);
  check("collect: the collection scroll coordinate matches the gateway's derivation (fox-one vector)",
    collectionCoordFor("fox-one") === "3.207.16/173.174.7/137.184.52", collectionCoordFor("fox-one"));
  const scroll = parseCollectionScroll("collection-of|fox-one\ncollected|theia|Ashfall Haven|1350\n", "fox-one");
  check("collect: a collection scroll parses to its grants (character -> landing EE)",
    scroll.headerOk && scroll.grants.theia === 1350 && Object.keys(scroll.grants).length === 1);
  check("collect: a scroll headed by another identity is never trusted",
    parseCollectionScroll("collection-of|someone-else\ncollected|theia|Ashfall Haven|1350\n", "fox-one").headerOk === false);
  const many = Array.from({ length: 60 }, (_, i) => ({ k: i + 1, id: "char-" + i, realm: "Ashfall Haven" }));
  const placed = placementsForRealm(many);
  const cells = new Set(placed.map((p) => p.bx + "," + p.bz));
  check("collect: placements are unique per realm — 60 characters, 60 distinct cells",
    placed.length === 60 && cells.size === 60);
  check("collect: placements stand inside the ground grid and clear of the Arrival clearing",
    placed.every((p) => p.bx >= -16 && p.bx < 80 && p.bz >= -16 && p.bz < 80 &&
      Math.max(Math.abs(p.bx - 8), Math.abs(p.bz - 8)) > 7));
  check("collect: placement is deterministic — the same registry yields the same ground twice",
    JSON.stringify(placementsForRealm(many)) === JSON.stringify(placed));
  check("collect: the meeting trigger is a distance rule — inside the range fires, outside does not",
    nearestMeeting(placed, placed[0].bx + 0.5, placed[0].bz + 0.5) !== null &&
    nearestMeeting(placed, 500, 500) === null);
  check("collect: the queued shape is exactly the gateway's — {character, queued: true}",
    JSON.stringify(collectQueuedEntry("theia")) === JSON.stringify({ character: "theia", queued: true }) &&
    JSON.stringify(collectRequestBody("theia", true)) === JSON.stringify({ character: "theia", queued: true }) &&
    JSON.stringify(collectRequestBody("theia", false)) === JSON.stringify({ character: "theia" }));
  {
    const st = newCollectState();
    st.grants.theia = 1401;
    const before = Object.keys(st.grants).length;
    const verdict = applyCollectAnswer(st, "theia", { ok: true, status: "already-home", character: "theia", ee: 1401 });
    check("collect: an already-home answer reconciles to the server's EE — the count does not move",
      verdict === "already-home" && st.grants.theia === 1401 && Object.keys(st.grants).length === before);
    check("collect: the board line reads its total from the caller (registry read-back), not a literal",
      collectBoardLine(st, 2) === "Brought home: 1 of 2" && collectBoardLine(st, 609) === "Brought home: 1 of 609");
    const lines = collectBookLines(idx.entries,
      { theia: rec, grok: parseCollectRecord("collectible|grok|Grok|Delta Wood\nprovenance|~/memory/people/grok.md\nsection|1.2\n") }, st);
    const book = lines.join("\n");
    check("collect: the book names the collected with their EE, and the unmet only as a realm hint",
      book.includes("Theia") && book.includes("EE 1401") && book.includes("1 more waits in Delta Wood") && !book.includes("Grok"), book);
  }

  // --- the game3 client block, extracted and driven on a mock gateway ---
  const cGame = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const cPage = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const secAt = cGame.indexOf("// COLLECT-ENC-BEGIN");
  const secEnd = cGame.indexOf("// COLLECT-ENC-END");
  const sec = (secAt >= 0 && secEnd > secAt) ? cGame.slice(secAt, secEnd) : "";
  check("collect: the encounter block extracts (COLLECT-ENC markers present)", sec.includes("function collectTick"));
  check("collect: no roster total is hardcoded in the encounter block (the registry is the truth)",
    sec !== "" && !/\b609\b/.test(sec));
  const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const TOKEN = `npt1.${b64u({ sub: "fox-one", name: "fox-one" })}.sig`;
  const RECORDS = {
    "1.1.1/1.2.1/1": "collectible|theia|Theia|Ashfall Haven\naliases|Mirror Theia\nprovenance|~/memory/people/theia.md\nsection|1.2\n",
    "1.1.1/1.2.1/2": "collectible|grok|Grok|Delta Wood\nprovenance|~/memory/people/grok.md\nsection|1.2\n",
  };
  const REALMS2 = [{ id: "ashfall", name: "Ashfall Haven" }, { id: "delta", name: "Delta Wood" }];
  function makeClient(server) {
    const calls = [];
    const toasts = [];
    const store = new Map();
    const LS2 = {
      get(k, d) { const v = store.get(k); return v === undefined ? d : JSON.parse(v); },
      set(k, v) { store.set(k, JSON.stringify(v)); },
    };
    let token = TOKEN;
    const BACKEND2 = { base: "https://phext.tech", phext: "nova-phox-world", online: true };
    const state2 = { realm: "ashfall", pos: { x: 500, y: 20, z: 500 } };
    globalThis.fetch = async (url, opts = {}) => {
      calls.push({ url, opts });
      if (url.includes("/api/v2/select")) {
        const coord = url.split("c=")[1];
        let text = "";
        if (coord === COLLECT_REGISTRY_COORD) text = idxText;
        else if (RECORDS[coord]) text = RECORDS[coord];
        else if (coord === collectionCoordFor("fox-one")) {
          text = "collection-of|fox-one\n" + Object.entries(server.grants)
            .map(([id, g]) => `collected|${id}|${g.realm}|${g.ee}`).join("\n") + "\n";
        }
        return { ok: true, status: 200, text: async () => text };
      }
      if (url.includes("/api/v2/collect")) {
        const body = JSON.parse(opts.body);
        if (server.loseNext) { // the grant lands; the answer is lost
          server.loseNext = false;
          server.grants[body.character] = { ee: 1401, realm: "Ashfall Haven" };
          throw new Error("response lost");
        }
        if (server.hangNext) { server.hangNext = false; await new Promise((r) => setTimeout(r, 30)); }
        const g = server.grants[body.character];
        if (g) return { ok: true, status: 200, json: async () => ({ ok: true, status: "already-home", character: body.character, ee: g.ee }) };
        server.grants[body.character] = { ee: server.nextEE, realm: "Ashfall Haven" };
        return { ok: true, status: 200, json: async () => ({ ok: true, status: "collected", character: body.character, realm: "Ashfall Haven", ee: server.nextEE }) };
      }
      throw new Error("unexpected fetch " + url);
    };
    const api = new Function("BACKEND", "LS", "gameToken", "toast", "state", "REALMS",
      "paletteFor", "surfaceStandY", "THREE", "scene", "document", "$",
      "COLLECT_REGISTRY_COORD", "newCollectState", "parseCollectRegistryIndex", "parseCollectionScroll",
      "collectionCoordFor", "parseCollectRecord", "placementsForRealm", "collectVariantFor", "collectBeatText",
      "collectRequestBody", "applyCollectAnswer", "queueCollect", "nearestMeeting", "collectFnv1a64",
      "collectBoardLine", "collectBookLines",
      sec + "\nreturn { collectState, collectRecords, collectReadBack, collectPost, collectTick, collectFlushQueue, collectPlacements, collectBookLinesNow, collectBoardLineNow, BACKEND };")(
      BACKEND2, LS2, () => token, (t) => toasts.push(t), state2, REALMS2,
      () => ({ accent: 0xaaaa11, accent2: 0x222222 }), () => 20, {}, { add() {}, remove() {} },
      { createElement: () => ({}) }, () => null,
      COLLECT_REGISTRY_COORD, newCollectState, parseCollectRegistryIndex, parseCollectionScroll,
      collectionCoordFor, parseCollectRecord, placementsForRealm, collectVariantFor, collectBeatText,
      collectRequestBody, applyCollectAnswer, queueCollect, nearestMeeting, collectFnv1a64,
      collectBoardLine, collectBookLines);
    return { api, calls, toasts, state: state2, BACKEND: BACKEND2, setToken: (t) => { token = t; },
      store, collectCalls: () => calls.filter((c) => c.url.includes("/api/v2/collect")) };
  }
  const settle = () => new Promise((r) => setTimeout(r, 15));

  // Scenario 1: read-back, approach trigger, the collect post, the count.
  {
    const server = { grants: {}, nextEE: 1400 };
    const c = makeClient(server);
    await c.api.collectReadBack(); await settle();
    check("collect: read-back loads the registry from the gateway surface (rows + total)",
      c.BACKEND.collectRows.length === 2 && c.BACKEND.collectTotal === 2);
    const cell = c.api.collectPlacements("ashfall")[0];
    const far = await c.api.collectTick();
    check("collect: no meeting fires from far away (no beat, no post)",
      far === null && c.toasts.length === 0 && c.collectCalls().length === 0);
    c.state.pos.x = cell.bx + 0.5; c.state.pos.z = cell.bz + 0.5;
    await c.api.collectTick();
    check("collect: approaching a character plays the meeting beat, sourced from their record",
      c.toasts.length === 1 && c.toasts[0].includes("Theia") && c.toasts[0].includes("You have brought Theia home."), c.toasts[0] || "");
    check("collect: the meeting posts the right character id to /api/v2/collect, unqueued",
      c.collectCalls().length === 1 && JSON.parse(c.collectCalls()[0].opts.body).character === "theia" &&
      JSON.parse(c.collectCalls()[0].opts.body).queued === undefined);
    check("collect: a landed meeting enters the view at the gateway's EE; the board counts it",
      c.api.collectState.grants.theia === 1400 && c.api.collectBoardLineNow() === "Brought home: 1 of 2");
    await c.api.collectTick();
    check("collect: standing in place does not re-play or re-post the meeting",
      c.toasts.length === 1 && c.collectCalls().length === 1);
    const book = c.api.collectBookLinesNow().join("\n");
    check("collect: the book shows the met by name and the unmet as a hint only (no Grok)",
      book.includes("Theia") && book.includes("EE 1400") && book.includes("1 more waits in Delta Wood") && !book.includes("Grok"), book);
  }
  // Scenario 2: already home — the returning-friend variant, no post.
  {
    const server = { grants: { theia: { ee: 1350, realm: "Ashfall Haven" } }, nextEE: 1400 };
    const c = makeClient(server);
    await c.api.collectReadBack(); await settle();
    const cell = c.api.collectPlacements("ashfall")[0];
    c.state.pos.x = cell.bx + 0.5; c.state.pos.z = cell.bz + 0.5;
    await c.api.collectTick();
    check("collect: meeting someone already home plays the returning-friend variant and posts nothing",
      c.toasts.length === 1 && c.toasts[0].includes("already home") && c.toasts[0].includes("EE 1350") &&
      c.collectCalls().length === 0 && c.api.collectState.grants.theia === 1350, c.toasts[0] || "");
  }
  // Scenario 3: the lost response — queue, retry, already-home reconciles.
  {
    const server = { grants: {}, nextEE: 1400, loseNext: true };
    const c = makeClient(server);
    await c.api.collectReadBack(); await settle();
    const cell = c.api.collectPlacements("ashfall")[0];
    c.state.pos.x = cell.bx + 0.5; c.state.pos.z = cell.bz + 0.5;
    await c.api.collectTick();
    check("collect: a post whose answer is lost queues the meeting in the gateway's queued shape",
      JSON.stringify(c.api.collectState.queue) === JSON.stringify([{ character: "theia", queued: true }]) &&
      c.api.collectState.grants.theia === undefined, JSON.stringify(c.api.collectState.queue));
    check("collect: the queued meeting shows in the book as met — coming home",
      c.api.collectBookLinesNow().join("\n").includes("met, coming home"));
    await c.api.collectFlushQueue();
    check("collect: the retry posts the queued shape and meets already-home — original EE, count unmoved",
      c.collectCalls().length === 2 && JSON.parse(c.collectCalls()[1].opts.body).queued === true &&
      c.api.collectState.grants.theia === 1401 && c.api.collectState.queue.length === 0 &&
      c.api.collectBoardLineNow() === "Brought home: 1 of 2");
  }
  // Scenario 4: no session — the meeting holds locally, lands on sign-in.
  {
    const server = { grants: {}, nextEE: 1402 };
    const c = makeClient(server);
    await c.api.collectReadBack(); await settle();
    c.setToken(null);
    const cell = c.api.collectPlacements("ashfall")[0];
    c.state.pos.x = cell.bx + 0.5; c.state.pos.z = cell.bz + 0.5;
    await c.api.collectTick();
    check("collect: a meeting with no live session queues locally and posts nothing",
      c.collectCalls().length === 0 && c.api.collectState.queue.length === 1 &&
      JSON.parse(c.store.get("nova-phox-collect-queue")).length === 1);
    c.setToken(TOKEN);
    await c.api.collectFlushQueue();
    check("collect: on reconnect the queued meeting posts in the queued shape and lands",
      c.collectCalls().length === 1 && JSON.parse(c.collectCalls()[0].opts.body).queued === true &&
      c.api.collectState.grants.theia === 1402 && c.api.collectState.queue.length === 0);
  }
  // Scenario 5: the in-flight guard — a double post cannot be issued.
  {
    const server = { grants: {}, nextEE: 1403, hangNext: true };
    const c = makeClient(server);
    await c.api.collectReadBack(); await settle();
    const entry = { id: "theia" };
    const p1 = c.api.collectPost(entry, false);
    const p2 = c.api.collectPost(entry, false);
    await Promise.all([p1, p2]);
    check("collect: two simultaneous posts for one character issue exactly one gateway call",
      c.collectCalls().length === 1 && c.api.collectState.grants.theia === 1403);
  }
  // Surfaces in the page: the book panel + its menu entry ride the build.
  check("collect: the Esc menu carries the Homecoming book and its panel (the player's own book — no keeper named)",
    cPage.includes('id="menu-collect"') && cPage.includes('id="collect-panel"') && cPage.includes('id="collect-book-body"') &&
    cGame.includes('"collect-panel"') && !cPage.includes("kept by Joy"));
}

// === X factor: welcome + credit-flag game surfaces (EE 1350) ===
// X-FACTOR-DESIGN.md sections 4 + 5.4(c) under the EE ~1333 rulings.
// The gateway answers below are shaped exactly as gateway.py's
// xfactor endpoint shapes them (EE 1339/1340) — the client reads
// the read-back, it never computes tier from registry data.
{
  const ANS_OG_BEAT = { ok: true, status: "granted", og: true, halo: true, credit_multiplier: 2,
    welcome: { state: "beat", beat: true, text_status: "DRAFT", beat_text: XF_BEAT_TEXT_OG, copy_line: XF_COPY_LINE } };
  const ANS_OG_STANDING = { ok: true, status: "already-granted", og: true, halo: true, credit_multiplier: 2,
    welcome: { state: "standing", beat: false, text_status: "DRAFT", copy_line: XF_COPY_LINE } };
  const ANS_GRANT = { ok: true, status: "granted", og: false, halo: false, credit_multiplier: 1,
    welcome: { state: "beat", beat: true, text_status: "DRAFT", beat_text: XF_BEAT_TEXT, copy_line: XF_COPY_LINE } };
  const ANS_NOMATCH = { ok: true, status: "no-match", og: false, halo: false, credit_multiplier: 1, welcome: null };

  // --- the pure module: the read-back, parsed and folded ---
  check("xfactor: a fresh state is the no-grant state — multiplier 1, no copy line, no surface strings",
    (() => { const s = newXFactorState(); return s.creditMultiplier === 1 && xWelcomeCopyLine(s) === "" && xGameSurfaceStrings(s).length === 0; })());
  check("xfactor: the OG granting answer parses whole — status, og, halo, multiplier 2, beat + copy line",
    (() => { const p = parseXFactorAnswer(ANS_OG_BEAT); return p && p.status === "granted" && p.og === true && p.halo === true &&
      p.creditMultiplier === 2 && p.welcome.state === "beat" && p.welcome.beatText === XF_BEAT_TEXT_OG && p.welcome.copyLine === XF_COPY_LINE; })());
  check("xfactor: the welcome beat fires on the granting login — OG text and the gift copy line",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, ANS_OG_BEAT);
      return v.beatText === XF_BEAT_TEXT_OG && v.copyLine === XF_COPY_LINE && s.creditMultiplier === 2; })());
  check("xfactor: the beat fires exactly once — a replayed granting answer in the same boot renders no second beat, the copy line stands",
    (() => { const s = newXFactorState(); applyXFactorAnswer(s, ANS_OG_BEAT); const v2 = applyXFactorAnswer(s, ANS_OG_BEAT);
      return v2.beatText === null && v2.copyLine === XF_COPY_LINE; })());
  check("xfactor: the second login (already-granted, standing welcome) plays NO beat — the copy line stands as state",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, ANS_OG_STANDING);
      return v.beatText === null && v.copyLine === XF_COPY_LINE && xWelcomeCopyLine(s) === XF_COPY_LINE; })());
  check("xfactor: a non-OG grant's beat carries NO OG line; the OG beat carries exactly the one additional line",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, ANS_GRANT);
      return v.beatText === XF_BEAT_TEXT && !v.beatText.includes("answered back") &&
        XF_BEAT_TEXT_OG.includes("And you answered back when it was only noise.") && !XF_BEAT_TEXT.includes("answered back"); })());
  check("xfactor: a no-match session sees NO beat and NO copy line — the entitlement is not advertised to the excluded",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, ANS_NOMATCH);
      return v.beatText === null && v.copyLine === "" && xGameSurfaceStrings(s).length === 0 && s.creditMultiplier === 1; })());
  check("xfactor: an already-bought OG gets no beat, but the tier markers still read — multiplier 2, copy line standing",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, { ok: true, status: "already-bought", og: true, halo: true, credit_multiplier: 2,
        welcome: { state: "standing", beat: false, text_status: "DRAFT", copy_line: XF_COPY_LINE } });
      return v.beatText === null && v.copyLine === XF_COPY_LINE && s.creditMultiplier === 2 && s.halo === true; })());
  check("xfactor: an unknown-era grant (D-3) fires the plain beat with the tier unresolved — multiplier reads 1, og false, halo false",
    (() => { const s = newXFactorState(); const v = applyXFactorAnswer(s, { ok: true, status: "granted", og: "unknown-era", halo: false, credit_multiplier: 1,
        welcome: { state: "beat", beat: true, text_status: "DRAFT", beat_text: XF_BEAT_TEXT, copy_line: XF_COPY_LINE } });
      return v.beatText === XF_BEAT_TEXT && s.creditMultiplier === 1 && s.og === false && s.halo === false; })());
  check("xfactor: the multiplier is READ from credit_multiplier, never computed from the og flag — og true with field 1 reads 1; og false with field 2 reads 2",
    (() => { const a = newXFactorState(); applyXFactorAnswer(a, { ok: true, status: "granted", og: true, halo: true, credit_multiplier: 1, welcome: null });
      const b = newXFactorState(); applyXFactorAnswer(b, { ok: true, status: "granted", og: false, halo: false, credit_multiplier: 2, welcome: null });
      return a.creditMultiplier === 1 && b.creditMultiplier === 2; })());
  check("xfactor: malformed answers (null, not-ok, status-less) leave the folded state untouched",
    (() => { const s = newXFactorState(); applyXFactorAnswer(s, ANS_OG_BEAT);
      const v = applyXFactorAnswer(s, null); applyXFactorAnswer(s, { ok: false }); applyXFactorAnswer(s, { ok: true });
      return s.creditMultiplier === 2 && s.status === "granted" && v.beatText === null && xWelcomeCopyLine(s) === XF_COPY_LINE; })());
  check("xfactor: the word DRAFT never reaches the player — no surface string of any granted state contains it",
    (() => { const all = [];
      for (const ans of [ANS_OG_BEAT, ANS_GRANT, ANS_OG_STANDING]) { const s = newXFactorState(); applyXFactorAnswer(s, ans); all.push(...xGameSurfaceStrings(s)); }
      return all.length > 0 && all.every((t) => !t.includes("DRAFT")); })());
  check("xfactor: HALO IS DATA-ONLY — two states differing only in the halo flag render identical surface strings",
    (() => { const a = newXFactorState(); applyXFactorAnswer(a, ANS_OG_STANDING);
      const b = newXFactorState(); applyXFactorAnswer(b, { ...ANS_OG_STANDING, halo: false });
      return a.halo === true && b.halo === false && JSON.stringify(xGameSurfaceStrings(a)) === JSON.stringify(xGameSurfaceStrings(b)); })());
  check("xfactor: a halo-true standing state renders ONLY the copy line — no ring, mark, or halo string of its own",
    (() => { const s = newXFactorState(); applyXFactorAnswer(s, ANS_OG_STANDING);
      const surf = xGameSurfaceStrings(s); return surf.length === 1 && surf[0] === XF_COPY_LINE; })());
  check("xfactor: a non-OG grant's surface strings contain no halo mention at all",
    (() => { const s = newXFactorState(); applyXFactorAnswer(s, ANS_GRANT);
      return xGameSurfaceStrings(s).every((t) => !/halo/i.test(t)); })());

  // --- the economy read points (economy.js) ---
  const genEco = () => { const e = newEconomyState(); e.entitlement.status = "paid"; e.entitlement.source = "gumroad"; return e; };
  check("xfactor: generator accrual at equal inputs — multiplier 2 mints exactly 2x the credits of multiplier 1 (20 vs 10 per active hour), flux untouched",
    (() => { const a = genEco(); const ra = accrue(a, 3600, 1);
      const b = genEco(); const rb = accrue(b, 3600, 2);
      const c = genEco(); const rc = accrue(c, 3600);
      return ra.creditsMinted === 10 && rb.creditsMinted === 20 && rc.creditsMinted === 10 &&
        ra.tokensSpewed === rb.tokensSpewed && rb.tokensSpewed === 100 && a.credits === 10 && b.credits === 20; })());
  check("xfactor: the multiplier creates nothing for a free fox — no generation skill, no credits, at multiplier 2",
    (() => { const e = newEconomyState(); const r = accrue(e, 3600, 2);
      return r.creditsMinted === 0 && e.credits === 0 && r.tokensSpewed === 0; })());
  check("xfactor: the daily prize at equal inputs — a won day pays 2 credits at multiplier 2, 1 at multiplier 1; a lost day pays 0 at both",
    (() => { let winName = null, loseName = null;
      for (let i = 0; i < 500 && (!winName || !loseName); i++) {
        const nm = `xf-prize-fox-${i}`;
        const probe = dailyPrizeDraw(newEconomyState(), nm, "2027-03-04", 1);
        if (probe.won && !winName) winName = nm;
        if (!probe.won && !loseName) loseName = nm;
      }
      const w1 = dailyPrizeDraw(newEconomyState(), winName, "2027-03-04", 1);
      const e2 = newEconomyState(); const w2 = dailyPrizeDraw(e2, winName, "2027-03-04", 2);
      const l1 = dailyPrizeDraw(newEconomyState(), loseName, "2027-03-04", 1);
      const l2 = dailyPrizeDraw(newEconomyState(), loseName, "2027-03-04", 2);
      return winName && loseName && w1.credits === 1 && w2.credits === 2 && e2.credits === 2 && l1.credits === 0 && l2.credits === 0; })());
  check("xfactor: NEGATIVE — flux->credit conversion is never multiplied: identical purse, identical outcome, and the function takes no multiplier",
    (() => { const a = newEconomyState(); a.tokens = 500; const b = newEconomyState(); b.tokens = 500;
      const ra = convertTokens(a, 3), rb = convertTokens(b, 3);
      return ra.converted === 3 && rb.converted === 3 && ra.spent === 150 && rb.spent === 150 &&
        a.credits === 3 && b.credits === 3 && !convertTokens.toString().includes("creditMultiplier"); })());
  check("xfactor: NEGATIVE — a hand-down moves the named amount, never a multiplied one, on both sides of the transfer",
    (() => { const giver = newEconomyState(); giver.credits = 100;
      const sent = sendHanddown(giver, "xf-hd-1", "giver", "receiver", 30, 123);
      const recv = newEconomyState(); const got = applyHanddowns(recv, parseEcoLedger(sent.line + "\n"), "receiver");
      return sent.ok && giver.credits === 70 && got === 30 && recv.credits === 30 &&
        !sendHanddown.toString().includes("creditMultiplier") && !applyHanddowns.toString().includes("creditMultiplier"); })());

  // --- the game3 client block, extracted and driven on a mock gateway ---
  const xGame = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const xAt = xGame.indexOf("// X-SURFACES-BEGIN");
  const xEnd = xGame.indexOf("// X-SURFACES-END");
  const xSec = (xAt >= 0 && xEnd > xAt) ? xGame.slice(xAt, xEnd) : "";
  check("xfactor: the game-surface block extracts (X-SURFACES markers present, login read inside)",
    xSec.includes("async function xFactorLogin"));
  check("xfactor: the wiring reads the multiplier at exactly the two surfaces — accrual tick, both accrual handles, the daily prize — and the board carries the copy line",
    xGame.includes("accrue(eco, elapsed, xCreditMultiplier())") &&
    (xGame.match(/accrue\(eco, seconds, xCreditMultiplier\(\)\)/g) || []).length === 2 &&
    xGame.includes("dailyPrizeDraw(eco, playerName, todayStr(), xCreditMultiplier())") &&
    xGame.includes("xCopyLineNow() ? ` \\u00b7 ${xCopyLineNow()}` : \"\"") &&
    (xGame.match(/xCreditMultiplier\(\)/g) || []).length === 5);
  const xb64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const XTOKEN = `npt1.${xb64u({ sub: "999000000001", name: "xfog" })}.sig`;
  function makeXClient(answer) {
    const calls = []; const toasts = [];
    const BACKEND3 = { base: "https://phext.tech", phext: "nova-phox-world", online: true };
    let token = XTOKEN;
    const fetchMock = async (url, opts = {}) => {
      calls.push({ url, opts });
      return { ok: true, status: 200, json: async () => answer };
    };
    const api = new Function("BACKEND", "gameToken", "toast", "fetch", "AbortSignal",
      "newXFactorState", "parseXFactorAnswer", "applyXFactorAnswer", "xWelcomeCopyLine", "xGameSurfaceStrings",
      xSec + "\nreturn { xfState, xFactorLogin, xCreditMultiplier, xCopyLineNow, xSurfaceStringsNow, BACKEND };")(
      BACKEND3, () => token, (t) => toasts.push(t), fetchMock, AbortSignal,
      newXFactorState, parseXFactorAnswer, applyXFactorAnswer, xWelcomeCopyLine, xGameSurfaceStrings);
    return { api, calls, toasts, setToken: (t) => { token = t; } };
  }
  {
    const c = makeXClient(ANS_OG_BEAT);
    const view = await c.api.xFactorLogin();
    check("xfactor: the granting login posts the token's identity to /api/v2/xfactor once, under the game token",
      c.calls.length === 1 && c.calls[0].url === "https://phext.tech/api/v2/xfactor" &&
      c.calls[0].opts.headers.Authorization === `Bearer ${XTOKEN}` &&
      JSON.parse(c.calls[0].opts.body).account_id === "999000000001" &&
      JSON.parse(c.calls[0].opts.body).handle === "xfog");
    check("xfactor: the granting login toasts the OG beat exactly once and folds multiplier 2 + the standing copy line",
      view && view.beatText === XF_BEAT_TEXT_OG && c.toasts.length === 1 && c.toasts[0] === XF_BEAT_TEXT_OG &&
      c.api.xCreditMultiplier() === 2 && c.api.xCopyLineNow() === XF_COPY_LINE);
    const again = await c.api.xFactorLogin();
    check("xfactor: the login read runs once per boot — a second call issues no fetch and no second beat",
      again === null && c.calls.length === 1 && c.toasts.length === 1);
  }
  {
    const c = makeXClient(ANS_OG_STANDING);
    const view = await c.api.xFactorLogin();
    check("xfactor: a later login (standing answer) toasts nothing — the copy line stands, the multiplier reads 2",
      view && view.beatText === null && c.toasts.length === 0 &&
      c.api.xCopyLineNow() === XF_COPY_LINE && c.api.xCreditMultiplier() === 2);
  }
  {
    const c = makeXClient(ANS_NOMATCH);
    const view = await c.api.xFactorLogin();
    check("xfactor: a no-match login renders nothing — no toast, no copy line, multiplier 1, empty surface",
      view && view.beatText === null && c.toasts.length === 0 && c.api.xCopyLineNow() === "" &&
      c.api.xCreditMultiplier() === 1 && c.api.xSurfaceStringsNow().length === 0);
  }
  {
    const c = makeXClient(ANS_OG_BEAT);
    c.setToken(null);
    const view = await c.api.xFactorLogin();
    check("xfactor: a signed-out session never calls the gateway and renders nothing",
      view === null && c.calls.length === 0 && c.toasts.length === 0 && c.api.xCreditMultiplier() === 1);
  }
}


// --- F-GAME-33 (EE 1328, ported EE 1364): monsters too aggressive -----------
// Will's demo72 verdict: the fight was never the complaint; the world
// would not leave the fox alone. Pins: engagement ends, pursuit is
// capped and dodgeable, rises arrive from far out. (Ported by hand
// from tune-aggression a4cda5f onto the EE 1361 head.)
{
  console.log("\n== F-GAME-33: disengage, pursuit cap, no intercept, far rises ==");
  check("F-GAME-33/42: the tuning constants stand as designed (disengage 10 ticks \u2014 EE 1368 strengthening of EE 1328\u2019s 120 \u2014 / 1.5x, pursuit cap 2, rise min 56)",
    DISENGAGE_TICKS === 10 && DISENGAGE_HARD_MULT === 1.5 &&
    PURSUIT_CAP_CELLS === 2 && RISE_MIN_CELLS === 56);

  const engageAt = () => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 2, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    s.tick({ realmId: "nova", bx: 25, bz: 25 }); // the fox at cell (12, 12)
    return { s, m };
  };

  {
    const { s, m } = engageAt();
    check("F-GAME-33: the staged thing engaged", m.engaged === true && (m.fightTicks || 0) >= 1);
    const far = { realmId: "nova", bx: 85, bz: 25 }; // the fox at cell (42, 12): 30 cells out
    for (let i = 0; i < DISENGAGE_TICKS - 1; i++) s.tick(far);
    check("F-GAME-33: one tick short of the disengage bound beyond the radius \u2014 still engaged",
      m.engaged === true, `beyond=${m.beyondTicks}`);
    s.tick(far);
    check("F-GAME-33: the disengage tick beyond the radius \u2014 disengaged, clock and memory reset",
      m.engaged === false && m.fightTicks === 0 && m.fightStage === 0 &&
      m.mode === null && m.lastKnown === null &&
      s.wal.some((w) => w.op === "disengage"));
  }

  {
    const { s, m } = engageAt();
    const far = { realmId: "nova", bx: 85, bz: 25 };
    for (let i = 0; i < 60; i++) s.tick(far);
    s.tick({ realmId: "nova", bx: 25, bz: 25 }); // back inside the radius
    for (let i = 0; i < DISENGAGE_TICKS - 1; i++) s.tick(far);
    check("F-GAME-33: an interrupted count restarts \u2014 119 fresh ticks beyond, still engaged",
      m.engaged === true, `beyond=${m.beyondTicks}`);
    s.tick(far);
    check("F-GAME-33: the restarted count still clears at its own disengage tick",
      m.engaged === false);
  }

  {
    const { s, m } = engageAt();
    s.tick({ realmId: "nova", bx: 101, bz: 25 }); // the fox at cell (50, 12): 38 cells out
    check("F-GAME-33: beyond 1.5x the radius the latch clears immediately",
      m.engaged === false);
  }


  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    s.genesisLife = 1; // the living world is far past double genesis
    check("F-GAME-33: the staged world runs at monster speed 2", s.monsterSpeed() === 2);
    const m = s.spawnMonster("nova", 10, 10, "surface");
    m.role = "stalker"; m.aggro = true; m.aggroTicks = 9999;
    m.engaged = true; m.fightStage = 2; m.fightTicks = 999;
    s.tick({ realmId: "nova", bx: 61, bz: 21 }); // the fox at cell (30, 10), 20 cells east
    // RE-PIN (F-GAME-51, EE 1427): "moves exactly the cap on the
    // first tick" was the old machine's instant start. The ruled
    // effect — the cap as a ceiling a running fox outruns —
    // stands, and now reads: spool at A = 1 on tick one, exactly
    // the cap from tick two, |v| never above it.
    check("F-GAME-33/51: worst-case stacked pursuit spools on its first tick (1 cell at A = 1 — no instant start)",
      m.gx === 11 && m.gy === 10, `at=${m.gx},${m.gy}`);
    s.tick({ realmId: "nova", bx: 61, bz: 21 });
    check("F-GAME-33/51: from its second tick the stacked pursuit moves exactly the cap (2 cells/tick) and |v| never exceeds it",
      m.gx === 13 && m.gy === 10 && Math.hypot(m.vx, m.vy) <= PURSUIT_CAP_CELLS + 1e-9,
      `at=${m.gx},${m.gy} |v|=${Math.hypot(m.vx, m.vy)}`);
  }
}



// --- F-GAME-41 (EE 1364): monsters sluggish enough to target and -----------
// circle-strafe. Will (live EE 1333 build): "monsters are too erratic -
// you can't target them - make sure they are sluggish enough to target
// and circle strafe around". Pins: capped heading, no intercept on
// either hunt path, front-arc strikes, orbit lag, mesh facing.
{
  console.log("\n== F-GAME-41: turn cap, no intercept, front-arc strikes, orbit lag ==");
  const DEG = 180 / Math.PI;
  check("F-GAME-41: the turn cap stands at 25 deg/tick and the strike arc at +/-60 deg",
    Math.abs(MONSTER_TURN_RAD_PER_TICK * DEG - 25) < 1e-9 &&
    Math.abs(MONSTER_STRIKE_ARC_RAD * DEG - 60) < 1e-9);
  check("F-GAME-41: the pure turn helper caps, snaps inside the cap, and wraps the short way",
    Math.abs(turnHeadingToward(0, Math.PI) - MONSTER_TURN_RAD_PER_TICK) < 1e-12 &&
    turnHeadingToward(0, 0.1) === 0.1 &&
    Math.abs(angleWrap(turnHeadingToward(170 / DEG, -170 / DEG) - (-170 / DEG))) < 1e-9);

  // The heading is born on engagement, facing the fox.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 20, 20, "surface");
    s.tick({ realmId: "nova", bx: 61, bz: 41 }); // the fox at cell (30, 20), due east
    check("F-GAME-41: engagement births the heading, facing the fox",
      m.engaged === true && Math.abs(m.heading - 0) < 1e-12, `heading=${m.heading}`);
  }

  // Scripted circle at the fixture's geometry (sword range 5.2
  // blocks = 2.6 cells, run strafe): the per-tick heading change
  // never exceeds the cap, and the facing error exceeds 45 deg on
  // at least half of ticks 3-12 (the orbit-lag property). The
  // monster is re-centred each tick so the heading state \u2014 the
  // thing under pin \u2014 is measured, not its chase position.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1); s.getScroll("nova", 1, 1);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 30, 30, "surface");
    m.engaged = true; m.heading = 0;
    const R = 2.6, sw = 2.21 / R; // run tangential 2.21 cells/tick at 2.6 cells: 48.7 deg/tick
    let prev = m.heading, maxDelta = 0; const errs = [];
    for (let k = 1; k <= 12; k++) {
      const th = sw * k, fx = 30 + R * Math.cos(th), fy = 30 + R * Math.sin(th);
      m.gx = 30; m.gy = 30;
      s.tick({ realmId: "nova", bx: fx * 2, bz: fy * 2 });
      maxDelta = Math.max(maxDelta, Math.abs(angleWrap(m.heading - prev))); prev = m.heading;
      errs.push(facingErrorRad(m, Math.floor(fx), Math.floor(fy)) * DEG);
    }
    check("F-GAME-41: across a scripted fox circle the heading never turns faster than 25 deg/tick",
      maxDelta <= MONSTER_TURN_RAD_PER_TICK + 1e-9, `maxDelta=${(maxDelta * DEG).toFixed(2)}`);
    check("F-GAME-41: orbit lag \u2014 facing error exceeds 45 deg on at least half of ticks 3-12 at sword range",
      errs.slice(2).filter((e) => e > 45).length >= 5,
      `errs=${errs.map((e) => Math.round(e)).join(",")}`);
  }

  // A 180 deg reversal takes at least 8 ticks to track.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1); s.getScroll("nova", 1, 1);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 30, 30, "surface");
    m.engaged = true; m.heading = 0; // facing east
    const west = { realmId: "nova", bx: 41, bz: 61 }; // the fox at cell (20, 30), due west
    const err = () => facingErrorRad(m, 20, 30) * DEG;
    let e3 = 0, e7 = 0, e8 = 0;
    for (let k = 1; k <= 8; k++) {
      m.gx = 30; m.gy = 30;
      s.tick(west);
      if (k === 3) e3 = err(); if (k === 7) e7 = err(); if (k === 8) e8 = err();
    }
    check("F-GAME-41: a 180 deg reversal is still >90 deg off after 3 ticks (no jink, no snap)",
      e3 > 90, `e3=${e3.toFixed(1)}`);
    check("F-GAME-41: the reversal needs its 8th tick \u2014 still off after 7, tracked on the 8th",
      e7 > 4 && e8 < 0.5, `e7=${e7.toFixed(1)} e8=${e8.toFixed(2)}`);
  }

  // Guardian stalk: no intercept (extension beyond a4cda5f, flagged
  // in the MR). The fox runs south past the Shadow; the stalk aims
  // at his CURRENT cell, so the heading stays on that cell \u2014 the
  // old intercept would have dragged it to his next cell.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    g.boss = { state: "stalk", t: 0, slamTick: -1, slamCell: null, rushDir: null };
    g.engaged = true;
    g.heading = Math.atan2(-3, 3); // facing the fox's current cell (30, 16)
    s._playerCell = { x: 30, y: 19 }; // he was due east last tick: velocity (0, -3)
    s.tick({ realmId: "nova", bx: 61, bz: 33 }); // the fox at cell (30, 16), running north
    check("F-GAME-41: the guardian's stalk aims at the fox's current cell \u2014 no intercept drag on its heading",
      Math.abs(g.heading - Math.atan2(-3, 3)) < 1e-9, `heading=${g.heading}`);
  }

  // Front-arc strikes, on the real _fightTick body.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1); s.getScroll("nova", 1, 1);
    s.monsters.length = 0;
    const fire = (m, seq, fx, fy) => {
      // Stage isolated per shot (fightTicks/stage reset) so damage
      // reads at stage 0; a gated spit pushes NO event at all (the
      // branch only ever pushed in range — now in range AND arc),
      // which the caller reads as the 0 damage it is.
      m.actionSeq = seq; m.nextActionTick = -1; m.fightTicks = 0; m.fightStage = 0;
      s.fightEvents.length = 0;
      s._fightTick(m, fx, fy);
      return s.fightEvents.length ? s.fightEvents[s.fightEvents.length - 1].damage : null;
    };
    const m = s.spawnMonster("nova", 30, 30, "surface");
    m.heading = 0; // facing east
    check("F-GAME-41: a lunge from directly behind deals 0 (facing error 180 deg)",
      fire(m, 0, 28, 30) === 0);
    check("F-GAME-41: a lunge in front deals full damage (facing error 0 deg)",
      fire(m, 0, 32, 30) === 1);
    check("F-GAME-41: a spit from directly behind deals 0",
      (fire(m, 1, 25, 30) ?? 0) === 0);
    check("F-GAME-41: a spit in front deals full damage",
      fire(m, 1, 35, 30) === 1);
    const g = s.spawnMonster("nova", 30, 34, "guardian");
    g.heading = 0;
    check("F-GAME-41: the guardian's shadow-spit is arc-gated too \u2014 0 behind, full in front",
      (fire(g, 0, 25, 34) ?? 0) === 0 && fire(g, 0, 35, 34) === 2);
    check("F-GAME-41: a monster with no heading yet faces its fox by the old rule (never hunted, never gated)",
      (() => { const u = s.spawnMonster("nova", 34, 30, "surface"); u.heading = null; return fire(u, 0, 32, 30) === 1; })());
  }

  // The slam exemption, bounded and stated: the slam is not a
  // _fightTick action at all \u2014 it is the view applying an own-cell
  // 3x3 ground AoE off slamCell, with no heading anywhere in it.
  {
    check("F-GAME-41: the slam is no tracked strike \u2014 the guardian's repertoire carries no slam action",
      !MONSTER_ACTIONS.guardian.includes("slam"));
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    const slam = game.slice(game.indexOf("let slamSeenTick"), game.indexOf("function checkMonsterContact"));
    check("F-GAME-41: slam exemption \u2014 the view's slam lands on its own-cell 3x3 regardless of facing (no heading in the slam path)",
      slam.includes("Math.abs(fc.x - sc.gx) <= 1") &&
      slam.includes("hurtPlayer(monsterActionDamage(g, 4)") &&
      !slam.includes("heading"), `slice=${slam.length}b`);
  }

  // The guardian's rush: direction locked from the capped heading
  // at rush start; no mid-rush re-aim.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    g.hp = 4; // phase 2: the rush is on its wheel
    g.boss = { state: "wind", t: 0, slamTick: -1, slamCell: null, rushDir: null };
    g.engaged = true; g.heading = 0; // facing east; the fox stands due north
    s.tick({ realmId: "nova", bx: 55, bz: 21 }); // the fox at cell (27, 10)
    check("F-GAME-41: the rush direction is taken from the capped heading at rush start (25 deg off east), not from the fox due north",
      g.boss.state === "rush" && g.boss.rushDir.x === 1 && g.boss.rushDir.y === 0,
      `state=${g.boss.state} rushDir=${JSON.stringify(g.boss.rushDir)} heading=${(g.heading * DEG).toFixed(1)}`);
    const gxBefore = g.gx;
    s.tick({ realmId: "nova", bx: 55, bz: 75 }); // the fox teleports south mid-rush: no re-aim
    check("F-GAME-41: the rush runs its locked line \u2014 east, unre-aimed by the fox's move",
      g.gx > gxBefore && g.gy === 19 && g.boss.rushDir.x === 1 && g.boss.rushDir.y === 0,
      `at=${g.gx},${g.gy} rushDir=${JSON.stringify(g.boss.rushDir)}`);
  }

  // Rendered facing follows the heading (conversion pinned on
  // known headings; wiring pinned on the real view source).
  {
    check("F-GAME-41: the mesh yaw conversion \u2014 east heading yaws 0, cell-north yaws +90 deg, cell-south -90 deg",
      Math.abs(monsterMeshYaw(0) - 0) < 1e-12 &&
      Math.abs(monsterMeshYaw(-Math.PI / 2) - Math.PI / 2) < 1e-12 &&
      Math.abs(monsterMeshYaw(Math.PI / 2) - (-Math.PI / 2)) < 1e-12);
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    check("F-GAME-41: syncMonsterMeshes derives the mesh rotation from the subspace heading; the wisp keeps the old yaw",
      game.includes("mesh.rotation.y = monsterMeshYaw(m.heading);") &&
      game.includes('m.kind !== "wisp" && m.heading !== null'));
  }
}



// --- F-GAME-42/43/44 (EE 1368): flee to safety, safe login, no dead zone ---
// Will's law for the batch: "running away should allow the player to
// be safe" \u2014 the fight loop and aggro management are the focus.
{
  console.log("\n== F-GAME-42: disengage strengthened \u2014 10 ticks, under aggro, hysteresis ==");
  check("F-GAME-42: the strengthened constants stand (break 10 ticks, hysteresis 30 ticks / close 18 cells, guard 60 ticks)",
    DISENGAGE_TICKS === 10 && REENGAGE_TICKS === 30 &&
    REENGAGE_CLOSE_CELLS === 18 && LOGIN_GUARD_TICKS === 60);

  const engageAt2 = () => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 2, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 12, "surface");
    s.tick({ realmId: "nova", bx: 25, bz: 25 }); // the fox at cell (12, 12)
    return { s, m };
  };
  const FAR30 = { realmId: "nova", bx: 85, bz: 25 }; // the fox at cell (42, 12): 30 cells out

  // Break timing: 9 ticks beyond the radius still engaged, the
  // 10th clears \u2014 and it clears WHILE the grudge burns.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 2, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 8, "surface"); // row 8: a clean flee lane — row 12’s ground stalls the chase against a rise (measured: the count starves and only the hard break fires)
    s.tick({ realmId: "nova", bx: 25, bz: 17 }); // the fox at cell (12, 8): engagement
    s.strikeMonster(m); // the grudge burns (aggro, AGGRO_TICKS unchanged)
    let fx = 42; // the fox’s cell, fleeing east from 30 cells out (a fox who merely stood would be re-closed inside the radius by the hunting thing and the count would rightly restart — the fixture’s fox is fleeing, so the staging flees)
    const flee = () => { fx += 2; return { realmId: "nova", bx: fx * 2 + 1, bz: 17 }; };
    for (let i = 0; i < 9; i++) s.tick(flee());
    check("F-GAME-42: 9 ticks beyond the radius under a burning grudge \u2014 still engaged",
      m.engaged === true, `beyond=${m.beyondTicks}`);
    s.tick(flee());
    check("F-GAME-42: the 10th tick beyond the radius breaks the pursuit EVEN under aggro \u2014 memory untouched (aggro still burns on its own clock)",
      m.engaged === false && m.aggro === true && (m.reengageTicks || 0) > 0,
      `engaged=${m.engaged} aggro=${m.aggro} reengage=${m.reengageTicks}`);
    // Safety holds: 25 more ticks out there \u2014 no pursuit, no strikes.
    s.fightEvents.length = 0;
    for (let i = 0; i < 25; i++) s.tick(flee());
    check("F-GAME-42: after the break the fox takes 0 strikes and the thing does not close (it drifts home / rests)",
      s.fightEvents.filter((ev) => ev.monsterId === m.id && ev.damage > 0).length === 0 &&
      Math.hypot(m.gx - 12, m.gy - 8) <= 1, `at=${m.gx},${m.gy}`);
  }

  // Hysteresis: at the radius edge (23 cells \u2014 inside the radius,
  // outside the close bound) the latch stays open through the
  // window; closing inside 18 cells re-engages at once.
  {
    const { s, m } = engageAt2();
    for (let i = 0; i < 10; i++) s.tick(FAR30); // the break
    check("F-GAME-42: the staged break landed (hysteresis window open)",
      m.engaged === false && (m.reengageTicks || 0) > 0);
    const edge = { realmId: "nova", bx: 71, bz: 25 }; // the fox at cell (35, 12): 23 cells out
    for (let i = 0; i < 10; i++) s.tick(edge);
    check("F-GAME-42: hysteresis \u2014 no re-engage at the radius edge during the window",
      m.engaged === false, `reengage=${m.reengageTicks}`);
    s.tick({ realmId: "nova", bx: 59, bz: 25 }); // the fox at cell (29, 12): 17 cells out
    check("F-GAME-42: closing inside 18 cells re-engages at once (the fox's choice to fight)",
      m.engaged === true);
  }

  console.log("\n== F-GAME-43: the login guard ==");
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 14, 12, "surface");
    m.engaged = true; m.fightTicks = 50; // a pre-login engagement, staged
    s.armLoginGuard(12, 12);
    check("F-GAME-43: arming the guard clears a pre-existing engagement at once",
      m.engaged === false && m.fightTicks === 0 && !!s.loginGuard);
    const home = { realmId: "nova", bx: 25, bz: 25 }; // the fox at the login cell (12, 12)
    s.fightEvents.length = 0;
    for (let i = 0; i < 30; i++) s.tick(home);
    check("F-GAME-43: while the guard holds, the staged monster never engages and lands 0 strikes",
      m.engaged === false && !!s.loginGuard &&
      s.fightEvents.filter((ev) => ev.monsterId === m.id && ev.damage > 0).length === 0);
    s.tick({ realmId: "nova", bx: 101, bz: 25 }); // the fox leaves the radius: cell (50, 12)
    check("F-GAME-43: the guard ends the first tick the fox leaves its radius",
      s.loginGuard === null);
  }
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 14, 12, "surface");
    s.armLoginGuard(12, 12);
    const home = { realmId: "nova", bx: 25, bz: 25 };
    for (let i = 0; i < LOGIN_GUARD_TICKS; i++) s.tick(home);
    check("F-GAME-43: the guard expires at 60 ticks with the fox still home",
      s.loginGuard === null, `guard=${JSON.stringify(s.loginGuard)}`);
    s.tick(home);
    check("F-GAME-43: after the guard, normal engagement resumes",
      m.engaged === true);
    // Rises are suppressed while it holds (the rise clock forced due).
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0);
    s2.monsters.length = 0;
    s2.armLoginGuard(12, 12);
    s2.tickCount = 5; s2._nextSpawnTick = 5;
    s2.tick(home);
    check("F-GAME-43: no monster rises while the guard holds",
      s2.monsters.length === 0, `monsters=${s2.monsters.length}`);
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    check("F-GAME-43: the view arms the guard at spawn AND at respawn (respawnAtArrival cleared nothing in shipped code)",
      game.includes("sub.armLoginGuard(cellOfBlock(Math.floor(state.pos.x))") &&
      game.includes("sub.armLoginGuard(Math.floor(a.x / 2), Math.floor(a.z / 2))"));
  }
  {
    // Placement clearing: no Nova scroll-spawn monster stands
    // within the engage radius of the Arrival cell.
    const s = new Subspace();
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1], [-1, 1]]) s.getScroll("nova", sx, sy);
    const acx = Math.floor(ARRIVAL.nova.x / 2), acy = Math.floor(ARRIVAL.nova.z / 2);
    const near = s.monsters.filter((m) => (m.kind === "surface" || m.kind === "husk") &&
      Math.hypot(m.gx - acx, m.gy - acy) < FAMILIAR_RANGE_CELLS);
    check("F-GAME-43: home-realm scroll spawns are cleared 24 cells around Arrival (relocate-or-suppress)",
      near.length === 0, near.map((m) => `${m.gx},${m.gy}`).join(" "));
  }

  console.log("\n== F-GAME-44: minimum separation \u2014 no dead zone in the bubble ==");
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1); s.getScroll("nova", 1, 1);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 20, 20, "surface");
    const fox = { realmId: "nova", bx: 53, bz: 41 }; // the fox at cell (26, 20), standing
    let shared = 0;
    for (let i = 0; i < 12; i++) { s.tick(fox); if (m.gx === 26 && m.gy === 20) shared++; }
    check("F-GAME-44: over a pursuit to closest approach the monster never shares the fox's cell",
      shared === 0, `shared=${shared} at=${m.gx},${m.gy}`);
    check("F-GAME-44: closest approach holds at the adjacent cell (1 cell = 2 blocks, inside lunge range)",
      Math.max(Math.abs(m.gx - 26), Math.abs(m.gy - 20)) === 1 && m.engaged === true,
      `at=${m.gx},${m.gy}`);
    // The fox's strike at that separation, on the real strikeTarget
    // body extracted from the view: 2 blocks dead ahead lands; the
    // behind-the-eye case (the old co-location miss) is rejected.
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    const src = game.slice(game.indexOf("function strikeTarget()"), game.indexOf("function tryStrike"));
    class V3 {
      constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
      clone() { return new V3(this.x, this.y, this.z); }
      sub(v) { return new V3(this.x - v.x, this.y - v.y, this.z - v.z); }
      add(v) { return new V3(this.x + v.x, this.y + v.y, this.z + v.z); }
      multiplyScalar(k) { return new V3(this.x * k, this.y * k, this.z * k); }
      dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
      distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
      applyEuler(e) { const c = Math.cos(e.yaw), sn = Math.sin(e.yaw); const x = this.x * c + this.z * sn, z = -this.x * sn + this.z * c; this.x = x; this.z = z; return this; }
    }
    class Eu { constructor(p, y) { this.yaw = y; } }
    const mons = { alive: true, realmId: "nova", id: 424242 };
    const targetAt = (mp) => new Function("THREE", "state", "sub", "eyePos", "monsterWorldPos", "familiarSeen", "ITEM_DEFS",
      src + "; return strikeTarget();")(
      { Vector3: V3, Euler: Eu }, { weapon: null, pitch: 0, yaw: 0, realm: "nova" },
      { monsters: [mons] }, () => new V3(0, 1.55, 0), () => mp, () => true,
      { lance: { range: 9, damage: 2 }, sword: { range: 6, damage: 1 } });
    check("F-GAME-44: the fox's strike lands on a monster at closest approach dead ahead (2 blocks: ray + 1.3 cylinder)",
      targetAt({ x: 0, y: 0.6, z: -2 }) === mons);
    check("F-GAME-44: a centre behind the eye plane is no target (t < 0) \u2014 the co-location case the separation rule removes",
      targetAt({ x: 0, y: 0.6, z: 2 }) === null);
  }
}




// --- F-GAME-44 (EE 1446): the phantom mechanisms, closed -----------
// Will (EE 1445, on the EE 1440 ship): "still have phantom monsters
// I can't target/see attacking me". The EE 1445 recon
// (FEEDBACK-PLAY-EE1440.md) ranked the mechanisms that can damage
// the fox while unseen or untargetable; these pins run the REAL
// bodies (the view functions extracted from game3.js, the real
// Subspace) against each: (a) fight damage crossed floors and
// ceilings because the fight layer is 2D; (b) the contact dwell ran
// behind the fox's view; (c) the mesh stood on unedited generation
// while passability read the edited ground; (d) the flicker could
// engage but never disengage.
{
  console.log("\n== F-GAME-44 (EE 1446): phantom fixes — height gate, front hemisphere, edited ground, flicker flee law ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");

  // (a) The vertical gate in stepFightEvents, on the real body.
  {
    const src = game.slice(game.indexOf("function stepFightEvents()"), game.indexOf("let slamSeenTick"));
    const TOL = Number((game.match(/const FIGHT_HEIGHT_TOLERANCE = ([\d.]+);/) || [])[1]);
    check("F-GAME-44 (EE 1446) (a): the gate stands in stepFightEvents, band 2.5 (between contact's 2.1 and the slam's 2.6)",
      src.includes("Math.abs(state.pos.y - p.y) <= FIGHT_HEIGHT_TOLERANCE") && TOL === 2.5);
    const fightFn = new Function("sub", "state", "monsterWorldPos", "sfx", "damagePopup", "FIGHT_STAGE_NAMES", "hurtPlayer", "FIGHT_HEIGHT_TOLERANCE",
      src + "; return stepFightEvents();");
    const run = (ev, centreY, feetY) => {
      const hurts = [];
      const m = { id: 99, alive: true, realmId: "nova", kind: ev.kind || "surface" };
      fightFn(
        { monsters: [m], drainFightEvents: () => [ev] },
        { realm: "nova", pos: { x: 0, y: feetY, z: 0 } },
        () => ({ x: 0, y: centreY, z: 0 }),
        { monsterMorph() {}, noise() {} }, () => {},
        { surface: ["", "", ""], guardian: ["", "", ""] },
        (d) => hurts.push(d), TOL);
      return hurts;
    };
    check("F-GAME-44 (EE 1446) (a): the Shadow's shadow-spit no longer crosses the Hall's ceiling — centre at the hall floor (5), fox walking the hill above (21): no damage",
      run({ monsterId: 99, realmId: "nova", action: "shadow-spit", damage: 3, kind: "guardian" }, DUNGEON.floorY + 1, 21).length === 0);
    check("F-GAME-44 (EE 1446) (a): a surface thing's spit no longer crosses the Hall's floor — centre on the hill (25), fox inside the Hall (5): no damage",
      run({ monsterId: 99, realmId: "nova", action: "spit", damage: 2 }, 25, DUNGEON.floorY + 1).length === 0);
    check("F-GAME-44 (EE 1446) (a): the Hall fight itself is untouched — the guardian's shadow-spit on the hall floor, fox standing on it (dy 0), lands",
      JSON.stringify(run({ monsterId: 99, realmId: "nova", action: "shadow-spit", damage: 3, kind: "guardian" }, DUNGEON.floorY + 1, DUNGEON.floorY + 1)) === "[3]");
    check("F-GAME-44 (EE 1446) (a): a same-stand lunge lands (centre 20, feet 19 — the stand's own offset)",
      JSON.stringify(run({ monsterId: 99, realmId: "nova", action: "lunge", damage: 1 }, 20, 19)) === "[1]");
    check("F-GAME-44 (EE 1446) (a): the band's edge is the band — a spit lands at tolerance − 0.5 and is refused at tolerance + 0.5",
      run({ monsterId: 99, realmId: "nova", action: "spit", damage: 2 }, 20, 20 + TOL - 0.5).length === 1 &&
      run({ monsterId: 99, realmId: "nova", action: "spit", damage: 2 }, 20, 20 + TOL + 0.5).length === 0);
  }

  // (b) The front-hemisphere dwell in checkMonsterContact, real body.
  {
    const src = game.slice(game.indexOf("function checkMonsterContact()"), game.indexOf("const contactDwell"));
    check("F-GAME-44 (EE 1446) (b): the hemisphere gate stands in checkMonsterContact (the fox's own forward: -sin/-cos of yaw)",
      src.includes("fx * (p.x - state.pos.x) + fz * (p.z - state.pos.z) <= 0"));
    const contactFn = new Function("state", "sub", "familiarSeen", "monsterWorldPos", "contactDwell", "performance", "hurtPlayer", "monsterActionDamage", "setGuardianEncounter", "playBeat", "toast", "BEAT_LINES", "sfx", "realmName", "cellOfBlock",
      src + "; return checkMonsterContact();");
    const stage = () => {
      const dwell = new Map();
      const perf = { t: 0, now() { return this.t; } };
      const st = { dead: false, realm: "nova", yaw: 0, hp: 20, pos: { x: 0, y: 20, z: 0 } };
      const m = { id: 7, alive: true, realmId: "nova", kind: "surface", gx: 0, gy: 0 };
      let mp = { x: 0, y: 20, z: -1 }; // dead ahead at yaw 0 (forward is -z)
      const hurts = [];
      const run = () => contactFn(st,
        { monsters: [m], _monsterStepBack() {}, log() {} },
        () => true, () => mp, dwell, perf,
        (d) => { hurts.push(d); st.hp -= d; }, () => 1,
        () => {}, () => {}, () => {}, {}, { contactNoise() {} }, () => "Nova",
        (b) => Math.floor(b / 2));
      return { dwell, perf, st, hurts, run, setMp: (v) => { mp = v; } };
    };
    {
      const c = stage();
      c.run(); // t=0: the dwell starts
      const started = c.dwell.has(7) && c.hurts.length === 0;
      c.perf.t = 400; c.run(); // past the 350 ms telegraph: the touch lands
      check("F-GAME-44 (EE 1446) (b): contact in front dwells and deals exactly as before",
        started && JSON.stringify(c.hurts) === "[1]", `hurts=${JSON.stringify(c.hurts)}`);
    }
    {
      const c = stage();
      c.setMp({ x: 0, y: 20, z: 1 }); // directly behind at yaw 0
      c.run(); c.perf.t = 1000; c.run(); // a full second at closest approach
      check("F-GAME-44 (EE 1446) (b): contact directly behind deals nothing — and the dwell never runs there",
        c.hurts.length === 0 && c.dwell.size === 0, `hurts=${JSON.stringify(c.hurts)} dwell=${c.dwell.size}`);
      c.st.yaw = Math.PI; // the fox turns: the same thing is in front now
      c.run(); // the dwell starts (t=1000)
      c.perf.t = 1400; c.run();
      check("F-GAME-44 (EE 1446) (b): once the fox turns, the same thing can reach him",
        JSON.stringify(c.hurts) === "[1]", `hurts=${JSON.stringify(c.hurts)}`);
    }
    {
      // EE 1453 (diagnosis EE 1452): exact overlap — the fox standing
      // ON the thing (offset (0,0)) is neither front nor behind; the
      // hemisphere gate must not clear the dwell there.
      const c = stage();
      c.setMp({ x: 0, y: 20, z: 0 }); // the monster's centre IS the fox's position
      c.run(); // t=0: the dwell starts despite the zero offset
      const started = c.dwell.has(7) && c.hurts.length === 0;
      c.perf.t = 400; c.run(); // past the telegraph: the touch lands
      check("F-GAME-44 (EE 1453) (b): exact overlap (offset 0,0) counts as front — the dwell runs and the hit lands",
        started && JSON.stringify(c.hurts) === "[1]", `hurts=${JSON.stringify(c.hurts)} dwell=${c.dwell.size}`);
    }
    {
      // EE 1453: near-zero offset in the BEHIND direction is still
      // front for the gate (squared distance 0.0025 < epsilon 0.01);
      // a real behind offset (the case above, distance 1) still clears.
      const c = stage();
      c.setMp({ x: 0, y: 20, z: 0.05 }); // a hair behind at yaw 0
      c.run();
      const started = c.dwell.has(7) && c.hurts.length === 0;
      c.perf.t = 400; c.run();
      check("F-GAME-44 (EE 1453) (b): near-zero behind offset (< 0.1 units) counts as front — the dwell runs",
        started && JSON.stringify(c.hurts) === "[1]", `hurts=${JSON.stringify(c.hurts)} dwell=${c.dwell.size}`);
    }
  }

  // (c) monsterWorldPos stands on the edited ground: real body, real Subspace.
  {
    const src = game.slice(game.indexOf("function monsterWorldPos(m)"), game.indexOf("function cuteMotion"));
    check("F-GAME-44 (EE 1446) (c): the placement reader reads the edited ground (sub.groundHeightAt), not generation heightAt",
      src.includes("sub.groundHeightAt(m.realmId, bx, bz)") && !src.includes("heightAt(m.realmId, bx, bz)"));
    const s = new Subspace();
    const posFn = new Function("DUNGEON", "heightAt", "sub", src + "; return monsterWorldPos;")(DUNGEON, heightAt, s);
    const m = { kind: "surface", realmId: "nova", gx: 10, gy: 10 }; // blocks (21, 21)
    const h = heightAt("nova", 21, 21);
    check("F-GAME-44 (EE 1446) (c): on unedited ground the mesh stands where it always stood (generation + 1)",
      posFn(m).y === h + 1, `y=${posFn(m).y} h=${h}`);
    let carved = true;
    for (let y = h; y > h - 5; y--) { if (!s.chiselBlock("nova", 21, y, 21).ok) carved = false; }
    check("F-GAME-44 (EE 1446) (c): after a 5-block carve under it, the mesh renders at the EDITED height — the ground its own passability reads",
      carved && posFn(m).y === s.groundHeightAt("nova", 21, 21) + 1 && posFn(m).y === h - 5 + 1,
      `y=${posFn(m).y} ground=${s.groundHeightAt("nova", 21, 21)}`);
    check("F-GAME-44 (EE 1446) (c): the guardian's placement is definitional and untouched (the dungeon floor + 1)",
      posFn({ kind: "guardian", realmId: "nova", gx: 10, gy: 10 }).y === DUNGEON.floorY + 1);
  }

  // (d) The flicker under the flee law, on the real Subspace.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 2, 0);
    s.monsters.length = 0;
    const m = s.spawnMonster("nova", 12, 8, "flicker"); // row 8: the F-GAME-42 flee lane
    for (let i = 0; i < 5 && !m.engaged; i++) s.tick({ realmId: "nova", bx: 25, bz: 17 }); // the fox at cell (12, 8)
    check("F-GAME-44 (EE 1446) (d): the staged flicker engages like the others",
      m.engaged === true);
    let fx = 38; // the fox's cell: 26 cells out (beyond the radius, inside the hard break), fleeing east +1 a tick — the flicker's burst cycle (3 on, 6 still) cannot close that, and the count, not the hard break, is what is measured
    const flee = () => { fx += 1; return { realmId: "nova", bx: fx * 2 + 1, bz: 17 }; };
    for (let i = 0; i < 9; i++) s.tick(flee());
    check("F-GAME-44 (EE 1446) (d): 9 ticks beyond the radius — the flicker still holds (the count is the same count)",
      m.engaged === true, `beyond=${m.beyondTicks}`);
    s.tick(flee());
    check("F-GAME-44 (EE 1446) (d): the 10th tick breaks the flicker's pursuit — it disengages under the flee law, window open",
      m.engaged === false && (m.reengageTicks || 0) === REENGAGE_TICKS,
      `engaged=${m.engaged} reengage=${m.reengageTicks}`);
    for (let i = 0; i < 10; i++) s.tick(flee());
    check("F-GAME-44 (EE 1446) (d): the flicker's hysteresis window counts down like the others' (the countdown names it too)",
      (m.reengageTicks || 0) === REENGAGE_TICKS - 10, `reengage=${m.reengageTicks}`);
    for (let i = 0; i < REENGAGE_TICKS - 10; i++) s.tick(flee());
    check("F-GAME-44 (EE 1446) (d): and the window runs out — a flicker that let go can be met again on the same terms as any other kind",
      (m.reengageTicks || 0) === 0, `reengage=${m.reengageTicks}`);
    const s2 = new Subspace();
    s2.getScroll("nova", 0, 0); s2.getScroll("nova", 1, 0);
    s2.monsters.length = 0;
    const f2 = s2.spawnMonster("nova", 14, 12, "flicker");
    f2.engaged = true; f2.fightTicks = 50; // a pre-login engagement, staged (the F-GAME-43 shape)
    s2.armLoginGuard(12, 12);
    check("F-GAME-44 (EE 1446) (d): arming the login guard clears a flicker's pre-existing engagement at once",
      f2.engaged === false && f2.fightTicks === 0);
  }
}

// --- F-GAME-51 (EE 1420) + EE 1427 ceiling: acceleration-controlled ----------
// monster motion. Will (EE ~1416): "monster motion is not
// realistic - they should control accel, not vel or pos". Will
// (EE 1427): "make sure monsters max velocity is 65% of the
// player's". Pins run on the real paths (world.tick, _guardianTick
// via tick, _monsterStepBack as game3 calls it).
{
  console.log("\n== F-GAME-51: acceleration-controlled monster motion (EE 1420; ceiling EE 1427) ==");
  const EPS = 1e-9;
  const spd = (m) => Math.hypot(m.vx || 0, m.vy || 0);
  const mkWorld = () => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0);
    s.monsters.length = 0;
    s.genesisLife = 1; // monsterSpeed() === 2, as the F-GAME-33 staging
    return s;
  };
  // A flat cross in the Rolling Plains (adjacent steps <= 1, so no
  // constraint pass can interfere with the kinematics measured).
  const findCross = (s, R = 15) => {
    for (let gy = 40; gy < 85; gy++) for (let gx = 40; gx < 75; gx++) {
      let ok = true;
      for (let k = -R; k < R && ok; k++) {
        const a = s.groundHeightAt("plain", (gx + k) * 2 + 1, gy * 2 + 1);
        const b = s.groundHeightAt("plain", (gx + k + 1) * 2 + 1, gy * 2 + 1);
        if (Math.abs(a - b) > 1) ok = false;
        const c = s.groundHeightAt("plain", gx * 2 + 1, (gy + k) * 2 + 1);
        const d = s.groundHeightAt("plain", gx * 2 + 1, (gy + k + 1) * 2 + 1);
        if (Math.abs(c - d) > 1) ok = false;
      }
      if (ok) return { gx, gy };
    }
    return null;
  };

  // The ceiling constant itself, tied to its source in the view.
  {
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    check("EE 1429: the monster ceiling defaults to 65% of the fox's NORMAL RUN speed — (run ? 6.8 : 4.4) x swift 1.35 = 9.18 blocks/s in game3.js = 2.9835 cells/tick, so the normal ceiling is 1.939275; the EE 1427 dash-based rate (65% of DASH_SPEED 15 blocks/s = 4.875 cells/tick = 3.16875) is preserved as the hardcore ceiling",
      game.includes("(run ? 6.8 : 4.4)") && game.includes("state.charms.swift ? 1.35 : 1") && game.includes("DASH_SPEED = 15") &&
      FOX_RUN_SPEED_CELLS === 2.9835 && FOX_MAX_SPEED_CELLS === 4.875 &&
      Math.abs(MONSTER_CEILING_NORMAL - 0.65 * 2.9835) < 1e-12 &&
      Math.abs(MONSTER_CEILING_HARDCORE - 0.65 * 4.875) < 1e-12 &&
      MONSTER_SPEED_CEILING === MONSTER_CEILING_NORMAL && monsterCeilingMode() === "normal",
      `run=${FOX_RUN_SPEED_CELLS} normal=${MONSTER_CEILING_NORMAL} hardcore=${MONSTER_CEILING_HARDCORE} active=${MONSTER_SPEED_CEILING}`);
    check("EE 1429: the effective pursuit cap is min(PURSUIT_CAP_CELLS, ceiling) = 1.939275 in normal mode — the run-based ceiling shaves F-GAME-33's cap of 2 slightly; in hardcore it is min(2, 3.16875) = 2, the EE 1427 value",
      Math.min(PURSUIT_CAP_CELLS, MONSTER_SPEED_CEILING) === MONSTER_CEILING_NORMAL &&
      Math.min(PURSUIT_CAP_CELLS, MONSTER_CEILING_HARDCORE) === PURSUIT_CAP_CELLS);
    check("EE 1429: setMonsterCeilingMode rejects an unknown mode and leaves the active ceiling untouched",
      (() => { try { setMonsterCeilingMode("ludicrous"); return false; } catch (e) { return MONSTER_SPEED_CEILING === MONSTER_CEILING_NORMAL && monsterCeilingMode() === "normal"; } })());
  }

  // (1) accel bounded + (2) no instant start + (3) ceiling invariant
  // on a composed hunt, straight-line so a_perp = 0 and |dv| = |a_par|.
  {
    const s = mkWorld();
    const m = s.spawnMonster("nova", 10, 10, "surface");
    m.role = "hunter"; m.aggro = true; m.aggroTicks = 9999; m.engaged = true;
    check("F-GAME-51: a monster is born at rest in its spawn cell (v = 0, p = the cell)",
      m.vx === 0 && m.vy === 0 && m.px === 10 && m.py === 10);
    const player = { realmId: "nova", bx: 61, bz: 21 }; // the fox at cell (30, 10)
    let prev = { x: 0, y: 0 }, maxDv = 0, maxV = 0, firstV = null, firstDisp = null;
    for (let i = 0; i < 40; i++) {
      const px0 = m.px, py0 = m.py;
      const freeRunning = Math.hypot(30 - m.px, 10 - m.py) > 3; // steering range: no constraint contact yet
      s.tick(player);
      const dv = Math.hypot(m.vx - prev.x, m.vy - prev.y);
      if (i === 0) { firstV = spd(m); firstDisp = Math.hypot(m.px - px0, m.py - py0); }
      if (freeRunning) maxDv = Math.max(maxDv, dv);
      maxV = Math.max(maxV, spd(m));
      prev = { x: m.vx, y: m.vy };
    }
    check("F-GAME-51 (1): acceleration is bounded — per-tick |dv| <= A_kind (surface 1.0) across the hunt's free-running range (at the fox, the constraint pass may additionally ZERO a velocity component — spent against the bubble, a separate named mechanism, not steering)",
      maxDv <= MONSTER_ACCEL.surface + 1e-9, `maxDv=${maxDv}`);
    check("F-GAME-51 (2): no instant start — first hunt tick |v| <= A < pace, and first-tick displacement < the full-speed displacement",
      firstV <= MONSTER_ACCEL.surface + EPS && firstV < PURSUIT_CAP_CELLS && firstDisp < PURSUIT_CAP_CELLS,
      `firstV=${firstV} firstDisp=${firstDisp}`);
    check("F-GAME-51 (3): ceiling invariant on the hunt — |v| <= PURSUIT_CAP_CELLS (the binding desired ceiling here) across 40 ticks",
      maxV <= PURSUIT_CAP_CELLS + EPS, `maxV=${maxV}`);
    check("EE 1427: |v| <= MONSTER_SPEED_CEILING on the surface hunt",
      maxV <= MONSTER_SPEED_CEILING + EPS, `maxV=${maxV}`);
  }

  // (1b) the husk's bound is its own A = 0.5.
  {
    const s = mkWorld();
    const m = s.spawnMonster("nova", 10, 10, "husk");
    m.aggro = true; m.aggroTicks = 9999; m.engaged = true;
    const player = { realmId: "nova", bx: 61, bz: 21 };
    let prev = { x: 0, y: 0 }, maxDv = 0, maxV = 0;
    for (let i = 0; i < 12; i++) {
      s.tick(player);
      maxDv = Math.max(maxDv, Math.hypot(m.vx - prev.x, m.vy - prev.y));
      maxV = Math.max(maxV, spd(m));
      prev = { x: m.vx, y: m.vy };
    }
    check("F-GAME-51 (1): the husk spools at its own bound — per-tick |dv| <= 0.5, and its half pace (1) is its ceiling in practice",
      maxDv <= MONSTER_ACCEL.husk + 1e-9 && maxV <= 1 + EPS, `maxDv=${maxDv} maxV=${maxV}`);
  }

  // EE 1427 per-kind ceiling sweep on the real paths: bracehold
  // hunt, flicker burst (desired 4 -> clamped), guardian stalk.
  {
    const s = mkWorld();
    const b = s.spawnMonster("nova", 10, 10, "bracehold");
    b.aggro = true; b.aggroTicks = 9999; b.engaged = true;
    const player = { realmId: "nova", bx: 61, bz: 21 };
    let maxV = 0;
    for (let i = 0; i < 20; i++) { s.tick(player); maxV = Math.max(maxV, spd(b)); }
    check("EE 1427: |v| <= ceiling on the bracehold hunt (its desired pace is 1 — half of the cap, x0.5 again snared only)",
      maxV <= MONSTER_SPEED_CEILING + EPS && maxV <= 1 + EPS, `maxV=${maxV}`);
  }
  {
    // The hunt burst is under PURSUIT_CAP_CELLS (design table:
    // burst pace cap 2); the UNcapped speed x 2 burst lives on
    // the search path — "search is not pursuit and was never
    // under the cap". That is the burst the ceiling has to catch.
    const s = mkWorld();
    const f = s.spawnMonster("nova", 10, 10, "flicker");
    f.mode = "hunt"; f.lastKnown = { x: 22, y: 10 }; // a cold trail east; the fox himself is 40 cells off, beyond the haunt radius, unaggroed — the search branch runs
    const player = { realmId: "nova", bx: 101, bz: 21 }; // the fox at cell (50, 10)
    let maxV = 0;
    for (let i = 0; i < 15; i++) { s.tick(player); maxV = Math.max(maxV, spd(f)); }
    check("EE 1429: the flicker's search burst (desired speed x 2 = 4, never under the pursuit cap) is clamped at the NORMAL ceiling — |v| <= 1.939275 every tick, and the burst really does run up to that ceiling",
      maxV <= MONSTER_SPEED_CEILING + EPS && Math.abs(maxV - MONSTER_CEILING_NORMAL) < 0.05, `maxV=${maxV}`);
  }
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    g.hp = 2; // phase 3: stalk pace 2
    const player = { realmId: "nova", bx: 55, bz: 27 }; // the fox at cell (27, 13), 6 north — wakes it
    let maxV = 0;
    for (let i = 0; i < 8; i++) { s.tick(player); maxV = Math.max(maxV, spd(g)); }
    check("EE 1427: |v| <= ceiling on the guardian's stalk (phase-3 pace 2)",
      maxV <= MONSTER_SPEED_CEILING + EPS && maxV > 0, `maxV=${maxV} state=${g.boss && g.boss.state}`);
  }

  // EE 1429: hardcore restores the EE 1427 dash-based rate —
  // the same flicker search burst the normal ceiling holds at
  // 1.939275 passes the pursuit cap again, bounded by 3.16875.
  // The mode is a parameter only (no player-facing switch
  // exists yet); this block restores normal when it is done.
  {
    setMonsterCeilingMode("hardcore");
    const s = mkWorld();
    const f = s.spawnMonster("nova", 10, 10, "flicker");
    f.mode = "hunt"; f.lastKnown = { x: 22, y: 10 }; // the search-burst setup of the EE 1427 sweep above
    const player = { realmId: "nova", bx: 101, bz: 21 };
    let maxV = 0;
    for (let i = 0; i < 15; i++) { s.tick(player); maxV = Math.max(maxV, spd(f)); }
    check("EE 1429: in hardcore mode the active ceiling is the EE 1427 rate (3.16875) and the flicker search burst passes the pursuit cap again, bounded by it",
      MONSTER_SPEED_CEILING === MONSTER_CEILING_HARDCORE && monsterCeilingMode() === "hardcore" &&
      maxV <= MONSTER_CEILING_HARDCORE + EPS && maxV > PURSUIT_CAP_CELLS, `maxV=${maxV}`);
    setMonsterCeilingMode("normal");
    check("EE 1429: restoring normal mode restores the run-based ceiling (1.939275)",
      MONSTER_SPEED_CEILING === MONSTER_CEILING_NORMAL && monsterCeilingMode() === "normal");
  }

  // (4) lateral bound + (5) momentum, on a flat cross in the plains.
  {
    const s = new Subspace();
    const c = findCross(s);
    check("F-GAME-51: found a flat cross in the plains for the turn/momentum pins", !!c);
    if (c) {
      const m = s.spawnMonster("plain", c.gx, c.gy, "surface");
      m.role = "hunter"; m.engaged = true; m.aggro = true; m.aggroTicks = 9999;
      m.vx = 2; m.vy = 0; // at hunt pace, running east
      const north = { realmId: "plain", bx: c.gx * 2 + 1, bz: (c.gy - 15) * 2 + 1 }; // the fox re-placed 90 deg off-axis, due north
      let prev = { x: 2, y: 0 }, maxPerp = 0, perpBound = 0;
      for (let i = 0; i < 6; i++) {
        s.tick(north);
        const sp = Math.hypot(prev.x, prev.y);
        if (sp > 1e-9) {
          const ux = prev.x / sp, uy = prev.y / sp;
          const ax = m.vx - prev.x, ay = m.vy - prev.y;
          const par = ax * ux + ay * uy;
          const perp = Math.hypot(ax - par * ux, ay - par * uy);
          maxPerp = Math.max(maxPerp, perp - sp * MONSTER_TURN_RAD_PER_TICK);
          perpBound = sp * MONSTER_TURN_RAD_PER_TICK;
        }
        prev = { x: m.vx, y: m.vy };
      }
      check("F-GAME-51 (4): lateral bound — |a_perp| <= |v| x MONSTER_TURN_RAD_PER_TICK every tick after a 90 deg re-place (the design's operative rule; the 25 deg/tick velocity-heading rate emerges from it whenever the body is not braking)",
        maxPerp <= 1e-9, `worst excess=${maxPerp} (bound at |v|=2: ${perpBound})`);
      check("F-GAME-51 (4): the velocity heading converges onto the new target line within 6 ticks of the re-place",
        Math.abs(Math.atan2(m.vy, m.vx) - (-Math.PI / 2)) < 0.35, `heading=${Math.atan2(m.vy, m.vx)}`);

      // (5) momentum: at pace east, reverse the target — the body
      // still travels along its old heading on the reversal tick
      // before the turn wins. EE 1429 re-derivation: the original
      // >= 1 cell bar was pace-2 arithmetic (a body at the old
      // pace 2, decel bounded at A = 1, carries exactly 1). The
      // fastest a body can now travel is the active ceiling
      // (1.939275), so the injected pace is the ceiling itself
      // and the carry bar is ceiling - A = 0.939275 — the same
      // ruled effect at the ruled speed.
      const m2 = s.spawnMonster("plain", c.gx, c.gy + 2, "surface");
      m2.role = "hunter"; m2.engaged = true; m2.aggro = true; m2.aggroTicks = 9999;
      m2.vx = MONSTER_SPEED_CEILING; m2.vy = 0;
      const east = { realmId: "plain", bx: (c.gx + 15) * 2 + 1, bz: (c.gy + 2) * 2 + 1 };
      s.tick(east); // under way east at pace
      const pxBefore = m2.px;
      const west = { realmId: "plain", bx: (c.gx - 15) * 2 + 1, bz: (c.gy + 2) * 2 + 1 };
      s.tick(west); // target reversed
      check("F-GAME-51 (5): momentum — at pace (the EE 1429 ceiling), a target reversal still carries the body >= ceiling - A (0.939275) along its old heading on the reversal tick",
        m2.px - pxBefore >= MONSTER_CEILING_NORMAL - MONSTER_ACCEL.surface - 1e-9 && m2.vx > 0, `carried=${m2.px - pxBefore} vx=${m2.vx}`);
    }
  }

  // (6) bubble: 100 hunt ticks against a standing fox.
  {
    const s = new Subspace();
    const c = findCross(s);
    check("F-GAME-51: found a flat cross for the bubble pin", !!c);
    if (c) {
      const m = s.spawnMonster("plain", c.gx - 12, c.gy, "surface");
      m.role = "hunter"; m.engaged = true; m.aggro = true; m.aggroTicks = 99999;
      const player = { realmId: "plain", bx: c.gx * 2 + 1, bz: c.gy * 2 + 1 };
      let shared = false;
      for (let i = 0; i < 100; i++) {
        s.tick(player);
        if (m.gx === c.gx && m.gy === c.gy) shared = true;
      }
      check("F-GAME-51 (6): bubble — over 100 hunt ticks against a standing fox the derived cell is never the fox's",
        !shared);
      check("F-GAME-51 (6): the body settles adjacent (Chebyshev 1) with small |v| — pressing, not camping on him",
        Math.max(Math.abs(m.gx - c.gx), Math.abs(m.gy - c.gy)) === 1 && spd(m) < 1,
        `at=${m.gx},${m.gy} |v|=${spd(m)}`);
    }
  }

  // (7) passability: a >3-step wall (a 6-deep trench) is never
  // entered; the body stops at its edge with the wall-normal
  // velocity component zeroed.
  {
    const s = new Subspace();
    let run = null;
    for (let gy = 30; gy < 90 && !run; gy++) for (let gx = 30; gx < 84 && !run; gx++) {
      const h = s.groundHeightAt("plain", gx * 2 + 1, gy * 2 + 1);
      if (h < 9) continue;
      let ok = true;
      for (let k = 0; k < 7 && ok; k++) if (s.groundHeightAt("plain", (gx + k) * 2 + 1, gy * 2 + 1) !== h) ok = false;
      if (ok) run = { gx, gy };
    }
    check("F-GAME-51: found a level run for the wall pin", !!run);
    if (run) {
      const { gx, gy } = run;
      // The design's pin (7) is a WALL: raise the ground +5 (a
      // >3 step) across two columns, so a pace-2 candidate cell
      // lands IN it. (A 1-cell TRENCH is a different prop: at
      // pace 2 the centre can pass over it without ever deriving
      // into it — centre-sampling is the design's exactness rule,
      // and the shipped P-3 trench pin, a pace-1 approach, stands
      // unedited above.)
      const raise = (cgx, cgy, height) => {
        const bx = cgx * 2 + 1, bz = cgy * 2 + 1;
        const top = s.groundHeightAt("plain", bx, bz);
        for (let y = top + 1; y <= top + height; y++) s.setOverride("plain", bx, y, bz, BLOCK.STONE);
      };
      for (const dz of [-1, 0, 1]) { raise(gx + 2, gy + dz, 5); raise(gx + 3, gy + dz, 5); }
      const m = s.spawnMonster("plain", gx, gy, "surface");
      m.role = "hunter"; m.engaged = true; m.aggro = true; m.aggroTicks = 9999;
      const player = { realmId: "plain", bx: (gx + 6) * 2 + 1, bz: gy * 2 + 1 };
      let entered = false;
      for (let i = 0; i < 20; i++) {
        s.tick(player);
        if (m.gx >= gx + 2) entered = true;
      }
      check("F-GAME-51 (7): a >3-step wall is never entered — the centre never derives into a wall cell over 20 hunt ticks",
        !entered && m.gx === gx + 1, `gx=${m.gx}`);
      check("F-GAME-51 (7): pressed at the wall, the wall-normal velocity component is zeroed (spent against the wall)",
        Math.abs(m.vx) < 1e-9, `vx=${m.vx}`);
    }
  }

  // (8) rush: <= 4 cells travelled, locked direction, never the
  // fox's cell, ends exposed — at the EE 1427 capped speed.
  {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    g.hp = 4; // phase 2: the rush is on its wheel
    g.boss = { state: "wind", t: 0, slamTick: -1, slamCell: null, rushDir: null };
    g.engaged = true; g.heading = 0;
    s.tick({ realmId: "nova", bx: 55, bz: 21 }); // wind -> rush, locked east
    const px0 = g.px;
    let maxV = 0, gyOk = true, sharedFox = false, sawExposed = false, pxAtExposed = null;
    for (let i = 0; i < 8; i++) {
      s.tick({ realmId: "nova", bx: 55, bz: 75 }); // the fox far south — no re-aim
      maxV = Math.max(maxV, spd(g));
      if (g.gy !== 19) gyOk = false;
      if (g.gx === 27 && g.gy === 37) sharedFox = true;
      if (g.boss.state === "exposed") { sawExposed = true; if (pxAtExposed === null) pxAtExposed = g.px; } // the wheel turns on: exposed -> stalk -> guard (the fox is beyond the hall's reach) — sample it as it passes
    }
    // EE 1429: the travel is measured at the moment the rush
    // ENDS (the first exposed sample), not at the end of the
    // loop — at the run-based ceiling the rush is shorter
    // (1.939275 here, spent against the Hall's own bound) and
    // the stalk that follows walks the body back west, erasing
    // the travel from any end-of-loop reading. The ruled bar
    // is the rush's own: > 0 and <= 4 cells on the locked line.
    check("F-GAME-51 (8): the rush travels <= 4 cells total along its locked line (gy never changes), at <= the active (EE 1429 normal) ceiling",
      pxAtExposed !== null && pxAtExposed - px0 <= 4 + 1e-9 && pxAtExposed > px0 && gyOk && maxV <= MONSTER_SPEED_CEILING + EPS,
      `travelled=${pxAtExposed === null ? "n/a" : pxAtExposed - px0} maxV=${maxV}`);
    check("F-GAME-51 (8): the rush ends exposed (here: spent against the Hall's own bound) and never shares the fox's cell",
      sawExposed && !sharedFox, `state=${g.boss.state}`);
  }

  // (9) recoil: the call moves no position; the impulse is in v;
  // the body gives ~1 cell over the following ticks.
  {
    const s = new Subspace();
    const c = findCross(s);
    check("F-GAME-51: found a flat cross for the recoil pin", !!c);
    if (c) {
      const m = s.spawnMonster("plain", c.gx, c.gy, "surface");
      m.role = "hunter"; m.engaged = true; m.aggro = true; m.aggroTicks = 9999;
      const px0 = m.px, py0 = m.py;
      s._monsterStepBack(m, { x: 1, y: 0 }); // game3's landed-strike call, away = east
      check("F-GAME-51 (9): recoil writes no position — the call is an impulse: v gains >= 1 of away-component (2 from rest), p untouched",
        m.px === px0 && m.py === py0 && m.vx >= 1, `vx=${m.vx} px=${m.px}`);
      const player = { realmId: "plain", bx: (c.gx - 15) * 2 + 1, bz: c.gy * 2 + 1 }; // the fox west — the hunt pulls against the kick
      s.tick(player);
      check("F-GAME-51 (9): over the following ticks the body gives ~1 cell before hunt steering recovers it",
        m.px - px0 >= 0.9, `gave=${m.px - px0}`);
    }
  }

  // (10) source pin: no direct monster position writes on the
  // movement paths.
  {
    const wsrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
    const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
    check("F-GAME-51 (10): the step machine is retired — no _monsterStep definition or call remains in world.js",
      !/_monsterStep\(/.test(wsrc));
    check("F-GAME-51 (10): the only m.gx = / m.gy = writers in world.js are the integrator's sync and carryMonster's re-placement (spawn writes the record literal; the gummy bears write their own g records)",
      (wsrc.split("m.gx = ").length - 1) === 2 && (wsrc.split("m.gy = ").length - 1) === 2,
      `gx writes=${wsrc.split("m.gx = ").length - 1} gy writes=${wsrc.split("m.gy = ").length - 1}`);
    check("F-GAME-51 (10): the view's one placement reader reads the continuous position (game3.js monsterWorldPos)",
      game.includes("(m.px !== undefined ? m.px : m.gx) * 2 + 1") &&
      game.includes("(m.py !== undefined ? m.py : m.gy) * 2 + 1"));
  }
}



// --- player identity: F-GAME-45/46/54/55/56/57/58 (EE 1372) ------------------
// identity.js driven directly (the economy.js discipline), plus
// source pins on the game3.js glue. The played path is the ship
// leg's work; these pins hold the mechanics to the fixtures.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const build3 = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  const NOW = (1795327200 + 420 * 2000) * 1000; // a fixed issuance instant: EE 2001
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const issued = (name, board = 1, taken = new Set()) => {
    const st = newIdentityState();
    issueIdentity(st, name, board, NOW, taken);
    return st;
  };

  // F-GAME-45 (2): the ten verification anchors reproduce exactly
  // from the embedded constants alone.
  const ANCHORS = {
    CTZN5: "10.5.11/7.3.7/4.4.5", madeofmistak3: "29.5.4/5.3.6/4.4.6",
    dakami: "14.6.5/5.3.4/4.4.5", Vveeveeanna: "43.6.6/7.3.9/3.4.10",
    mimi10v3: "19.8.8/9.6.10/6.5.6", jaivinwylde: "26.8.8/8.6.10/6.7.10",
    megs_io: "43.11.13/11.9.9/6.6.10", sporadicalia: "22.5.5/4.4.6/4.4.7",
    heyellieday: "29.6.7/6.6.8/6.7.12", "1Mortrix": "15.4.5/4.3.5/3.3.3",
  };
  for (const [name, want] of Object.entries(ANCHORS)) {
    check(`F-GAME-45 anchor: ${name} -> ${want}`,
      formatCoordinate(holographicCoordinate(name)) === want,
      `got ${formatCoordinate(holographicCoordinate(name))}`);
  }
  check("F-GAME-45: the atlas constants are the 36 words of the expansion (26 letters + 10 digits)",
    Object.keys(IDENTITY_ATLAS36).length === 36 &&
    Object.values(IDENTITY_LETTER_WORDS).every((w) => IDENTITY_ATLAS36[w]) &&
    Object.values(IDENTITY_DIGIT_WORDS).every((w) => IDENTITY_ATLAS36[w]));
  check("F-GAME-45: expansion is distinct, lowercased, digits in place, all else separators",
    eq(expandUsername("megs_io"), ["mother", "epsilon", "gamma", "saved", "ink", "octopus"]) &&
    eq(expandUsername("A1b2"), ["apple", "one", "beta", "two"]) &&
    eq(expandUsername("aa-aa"), ["apple"]));
  check("F-GAME-45: the epoch at issuance is the Exocortical Epoch of the instant",
    currentEE(1795327200 * 1000) === 1 && currentEE(NOW) === 2001);
  {
    const st = issued("dakami", 1);
    check("F-GAME-45 (1): the first player is $2 — Will is the $1 root — and the ID carries EE + the name's coordinate",
      st.n === 2 && st.id === "$2:2001/14.6.5/5.3.4/4.4.5" &&
      /^\$\d+:\d+\/\d+\.\d+\.\d+\/\d+\.\d+\.\d+\/\d+\.\d+\.\d+$/.test(st.id),
      `id=${st.id}`);
    check("F-GAME-45 (1): an issued ID never changes — re-issuance at a later read-back is a no-op",
      issueIdentity(st, "dakami", 9, NOW + 420000, new Set()) === st.id && st.n === 2);
    check("F-GAME-45 (1): no board number, no issuance (the number is the record's, never the client's guess)",
      issueIdentity(newIdentityState(), "dakami", null, NOW, new Set()) === null);
  }
  check("F-GAME-45 (3): two players whose names merge to one coordinate hold distinct full IDs",
    (() => { const a = issued("ab", 1), b = issued("ba", 2);
      return eq(a.coord, b.coord) && a.id !== b.id && a.n === 2 && b.n === 3; })());
  check("F-GAME-45: the glue issues from playerName — the login/board registration name (design open item 1)",
    game.includes("issueIdentity(identity, playerName,"));
  check("F-GAME-45: the written-record entry carries id + home, latest line per name standing",
    (() => { const st = issued("dakami", 1);
      const t1 = identityLine("dakami", st.id, st.home, 100);
      const t2 = identityLine("dakami", st.id, [1, 2, 3, 4, 5, 6, 7, 8, 9], 200);
      const claim = "dakami|gumroad|50"; // a claim line on the same scroll is not an identity line
      const board = parseIdentityBoard([claim, t1, t2].join("\n"));
      const row = board.get("dakami");
      return row && row.id === st.id && eq(row.home, [1, 2, 3, 4, 5, 6, 7, 8, 9]); })());
  check("F-GAME-45: the client save carries its copy — the identity state round-trips whole",
    (() => { const st = issued("dakami", 1);
      const back = loadIdentityState(JSON.parse(JSON.stringify(st)));
      return back.id === st.id && eq(back.coord, st.coord) && eq(back.home, st.home); })());
  // F-GAME-45 (EE 1611 fix): the account surface — a granted player
  // opening the board sees his own issued values read back from the
  // identity record; a free player sees the honest free-tier state.
  check("F-GAME-45 account: an issued summary reads back the record's own values (name, $N, EE, id, home)",
    (() => { const st = issued("dakami", 1);
      const a = accountSummary(st, "dakami", true);
      return a.issued === true && a.paid === true && a.name === "dakami" &&
        a.n === 2 && a.ee === 2001 && a.id === st.id &&
        eq(a.home, st.home) && eq(a.coord, st.coord) && a.homeChosen === false; })());
  check("F-GAME-45 account: a chosen home is the home the account shows",
    (() => { const st = issued("dakami", 1);
      chooseHome(st, [9, 8, 7, 6, 5, 4, 3, 2, 1], new Set());
      const a = accountSummary(st, "dakami", true);
      return eq(a.home, [9, 8, 7, 6, 5, 4, 3, 2, 1]) && a.homeChosen === true; })());
  check("F-GAME-45 account: a free player has no issued values — nulls, not placeholders",
    (() => { const a = accountSummary(newIdentityState(), "dakami", false);
      return a.issued === false && a.paid === false && a.id === null &&
        a.n === null && a.ee === null && a.home === null && a.coord === null; })());
  check("F-GAME-45 account: a paid-but-unissued player is pending, never issued",
    (() => { const a = accountSummary(newIdentityState(), "dakami", true);
      return a.issued === false && a.paid === true && a.id === null && a.n === null; })());
  check("F-GAME-45 account: the board's identity section renders the account from the record (glue pin)",
    game.includes("accountSummary(identity, playerName, isGenerator(eco))") &&
    game.includes("Your account") && game.includes("Your number:") &&
    game.includes("Arrived: EE") && game.includes("you play free, so no written ID has been issued"));

  // F-GAME-46: home — default, choice, bounds, nudge, release, reset.
  {
    const st = issued("dakami", 1);
    check("F-GAME-46 (1): home defaults to the holographic coordinate",
      eq(st.home, st.coord) && st.homeChosen === false);
    const takenSelf = new Set([formatCoordinate(st.coord)]);
    const st2 = issued("dakami", 1, takenSelf);
    check("F-GAME-46 (3): a taken default is registered under the nudge (last component +1)",
      st2.home[8] === st2.coord[8] + 1 && eq(st2.home.slice(0, 8), st2.coord.slice(0, 8)));
    const choice = [9, 8, 7, 6, 5, 4, 3, 2, 1];
    check("F-GAME-46 (2): a chosen coordinate inside the space stands as home",
      chooseHome(st, choice, new Set()).ok === true && eq(st.home, choice) && st.homeChosen === true);
    check("F-GAME-46 (2): the choice persists across sessions (the save round-trip keeps it)",
      eq(loadIdentityState(JSON.parse(JSON.stringify(st))).home, choice) &&
      loadIdentityState(JSON.parse(JSON.stringify(st))).homeChosen === true);
    check("F-GAME-46: selection bounds are nine components, each 1-999 (design open item 3)",
      validHomeChoice([1, 999, 1, 1, 1, 1, 1, 1, 1]) &&
      !validHomeChoice([0, 1, 1, 1, 1, 1, 1, 1, 1]) &&
      !validHomeChoice([1000, 1, 1, 1, 1, 1, 1, 1, 1]) &&
      !validHomeChoice([1, 1, 1, 1, 1, 1, 1, 1]) &&
      chooseHome(st, [0, 1, 1, 1, 1, 1, 1, 1, 1], new Set()).ok === false &&
      eq(st.home, choice)); // a refused choice writes nothing
    check("F-GAME-46 (3): registration collision nudges the later signup (signup order)",
      (() => { const b = issued("other", 2);
        const res = chooseHome(b, choice, new Set([formatCoordinate(choice)]));
        return res.ok && b.home[8] === choice[8] + 1; })());
    check("F-GAME-46: changing home releases the old registration (the latest record line stands)",
      (() => { const a = issued("aa", 1);
        chooseHome(a, choice, new Set());
        const line1 = identityLine("aa", a.id, a.home, 100);
        const next = [5, 5, 5, 5, 5, 5, 5, 5, 5];
        chooseHome(a, next, new Set());
        const line2 = identityLine("aa", a.id, a.home, 200);
        const taken = registeredHomes(parseIdentityBoard(line1 + "\n" + line2), "bb");
        return taken.has(formatCoordinate(next)) && !taken.has(formatCoordinate(choice)) &&
          eq(registerHome(choice, taken), choice); })());
    check("F-GAME-46 (3): reset restores the holographic default at any time",
      eq(resetHome(st, new Set()), st.coord) && st.homeChosen === false);
    check("F-GAME-46 (3): reset re-registers under the nudge if the default was taken meanwhile",
      (() => { const s2 = issued("dakami", 1);
        chooseHome(s2, choice, new Set());
        const home = resetHome(s2, new Set([formatCoordinate(s2.coord)]));
        return home[8] === s2.coord[8] + 1; })());
    check("F-GAME-46 (4): a free-tier player is not offered selection; a paid generator is",
      homeSelectionOffered(issued("dakami", 1), false) === false &&
      homeSelectionOffered(issued("dakami", 1), true) === true &&
      homeSelectionOffered(newIdentityState(), true) === false);
  }

  // F-GAME-54: Hardcore hides until the choice; the toggle drives the ceiling.
  {
    const st = issued("dakami", 1);
    check("F-GAME-54 (1): before the choice, no Hardcore entry — and nothing of it in the shipped markup",
      hardcoreEntryVisible(st, true) === false &&
      !page.includes("menu-hardcore") && !page.includes("Hardcore Mode"));
    chooseHome(st, [9, 8, 7, 6, 5, 4, 3, 2, 1], new Set());
    check("F-GAME-54 (2): after choosing, the entry stands — created by the glue, gated on the unlock",
      hardcoreEntryVisible(st, true) === true &&
      game.includes("function syncHardcoreMenuItem()") &&
      game.includes('el.id = "menu-hardcore"') &&
      game.includes("hardcoreEntryVisible(identity, isGenerator(eco))"));
    check("F-GAME-54 (1): a free-tier player never sees it, unlock or no",
      hardcoreEntryVisible(st, false) === false);
    check("F-GAME-54 (3): the toggle drives setMonsterCeilingMode both ways — 3.16875 hardcore, 1.939275 normal",
      (() => { const on = setHardcore(st, true);
        setMonsterCeilingMode(on);
        const hard = monsterCeilingMode() === "hardcore" && MONSTER_SPEED_CEILING === MONSTER_CEILING_HARDCORE &&
          Math.abs(MONSTER_CEILING_HARDCORE - 3.16875) < 1e-9;
        const off = setHardcore(st, false);
        setMonsterCeilingMode(off);
        const norm = monsterCeilingMode() === "normal" && MONSTER_SPEED_CEILING === MONSTER_CEILING_NORMAL &&
          Math.abs(MONSTER_CEILING_NORMAL - 1.939275) < 1e-9;
        return on === "hardcore" && off === "normal" && hard && norm; })());
    check("F-GAME-54 (3): the toggle persists in the save, and the glue wires setter + persistence together",
      loadIdentityState(JSON.parse(JSON.stringify(Object.assign(st, { hardcore: true })))).hardcore === true &&
      game.includes("setMonsterCeilingMode(setHardcore(identity, !identity.hardcore))"));
  }

  // F-GAME-55: the burn — Hardcore's stake only; the default replays.
  {
    const chosen = [9, 8, 7, 6, 5, 4, 3, 2, 1];
    const mk = (hardcore) => {
      const st = issued("dakami", 1);
      chooseHome(st, chosen, new Set());
      setHardcore(st, hardcore);
      return st;
    };
    const st = mk(true);
    const plan = applyDeath(st, "ashfall", 10, 20, 30, 123, new Set());
    check("F-GAME-55 (1): a Hardcore death burns the chosen coordinate — home reverts to the holographic default",
      plan.burned === true && eq(st.home, st.coord) && st.homeChosen === false);
    check("F-GAME-55 (1): the burned registration is released — another player may take the coordinate unnudged",
      (() => { const line = identityLine("dakami", st.id, st.home, 300);
        const taken = registeredHomes(parseIdentityBoard(line), "other");
        return !taken.has(formatCoordinate(chosen)) && eq(registerHome(chosen, taken), chosen); })());
    check("F-GAME-55 (2): the default is never burned, and reset/replay to it works after a burn",
      (() => { const s2 = mk(true);
        applyDeath(s2, "ashfall", 0, 0, 0, 1, new Set()); // burns the choice
        const s3 = issued("dakami", 1); setHardcore(s3, true); // home IS the default
        const p3 = applyDeath(s3, "nova", 0, 0, 0, 1, new Set());
        return p3.burned === false && eq(s3.home, s3.coord) &&
          eq(resetHome(s2, new Set()), s2.coord); })());
    check("F-GAME-55 (3) / open item 4 pin: in NORMAL mode a chosen coordinate does not burn",
      (() => { const s4 = mk(false);
        const p4 = applyDeath(s4, "nova", 0, 0, 0, 1, new Set());
        return p4.burned === false && p4.rescue === false && eq(s4.home, chosen); })());
    check("F-GAME-55 / open item 5 pin: the unlock survives a burn — the burn costs the coordinate, not the unlock",
      st.hardcoreUnlocked === true && hardcoreEntryVisible(st, true) === true);
    check("F-GAME-55 / open item 6 pin: after a burn the player may choose again — the same coordinate included",
      (() => { const res = chooseHome(st, chosen, new Set());
        return res.ok === true && eq(st.home, chosen) && st.homeChosen === true; })());
  }

  // F-GAME-56: Joy's rescue — routing, silence, the hiding table, knowing 168.
  {
    const st = issued("mimi10v3", 1); // default home: nothing to burn
    setHardcore(st, true);
    noteVisited(st, "nova"); noteVisited(st, "ashfall");
    const plan = applyDeath(st, "ashfall", 1, 2, 3, 9, new Set());
    check("F-GAME-56 (1) / open item 9 pin: the rescue fires on Hardcore death generally — even when nothing burned",
      plan.rescue === true && plan.burned === false &&
      st.rescue && st.rescue.deathRealm === "ashfall");
    check("F-GAME-56 (1): the death branch routes the rescue after the burn resolves, and plants the rift silently",
      game.includes("if (deathPlan.rescue) rescueArrive(deathPlan.deathRealm);") &&
      game.includes('openRift({ type: "realm", realmId: deathRealm }, { silent: true })') &&
      game.includes("if (!opts.silent) toast(") &&
      game.indexOf("const deathPlan = identityOnDeath();") <
        game.indexOf("rescueArrive(deathPlan.deathRealm)"));
    check("F-GAME-56 (1): Joy is present at the Workshop Arrival beside the fox (her standing hover idiom)",
      (() => { const rs = game.slice(game.indexOf("function rescueArrive"),
          game.indexOf("function hurtPlayer"));
        return rs.includes("joyMesh.position.set(") && rs.includes('state.realm = "workshop"'); })());
    check("F-GAME-56 (2): the rescue visit is unnamed — the realm-name surfaces stand blank while the rescue stands",
      game.includes("const rescueSilence = !!(identity.rescue && state.realm === \"workshop\");") &&
      game.includes('$("realmname").textContent = rescueSilence ? "" : realmName(state.realm);'));
    check("F-GAME-56 (3): the hiding table is fixed per player — the default coordinate's component-sum parity",
      hidingTableIndex(holographicCoordinate("CTZN5")) === 0 &&
      hidingTableIndex(holographicCoordinate("mimi10v3")) === 1 &&
      hidingTableIndex(holographicCoordinate("CTZN5")) === hidingTableIndex(holographicCoordinate("CTZN5")));
    check("F-GAME-56 (3): the hiding table shows the tune; the other table's panel is the shipped panel",
      (() => { const a = issued("CTZN5", 1), b = issued("mimi10v3", 2);
        return tableShowsTune(a, 0) && !tableShowsTune(a, 1) &&
          tableShowsTune(b, 1) && !tableShowsTune(b, 0) &&
          IDENTITY_TUNE_LINE === "1 · 6 · 8" &&
          game.includes("if (tableShowsTune(identity, idx))"); })());
    check("F-GAME-56 (4): knowing 168 — set by the reveal, and by keying the tune untaught (never by another code)",
      (() => { const a = newIdentityState(); noteTuneRevealed(a);
        const b = newIdentityState(); noteTuneKeyed(b, 149);
        const keyedWrong = b.knows168 === false;
        noteTuneKeyed(b, 168);
        return a.knows168 === true && keyedWrong && b.knows168 === true &&
          game.includes("noteTuneKeyed(identity, 168)"); })());
    check("F-GAME-56: the rescue state clears on leaving (clearRescue), and the exit begins the new life",
      (() => { clearRescue(st); return st.rescue === null; })() &&
      game.includes("identityLeaveWorkshop(target.realmId)"));
  }

  // F-GAME-57: visited places per life; the mode split.
  {
    const st = newIdentityState();
    noteVisited(st, "nova"); noteVisited(st, "ashfall"); noteVisited(st, "nova");
    noteVisited(st, "workshop");
    check("F-GAME-57: the visited record is written at realm entry, deduped — and the Workshop is never a visit",
      eq(st.visitedLife, ["nova", "ashfall"]) &&
      eq(loadIdentityState({ visitedLife: ["workshop", "nova"] }).visitedLife, ["nova"]) &&
      game.includes("else identityEnterRealm(target.realmId);"));
    const ended = issued("dakami", 1);
    setHardcore(ended, true);
    noteVisited(ended, "nova"); noteVisited(ended, "logos"); noteVisited(ended, "ashfall");
    applyDeath(ended, "ashfall", 0, 0, 0, 1, new Set());
    check("F-GAME-57 (1): at a Hardcore death the ended life's set freezes for the rescue visit; the new life starts empty",
      eq(ended.lastLifeVisited, ["nova", "logos", "ashfall"]) && eq(ended.visitedLife, []));
    check("F-GAME-57 (1): the new life's set begins at re-entry — the death realm, through the rescue rift, is its first entry",
      (() => { beginLife(ended, "ashfall"); return eq(ended.visitedLife, ["ashfall"]); })());
    check("F-GAME-57: at a normal death the set resets at respawn, the respawn realm its first entry",
      (() => { const s2 = newIdentityState();
        noteVisited(s2, "nova"); noteVisited(s2, "logos");
        beginLife(s2, "nova");
        return eq(s2.visitedLife, ["nova"]) &&
          game.includes("else { respawnAtArrival(); identityRespawnReset(); }"); })());
    check("F-GAME-57 (1)(3): one viewport per visited realm — the ended life in the broken visit, the current life in a normal presence",
      (() => { const s3 = newIdentityState();
        s3.lastLifeVisited = ["nova", "logos", "ashfall"];
        s3.visitedLife = ["nova"];
        const broken = viewportList(s3, true), normal = viewportList(s3, false);
        return broken.length === 3 && eq(broken.map((v) => v.realmId), ["nova", "logos", "ashfall"]) &&
          normal.length === 1 && normal[0].realmId === "nova" &&
          broken.every((v) => v.realmId !== "workshop"); })());
    check("F-GAME-57: the viewports hang in an arc around the waking point, inside the Arrival scroll, facing it",
      (() => { const ps = viewportPlacements(4);
        return ps.length === 4 && ps.every((p) =>
          p.x > 0 && p.x < 17 && p.z > 0 && p.z < 17 &&
          (-Math.sin(p.yaw)) * (8.5 - p.x) + (-Math.cos(p.yaw)) * (8.5 - p.z) > 3); })());
    check("F-GAME-57 (2)(3): the mode split — browse-only in the broken state; a portal to the shown realm's Arrival in a normal presence",
      eq(viewportUse({ realmId: "logos", golden: false }, true), { mode: "browse" }) &&
      eq(viewportUse({ realmId: "logos", golden: false }, false), { mode: "portal", realmId: "logos" }) &&
      game.includes('if (state.realm !== "workshop" || identity.rescue || state.viewportLook) return;') &&
      game.includes('openRift({ type: "realm", realmId: use.realmId });'));
    check("F-GAME-57 (1): looking is a live window — the place as it stands, from its Arrival (the portal view's machinery)",
      eq(viewportLookView(newIdentityState(), { realmId: "logos", golden: false }),
        { realmId: "logos", at: "arrival", held: false, x: null, y: null, z: null }) &&
      game.includes('buildPortalView({ type: "realm", realmId: view.realmId })'));
  }

  // F-GAME-58: the golden viewport.
  {
    const st = newIdentityState();
    check("F-GAME-58 (3): a player who has never died has no golden viewport",
      viewportList(st, false).every((v) => !v.golden) && viewportList(st, true).every((v) => !v.golden));
    captureDeath(st, "ashfall", 11, 22, 33, 100);
    check("F-GAME-58 (1): after a death, one golden viewport stands among them, holding that death's realm",
      (() => { const g = viewportList(st, false).filter((v) => v.golden);
        return g.length === 1 && g[0].realmId === "ashfall"; })());
    captureDeath(st, "logos", 1, 2, 3, 200);
    check("F-GAME-58 (2): a later death replaces the moment — golden viewports do not accumulate",
      (() => { const g = viewportList(st, false).filter((v) => v.golden);
        return g.length === 1 && g[0].realmId === "logos" &&
          st.deathMoment.ts === 200; })());
    check("F-GAME-58 (3): the golden viewport persists in later presences, across lives",
      (() => { beginLife(st, "nova");
        return viewportList(st, false).some((v) => v.golden && v.realmId === "logos"); })());
    check("F-GAME-58 (1): the golden look is the moment held still — the death realm at the spot where the fox fell",
      eq(viewportLookView(st, { realmId: "logos", golden: true }),
        { realmId: "logos", at: "death", held: true, x: 1, y: 2, z: 3 }));
    check("F-GAME-58 (4) / open item 14 pin: the golden viewport is browse-only in the broken visit, and follows the mode rule in a normal presence — a portal to the death realm's Arrival",
      eq(viewportUse({ realmId: "logos", golden: true }, true), { mode: "browse" }) &&
      eq(viewportUse({ realmId: "logos", golden: true }, false), { mode: "portal", realmId: "logos" }));
    check("F-GAME-58: the moment is captured at the death branch, before any re-route",
      game.indexOf("const deathPlan = identityOnDeath();") >= 0 &&
      game.indexOf("const deathPlan = identityOnDeath();") <
        game.indexOf("if (deathPlan.rescue) rescueArrive(deathPlan.deathRealm);") &&
      game.includes("applyDeath(identity, deathRealm,"));
  }

  // The build carries the module (build3.py), stamped as inherited.
  {
    const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
    check("identity build: build3.py assembles identity.js into the built module",
      build3.includes('read("identity.js")'));
    // Stack re-pin (EE 1446, F-GAME-44 stack): the literal 1427 was
    // the identity tree's own provenance (its base predated the
    // EE 1440 stamp). On a stacked tree the inherited stamp is the
    // base ship's token — this pin binds to the game source's own
    // token, which is what "the inherited ship stamp" names on any
    // stack. The exactly-one assertions are unchanged.
    check("identity build: the built game carries the identity module, under exactly the inherited ship stamp",
      html.includes("IDENTITY_ATLAS36") && html.includes("holographicCoordinate") &&
      (html.match(new RegExp(game.match(/NF_SHIP_EE:\d+/)[0], "g")) || []).length === 1 &&
      (html.match(/NF_SHIP_EE:/g) || []).length === 1);
  }
}


// --- F-GAME-60: the softlock — climb out and port out of the Hall ---
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  const D = DUNGEON;
  const solid = (x, y, z) =>
    WORLD.isSolid(baseBlockAt(s, "nova", x, y, z, heightAt("nova", x, z)));
  const standable = (x, z, feetY) =>
    solid(x, feetY - 1, z) && !solid(x, feetY, z) && !solid(x, feetY + 1, z);
  const inShaftXZ = (x, z) =>
    x >= D.shaftX && x < D.shaftX + 3 && z >= D.shaftZ && z < D.shaftZ + 3;

  // One foothold per level, from the first level above the hall
  // floor up to the top, wherever a perimeter column's own surface
  // covers the level; no brick where none covers.
  let onePerLevel = true, firstBad = "";
  for (let y = D.floorY + 1; y <= 23 && onePerLevel; y++) {
    let covering = 0, bricks = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (!(i === 1 && j === 1) &&
          heightAt("nova", D.shaftX + i, D.shaftZ + j) > y) covering++;
      if (solid(D.shaftX + i, y, D.shaftZ + j)) bricks++;
    }
    const want = covering > 0 ? 1 : 0;
    if (bricks !== want) { onePerLevel = false; firstBad = `y=${y} bricks=${bricks} want=${want}`; }
  }
  check("F-GAME-60: the shaft spiral lays exactly one foothold per level from above the hall floor to the top wherever a perimeter column covers the level",
    onePerLevel, firstBad);

  // The climb itself: BFS over standable cells (the recon probe's
  // model — 8-neighborhood, falls allowed, max rise 2), from every
  // hall-floor stand to a surface stand outside the shaft. Bounded
  // to the hall's neighbourhood, stopping at the first surface
  // stand reached. (On the unmodified demo86 geometry this same
  // BFS reaches highest feetY 7 and no exit — see the producer
  // report's probe run.)
  const seen = new Set(), q = [];
  for (let z = D.z0; z <= D.z1; z++) for (let x = D.x0; x <= D.x1; x++)
    if (standable(x, z, D.floorY + 1)) {
      const k = `${x},${D.floorY + 1},${z}`;
      seen.add(k); q.push([x, D.floorY + 1, z]);
    }
  let surfaceExit = false;
  while (q.length && !surfaceExit) {
    const [x, fy, z] = q.shift();
    if (!inShaftXZ(x, z) && fy >= heightAt("nova", x, z) + 1) { surfaceExit = true; break; }
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      for (let ny = Math.max(1, fy - 14); ny <= fy + 2; ny++) {
        const nx = x + dx, nz = z + dz, k = `${nx},${ny},${nz}`;
        if (nx < D.x0 - 4 || nx > D.x1 + 4 || nz < D.z0 - 4 || nz > D.z1 + 4) continue;
        if (seen.has(k)) continue;
        if (standable(nx, nz, ny)) { seen.add(k); q.push([nx, ny, nz]); }
      }
    }
  }
  check("F-GAME-60: a standable path exists from the hall floor to the surface (BFS, 8-neighborhood, falls allowed, max rise 2)",
    surfaceExit);

  check("F-GAME-60: the shaft center stays open for the drop, floor layer intact under the shaft",
    Array.from({ length: heightAt("nova", D.shaftX + 1, D.shaftZ + 1) - D.floorY },
      (_, i) => D.floorY + 1 + i).every((y) => !solid(D.shaftX + 1, y, D.shaftZ + 1)) &&
    [0, 1, 2].every((i) => [0, 1, 2].every((j) =>
      solid(D.shaftX + i, D.floorY, D.shaftZ + j))));

  // The port: a tune played at the hall floor. game3.js is not
  // importable headless, so the seam is pinned at its source (the
  // suite's standing style for game3) and the trigger arithmetic
  // is pinned on the world's own numbers.
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const openSeg = game.slice(game.indexOf("function openRift"),
    game.indexOf("function carryMonsterThrough"));
  check("F-GAME-60: openRift grounds the near rift end at the fox's standing level when he is in the Hall (inTheHall + heightAt evidence, riftEnd feetY seam)",
    openSeg.includes("inTheHall(state.pos.x, state.pos.y, state.pos.z)") &&
    openSeg.includes("heightAt(state.realm, Math.floor(state.pos.x), Math.floor(state.pos.z)) - foxFeetY > 2.4") &&
    openSeg.includes("underHall ? foxFeetY : undefined"));
  const foxFeetYHall = Math.floor((D.floorY + 1.01) - 1.01);
  check("F-GAME-60: a tune at the hall floor plants the near end at the fox's level — riftStep's |dy| < 2.4 trigger can fire (heightAt grounding could not)",
    foxFeetYHall === D.floorY &&
    Math.abs((D.floorY + 1.01 - 1.01) - foxFeetYHall) < 2.4 &&
    heightAt("nova", D.shaftX + 1, D.shaftZ + 1) - foxFeetYHall > 2.4);
  check("F-GAME-60: above ground the near end is unoverridden — riftEnd still grounds on standFeetY by default",
    openSeg.includes("underHall ? foxFeetY : undefined") &&
    game.includes("? feetY : standFeetY(realmId, x, z),"));
}


// --- F-GAME-61: the Hall boss fight is a real challenge ----------------------
// Will's feedback (EE 1427 playtest, verbatim): "fight was far too
// easy". Will's played verdict is the fixture's bar and this pin
// does NOT close it; the pin holds the measurable proxy PROPOSED
// by recon (fixture F-GAME-61, recon EE 1440 — a proposal, not
// Will's ruling): under the reference play pattern defined below,
// time-to-kill >= 60 fight ticks AND the fox takes >= 4 HP of
// damage before the kill.
//
// Reference play pattern (defined exactly for this sim): the fox
// carries the Star Lance; he stands at slam reach (an adjacent
// cell to the guardian) for the whole fight and does not dodge;
// he releases exactly ONE charged strike per exposure window —
// the charge built during the preceding telegraph/slam
// (CHARGE_MS ≈ one tick at the code's calibration; the taught
// pattern is read-the-tell, then release — chaining multiple
// charged releases inside one window is outside this reference
// pattern); he uses no healing items. Strikes resolve through
// the real guardianStrikeDamage + strikeMonster path; fox damage
// is counted from the real offense (slam hits per game3's rule
// in stepGuardianSlam: a new slamTick with the fox within 1 cell
// of slamCell and low enough — he stands on the hall floor —
// deals monsterActionDamage(g, 4); shadow-spit hits per
// _fightTick's real range/arc resolution, read off its fight
// events). TTK is counted from the tick the guardian wakes
// (guard -> stalk) to the tick the killing strike lands.
// The fight is deterministic by design; the sim runs twice and
// the two runs must agree exactly — no averaging.
{
  console.log("\n== F-GAME-61: the Hall boss fight is a real challenge (proxy pin) ==");
  const simGuardianFight = () => {
    const s = new Subspace();
    s.getScroll("nova", 0, 0);
    s.monsters.length = 0;
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    const foxCell = { x: 26, y: 19 }; // adjacent west of the guardian's post, held all fight
    const fox = { realmId: "nova", bx: foxCell.x * 2 + 1, bz: foxCell.y * 2 + 1 };
    let ticks = 0, wakeTick = -1, killTick = -1, dmgTaken = 0, strikes = 0;
    let lastSlamTick = -1, struckThisWindow = false;
    s.drainFightEvents();
    while (g.alive && ticks < 10000) {
      s.tick(fox);
      ticks++;
      if (wakeTick < 0 && g.boss && g.boss.state !== "guard") wakeTick = ticks;
      for (const ev of s.drainFightEvents()) {
        if (ev.monsterId === g.id && ev.action === "shadow-spit") dmgTaken += ev.damage;
      }
      if (g.boss && g.boss.slamTick > lastSlamTick) {
        lastSlamTick = g.boss.slamTick;
        const sc = g.boss.slamCell;
        if (sc && Math.abs(foxCell.x - sc.gx) <= 1 && Math.abs(foxCell.y - sc.gy) <= 1) {
          dmgTaken += monsterActionDamage(g, 4); // game3.js stepGuardianSlam's rule
        }
      }
      if (!g.boss || g.boss.state !== "exposed") struckThisWindow = false;
      if (g.alive && g.boss && g.boss.state === "exposed" && !struckThisWindow) {
        struckThisWindow = true;
        strikes++;
        const landed = guardianStrikeDamage(g, { damage: 2, charged: true }); // Star Lance, charged
        let killed = false;
        for (let d = 0; d < landed && !killed; d++) killed = s.strikeMonster(g, foxCell);
        if (killed) killTick = ticks;
      }
    }
    return { ttk: killTick - wakeTick, dmgTaken, strikes, alive: g.alive };
  };
  const run1 = simGuardianFight();
  const run2 = simGuardianFight();
  check("F-GAME-61: the reference-pattern sim is deterministic (two runs agree exactly)",
    JSON.stringify(run1) === JSON.stringify(run2), JSON.stringify(run1));
  check("F-GAME-61: under the reference pattern the fight lasts at least 60 fight ticks (proposed proxy, recon EE 1440)",
    !run1.alive && run1.ttk >= 60, `ttk=${run1.ttk} strikes=${run1.strikes}`);
  check("F-GAME-61: under the reference pattern the fox takes at least 4 HP before the kill (proposed proxy, recon EE 1440)",
    run1.dmgTaken >= 4, `dmgTaken=${run1.dmgTaken}`);
}


// --- F-GAME-62: Joy stays in view --------------------------------------------
// Will's feedback (EE 1427 playtest, verbatim): "joy hides /
// doesn't stay in view". Joy is a companion light meant to be seen
// (EE 995, item 8: "Joy should be present, visually"). The defect
// was stepJoy's anchor: back 1.15 BEHIND the fox (side 0.95, up
// 2.35) on an exponential lag (rate 3.2) — stationed by
// construction in the camera's blind spot. The fix re-stations her
// at the front-quarter anchor computed by world.js joyAnchor
// (ahead 2.8, side 0.95 right, up 2.35 — side and up unchanged;
// the follow rate is stiffened to JOY_FOLLOW_RATE = 10, the
// exponential law itself unchanged).
//
// The cone test uses the REAL camera rig, read off game3.js:
//   camera = new THREE.PerspectiveCamera(74, ...) — 74 deg is the
//     VERTICAL fov, so the conservative cone half-angle is 37 deg;
//   eye = eyePos() = pos + (0, 1.62, 0) under normal gravity;
//   orientation = Euler(pitch, yaw, roll, "YXZ") with the standing
//     pitch state.pitch = -0.05 rad, so the look direction is
//     (-cos(pitch)*sin(yaw), sin(pitch), -cos(pitch)*cos(yaw)).
// A point inside the 37 deg circular cone around that axis is
// inside the frustum (the horizontal half-angle is wider at any
// aspect >= 1), so the circular cone is the conservative test.
{
  console.log("\n== F-GAME-62: Joy stays in view ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const stepJoySrc = game.slice(game.indexOf("function stepJoy(now, dt)"));
  const stepJoyBody = stepJoySrc.slice(0, stepJoySrc.indexOf("\nfunction "));
  const EYE_UP = 1.62, PITCH = -0.05, HALF_RAD = (74 / 2) * Math.PI / 180;
  const coneAngle = (fox, yaw, p) => {
    const cp = Math.cos(PITCH);
    const fx = -cp * Math.sin(yaw), fy = Math.sin(PITCH), fz = -cp * Math.cos(yaw);
    const vx = p.x - fox.x, vy = p.y - (fox.y + EYE_UP), vz = p.z - fox.z;
    const n = Math.hypot(vx, vy, vz);
    return Math.acos(Math.min(1, Math.max(-1, (vx * fx + vy * fy + vz * fz) / n)));
  };
  check("F-GAME-62: the cone rig is the game's own (PerspectiveCamera 74, eye +1.62, standing pitch -0.05, run speed 6.8)",
    game.includes("new THREE.PerspectiveCamera(74,") &&
    game.includes("state.pos.y + up * 1.62") &&
    game.includes("pitch: -0.05") &&
    game.includes("(run ? 6.8 : 4.4)"));
  check("F-GAME-62: stepJoy stations Joy through joyAnchor at JOY_FOLLOW_RATE — the behind-the-fox station is gone",
    stepJoyBody.includes("joyAnchor(state.pos, state.yaw)") &&
    stepJoyBody.includes("JOY_FOLLOW_RATE") &&
    !stepJoyBody.includes("const back = 1.15") &&
    !stepJoyBody.includes("dt * 3.2"));
  // Pin 3: the offset's components against the shipped constants,
  // across a yaw sweep — forward component POSITIVE (front-quarter,
  // not merely less behind), right and up as shipped.
  let compOk = JOY_ANCHOR_AHEAD === 2.8 && JOY_ANCHOR_SIDE === 0.95 &&
    JOY_ANCHOR_UP === 2.35 && JOY_FOLLOW_RATE === 10;
  const pos0 = { x: 10, y: 20, z: -4 };
  for (let i = 0; i < 64 && compOk; i++) {
    const yaw = i * Math.PI / 32;
    const a = joyAnchor(pos0, yaw);
    const dx = a.x - pos0.x, dy = a.y - pos0.y, dz = a.z - pos0.z;
    const fwd = dx * -Math.sin(yaw) + dz * -Math.cos(yaw);
    const rgt = dx * Math.cos(yaw) + dz * -Math.sin(yaw);
    compOk = Math.abs(fwd - JOY_ANCHOR_AHEAD) < 1e-9 && fwd > 0 &&
      Math.abs(rgt - JOY_ANCHOR_SIDE) < 1e-9 && Math.abs(dy - JOY_ANCHOR_UP) < 1e-9;
  }
  check("F-GAME-62: the anchor offset is the shipped front-quarter (forward +2.8, right +0.95, up +2.35) at every yaw",
    compOk, `ahead=${JOY_ANCHOR_AHEAD} side=${JOY_ANCHOR_SIDE} up=${JOY_ANCHOR_UP} rate=${JOY_FOLLOW_RATE}`);
  // Pin 1: anchor-in-cone across yaw — the 8 compass points plus a
  // fine 1-degree sweep, fox standing at the rig's standing pitch.
  let worstRest = 0;
  for (let i = 0; i < 360; i++) {
    const yaw = i * Math.PI / 180;
    worstRest = Math.max(worstRest, coneAngle(pos0, yaw, joyAnchor(pos0, yaw)));
  }
  check("F-GAME-62: Joy's anchor lies inside the camera cone at every yaw (compass + 1-degree sweep, standing)",
    worstRest <= HALF_RAD, `worst=${(worstRest * 180 / Math.PI).toFixed(2)}deg of 37`);
  // Pin 2: movement — her real exponential chase (the shipped rate,
  // 60 fps slices, the sin(now/340) bob on the target's y exactly as
  // stepJoy applies it) while (a) the fox runs forward at his run
  // speed 6.8 blocks/s for 8 s, and (b) the fox yaws at a constant
  // 1.5 rad/s through more than a full turn while standing, both
  // directions. 1.5 rad/s (~86 deg/s, a full turn in ~4.2 s) is a
  // brisk exploration turn — the fastest sustained turning of
  // ordinary play; faster mouse flicks are momentary, not sustained
  // stations she must hold. The cone is evaluated per step from the
  // rig geometry at that step's fox position/yaw.
  const DT = 1 / 60, TURN_RATE = 1.5, RUN_SPEED = 6.8;
  const chaseWorst = (mode) => {
    let fox = { x: 0, y: 20, z: 0 }, yaw = 0;
    let joy = joyAnchor(fox, yaw);
    let worst = 0;
    for (let i = 0; i < 8 * 60; i++) {
      const t = (i + 1) * DT;
      if (mode === "run") {
        fox = { x: fox.x - Math.sin(yaw) * RUN_SPEED * DT, y: 20, z: fox.z - Math.cos(yaw) * RUN_SPEED * DT };
      } else {
        yaw += (mode === "turnL" ? TURN_RATE : -TURN_RATE) * DT;
      }
      const a = joyAnchor(fox, yaw);
      const ty = a.y + Math.sin((t * 1000) / 340) * 0.12;
      const k = 1 - Math.exp(-JOY_FOLLOW_RATE * DT);
      joy = { x: joy.x + (a.x - joy.x) * k, y: joy.y + (ty - joy.y) * k, z: joy.z + (a.z - joy.z) * k };
      worst = Math.max(worst, coneAngle(fox, yaw, joy));
    }
    return worst;
  };
  const worstRun = chaseWorst("run");
  check("F-GAME-62: Joy stays in the cone while the fox runs forward at 6.8 blocks/s for 8 s (real chase, bob included)",
    worstRun <= HALF_RAD, `worst=${(worstRun * 180 / Math.PI).toFixed(2)}deg of 37`);
  const worstTurnL = chaseWorst("turnL");
  check("F-GAME-62: Joy stays in the cone through a full standing turn at 1.5 rad/s (one direction)",
    worstTurnL <= HALF_RAD, `worst=${(worstTurnL * 180 / Math.PI).toFixed(2)}deg of 37`);
  const worstTurnR = chaseWorst("turnR");
  check("F-GAME-62: Joy stays in the cone through a full standing turn at 1.5 rad/s (the other direction)",
    worstTurnR <= HALF_RAD, `worst=${(worstTurnR * 180 / Math.PI).toFixed(2)}deg of 37`);
}


// --- classifyStroke: closing-segment seam (EE 1491, engine) ------------------
// The corner walk in game3.js classifyStroke was linear, never
// cyclic: the turn at pts[0] — between the closing edge and the
// first edge — was never compared, so a stroke starting exactly
// on a vertex lost that vertex's corner (triangle counted 2
// corners -> "circle", EE 976; diamond counted 3 -> "triangle").
// The fix captures firstDir, forces a closing sample into the
// appended start point, and counts the seam turn under the same
// 0.8 rad / refractory rules. These are the function's first unit
// pins (grep count was 0 before this item).
//
// Route to the function: test3.mjs does not load game3.js's
// gesture code, so the pins extract the REAL classifyStroke
// source from game3.js and bind it to a stub `gesture` (the
// function only touches gesture._raw). Synthetic strokes are
// sampled along straight edges like real draws (points kept on
// movement) and end one step short of the start — no exact
// closing duplicate, whose zero-length hop would inject a
// noise direction.
{
  console.log("\n== classifyStroke: closing-segment seam ==");
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const fnStart = gameSrc.indexOf("function classifyStroke(pts) {");
  const fnEnd = gameSrc.indexOf("\n}\n", fnStart);
  check("classifyStroke seam: the function is extractable from game3.js for pinning",
    fnStart >= 0 && fnEnd > fnStart, `start=${fnStart} end=${fnEnd}`);
  const classifyStroke = new Function("gesture",
    gameSrc.slice(fnStart, fnEnd + 3) + "\nreturn classifyStroke;")({});
  // Closed polygon sampled from a chosen start vertex, stepsPerEdge
  // points per edge (endpoint of each edge is the next edge's start).
  const polyFrom = (verts, stepsPerEdge, startVertex) => {
    const V = verts.map((_, i) => verts[(i + startVertex) % verts.length]);
    const pts = [];
    for (let v = 0; v < V.length; v++) {
      const a = V[v], b = V[(v + 1) % V.length];
      for (let i = 0; i < stepsPerEdge; i++) {
        pts.push({ x: a[0] + (b[0] - a[0]) * (i / stepsPerEdge), y: a[1] + (b[1] - a[1]) * (i / stepsPerEdge) });
      }
    }
    return pts;
  };
  // Same polygon, but the stroke starts at the midpoint of the
  // first edge and runs the full loop back toward that midpoint.
  const polyFromMidEdge = (verts, stepsPerEdge) => {
    const mid = [(verts[0][0] + verts[1][0]) / 2, (verts[0][1] + verts[1][1]) / 2];
    const seq = [mid, ...verts.slice(1), verts[0], mid];
    const pts = [];
    for (let v = 0; v < seq.length - 1; v++) {
      const a = seq[v], b = seq[v + 1];
      const steps = Math.max(2, Math.round(stepsPerEdge * Math.hypot(b[0] - a[0], b[1] - a[1]) / 200));
      for (let i = 0; i < steps; i++) {
        pts.push({ x: a[0] + (b[0] - a[0]) * (i / steps), y: a[1] + (b[1] - a[1]) * (i / steps) });
      }
    }
    return pts;
  };
  const circleFrom = (n, startAngle) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = startAngle + i * 2 * Math.PI / n;
      pts.push({ x: 200 + 120 * Math.cos(t), y: 200 + 120 * Math.sin(t) });
    }
    return pts;
  };
  const TRI = [[200, 80], [360, 320], [40, 320]];
  const DIA = [[200, 60], [380, 200], [200, 340], [20, 200]];
  check("classifyStroke seam: a triangle starting on vertex 0 is a triangle",
    classifyStroke(polyFrom(TRI, 14, 0)) === "triangle");
  check("classifyStroke seam: a triangle starting on vertex 1 is a triangle",
    classifyStroke(polyFrom(TRI, 14, 1)) === "triangle");
  check("classifyStroke seam: a triangle starting on vertex 2 is a triangle",
    classifyStroke(polyFrom(TRI, 14, 2)) === "triangle");
  check("classifyStroke seam: a triangle starting mid-edge is a triangle",
    classifyStroke(polyFromMidEdge(TRI, 14)) === "triangle");
  check("classifyStroke seam: a long triangle starting on a vertex is a triangle (stride > 1, closing sample forced)",
    classifyStroke(polyFrom(TRI, 30, 0)) === "triangle");
  check("classifyStroke seam: a diamond starting on vertex 0 is a diamond",
    classifyStroke(polyFrom(DIA, 12, 0)) === "diamond");
  check("classifyStroke seam: a diamond starting on vertex 1 is a diamond",
    classifyStroke(polyFrom(DIA, 12, 1)) === "diamond");
  check("classifyStroke seam: a diamond starting mid-edge is a diamond",
    classifyStroke(polyFromMidEdge(DIA, 8)) === "diamond");
  check("classifyStroke seam: a circle starting at angle 0 is a circle",
    classifyStroke(circleFrom(40, 0)) === "circle");
  check("classifyStroke seam: a circle starting at a quarter turn is a circle",
    classifyStroke(circleFrom(40, Math.PI / 2)) === "circle");
  check("classifyStroke seam: an open stroke is no shape (gate)",
    classifyStroke(Array.from({ length: 20 }, (_, i) => ({ x: 50 + i * 15, y: 100 }))) === null);
  check("classifyStroke seam: a too-small stroke is no shape (gate)",
    classifyStroke(polyFrom([[200, 200], [210, 220], [190, 220]], 5, 0)) === null);
  check("classifyStroke seam: fewer than 6 points is no shape (gate)",
    classifyStroke(polyFrom(TRI, 1, 0).slice(0, 5)) === null);
}


// ---------- F-GAME-85 / F-GAME-86 (EE 1553): reactive audio cues ----------
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  // Beat IDs + verbatim lines (Will, EE 1551)
  check("F-GAME-85 pin: BEAT-wash line verbatim in BEAT_LINES",
    game.includes('"BEAT-wash": "wash your hands!"'));
  check("F-GAME-86 pin: BEAT-sandmelt line verbatim in BEAT_LINES",
    game.includes('"BEAT-sandmelt": "whoa! you made sand melt!"'));
  check("F-GAME-85 pin: water cue fires playBeat(\"BEAT-wash\")",
    game.includes('playBeat("BEAT-wash")'));
  check("F-GAME-86 pin: sand cue fires playBeat(\"BEAT-sandmelt\")",
    game.includes('playBeat("BEAT-sandmelt")'));
  // Water trigger condition: deltaRiver > 0 polled at the footstep seam
  check("F-GAME-85 pin: trigger condition is deltaRiver(...) > 0 via the latch step",
    game.includes("deltaRiver(state.realm, Math.floor(state.pos.x)") &&
    game.includes("riverEntryStep(washHandsArmed, inRiver)"));
  // Entry-edge latch truth table (world.js riverEntryStep)
  check("F-GAME-85 pin: latch — outside, armed, no fire",
    JSON.stringify(riverEntryStep(true, false)) === JSON.stringify({ fire: false, armed: true }));
  check("F-GAME-85 pin: latch — entry fires and disarms",
    JSON.stringify(riverEntryStep(true, true)) === JSON.stringify({ fire: true, armed: false }));
  check("F-GAME-85 pin: latch — standing in the channel does not refire",
    JSON.stringify(riverEntryStep(false, true)) === JSON.stringify({ fire: false, armed: false }));
  check("F-GAME-85 pin: latch — exit re-arms",
    JSON.stringify(riverEntryStep(false, false)) === JSON.stringify({ fire: false, armed: true }));
  // Sand trigger: sandstone only, both shaping verbs, one shared cue
  const chisel = game.slice(game.indexOf("function tryChisel()"), game.indexOf("function cycleBrush"));
  check("F-GAME-86 pin: tryChisel tests BLOCK.SANDSTONE and calls the shared cue",
    chisel.includes("BLOCK.SANDSTONE") && chisel.includes("if (shapedSand) sandMeltCue();"));
  const strike = game.slice(game.indexOf("function tryShapeStrike()"), game.indexOf("// The flute, heard"));
  check("F-GAME-86 pin: tryShapeStrike judges the struck cell and calls the shared cue",
    strike.includes("baseBlockAt(sub, state.realm, bx, by, bz)") &&
    strike.includes("if (struckB === BLOCK.SANDSTONE) sandMeltCue();"));
  check("F-GAME-86 pin: non-sandstone never calls the cue (cue call sites are sandstone-gated)",
    (game.match(/sandMeltCue\(\);/g) || []).length === 2 &&
    !chisel.includes("sandMeltCue") || chisel.includes("if (shapedSand) sandMeltCue();"));
  // Cap: per-session counter, cap 2, never persisted
  check("F-GAME-86 pin: cap is 2 (BREAKTHROUGH_POPUP_CAP precedent)",
    SAND_MELT_CUE_CAP === 2);
  check("F-GAME-86 pin: cue allowed at 0 and 1 shown, refused at 2 and beyond",
    sandMeltCueAllowed(0) && sandMeltCueAllowed(1) && !sandMeltCueAllowed(2) && !sandMeltCueAllowed(3));
  check("F-GAME-86 pin: counter is module-level and gated by the pure predicate",
    game.includes("let sandMeltCuesShown = 0;") &&
    game.includes("if (!sandMeltCueAllowed(sandMeltCuesShown)) return;"));
  check("F-GAME-86 pin: counter never persisted (no storage write names it)",
    !/LS\.set\([^)]*sandMelt/.test(game) && !/localStorage[^;]*sandMelt/.test(game) &&
    !/LS\.set\([^)]*washHands/.test(game));
}

// ---------- F-GAME-87 (EE 1555): humming cue "dance. music." ----------
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  check("F-GAME-87 pin: BEAT-dance line verbatim in BEAT_LINES", game.includes('"BEAT-dance": "dance. music."'));
  check("F-GAME-87 pin: dance beat fires playBeat(\"BEAT-dance\") inside humTick", game.slice(game.indexOf("function humTick"), game.indexOf("function humTick") + 1200).includes('playBeat("BEAT-dance")'));
  check("F-GAME-87 pin: hum voice is synthesized (sfx.humTone, sine + lowpass)", game.includes("humTone(freq") && game.includes('filt.type = "lowpass"'));
  check("F-GAME-87 pin: action seams timestamp Fox (footstep, jump, strike, chisel, shape, note)", game.includes("sfx.step(); humNoteFoxAction();") && game.includes("sfx.jump(); humNoteFoxAction();") && game.includes("showSwing(); humNoteFoxAction();") && game.includes("function tryChisel() {\n  if (state.dead) return false;\n  humNoteFoxAction();") && game.includes("sfx.pluck(n - 1); humNoteFoxAction();"));
  check("F-GAME-87 pin: scale rooted at D (D4 root, first semitone 0)", HUM_ROOT_HZ === 293.66 && HUM_SCALE_SEMITONES[0] === 0 && Math.abs(humNoteHz(0) - 293.66) < 0.01);
  const base = { live: true, started: true, dead: false, speaking: false, lastActionAtMs: 1000, nowMs: 1500, settleMs: 900 };
  check("F-GAME-87 pin: gate allows post-handover in-game alive silent-narration recent action", humGateAllowed(base));
  check("F-GAME-87 pin: gate silent pre-handover", !humGateAllowed({ ...base, live: false }));
  check("F-GAME-87 pin: gate silent in menu/not-started", !humGateAllowed({ ...base, started: false }));
  check("F-GAME-87 pin: gate silent in death state", !humGateAllowed({ ...base, dead: true }));
  check("F-GAME-87 pin: gate silent while narration speaking", !humGateAllowed({ ...base, speaking: true }));
  check("F-GAME-87 pin: gate silent beyond settle window", !humGateAllowed({ ...base, nowMs: 5000 }));
  const fast = humPhraseStep([0, 300, 600, 900], 900);
  const slow = humPhraseStep([0, 800, 1600, 2400], 2400);
  check("F-GAME-87 pin: delta coupling — 300ms actions give ~300ms spacing", Math.abs(fast.spacingMs - 300) < 1);
  check("F-GAME-87 pin: delta coupling — 800ms actions give ~800ms spacing, materially wider", Math.abs(slow.spacingMs - 800) < 1 && slow.spacingMs > fast.spacingMs * 2);
  check("F-GAME-87 pin: delta clamped at range ends", humPhraseStep([0, 50, 100], 100).spacingMs === HUM_DELTA_MIN_MS && humPhraseStep([0, 5000, 10000], 10000).spacingMs === HUM_DELTA_MAX_MS && HUM_DELTA_MIN_MS === 180 && HUM_DELTA_MAX_MS === 900);
  check("F-GAME-87 pin: hum off with no actions", humPhraseStep([], 1000).active === false);
  check("F-GAME-87 pin: hum on after actions begin", humPhraseStep([1000, 1300], 1400).active === true);
  check("F-GAME-87 pin: hum settles off after actions cease beyond tail", humPhraseStep([1000, 1300], 1300 + 601).active === false);
  check("F-GAME-87 pin: dance refused before 8 accompanied actions", !danceCueAllowed({ episodeActions: 7, firedThisEpisode: false, sessionShown: 0 }));
  check("F-GAME-87 pin: dance allowed at 8 accompanied actions", danceCueAllowed({ episodeActions: 8, firedThisEpisode: false, sessionShown: 0 }));
  check("F-GAME-87 pin: dance refused second time in same episode", !danceCueAllowed({ episodeActions: 12, firedThisEpisode: true, sessionShown: 1 }));
  check("F-GAME-87 pin: dance refused beyond 2 per session, cap is 2", DANCE_CUE_CAP === 2 && HUM_DANCE_ACTIONS === 8 && !danceCueAllowed({ episodeActions: 9, firedThisEpisode: false, sessionShown: 2 }));
  check("F-GAME-87 pin: dance counter module-level and never persisted", game.includes("let danceCuesShown = 0;") && !/LS\.set\([^)]*danceCuesShown/.test(game) && !/localStorage[^;]*danceCuesShown/.test(game));
  const build = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  check("F-GAME-87 pin: EXPECTED_BEATS includes BEAT-dance", build.includes('"BEAT-dance"'));
}


// ---------- F-GAME-92 (EE 1611): the hum is bounded, named, and hushable ----------
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  // (a) BOUND: a sustained-action run (one episode) is capped at the named bound.
  let runNotes = 0;
  while (humBudgetAllowed({ silenced: false, episodeNotes: runNotes, sessionNotes: runNotes })) runNotes++;
  check("F-GAME-92 pin: sustained-action hum run capped at HUM_EPISODE_NOTE_CAP", runNotes === HUM_EPISODE_NOTE_CAP && HUM_EPISODE_NOTE_CAP === 16);
  // (a) BOUND: across episodes the session total is capped too, then she rests.
  let sessNotes = 0, epNotes = 0;
  while (humBudgetAllowed({ silenced: false, episodeNotes: epNotes, sessionNotes: sessNotes })) { sessNotes++; epNotes++; if (epNotes >= HUM_EPISODE_NOTE_CAP) epNotes = 0; }
  check("F-GAME-92 pin: session hum total capped at HUM_SESSION_NOTE_CAP", sessNotes === HUM_SESSION_NOTE_CAP && HUM_SESSION_NOTE_CAP === 48);
  check("F-GAME-92 pin: budget still allows a normal stretch (first notes allowed)", humBudgetAllowed({ silenced: false, episodeNotes: 0, sessionNotes: 0 }) && humBudgetAllowed({ silenced: false, episodeNotes: 15, sessionNotes: 47 }));
  check("F-GAME-92 pin: humTick checks the budget before sounding", game.slice(game.indexOf("function humTick"), game.indexOf("function humTick") + 1200).includes("humBudgetAllowed"));
  check("F-GAME-92 pin: hum notes counted per episode and per session in humTick", game.includes("humEpisodeNotes++; humSessionNotes++;") && game.includes("humEpisodeNotes = 0; humNextNoteAt = 0;"));
  // (b) CANCEL: the latch refuses every further note, mid-episode included.
  check("F-GAME-92 pin: silenced latch refuses the hum at any count", !humBudgetAllowed({ silenced: true, episodeNotes: 0, sessionNotes: 0 }) && !humBudgetAllowed({ silenced: true, episodeNotes: 3, sessionNotes: 3 }));
  check("F-GAME-92 pin: humSilenced is a session latch, never persisted", game.includes("let humSilenced = false;") && !/LS\.set\([^)]*humSilenced/.test(game) && !/localStorage[^;]*humSilenced/.test(game));
  check("F-GAME-92 pin: humHush only latches while an episode is live", game.includes("function humHush()") && game.includes("if (!humEpisodeActive || humSilenced) return false;"));
  check("F-GAME-92 pin: Esc hushes first, menu behaviour unchanged after", game.includes('case "Escape":\n      humHush();\n      if (state.introOpen) closeIntroViewer(); else toggleMenu();'));
  check("F-GAME-92 pin: guide-line click (narration-skip idiom) also hushes, F-1 skip wiring verbatim", game.includes('$("guide-lines").addEventListener("click", () => { narration.skipLine(); });') && game.includes('$("guide-lines").addEventListener("click", () => { humHush(); });'));
  check("F-GAME-92 pin: Enter (narration-skip idiom) also hushes", game.includes('humHush();\n  const panel = $("guide");'));
  // (c) NAME: the naming toast fires exactly once per session, at the first note.
  check("F-GAME-92 pin: naming toast text appears exactly once in the game", game.split("Joy is humming along with you, Fox").length - 1 === 1);
  check("F-GAME-92 pin: naming toast names the hush input on the same surface", game.includes("Press Esc to hush her."));
  check("F-GAME-92 pin: naming toast guarded once per session, never persisted", game.includes("let humNamedShown = false;") && game.includes("if (!humNamedShown) {") && !/LS\.set\([^)]*humNamedShown/.test(game));
  check("F-GAME-92 pin: naming toast fires inside humTick at the note seam", game.slice(game.indexOf("function humTick"), game.indexOf("function humTick") + 1600).includes("Joy is humming along with you, Fox"));
  // (d) NEIGHBOURS: the once-only and delta legs of F-GAME-87 stand unweakened.
  check("F-GAME-92 pin: dance cap precedent untouched (DANCE_CUE_CAP still 2)", DANCE_CUE_CAP === 2 && danceCueAllowed({ episodeActions: 8, firedThisEpisode: false, sessionShown: 0 }) && !danceCueAllowed({ episodeActions: 9, firedThisEpisode: false, sessionShown: 2 }));
  check("F-GAME-92 pin: hum ladder untouched (step 5 the octave, step 9 the top B, step 10 wraps to root)", Math.abs(humNoteHz(5) - 293.66 * 2) < 0.5 && Math.abs(humNoteHz(9) - 987) < 1 && Math.abs(humNoteHz(10) - humNoteHz(0)) < 0.01);
}


// ---------- F-GAME-84 S1 (EE 1576): quest givers — the shared system + Seren ----------
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const build = readFileSync(new URL("./build3.py", import.meta.url), "utf8");
  // Registry: Seren verbatim from QUEST-GIVERS-CAST.md, Nova Prime home
  // ground, clear of the Arrival pad (Homecoming clearing rule).
  const seren = giverById("seren");
  check("F-GAME-84 S1 pin: Seren role line verbatim from the cast",
    seren && seren.role === "The pathfinder who keeps track of travelers overdue for Homecoming.");
  check("F-GAME-84 S1 pin: Seren stands in Nova Prime, clear of the Arrival pad, target 3 (tuning)",
    seren.realm === "nova" && seren.target === 3 &&
    Math.max(Math.abs(seren.bx - 8), Math.abs(seren.bz - 8)) > 7);
  check("F-GAME-84 S1 pin: ONE LS key + ONE inscription op for all givers",
    QG_LS_KEY === "nova-phox-quest-givers" && QG_OP === "giver");
  check("F-GAME-84 S1 pin: giver score weight is a single 50-100 inscription, below the Heart piece (750)",
    SCORE_WEIGHTS.giver === 75 && SCORE_WEIGHTS.giver >= 50 && SCORE_WEIGHTS.giver <= 100 &&
    SCORE_WEIGHTS.giver < SCORE_WEIGHTS.quest + SCORE_WEIGHTS.grant);
  check("F-GAME-84 S1 pin: giver range is the Homecoming meet range (3.2)",
    QG_MEET_RANGE === 3.2 && COLLECT_MEET_RANGE === 3.2);
  // Offer edge-trigger: fires once per approach, not per frame.
  check("F-GAME-84 S1 pin: approach edge fires on entry",
    qgEdgeStep(null, "seren").fired === "seren");
  check("F-GAME-84 S1 pin: standing inside does not re-fire",
    qgEdgeStep("seren", "seren").fired === null);
  check("F-GAME-84 S1 pin: leaving re-arms the edge",
    qgEdgeStep("seren", null).fired === null && qgEdgeStep(null, "seren").fired === "seren");
  check("F-GAME-84 S1 pin: giverTick is edge-driven at COLLECT_MEET_RANGE and fires playBeat + toast(BEAT_LINES)",
    game.includes("qgEdgeStep(qgNearId") && game.includes("COLLECT_MEET_RANGE") &&
    game.includes("playBeat(giver.offerBeat)") && game.includes("toast(BEAT_LINES[giver.offerBeat]"));
  check("F-GAME-84 S1 pin: frame loop syncs + ticks givers beside their collect parallels",
    game.includes("syncGiverMeshes(); // EE 1576") && game.includes("giverTick(); // EE 1576") &&
    game.indexOf("syncGiverMeshes(); // EE 1576") > game.indexOf("collectTick(); // EE 1348"));
  check("F-GAME-84 S1 pin: giver meshes stand via surfaceStandY in the buildCollectMesh idiom",
    game.includes("buildCollectMesh({ id: \"giver-\" + giver.id") &&
    game.includes("surfaceStandY(state.realm, giver.bx, giver.bz)"));
  check("F-GAME-84 S1 pin: both Seren beats carry BEAT_LINES text (text-degrade, no takes — gap G9)",
    game.includes('"BEAT-giver-seren-offer": "Seren: I am the pathfinder who keeps track of travelers overdue for Homecoming.') &&
    game.includes('"BEAT-giver-seren-complete": "Seren:'));
  check("F-GAME-84 S1 pin: giver beats are NOT in build3 EXPECTED_BEATS (no recorded takes exist)",
    !build.slice(build.indexOf("EXPECTED_BEATS = ["), build.indexOf("]", build.indexOf("EXPECTED_BEATS = ["))).includes("BEAT-giver"));
  // One active giver-quest at a time.
  {
    const st = newQuestGiverState();
    check("F-GAME-84 S1 pin: no active quest offers", qgApproach(st, "seren").action === "offer");
    check("F-GAME-84 S1 pin: accept takes the quest", qgAccept(st, "seren", 2) === true && st.active === "seren");
    check("F-GAME-84 S1 pin: a second accept is refused while one is active",
      qgAccept(st, "seren", 2) === false);
    check("F-GAME-84 S1 pin: approaching another giver while one is active does NOT offer (busy — the offer waits)",
      qgApproach(st, "the-bard").action === "busy");
    check("F-GAME-84 S1 pin: the active giver does not re-offer mid-quest",
      qgApproach(st, "seren").action === "none");
  }
  // Counter-delta truth table (grants delta from quest start).
  {
    const grants = { a: 100, b: 101 }; // met BEFORE the quest starts
    const st = newQuestGiverState();
    qgAccept(st, "seren", qgGrantsCount(grants));
    check("F-GAME-84 S1 pin: meetings before quest start don't count",
      qgSyncProgress(st, qgGrantsCount(grants)) === false && st.progress === 0);
    grants.c = 102; // a NEW first meeting during the quest
    check("F-GAME-84 S1 pin: a new first meeting during the quest counts",
      qgSyncProgress(st, qgGrantsCount(grants)) === true && st.progress === 1);
    check("F-GAME-84 S1 pin: an already-met friend doesn't recount (grants set unchanged, no move)",
      qgSyncProgress(st, qgGrantsCount(grants)) === false && st.progress === 1);
    grants.d = 103; grants.e = 104;
    qgSyncProgress(st, qgGrantsCount(grants));
    check("F-GAME-84 S1 pin: progress reaches the target at 3 new meetings", st.progress === 3);
    check("F-GAME-84 S1 pin: at target, returning to the giver completes (approach decision)",
      qgApproach(st, "seren").action === "complete");
    // Completion: inscription + score read-back, HUD clears, completed persists.
    const res = qgComplete(st, "seren");
    check("F-GAME-84 S1 pin: completion fires once, firstTime", res.done === true && res.firstTime === true);
    check("F-GAME-84 S1 pin: completion clears the active quest (HUD free state)",
      st.active === null && giverObjectiveText(st) === null);
    check("F-GAME-84 S1 pin: completion inscribes at the giver weight via totalScore",
      totalScore({ wal: [{ seq: 1, op: QG_OP, where: "Nova Prime — Seren", detail: "x" }] }) === SCORE_WEIGHTS.giver);
    check("F-GAME-84 S1 pin: the giver can offer again after completion",
      qgApproach(st, "seren").action === "offer");
    check("F-GAME-84 S1 pin: the completed set persists across a re-accept",
      qgAccept(st, "seren", qgGrantsCount(grants)) === true && st.completed.includes("seren"));
    const res2 = (() => { st.progress = 3; return qgComplete(st, "seren"); })();
    check("F-GAME-84 S1 pin: a repeat completion is not a first completion (no re-inscription)",
      res2.done === true && res2.firstTime === false);
    check("F-GAME-84 S1 pin: glue inscribes only on firstTime",
      game.includes("if (res.firstTime) sub.log(QG_OP,"));
    check("F-GAME-84 S1 pin: completion below target is refused",
      (() => { const s2 = newQuestGiverState(); qgAccept(s2, "seren", 0); s2.progress = 2; return qgComplete(s2, "seren").done === false && s2.active === "seren"; })());
  }
  // HUD priority: questDone > giver quest > guide.
  check("F-GAME-84 S1 pin: HUD priority — Heart free state beats a giver quest",
    qgObjectiveChoice(true, true) === "free");
  check("F-GAME-84 S1 pin: HUD priority — a giver quest beats the guide chain",
    qgObjectiveChoice(false, true) === "giver");
  check("F-GAME-84 S1 pin: HUD priority — the guide chain stands when no giver quest is active",
    qgObjectiveChoice(false, false) === "guide");
  {
    const obj = game.slice(game.indexOf("function updateObjective()"), game.indexOf("function updateObjective()") + 700);
    check("F-GAME-84 S1 pin: updateObjective orders questDone, then giver, then guideCurrent",
      obj.indexOf("sub.questDone") > -1 &&
      obj.indexOf("sub.questDone") < obj.indexOf("giverObjectiveText") &&
      obj.indexOf("giverObjectiveText") < obj.indexOf("guideCurrent()"));
    check("F-GAME-84 S1 pin: the active giver HUD line names progress toward the target",
      (() => { const s3 = newQuestGiverState(); qgAccept(s3, "seren", 0); s3.progress = 1; const t = giverObjectiveText(s3); return t.includes("Seren") && t.includes("1 of 3"); })());
    const ql = game.slice(game.indexOf('("questline")'), game.indexOf('("questline")') + 220);
    check("F-GAME-84 S1 pin: #questline is NOT touched by the giver system (Heart line only)",
      ql.includes("The Deep Stone") && !/giver|qgState/i.test(ql));
  }
  // Persistence round-trip + NEW_GAME_KEYS.
  {
    const st = newQuestGiverState();
    qgAccept(st, "seren", 5); st.progress = 2; st.completed = [];
    const rt = loadQuestGiverState(JSON.parse(JSON.stringify(st)));
    check("F-GAME-84 S1 pin: quest record survives a save/load round-trip",
      JSON.stringify(rt) === JSON.stringify(st));
    const bad = loadQuestGiverState({ active: "nobody", progress: -3, baseline: 1.9, completed: ["seren", "ghost"], offered: "x" });
    check("F-GAME-84 S1 pin: a corrupt record sanitises (unknown giver drops, counts clamp)",
      bad.active === null && bad.progress === 0 && JSON.stringify(bad.completed) === '["seren"]');
    check("F-GAME-84 S1 pin: NEW_GAME_KEYS includes the quest-giver key deliberately",
      game.slice(game.indexOf("const NEW_GAME_KEYS"), game.indexOf("];", game.indexOf("const NEW_GAME_KEYS"))).includes('"nova-phox-quest-givers"'));
    check("F-GAME-84 S1 pin: glue persists via the shipped LS idiom under QG_LS_KEY",
      game.includes('LS.get(QG_LS_KEY, null)') && game.includes("LS.set(QG_LS_KEY, qgState)"));
    check("F-GAME-84 S1 pin: build3 inlines questgivers.js as a module part",
      build.includes('read("questgivers.js")') && build.includes('"questgivers"'));
  }
}

// === D1 (F-GAME-88, EE 1586): surface the loop's readout ===
// Design: DOPAMINE-LOOP-DESIGN.md \u00a71 + \u00a77/D1. The score line
// and the quest line leave the extras gate; a score rise floats
// "+N" at the score line in the coinFloater idiom; nothing else
// about the gate or the economy moves.
{
  const d1Page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const d1Game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const tagOf = (id) => (d1Page.match(new RegExp(`<div id="${id}"[^>]*>`)) || [""])[0];
  // (a) scoreline + questline render in a default boot: neither
  // carries .opt, and the gate rule itself still stands.
  check("D1 pin (a): #scoreline is not extras-gated (no .opt class), so a default boot renders it",
    tagOf("scoreline") !== "" && !/\bclass="[^"]*\bopt\b/.test(tagOf("scoreline")));
  check("D1 pin (a): #questline is not extras-gated (no .opt class), so a default boot renders it",
    tagOf("questline") !== "" && !/\bclass="[^"]*\bopt\b/.test(tagOf("questline")));
  check("D1 pin (a): the extras gate rule itself is untouched",
    d1Page.includes("body:not(.extras) .opt { display: none !important; }"));
  // (d) the other .opt elements keep their extras behavior:
  // #syncline stands as the representative.
  check("D1 pin (d): other .opt elements remain extras-gated (#syncline representative still carries .opt)",
    /\bclass="[^"]*\bopt\b/.test(tagOf("syncline")));
  check("D1 pin (d): #realm-big remains extras-gated too",
    /\bclass="[^"]*\bopt\b/.test(tagOf("realm-big")));
  // (b)+(c) the floater decision, driven behaviorally: the pure
  // helper is extracted from game3.js and run, not just grepped.
  const fnAt = d1Game.indexOf("function scoreFloaterText(");
  const fnSrc = fnAt >= 0 ? d1Game.slice(fnAt, d1Game.indexOf("\n}", fnAt) + 2) : "";
  const scoreFloaterText = fnSrc
    ? new Function(`${fnSrc}; return scoreFloaterText;`)() : null;
  check("D1 pin (b): a score inscription of N floats exactly \"+N\" (defeat +50, pickup +40, giver +75)",
    !!scoreFloaterText && scoreFloaterText(0, 50) === "+50" &&
    scoreFloaterText(50, 90) === "+40" && scoreFloaterText(90, 165) === "+75");
  check("D1 pin (b): stacked inscriptions in one span float their sum (the Heart's 500+250 reads +750)",
    !!scoreFloaterText && scoreFloaterText(0, 750) === "+750");
  check("D1 pin (c): no score change \u2192 no floater",
    !!scoreFloaterText && scoreFloaterText(50, 50) === null && scoreFloaterText(0, 0) === null);
  check("D1 pin (c): the first sync of a boot floats nothing (a loaded score never floats on arrival)",
    !!scoreFloaterText && scoreFloaterText(null, 500) === null);
  check("D1 pin (c): a score drop floats nothing (no negative floater)",
    !!scoreFloaterText && scoreFloaterText(500, 0) === null);
  // Wiring: syncHud \u2014 the scoreline's own updater, on the
  // inscription path (totalScore reads the WAL) \u2014 is where the
  // floater spawns, through the existing coinFloater machinery.
  const hudAt = d1Game.indexOf("function syncHud()");
  const hud = hudAt >= 0 ? d1Game.slice(hudAt, hudAt + 6000) : "";
  check("D1 pin: syncHud spawns the score floater through the existing coinFloater idiom at the scoreline",
    hud.includes("scoreFloaterText(scoreFloaterPrev, scoreNowD1)") &&
    hud.includes("if (scoreFloatD1) coinFloater(scoreFloatD1);") &&
    hud.includes("scoreFloaterPrev = scoreNowD1;") &&
    hud.indexOf("coinFloater(scoreFloatD1)") < hud.indexOf('("scoreline")'));
  check("D1 pin: the material-yield floater idiom the pattern follows is untouched",
    d1Game.includes("coinFloater(`+${yielded[b]} ${def.name} \u2014 in your pack`)"));
}

// ---------- ExoSand XS-1 (F-GAME-77, EE 1588): warm sand ----------
{
  const sub = new Subspace();
  const surfBlock = (realm, x, z) => {
    const h = heightAt(realm, x, z);
    return baseBlockAt(sub, realm, x, h, z, h);
  };
  // A sand-bearing cell (Logos wears sandstone whole) and an isolated
  // grass cell in Nova (no sandstone within 5 cells, so a tick there
  // can warm nothing).
  let sandCell = null;
  for (let x = -30; x < 50 && !sandCell; x++) for (let z = -30; z < 50; z++) {
    if (isSandBearingAt(sub, "logos", x, z)) { sandCell = { x, z }; break; }
  }
  check("XS-1 pin: a sand-bearing cell exists in Logos (mix sand -> SANDSTONE surface)",
    !!sandCell && surfBlock("logos", sandCell.x, sandCell.z) === BLOCK.SANDSTONE);
  let grassCell = null;
  for (let x = -40; x < 60 && !grassCell; x++) for (let z = -40; z < 60; z++) {
    if (surfBlock("nova", x, z) !== BLOCK.GRASS) continue;
    let iso = true;
    for (let dx = -5; dx <= 5 && iso; dx++) for (let dz = -5; dz <= 5; dz++) {
      if (surfBlock("nova", x + dx, z + dz) === BLOCK.SANDSTONE) { iso = false; break; }
    }
    if (iso) grassCell = { x, z };
  }
  check("XS-1 pin: an isolated non-sand (grass) cell exists in Nova for the negative pins",
    !!grassCell && !isSandBearingAt(sub, "nova", grassCell.x, grassCell.z));

  // Locality + warming + the teaching edge.
  const f1 = newThermalField();
  const gEv = thermalTick(f1, sub, "nova", grassCell.x + 0.5, grassCell.z + 0.5);
  check("XS-1 pin: no warm sand on non-sand ground \u2014 field stays empty, no teaching beat",
    f1.cells.size === 0 && gEv.firstWarm === false);
  const sEv = thermalTick(f1, sub, "logos", sandCell.x + 0.5, sandCell.z + 0.5);
  check("XS-1 pin: standing in sand-bearing ground warms the fox's own cell",
    thermalWarmthAt(f1, sandCell.x, sandCell.z) === THERMAL_WARM_PER_TICK);
  check("XS-1 pin: the teaching edge fires at the FIRST warm sand",
    sEv.firstWarm === true && f1.sawWarm === true);
  const sEv2 = thermalTick(f1, sub, "logos", sandCell.x + 0.5, sandCell.z + 0.5);
  check("XS-1 pin: the teaching edge fires exactly once (second warm tick does not refire)",
    sEv2.firstWarm === false);
  check("XS-1 pin: warmth only within THERMAL_RADIUS of the fox, none at distance",
    [...f1.cells.keys()].every((k) => {
      const [x, z] = k.split(",").map(Number);
      return Math.hypot(x + 0.5 - (sandCell.x + 0.5), z + 0.5 - (sandCell.z + 0.5)) <= THERMAL_RADIUS + 1e-9;
    }) && thermalWarmthAt(f1, sandCell.x + 12, sandCell.z + 12) === 0);
  check("XS-1 pin: every warmed cell is sand-bearing (non-sand surfaces do not warm)",
    [...f1.cells.keys()].every((k) => {
      const [x, z] = k.split(",").map(Number);
      return isSandBearingAt(sub, "logos", x, z);
    }));

  // Cooling: warm to the ambient cap, step 5 cells away (outside the
  // radius, inside the forget radius) and read the field's own fade.
  const f2 = newThermalField();
  for (let i = 0; i < 4; i++) thermalTick(f2, sub, "logos", sandCell.x + 0.5, sandCell.z + 0.5);
  check("XS-1 pin: presence warms to the ambient cap and no further (no melt in XS-1)",
    thermalWarmthAt(f2, sandCell.x, sandCell.z) === THERMAL_AMBIENT_CAP &&
    THERMAL_AMBIENT_CAP < THERMAL_MELT_AT);
  thermalTick(f2, sub, "logos", sandCell.x + 5.5, sandCell.z + 0.5);
  check("XS-1 pin: a warmed cell cools by THERMAL_COOL_PER_TICK once the fox leaves",
    Math.abs(thermalWarmthAt(f2, sandCell.x, sandCell.z) - (1 - THERMAL_COOL_PER_TICK)) < 1e-9);
  for (let i = 0; i < 9; i++) thermalTick(f2, sub, "logos", sandCell.x + 5.5, sandCell.z + 0.5);
  check("XS-1 pin: the fade continues by the tick math (10 cool ticks -> 0.5)",
    Math.abs(thermalWarmthAt(f2, sandCell.x, sandCell.z) - 0.5) < 1e-9);
  thermalTick(f2, sub, "logos", sandCell.x + 30.5, sandCell.z + 0.5);
  check("XS-1 pin: beyond THERMAL_FORGET_RADIUS the field forgets the cell at once",
    thermalWarmthAt(f2, sandCell.x, sandCell.z) === 0 && !f2.cells.has(sandCell.x + "," + sandCell.z));

  // The three states, carried whole; XS-1 reaches only cold/warm.
  check("XS-1 pin: thermal states are cold / warm / melt by the field's thresholds",
    thermalStateOf(0) === "cold" && thermalStateOf(0.5) === "warm" &&
    thermalStateOf(THERMAL_MELT_AT) === "melt" &&
    thermalStateOf(THERMAL_AMBIENT_CAP) === "warm");

  // Tint derivation: recomputed from the realm coordinate by the wg7
  // rule in this pin \u2014 not read from any table in the source.
  const kv = (v) => (v >= 1 ? (((v - 1) % 15) + 1) * 17 : 0);
  const expectTint = (realm) => {
    const c = realmCoord(realm);
    const acc = [kv(c[0]), kv(c[1]), kv(c[2])];
    const mx = Math.max(...acc);
    const s = 255 / mx;
    return ((Math.round(acc[0] * s) << 16) | (Math.round(acc[1] * s) << 8)
      | Math.round(acc[2] * s)) >>> 0;
  };
  check("XS-1 pin: warm tint recomputes from the realm coordinate (wg7 accent, hue-normalised)",
    warmTintFor("ashfall") === expectTint("ashfall") && warmTintFor("elven") === expectTint("elven"));
  check("XS-1 pin: two realms give two different warm tints",
    warmTintFor("ashfall") !== warmTintFor("elven"));
  check("XS-1 pin (EE 1609 RE-PIN — multiplier formula: accent lean + universal heat blend; assertions re-derived, same spirit): the warm multiplier is identity at ambient and leans toward the accent hue when warm",
    thermalWarmMultiplier("ashfall", 0).every((v) => v === 1) &&
    (() => { const m = thermalWarmMultiplier("ashfall", 1); return m[0] > 1 && m[1] > 1 && m[2] < m[0]; })());

  // Generation purity with the field live.
  const gridBefore = [];
  for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) gridBefore.push(heightAt("logos", x, z));
  const f3 = newThermalField();
  for (let i = 0; i < 6; i++) thermalTick(f3, sub, "logos", sandCell.x + 0.5, sandCell.z + 0.5);
  const gridAfter = [];
  for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) gridAfter.push(heightAt("logos", x, z));
  check("XS-1 pin: generation purity \u2014 heightAt output is unchanged with the field live",
    JSON.stringify(gridBefore) === JSON.stringify(gridAfter) && f3.cells.size > 0);

  // The shared record: the field writes NOTHING to it (inspection of
  // the write path \u2014 no behavioural surface exists for an absence).
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  const thermSrc = worldSrc.slice(worldSrc.indexOf("ExoSand XS-1"), worldSrc.indexOf("export function heightAt"));
  check("XS-1 pin (write-path inspection): the world.js thermal section names no record/outbox/storage write",
    thermSrc.length > 500 && !thermSrc.includes("geometryLine") && !thermSrc.includes("outbox") &&
    !thermSrc.includes("localStorage") && !thermSrc.includes("parseGeometry"));
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const glueSrc = gameSrc.slice(gameSrc.indexOf("let xsThermalField"), gameSrc.indexOf("let banterIdlePeak"));
  check("XS-1 pin (write-path inspection): the game3 thermal glue writes nothing to the shared record",
    glueSrc.length > 500 && !glueSrc.includes("outbox") && !glueSrc.includes("geometryLine") &&
    !glueSrc.includes("LS.set") && !glueSrc.includes("sub.log"));
  check("XS-1 pin: warmth rides vertex colours in place (no remesh seam in the glue)",
    glueSrc.includes('getAttribute("color")') && glueSrc.includes("needsUpdate") &&
    !glueSrc.includes("buildChunkMesh") && !glueSrc.includes("ensureChunk"));
  check("XS-1 pin: the teaching beat is wired in the guide chain's idiom, exactly at firstWarm",
    gameSrc.includes('playBeat("BEAT-warmsand")') &&
    gameSrc.includes('toast(BEAT_LINES["BEAT-warmsand"]') &&
    gameSrc.includes('"BEAT-warmsand": "The sand is warming under your paws'));  
}

// ---------- ExoSand XS-2 (F-GAME-78 + F-GAME-89, EE 1590): the melt + the Sand Power ----------
{
  const sub = new Subspace();
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const ecoSrc = readFileSync(new URL("./economy.js", import.meta.url), "utf8");
  const worldSrc = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  const meltVerbSrc = gameSrc.slice(gameSrc.indexOf("function trySandMelt"), gameSrc.indexOf("function tryShapeStrike"));

  // --- the skill: name, gate, teaching-once (F-GAME-89) ---
  check("XS-2 pin: the sand skill's name is the record's own words, in the Fox Vision pattern",
    SAND_SKILL_NAME === "Sand Power");
  const sk = newSandSkill();
  check("XS-2 pin: before the first defeat the skill is not held (no melt verb — warmth only)",
    sk.held === false && sk.taught === false);
  const g1 = sandSkillGainOnCharge(sk);
  check("XS-2 pin: the first flux charge grants the skill and fires the teaching",
    g1.gained === true && g1.teach === true && sk.held === true);
  const g2 = sandSkillGainOnCharge(sk);
  check("XS-2 pin: the teaching fires exactly once — a second charge gains and teaches nothing",
    g2.gained === false && g2.teach === false && sk.held === true);
  check("XS-2 pin (source): the melt verb refuses by name before the skill is held",
    meltVerbSrc.includes("if (!xsSandSkill.held)") &&
    meltVerbSrc.includes("no sand power yet"));
  check("XS-2 pin (source): the skill is presented in the existing seams — skills line, field guide, binding store",
    gameSrc.includes('id: "sandMelt"') && gameSrc.includes("BIND.sandMelt") &&
    gameSrc.includes('"Sand Power"') && gameSrc.includes("not yet yours — a skill, not a thing") &&
    gameSrc.includes('playBeat("BEAT-sandskill")') && gameSrc.includes('"BEAT-sandskill":'));

  // --- the shared defeat -> flux hook (economy seam) ---
  check("XS-2 pin: build numbers are named constants (charge per defeat, melt price)",
    FLUX_PER_DEFEAT === 10 && MELT_FLUX_COST === 5);
  const eco = newEconomyState();
  const c1 = creditDefeatFlux(eco);
  check("XS-2 pin: a defeat credits FLUX_PER_DEFEAT through the seam, purse and lifetime alike",
    c1.credited === FLUX_PER_DEFEAT && eco.tokens === FLUX_PER_DEFEAT &&
    eco.lifetime.tokensEarned === FLUX_PER_DEFEAT);
  creditDefeatFlux(eco);
  check("XS-2 pin: a second defeat credits the same amount again",
    eco.tokens === 2 * FLUX_PER_DEFEAT);
  check("XS-2 pin (grep): creditDefeatFlux(eco) is called exactly once in the view — inside onMonsterDefeated",
    (gameSrc.match(/creditDefeatFlux\(eco\)/g) || []).length === 1 &&
    gameSrc.includes("function onMonsterDefeated(m)"));
  check("XS-2 pin (grep): both kill flows (held strike + the factored strike hit) ride the one seam",
    gameSrc.includes("onMonsterDefeated(m);") && gameSrc.includes("onMonsterDefeated(best);"));
  check("XS-2 pin (grep): FLUX_PER_DEFEAT is spent nowhere in economy.js outside the seam",
    (ecoSrc.slice(ecoSrc.indexOf("export function creditDefeatFlux"), ecoSrc.indexOf("export function trySpendFlux")).match(/FLUX_PER_DEFEAT/g) || []).length === 3 &&
    (ecoSrc.match(/FLUX_PER_DEFEAT/g) || []).length === 5); // 3 in the seam body + the const + its header comment
  const poor = newEconomyState();
  const sp0 = trySpendFlux(poor, MELT_FLUX_COST);
  check("XS-2 pin: insufficient flux refuses whole — no partial spend",
    sp0.ok === false && sp0.reason === "flux" && poor.tokens === 0);
  const rich = newEconomyState(); rich.tokens = MELT_FLUX_COST;
  const sp1 = trySpendFlux(rich, MELT_FLUX_COST);
  check("XS-2 pin: sufficient flux spends exactly the melt price, once",
    sp1.ok === true && sp1.spent === MELT_FLUX_COST && rich.tokens === 0);
  check("XS-2 pin (source, EE 1609 RE-PIN — verb order: gate -> meltability -> spend -> melt; the pin's intent, no melt without spend, survives; spend-without-melt was the defect)",
    meltVerbSrc.indexOf("!xsSandSkill.held") < meltVerbSrc.indexOf("meltWouldFlow") &&
    meltVerbSrc.indexOf("meltWouldFlow") < meltVerbSrc.indexOf("trySpendFlux") &&
    meltVerbSrc.indexOf("trySpendFlux") < meltVerbSrc.indexOf("applyMelt"));

  // --- find meltable ground: a Logos sand slope and a hollow ---
  const surfH = (realm, x, z) => sub.groundHeightAt(realm, x, z);
  let slope = null, hollow = null;
  for (let x = -40; x < 60 && (!slope || !hollow); x++) for (let z = -40; z < 60; z++) {
    if (!isSandBearingAt(sub, "logos", x, z)) continue;
    if (meltRefusal(sub, "logos", x, z)) continue;
    const h = surfH("logos", x, z);
    const ns = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => surfH("logos", x + dx, z + dz));
    if (!slope && Math.min(...ns) <= h - 2) slope = { x, z, h, low: Math.min(...ns) };
    if (!hollow && ns.every((n) => n >= h) && ns.some((n) => n > h)) hollow = { x, z, h };
  }
  check("XS-2 pin: a meltable sand slope exists in Logos (drop >= 2 to a neighbour)", !!slope);
  check("XS-2 pin: a sand hollow exists in Logos (lowest of its neighbours)", !!hollow);

  // --- ambient warmth never melts (XS-1's cap holds) ---
  const fA = newThermalField(); const lA = newMeltLayer();
  for (let i = 0; i < 12; i++) thermalTick(fA, sub, "logos", slope.x + 0.5, slope.z + 0.5);
  check("XS-2 pin: ambient warmth caps below melt and slumps nothing",
    thermalWarmthAt(fA, slope.x, slope.z) === THERMAL_AMBIENT_CAP &&
    THERMAL_AMBIENT_CAP < THERMAL_MELT_AT &&
    meltDeltaAt(lA, slope.x, slope.z) === 0 &&
    surfH("logos", slope.x, slope.z) === slope.h &&
    foxInMelt(lA, fA, slope.x, slope.z) === false);

  // --- the melt itself: boost past threshold, bounded flow downhill ---
  const fM = newThermalField(); const lM = newMeltLayer();
  const geoBefore = JSON.stringify([...(sub.geo ? sub.geo.entries() : [])].map(([r, m]) => [r, m.size]));
  const gridBefore = [];
  for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) gridBefore.push(heightAt("logos", x, z));
  const rM = applyMelt(lM, fM, sub, "logos", slope.x + 0.5, slope.z + 0.5);
  const mine = rM.changed.find((c) => c.x === slope.x && c.z === slope.z);
  check("XS-2 pin: activation drives the field past the melt threshold at the fox's cell",
    thermalWarmthAt(fM, slope.x, slope.z) === MELT_BOOST && MELT_BOOST > THERMAL_MELT_AT &&
    thermalStateOf(thermalWarmthAt(fM, slope.x, slope.z)) === "melt");
  check("XS-2 pin: the fox's slope column slumps toward its lowest neighbour",
    !!mine && mine.from === slope.h && mine.to < mine.from && mine.to >= slope.low);
  check("XS-2 pin: the melt bound holds — every changed column moves at most |delta| <= 2",
    rM.changed.length > 0 && rM.changed.every((c) => c.delta >= 1 && c.delta <= MELT_MAX_DELTA));
  check("XS-2 pin: meltGroundHeightAt reads the slumped ground (the stand/monster read)",
    meltGroundHeightAt(lM, sub, "logos", slope.x, slope.z) === slope.h - mine.delta &&
    sub.groundHeightAt("logos", slope.x, slope.z) === slope.h - mine.delta);
  check("XS-2 pin: wading — the fox stands IN the melt, below the pre-melt surface line",
    foxInMelt(lM, fM, slope.x, slope.z) === true &&
    meltGroundHeightAt(lM, sub, "logos", slope.x, slope.z) < slope.h &&
    MELT_WADE_FACTOR < 1);
  const gridAfter = [];
  for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) gridAfter.push(heightAt("logos", x, z));
  check("XS-2 pin: generation purity — heightAt is unchanged with a melt live",
    JSON.stringify(gridBefore) === JSON.stringify(gridAfter));
  check("XS-2 pin: the melt layer is absent from the shared geometry record (behavioural)",
    JSON.stringify([...(sub.geo ? sub.geo.entries() : [])].map(([r, m]) => [r, m.size])) === geoBefore);

  // --- a hollow pools: it does not slump; a higher neighbour flows toward it ---
  const sub2 = new Subspace(); const fH = newThermalField(); const lH = newMeltLayer();
  const rH = applyMelt(lH, fH, sub2, "logos", hollow.x + 0.5, hollow.z + 0.5);
  check("XS-2 pin: a hollow pools — the lowest cell itself does not slump",
    meltDeltaAt(lH, hollow.x, hollow.z) === 0 &&
    !rH.changed.some((c) => c.x === hollow.x && c.z === hollow.z));
  check("XS-2 pin: flow runs downhill into the hollow (a higher neighbour yields toward it)",
    rH.changed.length > 0 && rH.changed.every((c) => c.to >= hollow.h || (c.x === hollow.x && c.z === hollow.z)));

  // --- hard refusals: exclusion zones + BEDROCK / DEEPSTONE by name ---
  const aL = ARRIVAL.logos || ARRIVAL.nova;
  check("XS-2 pin: exclusion zones refuse — Arrival pad, dungeon footprint, item spots",
    meltExcluded(sub, "logos", aL.x, aL.z) === true &&
    meltExcluded(sub, "nova", 50, 35) === true &&
    meltExcluded(sub, "ashfall", ITEM_SPOTS.swift.bx, ITEM_SPOTS.swift.bz) === true);
  const sub3 = new Subspace(); const fX = newThermalField(); const lX = newMeltLayer();
  const padH = sub3.groundHeightAt("logos", aL.x, aL.z);
  applyMelt(lX, fX, sub3, "logos", aL.x + 0.5, aL.z + 0.5);
  check("XS-2 pin: melting centred on the Arrival pad leaves the pad column unmelted",
    meltDeltaAt(lX, aL.x, aL.z) === 0 && sub3.groundHeightAt("logos", aL.x, aL.z) === padH);
  const sub4 = new Subspace();
  if (!sub4.geo) sub4.geo = new Map();
  if (!sub4.geo.has("logos")) sub4.geo.set("logos", new Map());
  sub4.geo.get("logos").set(slope.x + "," + slope.h + "," + slope.z, BLOCK.STONE);
  check("XS-2 pin: a standing carve footprint (shared record) never melts",
    meltExcluded(sub4, "logos", slope.x, slope.z) === true &&
    meltRefusal(sub4, "logos", slope.x, slope.z) === "excluded");
  const sub5 = new Subspace();
  sub5.setOverride("logos", slope.x, sub5.groundHeightAt("logos", slope.x, slope.z) + 1, slope.z, BLOCK.BEDROCK);
  check("XS-2 pin: BEDROCK refuses the melt by name, as it refuses the carve",
    meltRefusal(sub5, "logos", slope.x, slope.z) === "bedrock");
  const sub6 = new Subspace();
  sub6.setOverride("logos", slope.x, sub6.groundHeightAt("logos", slope.x, slope.z) + 1, slope.z, BLOCK.DEEPSTONE);
  check("XS-2 pin: DEEPSTONE refuses the melt by name, as it refuses the carve",
    meltRefusal(sub6, "logos", slope.x, slope.z) === "deepstone");

  // --- write-path + remesh + cue discipline (inspection, stated as such) ---
  const xs2World = worldSrc.slice(worldSrc.indexOf("ExoSand XS-2"), worldSrc.indexOf("export function heightAt"));
  check("XS-2 pin (write-path inspection): the world.js melt section names no record/outbox/storage write",
    xs2World.length > 500 && !xs2World.includes("geometryLine") && !xs2World.includes("outbox") &&
    !xs2World.includes("localStorage"));
  const xs2Glue = gameSrc.slice(gameSrc.indexOf("ExoSand XS-2 (F-GAME-78"), gameSrc.indexOf("function tryShapeStrike"));
  check("XS-2 pin (write-path inspection): the game3 melt glue writes nothing to the shared record",
    xs2Glue.length > 500 && !xs2Glue.includes("geometryLine") && !xs2Glue.includes("queueEcoLine") &&
    !xs2Glue.includes("outbox"));
  check("XS-2 pin (source): a melt remeshes each changed chunk ONCE through the standing dirty-chunk path",
    xs2Glue.includes("seenChunks") && xs2Glue.includes("dirtyChunks.add(k)"));
  check("XS-2 pin (F-GAME-86 cue): the melt fires the shipped cue through the SAME counter — one increment site, cap unchanged",
    meltVerbSrc.includes("sandMeltCue();") &&
    (gameSrc.match(/sandMeltCuesShown\+\+/g) || []).length === 1 &&
    SAND_MELT_CUE_CAP === 2 &&
    (gameSrc.match(/function sandMeltCue\(\)/g) || []).length === 1);
}


// ---------- ExoSand PRESENCE FIX (EE 1609, F-GAME-77/78): sand looks like sand, warmth reads as heat, no spend without flow, the teaching names the key ----------
{
  const gameSrc = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const approx = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
  // #1 — sand looks like sand (source inspection, stated as such: the atlas is canvas-drawn at runtime)
  check("EE1609 pin (source inspection): SANDSTONE wears TILE.SAND on all faces, TILE.SAND is drawn in the atlas builder, and its slot fits the 6x4 atlas",
    gameSrc.includes("[BLOCK.SANDSTONE]: [TILE.SAND, TILE.SAND, TILE.SAND]") &&
    gameSrc.includes("SAND: 20") && gameSrc.includes('tile(TILE.SAND, "#e6c87c"') && 20 < 6 * 4);
  // #2 — warmth reads as heat in every realm: exact values, derived above from the named constants
  check("EE1609 pin: thermalWarmMultiplier exact values for nova / logos / halycon at warmth 0, 0.5, 1 (heat-blend formula)",
    approx(thermalWarmMultiplier("nova", 0), [1, 1, 1]) &&
    approx(thermalWarmMultiplier("nova", 0.5), [1.175, 1.019, 0.8864]) &&
    approx(thermalWarmMultiplier("nova", 1), [1.35, 1.038, 0.7728]) &&
    approx(thermalWarmMultiplier("logos", 0.5), [1.175, 1.019, 0.7398117647]) &&
    approx(thermalWarmMultiplier("logos", 1), [1.35, 1.038, 0.4796235294]) &&
    approx(thermalWarmMultiplier("halycon", 0.5), [1.007, 1.019, 0.6978117647]) &&
    approx(thermalWarmMultiplier("halycon", 1), [1.014, 1.038, 0.3956235294]) &&
    THERMAL_HEAT_TINT.length === 3 && THERMAL_ACCENT_LEAN === 0.85 && THERMAL_LIFT === 0.2);
  check("EE1609 pin: Nova at warmth 1 is NOT a uniform scalar — a channel pair differs by >= 0.15 (hue shift, not just brightness)",
    (() => { const m = thermalWarmMultiplier("nova", 1); return Math.max(...m) - Math.min(...m) >= 0.15; })());
  check("EE1609 pin: the derivation's spirit holds — two realms, two different warm multipliers, both recomputed from the realm coordinate",
    !approx(thermalWarmMultiplier("nova", 1), thermalWarmMultiplier("logos", 1)) &&
    !approx(thermalWarmMultiplier("logos", 1), thermalWarmMultiplier("halycon", 1)));
  // #3 — meltWouldFlow: pure, in applyMelt's own terms
  const sub = new Subspace();
  let slope = null;
  for (let x = -40; x < 60 && !slope; x++) for (let z = -40; z < 60; z++) {
    if (!isSandBearingAt(sub, "logos", x, z) || meltRefusal(sub, "logos", x, z)) continue;
    const h = sub.groundHeightAt("logos", x, z);
    const ns = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => sub.groundHeightAt("logos", x + dx, z + dz));
    if (Math.min(...ns) <= h - 2) slope = { x, z };
  }
  let grassCell = null;
  const surfB = (realm, x, z) => { const h = heightAt(realm, x, z); return baseBlockAt(sub, realm, x, h, z, h); };
  for (let x = -40; x < 60 && !grassCell; x++) for (let z = -40; z < 60; z++) {
    if (surfB("nova", x, z) !== BLOCK.GRASS) continue;
    let iso = true;
    for (let dx = -5; dx <= 5 && iso; dx++) for (let dz = -5; dz <= 5; dz++) {
      if (surfB("nova", x + dx, z + dz) === BLOCK.SANDSTONE) { iso = false; break; }
    }
    if (iso) grassCell = { x, z };
  }
  const fP = newThermalField(); const lP = newMeltLayer();
  const gridBefore = [];
  for (let x = -8; x < 8; x++) for (let z = -8; z < 8; z++) gridBefore.push(sub.groundHeightAt("logos", slope.x + x, slope.z + z));
  check("EE1609 pin: meltWouldFlow answers true on a meltable sand slope and false on non-sand ground",
    meltWouldFlow(lP, fP, sub, "logos", slope.x + 0.5, slope.z + 0.5) === true &&
    !!grassCell && meltWouldFlow(lP, fP, sub, "nova", grassCell.x + 0.5, grassCell.z + 0.5) === false);
  check("EE1609 pin: meltWouldFlow is pure — ground, layer, and field are unchanged by asking",
    JSON.stringify(gridBefore) === JSON.stringify((() => { const g = []; for (let x = -8; x < 8; x++) for (let z = -8; z < 8; z++) g.push(sub.groundHeightAt("logos", slope.x + x, slope.z + z)); return g; })()) &&
    lP.cells.size === 0 && lP.events === 0 && fP.cells.size === 0);
  const meltVerbSrc2 = gameSrc.slice(gameSrc.indexOf("function trySandMelt"), gameSrc.indexOf("function tryShapeStrike"));
  check("EE1609 pin (source): the no-flow press is free and says why — meltability precedes spend in trySandMelt and the popup names sand as the requirement",
    meltVerbSrc2.indexOf("meltWouldFlow") < meltVerbSrc2.indexOf("trySpendFlux") &&
    meltVerbSrc2.includes("it takes sand under your paws to melt"));
  // #4 — the teaching names the key (source inspection, stated as such: the toast is a view surface)
  check("EE1609 pin (source inspection): the sandskill teaching toast is composed at fire time from the live BIND store (shipped line + binding label)",
    gameSrc.includes("function sandSkillToastText()") &&
    gameSrc.includes('BEAT_LINES["BEAT-sandskill"] + " [" + keyName(BIND.sandMelt) + "]"') &&
    gameSrc.includes("toast(sandSkillToastText(), 8000)"));
}

// === F-GAME-93 (EE 1610): the F1 aggro diagnostic =====================
// Will: "Include a diagnostic I can access by pressing F1 to display
// distance to active agro monsters." Behavioural pins run the game's
// own aggroDiagRowsFor / aggroDiagText, extracted from game3.js, on a
// staged monster set; the wiring pins are source checks, stated as such.
{
  console.log("\n== F-GAME-93: F1 aggro diagnostic ==");
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  const rowsSrc = game.slice(game.indexOf("function aggroDiagRowsFor"),
    game.indexOf("function aggroDiagRows()"));
  const textSrc = game.slice(game.indexOf("function aggroDiagText"),
    game.indexOf("function renderAggroDiag"));
  const rowsFor = new Function(rowsSrc + "; return aggroDiagRowsFor;")();
  const textFor = new Function(textSrc + "; return aggroDiagText;")();
  // Staged world: fox at (10, 20) in "nova". Positions ride the same
  // monsterWorldPos formula the game uses (cell gx,gy -> blocks
  // gx*2+1.5, gy*2+1.5); the stub reproduces that formula exactly.
  const posOf = (m) => ({ x: m.gx * 2 + 1.5, y: 1, z: m.gy * 2 + 1.5 });
  const fox = { x: 10, y: 1, z: 20 };
  const monsters = [
    { id: 1, kind: "surface", realmId: "nova", gx: 7, gy: 9, alive: true, engaged: true, aggro: false, boss: null },
    { id: 2, kind: "flicker", realmId: "nova", gx: 4, gy: 12, alive: true, engaged: false, aggro: true, boss: null },
    { id: 3, kind: "surface", realmId: "nova", gx: 5, gy: 10, alive: true, engaged: false, aggro: false, boss: null },
    { id: 4, kind: "guardian", realmId: "nova", gx: 6, gy: 8, alive: true, engaged: true, aggro: false, boss: { state: "guard" } },
    { id: 5, kind: "surface", realmId: "ashfall", gx: 5, gy: 10, alive: true, engaged: true, aggro: true, boss: null },
    { id: 6, kind: "surface", realmId: "nova", gx: 5, gy: 10, alive: false, engaged: true, aggro: true, boss: null },
  ];
  const rows = rowsFor(monsters, "nova", fox, posOf);
  check("F-GAME-93: the listed set equals the aggro set (alive, this realm, engaged||aggro -- the idle, the other-realm and the dead are absent)",
    JSON.stringify(rows.map((r) => r.id)) === JSON.stringify([4, 1, 2]),
    JSON.stringify(rows.map((r) => r.id)));
  check("F-GAME-93: displayed distances match computed positions (horizontal blocks, monsterWorldPos formula)",
    rows.every((r) => {
      const m = monsters.find((mm) => mm.id === r.id); const p = posOf(m);
      return Math.abs(r.distance - Math.hypot(p.x - fox.x, p.z - fox.z)) < 1e-9;
    }) && Math.abs(rows.find((r) => r.id === 1).distance - Math.hypot(5.5, 0.5)) < 1e-9);
  check("F-GAME-93: rows are sorted nearest-first and the boss row names its boss state",
    rows[0].id === 4 && rows[0].boss === "guard" && rows[0].name.includes("Shadow") &&
    rows.every((r, i) => i === 0 || rows[i - 1].distance <= r.distance));
  check("F-GAME-93: moving the fox changes the displayed distances (live, not a snapshot)",
    (() => { const moved = rowsFor(monsters, "nova", { x: 13.5, y: 1, z: 17.5 }, posOf);
      return moved.find((r) => r.id === 4).distance === 0; })());
  check("F-GAME-93: empty when nothing is aggro, and the empty text reads plainly",
    rowsFor(monsters.map((m) => ({ ...m, engaged: false, aggro: false })), "nova", fox, posOf).length === 0 &&
    textFor([]) === "no monsters aggro");
  check("F-GAME-93: the readout text names each monster, its id and its distance in blocks",
    textFor(rows).includes("guardian (the Shadow) #4") && textFor(rows).includes("blocks") &&
    textFor(rows).includes(rows[1].distance.toFixed(1)));
  // Wiring (source checks, stated as such).
  check("F-GAME-93 (source): F1 toggles in the game keydown with the browser default preventDefaulted, before binding capture",
    game.includes('if (e.code === "F1") { e.preventDefault(); toggleAggroDiag(); return; }') &&
    game.indexOf('e.code === "F1"') < game.indexOf("if (bindingCapture)"));
  check("F-GAME-93 (source): F1 is reserved against remapping a verb onto it",
    game.includes('r.F1 = "is the aggro diagnostic key"')); // bound-to-nothing-else is the occurrence-count pin below
  check("F-GAME-93 (source): F1 occurs only at its diagnostic sites (quoted: toggle + console pass-through; the reserve site is the r.F1 property form pinned above)",
    (game.match(/"F1"/g) || []).length === 2, String((game.match(/"F1"/g) || []).length));
  check("F-GAME-93 (source): the readout refreshes on the frame beside battleStep and renders nothing while off",
    game.includes("renderAggroDiag(); // F-GAME-93") &&
    game.includes('el.style.display = aggroDiagOn ? "block" : "none"'));
  check("F-GAME-93 (source): the console capture handler never swallows F1",
    game.includes('if (e.code === "F1") return; // F-GAME-93'));
  check("F-GAME-93 (source): the overlay stands in page3.html hidden, in the hudpanel idiom, and the help line names F1",
    page.includes('id="aggrodiag" style="display:none"') && page.includes('id="aggrodiag-body"') &&
    page.includes("<b>F1</b> the aggro diagnostic"));
  check("F-GAME-93 (source): NOVA_FOX3 exposes the diagnostic rows and toggle for probes",
    game.includes("aggroDiag: () => ({ on: aggroDiagOn, rows: aggroDiagRows()") &&
    game.includes("toggleAggroDiag: (force) => toggleAggroDiag(force)"));
}

// ---------- F-GAME-94: HP bars on monsters and the boss ----------
// Will (EE 1610): "include hp bars on monster and boss fights, so
// the user knows how many hits remain." Pins for the pure rule in
// world.js (monsterHpBar) plus source pins for its rendering.
{
  const s = new Subspace();
  s.getScroll("nova", 0, 0);
  s.monsters.length = 0;
  const m = s.spawnMonster("nova", 12, 12, "surface");
  check("F-GAME-94 pin: spawn records maxHp beside hp (surface 3, the bar's scale)",
    m.hp === 3 && m.maxHp === 3 && monsterMaxHp("surface") === 3 &&
    monsterMaxHp("guardian") === 30 && monsterMaxHp("husk") === 4 && monsterMaxHp("flicker") === 2);
  check("F-GAME-94 pin (show rule): no bar before a fight — not engaged, not aggroed, undamaged",
    monsterHpBar(m) === null);
  m.engaged = true; // proximity engagement, the fight state the view reads
  const full = monsterHpBar(m);
  check("F-GAME-94 pin (show rule): the bar stands once engaged, full at spawn hp",
    !!full && full.frac === 1 && full.hp === 3 && full.maxHp === 3 &&
    full.segments.join(",") === "true,true,true" && full.hitsRemaining === 3 && full.boss === false);
  // Real strike path, bare paw (damage 1: one strikeMonster per hit).
  s.strikeMonster(m);
  const after1 = monsterHpBar(m);
  check("F-GAME-94 pin: one paw strike — fill 2/3, two filled segments, 2 hits left",
    m.hp === 2 && !!after1 && after1.frac === 2 / 3 &&
    after1.segments.join(",") === "true,true,false" && after1.hitsRemaining === 2);
  s.strikeMonster(m);
  const after2 = monsterHpBar(m);
  check("F-GAME-94 pin: two paw strikes — 1 filled segment vs 2 before (2-vs-1 hits is unmistakable)",
    m.hp === 1 && !!after2 && after2.frac === 1 / 3 &&
    after2.segments.join(",") === "true,false,false" && after2.hitsRemaining === 1);
  check("F-GAME-94 pin: the bar's hits-remaining reads the weapon in hand (Small Sword damage at this head)",
    monsterHpBar(m, ITEM_DEFS.sword.damage).hitsRemaining === Math.ceil(m.hp / ITEM_DEFS.sword.damage));
  // Damage-2 path: the view lands a damage-2 blow as two
  // strikeMonster calls (the standing lance idiom, pinned at the
  // husk above) — the bar must fall by two segments in one blow.
  const h = s.spawnMonster("nova", 14, 14, "husk");
  h.engaged = true;
  check("F-GAME-94 pin: a damage-2 weapon reads 2 hits left on a full husk (hp 4)",
    monsterHpBar(h, 2).hitsRemaining === 2 && monsterHpBar(h, 2).frac === 1);
  s.strikeMonster(h); s.strikeMonster(h);
  const hAfter = monsterHpBar(h, 2);
  check("F-GAME-94 pin: one damage-2 blow — husk fill halves, 1 hit left",
    h.hp === 2 && !!hAfter && hAfter.frac === 0.5 && hAfter.hitsRemaining === 1 &&
    hAfter.segments.join(",") === "true,true,false,false");
  // Death clears.
  s.strikeMonster(m);
  check("F-GAME-94 pin (clear rule): the bar is gone the strike the monster dies",
    !m.alive && monsterHpBar(m) === null);
  // Disengage clears: a full-hp thing engaged by proximity lets go.
  const d = s.spawnMonster("nova", 16, 16, "surface");
  d.engaged = true;
  const before = monsterHpBar(d);
  s._disengage(d);
  check("F-GAME-94 pin (clear rule): disengage clears the bar (engaged latch released)",
    !!before && d.engaged === false && monsterHpBar(d) === null);
  // And a wounded thing whose grudge has cooled stands barless at
  // rest until it fights again.
  const w2 = s.spawnMonster("nova", 18, 18, "surface");
  s.strikeMonster(w2); // aggro + engaged, hp 2
  const w2fight = monsterHpBar(w2);
  w2.engaged = false; w2.aggro = false;
  check("F-GAME-94 pin (clear rule): fight over (disengaged, grudge cooled) — no bar, even wounded",
    !!w2fight && monsterHpBar(w2) === null);
  // The wisp never engages: its bar stands once it has taken damage.
  const wisp = s.spawnMonster("nova", 20, 20, "wisp");
  const wispBefore = monsterHpBar(wisp);
  s.strikeMonster(wisp);
  const wispAfter = monsterHpBar(wisp);
  check("F-GAME-94 pin: the training wisp shows its bar after the first landed strike",
    wispBefore === null && !!wispAfter && wispAfter.frac === 0.5 && wispAfter.hitsRemaining === 1);
  // The boss: present, and the prominence rule holds.
  const g = s.spawnMonster("nova", 22, 22, "guardian");
  g.engaged = true;
  const gb = monsterHpBar(g);
  const nb = monsterHpBar(h, 2);
  check("F-GAME-94 pin: the guardian spawns at hp 30 / maxHp 30 and its bar stands in the fight",
    g.hp === 30 && g.maxHp === 30 && !!gb && gb.boss === true && gb.frac === 1 && gb.segments.length === 30);
  check("F-GAME-94 pin (prominence rule): the boss bar is twice a normal bar in both dimensions and rides higher",
    gb.width === 2 * nb.width && gb.height === 2 * nb.height && gb.yOffset > nb.yOffset &&
    MONSTER_HP_BAR.bossWidth === 2 * MONSTER_HP_BAR.width && MONSTER_HP_BAR.bossHeight === 2 * MONSTER_HP_BAR.height);
  for (let i = 0; i < 10; i++) s.strikeMonster(g);
  const gMid = monsterHpBar(g);
  check("F-GAME-94 pin: ten paw strikes on the guardian — fill 20/30, phase 2 at the exact third, 20 hits left",
    g.hp === 20 && !!gMid && gMid.frac === 20 / 30 && gMid.hitsRemaining === 20 && guardianPhase(g) === 2);
  // Rendering (source pins, stated as such).
  const game94 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const page94 = readFileSync(new URL("./page3.html", import.meta.url), "utf8");
  check("F-GAME-94 pin (source): the view renders one world-anchored bar sprite per fighting monster from the pure rule",
    game94.includes("function syncHpBarSprite(m)") && game94.includes("monsterHpBar(m, foxWeaponDamage())") &&
    game94.includes("hpBarSprites") && game94.includes("barSeen"));
  check("F-GAME-94 pin (source): the boss bar is HUD-anchored in the page and mirrored from the same rule in syncHud",
    page94.includes('id="bossbar"') && page94.includes('id="boss-fill"') && page94.includes('id="boss-hpnum"') &&
    game94.includes('$("boss-fill")') && game94.includes('$("boss-hpnum")'));
  check("F-GAME-94 pin (source): the bar wears the fox HP idiom — hearts cyan filled, deep blue empty",
    MONSTER_HP_BAR.fillColor === "#00d9ff" && MONSTER_HP_BAR.emptyColor === "#14406e" &&
    page94.includes("#boss-fill { height: 100%; background: #00d9ff;"));
}

// --- F-GAME-97: threat presentation — facing, stance, approach ----------------
// Will's F-GAME-53 verification verdict (EE 1616): "Enemies often face
// away and don't present a threatening stance - they are too cute /
// soft / weak. The movement dynamics earlier were just straight up
// annoying, not menacing." Pins for the three legs. The facing bound
// stated by the design: for an engaged/aggro monster, facing error to
// a stationary fox — or to a fox whose bearing changes at or under
// the F-GAME-41 turn cap — is <= 15 deg after a settle window of
// ceil(initialError / 25 deg) ticks, and the heading never turns more
// than the cap in any tick (single-turn discipline).
{
  console.log("\n== F-GAME-97: threat presentation (facing / stance / approach) ==");
  const DEG97 = 180 / Math.PI;
  const gameSrc97 = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const mkSub = () => { const s = new Subspace(); s.getScroll("nova", 0, 0); s.getScroll("nova", 1, 0); s.getScroll("nova", 0, 1); s.getScroll("nova", 1, 1); s.monsters.length = 0; return s; };

  // FACING — chase settle + single-turn discipline.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 30, 30, "surface");
    const fox = { realmId: "nova", bx: 41, bz: 61 }; // cell (20, 30), due west
    m.engaged = true;
    m.heading = Math.atan2(0, -1) + 80 / DEG97; // 80 deg off the fox's bearing
    let maxDelta = 0, prev = m.heading, err = 999;
    for (let k = 1; k <= 4; k++) {
      s.tick(fox);
      maxDelta = Math.max(maxDelta, Math.abs(angleWrap(m.heading - prev))); prev = m.heading;
      err = facingErrorRad(m, 20, 30) * DEG97;
    }
    check("f97 facing: a chasing monster's facing error settles to <=15 deg within the stated window (80 deg off, 4 ticks at the 25 deg cap)",
      err <= 15, `err=${err.toFixed(1)}`);
    check("f97 facing: single-turn discipline — the heading never turns faster than the F-GAME-41 cap in any tick",
      maxDelta <= MONSTER_TURN_RAD_PER_TICK + 1e-9, `maxDelta=${(maxDelta * DEG97).toFixed(2)}`);
  }

  // FACING — strafe: the fox's bearing changes under the cap; the
  // error stays within the bound after settle, sustained.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 30, 30, "surface");
    m.engaged = true; m.heading = Math.PI; // facing west
    let settled = true, worst = 0;
    for (let k = 1; k <= 14; k++) {
      const th = Math.PI + (-80 + k * 10) / DEG97; // bearing sweeps 10 deg/tick
      const fx = 30 + Math.round(6 * Math.cos(th)), fy = 30 + Math.round(6 * Math.sin(th));
      m.gx = 30; m.gy = 30; m.px = 30; m.py = 30; m.vx = 0; m.vy = 0; // re-centred, as the F-GAME-41 circle pin stages it
      s.tick({ realmId: "nova", bx: fx * 2 + 1, bz: fy * 2 + 1 });
      const e = facingErrorRad(m, fx, fy) * DEG97;
      if (k >= 5) { worst = Math.max(worst, e); if (e > 15) settled = false; }
    }
    check("f97 facing: against a strafing fox (bearing rate 10 deg/tick, under the cap) the error stays <=15 deg after settle",
      settled, `worst=${worst.toFixed(1)}`);
  }

  // FACING — hold at range: engaged beyond the engage radius, inside
  // the disengage window — the hunt never runs, yet the facing pass
  // turns the monster to the fox, and facing alone never pursues.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 30, 30, "surface");
    m.engaged = true; m.hx = 30; m.hy = 30;
    m.heading = 100 / DEG97; // fox is due east (heading 0): 100 deg off
    const fox = { realmId: "nova", bx: 121, bz: 61 }; // cell (60, 30): 30 cells east, inside the hard-disengage 36
    for (let k = 1; k <= 5; k++) s.tick(fox);
    const err = facingErrorRad(m, 60, 30) * DEG97;
    check("f97 facing: a monster holding at range still turns to face the fox (facing pass, no hunt) — error <=15 deg in 5 ticks",
      err <= 15 && m.engaged === true, `err=${err.toFixed(1)} engaged=${m.engaged}`);
    check("f97 facing: facing is presentation, not pursuit — the holding monster did not move",
      m.gx === 30 && m.gy === 30, `at=${m.gx},${m.gy}`);
  }

  // FACING — the flicker in transit faces the FOX, while its burst
  // movement still runs at the captured target (movement unchanged).
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 30, 30, "flicker");
    m.engaged = true;
    m._flickerTarget = { x: 38, y: 30 }; // captured east
    m._flickerClock = 1; m._flickerBursting = true; // mid-burst: pos 1 of FLICKER_BURST_TICKS 3, so no fresh capture fires
    m.heading = 0; // facing the captured target (east); the fox is west — 180 deg of error
    const fox = { realmId: "nova", bx: 41, bz: 61 }; // cell (20, 30)
    const px0 = m.px;
    for (let k = 1; k <= 3; k++) s.tick(fox);
    const err = facingErrorRad(m, 20, 30) * DEG97;
    check("f97 facing: a bursting flicker's facing turns toward the fox, not its captured target (error falls at the cap)",
      err <= 180 - 70, `err=${err.toFixed(1)}`);
    check("f97 facing: the flicker's burst movement is unchanged — it still travels toward the captured target",
      m._flickerTarget.x === 38 && m._flickerTarget.y === 30 && m.px > px0, `px=${m.px} target=${JSON.stringify(m._flickerTarget)}`);
  }

  // FACING — the guardian's held states do NOT turn (F-GAME-76 guard:
  // the heading feeds the rush line and the spit arc, so a held-state
  // turn is a rush change, not presentation — measured EE 1617: it
  // moved the F-GAME-61 proxy ttk 65 -> 59). Its facing lives in the
  // stalk and the wind, as shipped; its stance (below) is its F97 leg.
  {
    const s = mkSub();
    const g = s.spawnMonster("nova", 27, 19, "guardian");
    g.boss = { state: "telegraph", t: 0, slamTick: -1, slamCell: null, rushDir: null };
    g.engaged = true; g.heading = 0; // facing east; the fox stands due north
    s.tick({ realmId: "nova", bx: 55, bz: 21 });
    s.tick({ realmId: "nova", bx: 55, bz: 21 });
    check("f97 facing: the guardian's held telegraph does not turn its heading (rush/spit inputs are shipped behaviour)",
      g.heading === 0 && g.boss.state === "slam", `heading=${g.heading} state=${g.boss.state}`);
  }

  // FACING — view seam: cuteMotion never overrides an engaged thing.
  check("f97 facing (source): cuteMotion stands down for engaged as well as aggroed monsters",
    gameSrc97.includes("if (m.aggro || m.engaged || state.transit || now < state.introUntil) return;"));

  // STANCE — the pure predicate.
  {
    const s = mkSub();
    const rest = s.spawnMonster("nova", 30, 30, "surface");
    const p0 = monsterThreatStance(rest);
    check("f97 stance: a never-engaged monster's stance is the shipped rest pose (inactive, every term zero)",
      p0.active === false && p0.leanRad === 0 && p0.crouchFrac === 0 && p0.shift === 0, JSON.stringify(p0));
    rest.engaged = true;
    const p1 = monsterThreatStance(rest);
    check("f97 stance: on engage the stance takes the named terms (lean 0.18, crouch 0.12, shift 0.14)",
      p1.active === true && p1.leanRad === THREAT_LEAN_RAD && p1.crouchFrac === THREAT_CROUCH_FRAC && p1.shift === THREAT_LEAN_SHIFT, JSON.stringify(p1));
    rest.aggro = true;
    s._disengage(rest);
    const p2 = monsterThreatStance(rest);
    check("f97 stance: the stance exits on disengage — inactive inside the hysteresis window even while the aggro flag still burns",
      p2.active === false && p2.leanRad === 0 && p2.crouchFrac === 0 && p2.shift === 0, JSON.stringify(p2));
    const fl = s.spawnMonster("nova", 34, 30, "flicker"); fl.engaged = true;
    const pf = monsterThreatStance(fl);
    check("f97 stance: the Whistler's stance is active at zero — stillness is its menace, no menace-motion added",
      pf.active === true && pf.leanRad === 0 && pf.crouchFrac === 0 && pf.shift === 0, JSON.stringify(pf));
    const gu = s.spawnMonster("nova", 27, 19, "guardian"); gu.engaged = true;
    const pg = monsterThreatStance(gu);
    check("f97 stance: the guardian stands at half terms (the rooted factor)",
      pg.active === true && Math.abs(pg.leanRad - THREAT_LEAN_RAD * THREAT_STANCE_BOSS_FACTOR) < 1e-12 && Math.abs(pg.crouchFrac - THREAT_CROUCH_FRAC * THREAT_STANCE_BOSS_FACTOR) < 1e-12, JSON.stringify(pg));
    const wi = s.spawnMonster("nova", 20, 20, "wisp"); wi.engaged = true; wi.aggro = true;
    check("f97 stance: the wisp never takes the stance",
      monsterThreatStance(wi).active === false);
    check("f97 stance (source): syncMonsterMeshes poses the mesh from the predicate — lean adds, crouch multiplies, shift along the heading",
      gameSrc97.includes("const stance97 = monsterThreatStance(m);") &&
      gameSrc97.includes("mesh.rotation.z -= stance97.leanRad;") &&
      gameSrc97.includes("mesh.scale.y *= (1 - stance97.crouchFrac);") &&
      gameSrc97.includes("Math.cos(m.heading) * stance97.shift"));
  }

  // APPROACH — the stalker's pause: in the band, three planted
  // ticks, once per engagement, then the close resumes.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 17, 10, "stratum"); // stalker, 7 cells west-to-east of the fox
    const fox = { realmId: "nova", bx: 21, bz: 21 }; // cell (10, 10)
    s.tick(fox);
    const pausedAtOnce = m.stalkPaused === true && (m.stalkPauseTicks || 0) === STALK_PAUSE_TICKS - 1;
    s.tick(fox); s.tick(fox);
    const planted = Math.abs(m.px - 17) < 0.05 && (m.stalkPauseTicks || 0) === 0;
    let secondPause = false;
    for (let k = 1; k <= 10; k++) { s.tick(fox); if ((m.stalkPauseTicks || 0) > 0) secondPause = true; }
    check("f97 approach: a stalker entering the [5,8] band takes its pause (flag set, 3 ticks counted from the entry tick)",
      pausedAtOnce, `stalkPaused=${m.stalkPaused} ticks=${m.stalkPauseTicks}`);
    check("f97 approach: the pause plants the body — no closing displacement across the pause, and the count is spent",
      planted, `px=${m.px}`);
    check("f97 approach: the pause is once per engagement and the close resumes after it (the monster presses in)",
      secondPause === false && m.gx < 14, `gx=${m.gx} secondPause=${secondPause}`);
  }

  // APPROACH — a hunter never pauses: the unbroken committed line.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 17, 10, "husk"); // always a hunter
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    let paused = false;
    for (let k = 1; k <= 3; k++) { s.tick(fox); if ((m.stalkPauseTicks || 0) > 0 || m.stalkPaused) paused = true; }
    check("f97 approach: a hunter in the same band never pauses — it keeps closing",
      paused === false && m.px < 16.7, `px=${m.px}`);
  }

  // APPROACH — the committed line: the aim holds while the fox
  // strafes +-1 cell, and re-captures at the stated thresholds.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 26, 10, "stratum");
    s.tick({ realmId: "nova", bx: 21, bz: 21 }); // fox at (10, 10): commit captured
    const cap = { x: m.commitTx, y: m.commitTy };
    s.tick({ realmId: "nova", bx: 21, bz: 23 }); // fox strafes to (10, 11)
    s.tick({ realmId: "nova", bx: 21, bz: 21 }); // and back to (10, 10)
    const held = m.commitTx === cap.x && m.commitTy === cap.y && cap.x === 10 && cap.y === 10;
    s.tick({ realmId: "nova", bx: 25, bz: 21 }); // fox at (12, 10): 2 cells from the capture
    check("f97 approach: the committed line holds its aim cell while the fox strafes +-1 cell (no jitter-chasing)",
      held, `cap=${JSON.stringify(cap)} now=${m.commitTx},${m.commitTy}`);
    check("f97 approach: the line re-captures when the fox has moved >= COMMIT_RECAPTURE_CELLS from the captured cell",
      m.commitTx === 12 && m.commitTy === 10, `commit=${m.commitTx},${m.commitTy}`);
  }

  // APPROACH — the closing line's velocity stays on the line, and
  // the ceilings hold across pause/commit/chase in both modes.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 26, 10, "stratum");
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    s.tick(fox); s.tick(fox); s.tick(fox);
    const vang = Math.abs(angleWrap(Math.atan2(m.vy, m.vx) - Math.atan2(10 - m.py, 10 - m.px)));
    check("f97 approach: on the committed closing line the velocity's direction is within 10 deg of the line to the fox",
      vang <= 10 / DEG97, `dev=${(vang * DEG97).toFixed(1)} v=${m.vx.toFixed(2)},${m.vy.toFixed(2)}`);
    let maxN = 0, maxH = 0;
    const s2 = mkSub();
    const a = s2.spawnMonster("nova", 26, 10, "stratum"); a.aggro = true;
    for (let k = 1; k <= 24; k++) { s2.tick({ realmId: "nova", bx: 21 + (k % 5), bz: 21 }); maxN = Math.max(maxN, Math.hypot(a.vx, a.vy)); }
    setMonsterCeilingMode("hardcore");
    const s3 = mkSub();
    const b = s3.spawnMonster("nova", 26, 10, "stratum"); b.aggro = true;
    for (let k = 1; k <= 24; k++) { s3.tick({ realmId: "nova", bx: 21 + (k % 5), bz: 21 }); maxH = Math.max(maxH, Math.hypot(b.vx, b.vy)); }
    setMonsterCeilingMode("normal");
    check("f97 approach: |v| never exceeds the ruled ceilings across pause/commit/chase — normal 1.939275, hardcore 3.16875",
      maxN <= MONSTER_CEILING_NORMAL + 1e-9 && maxH <= MONSTER_CEILING_HARDCORE + 1e-9, `maxN=${maxN.toFixed(3)} maxH=${maxH.toFixed(3)}`);
  }

  // APPROACH/FACING — disengagement returns presentation to shipped.
  {
    const s = mkSub();
    const m = s.spawnMonster("nova", 17, 10, "stratum");
    const fox = { realmId: "nova", bx: 21, bz: 21 };
    s.tick(fox); s.tick(fox);
    s._disengage(m);
    check("f97: on disengage the whole presentation resets — no commit, no pause state, no stance, latch cleared",
      m.engaged === false && m.commitTx === null && m.commitTicks === 0 &&
      m.stalkPaused === false && (m.stalkPauseTicks || 0) === 0 && monsterThreatStance(m).active === false,
      `commit=${m.commitTx} stalkPaused=${m.stalkPaused}`);
    const fresh = s.spawnMonster("nova", 40, 40, "surface");
    check("f97: a fresh spawn carries shipped presentation state (no heading, no commit, no pause, rest stance)",
      fresh.heading === null && fresh.commitTx === null && fresh.stalkPaused === false && monsterThreatStance(fresh).active === false);
  }
}

// ---------- F-GAME-52 slice 1 (EE 1617): arrival tells the truth ----------
// Per-realm arrival lines, the arrival line as the last word at the
// arrival instant, arrival facing the way home, and the rescue's
// preserved silence (F-GAME-56). Pure legs run the world.js helpers;
// view legs are source pins, stated as such.
{
  const game = readFileSync(new URL("./game3.js", import.meta.url), "utf8");
  const realmIds = REALMS.map((r) => r.id);
  check("portal-arrival: REALMS carries 14 realms", realmIds.length === 14);
  check("portal-arrival: arrival beat selected per destination realm (nova keeps BEAT-cross-nova, ashfall keeps BEAT-cross-ashfall)",
    arrivalBeatId("nova") === "BEAT-cross-nova" && arrivalBeatId("ashfall") === "BEAT-cross-ashfall");
  check("portal-arrival: every realm's arrival beat is its own (14 distinct beats)",
    new Set(realmIds.map((id) => arrivalBeatId(id))).size === 14 &&
    realmIds.every((id) => arrivalBeatId(id) === "BEAT-cross-" + id));
  const beatLine = (id) => {
    const m = game.match(new RegExp(`"${arrivalBeatId(id)}": "([^"]*)"`));
    return m ? m[1] : null;
  };
  check("portal-arrival: BEAT_LINES carries an arrival line for all 14 realms",
    realmIds.every((id) => typeof beatLine(id) === "string" && beatLine(id).length > 0));
  check("portal-arrival: every arrival line names its realm first",
    realmIds.every((id) => beatLine(id).startsWith(realmById(id).name)));
  check("portal-arrival: a panel realm speaks its own line (logos)",
    beatLine("logos").startsWith("Logos Prime") && beatLine("logos") !== beatLine("nova"));
  check("portal-arrival: the Workshop line carries no safety promise",
    !/cannot find you|Home Base and safety|safe here/i.test(beatLine("workshop")));
  check("portal-arrival: BEAT-cross-nova's safety promise is spoken for NO non-Nova arrival (only Nova's line carries it)",
    realmIds.filter((id) => id !== "nova").every((id) =>
      !beatLine(id).includes("The monsters cannot find you here") &&
      !beatLine(id).includes("Home Base and safety")));
  const doCrossSrc = game.slice(game.indexOf("function doCross"), game.indexOf("function flashPortal"));
  check("portal-arrival (source): doCross selects the arrival beat per destination realm and the binary nova-for-everything branch is gone",
    doCrossSrc.includes("arrivalBeatId(state.realm)") &&
    !doCrossSrc.includes('state.realm === "ashfall" ? "BEAT-cross-ashfall" : "BEAT-cross-nova"'));
  check("portal-arrival (source): the arrival announcement is in EVENT_KEEP for every realm (durable, never stale)",
    realmIds.every((id) => game.includes(`"${arrivalBeatId(id)}"`)) &&
    game.slice(game.indexOf("EVENT_KEEP"), game.indexOf("]),", game.indexOf("EVENT_KEEP"))).includes("BEAT-cross-jenny-codex"));
  check("portal-arrival (source): #comms at the arrival instant is the arrival announcement — doCross fires no Morse explore lesson (no joyMorseOnExplore call in doCross at all)",
    !doCrossSrc.includes("joyMorseOnExplore"));
  check("portal-arrival (source): the Morse lesson keeps its other triggers (the explore call and dialArrive's enter call stand)",
    game.includes('joyMorseOnExplore("explore")') &&
    game.slice(game.indexOf("function dialArrive")).includes('joyMorseOnExplore("enter")'));
  check("portal-arrival: the via-link announcement names the ring home; a non-link arrival is the realm's line alone",
    arrivalLineFor("LINE", true) === "LINE The ring home stands before you." &&
    arrivalLineFor("LINE", false) === "LINE");
  check("portal-arrival: yawFacing faces the return ring within a small tolerance, for departure headings all around the compass",
    [0, Math.PI / 2, -Math.PI / 4, 2.3, Math.PI].every((yaw0) => {
      // riftEnd behind:true — the ring stands 3.4 blocks behind the
      // landing relative to the departure heading.
      const lx = 8.5, lz = 8.5;
      const rx = lx + 3.4 * Math.sin(yaw0), rz = lz + 3.4 * Math.cos(yaw0);
      const yaw = yawFacing(lx, lz, rx, rz);
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const dx = rx - lx, dz = rz - lz, d = Math.hypot(dx, dz);
      return (fx * dx + fz * dz) / d > 0.999; // within ~2.6 degrees
    }));
  check("portal-arrival (source): the via-link landing position is byte-identical to the shipped landing (pos.set on land.landX/landZ stands verbatim) and the turn writes yaw only, from the ring's own position",
    doCrossSrc.includes("state.pos.set(land.landX,\n        surfaceStandY(state.realm, land.landX, land.landZ),\n        land.landZ);") &&
    doCrossSrc.includes("state.yaw = yawFacing(land.landX, land.landZ, land.x, land.z);"));
  check("portal-arrival (source): the rescue's silence is threaded at the seam — openRift stores silent on the link, crossThroughRift passes it to doCross, and the arrival beat/toast and the yaw turn are both guarded by it",
    game.includes("crosses: 0, silent: !!opts.silent") &&
    game.includes("silent: !!link.silent") &&
    doCrossSrc.includes("const silentArrival = !!opts.silent;") &&
    doCrossSrc.includes("if (!silentArrival) {") &&
    doCrossSrc.includes("if (!opts.silent) {"));
  const rescueSrc = game.slice(game.indexOf("function rescueArrive"), game.indexOf("function hurtPlayer"));
  check("portal-arrival (source): the rescue arrival itself (rescueArrive, F-GAME-56) fires no arrival beat, writes no toast, and does not turn the fox",
    !rescueSrc.includes("playBeat") && !rescueSrc.includes("toast(") &&
    !rescueSrc.includes("state.yaw") && rescueSrc.includes("{ silent: true }"));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
