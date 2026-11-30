// Nova Fox demo3 — view + input + game loop.
//
// Three.js renders a first-person voxel world GENERATED from subspace
// state (world.js). This file holds no world truth: terrain, features,
// gravity, monsters, and the quest all live in the Subspace; the view
// meshes what genChunk() derives, reports events back for inscription,
// and obeys the gravity the current scroll declares.
//
// The veil binds everything in-fiction: chart, rift, tune, page, the
// dark. The readout panel is demo instrumentation for Will, labelled
// as such — it may name machinery the fiction never mentions.

// ---------- the ship stamp: the version is an epoch ---------------------
// Nova Fox versions derive from the Exocortical Epoch they ship
// within (Will, 2026-11-26). The epoch: EE 1 opened at unix
// 1795327200 (2026-11-22 00:00 CST), each epoch runs 420 seconds,
// EE = floor((now − 1795327200) / 420) + 1. The token below is the
// ONE place the version lives in the source: at staging time its
// digits are rewritten to the then-current epoch, and the staged
// file is hashed after stamping. The stamp stands nowhere on
// screen — hovering the standing realm title speaks it, as hover
// text; on touch, a tap on the title toggles it.
const NF_SHIP_EE = "NF_SHIP_EE:1630";
const SHIP_EE = NF_SHIP_EE.split(":")[1];
document.title = `Nova Fox (EE${SHIP_EE})`; // A2-MOVE (Play 1, item 3): the titlebar carries the ship EE

// ---------- the Full boot progress (F-GAME-5) ---------------------------
// The Full build's own loading bar: #nf-progress is driven HERE, from
// the boot's real milestones — the module waking, the wasm core's
// init, the subspace's construction, the renderer's creation, the
// arrival neighborhood's chunk generation, and the first painted
// frame — never from the Lite narration prefetch (that driver needs
// NF_LITE, which this build does not define, so it never runs here
// and the bar once stayed hidden for the whole load). The fill is
// the boot's own state; BOOT_MIN_VISIBLE_MS is only a minimum-
// visibility hold on top of it — the Lite loader's
// LOADER_MIN_VISIBLE_MS discipline: a fast boot must not flash the
// bar past unnoticed. The element stands at z-index 60, above the
// opening menu (#splash, z-index 40), never hidden behind it.
const BOOT_MIN_VISIBLE_MS = 5000;
const bootProgress = {
  shownAt: 0,
  frac: 0,
  show(frac, note) {
    this.frac = Math.max(this.frac, frac);
    const wrap = document.getElementById("nf-progress");
    if (!wrap) return;
    if (!this.shownAt) this.shownAt = Date.now();
    wrap.hidden = false;
    const bar = document.getElementById("nf-progress-bar");
    if (bar) bar.style.width = Math.round(this.frac * 100) + "%";
    const noteEl = document.getElementById("nf-progress-note");
    if (noteEl) noteEl.textContent = note;
    window.__nfBootProgress = { frac: this.frac, note, shownAt: this.shownAt };
  },
  complete() {
    this.show(1, "the world is here");
    // The hold runs from completion, not from first show: the
    // boot's synchronous stretches (chunk generation above all)
    // block the main thread, so a hold measured from first show
    // can expire while the bar is still unpainted — time no poll
    // can see. From completion, the bar is guaranteed a full
    // BOOT_MIN_VISIBLE_MS of observable visibility before it
    // retires (total visibility is therefore always >= the hold).
    const waitMs = BOOT_MIN_VISIBLE_MS;
    setTimeout(() => {
      // If Joy's voice has taken the bar over (the Lite prefetch
      // drives the same element), it owns the retirement, not us.
      const noteEl = document.getElementById("nf-progress-note");
      if (noteEl && noteEl.textContent !== "the world is here") return;
      const wrap = document.getElementById("nf-progress");
      if (wrap) wrap.hidden = true;
    }, waitMs);
  },
};
bootProgress.show(0.05, "Nova Fox is waking\u2026");
{ const bpWrap = document.getElementById("nf-progress");
  if (bpWrap) bpWrap.addEventListener("click", () => { if (window.__splashDismiss) window.__splashDismiss(); }); }

// ---------- boot ------------------------------------------------------

const wasmBytes = Uint8Array.from(atob(NOVA_CORE_WASM_B64), (c) =>
  c.charCodeAt(0)
);
await kernels.init(wasmBytes);
bootProgress.show(0.2, "the core is awake\u2026");

const sub = new Subspace();
bootProgress.show(0.35, "the world is remembered\u2026");

const state = {
  realm: "nova",
  pos: new THREE.Vector3(8.5, 20, 8.5), // feet
  vel: new THREE.Vector3(),
  yaw: Math.PI * 0.75, // face the meadow, the Hall's hill beyond
  pitch: -0.05,
  onGround: false,
  gravDir: 1,
  hp: 20, maxHp: 20,
  invulnUntil: 0,
  notes: [], // note numbers collected toward a chord
  notesTimer: null,
  lastPortal: null, // EE 1339: the last portal-code crossing {code, kind}, if any
  pocketChord: null, // the tune of the pocket page we stand in, if any
  pocketScroll: null, // {sx, sy} of that pocket page
  lastScrollKey: "",
  movedTotal: 0,
  jumped: 0,
  notesPlayed: 0,
  flips: 0,
  invertFxT0: -1e9, // when the last real gravity inversion began (demo10)
  invertFxOn: false, // the degauss treatment is on screen right now
  guideStep: 0,
  guideDone: false,
  transit: null, // the rift crossing in progress, or null (EE 1034: a tunnel walk, in the world itself)
  // v3 state
  flying: false, // EE 1034 (item 5), re-ruled EE 1338: flight — gated by flightUnlocked (purchase unlocks flight)
  dialMag: 2, dialFreq: 0, // the gravity dial: Standard + Still until a reading says otherwise
  dialOpen: false, dialPattern: "", dialTapAt: 0, dialDownAt: 0, dialWalkMark: 0,
  weapon: null, // null = bare strike; "lance" = the Star Lance
  ownsSword: false, // EE 1023 (item 5): picked up, whether or not in hand
  ownsLance: false,
  charms: { swift: false, ward: false, bright: false },
  wardCharge: 0, // the Ward Charm's one turned blow
  // EE 1037 (item 4): the fight skills — the dash and the charged
  // strike. dashUntil/dashCdUntil are performance.now() stamps;
  // the charge lives between a strike press and its release.
  dashUntil: 0, dashCdUntil: 0, dashDirX: 0, dashDirZ: 0, dashQueued: false,
  // P-4 (tier 2): the gravity feint's stamps, and the shaping
  // strike's rate-limit counters (the gate itself is world.js's
  // shapeStrikeAllowed; the view keeps the counters).
  feintUntil: 0, feintCdUntil: 0, feintQueued: false, feintDirX: 0, feintDirZ: 0,
  shapeLastMs: 0, shapeWindowStart: 0, shapeWindowCount: 0,
  charging: false, chargeStart: 0, chargeReady: false, swingCharged: false,
  firstJumpDone: false, // invulnerable until the first jump lands (feedback #4)
  wispKills: 0,
  gestureUsed: false,
  introKind: null,
  introUntil: 0,
  warpT0: 0, // when the warp announcement last fired (demo18)
  realmSince: 0, // when the fox entered the realm it stands in (demo18)
  swingT: 1, // swing-arc animation clock (1 = idle)
  lastGuideBeat: null,
  introduced: new Set(JSON.parse((() => {
    try { return localStorage.getItem("nova-phox-introduced") || "[]"; }
    catch (e) { return "[]"; }
  })())),
  bobPhase: 0,
  dead: false,
  // v5 state
  brush: 0, // index into BRUSHES (world.js) — the chisel's size (feedback #4)
  matSel: 0, // P-2: the BLOCK id the place verb will set (0 = none chosen yet)
  scheme: "WASD", // control scheme (feedback #5); the other is AWEF
  lamp: false, // the fox's own light (feedback #12)
  workshopLights: false, // EE ~1396/1397: The Workshop's lights — a view property like the lamp, never a world fact; set at each Workshop entry from the OS preference, then owned by the Workshop-lights toggle
  viewportLook: null, // F-GAME-57/58: the viewport being looked through ({ vp, view }), while the look stands
  viewportCrossAt: 0, // F-GAME-57: the last viewport step-through (its cooldown keeps one crossing one crossing)
  foxVision: false, // Fox Vision: the Hall sense (Will, 2026-11-26)
  flute: null, // a shift-drag in progress (feedback #6)
  splash: true, // the logo panel is up (feedback #15)
  extras: false, // optional UI components shown (2026-11-26); off by default
  introOpen: false, // the Arrival screen's film is showing (feedback #14)
  guardianEncounter: false, // the Shadow has reached you; the strike hint stands (2026-11-26)
  exploreMoved0: 0, // movedTotal when the guide handed the game over
  jitShown: new Set(), // just-in-time guide steps already surfaced (#19)
};

// Spawn: Nova Prime, on the surface of the arrival column.
state.pos.set(ARRIVAL.nova.x + 0.5, heightAt("nova", ARRIVAL.nova.x, ARRIVAL.nova.z) + 1.01, ARRIVAL.nova.z + 0.5);
sub.armLoginGuard(cellOfBlock(Math.floor(state.pos.x)), cellOfBlock(Math.floor(state.pos.z))); // F-GAME-43: Arrival is a safe threshold at login — the guard holds the spawn's radius while the fox finds his feet
state.realmSince = performance.now(); // the spawn realm is "entered" now (demo18)
ensureNeighborhood(state.realm, 0, 0);
// The training wisp (feedback #2): a pale, harmless thing set in the
// spawn meadow for learning the strike on. It never hunts, never hurts.
state.wispId = sub.spawnMonster("nova", 9, 6, "wisp").id;

function playerScroll() {
  return {
    sx: scrollOfBlock(Math.floor(state.pos.x)),
    sy: scrollOfBlock(Math.floor(state.pos.z)),
  };
}
function ensureNeighborhood(realmId, sx, sy) {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) sub.getScroll(realmId, sx + dx, sy + dy, true);
}

// ---------- small helpers ----------------------------------------------

const $ = (id) => document.getElementById(id);
function toast(text, ms = 6500) {
  const el = $("comms");
  el.textContent = text;
  el.style.opacity = "1";
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.style.opacity = "0"; }, ms);
}
function realmName(id) {
  return realmById(id).name;
}

// ---------- audio (all synthesized; the world speaks) --------------------

const NOTE_SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17]; // semitones
const sfx = {
  ctx: null, master: null, windGain: null, stepAlt: false, muted: false,
  heldSuspend: false, // the unwatched-tab hold froze the clock (2026-11-26)
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = SETTINGS.master;
      this.master.connect(this.ctx.destination);
      // Ambient wind: looped noise through a low filter, barely there.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.2;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.value = 420;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.05;
      src.connect(filt).connect(this.windGain).connect(this.master);
      src.start();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.07; lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain).connect(this.windGain.gain);
      lfo.start();
    } catch (e) {
      this.ctx = null; // audio failed; the game goes on
    }
  },
  env(gain, t, peak, decay) {
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  },
  tone(freq, { type = "triangle", peak = 0.3, decay = 0.6, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + decay);
    this.env(g, t, peak, decay);
    osc.connect(g).connect(this.master);
    osc.start(t); osc.stop(t + decay + 0.05);
  },
  // The gravity dial's voice: the same oscillator, stacked as
  // harmonic partials (gdial.js tonePartials). No samples.
  partial(hz, { peak = 0.1, decay = 0.18, delay = 0 } = {}) {
    for (const p of tonePartials(hz)) {
      this.tone(p.hz, {
        type: p.n === 1 ? "sine" : "triangle",
        peak: peak * p.gain,
        decay: Math.max(0.05, decay * (1.05 - p.n * 0.12)),
        delay,
      });
    }
  },
  sidetone(el, freqIndex) {
    const hz = tapPitch(el, freqIndex);
    if (!hz) return;
    this.partial(hz, { peak: el === "-" ? 0.09 : 0.07, decay: el === "-" ? 0.32 : 0.12 });
  },
  confirm(symbol) {
    const chord = confirmChord(symbol);
    if (!chord) return;
    chord.forEach((n, i) => this.partial(n.hz, { peak: 0.08, decay: 0.55, delay: i * 0.03 }));
  },
  sos() {
    sosCadence().forEach((n, i) => this.partial(n.hz, { peak: 0.1, decay: n.hold + 0.35, delay: i * 0.26 }));
  },
  noise({ peak = 0.2, decay = 0.15, freq = 800, type = "bandpass", delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, (decay + 0.05) * this.ctx.sampleRate);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = peak;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  },
  pluck(noteIdx) {
    // The instrument: a plucked string, bright attack, long ring.
    const f = 196 * Math.pow(2, NOTE_SCALE[noteIdx] / 12);
    this.tone(f, { type: "triangle", peak: 0.5, decay: 0.9 });
    this.tone(f * 2, { type: "sine", peak: 0.18, decay: 0.45 });
  },
  humTone(freq, { peak = 0.06, decay = 0.5 } = {}) {
    // F-GAME-87: Joy's hum voice — sine-led, lowpassed, soft attack/release.
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(); osc.type = "sine"; osc.frequency.setValueAtTime(freq, t);
    const osc2 = this.ctx.createOscillator(); osc2.type = "triangle"; osc2.frequency.setValueAtTime(freq * 2, t);
    const filt = this.ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 900;
    const gn = this.ctx.createGain();
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(peak, t + 0.09);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const g2 = this.ctx.createGain(); g2.gain.value = 0.25;
    osc.connect(filt); osc2.connect(g2).connect(filt); filt.connect(gn).connect(this.master);
    osc.start(t); osc2.start(t); osc.stop(t + decay + 0.05); osc2.stop(t + decay + 0.05);
  },
  step() {
    this.stepAlt = !this.stepAlt;
    this.noise({ peak: 0.10, decay: 0.07, freq: this.stepAlt ? 500 : 380 });
  },
  jump() { this.tone(300, { type: "sine", peak: 0.15, decay: 0.18, slide: 160 }); },
  land() { this.noise({ peak: 0.16, decay: 0.1, freq: 220, type: "lowpass" }); },
  hurt() {
    this.tone(140, { type: "sawtooth", peak: 0.3, decay: 0.25, slide: -60 });
    this.noise({ peak: 0.22, decay: 0.18, freq: 300, type: "lowpass" });
  },
  strikeHit() { this.noise({ peak: 0.3, decay: 0.12, freq: 1400 }); },
  // A2-MONSTER (Play 1): "monsters should recoil and emit a hurt
  // noise when struck" — the recoil lives in subspace (recoilTicks);
  // this is its voice, from the same synthesized kit, per kind: a
  // glimmer yelps high, a husk crackles low (banked embers popping),
  // the Keeper groans deep, the wisp chirps pale. No assets.
  monsterHurt(kind) {
    if (!this.ctx || this.muted) return;
    this.stats.monsterHurts = (this.stats.monsterHurts || 0) + 1;
    if (kind === "flicker") {
      // THE FLICKER: a bright, quick chirp — home's cyan, sped up.
      this.tone(980, { type: "sine", peak: 0.18, decay: 0.14, slide: -320 });
      this.noise({ peak: 0.14, decay: 0.1, freq: 2400 });
    } else if (kind === "bracehold") {
      // THE BRACEHOLD: a low planted thud — stone settling, not a yelp.
      this.tone(74, { type: "sawtooth", peak: 0.24, decay: 0.26, slide: -18 });
      this.noise({ peak: 0.26, decay: 0.2, freq: 200, type: "lowpass" });
    } else if (kind === "stratum") {
      // THE STRATUM: a dry layered crack — band splitting from band.
      this.tone(118, { type: "sawtooth", peak: 0.2, decay: 0.22, slide: -42 });
      this.noise({ peak: 0.24, decay: 0.18, freq: 420, type: "lowpass" });
    } else if (kind === "thicket") {
      // THE THICKET: a dry rustle and snap — stems parting, a stem breaking.
      this.tone(170, { type: "sawtooth", peak: 0.18, decay: 0.18, slide: -70 });
      this.noise({ peak: 0.26, decay: 0.2, freq: 900, type: "highpass" });
    } else if (kind === "withe") {
      // THE WITHE: a soft strand-snap and sigh — a withe breaking, air through hanging strands.
      this.tone(150, { type: "sawtooth", peak: 0.16, decay: 0.2, slide: -55 });
      this.noise({ peak: 0.22, decay: 0.22, freq: 700, type: "highpass" });
    } else if (kind === "bloom") {
      // THE BLOOM: a soft petal tear and a sigh of scent — a bloom opening further as it breaks.
      this.tone(185, { type: "sawtooth", peak: 0.15, decay: 0.2, slide: -65 });
      this.noise({ peak: 0.2, decay: 0.22, freq: 1100, type: "highpass" });
    } else if (kind === "reach") {
      // THE REACH: a long low tearing rush — wind across dry grass, cut short as the crossing breaks.
      this.tone(160, { type: "sawtooth", peak: 0.17, decay: 0.2, slide: -80 });
      this.noise({ peak: 0.22, decay: 0.2, freq: 800, type: "highpass" });
    } else if (kind === "pale") {
      // THE PALE: a dry dust tear — grit and shale parting as the dusting breaks.
      this.tone(175, { type: "sawtooth", peak: 0.16, decay: 0.2, slide: -70 });
      this.noise({ peak: 0.2, decay: 0.2, freq: 950, type: "highpass" });
    } else if (kind === "pillar") {
      // THE PILLAR: a stone-flag crack — flag-brick parting as the post breaks.
      this.tone(158, { type: "sawtooth", peak: 0.17, decay: 0.2, slide: -75 });
      this.noise({ peak: 0.21, decay: 0.2, freq: 860, type: "highpass" });
    } else if (kind === "mesa") {
      // THE MESA: a thin sandstone cap cracking — a table of stone splitting along its step.
      this.tone(132, { type: "sawtooth", peak: 0.18, decay: 0.2, slide: -48 });
      this.noise({ peak: 0.22, decay: 0.2, freq: 560, type: "highpass" });
    } else if (kind === "moss") {
      // THE MOSS: a soft mat-tear — damp moss parting as the mat breaks.
      this.tone(122, { type: "sawtooth", peak: 0.18, decay: 0.2, slide: -48 });
      this.noise({ peak: 0.22, decay: 0.2, freq: 640, type: "highpass" });
    } else if (kind === "undercut") {
      // THE UNDERCUT: a low wet scrape — the cut answering back.
      this.tone(140, { type: "sawtooth", peak: 0.2, decay: 0.2, slide: -60 });
      this.noise({ peak: 0.22, decay: 0.16, freq: 500, type: "lowpass" });
    } else if (kind === "husk") {
      this.noise({ peak: 0.3, decay: 0.2, freq: 260, type: "lowpass" });
      this.tone(92, { type: "sawtooth", peak: 0.2, decay: 0.22, slide: -34 });
    } else if (kind === "guardian") {
      this.tone(68, { type: "sawtooth", peak: 0.3, decay: 0.4, slide: -22 });
      this.noise({ peak: 0.22, decay: 0.3, freq: 180, type: "lowpass" });
    } else if (kind === "wisp") {
      this.tone(880, { type: "sine", peak: 0.14, decay: 0.16, slide: -180 });
    } else {
      this.tone(620, { type: "square", peak: 0.2, decay: 0.18, slide: -280 });
      this.noise({ peak: 0.2, decay: 0.12, freq: 1800 });
    }
  },
  monsterMorph(kind) {
    // The morph sounds: a rising strain, kind-low for the husk.
    this.tone(kind === "husk" ? 110 : kind === "bracehold" ? 82 : kind === "undercut" ? 96 : kind === "stratum" ? 104 : kind === "thicket" ? 112 : kind === "pillar" ? 118 : kind === "mesa" ? 136 : kind === "moss" ? 124 : kind === "withe" ? 128 : kind === "bloom" ? 144 : kind === "pale" ? 148 : kind === "reach" ? 152 : kind === "flicker" ? 330 : 220, { type: "sawtooth", peak: 0.16, decay: 0.5, slide: 160 });
    this.noise({ peak: 0.14, decay: 0.4, freq: kind === "husk" ? 300 : kind === "bracehold" ? 220 : kind === "undercut" ? 350 : kind === "stratum" ? 380 : kind === "thicket" ? 460 : kind === "pillar" ? 490 : kind === "mesa" ? 550 : kind === "moss" ? 440 : kind === "withe" ? 520 : kind === "bloom" ? 580 : kind === "pale" ? 610 : kind === "reach" ? 640 : kind === "flicker" ? 1400 : 900, type: "lowpass" });
  },
  whistlerWhistle() {
    // THE WHISTLER (F-GAME-90 slice 1, EE 1589): four notes of a
    // familiar-feeling tune in tempo, the fifth a quarter-tone flat,
    // then one beat of silence too long. Synthesized from this same
    // kit — no asset. The peak is whistleGainAt(distance): a
    // constant, NOT the distance falloff other sounds use — the
    // whistle stays present however far away he is.
    if (!this.ctx || this.muted) return;
    this.stats.whistles = (this.stats.whistles || 0) + 1;
    for (let i = 0; i < WHISTLE_SEMITONES.length; i++) {
      const delay = i * (WHISTLE_NOTE_MS / 1000);
      this.tone(whistleNoteHz(i), { type: "sine", peak: whistleGainAt(0), decay: 0.34, delay });
      this.tone(whistleNoteHz(i) * 2, { type: "sine", peak: whistleGainAt(0) * 0.3, decay: 0.2, delay });
    }
  },
  strikeKill() {
    this.tone(520, { type: "square", peak: 0.22, decay: 0.5, slide: -380 });
    this.noise({ peak: 0.2, decay: 0.3, freq: 700 });
  },
  windsOfChange() {
    // (Winds of Change) — the stage direction in BEAT-guardian-kill's
    // script line, ruled by Will (EE 1100): an ATMOSPHERE cue, never
    // spoken text. When the Shadow falls, the moment itself carries
    // it: a gust through the hall and a divine swell under Joy's
    // line. Sound design, synthesized from this same kit — no asset,
    // no voice, and the parenthetical is never fed to any speech.
    if (!this.ctx || this.muted) return;
    this.stats.winds++;
    const t = this.ctx.currentTime;
    // The gust: brown noise (the ambient wind's integrator) given an
    // arc, breathing through a band that opens and closes.
    const dur = 5.5;
    const len = Math.floor(dur * this.ctx.sampleRate);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      const arc = Math.sin(Math.PI * (i / len));
      d[i] = last * 3.2 * arc * arc;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(320, t);
    f.frequency.linearRampToValueAtTime(880, t + dur * 0.45);
    f.frequency.linearRampToValueAtTime(300, t + dur);
    const g = this.ctx.createGain();
    g.gain.value = 0.5;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    // The swell: the instrument's root chord blooming — root, third,
    // fifth, octave, ninth — sines arriving in turn, ringing long,
    // quiet under the voice.
    [0, 4, 7, 12, 14].forEach((st, i) => {
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = "sine";
      o.frequency.value = 196 * Math.pow(2, st / 12);
      const t0 = t + 0.25 + i * 0.16;
      og.gain.setValueAtTime(0, t0);
      og.gain.linearRampToValueAtTime(0.11, t0 + 1.1);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 5.2);
      o.connect(og).connect(this.master);
      o.start(t0); o.stop(t0 + 5.4);
    });
  },
  flip() {
    this.tone(180, { type: "sine", peak: 0.25, decay: 0.5, slide: 240 });
    this.tone(270, { type: "sine", peak: 0.15, decay: 0.5, slide: 360, delay: 0.06 });
  },
  degauss() {
    // The CRT's thunk-buzz (demo10): a low thunk as the coil
    // fires, then its hum — a sagging buzz at twice-mains that
    // rings down as the field settles. Synthesized from the same
    // tone/noise kit as every sound here; no asset, no download.
    this.tone(64, { type: "sine", peak: 0.5, decay: 0.28, slide: -22 });
    this.noise({ peak: 0.25, decay: 0.2, freq: 240, type: "lowpass" });
    this.tone(118, { type: "sawtooth", peak: 0.16, decay: 1.5, slide: -30, delay: 0.03 });
    this.tone(236, { type: "sawtooth", peak: 0.07, decay: 1.1, slide: -55, delay: 0.03 });
    this.tone(59, { type: "square", peak: 0.1, decay: 0.9, slide: -12, delay: 0.03 });
  },
  portal() {
    [0, 4, 7, 11].forEach((st, i) =>
      this.tone(220 * Math.pow(2, st / 12), { peak: 0.22, decay: 0.8, delay: i * 0.07 }));
    this.noise({ peak: 0.12, decay: 0.7, freq: 1200, type: "highpass" });
  },
  whirrNodes: null,
  whirr(on) {
    // Play 1 (Attempt 2, ported by A2-CARVE): a standing portal
    // WHIRRS while the fox is near it (and all through a transit)
    // — two detuned sines at the edge of hearing, the battleDrone
    // idiom. No spin, just sound.
    if (!this.ctx) return;
    if (on && !this.whirrNodes) {
      try {
        const gn = this.ctx.createGain(); gn.gain.value = 0;
        gn.gain.linearRampToValueAtTime(0.035, this.ctx.currentTime + 0.6);
        const o1 = this.ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 82;
        const o2 = this.ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 164.5;
        o1.connect(gn); o2.connect(gn); gn.connect(this.master);
        o1.start(); o2.start();
        this.whirrNodes = { g: gn, o1, o2 };
      } catch (e) { /* no whirr; the portal still pulses */ }
    } else if (!on && this.whirrNodes) {
      const wn = this.whirrNodes; this.whirrNodes = null;
      try {
        wn.g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.35);
        wn.o1.stop(this.ctx.currentTime + 0.45); wn.o2.stop(this.ctx.currentTime + 0.45);
      } catch (e) { /* already silent */ }
    }
  },
  chime() {
    [0, 4, 7, 12].forEach((st, i) =>
      this.tone(523 * Math.pow(2, st / 12), { type: "sine", peak: 0.25, decay: 0.9, delay: i * 0.09 }));
  },
  powerup() {
    // EE 995 (item 10): a found powerup gets its own sound — a
    // rising major climb with a shimmer over it, distinct from
    // the quest chime and the warp boom.
    [0, 4, 7, 12, 16].forEach((st, i) =>
      this.tone(392 * Math.pow(2, st / 12), { type: "sine", peak: 0.24, decay: 0.7, delay: i * 0.06 }));
    this.noise({ peak: 0.07, decay: 0.5, freq: 2600, type: "highpass", delay: 0.04 });
  },
  // v5 (feedback #13): little chip tunes — square-wave melodies on
  // the instrument's own eleven notes, for the moments that earn
  // one (a pickup's two-note lift, the day's tune played back as a
  // melody when its page is claimed, the quest's fanfare). Music
  // only: the old no-sound-effects note stands for everything else.
  stats: { melodies: 0, contactNoises: 0, battleIns: 0, battleOuts: 0, winds: 0 },
  melody(notes, { gap = 150 } = {}) {
    if (!this.ctx || this.muted) return;
    this.stats.melodies++;
    notes.forEach((n, i) => {
      const f = 196 * Math.pow(2, NOTE_SCALE[(n - 1) % 11] / 12);
      this.tone(f, { type: "square", peak: 0.15, decay: 0.32, delay: (i * gap) / 1000 });
      this.tone(f * 2, { type: "square", peak: 0.05, decay: 0.18, delay: (i * gap) / 1000 });
    });
  },
  // v5 (feedback #24): the contact cue that replaced the retired
  // spoken line — a short, low burst of noise when a hit lands.
  // Not a voice, not a word: just the sound of being reached.
  contactNoise() {
    if (!this.ctx || this.muted) return;
    this.stats.contactNoises++;
    this.noise({ peak: 0.34, decay: 0.22, freq: 240, type: "lowpass" });
    this.noise({ peak: 0.16, decay: 0.1, freq: 900 });
  },
  // EE 1034 (item 3): the battle cues — quiet, from this same
  // kit. In: two low tones, close together. Out: one soft
  // falling tone. Underneath, while combat lasts: two detuned
  // sines at the edge of hearing.
  slam() {
    // EE 1037 (item 3): the Shadow's fall — weight, not volume: a
    // low sine dropping, and the room's noise under it.
    this.noise({ peak: 0.3, decay: 0.28, freq: 220 });
    this.tone(52, { type: "sine", peak: 0.22, decay: 0.34, slide: -14 });
  },
  battleIn() {
    if (!this.ctx || this.muted) return;
    this.stats.battleIns++;
    this.tone(98, { type: "sine", peak: 0.12, decay: 0.5 });
    this.tone(147, { type: "sine", peak: 0.08, decay: 0.6, delay: 0.09 });
  },
  battleOut() {
    if (!this.ctx || this.muted) return;
    this.stats.battleOuts++;
    this.tone(147, { type: "sine", peak: 0.07, decay: 0.5, slide: -49 });
  },
  droneNodes: null,
  battleDrone(on) {
    if (!this.ctx) return;
    if (on && !this.droneNodes) {
      try {
        const g = this.ctx.createGain();
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 0.8);
        const o1 = this.ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 55;
        const o2 = this.ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 55.4;
        o1.connect(g); o2.connect(g); g.connect(this.master);
        o1.start(); o2.start();
        this.droneNodes = { g, o1, o2 };
      } catch (e) { /* no drone; the edge cues still speak */ }
    } else if (!on && this.droneNodes) {
      const dn = this.droneNodes; this.droneNodes = null;
      try {
        dn.g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
        dn.o1.stop(this.ctx.currentTime + 0.5); dn.o2.stop(this.ctx.currentTime + 0.5);
      } catch (e) { /* already silent */ }
    }
  },
  coinChime() {
    // EE 1034 (item 4): a whole credit landing — one soft high
    // tone, deliberately quieter than any fanfare.
    this.tone(880, { type: "sine", peak: 0.09, decay: 0.5 });
    this.tone(1318, { type: "sine", peak: 0.05, decay: 0.6, delay: 0.07 });
  },
};

// ---------- music (MW-1/MW-2: the realm loops ride one bus) ---------------
// The wiring design of record is MUSIC-WIRING-DESIGN.md (EE 1323)
// §1-§3. MW-2 delivers the engine: the bus, the duck, the state
// machine skeleton (BASE/TRANSIT/FIGHT, priority FIGHT > TRANSIT >
// BASE), realm crossfades, and the musicState() probe surface. The
// rift-shift motif synth is MW-3; the fight/transit edge executors
// (bar-line swap, transit hooks) are MW-4 — the transitions below
// are the skeleton those executors will refine, not the contract.
// The pure music core lives in music.js (Modularization Step 1, EE 1624); the engine below consumes it.

const music = {
  bus: null, duck: null, slots: {},
  buffers: new Map(), failed: new Set(), loading: new Map(),
  curState: "BASE", curTrackId: null, curRealm: null, baseRealm: null,
  basePending: null, transitFromRealm: null, duckDb: 0, preloaded: false,
  motifInfo: null, motifGain: null, baseStartedAt: null, baseTempoBpm: 0,
  // MW-4 port: per-slot voice start records (the MW-3 barGrid
  // machinery, extended from BASE to TRANSIT/FIGHT so their bar
  // grids exist too) + the pending whole-bar swap.
  slotStartedAt: { BASE: null, TRANSIT: null, FIGHT: null },
  slotTempoBpm: { BASE: 0, TRANSIT: 0, FIGHT: 0 },
  audibleState: "BASE", pendingSwap: null,
  manifest() {
    return (typeof MUSIC_MANIFEST !== "undefined") ? MUSIC_MANIFEST : null;
  },
  // The chain (§1.1): per-state gains -> musicBus -> duckGain ->
  // sfx.master. Built lazily on the first tick that finds sfx.ctx —
  // music shares sfx's context and its first-gesture unlock path and
  // never creates an AudioContext of its own.
  ensure() {
    if (this.bus) return true;
    if (!sfx.ctx || !sfx.master) return false;
    const ctx = sfx.ctx;
    this.duck = ctx.createGain(); this.duck.gain.value = 1;
    this.bus = ctx.createGain();
    this.bus.gain.value = musicBusGainFor(SETTINGS.music);
    this.bus.connect(this.duck); this.duck.connect(sfx.master);
    for (const s of ["BASE", "TRANSIT", "FIGHT"]) {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(this.bus);
      this.slots[s] = { gain: g, voices: [], file: null };
    }
    // MW-3 port addition: the motif layer's destination — a gain
    // node feeding the BASE slot's gain (the loop's equivalent of
    // the chat engine's slotGain.BASE); the motif synth connects
    // into it via motifDest().
    this.motifGain = ctx.createGain(); this.motifGain.gain.value = 1;
    this.motifGain.connect(this.slots.BASE.gain);
    return true;
  },
  applyVolume() {
    if (!this.bus || !sfx.ctx) return;
    this.bus.gain.setTargetAtTime(musicBusGainFor(SETTINGS.music),
      sfx.ctx.currentTime, 0.03);
  },
  // §1.4 lazy loading: fetch + decode once per file; a failure is
  // logged once and leaves the realm silent under the wind — music
  // is an enhancement layer and never blocks or retries louder.
  loadFile(file) {
    if (this.buffers.has(file)) return Promise.resolve(this.buffers.get(file));
    if (this.failed.has(file)) return Promise.resolve(null);
    if (this.loading.has(file)) return this.loading.get(file);
    const man = this.manifest();
    if (!man || !man.base) return Promise.resolve(null);
    const p = fetch(man.base + file).then((r) => {
      if (!r.ok) throw new Error("http " + r.status);
      return r.arrayBuffer();
    }).then((buf) => sfx.ctx.decodeAudioData(buf)).then((audio) => {
      this.buffers.set(file, audio); this.loading.delete(file);
      return audio;
    }).catch((e) => {
      this.failed.add(file); this.loading.delete(file);
      console.warn("music: loop unavailable (" + file + "): " + e.message);
      return null;
    });
    this.loading.set(file, p);
    return p;
  },
  curve(n, fn) {
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = fn(n === 1 ? 0 : i / (n - 1));
    return a;
  },
  // Equal-power crossfade of a slot's voices to a new loop buffer
  // (or to silence when buf is null), over fadeS seconds (§1.2).
  crossfade(slot, file, buf, fadeS) {
    const ctx = sfx.ctx, t = ctx.currentTime;
    for (const v of slot.voices) {
      try {
        const peak = Math.max(0.0001, v.g.gain.value || 1);
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setValueCurveAtTime(
          this.curve(24, (x) => Math.cos(x * Math.PI / 2) * peak), t, fadeS);
        v.src.stop(t + fadeS + 0.15);
      } catch (e) { /* a voice already ended */ }
    }
    slot.voices = [];
    slot.file = file;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(slot.gain);
      g.gain.setValueCurveAtTime(
        this.curve(24, (x) => Math.sin(x * Math.PI / 2)), t, fadeS);
      src.start(t);
      slot.voices.push({ src, g });
    }
    // MW-3 port addition: barGrid() needs the BASE voice's start
    // time and tempo; the loop engine recorded neither before.
    if (slot === this.slots.BASE) {
      if (buf) {
        this.baseStartedAt = t;
        this.baseTempoBpm = this.tempoForFile(file);
      } else { this.baseStartedAt = null; this.baseTempoBpm = 0; }
    }
    // MW-4 port: the same start-time recording for every slot, so
    // TRANSIT/FIGHT grids exist for the swap executor (gridForSlot).
    for (const nm of ["BASE", "TRANSIT", "FIGHT"]) {
      if (this.slots[nm] === slot) {
        if (buf) {
          this.slotStartedAt[nm] = t;
          this.slotTempoBpm[nm] = this.tempoForFile(file);
        } else { this.slotStartedAt[nm] = null; this.slotTempoBpm[nm] = 0; }
      }
    }
  },
  setSlotLevel(name, level, fadeS) {
    const slot = this.slots[name];
    if (!slot || !sfx.ctx) return;
    slot.gain.gain.setTargetAtTime(level, sfx.ctx.currentTime,
      Math.max(0.01, fadeS / 3));
  },
  playSlot(name, file, fadeS) {
    this.setSlotLevel(name, 1, fadeS);
    const slot = this.slots[name];
    if (slot.file === file && slot.voices.length) {
      this.curTrackId = musicStem(file); return;
    }
    if (this.buffers.has(file)) {
      this.crossfade(slot, file, this.buffers.get(file), fadeS);
      this.curTrackId = musicStem(file); return;
    }
    this.loadFile(file).then((buf) => {
      if (this.curState !== name) return; // the moment has moved on
      this.crossfade(slot, file, buf, fadeS);
      this.curTrackId = buf ? musicStem(file) : null;
    });
  },
  // BASE for a realm (§1.2/§1.4): Trust Fall is silence under the
  // wind (D-2); an unloaded loop sustains the outgoing loop at
  // -6 dB until the fetch lands, then the crossfade runs (D-6).
  playBase(realm, fadeS = MUSIC_XFADE_S) {
    this.baseRealm = realm;
    this.setSlotLevel("BASE", 1, fadeS);
    const slot = this.slots.BASE;
    const file = musicTrackForRealm(realm);
    if (!file) {
      this.basePending = null;
      this.crossfade(slot, null, null, fadeS);
      this.curTrackId = null; return;
    }
    if (slot.file === file && slot.voices.length) {
      this.curTrackId = musicStem(file); return;
    }
    if (this.buffers.has(file)) {
      this.basePending = null;
      this.crossfade(slot, file, this.buffers.get(file), fadeS);
      this.curTrackId = musicStem(file); return;
    }
    this.basePending = realm;
    if (slot.voices.length) {
      this.setSlotLevel("BASE", musicDbToGain(MUSIC_SUSTAIN_DB), 0.3);
    }
    this.loadFile(file).then((buf) => {
      if (this.basePending !== realm || this.curState !== "BASE") return;
      this.basePending = null;
      this.setSlotLevel("BASE", 1, 0.3);
      this.crossfade(slot, file, buf, MUSIC_XFADE_S);
      this.curTrackId = buf ? musicStem(file) : null;
    });
  },
  // MW-4 port (§3): the whole-bar swap executor, inside the loop's
  // poll-driven transition(). curState is the resolved state (set
  // at once — the probe and motif suppression read it); audibleState
  // is what is actually sounding. A transition involving FIGHT in
  // either direction defers to the outgoing (audible) state's next
  // bar line: the incoming track enters on its bar 1 and the
  // crossfade lasts one fight bar (4 beats at 92 BPM = 2.61 s). At
  // the bar line _executeSwap recomputes the wanted state from the
  // live battleOn / state.transit, so a FIGHT exit lands on TRANSIT
  // or BASE as matters then stand, never on a remembered target.
  // Non-FIGHT transitions keep the loop's plain fades (1.2 s
  // transit entry/abort, 2.5 s arrival-to-new-realm, in
  // transition() below). _cancelSwap is the executor's internal /
  // test surface: a swap reversed before its bar line is
  // cancelled, never executed.
  fightBarSeconds() {
    const bpm = this.tempoForFile(MUSIC_FIGHT_FILE) || 92;
    return (4 * 60) / bpm;
  },
  gridForSlot(name) {
    const started = this.slotStartedAt[name];
    const tempo = this.slotTempoBpm[name];
    if (started === null || started === undefined || !tempo || !sfx.ctx) return null;
    const now = sfx.ctx.currentTime;
    const b = musicBarPhase(tempo, now - started);
    return {
      state: name, trackId: this.slots[name] ? musicStem(this.slots[name].file) : null,
      tempoBpm: tempo, barSeconds: b.barSeconds, barIndex: b.barIndex,
      phaseS: b.phaseS, nextBarInS: b.nextBarInS, nextBarAt: now + b.nextBarInS,
      startedAt: started,
    };
  },
  planBarSwap(grid, fadeS, nowS) {
    if (!grid) return { executeAt: nowS, delayS: 0, fadeS };
    return { executeAt: grid.nextBarAt, delayS: Math.max(0, grid.nextBarAt - nowS), fadeS };
  },
  _cancelSwap() {
    this.pendingSwap = null;
  },
  _executeSwap() {
    const pend = this.pendingSwap;
    if (!pend) return;
    this.pendingSwap = null;
    const want = musicResolveState(battleOn, !!state.transit);
    this.curState = want;
    if (want === this.audibleState) return;
    this._doAudible(want, pend.fadeS);
  },
  _doAudible(want, fade) {
    const prev = this.audibleState;
    this.audibleState = want;
    if (prev !== want) this.setSlotLevel(prev, 0, fade);
    if (want === "BASE") this.playBase(state.realm, fade);
    else if (want === "TRANSIT") {
      this.transitFromRealm = state.realm;
      this.playSlot("TRANSIT", MUSIC_TRANSIT_FILE, fade);
    } else if (want === "FIGHT") {
      this.playSlot("FIGHT", MUSIC_FIGHT_FILE, fade);
    }
  },
  transition(want) {
    const prev = this.curState;
    this.curState = want;
    if (this.pendingSwap) {
      if (want === this.pendingSwap.toState) return;
      this._cancelSwap();
      if (want === this.audibleState) return;
    }
    if (want === this.audibleState) return;
    let fade = MUSIC_TRANSIT_XFADE_S;
    if (prev === "TRANSIT" && want === "BASE" &&
        this.transitFromRealm !== state.realm) {
      fade = MUSIC_XFADE_S; // §2.5: arrival exits by the realm crossfade
    }
    if (want !== "FIGHT" && this.audibleState !== "FIGHT") {
      this._doAudible(want, fade);
      return;
    }
    const grid = this.gridForSlot(this.audibleState);
    const plan = this.planBarSwap(grid, this.fightBarSeconds(),
      sfx.ctx ? sfx.ctx.currentTime : 0);
    if (plan.delayS <= 0) { this._doAudible(want, plan.fadeS); return; }
    this.pendingSwap = {
      fromState: this.audibleState, toState: want,
      executeAt: plan.executeAt, fadeS: plan.fadeS, delayS: plan.delayS,
    };
  },
  // Per frame (from animate, beside battleStep): realm tracking,
  // the state machine, and the narration duck (§1.3 — the duck is a
  // gain stage over the whole bus, bound to the narration surface
  // as it stands: speakingId set, or the queue non-empty).
  tick() {
    if (!this.ensure()) return;
    if (!this.preloaded) {
      this.preloaded = true;
      const first = [musicTrackForRealm(state.realm),
        MUSIC_FIGHT_FILE, MUSIC_TRANSIT_FILE];
      for (const f of first) if (f) this.loadFile(f); // §1.4 preload set
    }
    if (state.realm !== this.curRealm) {
      this.curRealm = state.realm;
      if (this.curState === "BASE" && !this.pendingSwap) this.playBase(state.realm);
      else this.baseRealm = state.realm;
    }
    const want = musicResolveState(battleOn, !!state.transit);
    if (want !== this.curState) this.transition(want);
    else if (this.pendingSwap && sfx.ctx &&
        sfx.ctx.currentTime >= this.pendingSwap.executeAt) this._executeSwap();
    const active = (typeof narration !== "undefined") && !!narration &&
      (!!narration.speakingId ||
        (narration.queue && narration.queue.length > 0));
    const targetDb = musicDuckDbFor(active);
    if (targetDb !== this.duckDb) {
      this.duckDb = targetDb;
      const tc = (targetDb < 0 ? MUSIC_DUCK_ATTACK_S : MUSIC_DUCK_RELEASE_S) / 3;
      this.duck.gain.setTargetAtTime(musicDbToGain(targetDb),
        sfx.ctx.currentTime, Math.max(0.01, tc));
    }
  },
  // MW-3 port additions (named in the port MR entry): the tempo
  // lookup over MUSIC_MANIFEST, the BASE bar grid, the motif
  // destination node, and motif info storage.
  tempoForFile(file) {
    const man = this.manifest();
    if (!man || !man.tracks) return 0;
    const e = man.tracks.find((x) => x.file === file);
    return e ? (e.tempoBpm || 0) : 0;
  },
  barGrid() {
    if (this.curState !== "BASE" || this.baseStartedAt === null ||
        !this.baseTempoBpm || !sfx.ctx) return null;
    const now = sfx.ctx.currentTime;
    const b = musicBarPhase(this.baseTempoBpm, now - this.baseStartedAt);
    return {
      state: "BASE", trackId: this.curTrackId, tempoBpm: this.baseTempoBpm,
      barSeconds: b.barSeconds, barIndex: b.barIndex, phaseS: b.phaseS,
      nextBarInS: b.nextBarInS, nextBarAt: now + b.nextBarInS,
      startedAt: this.baseStartedAt,
    };
  },
  motifDest() {
    if (!this.motifGain) this.ensure();
    return this.motifGain;
  },
  setMotif(info) {
    this.motifInfo = info || null;
  },
  // The probe surface (§1.1): every music claim a fixture may make
  // must be statable here. motif reports setMotif's info (MW-3).
  state() {
    return {
      state: this.curState, trackId: this.curTrackId,
      busGain: Math.round(musicBusGainFor(SETTINGS.music) * 10000) / 10000,
      duckDb: this.duckDb, motif: this.motifInfo,
      pendingSwap: this.pendingSwap ? {
        fromState: this.pendingSwap.fromState, toState: this.pendingSwap.toState,
        executeAt: this.pendingSwap.executeAt, fadeS: this.pendingSwap.fadeS,
      } : null,
    };
  },
};
function musicState() { return music.state(); }

// ================= MUSIC SHIFT (MW-3, EE 1327; ported onto the
// loop's canonical 969e9c3 engine, EE 1329+) =================
// The rift shift (MUSIC-WIRING-DESIGN §2, reading (a) CHOSEN;
// §3 priority): while a rift link stands, the DESTINATION realm's
// counted-prime motif sounds inside the host realm's loop,
// synthesized LIVE from live derived data — never from a table
// of precomputed motifs. Source data, read at establishment:
//   rootPc  — paletteFor(destRealm).accent hue by the music
//     design's derivation rule 1: round(hueDeg/30) mod 12, and
//     achromatic (HSL saturation < 0.2) -> C (pc 0). (Live:
//     Nova's derived accent #111111 is achromatic -> C; Ashfall
//     #AAAA11 has hue 60 -> D, pc 2.)
//   pattern — the destination's counted-prime cell (2-3-5-7
//     attacks per bar of a 4-bar group, derivation rule 4),
//     thinned by REALM_GEN[destRealm].density under that rule:
//     scale = min(1, 0.35 + 32.5*density), per-bar attacks =
//     max(1, ceil(cell*scale)) — denser realms keep more of the
//     cell, the sparsest still sound the cell's shape.
// Voicing (D-5): the fifth stack (root, +7, +14 semitones), one
// octave above the base loops' spine register (root at MIDI
// 60+pc), triangle voices in the sfx kit's idiom (sfx.env's
// attack/decay shape), feeding music.motifDest() — the gain
// node MW-2 connected into the BASE slot chain. Attacks
// schedule on the HOST track's bar grid (music.barGrid()): only
// pitches and pattern are foreign; the host's pulse never
// changes. The shift therefore works toward Trust Fall too —
// it has no loop, but paletteFor(trust) still derives, and the
// host side is wherever the fox stands.
// Level: steady-state -15 dB re the music bus (band [-18,-12]),
// reported live through music.setMotif, ramps included.
// Lifecycle (bound to the LINK, not the dial gesture):
//   openRift landing (link established) -> onset ramp begins,
//     linear-in-dB over 4 s from the silence floor to nominal.
//   closeRift (ANY cause: leash fold, replacement, the carried
//     fox's departure) -> ramp out over 1.5 s to the floor
//     (<= -40 dB from ~0.83 s in, silent at 1.5 s).
//   Retarget (openRift folds the old link first): old motif out
//     in 0.75 s, 0.25 s of plain base, new motif in on the
//     standard 4 s ramp. SINGLE-MOTIF INVARIANT: one active
//     layer slot + one outgoing slot; the probe publishes at
//     most one of them, so two motif roots never read non-null
//     at any sample.
// BASE-only (§3): the motif never sounds over TRANSIT or
// FIGHT. Suppression is polled from the engine's live state
// (music.curState, the loop engine's applied state) on the
// motif tick, plus the game's
// own transit flag: while suppressed the layer is silenced at
// once and musicState().motif reads null. A link established
// mid-fight/mid-transit starts no motif; if the link still
// stands when BASE resumes, the motif ramps in fresh (4 s)
// from that moment. At beginTransit the motif folds and does
// not ride the traversal track; on arrival (crossThroughRift)
// it does NOT resume as a guest — the destination's loop is
// the base — and it stays folded for that link until a new
// link is established. An aborted transit (endTransit with
// the crossing unmade) clears the transit hold, so the still-
// standing link's motif ramps in fresh on return to BASE.
const motif = {
  NOMINAL_DB: -15,
  SILENCE_DB: -60,
  RAMP_IN_S: 4,
  RAMP_OUT_S: 1.5,
  RETARGET_OUT_S: 0.75,
  RETARGET_GAP_S: 0.25,
  STACK: [0, 7, 14],
  CELL: [2, 3, 5, 7],
  linkId: null,
  linkDest: null,
  active: null,
  outgoing: null,
  transitHold: false,
  arrivalHold: false,
  heldBySuppression: false,
  retargetPending: false,
  gapUntilS: 0,
  gainNode: null,
  outGainNode: null,
  timer: 0,
  scheduled: {},
  nowS() {
    return sfx.ctx ? sfx.ctx.currentTime : performance.now() / 1000;
  },
  hueSatOf(hex) {
    const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d === 0) return { hue: 0, sat: 0 };
    const l = (mx + mn) / 2;
    const sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    let hue;
    if (mx === r) hue = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (mx === g) hue = ((b - r) / d + 2) * 60;
    else hue = ((r - g) / d + 4) * 60;
    return { hue, sat };
  },
  rootPcFromAccent(accentHex) {
    const hs = this.hueSatOf(accentHex);
    if (hs.sat < 0.2) return 0;
    return Math.round(hs.hue / 30) % 12;
  },
  rootPcFor(realmId) {
    return this.rootPcFromAccent(paletteFor(realmId).accent);
  },
  densityScale(density) {
    return Math.min(1, 0.35 + 32.5 * Math.max(0, density || 0));
  },
  patternFromDensity(density) {
    const s = this.densityScale(density);
    return this.CELL.map((n) => Math.max(1, Math.ceil(n * s)));
  },
  patternFor(realmId) {
    return this.patternFromDensity(realmGenParams(realmId).density);
  },
  freqFor(pc, semi) {
    return 440 * Math.pow(2, (60 + pc + semi - 69) / 12);
  },
  dbToLin(db) {
    return Math.pow(10, db / 20);
  },
  gainDbAt(ramp, now) {
    if (!ramp) return this.SILENCE_DB;
    const t = now - ramp.startS - (ramp.delayS || 0);
    if (t <= 0) return ramp.fromDb;
    if (ramp.durS <= 0 || t >= ramp.durS) return ramp.toDb;
    return ramp.fromDb + (ramp.toDb - ramp.fromDb) * (t / ramp.durS);
  },
  suppressed() {
    return this.transitHold || music.curState !== "BASE";
  },
  noteRetarget() {
    if (this.linkDest) this.retargetPending = true;
  },
  onLinkEstablished(destRealm, linkId) {
    const now = this.nowS();
    this.linkId = linkId;
    this.linkDest = destRealm;
    this.arrivalHold = false;
    this.heldBySuppression = false;
    if (this.suppressed()) {
      this.active = null;
      this.heldBySuppression = true;
    } else {
      this.active = this._newLayer(destRealm, now, Math.max(0, this.gapUntilS - now));
    }
    this._ensureAudio();
    this._ensureTimer();
    this._publish(now);
  },
  onLinkCleared() {
    const now = this.nowS();
    const retarget = this.retargetPending;
    this.retargetPending = false;
    this.linkId = null;
    this.linkDest = null;
    this.arrivalHold = false;
    this.heldBySuppression = false;
    if (this.active) {
      const dur = retarget ? this.RETARGET_OUT_S : this.RAMP_OUT_S;
      this.outgoing = {
        destRealm: this.active.destRealm, rootPc: this.active.rootPc,
        ramp: { fromDb: this.gainDbAt(this.active.ramp, now), toDb: this.SILENCE_DB, startS: now, durS: dur, delayS: 0 },
      };
      if (retarget) this.gapUntilS = now + dur + this.RETARGET_GAP_S;
      this.active = null;
    }
    this._ensureTimer();
    this._publish(now);
  },
  onTransitBegin() {
    this.transitHold = true;
    this._foldNow();
  },
  onTransitEnd(crossed) {
    this.transitHold = false;
    if (crossed) this.arrivalHold = true;
  },
  onArrival() {
    this.arrivalHold = true;
    this._foldNow();
  },
  _foldNow() {
    this.active = null;
    this.outgoing = null;
    if (this.gainNode) this.gainNode.gain.value = 0;
    if (this.outGainNode) this.outGainNode.gain.value = 0;
    music.setMotif(null);
  },
  _newLayer(destRealm, now, delayS) {
    return {
      destRealm, rootPc: this.rootPcFor(destRealm), pattern: this.patternFor(destRealm),
      ramp: { fromDb: this.SILENCE_DB, toDb: this.NOMINAL_DB, startS: now, durS: this.RAMP_IN_S, delayS: delayS || 0 },
    };
  },
  _ensureAudio() {
    if (this.gainNode || !sfx.ctx) return;
    const dest = music.motifDest();
    if (!dest) return;
    this.gainNode = sfx.ctx.createGain();
    this.gainNode.gain.value = 0;
    this.gainNode.connect(dest);
    this.outGainNode = sfx.ctx.createGain();
    this.outGainNode.gain.value = 0;
    this.outGainNode.connect(dest);
  },
  _ensureTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this._tick(), 100);
  },
  _publish(now) {
    if (this.suppressed()) { music.setMotif(null); return; }
    if (this.active) {
      music.setMotif({
        destRealm: this.active.destRealm, rootPc: this.active.rootPc,
        gainDb: Math.round(this.gainDbAt(this.active.ramp, now) * 10) / 10,
      });
      return;
    }
    if (this.outgoing && this.gainDbAt(this.outgoing.ramp, now) > this.SILENCE_DB) {
      music.setMotif({
        destRealm: this.outgoing.destRealm, rootPc: this.outgoing.rootPc,
        gainDb: Math.round(this.gainDbAt(this.outgoing.ramp, now) * 10) / 10,
      });
      return;
    }
    music.setMotif(null);
  },
  _applyGain(now) {
    if (!this.gainNode || !sfx.ctx) return;
    const sup = this.suppressed();
    this.gainNode.gain.value = (!sup && this.active) ? this.dbToLin(this.gainDbAt(this.active.ramp, now)) : 0;
    this.outGainNode.gain.value = (!sup && this.outgoing) ? this.dbToLin(this.gainDbAt(this.outgoing.ramp, now)) : 0;
  },
  _tick() {
    const now = this.nowS();
    if (this.suppressed()) {
      if (this.active || this.outgoing) { this.active = null; this.outgoing = null; }
      if (this.linkDest && !this.arrivalHold) this.heldBySuppression = true;
      this._applyGain(now);
      music.setMotif(null);
      return;
    }
    if (this.heldBySuppression && this.linkDest && !this.arrivalHold && !this.active) {
      this.active = this._newLayer(this.linkDest, now, 0);
    }
    this.heldBySuppression = false;
    if (this.outgoing && this.gainDbAt(this.outgoing.ramp, now) <= this.SILENCE_DB) this.outgoing = null;
    this._ensureAudio();
    this._applyGain(now);
    this._publish(now);
    this._schedule(now);
  },
  _schedule(now) {
    if (!this.active || !sfx.ctx || sfx.muted) return;
    const grid = music.barGrid();
    if (!grid || grid.state !== "BASE") return;
    const barStart = now - grid.phaseS;
    const attacks = this.active.pattern[((grid.barIndex % 4) + 4) % 4];
    for (let i = 0; i < attacks; i++) {
      const at = barStart + (i * grid.barSeconds) / attacks;
      if (at < now - 0.05 || at > now + 0.3) continue;
      const key = grid.barIndex + ":" + i;
      if (this.scheduled[key]) continue;
      this.scheduled[key] = true;
      this._voice(this.active.rootPc, at);
    }
    for (const k of Object.keys(this.scheduled)) {
      if (Number(k.split(":")[0]) < grid.barIndex - 1) delete this.scheduled[k];
    }
  },
  _voice(rootPc, at) {
    if (!this.gainNode || !sfx.ctx) return;
    for (let v = 0; v < this.STACK.length; v++) {
      const osc = sfx.ctx.createOscillator();
      const g = sfx.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(this.freqFor(rootPc, this.STACK[v]), at);
      sfx.env(g, at, [0.16, 0.11, 0.08][v], 1.4);
      osc.connect(g).connect(this.gainNode);
      osc.start(at);
      osc.stop(at + 1.6);
    }
  },
};
function applyMusicVolume() { music.applyVolume(); }

// ================= MUSIC STATES (MW-4 port, EE 1329+) =================
// The transit/fight state executors, adapted to the loop engine
// per the EE 1328 collision resolution: there is no stateEdges
// object and no request/release edge API on this line — the loop
// is poll-driven, music.tick() derives the wanted state from
// battleOn / state.transit, music.transition() carries the
// transit fades, and its FIGHT path is the whole-bar swap
// executor (fightBarSeconds / gridForSlot / planBarSwap /
// _executeSwap, with _cancelSwap as its internal/test surface).
// While a bar swap waits, musicState().pendingSwap states it.

// ---------- narration audio (feedback #3) ---------------------------------
// Joy's recorded voice, one MP3 per beat ID from NARRATION.md,
// embedded in the build (NARRATION_AUDIO: beat ID -> data URI) by
// build3.py from the repo's audio/narration-audio-joy/ (Voice 1).
// The guide's
// steps and the world's events speak by beat ID; the text panel
// always rides along, so a beat that cannot play loses nothing.
//
// THREE mechanisms decide whether a beat is ever heard; each was
// broken in turn, and each fix is load-bearing:
//  1. THE SHADOW (fixed EE 177). build3.py concatenates the vendored
//     three.js into this same module scope, and three declares a
//     top-level `class Audio` (THREE.Audio). A bare `new Audio(...)`
//     here built a THREE.Audio around the data URI — its constructor
//     dereferences listener.context and throws — and the catch below
//     swallowed it. No HTMLAudioElement was ever created; no beat
//     ever played. The element is constructed as
//     `new window.Audio(...)`, which the shadow cannot reach. (The
//     sfx engine survived the same build because it always said
//     window.AudioContext.)
//  2. THE LOCK (fixed EE 177). The opening beats fire at boot,
//     before any user gesture, and browsers refuse audible playback
//     then. A refused beat used to be spent silently. Now beats
//     attempted while locked QUEUE, and the first real gesture
//     (pointerdown / keydown, capture phase) unlocks the voice.
//  3. THE CHOP (fixed EE 178; Will, 2026-11-22: "audio is glitchy —
//     it doesn't play properly — I did hear it though"). EE 177's
//     rule was "a live beat interrupts whatever is speaking", and a
//     scripted CDP probe under the default autoplay policy showed
//     what that costs in real play: the wake beat was paused at
//     currentTime 0 by the next beat fired from the SAME click that
//     unlocked it (0.00 s of 15.84 s heard); N-02 got 1.58 s of
//     14.02 s before the next click chopped it; the flip and border
//     beats fired by a single G press annihilated each other at
//     ct=0; the queued arrival beat was silently discarded. The
//     voice is now a QUEUE, not a preemption: beats speak one at a
//     time, in trigger order, each heard through to its end, with a
//     short breath between them. A trigger for the beat already
//     speaking or already waiting is a duplicate and is dropped.
//     Event beats (BEAT-*) comment on a moment: one that has waited
//     longer than EVENT_MAX_AGE_MS behind the guide's spine is
//     stale when reached and is let go — except the durable place
//     announcements (EVENT_KEEP), which stay true. Guide beats
//     (N-*) are the spine and never expire. Nothing interrupts the
//     voice except stop() (mute, or the player dismissing the
//     guide to explore on their own).
const narration = {
  cache: new Map(),
  assets: new Map(),    // Lite (demo30): beat ID -> {status, url, promise}
  voiceDown: new Set(), // Lite: beats whose voice file failed — text carries them
  assetWait: false,     // Lite: the queue head is waiting on a fetch
  prefetching: false,
  unlocked: false, // a real user gesture has been seen
  held: false,     // the tab is unwatched: the voice holds (2026-11-26)
  queue: [],       // [{id, at, event}] waiting to speak, trigger order
  speaking: null,  // the element currently talking
  speakingId: null,
  speakingEntry: null, // the queue entry the speaking element came from
  gapTimer: 0,     // the breath between beats, while scheduled
  endedIds: [],    // beats heard through to their end, in order
  BREATH_MS: 240,
  OPENING_RATE: 1.4, // EE 1023 (item 4): the opening lines play ~40% faster
  EVENT_MAX_AGE_MS: 10000,
  EVENT_KEEP: new Set([ // durable announcements; never stale
    "BEAT-cross-ashfall", "BEAT-cross-nova", "BEAT-pocket",
    "BEAT-cross-ni-knight", "BEAT-cross-logos", "BEAT-cross-elven",
    "BEAT-cross-orchid", "BEAT-cross-halycon", "BEAT-cross-delta",
    "BEAT-cross-willow", "BEAT-cross-plain", "BEAT-cross-trust",
    "BEAT-cross-workshop", "BEAT-cross-blade-guide",
    "BEAT-cross-jenny-codex",
    "BEAT-barrow", "BEAT-quest",
  ]),
  lite() {
    return typeof NF_LITE !== "undefined" ? NF_LITE : null;
  },
  ready(id) {
    if (typeof NARRATION_AUDIO !== "undefined" && NARRATION_AUDIO[id]) return true;
    // Lite: a beat is ready to queue when the manifest carries it and
    // its voice has not already failed — the file itself is fetched
    // by ensureAsset and speak() waits for it (see below). A failed
    // beat is never queued again; its baked text carries the moment.
    const L = this.lite();
    return !!L && !!L.files[id] && !this.voiceDown.has(id);
  },
  // Lite: fetch one voice file from this ship's own asset directory,
  // verify it (byte count, then sha256 when WebCrypto is at hand),
  // and hold it as an object URL. One retry; a second failure marks
  // the beat voice-down and resolves null — never throws, never
  // blocks: the game treats voice as an enhancement layer (§6).
  ensureAsset(id) {
    const L = this.lite();
    if (!L) return Promise.resolve(null);
    const prev = this.assets.get(id);
    if (prev) return prev.promise;
    const info = L.files[id];
    const st = { status: "fetching", url: null, promise: null };
    const attempt = (n) => fetch(L.base + info.file).then((r) => {
      if (!r.ok) throw new Error("http " + r.status);
      return r.arrayBuffer();
    }).then((buf) => {
      if (buf.byteLength !== info.bytes) throw new Error("size mismatch");
      if (!(window.crypto && crypto.subtle)) return buf;
      return crypto.subtle.digest("SHA-256", buf).then((h) => {
        const hex = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
        if (hex !== info.sha256) throw new Error("hash mismatch");
        return buf;
      });
    }).catch((e) => { if (n < 1) return attempt(n + 1); throw e; });
    st.promise = attempt(0).then((buf) => {
      st.status = "ready";
      st.url = URL.createObjectURL(new Blob([buf], { type: "audio/mpeg" }));
      return st.url;
    }).catch(() => {
      st.status = "failed";
      this.voiceDown.add(id);
      return null;
    });
    this.assets.set(id, st);
    return st.promise;
  },
  // Lite: prefetch the guide spine behind the progress element. The
  // bar counts real fetched bytes of this set (the manifest's own
  // sizes); the film warms the HTTP cache at idle. Only the resolved
  // scheme's N-03 variant is prefetched — the other is on-trigger.
  prefetchGuide() {
    const L = this.lite();
    if (!L || this.prefetching) return;
    this.prefetching = true;
    const variant = (typeof state !== "undefined" && state.scheme === "AWEF")
      ? "N-03-AWEF" : "N-03-WASD";
    const ids = ["N-01", "N-02", variant, "N-04", "N-05", "N-06", "N-07", "N-08", "N-09"]
      .filter((id) => L.files[id]);
    const total = ids.reduce((s, id) => s + L.files[id].bytes, 0);
    let done = 0;
    this.progress(0, total);
    ids.forEach((id) => {
      this.ensureAsset(id).then(() => {
        done += L.files[id].bytes;
        this.progress(done, total);
      });
    });
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 4000));
    idle(() => {
      // A2-LOAD item 4: the video hyperlink is dropped — no intro
      // film/poster is prefetched or linked from here any more.
    });
  },
  progress(done, total) {
    const wrap = document.getElementById("nf-progress");
    if (!wrap) return;
    if (total <= 0) { wrap.hidden = true; return; }
    const bar = document.getElementById("nf-progress-bar");
    const note = document.getElementById("nf-progress-note");
    if (done >= total) {
      // Complete is a state, not a disappearance: show the full bar
      // briefly, then retire. Every increment was a real byte.
      // A2-LOAD item 1: at least 5000 ms of visibility in total —
      // a fast arrival must not flash the bar past unnoticed.
      wrap.hidden = false;
      if (bar) bar.style.width = "100%";
      if (note) note.textContent = "Joy's voice has arrived";
      const shownAt = this.progressShownAt || Date.now();
      const waitMs = Math.max(900, 5000 - (Date.now() - shownAt));
      setTimeout(() => { wrap.hidden = true; this.progressShownAt = 0; }, waitMs);
      return;
    }
    if (!this.progressShownAt) this.progressShownAt = Date.now();
    wrap.hidden = false;
    if (bar) bar.style.width = Math.round((done / total) * 100) + "%";
    if (note) note.textContent = "Joy's voice is arriving… " + Math.round((done / total) * 100) + "%";
  },
  element(id) {
    let a = this.cache.get(id);
    if (!a) {
      let src = (typeof NARRATION_AUDIO !== "undefined") ? NARRATION_AUDIO[id] : null;
      if (!src) {
        const st = this.assets.get(id);
        if (st && st.status === "ready") src = st.url;
      }
      if (!src) return null; // Lite: voice still arriving — speak() waits on ensureAsset
      a = new window.Audio(src); // NOT bare Audio — see above
      a.preload = "auto";
      a.volume = SETTINGS.narration; // the audio panel's narration level
      a.addEventListener("ended", () => this.onEnded(a));
      a.addEventListener("error", () => this.onEnded(a));
      this.cache.set(id, a);
    }
    return a;
  },
  play(id) {
    if (!this.ready(id) || sfx.muted) return false;
    if (id === this.speakingId) return false;               // already saying it
    if (this.queue.some((q) => q.id === id)) return false;  // already waiting
    this.queue.push({
      id, at: performance.now(), event: id.startsWith("BEAT-"),
    });
    if (!this.unlocked || this.held) return false; // queued, not spent — the gesture (or the return) speaks it
    this.pump();
    return true;
  },
  pump() {
    if (!this.unlocked || this.held || this.speaking || this.gapTimer || this.assetWait) return;
    const now = performance.now();
    this.queue = this.queue.filter((q) =>
      !q.event || this.EVENT_KEEP.has(q.id) ||
      now - q.at <= this.EVENT_MAX_AGE_MS);
    const next = this.queue.shift();
    if (next) this.speak(next);
  },
  speak(entry) {
    try {
      const a = this.element(entry.id);
      if (!a) {
        // Lite: the beat's voice file has not landed yet. Fetch it and
        // let this entry speak when it arrives; if the fetch failed,
        // the beat is dropped — its text already carried the moment,
        // and a lost voice never wedges the queue.
        this.assetWait = true;
        this.ensureAsset(entry.id).then(() => {
          this.assetWait = false;
          if (this.voiceDown.has(entry.id)) { this.breath(); return; }
          this.queue.unshift(entry);
          this.pump();
        });
        return true;
      }
      this.speaking = a;
      this.speakingId = entry.id;
      this.speakingEntry = entry;
      a.currentTime = 0;
      // EE 1023 (item 4): the opening lines (the guide's spine,
      // N-*) play ~40% faster; every other voice keeps its pace.
      try { a.playbackRate = entry.id && entry.id.startsWith("N-") ? this.OPENING_RATE : 1; } catch (e) { /* the rate is a grace, never a gate */ }
      const pr = a.play();
      if (pr && typeof pr.catch === "function") {
        pr.catch((err) => {
          if (this.speaking !== a) return; // stop() or a newer state owns it
          this.speaking = null;
          this.speakingId = null;
          this.speakingEntry = null;
          if (err && err.name === "NotAllowedError") {
            // Refused after all (autoplay policy): re-lock and put
            // the beat back at the head of the queue — the next
            // gesture retries it.
            this.unlocked = false;
            this.queue.unshift(entry);
          } else {
            this.breath(); // a lost beat never wedges the voice
          }
        });
      }
      return true;
    } catch (e) {
      this.speaking = null;
      this.speakingId = null;
      this.speakingEntry = null;
      return false; // audio is a grace, never a gate
    }
  },
  onEnded(a) {
    if (this.speaking !== a) return;
    const id = this.speakingId;
    this.speaking = null;
    this.speakingId = null;
    this.speakingEntry = null;
    if (id) {
      this.endedIds.push(id);
      if (this.endedIds.length > 64) this.endedIds.shift();
    }
    // EE 1023 (item 4): no gap after an opening line — the next
    // starts at once. Other lines keep the breath.
    this.breath(id && id.startsWith("N-") ? 0 : undefined);
  },
  // F-1 (Libby playtest, EE 1129): the voice follows the player.
  // skipLine cuts the guide line speaking RIGHT NOW (the spine,
  // N-* only — an event beat is a moment and is never cut) and
  // moves the queue on; the line is recorded as skipped, not as
  // heard. That cut is the PLAYER's own action (guide-lines click
  // / Enter). syncToGuide is the advance path, reconciled with
  // the EE 178 queue discipline by A2-NARR: on a guide advance an
  // UNHEARD spine beat is neither dropped from the queue nor cut
  // while speaking — beats speak one at a time, each heard
  // through to its end, and the new step's beat queues BEHIND
  // the speaking/queued beats. The only beats syncToGuide may
  // let go are ones already heard (endedIds) or already skipped
  // by the player's own skip (skippedIds): re-queuing those
  // would double-speak a beat the fox has already passed.
  skippedIds: [],
  skipLine() {
    if (!this.speaking || !this.speakingId || !this.speakingId.startsWith("N-")) return false;
    const a = this.speaking, id = this.speakingId;
    this.speaking = null;
    this.speakingId = null;
    this.speakingEntry = null;
    try { a.pause(); } catch (e) { /* already silent */ }
    this.skippedIds.push(id);
    if (this.skippedIds.length > 64) this.skippedIds.shift();
    this.breath(0);
    return true;
  },
  syncToGuide(beatId) {
    this.queue = this.queue.filter((q) =>
      !q.id.startsWith("N-") ||
      (!this.endedIds.includes(q.id) && !this.skippedIds.includes(q.id)));
  },
  breath(gapMs) {
    if (this.gapTimer) return;
    this.gapTimer = setTimeout(() => {
      this.gapTimer = 0;
      this.pump();
    }, gapMs === undefined ? this.BREATH_MS : gapMs);
  },
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    // Warm every element now, so a beat's first play is not also its
    // first decode (the probe saw metadata land 200-580 ms after
    // play() on first use — a stall at the head of every new beat).
    if (typeof NARRATION_AUDIO !== "undefined") {
      for (const id of Object.keys(NARRATION_AUDIO)) {
        try { this.element(id); } catch (e) { /* a cold beat still plays late */ }
      }
    }
    if (this.lite()) this.prefetchGuide(); // Lite: the voice starts arriving with the first gesture
    this.pump();
  },
  stop() {
    this.queue.length = 0;
    if (this.gapTimer) { clearTimeout(this.gapTimer); this.gapTimer = 0; }
    this.speaking = null;
    this.speakingId = null;
    this.speakingEntry = null;
    for (const a of this.cache.values()) {
      try { a.pause(); } catch (e) { /* already still */ }
    }
  },
  // The unwatched tab (2026-11-26; Will: "audio should stop when
  // the tab isn't active"). The voice does not freeze mid-line and
  // does not talk to an empty room: the interrupted beat goes back
  // to the head of the queue WHOLE — the same rule the queue
  // already keeps for a beat the browser refuses (see THE LOCK,
  // above) — and speaks from its start when the fox returns. Its
  // original trigger time rides along, so an event beat that went
  // stale while the tab was dark is still let go by pump()'s age
  // filter; the guide's spine never expires, as ever. Beats
  // triggered while held simply queue, like beats before the
  // first gesture.
  hold() {
    if (this.held) return;
    this.held = true;
    if (this.gapTimer) { clearTimeout(this.gapTimer); this.gapTimer = 0; }
    if (this.speaking) {
      const a = this.speaking, entry = this.speakingEntry;
      this.speaking = null;
      this.speakingId = null;
      this.speakingEntry = null;
      try { a.pause(); a.currentTime = 0; } catch (e) { /* already still */ }
      if (entry) this.queue.unshift(entry);
    }
  },
  release() {
    if (!this.held) return;
    this.held = false;
    this.pump();
  },
  debugState() {
    return {
      unlocked: this.unlocked,
      held: this.held,
      pending: this.queue.map((q) => q.id),
      speaking: this.speakingId,
      paused: this.speaking ? this.speaking.paused : true,
      currentTime: this.speaking ? this.speaking.currentTime : 0,
      ended: [...this.endedIds],
      skipped: [...this.skippedIds],
    };
  },
};
function playBeat(id) {
  return narration.play(id);
}
// The first real gesture unlocks the voice. Capture phase, so the
// queue starts speaking ahead of the gesture's own handlers; a beat
// the gesture itself triggers (the guide button advancing) simply
// takes its place in line behind whatever is speaking.
for (const ev of ["pointerdown", "keydown"]) {
  // F-GROK-11: the synthesized audio unlocks on the same first
  // gesture as the narration -- a keyboard start (any key, e.g.
  // ArrowUp alone) must leave sfx.ctx running, not silent until a
  // note key, the dial, or a click happens by.
  window.addEventListener(ev, () => { narration.unlock(); sfx.unlock(); }, true);
}
// ---------- the unwatched tab (2026-11-26) ---------------------------------
// Will: "audio should stop when the tab isn't active." Every sound
// the game makes stops while the tab is hidden — stopped, not
// muted-while-playing: the voice holds (narration.hold, above),
// the synthesized engine's clock freezes (ctx.suspend halts the
// wind loop, the LFO and every scheduled tone where it stands),
// and the Arrival film pauses. On return the engine resumes and
// the voice takes its interrupted line from the top; the film
// resumes only if this hold was what paused it — a film the
// player paused themselves stays paused.
let filmHeldPause = false;
function audioHold() {
  narration.hold();
  if (sfx.ctx && sfx.ctx.state === "running") {
    sfx.heldSuspend = true;
    sfx.ctx.suspend();
  }
  const v = $("intro-video");
  if (v && !v.paused && !v.ended) { filmHeldPause = true; v.pause(); }
}
function audioRelease() {
  narration.release();
  if (sfx.heldSuspend) {
    sfx.heldSuspend = false;
    if (sfx.ctx && sfx.ctx.state === "suspended") sfx.ctx.resume();
  }
  if (filmHeldPause) {
    filmHeldPause = false;
    const v = $("intro-video");
    if (v && $("intro-viewer").style.display === "block") {
      const pr = v.play();
      if (pr && typeof pr.catch === "function") pr.catch(() => {});
    }
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) audioHold(); else audioRelease();
});
window.addEventListener("pagehide", audioHold);
window.addEventListener("pageshow", () => { if (!document.hidden) audioRelease(); });
// Guide step -> the recorded beat that speaks it (NARRATION.md IDs).
// The v3-only steps (fight, gesture) have no recorded beat yet: they
// are text-only for now, and PLAN.md says so.
const GUIDE_BEATS = {
  wake: "N-01", rifts: "N-02", move: "N-03", numbers: "N-04",
  bridge: "N-05", ashfall: "N-06", gravity: "N-07", quest: "N-08",
  done: "N-09", fight: null, gesture: null, handover: null, mark: null,
};

// The event beats' lines (NARRATION.md — Will's final script): the
// words Joy speaks when the world's events fire. The toast at each
// fire site shows the very line the recording speaks, so a beat
// that cannot play still reads true. BEAT-border-down is SILENT
// and BEAT-strike-hold has NO DIALOGUE under the script: neither
// has an entry here, and their fire sites show nothing. BEAT-contact
// is retired (feedback #24) — its line lives in NARRATION.md only,
// and the game never triggers it.
const BEAT_LINES = {
  "BEAT-arrival": "Nova Prime! Welcome Home, Fox. Your items are on the left.",
  "BEAT-cross-ashfall": "Ashfall Haven...the rock here remembers the fire that forged the cinders.",
  "BEAT-cross-nova": "Nova Prime! Home Base and safety. The monsters cannot find you here.",
  "BEAT-cross-ni-knight": "Ni-Knight — stone pillars stand where other realms raise trees.",
  "BEAT-cross-logos": "Logos Prime — the word comes first here, and the world follows it.",
  "BEAT-cross-elven": "Elven Path — the shade stands dense and tall overhead.",
  "BEAT-cross-orchid": "Orchid Flow — the blooms run thick on this ground.",
  "BEAT-cross-halycon": "Halycon Vector — bare ground, and the dark closes in near.",
  "BEAT-cross-delta": "Delta Wood — a river cuts its channel through the trees.",
  "BEAT-cross-willow": "Best Willow — the willows droop wide over this ground.",
  "BEAT-cross-plain": "Plain View — the land lies open; what you see is what stands here.",
  "BEAT-cross-trust": "Trust Fall — the quiet realm. No music plays here.",
  "BEAT-cross-workshop": "The Workshop — two crafting tables, and the work as you left it.",
  "BEAT-cross-blade-guide": "The Blade Guide — Aetheris keeps this threshold.",
  "BEAT-cross-jenny-codex": "The Jenny Codex — the record opens at your page, Fox.",
  "BEAT-pocket": "Whoa, Fox! This place is entirely new! That tune was powerful.",
  "BEAT-stay": "This is ours.",
  "BEAT-flip-up": "Gravity inversion in progress. Reality has shifted, permanently.",
  "BEAT-flip-down": "Gravity restored.",
  "BEAT-border-up": "Inverted Gravity Detected.",
  "BEAT-barrow": "The Unexpected Hall, Fox. Find the Shadow, strike at the Heart. Your vision alone can fix it.",
  "BEAT-quest": "This ... is the (gasp) Nova Heart, Fox! You've earned this - take the hat. It's yours, for good!",
  "BEAT-guardian-contact": "This guardian is confused, Fox. You must strike back. Strike, now!",
  "BEAT-strike-kill": "It is done.",
  "BEAT-guardian-kill": "(Winds of Change) The ... shadow is ... gone, Fox! You've done it! The hall is quiet, Nova Prime calls to you. Another piece of Nova Heart is near.",
  "BEAT-death": "Oh no!! Fox, hold on. I'm getting you out of here. Stay with me...please.",
  "BEAT-fall": "Fall home, fox.",
  "BEAT-wash": "wash your hands!",
  "BEAT-sandmelt": "whoa! you made sand melt!",
  "BEAT-warmsand": "The sand is warming under your paws, Fox \u2014 this ground notices you.",
  "BEAT-sandskill": "The fight's flux is yours now, Fox \u2014 that is your Sand Power. Melt the sand where you stand: it will flow, and pool, and hold you.",
  "BEAT-dance": "dance. music.",
  "BEAT-giver-seren-offer": "Seren: I am the pathfinder who keeps track of travelers overdue for Homecoming. Three travelers have not yet come home, Fox — meet 3 of them, then come back to me.",
  "BEAT-giver-seren-complete": "Seren: Three travelers met, and on their way home. Thank you, Fox — no one overdue is forgotten.",
};

// ---------- persistence helpers --------------------------------------------
const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch (e) { return d; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ }
  },
};
const playerName = LS.get("nova-phox-name", null) || (() => {
  const n = "fox-" + Math.floor(1000 + Math.random() * 9000);
  LS.set("nova-phox-name", n);
  return n;
})();

// ---------- Joy's banter (2026-11-26) ---------------------------------------
// The engine is banter.js (pure, unit-tested): Joy's hundred lines
// (JOY-BANTER.md — her own cut, battle-tested by the real Joy) and
// the trigger discipline her mapping rule demands. This glue feeds
// it the world's events and a slow observation stream, and shows
// what it returns on the narration line surface (#banter-line),
// also calling narration.play(line.id) — no take is recorded yet,
// so ready() says no and the call is harmless; the day a
// narration-audio/JOY-###.mp3 lands, build3.py embeds it by stem
// and the same hook speaks it, no restructuring.
//
// She is muted while the scripted guide owns the fox: the engine
// still remembers everything (crossings, marks, sightings), it
// just doesn't speak over the lesson. Banter goes live when the
// guide hands the game over, or is dismissed.
const banterSaved = LS.get("nova-phox-banter", null);
const bs = createBanter(banterSaved, performance.now());
let banterLive = false;
// F-GAME-87 (EE 1555): Joy hums along — module state, never persisted.
let humActionTimes = [];
let humNextNoteAt = 0;
let humNoteStep = 0;
let humEpisodeActions = 0;
let humEpisodeActive = false;
let humDanceFiredEpisode = false;
let danceCuesShown = 0;
// F-GAME-92 (EE 1611): the hum's bounds and its hush — module state,
// session-scoped, never persisted (the danceCuesShown discipline).
let humEpisodeNotes = 0;
let humSessionNotes = 0;
let humSilenced = false;
let humNamedShown = false;
// The dismiss idiom reaches the hum: while an episode is sounding,
// Esc / the guide-line click / Enter set the latch and Joy stops —
// mid-episode included. With no episode live there is nothing to
// hush, and the latch stays unset, so an idle Esc keeps only its
// menu meaning and the hum can still begin later.
function humHush() {
  if (!humEpisodeActive || humSilenced) return false;
  humSilenced = true;
  return true;
}
function humNoteFoxAction(now = performance.now()) {
  humActionTimes.push(now);
  if (humActionTimes.length > 12) humActionTimes.shift();
  if (!humEpisodeActive) { humEpisodeActive = true; humEpisodeActions = 0; humDanceFiredEpisode = false; humEpisodeNotes = 0; humNextNoteAt = 0; }
  humEpisodeActions++;
}
function humTick(now) {
  const sched = humPhraseStep(humActionTimes, now);
  if (!sched.active) { humEpisodeActive = false; return; }
  const gate = humGateAllowed({ live: banterLive, started: !state.splash, dead: state.dead, speaking: !!(typeof narration !== "undefined" && narration && narration.speakingId), lastActionAtMs: humActionTimes.length ? humActionTimes[humActionTimes.length - 1] : 0, nowMs: now, settleMs: sched.settleMs });
  if (!gate) return;
  if (!humBudgetAllowed({ silenced: humSilenced, episodeNotes: humEpisodeNotes, sessionNotes: humSessionNotes })) return;
  if (danceCueAllowed({ episodeActions: humEpisodeActions, firedThisEpisode: humDanceFiredEpisode, sessionShown: danceCuesShown })) {
    humDanceFiredEpisode = true; danceCuesShown++;
    playBeat("BEAT-dance");
    toast(BEAT_LINES["BEAT-dance"], 4000);
  }
  if (now >= humNextNoteAt) {
    if (!humNamedShown) {
      humNamedShown = true;
      toast("Joy is humming along with you, Fox \u2014 she does that when you move. Press Esc to hush her.", 6500);
    }
    sfx.humTone(humNoteHz(humNoteStep++), { peak: 0.06, decay: Math.max(0.25, sched.noteLengthMs / 1000) });
    humEpisodeNotes++; humSessionNotes++;
    humNextNoteAt = now + sched.spacingMs;
  }
}
let banterLineTimer = 0;
function banterPersist() { LS.set("nova-phox-banter", banterSnapshot(bs, Date.now())); }
function banterSay(line) {
  if (!line) return;
  const el = $("banter-line");
  if (el) {
    const txt = $("banter-text");
    if (txt) txt.textContent = line.text; else el.textContent = line.text;
    const bp = $("banter-portrait");
    if (bp) { bp.style.display = "inline-block"; drawPortraitFor("joy", bp, joyPortraitOpts()); }
    el.style.opacity = "1";
    clearTimeout(banterLineTimer);
    banterLineTimer = setTimeout(() => { el.style.opacity = "0"; if (bp) bp.style.display = "none"; },
      Math.max(4200, line.text.length * 95));
  }
  narration.play(line.id); // the audio hook: attaches by ID when a take exists
  banterPersist();
}
function banterFire(ev) {
  bs.muted = !(banterLive && !state.dead && !state.splash);
  banterSay(banterEvent(bs, ev, performance.now()));
}
function banterGoLive() {
  if (banterLive) return;
  banterLive = true;
  const seen = banterSaved && banterSaved.lastSeenAt ? banterSaved.lastSeenAt : 0;
  banterFire({ type: "sessionStart", awayMs: seen ? Date.now() - seen : 0 });
  banterFire({ type: "handover" });
}
// Ambience tags the seam-lines compare across a crossing, read off
// the realm's palette: cinder-fall in Ashfall, the hard bright of
// Halycon, the close dark of the short-fog realms.
function banterAmbience(realmId) {
  const tags = [];
  const pal = paletteFor(realmId);
  if (realmId === "ashfall") tags.push("cinders", "wet");
  if (pal.sunI >= 1.7) tags.push("bright");
  if (pal.sat >= 1.05 && realmId !== "nova") tags.push("strong");
  if (pal.fogFar <= 92) tags.push("dark");
  return tags;
}
// Glue-side trackers the events read.
let banterInputAt = performance.now();
let banterLastMoveAt = performance.now();
let banterLastTurnAt = -Infinity;
let banterLastYaw = null;
let banterLastGlimpseAt = -Infinity;
const banterVis = new Map();       // monsterId -> currently in a glimpse
const banterVisSince = new Map();  // monsterId -> glimpse start (ms)
const banterStruck = new Set();    // monsterIds struck during this glimpse
let banterAirStart = 0, banterAirX = 0, banterAirY = 0, banterAirZ = 0;
let banterAirFired = false;
let banterLastFlipAt = -Infinity;
let banterSeqNotes = [];           // the ordered notes of the tune being played
let banterLastNoteAt = 0;
let banterHallVisited = false, banterHallEnterAt = 0, banterWasAbove = false;
let banterApproachArmed = false;
// F-GAME-85 (EE 1553): Joy's water cue — the entry-edge latch for
// Delta Wood's river channel (armed outside, fires on entry, re-arms
// on exit; the pure step is riverEntryStep in world.js). No
// per-session cap was ruled for this cue; the latch governs.
let washHandsArmed = true;
// F-GAME-86 (EE 1553): Joy's sand cue — ONE shared per-session
// counter for both shaping verbs (tryChisel + tryShapeStrike),
// capped by SAND_MELT_CUE_CAP (world.js). Module-level: module load
// is the session, and it is NEVER persisted — a fresh session may
// hear the cue again.
let sandMeltCuesShown = 0;
function sandMeltCue() {
  if (!sandMeltCueAllowed(sandMeltCuesShown)) return;
  sandMeltCuesShown++;
  playBeat("BEAT-sandmelt");
  toast(BEAT_LINES["BEAT-sandmelt"], 4000);
}

// ExoSand XS-1 (F-GAME-77, EE 1588): the thermal field in play. The
// field itself lives in world.js (session state beside the world,
// never the shared record \u2014 this glue writes NOTHING to any outbox,
// scroll or storage). Per tick the field warms sand-bearing cells
// near the fox and cools the ones he leaves; the render rides the
// chunk meshes' standing VERTEX COLOURS, rewritten in place from
// their standing shades \u2014 warmth never remeshes. At the FIRST warm
// sand the guide names what the player is seeing (design \u00a72.6,
// recognition): the BEAT-warmsand line, fired exactly once by the
// field's own firstWarm edge, in the playBeat + toast idiom of every
// other event beat. No verb is taught; there is no verb yet.
let xsThermalField = newThermalField();
let xsThermalAt = 0;
const xsTintedChunks = new Set();
const xsBaseColors = new WeakMap();
function stepThermal(now) {
  if (now - xsThermalAt < 120) return;
  xsThermalAt = now;
  const ev = thermalTick(xsThermalField, sub, state.realm, state.pos.x, state.pos.z);
  if (ev.firstWarm) {
    playBeat("BEAT-warmsand");
    toast(BEAT_LINES["BEAT-warmsand"], 5000);
  }
  applyThermalTint();
}
function applyThermalTint() {
  const warmChunks = new Set();
  for (const key of xsThermalField.cells.keys()) {
    const [x, z] = key.split(",").map(Number);
    warmChunks.add(chunkKey(Math.floor(x / CHUNK), Math.floor(z / CHUNK)));
  }
  for (const key of new Set([...warmChunks, ...xsTintedChunks])) {
    const e = chunkStore.get(key);
    if (e) tintChunkGroup(e.group);
  }
  xsTintedChunks.clear();
  for (const k of warmChunks) xsTintedChunks.add(k);
}
function tintChunkGroup(group) {
  const multCache = new Map();
  for (const mesh of group.children) {
    const geo = mesh.geometry;
    if (!geo || !geo.getAttribute) continue;
    const pos = geo.getAttribute("position"), nor = geo.getAttribute("normal"),
      col = geo.getAttribute("color");
    if (!pos || !nor || !col) continue;
    if (!xsBaseColors.has(geo)) xsBaseColors.set(geo, Float32Array.from(col.array));
    const base = xsBaseColors.get(geo);
    const faces = Math.floor(pos.count / 4);
    for (let f = 0; f < faces; f++) {
      const vi = f * 4;
      if (nor.getY(vi) !== 1) continue; // top faces: the ground the fox stands on
      let cx = 0, cz = 0;
      for (let k = 0; k < 4; k++) { cx += pos.getX(vi + k); cz += pos.getZ(vi + k); }
      const w = thermalWarmthAt(xsThermalField, Math.floor(cx / 4), Math.floor(cz / 4));
      let m = null;
      if (w > 0) {
        m = multCache.get(w);
        if (!m) { m = thermalWarmMultiplier(state.realm, w); multCache.set(w, m); }
      }
      for (let k = 0; k < 4; k++) {
        const ci = (vi + k) * 3;
        col.array[ci] = m ? base[ci] * m[0] : base[ci];
        col.array[ci + 1] = m ? base[ci + 1] * m[1] : base[ci + 1];
        col.array[ci + 2] = m ? base[ci + 2] * m[2] : base[ci + 2];
      }
    }
    col.needsUpdate = true;
  }
}
let banterIdlePeak = 0, banterLastPauseMs = 0, banterPauseEndAt = -Infinity;
for (const evName of ["keydown", "pointerdown", "wheel", "touchstart"]) {
  window.addEventListener(evName, () => { banterInputAt = performance.now(); }, { passive: true });
}
window.addEventListener("pointermove", (e) => {
  if (e.buttons > 0) banterInputAt = performance.now();
}, { passive: true });
window.addEventListener("pagehide", () => banterPersist());
// The observation stream: a few times a second the engine hears
// where the fox is, how still, and what the ground ahead is doing.
let banterObsAt = 0;
function banterObserveTick(now) {
  if (now - banterObsAt < 200) return;
  banterObsAt = now;
  const hSpeed = Math.hypot(state.vel.x, state.vel.z);
  if (hSpeed > 1) banterLastMoveAt = now;
  if (banterLastYaw !== null && Math.abs(state.yaw - banterLastYaw) > 0.45) {
    banterLastTurnAt = now;
  }
  banterLastYaw = state.yaw;
  const idleMs = now - banterInputAt;
  if (idleMs >= BANTER_TUNABLES.pauseMinMs) banterIdlePeak = idleMs;
  else if (banterIdlePeak > 0 && idleMs < 2000) {
    banterLastPauseMs = banterIdlePeak;
    banterPauseEndAt = now;
    banterIdlePeak = 0;
  }
  const bx = Math.floor(state.pos.x), bz = Math.floor(state.pos.z);
  if (state.realm === "nova") {
    if (inDungeon(bx, bz) && state.pos.y > DUNGEON.ceilY + 3) banterWasAbove = true;
    const ddx = Math.max(DUNGEON.x0 - state.pos.x, 0, state.pos.x - (DUNGEON.x1 + 1));
    const ddz = Math.max(DUNGEON.z0 - state.pos.z, 0, state.pos.z - (DUNGEON.z1 + 1));
    const dHall = Math.hypot(ddx, ddz);
    if (!inDungeon(bx, bz) && dHall < 16 && !banterApproachArmed) {
      banterApproachArmed = true;
      banterFire({ type: "hallApproach" });
    } else if (dHall > 26) banterApproachArmed = false;
  }
  const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
  // What the fox is looking at: for #32, a very good rock.
  let lookPrize = false;
  {
    const dir = new THREE.Vector3(0, 0, -1)
      .applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
    const eye = eyePos();
    for (let t = 0.4; t < 5.2; t += 0.2) {
      const px = Math.floor(eye.x + dir.x * t);
      const py = Math.floor(eye.y + dir.y * t);
      const pz = Math.floor(eye.z + dir.z * t);
      if (!solidAt(px, py, pz)) continue;
      lookPrize = GLOW_BLOCKS.has(baseBlockAt(sub, state.realm, px, py, pz));
      break;
    }
  }
  const groundHere = heightAt(state.realm, bx, bz);
  const groundAhead = heightAt(state.realm,
    Math.floor(state.pos.x + fx * 8), Math.floor(state.pos.z + fz * 8));
  const sdx = (ARRIVAL.nova.x + 0.5) - state.pos.x;
  const sdz = (ARRIVAL.nova.z + 0.5) - state.pos.z;
  const startDist = Math.hypot(sdx, sdz);
  const startGroundY = heightAt("nova", ARRIVAL.nova.x, ARRIVAL.nova.z) + 1.01;
  let minAround = groundHere;
  for (const [ox, oz] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) {
    minAround = Math.min(minAround, heightAt(state.realm, bx + ox, bz + oz));
  }
  banterFire({ type: "observe",
    x: state.pos.x, y: state.pos.y, z: state.pos.z, realm: state.realm,
    yaw: state.yaw, onGround: state.onGround, hSpeed, idleMs,
    gravDir: state.gravDir,
    startVisible: state.realm === "nova" && startDist <= 100 &&
      state.pos.y >= startGroundY - 2,
    atView: (state.pos.y - 1.01 - minAround) >= 5 || (groundAhead - groundHere) <= -6,
    lookTowardStart: state.realm === "nova" && startDist > 10 && startDist <= 150 &&
      (sdx * fx + sdz * fz) / (startDist || 1) > 0.86,
    groundAheadDelta: groundAhead - groundHere,
    inHall: state.realm === "nova" && inDungeon(bx, bz),
    lookPrize,
    ambienceCinders: state.realm === "ashfall" });
}

// ---------- the economy: entitlement + ledgers (demo4, W2/W3) ----------------
// The state itself lives in economy.js (pure logic, unit-tested);
// this glue owns its persistence, its network, and its panel. The
// ledgers ride in the local save (and in save copies, v3) exactly
// like the standings do.
const eco = loadEconomyState(LS.get("nova-phox-economy", null));
function persistEco() { LS.set("nova-phox-economy", eco); }

// ---------- player identity (EE 1372; F-GAME-45/46/54/55/56/57/58) -----------
// identity.js holds the math and the state machine; this glue owns
// the storage, the record, and the surfaces. The username of record
// is playerName — the name the player registers under in the game's
// own login/board flow (localStorage "nova-phox-name"): it is the
// name on the purchase claim, the gift-redemption line, and the
// board, so it is the name the ID is issued from (design open
// item 1 — the code's other name-like fields are display copies of
// this one, never independent registrations).
const identity = loadIdentityState(LS.get("nova-phox-identity", null));
function persistIdentity() { LS.set("nova-phox-identity", identity); }
function identityTakenHomes() {
  return registeredHomes(BACKEND.identityBoard || new Map(), playerName);
}
function queueIdentityLine() {
  if (!identity.id || !identity.home) return;
  queueEcoLine(BACKEND.purchaseCoord,
    identityLine(playerName, identity.id, identity.home, Date.now()));
}
// Issuance (F-GAME-45): at the generator-grant read-back — the
// claim has landed and the board gives the number (the number is
// the claim's place in the record, never a number the client picks
// for itself). Called on every backend sync; a no-op until the
// number stands, and forever after the ID is issued (it never
// changes and never moves).
function maybeIssueIdentity() {
  if (!isGenerator(eco) || !eco.entitlement.purchaseNumber || identity.id) return;
  const id = issueIdentity(identity, playerName,
    eco.entitlement.purchaseNumber, Date.now(), identityTakenHomes());
  if (id) { persistIdentity(); queueIdentityLine(); renderIdentity(); }
}
// Realm entries write the per-life visited record (F-GAME-57):
// every entry on the arrival paths — crossings, the dial, spawn.
// Leaving the Workshop ends a rescue visit (the silence clears);
// a rescue exit begins the new life at the realm re-entered (the
// death realm, through the rescue rift, is its first entry).
function identityEnterRealm(realmId) {
  noteVisited(identity, realmId);
  persistIdentity();
  if (realmId === "workshop") syncViewports();
}
function identityLeaveWorkshop(realmId) {
  if (identity.rescue) {
    clearRescue(identity);
    beginLife(identity, realmId);
  } else {
    noteVisited(identity, realmId);
  }
  persistIdentity();
  syncViewports();
}
// The dial's instrument and Joy's Morse deck live on this machine.
// The deck never touches the gateway. The instrument's shared copy
// is the gdial| lines, appended, and only when the range is open.
const dialInst = loadDialInstrument(LS.get(DIAL_LS_KEY, null));
dialInst.pending = null;
function persistDial() { LS.set(DIAL_LS_KEY, saveDialInstrument(dialInst)); }
let morseDeck = loadMorseDeck(LS.get(MORSE_LS_KEY, null), Date.now());
let joyMorseLast = 0;
let joyMorsePrompt = null;
function persistMorse() { LS.set(MORSE_LS_KEY, saveMorseDeck(morseDeck)); }
// Economy lines bound for the shared chart queue here — the same
// discipline as the marks outbox: written locally the moment they
// happen, flushed under the gateway's rate budget with a login
// token, and never presented as landed until the chart answers.
const ecoOutbox = LS.get("nova-phox-eco-outbox", []);
function persistEcoOutbox() { LS.set("nova-phox-eco-outbox", ecoOutbox); }
function queueEcoLine(coord, line) {
  ecoOutbox.push({ coord, line });
  persistEcoOutbox();
}
function ecoNote(msg) {
  const el = document.getElementById("eco-note");
  if (el) el.textContent = msg;
}
// Idea lines bound for the shared chart queue here — a dedicated
// outbox with the eco outbox's exact discipline (EE 953 design):
// persisted locally the moment a telling is made, flushed inside
// backendFlush() under the shared insert budget with a login
// token, oldest first, honest stop at the first refusal, and
// never shown as told until the chart reads it back.
const ideaOutbox = LS.get("nova-phox-idea-outbox", []);
function persistIdeaOutbox() { LS.set("nova-phox-idea-outbox", ideaOutbox); }
function queueIdeaLine(line) {
  ideaOutbox.push({ coord: BACKEND.ideaCoord, line });
  persistIdeaOutbox();
}

// Random bytes for gift keys: the browser's crypto, nothing else.
function ecoRandomByte() {
  const a = new Uint8Array(1);
  crypto.getRandomValues(a);
  return a[0];
}
// On becoming a generator (either issuer, one door): the purchase
// claim joins the queue — the written record numbers it by arrival
// when the chart reads it back.
function onBecameGenerator() {
  persistEco();
  if (!eco.entitlement.claimPosted) {
    queueEcoLine(BACKEND.purchaseCoord,
      purchaseClaimLine(playerName, eco.entitlement.source, Date.now()));
  }
  syncHud();
  renderBoard();
  applyDialReading();
  if (state.dialOpen) renderDial();
}

// Control prefs (v5, feedback #5; scheme preference demo19, Will
// 2026-11-26 16:17): the chosen key scheme and the chisel's brush
// size persist on this machine. The scheme itself resolves in
// scheme.js's order: the player's stored preference (localStorage
// "nf.scheme": 'wasd' | 'awef') first; then the scheme the v5
// controls record below already holds; then the coin flip Will
// ruled for first play (2026-11-26 15:07) — half of all players
// walk WASD, half AWEF. Whatever resolves is written back to BOTH
// stores, so the flip happens at most once per browser, the scheme
// is stable across sessions on that browser, and a corrupt
// preference heals itself instead of crashing the boot.
//
// Why a stored preference and not detection: a web page cannot read
// the visitor's browser account name or their machine's hostname —
// no web API offers either, and this build does not pretend
// otherwise. What the preference honestly buys is the same end: set
// the scheme once in a browser on a machine and it is simply always
// that scheme there, from then on.
function readSchemePref() {
  try { return localStorage.getItem(SCHEME_PREF_KEY); } catch (e) { return null; }
}
function writeSchemePref() {
  try { localStorage.setItem(SCHEME_PREF_KEY, prefForScheme(state.scheme)); }
  catch (e) { /* private mode: the controls record still holds it */ }
}
{
  const ctl = LS.get("nova-phox-controls", null);
  if (ctl) {
    if (Number.isInteger(ctl.brush)) {
      state.brush = Math.min(BRUSHES.length - 1, Math.max(0, ctl.brush));
    }
    if (typeof ctl.extras === "boolean") state.extras = ctl.extras;
  }
  state.scheme = resolveScheme({
    pref: readSchemePref(),
    legacy: ctl ? ctl.scheme : null,
    flip: () => (Math.random() < 0.5 ? "AWEF" : "WASD"),
  }).scheme;
  saveCtlPrefs(); // the resolved scheme lands in both stores at boot
}
document.body.classList.toggle("extras", state.extras);
function saveCtlPrefs() {
  LS.set("nova-phox-controls", {
    scheme: state.scheme, brush: state.brush, extras: state.extras,
  });
  writeSchemePref();
}
// setScheme: the one door every scheme change walks through (the
// title panel's toggle, the keys button). state.scheme is read live
// by the movement table, the key handler, the touch stick, and the
// strike hint, so the new scheme applies the moment this returns —
// no reload, and no re-lettering code of its own anywhere. If the
// guide's move lesson is on screen, it re-renders in the new scheme
// (words and voice alike) via renderGuide below.
function setScheme(s) {
  if (!isScheme(s)) return;
  state.scheme = s;
  saveCtlPrefs();
  syncSchemeControls();
  const step = guideCurrent();
  if (step && step.id === "move" && !state.guideDone) renderGuide();
}
function syncSchemeControls() {
  const b = $("btn-keys");
  if (b) b.textContent = `Controls: ${state.scheme}`;
  const t = $("btn-scheme-splash");
  if (t) t.textContent = `Controls: ${state.scheme}`;
}

// ---------- key bindings + settings: the one store (2026-11-26) -----
// The Esc menu's remapping panel and settings panels read and write
// HERE — one obvious place. Bindings map action -> KeyboardEvent
// code; the keydown dispatch consults BIND, never literals, for
// every remappable verb. Other builds read the same store through
// NOVA_FOX3.bindings() (the strike hint's "currently-assigned
// binding" is BIND.strike). Both stores persist with the game's
// save discipline: the LS wrapper, nova-phox- keys, on this machine
// only — like the control prefs, they do not ride in save copies,
// and a new game does not clear them.
const BINDING_ACTIONS = [
  { id: "jump", label: "Jump", def: "Space" },
  { id: "strike", label: "Strike", def: "KeyF" },
  { id: "chisel", label: "Chisel", def: "KeyC" },
  { id: "place", label: "Place block", def: "KeyK" }, // P-2: K plays no note and walks nowhere
  { id: "matCycle", label: "Choose material", def: "Semicolon" }, // P-2: likewise free
  { id: "flip", label: "Flip gravity", def: "KeyG" },
  { id: "lamp", label: "Lamp", def: "KeyV" },
  { id: "workshopLights", label: "Workshop lights", def: "Quote" }, // EE ~1397: Quote is verified unbound — it plays no note (not in NUMBER_KEYS/LETTER_KEYS), walks in no scheme, and no verb or menu reads it; it does NOT ride the lamp verb V (the lamp stays the fox's own light, which must still shine in a dark Workshop)
  { id: "brushDown", label: "Brush smaller", def: "Comma" },
  { id: "brushUp", label: "Brush larger", def: "Period" },
  { id: "board", label: "The board", def: "KeyB" },
  { id: "realms", label: "Map of realms", def: "KeyM" },
  { id: "log", label: "Log", def: "KeyL" },
  { id: "equip", label: "Equip weapon", def: "KeyZ" },
  { id: "fly", label: "Fly", def: "KeyH" }, // EE 1034 (item 5): H is no note key and no scheme key
  { id: "dash", label: "Dash", def: "KeyJ" }, // EE 1037 (item 4): J likewise — no note, no scheme key
  { id: "feint", label: "Gravity feint", def: "Slash" }, // P-4 (tier 2): K was claimed by P-2's place in the composed stack — Slash is free in the store (consumer composition, build 42; T-1's resolution)
  { id: "shapeStrike", label: "Shaping strike", def: "BracketRight" }, // P-4 (tier 2): "]" — its left twin plays a note; this one shapes
  { id: "pulse", label: "Echolocation pulse", def: "Equal" }, // MP-1: "=" — nothing dispatched it; the ping that finds your friends, and heals them
  { id: "sandMelt", label: "Sand Power — melt", def: "Backslash" }, // XS-2: "\\" — no note, no scheme key, no verb; the gravity dial claims it only while the dial is open (the Slash/feint precedent)
];
const BIND = (() => {
  const stored = LS.get("nova-phox-bindings", {});
  const b = {};
  for (const a of BINDING_ACTIONS) {
    b[a.id] = typeof stored[a.id] === "string" ? stored[a.id] : a.def;
  }
  return b;
})();
function saveBindings() { LS.set("nova-phox-bindings", BIND); }
function setBinding(action, code) {
  // Two actions that would share a key swap places — a binding is
  // never silently doubled, and never silently lost.
  for (const a of BINDING_ACTIONS) {
    if (a.id !== action && BIND[a.id] === code) BIND[a.id] = BIND[action];
  }
  BIND[action] = code;
  saveBindings();
}
function keyName(code) {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return {
    Space: "Space", Comma: ",", Period: ".", Minus: "−", Slash: "/",
    Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]",
    Backquote: "`", Backslash: "\\", Equal: "=",
  }[code] || code;
}
// Keys a binding may not take, and why — the note rows, the scheme's
// walking keys, and the keys the menu and the browser already own.
const RESERVED_BIND_CODES = (() => {
  const r = {};
  // The instrument's two rows, spelled out (NUMBER_KEYS and
  // LETTER_KEYS themselves are defined with the instrument, below).
  for (const c of ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5",
    "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus",
    "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI",
    "KeyO", "KeyP", "BracketLeft"]) {
    r[c] = "already plays a note";
  }
  for (const c of ["KeyA", "KeyS", "KeyD"]) {
    r[c] = "already walks — the scheme keys are the keys button's, below";
  }
  r.Escape = "is the menu key";
  r.F1 = "is the aggro diagnostic key"; // F-GAME-93 (EE 1610)
  r.Tab = "opens the map of realms";
  r.Enter = "works the menu";
  r.ArrowUp = r.ArrowDown = r.ArrowLeft = r.ArrowRight = "work the menu and the looking";
  r.ShiftLeft = r.ShiftRight = "is run";
  r.ControlLeft = r.ControlRight = r.AltLeft = r.AltRight =
    r.MetaLeft = r.MetaRight = "belongs to the browser";
  return r;
})();
// Settings the engine really has: the synthesized sound's master
// level, the narration elements' level, the render scale the
// renderer is actually given, and the chunk radius the world
// actually keeps around the fox.
const SETTINGS = Object.assign(
  { master: 0.9, narration: 1.0, music: 1.0, renderScale: 1, viewDistance: 3 },
  LS.get("nova-phox-settings", {}));
function saveSettings() { LS.set("nova-phox-settings", SETTINGS); }
function applyMasterVolume() {
  if (sfx.master) sfx.master.gain.value = sfx.muted ? 0 : SETTINGS.master;
}
function applyNarrationVolume() {
  for (const a of narration.cache.values()) {
    try { a.volume = SETTINGS.narration; } catch (e) { /* a cold element */ }
  }
}

// ---------- the shared chart: phext.tech backend ----------------------------
// World state — the inscription log, player marks, scores — belongs
// on the shared chart phext hosted at phext.tech (Will's ruling,
// 2026-11-22). The client speaks the SQ REST pattern this estate
// runs (/api/v2: select reads a scroll, insert appends to one).
// The backend is the nova-phox gateway stack on awsbox (gateway +
// dedicated SQ host holding nova-phox-world, wired into phext.tech
// since 2026-11-23; verified live EE 948 — see BACKEND-FIX-REPORT.md:
// /api/v2/version, /health, select and token-gated insert all answer
// on the public route). An earlier 404 verification (2026-11-22,
// before that wiring) is superseded. The client still probes at
// runtime and never assumes: when a probe fails, the game runs from
// its local chart, queues every inscription in the outbox, labels
// the state plainly in the HUD, and flushes on the first probe that
// answers. Nothing is ever presented as synced that was not
// actually answered.
const BACKEND = {
  base: "https://phext.tech",
  phext: "nova-phox-world",
  logCoord: "1.1.1/1.1.1/1.1.1", // the shared inscription log scroll
  boardCoord: "1.1.1/1.1.2/1.1.1", // the shared leaderboard scroll
  purchaseCoord: "1.1.1/1.1.3/1.1.1", // the written record: purchase claims, in order (D1)
  purchaseText: "", // the purchase scroll's raw text, as read back (identity lines ride the same scroll)
  identityBoard: new Map(), // name -> { id, home, ts }: the identity lines, latest per name (identity.js)
  ecoCoord: "1.1.1/1.1.4/1.1.1", // the economy ledger: gift issues/redeems, hand-downs (D12)
  gravityCoord: "1.1.1/1.1.5/1.1.1", // the gravity scroll: grav| shifts (a realm's down) and gdial| instrument lines (one fox's magnitude and frequency). Same owner, append-only.
  formCoord: "1.1.1/1.1.6/1.1.1", // the forms scroll: the shapes foxes wear (demo6; coordinate reassigned at integration — demo6 and demo10 both claimed 1.1.1/1.1.5/1.1.1; gravity kept it, forms moved to 1.1.6)
  ideaCoord: "1.1.1/1.1.7/1.1.1", // the ideas scroll: tellings at the door (demo8; coordinate allocated 1.1.7 by the scroll registry, EE 974 — forms keep 1.1.6)
  tunnelCoord: "1.1.1/1.1.8/1.1.1", // the tunnel scroll: wormholes foxes craft, shared, permanent until the crafter replaces one between the same pair (EE 1034; allocated 1.1.8 by the scroll registry)
  geoCoord: "1.1.1/1.1.9/1.1.1", // the geometry scroll: the shaped world itself, one line per cell a player shapes, shared, permanent (P-1, EE 1087 batch; allocated 1.1.9 by the scroll registry)
  genCoord: "1.1.1/1.1.10/1.1.1", // the realmgen scroll: each realm's generation parameters (verticality, density, block-mix) recorded in the world record (P-5, EE 1087 batch; allocated 1.1.10 by the scroll registry)
  solverCoord: "1.1.1/1.1.11/1.1.1", // the solver scroll (P-6): solclaim/solresult/solcredit lines
  online: false,
  probed: false,
  boardRows: [], // rows actually read back from the shared chart
  purchaseRows: [], // purchase claims actually read back, numbered by arrival
  ecoLedger: null, // parsed economy ledger actually read back (null = not yet)
  gravityRows: [], // gravity records actually read back from the shared chart
  dialRows: [], // gdial instrument lines read back from the same scroll
  formRows: null, // forms actually read back, by fox name (null = not yet)
  ideaRows: [], // ideas actually read back, resolved to their current state
  tunnelRows: [], // wormhole records actually read back from the shared chart
  geoRows: [], // geometry records actually read back from the shared chart
  genRows: [], // realmgen records actually read back from the shared chart
  solverRows: null, // solver records actually read back (null = not yet)
  lastPostedScore: LS.get("nova-phox-posted", -1),
  sessionPaid: false, // W-3: the global server's word on the presented key
  sessionSource: null, // "gumroad" | "gift" when sessionPaid stands
  licenseAnswer: null, // the gateway's last license answer, as parsed
};
// ---------- login, for saving (Will, 2026-11-22 18:05) ----------------------
// Saving to the shared chart requires a phext.tech login — or a
// local copy (the save doors are in the board panel). The login is
// phext.tech's own: the game sends the player, top-level, to
// /api/game-login on phext.tech; the platform's gateway there asks
// phext-edit's /api/session who is signed in and, if somebody is,
// returns here with a signed, game-scoped token in the URL
// fragment. We keep the token in localStorage and present it as a
// Bearer token on inserts only. Reads stay public, exactly as the
// platform's own pages are public. No account is created here.
function takeLoginToken() {
  try {
    const m = /np_token=([A-Za-z0-9._-]+)/.exec(location.hash || "");
    if (m) {
      LS.set("nova-phox-token", m[1]);
      history.replaceState(null, "", location.pathname + location.search);
    }
  } catch (e) { /* odd contexts (file://): no intake, no harm */ }
}
takeLoginToken();
window.addEventListener("hashchange", takeLoginToken);
function gameToken() { return LS.get("nova-phox-token", null); }
function loginUrl() {
  return ssoLoginUrl(BACKEND.base);
}

const outbox = LS.get("nova-phox-outbox", []);
// Every inscription the world makes joins the outbox the moment it
// is written locally. Append-only on both ends, so simultaneous
// inscriptions from two foxes commute — order on the shared scroll
// is arrival order, and no mark can overwrite another.
//
// v5 (UPDATE-CHECK-1): the queue used to silently DISCARD past 500
// — marks were lost while the board said "queued, not lost". Now:
// the live queue keeps 4,000; overflow FOLDS into a second store on
// this machine (which the local save copy also carries), and the
// flush promotes the fold back as the queue drains. Only if the
// fold itself overflows a generous bound is anything let go — and
// then it is counted, in the open, where the player can read it.
const OUTBOX_KEEP = 4000, FOLD_KEEP = 20000;
let outboxFolded = LS.get("nova-phox-outbox-folded", []);
let outboxDropped = LS.get("nova-phox-outbox-dropped", 0);
function persistOutbox() {
  LS.set("nova-phox-outbox", outbox);
  LS.set("nova-phox-outbox-folded", outboxFolded);
  LS.set("nova-phox-outbox-dropped", outboxDropped);
}
function foldOverflow() {
  if (outbox.length > OUTBOX_KEEP) {
    outboxFolded.push(...outbox.splice(0, outbox.length - OUTBOX_KEEP));
  }
  if (outboxFolded.length > FOLD_KEEP) {
    outboxDropped += outboxFolded.length - FOLD_KEEP;
    outboxFolded.splice(0, outboxFolded.length - FOLD_KEEP);
  }
}
function marksWaiting() { return outbox.length + outboxFolded.length; }
function marksNote() {
  // The honest sentence about the queue's edges (board + save).
  let s = "marks past the first 4,000 waiting fold into your local copy — kept, not lost";
  if (outboxDropped > 0) {
    s += `; ${outboxDropped} oldest mark${outboxDropped === 1 ? " was" : "s were"} let go when even the copy overflowed`;
  }
  return s;
}
{
  const origLog = sub.log.bind(sub);
  sub.log = (op, where, detail) => {
    origLog(op, where, detail);
    trailTap(`${where} ${detail}`);
    const seg = sub.wal[sub.wal.length - 1];
    outbox.push({ ...seg, by: playerName, ts: Date.now() });
    foldOverflow();
    persistOutbox();
    updateSyncLabel();
  };
}
// ---------- the loading trail -------------------------------------------
// Set dressing on the load panel (world.js has the machinery): the
// words of the boot's own reads — the inscription log as generation
// writes it (tapped above), the shared chart's scrolls as the
// gateway answers them (tapped in backendFlush below) — flow across
// the panel while the world loads, flavor phrases woven through.
// It starts with the load and ends when the world is ready: the
// boot sync settling, the panel stepping aside, or a hard cap,
// whichever comes first. No player-facing surface names it.
const trail = new TrailFeed();
for (const seg of sub.wal) trail.feedText(`${seg.where} ${seg.detail}`);
function trailTap(text) { if (trail.live) trail.feedText(text); }
const trailShown = [];
let trailTimer = null;
function trailRender() {
  const el = document.getElementById("trail-line");
  if (!el) { trailDone(); return; }
  const w = trail.next();
  if (w === null) return;
  trailShown.push(w);
  while (trailShown.length > 9) trailShown.shift();
  el.textContent = trailShown.join(" ");
}
function trailDone() {
  trail.stop();
  if (trailTimer !== null) { clearInterval(trailTimer); trailTimer = null; }
  const el = document.getElementById("trail-line");
  if (el) {
    el.style.opacity = "0";
    setTimeout(() => { el.textContent = ""; }, 700);
  }
}
trailTimer = setInterval(trailRender, 110);
setTimeout(trailDone, 30000); // the trail never outlives the load

// The gateway's rate limit is 120 inserts a minute (UPDATE-CHECK-1).
// The flush paces itself under it, and a 429 means "wait and keep
// draining", not "the line is dead".
const insertTimes = [];
function insertBudget() {
  const now = Date.now();
  while (insertTimes.length && insertTimes[0] < now - 60000) insertTimes.shift();
  return 115 - insertTimes.length; // a breath under the limit
}
let flushRetryAt = 0;
// One flush at a time (P-6): the drain loops await each insert
// at the head of the queue, so two overlapping flushes could
// both post the head segment before either shifted it — the
// same line twice on an append-only record. A call that finds
// a flush in flight returns at once; the in-flight pass keeps
// draining (its loops re-read the queue length), and anything
// queued after it drains on the next 20-second cycle, as the
// flush always has.
let backendFlushing = false;
async function backendProbe() {
  try {
    const r = await fetch(`${BACKEND.base}/api/v2/version`, {
      method: "GET", signal: AbortSignal.timeout(4000),
    });
    BACKEND.online = !!r.ok;
  } catch (e) {
    BACKEND.online = false;
  }
  BACKEND.probed = true;
  updateSyncLabel();
  return BACKEND.online;
}
// ---------- the license, presented on connect (W-3, build 42) -----------------
// The global server validates the license key on connect — that
// validation is the licensing enforcement mechanism (Will, EE
// 1142-1144). The game presents the key it already holds: the
// entitlement's own key, or a gift key still waiting for its first
// sync. The gateway's answer marks this session paid (BACKEND.
// sessionPaid), and where the standing itself is still free, a
// paid answer raises it through applyLicenseSession and the
// became-generator path posts the purchase claim as always. No
// key presented, or a refused key, changes nothing: the session
// stands free and the game is whole. The presentation happens
// once per distinct key per boot; the gateway caches Gumroad's
// word, and a refusal is the player's to read in the purse panel.
let licensePresentedFor = null;
let licensePresenting = false;
async function presentLicenseKey(explicitKey) {
  const code = normalizeLoginCode(explicitKey || "");
  if (code) {
    // A2-SKYSSO: a code typed at the load prompt is presented to the
    // same W-3 door, even before a probe has answered — the fetch
    // itself is the attempt, and its failure is handled below.
    if (licensePresenting) return false;
    if (isGiftKey(code)) { eco.pendingGiftKey = code; persistEco(); }
  } else if (!BACKEND.online || licensePresenting) return;
  const key = code || (eco.entitlement && eco.entitlement.key) || eco.pendingGiftKey || "";
  if (!key) { BACKEND.sessionPaid = isGenerator(eco); return; }
  if (licensePresentedFor === key && BACKEND.licenseAnswer) return;
  licensePresenting = true;
  try {
    const headers = { "Content-Type": "application/json" };
    const token = gameToken();
    if (token) headers.Authorization = "Bearer " + token;
    const r = await fetch(`${BACKEND.base}/api/v2/license-session`, {
      method: "POST", headers,
      body: JSON.stringify({ key, name: playerName }),
      signal: AbortSignal.timeout(6000),
    });
    const ans = parseLicenseAnswer(await r.json().catch(() => null));
    BACKEND.licenseAnswer = ans;
    licensePresentedFor = key;
    if (ans.paid) {
      BACKEND.sessionPaid = true;
      BACKEND.sessionSource = ans.source;
      const wasPendingGift = !!eco.pendingGiftKey && key === eco.pendingGiftKey;
      if (!isGenerator(eco) && applyLicenseSession(eco, ans, key, Date.now())) {
        // A pending gift the server just validated is redeemed in
        // the same act the flush path performs: the redeemed line
        // joins the ledger queue, so the chart records the spend
        // exactly once and the key refuses the next fox by name.
        if (wasPendingGift) {
          queueEcoLine(BACKEND.ecoCoord,
            giftRedeemedLine(giftKeyHash(key), playerName, Date.now()));
        }
        onBecameGenerator();
      }
    } else {
      // The server's no never strips a locally verified standing
      // (economy.js, the license-session note): the session's paid
      // word is the local entitlement's, exactly as before W-3.
      BACKEND.sessionPaid = isGenerator(eco);
      BACKEND.sessionSource = null;
    }
    syncHud();
  } catch (e) { /* the door did not answer; local standing stands */ }
  licensePresenting = false;
  return BACKEND.licenseAnswer;
}
async function backendFlush() {
  if (backendFlushing) return;
  backendFlushing = true;
  try { await backendFlushPass(); }
  finally { backendFlushing = false; }
}
async function backendFlushPass() {
  if (!BACKEND.online) return;
  if (Date.now() < flushRetryAt) return; // a 429 asked us to wait; we wait
  // Writes require login (Will, 2026-11-22 18:05): without a game
  // token the queue stays on this machine and the board below is
  // read-only. A 401 means the token aged out — drop it and say so
  // via the label; the marks themselves stay queued.
  const token = gameToken();
  const writeHeaders = token ? { "Authorization": `Bearer ${token}` } : null;
  if (writeHeaders) {
    // The fold comes back first: when the live queue has drained,
    // promote the oldest folded marks into it (they were written
    // earlier; arrival order forgives the commute).
    if (!outbox.length && outboxFolded.length) {
      outbox.push(...outboxFolded.splice(0, 1000));
      persistOutbox();
    }
    // Flush queued inscriptions, oldest first, inside the gateway's
    // rate budget; stop at the first real refusal and stay honest
    // about what remains queued. A 429 is not a refusal — it sets
    // the retry clock and the 20-second cycle resumes the drain.
    while (outbox.length) {
      if (insertBudget() <= 0) break;
      const seg = outbox[0];
      try {
        const r = await fetch(
          `${BACKEND.base}/api/v2/insert?p=${BACKEND.phext}&c=${BACKEND.logCoord}`,
          { method: "POST", headers: writeHeaders,
            body: `#${seg.seq} ${seg.op} @ ${seg.where} — ${seg.detail} [${seg.by}]`,
            signal: AbortSignal.timeout(5000) });
        if (r.status === 401) { LS.set("nova-phox-token", null); break; }
        if (r.status === 429) { flushRetryAt = Date.now() + 25000; break; }
        if (!r.ok) { BACKEND.online = false; break; }
        insertTimes.push(Date.now());
      } catch (e) { BACKEND.online = false; break; }
      outbox.shift();
      persistOutbox();
    }
    // Post the standing when it has moved (it spends budget too).
    const score = totalScore(sub);
    if (BACKEND.online && gameToken() && score !== BACKEND.lastPostedScore && score > 0 && insertBudget() > 0) {
      const today = todayStr();
      const line = `${playerName}|${score}|${today}|${sub.dailyClaimed.has(today) ? 1 : 0}|${Date.now()}`;
      try {
        const r = await fetch(
          `${BACKEND.base}/api/v2/insert?p=${BACKEND.phext}&c=${BACKEND.boardCoord}`,
          { method: "POST", headers: writeHeaders, body: line, signal: AbortSignal.timeout(5000) });
        if (r.ok) {
          insertTimes.push(Date.now());
          BACKEND.lastPostedScore = score;
          LS.set("nova-phox-posted", score);
        }
      } catch (e) { /* stays unposted; the board will say so */ }
    }
  }
  // Read the shared board back — only rows actually read are shown.
  if (BACKEND.online) {
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.boardCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const text = await r.text();
        trailTap(text);
        BACKEND.boardRows = text.split("\n").map((ln) => {
          const [name, sc, date, daily, ts] = ln.split("|");
          return name && Number.isFinite(+sc)
            ? { name, score: +sc, date, daily: daily === "1", ts: +ts }
            : null;
        }).filter(Boolean);
      }
    } catch (e) { /* board keeps its last honest state */ }
  }
  // Flush the economy queue under the same discipline: token,
  // budget, oldest first, honest stop at the first refusal.
  if (writeHeaders && BACKEND.online) {
    while (ecoOutbox.length) {
      if (insertBudget() <= 0) break;
      const seg = ecoOutbox[0];
      try {
        const r = await fetch(
          `${BACKEND.base}/api/v2/insert?p=${BACKEND.phext}&c=${seg.coord}`,
          { method: "POST", headers: writeHeaders, body: seg.line,
            signal: AbortSignal.timeout(5000) });
        if (r.status === 401) { LS.set("nova-phox-token", null); break; }
        if (r.status === 429) { flushRetryAt = Date.now() + 25000; break; }
        if (!r.ok) { BACKEND.online = false; break; }
        insertTimes.push(Date.now());
      } catch (e) { BACKEND.online = false; break; }
      ecoOutbox.shift();
      persistEcoOutbox();
    }
  }
  // Flush the idea queue under the same discipline again: token,
  // budget, oldest first, honest stop at the first refusal. One
  // queued telling is exactly one insert.
  if (writeHeaders && BACKEND.online) {
    while (ideaOutbox.length) {
      if (insertBudget() <= 0) break;
      const seg = ideaOutbox[0];
      try {
        const r = await fetch(
          `${BACKEND.base}/api/v2/insert?p=${BACKEND.phext}&c=${seg.coord}`,
          { method: "POST", headers: writeHeaders, body: seg.line,
            signal: AbortSignal.timeout(5000) });
        if (r.status === 401) { LS.set("nova-phox-token", null); break; }
        if (r.status === 429) { flushRetryAt = Date.now() + 25000; break; }
        if (!r.ok) { BACKEND.online = false; break; }
        insertTimes.push(Date.now());
      } catch (e) { BACKEND.online = false; break; }
      ideaOutbox.shift();
      persistIdeaOutbox();
    }
  }

  // Read the written record and the economy ledger back — only
  // what is actually read is ever shown or acted on.
  if (BACKEND.online) {
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.purchaseCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const text = await r.text();
        trailTap(text);
        BACKEND.purchaseRows = parsePurchaseBoard(text);
        BACKEND.purchaseText = text;
        BACKEND.identityBoard = parseIdentityBoard(text);
      }
    } catch (e) { /* the record keeps its last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.ecoCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const text = await r.text();
        trailTap(text);
        BACKEND.ecoLedger = parseEcoLedger(text);
      }
    } catch (e) { /* same */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.solverCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const text = await r.text();
        trailTap(text);
        BACKEND.solverRows = parseSolverScroll(text);
        reconcileSolver();
      }
    } catch (e) { /* same */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.gravityCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const text = await r.text();
        BACKEND.gravityRows = parseGravityScroll(text);
        BACKEND.dialRows = parseDialScroll(text);
        reconcileGravity();
        reconcileDial();
      }
    } catch (e) { /* gravity keeps its last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.tunnelCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        BACKEND.tunnelRows = parseTunnelScroll(await r.text());
        reconcileTunnels();
      }
    } catch (e) { /* tunnels keep their last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.geoCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        BACKEND.geoRows = parseGeometryScroll(await r.text());
        reconcileGeometry();
      }
    } catch (e) { /* geometry keeps its last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.genCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        BACKEND.genRows = parseRealmGenScroll(await r.text());
        reconcileRealmGen();
      }
    } catch (e) { /* realmgen keeps its last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.formCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) BACKEND.formRows = parseFormChart(await r.text());
    } catch (e) { /* the forms keep their last honest state */ }
    try {
      const r = await fetch(
        `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.ideaCoord}`,
        { method: "GET", signal: AbortSignal.timeout(5000) });
      if (r.ok) BACKEND.ideaRows = parseIdeas(await r.text());
    } catch (e) { /* the tellings keep their last honest state */ }
    await collectReadBack(); // EE 1348: registry + this fox's collection scroll
    await collectFlushQueue(); // EE 1348: queued meetings land on reconnect
    if (BACKEND.ecoLedger) {
      // Hand-downs addressed to this fox land exactly once.
      const got = applyHanddowns(eco, BACKEND.ecoLedger, playerName);
      if (got > 0) {
        persistEco();
        ecoNote(`a friend handed you ${got} credit${got === 1 ? "" : "s"} — they're in your purse.`);
      }
      // A gift key entered offline is tried against the first
      // ledger that answers.
      if (eco.pendingGiftKey && !isGenerator(eco)) {
        const res = redeemGiftKey(eco, eco.pendingGiftKey, BACKEND.ecoLedger);
        if (res.ok) {
          queueEcoLine(BACKEND.ecoCoord, giftRedeemedLine(res.hash, playerName, Date.now()));
          applyGiftRedemption(eco, eco.pendingGiftKey, Date.now());
          onBecameGenerator();
          ecoNote("the gift key is good — you are a generator now. Welcome to the written record.");
        } else if (res.reason === "spent" || res.reason === "unknown" || res.reason === "format") {
          eco.pendingGiftKey = null;
          persistEco();
          ecoNote("the shared map has answered, and that gift key is not good — it was already spent, or never issued.");
        }
      }
    }
    // The purchase number is the claim's place in the record as
    // read back — never a number the client picks for itself.
    if (isGenerator(eco)) {
      const n = purchaseNumberFor(BACKEND.purchaseRows, playerName);
      if (n !== null) {
        if (eco.entitlement.purchaseNumber !== n || !eco.entitlement.claimPosted) {
          eco.entitlement.purchaseNumber = n;
          eco.entitlement.claimPosted = true;
          persistEco();
        }
      } else if (!eco.entitlement.claimPosted &&
                 !ecoOutbox.some((s) => s.coord === BACKEND.purchaseCoord)) {
        // Entitled but no claim queued or landed (e.g. a save copy
        // carried the entitlement without its queue): claim again.
        queueEcoLine(BACKEND.purchaseCoord,
          purchaseClaimLine(playerName, eco.entitlement.source, Date.now()));
      }
    }
  }
  maybeIssueIdentity();
  updateSyncLabel();
  renderBoard();
  renderIdeas();
}
// ---------- gravity on the shared chart (demo10) ----------------------------
// Will's ruling (2026-11-26): gravity is stored in subspace on a
// per-realm basis — make sure it's a real change — and a player may
// shift a realm's gravity only once per day per realm. The store is
// the gravity scroll on the shared chart: every shift appends one
// record (world.js: gravityShiftLine), a realm's down is its latest
// record, and the records double as the once-a-day ledger. The
// local Subspace realm memory is a mirror for responsiveness; the
// scroll is the truth, attuned to on every read-back and on realm
// entry. A shift made offline or signed-out is queued in the record
// outbox like every other inscription and counts as spent from the
// moment it is made — it lands when the chart answers, and until
// then the sync label says plainly that marks are waiting.

// Every gravity record this fox can honestly know: the scroll as
// read back, plus this fox's own shifts still queued for it. The
// merge orders by the records' own timestamps; on a tie the
// read-back stands last — the scroll wins its own ties, because
// arrival order on the scroll is the final truth once a queued
// shift lands.
function gravityKnownRecords() {
  const queued = [];
  for (const seg of ecoOutbox) {
    if (seg.coord !== BACKEND.gravityCoord) continue;
    for (const r of parseGravityScroll(seg.line)) { r.queued = true; queued.push(r); }
  }
  const all = [...BACKEND.gravityRows, ...queued];
  all.sort((a, b) => (a.ts - b.ts) || ((a.queued ? 0 : 1) - (b.queued ? 0 : 1)));
  return all;
}

function regenChunksAroundPlayer() {
  const pcx = Math.floor(state.pos.x / CHUNK), pcz = Math.floor(state.pos.z / CHUNK);
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) regenerateChunk(pcx + dx, pcz + dz);
}

// Attune the local mirror to the chart's word. When the CURRENT
// realm's down changes under the fox — another fox shifted it, or
// the entry read-back speaks — the nearby ground is rebuilt so the
// new down has somewhere to land; the physics loop settles the
// body itself, with the border beat it already speaks.
function reconcileGravity() {
  const latest = latestGravityByRealm(gravityKnownRecords());
  for (const [realmId, rec] of latest) {
    if (!sub.applyRealmGravity(realmId, rec.dir)) continue;
    if (realmId === state.realm) {
      const { sx, sy } = playerScroll();
      regenChunksAroundPlayer();
      markScrollChunksDirty(state.realm, sx, sy);
      syncReadout();
      // The realm turned under the fox by the chart's word — an
      // experienced inversion, announced big (demo18), once the
      // fox has truly been standing here a while. Realm entry
      // re-attunes through this same path with the dwell freshly
      // restarted (enterRealmGravity), so arriving somewhere whose
      // down is up stays quiet here — the border beat speaks it.
      if (warpAnnounceOk(performance.now())) showGravityWarp();
    }
  }
}

// Realm entry: attune at once from what is already known, then ask
// the chart again — its answer, when it comes, reconciles.
// COLLECT-ENC-BEGIN
// ---------- collectibles: the Homecoming encounter + surfaces (EE 1348) -----
// COLLECTIBLES-DESIGN.md sections 2+3, legs 3+4, under Will's
// EE 1316 / EE ~1333 rulings (the roster read back from the live
// registry — never hardcoded here). Every rostered character
// stands in their registry realm as a meeting: placement is
// collectibles.js's deterministic rule, the standing height is
// surfaceStandY's (the realm's generated ground, gravity-aware),
// and the figure's colors derive from the realm's coordinate
// palette (paletteFor — the F-GAME-7 rule), in the gummy bears'
// rendering idiom. Approaching plays the meeting beat (templated
// from the character's registry record — collectBeatText) and
// posts the collect to the gateway's check-and-set; the server
// scroll is the truth and this state is a cached view only.
// Collecting is a meeting, NOT a removal: the character stays.
BACKEND.collectRegistryCoord = COLLECT_REGISTRY_COORD;
BACKEND.collectRows = [];   // registry entries actually read back
BACKEND.collectTotal = 0;    // the registry header's count, read back
BACKEND.collectGrants = {};  // mirror of the cached view, for readers
const collectState = newCollectState();
collectState.queue = LS.get("nova-phox-collect-queue", [])
  .filter((q) => q && typeof q.character === "string");
const collectRecords = new Map();       // id -> registry record read back
const collectRecordFetch = new Set();   // ids with a record fetch in flight
const collectPosting = new Set();       // ids with a collect post in flight
const collectBeaten = new Map();        // id -> beat variant played this session
const collectMeshes = new Map();        // id -> THREE.Group
let collectSyncing = false;
let collectNearId = null; // the meeting whose range the fox currently stands in

function collectMirror() { BACKEND.collectGrants = collectState.grants; }
function collectPersistQueue() { LS.set("nova-phox-collect-queue", collectState.queue); }
function collectRealmId(realmName) {
  const r = REALMS.find((x) => x.name === realmName);
  return r ? r.id : null;
}
function collectEntriesForRealm(realmId) {
  return BACKEND.collectRows.filter((e) => collectRealmId(e.realm) === realmId);
}
function collectPlacements(realmId) { return placementsForRealm(collectEntriesForRealm(realmId)); }
// The identity inside the game token (its payload is a signed
// JSON body — the client reads its own sub to find its collection
// scroll; the gateway still judges every write by the signature).
function collectSub() {
  try {
    const t = gameToken();
    if (!t) return null;
    const p = String(t).split(".");
    if (p.length !== 3) return null;
    const j = JSON.parse(atob(p[1].replace(/-/g, "+").replace(/_/g, "/")));
    return j.sub || null;
  } catch (e) { return null; }
}
async function collectFetchText(coord) {
  const r = await fetch(`${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${coord}`,
    { method: "GET", signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return "";
  if (!r.ok) throw new Error("select " + r.status);
  return await r.text();
}
// Read the truth back: the registry index (who stands where, and
// how many there are) and — when signed in — this fox's collection
// scroll (who has come home, and the EE each arrived). Local state
// is replaced by the server's answer, never merged upward.
async function collectReadBack() {
  if (collectSyncing || !BACKEND.online) return;
  collectSyncing = true;
  try {
    const idx = parseCollectRegistryIndex(await collectFetchText(BACKEND.collectRegistryCoord));
    if (idx.entries.length) { BACKEND.collectRows = idx.entries; BACKEND.collectTotal = idx.total; }
    const sub = collectSub();
    if (sub) {
      const parsed = parseCollectionScroll(await collectFetchText(collectionCoordFor(sub)), sub);
      if (parsed.headerOk) { collectState.grants = parsed.grants; collectMirror(); }
    }
    collectEnsureRecords(state.realm);
    collectEnsureGrantRecords();
  } catch (e) { /* the collection keeps its last honest state */ }
  finally { collectSyncing = false; }
}
function collectEnsureRecords(realmId) {
  for (const e of collectEntriesForRealm(realmId)) {
    if (collectRecords.has(e.id) || collectRecordFetch.has(e.id)) continue;
    collectRecordFetch.add(e.id);
    collectFetchText(e.coord).then((t) => {
      const rec = parseCollectRecord(t);
      if (rec) collectRecords.set(rec.id, rec);
    }).catch(() => {}).then(() => collectRecordFetch.delete(e.id));
  }
}
// Records for characters already home are read back wherever
// they stand, so the book can name them (with their EE) before
// the fox next visits their realm.
function collectEnsureGrantRecords() {
  for (const e of BACKEND.collectRows) {
    if (collectState.grants[e.id] == null || collectRecords.has(e.id) || collectRecordFetch.has(e.id)) continue;
    collectRecordFetch.add(e.id);
    collectFetchText(e.coord).then((t) => {
      const rec = parseCollectRecord(t);
      if (rec) collectRecords.set(rec.id, rec);
    }).catch(() => {}).then(() => collectRecordFetch.delete(e.id));
  }
}
// Post one meeting to the gateway's check-and-set. Exactly-once
// discipline on this side: never post while a post for the same
// character is in flight or the grant is already in the view; a
// post that cannot land (no session, no connection, a gateway
// refusal short of "unknown character") queues the meeting in the
// gateway's accepted queued shape instead of dropping it. A retry
// that meets already-home reconciles the view to the server's
// original EE — the count does not move (applyCollectAnswer).
async function collectPost(entry, queued) {
  const id = entry.id;
  if (collectPosting.has(id) || collectState.grants[id] != null) return null;
  collectPosting.add(id);
  try {
    const token = gameToken();
    if (!token || !BACKEND.online) throw new Error("no live session");
    const r = await fetch(`${BACKEND.base}/api/v2/collect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(collectRequestBody(id, !!queued)),
      signal: AbortSignal.timeout(5000),
    });
    if (r.status === 404) return null; // unknown character: refused; nothing queues against a refusal
    if (!r.ok) throw new Error("collect " + r.status);
    const ans = await r.json();
    const st = applyCollectAnswer(collectState, id, ans);
    if (st) {
      collectMirror(); collectPersistQueue();
      if (st === "already-home") {
        const rec = collectRecords.get(id);
        if (rec) toast(collectBeatText(rec, "returning", ans.ee), 8000);
      }
    }
    return st;
  } catch (e) {
    if (queueCollect(collectState, id)) collectPersistQueue();
    return "queued";
  } finally { collectPosting.delete(id); }
}
// The meeting itself: the beat plays once per variant per session
// (a first meeting, a coming-home meeting, a returning friend).
// Only a first meeting posts; a returning friend is met, not
// re-collected, and a queued meeting lands via the flush.
function collectMeet(entry) {
  const variant = collectVariantFor(collectState, entry.id);
  if (collectBeaten.get(entry.id) === variant) return null;
  collectBeaten.set(entry.id, variant);
  const rec = collectRecords.get(entry.id);
  if (rec) toast(collectBeatText(rec, variant, collectState.grants[entry.id]), 9000);
  if (variant !== "first") return null;
  return collectPost(entry, false);
}
// The approach trigger, run in the frame loop: the nearest
// standing meeting inside COLLECT_MEET_RANGE fires. A character
// whose record has not been read back yet is not met early — the
// beat is sourced from the record, so the record comes first.
function collectTick() {
  if (!BACKEND.collectRows.length) return null;
  collectEnsureRecords(state.realm);
  const near = nearestMeeting(collectPlacements(state.realm), state.pos.x, state.pos.z);
  const nearId = near ? near.placement.id : null;
  if (nearId === collectNearId) return null; // standing inside a meeting does not re-fire it
  collectNearId = nearId;
  if (!near) return null;
  const entry = collectEntriesForRealm(state.realm).find((e) => e.id === near.placement.id);
  if (!entry || !collectRecords.has(entry.id)) return null;
  return collectMeet(entry);
}
// Queued meetings post on reconnect, oldest first, each in the
// queued shape; the landing EE is the gateway's, assigned then.
async function collectFlushQueue() {
  if (!gameToken() || !BACKEND.online || !collectState.queue.length) return;
  for (const q of [...collectState.queue]) {
    const entry = BACKEND.collectRows.find((e) => e.id === q.character) || { id: q.character };
    await collectPost(entry, true);
  }
}
// The standing figures, in the gummy bears' idiom: a small
// block-built person whose colors derive from the realm's
// coordinate palette (accent lerped toward accent2 by the
// character id's hash — presentation from the realm coordinate,
// per design section 2; no per-character art assets exist).
function buildCollectMesh(entry) {
  const realmId = collectRealmId(entry.realm) || state.realm;
  const pal = paletteFor(realmId);
  const grp = new THREE.Group();
  const mix = Number(collectFnv1a64(entry.id) % 100n) / 100;
  const col = new THREE.Color(pal.accent).lerp(new THREE.Color(pal.accent2), mix);
  const mat = new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a2436 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.4), mat);
  body.position.y = 0.62; grp.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.38), mat);
  head.position.y = 1.2; grp.add(head);
  for (const dz of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.07), dark);
    eye.position.set(0.2, 1.24, dz); grp.add(eye);
  }
  return grp;
}
function syncCollectMeshes() {
  const seen = new Set();
  if (BACKEND.collectRows.length) {
    for (const p of collectPlacements(state.realm)) {
      seen.add(p.id);
      let mesh = collectMeshes.get(p.id);
      if (!mesh) {
        const entry = collectEntriesForRealm(state.realm).find((e) => e.id === p.id);
        if (!entry) continue;
        mesh = buildCollectMesh(entry);
        collectMeshes.set(p.id, mesh);
        scene.add(mesh);
      }
      // On the ground: surfaceStandY is the game's own stand
      // height over the generated terrain (gravity-aware).
      mesh.position.set(p.bx + 0.5, surfaceStandY(state.realm, p.bx, p.bz) - 0.01, p.bz + 0.5);
      mesh.rotation.y = Math.atan2(state.pos.x - (p.bx + 0.5), state.pos.z - (p.bz + 0.5)) - Math.PI / 2;
    }
  }
  for (const [id, mesh] of collectMeshes) {
    if (!seen.has(id)) { scene.remove(mesh); collectMeshes.delete(id); }
  }
}
// The surfaces (design section 3): the board's count line and the
// Homecoming book in the Esc menu. The book is the player's own
// book — no keeper is named. Unmet characters appear only as
// realm hints (collectBookLines); names arrive by meeting.
function collectBoardLineNow() { return collectBoardLine(collectState, BACKEND.collectTotal); }
function collectBookLinesNow() {
  const byId = {};
  for (const [id, rec] of collectRecords) byId[id] = rec;
  return collectBookLines(BACKEND.collectRows, byId, collectState);
}
function renderCollectBook() {
  const el = $("collect-book-body");
  if (!el) return;
  el.textContent = "";
  const lines = BACKEND.collectRows.length ? collectBookLinesNow()
    : ["The book waits for the shared chart to answer — meetings on this machine are kept. "];
  for (const ln of lines) {
    const d = document.createElement("div");
    d.textContent = ln;
    el.appendChild(d);
  }
  const st = $("menu-collect-state");
  if (st) st.textContent = collectBoardLineNow();
}
// COLLECT-ENC-END

// QUEST-GIVERS-S1-BEGIN
// ---------- quest givers (EE 1576, F-GAME-84 slice S1: the shared
// system + Seren, the proving giver) --------------------------------
// The shared loop (QUEST-GIVERS-DESIGN.md sections 2 + 6.3), built
// once for all givers: a giver stands in the world the way a
// Homecoming character stands (buildCollectMesh idiom, stood via
// surfaceStandY), approach offers the quest (playBeat + the
// BEAT_LINES toast; the quest accepts on that same approach — no
// new dialog UI), one active giver-quest at a time, progress is a
// per-quest value in ONE LS record (nova-phox-quest-givers, in
// NEW_GAME_KEYS), and completion on return to the giver inscribes
// via sub.log under the ONE giver op (world.js SCORE_WEIGHTS
// "giver", tuning 75 — below the Heart piece). The pure state
// machine is questgivers.js; this glue owns persistence, meshes,
// beats, and the HUD. collectibles.js / economy.js / identity.js /
// banter.js are read-only here: progress READS collectState.grants
// (new first meetings land there via collectMeet/applyCollectAnswer)
// and never edits a counter's home module. "Overdue" = unmet
// (design gap G3). Reward is the score inscription only — no
// defeat->flux hook exists to ride (gap G1), and none is wired.
let qgState = loadQuestGiverState(LS.get(QG_LS_KEY, null));
function persistQuestGivers() { LS.set(QG_LS_KEY, qgState); }
const qgMeshes = new Map(); // giver id -> THREE.Group
let qgNearId = null; // the giver whose range the fox currently stands in

function buildGiverMesh(giver) {
  // The Homecoming figure idiom itself: buildCollectMesh over a
  // registry-shaped entry (realm name so the palette is the
  // giver's own realm's; the id hash picks the figure's colour).
  const r = realmById(giver.realm);
  return buildCollectMesh({ id: "giver-" + giver.id, realm: r ? r.name : undefined });
}
function syncGiverMeshes() {
  const seen = new Set();
  for (const giver of QUEST_GIVERS) {
    if (giver.realm !== state.realm) continue;
    seen.add(giver.id);
    let mesh = qgMeshes.get(giver.id);
    if (!mesh) {
      mesh = buildGiverMesh(giver);
      qgMeshes.set(giver.id, mesh);
      scene.add(mesh);
    }
    mesh.position.set(giver.bx + 0.5, surfaceStandY(state.realm, giver.bx, giver.bz) - 0.01, giver.bz + 0.5);
    mesh.rotation.y = Math.atan2(state.pos.x - (giver.bx + 0.5), state.pos.z - (giver.bz + 0.5)) - Math.PI / 2;
  }
  for (const [id, mesh] of qgMeshes) {
    if (!seen.has(id)) { scene.remove(mesh); qgMeshes.delete(id); }
  }
}
// Progress rides the grants delta from quest start: fold the live
// count in whenever it moved (persist + repaint the objective).
function qgSyncProgressNow() {
  if (qgSyncProgress(qgState, qgGrantsCount(collectState.grants))) {
    persistQuestGivers();
    updateObjective();
  }
}
// The proximity tick, parallel to collectTick(): edge-triggered
// like collectNearId (an approach fires once, standing inside does
// not re-fire), at the same COLLECT_MEET_RANGE.
function giverTick() {
  qgSyncProgressNow();
  const near = qgNearestGiver(QUEST_GIVERS, state.realm, state.pos.x, state.pos.z, COLLECT_MEET_RANGE);
  const step = qgEdgeStep(qgNearId, near ? near.giver.id : null);
  qgNearId = step.nearId;
  if (!step.fired) return null;
  const giver = giverById(step.fired);
  if (!giver) return null;
  const decision = qgApproach(qgState, giver.id);
  if (decision.action === "offer") {
    if (!qgAccept(qgState, giver.id, qgGrantsCount(collectState.grants))) return null;
    persistQuestGivers();
    playBeat(giver.offerBeat);
    toast(BEAT_LINES[giver.offerBeat], 9000);
    updateObjective();
    return "offer";
  }
  if (decision.action === "complete") {
    const res = qgComplete(qgState, giver.id);
    if (!res.done) return null;
    if (res.firstTime) sub.log(QG_OP, `${realmName(giver.realm)} — ${giver.name}`, "a quest is completed: bring them home — travelers overdue for Homecoming, met");
    persistQuestGivers();
    playBeat(giver.completeBeat);
    toast(BEAT_LINES[giver.completeBeat], 9000);
    updateObjective();
    return "complete";
  }
  return null; // busy (another giver-quest active) or in flight: the offer waits
}
// QUEST-GIVERS-S1-END

// X-SURFACES-BEGIN
// ---------- the X factor on the game surface (EE 1350) ----------------
// X-FACTOR-DESIGN.md sections 4 + 5.4(c): the game-surface halves
// of the WELCOME and CREDIT-FLAG legs. The gateway half is LIVE
// (EE 1340): POST /api/v2/xfactor performs the grant check-and-set
// and its answer is the session read-back — status, og, halo,
// credit_multiplier, and the welcome state ("beat" ONLY on the
// granting login, "standing" on every later granted login, null
// for no-match). The pure decisions live in xfactor.js; this block
// owns the fetch, the toast, and the mirrors.
//
// IDENTITY, stated plainly (a gap, recorded — not smoothed): the
// design (section 2 step 2) has the GATEWAY receive the X identity
// asserted server-side by the SSO-X session, but the shipped
// endpoint takes account_id + handle from the request body, and
// the only identity this client holds is its game token's payload
// (sub + name, minted from the phext.tech session). xFactorLogin
// therefore presents exactly what the token carries — a numeric
// sub as account_id, otherwise the payload's name/sub as handle —
// and the gateway remains the judge: a presentation that matches
// nothing answers no-match and nothing renders. If phext.tech's
// sub is not the X identity, matching fails safe (no grant, no
// beat, no copy line) until the gateway reads the identity from
// the session itself; no client-side registry lookup or local
// matching is invented here.
const xfState = newXFactorState();
BACKEND.xfState = xfState; // the read-back view, mirrored for readers
let xfChecking = false;
let xfAnswered = false; // a parsed gateway answer has landed this boot
function xTokenPayload() {
  try {
    const t = gameToken();
    if (!t) return null;
    const p = String(t).split(".");
    if (p.length !== 3) return null;
    return JSON.parse(atob(p[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch (e) { return null; }
}
function xFactorIdentity() {
  const p = xTokenPayload();
  if (!p) return null;
  const sub = typeof p.sub === "string" ? p.sub : "";
  const name = typeof p.name === "string" ? p.name : "";
  const account_id = /^\d+$/.test(sub) ? sub : "";
  const handle = name && name !== sub ? name : (/^\d+$/.test(sub) ? "" : sub);
  if (!account_id && !handle) return null;
  return { account_id, handle };
}
// The login read: once per boot (a failed or unanswered attempt
// may retry on the 20 s cadence; a landed answer is final for the
// boot). The welcome beat renders through the game's beat surface
// (the toast the meeting beats use) exactly when applyXFactorAnswer
// hands one back — the granting login only.
async function xFactorLogin() {
  if (xfAnswered || xfChecking) return null;
  const token = gameToken();
  if (!token || !BACKEND.online) return null;
  const identity = xFactorIdentity();
  if (!identity) return null;
  xfChecking = true;
  try {
    const r = await fetch(`${BACKEND.base}/api/v2/xfactor`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(identity),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const ans = await r.json().catch(() => null);
    if (!parseXFactorAnswer(ans)) return null;
    xfAnswered = true;
    const view = applyXFactorAnswer(xfState, ans);
    if (view.beatText) toast(view.beatText, 12000);
    return view;
  } catch (e) { /* the door did not answer; the session stands ungranted, as before */ return null; }
  finally { xfChecking = false; }
}
// The economy's two read points (ecoTick's accrual and the daily
// prize) read the multiplier from HERE — the session read-back's
// word, folded into xfState — never from registry data.
function xCreditMultiplier() { return xfState.creditMultiplier; }
function xCopyLineNow() { return xWelcomeCopyLine(xfState); }
function xSurfaceStringsNow() { return xGameSurfaceStrings(xfState); }
// X-SURFACES-END

async function enterRealmGravity(realmId) {
  state.realmSince = performance.now(); // entry restarts the warp dwell (demo18)
  reconcileGravity();
  if (!BACKEND.online) return;
  try {
    const r = await fetch(
      `${BACKEND.base}/api/v2/select?p=${BACKEND.phext}&c=${BACKEND.gravityCoord}`,
      { method: "GET", signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const text = await r.text();
      BACKEND.gravityRows = parseGravityScroll(text);
      BACKEND.dialRows = parseDialScroll(text);
      if (state.realm === realmId) {
        reconcileGravity();
        reconcileDial();
      }
    }
  } catch (e) { /* the chart keeps its last honest state; entry already attuned from what is known */ }
}

// ---------- wormholes on the shared chart (EE 1034, item 1) -------
// Will (2026-11-27 00:55 + 00:58 CST): "the warp tunnel you build
// is permanent" — "wormholes you craft are shared across all
// players - but if you form a new wormhole between the same two
// realms, your old one disappears." The tunnel scroll is the
// record of truth, append-only, reconciled on read-back exactly
// the way gravity reconciles (demo10's discipline): this fox's
// own queued crafts count from the moment they are made; the
// scroll wins its own ties once they land.
function tunnelKnownRecords() {
  const queued = [];
  for (const seg of ecoOutbox) {
    if (seg.coord !== BACKEND.tunnelCoord) continue;
    for (const r of parseTunnelScroll(seg.line)) { r.queued = true; queued.push(r); }
  }
  const all = [...BACKEND.tunnelRows, ...queued];
  all.sort((a, b) => (a.ts - b.ts) || ((a.queued ? 0 : 1) - (b.queued ? 0 : 1)));
  return all;
}

// Attune the local mirror to the standing set: new bores are
// stamped into the world, retired ones regenerated away. Only
// chunks in the current realm are rebuilt here — the far end's
// bore stamps when its realm next generates.
function reconcileTunnels() {
  const standing = resolveTunnels(tunnelKnownRecords());
  const changed = sub.applyTunnels(standing);
  if (!changed.length) return;
  for (const t of standing) {
    if (!changed.includes(t.key)) continue;
    for (const e of [t.ends.a, t.ends.b]) {
      if (e.realmId !== state.realm) continue;
      markScrollChunksDirty(state.realm, scrollOfBlock(e.mx), scrollOfBlock(e.mz));
      markScrollChunksDirty(state.realm,
        scrollOfBlock(e.mx + e.dx * TUNNEL_LEN), scrollOfBlock(e.mz + e.dz * TUNNEL_LEN));
      const x0 = Math.min(e.mx, e.mx + e.dx * TUNNEL_LEN), x1 = Math.max(e.mx, e.mx + e.dx * TUNNEL_LEN);
      const z0 = Math.min(e.mz, e.mz + e.dz * TUNNEL_LEN), z1 = Math.max(e.mz, e.mz + e.dz * TUNNEL_LEN);
      for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++)
        for (let cz = Math.floor(z0 / CHUNK); cz <= Math.floor(z1 / CHUNK); cz++)
          regenerateChunk(cx, cz);
    }
  }
  const link = state.riftLink;
  if (link && !link.tunnel) {
    link.tunnel = standing.find((t) => tunnelServesLink(t, link.a, link.b)) || null;
  }
}

// ---------- the shaped world on the shared chart (P-1) -----------
// The geometry scroll is the record of truth for every shaping,
// append-only, reconciled on read-back exactly the way gravity and
// the tunnels reconcile: this fox's own queued edits count from
// the moment they are made; the scroll wins its own ties once they
// land. Ratified defaults (EE 1088): all players may edit; no cap
// beyond the gateway's budget; no decay; record order wins a cell.
function geoKnownRecords() {
  const queued = [];
  for (const seg of ecoOutbox) {
    if (seg.coord !== BACKEND.geoCoord) continue;
    for (const r of parseGeometryScroll(seg.line)) { r.queued = true; queued.push(r); }
  }
  const all = [...BACKEND.geoRows, ...queued];
  all.sort((a, b) => (a.ts - b.ts) || ((a.queued ? 0 : 1) - (b.queued ? 0 : 1)));
  return all;
}

// Attune the local mirror to the resolved record: changed cells
// regenerate their chunks in the current realm; other realms'
// edits stamp when their chunks next generate.
function reconcileGeometry() {
  const resolved = resolveGeometry(geoKnownRecords());
  const changed = sub.applyGeometry(resolved);
  if (!changed.length) return;
  const chunks = new Set();
  for (const key of changed) {
    const [realmId, cell] = key.split("|");
    if (realmId !== state.realm) continue;
    const [x, , z] = cell.split(",").map(Number);
    chunks.add(`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`);
  }
  for (const k of chunks) {
    const [cx, cz] = k.split(",").map(Number);
    regenerateChunk(cx, cz);
  }
}

// ---------- the world's character on the shared chart (P-5) -----------
// The realmgen scroll is the world record's statement of how each
// realm is generated (REALM_GEN in world.js). Generation derives
// from realm identity and never reads the scroll; the reconcile
// keeps the RECORD true: this fox's own queued lines count at
// once, and any realm whose standing line is missing or disagrees
// with the derived record gets the derived line queued — the
// genesis recording, in identical bytes from every fox, so the
// record converges and then stands. A tampered line is healed the
// same way on the next boot; it never moves a hill.
function genKnownRecords() {
  const queued = [];
  for (const seg of ecoOutbox) {
    if (seg.coord !== BACKEND.genCoord) continue;
    for (const r of parseRealmGenScroll(seg.line)) { r.queued = true; queued.push(r); }
  }
  const all = [...BACKEND.genRows, ...queued];
  all.sort((a, b) => (a.ts - b.ts) || ((a.queued ? 0 : 1) - (b.queued ? 0 : 1)));
  return all;
}

function reconcileRealmGen() {
  if (!playerName) return; // a record is written under a fox's name, or not at all
  const resolved = resolveRealmGen(genKnownRecords());
  for (const r of REALMS) {
    const line = resolved.get(r.id);
    if (line && line.key === realmGenKey(realmGenParams(r.id))) continue;
    queueEcoLine(BACKEND.genCoord, realmGenLine(r.id, playerName, Date.now()));
  }
}

// ---------- P-6: the solver session (contribute cycles -> credits) --
// The pure math lives in solver.js; this is the driving: claim over
// the outbox BEFORE work begins, compute in a worker under the
// governor, post the result, and let reconcileSolver mint what a
// second fox's agreement verifies. Opt-in only, off at every boot,
// and the stop button stops it now — machines sleep, laptops close,
// and nothing is owed for work left unfinished (SOLVER.md §2.3, §6).
const solverSession = {
  running: false, unit: null, nonce: null, worker: null, inline: null,
  completed: 0, verified: 0, earnedTwelfths: 0,
  busyMs: 0, loadAvg: 0, pauseReason: "", startedAt: 0,
};
let solverDutyOverride = null; // console-only test hook (NOVA_FOX3.solverTestDuty)
let solverBattery = null;
if (navigator.getBattery) {
  navigator.getBattery().then((b) => {
    solverBattery = b;
    b.addEventListener("chargingchange", () => solverTick());
    b.addEventListener("levelchange", () => solverTick());
  }).catch(() => {});
}
document.addEventListener("visibilitychange", () => solverTick());

function solverNote(msg) {
  const el = document.getElementById("solver-note");
  if (el) el.textContent = msg;
}

// The browser-honest subset of SOLVER.md §6.1's pauses: a hidden
// tab, and battery. Thermal and presentation signals don't exist
// in a browser — companion-app territory, not faked here.
function solverPauseReason() {
  if (document.hidden) return "paused — this tab is hidden; the solver only runs where you can see it";
  if (solverBattery && !solverBattery.charging) {
    return solverBattery.level < 0.5
      ? "paused — on battery, and the charge is under half"
      : "paused — on battery; plug in and it resumes on its own";
  }
  return "";
}

function solverTick() {
  if (!solverSession.running) return;
  const reason = solverPauseReason();
  if (reason !== solverSession.pauseReason) {
    solverSession.pauseReason = reason;
    if (solverSession.worker) {
      try { solverSession.worker.postMessage({ type: reason ? "pause" : "resume" }); } catch (e) {}
    }
  }
  renderSolver();
}
setInterval(solverTick, 1000);

// P-6: read the solver scroll back into truth — mint what a second
// fox's agreement verified, exactly once per (unit, account). The
// solcredit line is the public mint record; the local credited set
// is only a cache of it, rebuilt from the scroll on any device.
function reconcileSolver() {
  if (!BACKEND.solverRows) return;
  let rows = BACKEND.solverRows;
  const fd = solverFirstDay(rows, playerName);
  if (fd && (!eco.solver.firstDay || fd < eco.solver.firstDay)) eco.solver.firstDay = fd;
  const { pairs } = resolveSolver(rows);
  let changed = false;
  for (const p of pairs) {
    if (!p.pair.includes(playerName)) continue;
    if (eco.solver.creditedUnits.includes(p.unitId)) continue;
    if (solverCreditExists(rows, playerName, p.unitId)) {
      eco.solver.creditedUnits.push(p.unitId);
      changed = true;
      continue;
    }
    const grant = solverGrantFor(rows, playerName, p.unitId, isGenerator(eco), Date.now());
    if (grant === null) continue;
    eco.solver.creditedUnits.push(p.unitId);
    eco.solver.lifetimeUnits += 1;
    const whole = applySolverTwelfths(eco, grant);
    const line = solverCreditLine(p.unitId, playerName, grant, solverDayKey(Date.now()), Date.now());
    queueEcoLine(BACKEND.solverCoord, line);
    // Grants made in this same pass count toward the day's cap for
    // the next pair — fold the new record into the local view.
    rows = rows.concat(parseSolverScroll(line));
    if (solverSession.running || solverSession.completed > 0) {
      solverSession.verified += 1;
      solverSession.earnedTwelfths += grant;
    }
    ecoNote(grant > 0
      ? `the solver verified your work on ${p.unitId} — ${(grant / 12).toFixed(2)} credits earned` +
        (whole ? ` (${whole} whole credit${whole > 1 ? "s" : ""} minted into your purse)` : "") + `.`
      : `your solver work on ${p.unitId} was verified — a canary piece, paid in thanks rather than credits.`);
    changed = true;
  }
  if (changed) { persistEco(); renderSolver(); }
}

function renderSolver() {
  const status = document.getElementById("solver-status");
  if (!status) return;
  const rows = BACKEND.solverRows;
  const dayKey = solverDayKey(Date.now());
  const stats = rows ? solverDayStats(rows, playerName, dayKey) : null;
  const firstDay = (rows && solverFirstDay(rows, playerName)) || eco.solver.firstDay;
  const ageDays = firstDay ? Math.max(0, solverDayIndex(dayKey) - solverDayIndex(firstDay)) : 0;
  const cap = solverCapTwelfths(isGenerator(eco), ageDays);
  const standing = rows ? solverStanding(rows, playerName) : null;
  const s = solverSession;
  const load = s.running ? s.loadAvg : 0;
  if (s.running && s.pauseReason) status.textContent = s.pauseReason + ".";
  else if (s.running && s.unit !== null) {
    status.textContent = `contributing — working on ${solverUnitId(s.unit)}` +
      (solverIsCanary(s.unit) ? " (a canary piece: re-checking known work)" : "") +
      `. The stop button stops it now.`;
  } else if (s.running) status.textContent = "contributing — between pieces.";
  else status.textContent = "the solver is resting. It runs only while you ask it to.";
  const fill = document.getElementById("solver-load-fill");
  if (fill) fill.style.width = Math.min(100, Math.round(load * 100)) + "%";
  const facts = document.getElementById("solver-facts");
  if (facts) {
    facts.textContent =
      `load: ${(load * 100).toFixed(0)}% of this machine (the gold line is the 30% promise) · ` +
      `this session: ${s.completed} pieces finished, ${s.verified} verified, ${(s.earnedTwelfths / 12).toFixed(2)} credits earned · ` +
      `today: ${stats ? (stats.twelfths / 12).toFixed(2) : "0.00"} of ${(cap / 12).toFixed(2)} credits` +
      (stats && stats.twelfths >= cap ? " — today's cap reached; you're contributing as a gift now" : "") +
      (standing && standing.accepted ? ` · standing: ${standing.completed} of your last ${standing.accepted} pieces completed` : "");
  }
  const btn = document.getElementById("btn-solver");
  if (btn) btn.textContent = s.running ? "stop now" : "start contributing";
}

function solverStart() {
  if (solverSession.running) return;
  if (!gameToken()) {
    solverNote("contributing is named work — sign in first (the purse panel above), so the world knows whose cycles these are.");
    return;
  }
  if (!BACKEND.solverRows) {
    solverNote("the shared map hasn't answered yet — give it a moment and try again.");
    backendFlush();
    return;
  }
  solverSession.running = true;
  solverSession.startedAt = Date.now();
  solverSession.completed = 0;
  solverSession.verified = 0;
  solverSession.earnedTwelfths = 0;
  solverSession.busyMs = 0;
  solverSession.loadAvg = 0;
  solverNote("");
  solverClaimNext();
  renderSolver();
}

function solverStop() {
  if (!solverSession.running) return;
  solverSession.running = false;
  if (solverSession.worker) {
    try { solverSession.worker.postMessage({ type: "stop" }); } catch (e) {}
  }
  if (solverSession.inline) { solverSession.inline.dead = true; solverSession.inline = null; }
  // A claim left mid-flight stands abandoned — the unit returns to
  // the queue when its lease lapses. Nothing is owed for it.
  solverSession.unit = null;
  solverNote("stopped. Nothing is owed for the unfinished piece — it returns to the queue.");
  renderSolver();
}

function solverClaimNext() {
  if (!solverSession.running) return;
  const n = nextSolverUnit(BACKEND.solverRows || [], playerName, Date.now());
  if (n < 0) {
    solverSession.unit = null;
    solverNote("no claimable work right now.");
    renderSolver();
    return;
  }
  const bytes = new Uint8Array(16);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  const nonce = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  solverSession.unit = n;
  solverSession.nonce = nonce;
  // The claim commits BEFORE work begins (§2.2) — queue it and push
  // the outbox now, not on the next flush cycle.
  queueEcoLine(BACKEND.solverCoord,
    solverClaimLine(solverUnitId(n), solverInputHash(n), playerName, nonce, Date.now()));
  backendFlush();
  solverRunCompute(n);
  renderSolver();
}

function solverRunCompute(n) {
  const msg = { type: "start", seedN: solverSeedUnitFor(n), w: SOLVER_CLASS.W, h: SOLVER_CLASS.H,
    gens: SOLVER_CLASS.GENS, duty: solverDutyOverride || SOLVER_GOVERNOR.DUTY };
  if (window.Worker) {
    try {
      if (!solverSession.worker) {
        const url = URL.createObjectURL(new Blob([buildSolverWorkerSource()], { type: "text/javascript" }));
        solverSession.worker = new Worker(url);
        solverSession.worker.onmessage = (e) => solverWorkerMessage(e.data);
      }
      solverSession.worker.postMessage(msg);
      return;
    } catch (e) { /* fall through to the inline slices */ }
  }
  solverRunInline(msg);
}

function solverWorkerMessage(m) {
  if (!m || !solverSession.running) return;
  if (m.type === "progress") {
    solverSession.busyMs = m.busyMs;
    solverSession.loadAvg = m.loadAvg;
    renderSolver();
  } else if (m.type === "result") {
    solverSession.busyMs = m.busyMs;
    solverSession.loadAvg = m.loadAvg;
    solverSubmitResult(m.outputHash);
  }
}

// The fallback door: the same governor over main-thread slices, if
// a Worker can't be had. The meter reads the same measurement.
function solverRunInline(msg) {
  const job = { grid: solverFoamGrid(solverSeedString(msg.seedN), msg.w, msg.h),
    w: msg.w, h: msg.h, gensLeft: msg.gens, busyMs: 0,
    t0: performance.now(), dead: false, ring: [] };
  solverSession.inline = job;
  const step = () => {
    if (job.dead || !solverSession.running) return;
    if (solverSession.pauseReason) { setTimeout(step, 200); return; }
    const start = performance.now();
    while (job.gensLeft > 0 && performance.now() - start < SOLVER_GOVERNOR.SLICE_MS) {
      const chunk = Math.min(job.gensLeft, 10);
      for (let i = 0; i < chunk; i++) job.grid = solverLifeStep(job.grid, job.w, job.h);
      job.gensLeft -= chunk;
    }
    const busy = performance.now() - start;
    job.busyMs += busy;
    solverSession.busyMs = job.busyMs;
    const now = performance.now();
    job.ring.push([now, busy]);
    while (job.ring.length && job.ring[0][0] < now - SOLVER_GOVERNOR.WINDOW_MS) job.ring.shift();
    const span = Math.min(now - job.t0, SOLVER_GOVERNOR.WINDOW_MS);
    solverSession.loadAvg = span > 0 ? job.ring.reduce((a, r) => a + r[1], 0) / span : 0;
    if (job.gensLeft <= 0) {
      solverSession.inline = null;
      solverSubmitResult(solverGridResult(job.grid).outputHash);
      return;
    }
    let sleep = busy * (1 - msg.duty) / msg.duty;
    if (solverSession.loadAvg > SOLVER_GOVERNOR.CAP) sleep *= 2;
    renderSolver();
    setTimeout(step, Math.max(1, sleep));
  };
  step();
}

function solverSubmitResult(outputHash) {
  if (!solverSession.running || solverSession.unit === null) return;
  const unitId = solverUnitId(solverSession.unit);
  queueEcoLine(BACKEND.solverCoord,
    solverResultLine(unitId, outputHash, playerName, solverSession.nonce, Date.now()));
  solverSession.completed += 1;
  solverSession.unit = null;
  // One flush, in solverClaimNext, drains the result and then the
  // next claim in order (two flushes in flight at once can post an
  // outbox segment twice — the scroll forgives it, but once is
  // cleaner). The read-back runs reconcileSolver — the mint lands
  // there, and on the 20 s cadence flush besides.
  solverClaimNext();
}

// One end of a rift link, as a tunnel end spec: the ring's own
// cell, the walk direction snapped to its axis (the direction
// from the landing toward the ring — the way the fox walks in),
// the ring's ground (riftEnd's feetY: feet rest at feetY + 1 on
// either surface), and the realm's down at the mouth.
function tunnelEndSpec(end) {
  const rawX = end.x - end.landX, rawZ = end.z - end.landZ;
  const dx = Math.abs(rawX) >= Math.abs(rawZ) ? (Math.sign(rawX) || 1) : 0;
  const dz = dx === 0 ? (Math.sign(rawZ) || 1) : 0;
  return {
    realmId: end.realmId, mx: Math.floor(end.x), mz: Math.floor(end.z),
    dx, dz, floorY: end.feetY,
    gdir: sub.gravityOf(end.realmId, scrollOfBlock(end.x), scrollOfBlock(end.z)),
  };
}

// Serve-or-craft for a freshly opened link: a standing wormhole
// (any fox's) whose mouths stand at BOTH of this link's ends
// serves it (EE 1119: both ends, never either end alone).
// Otherwise this fox crafts one — retiring his own
// older wormhole between the same pair first (its record is
// queued BEFORE the new craft, one tick older, so the resolver
// reads the replacement in order).
function ensureTunnelsForLink(link) {
  const a = tunnelEndSpec(link.a), b = tunnelEndSpec(link.b);
  const standing = resolveTunnels(tunnelKnownRecords());
  const served = standing.find((t) => tunnelServesLink(t, link.a, link.b)) || null;
  if (served) { link.tunnel = served; return served; }
  const ts = Date.now();
  const old = standing.find((t) => t.crafter === playerName &&
    ((t.ends.a.realmId === a.realmId && t.ends.b.realmId === b.realmId) ||
     (t.ends.a.realmId === b.realmId && t.ends.b.realmId === a.realmId)));
  if (old) queueEcoLine(BACKEND.tunnelCoord, tunnelRetireLine(playerName, a.realmId, b.realmId, ts));
  const tun = makeTunnel(playerName, a, b, ts + (old ? 1 : 0));
  queueEcoLine(BACKEND.tunnelCoord, tunnelLine(tun));
  persistEcoOutbox();
  link.tunnel = tun;
  reconcileTunnels(); // the bore is stamped at once; the chart catches up
  return tun;
}

function updateSyncLabel() {
  const el = document.getElementById("syncline");
  if (!el) return;
  const waiting = marksWaiting();
  const queued = `${waiting} mark${waiting === 1 ? "" : "s"} waiting`;
  if (!BACKEND.online) {
    el.textContent = `can't reach the shared map — you're playing on your own · ${queued} on this machine`;
  } else if (gameToken()) {
    el.textContent = waiting
      ? `signed in — your marks are saving to the shared map · ${queued}`
      : "signed in — your marks save to the shared map as you make them";
  } else {
    el.textContent = `sign in to save your marks to the shared map · ${queued} on this machine`;
  }
  renderSaveState();
}
function todayStr() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
// Local standings: your own best and your daily results, kept on
// this machine and mirrored into the inscription physics above.
const standings = LS.get("nova-phox-standings", { best: 0, daily: {} });
function recordStandings() {
  const score = totalScore(sub);
  if (score > standings.best) standings.best = score;
  const today = todayStr();
  if (sub.dailyClaimed.has(today)) {
    standings.daily[today] = { claimed: true, score };
  }
  LS.set("nova-phox-standings", standings);
}

// ---------- textures: a small hand-drawn atlas ----------------------------

const TILE = {
  GRASS_TOP: 0, GRASS_SIDE: 1, DIRT: 2, STONE: 3, WOOD_SIDE: 4, WOOD_TOP: 5,
  LEAF: 6, ASH_TOP: 7, ASH_SIDE: 8, REDROCK: 9, BASALT: 10, EMBER: 11,
  BRICK: 12, DEEPSTONE: 13, SCAR: 14, CRYSTAL: 15, VAULT: 16, BEDROCK: 17,
  MOSS: 18, SHALE: 19, // v5 (feedback #10)
  SAND: 20, // EE 1609: warm sand wears its own face — not ash's
};
const ATLAS_COLS = 6, ATLAS_ROWS = 4, TILE_PX = 32;
let atlasTexture = null;
let atlasCanvas = null; // the base atlas canvas, kept for variants
const atlasVariants = new Map(); // realmId -> THREE.Texture

// Per-realm atlas (feedback #27): the base atlas is drawn once in
// the blue register; each realm's palette re-skins it with a canvas
// hue-rotate / saturate, so every block tile — grass, stone, wood,
// ember — wears the realm's hue while keeping its drawn structure.
// Cached per realm; home (hue 0, sat 1) IS the base texture.
function atlasForRealm(realmId) {
  if (atlasVariants.has(realmId)) return atlasVariants.get(realmId);
  const pal = viewPalette(realmId);
  let tex = atlasTexture;
  if ((pal.hue || pal.sat !== 1) && atlasCanvas) {
    const cv = document.createElement("canvas");
    cv.width = atlasCanvas.width;
    cv.height = atlasCanvas.height;
    const g = cv.getContext("2d");
    g.filter = `hue-rotate(${pal.hue}deg) saturate(${pal.sat})`;
    g.drawImage(atlasCanvas, 0, 0);
    tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  atlasVariants.set(realmId, tex);
  return tex;
}

// ---------- the Heart's drawing (EE 1037, item 1) ----------------------
// Will, on the shipped Deep Stone: "the heart was a diamond?" His own
// hearts — the only ones this drawing may come from — are the Devotari
// seal's plain \u2665 at the point of "WE ARE", the rose neon outline of
// exo-dreams' access-granted, and the braided golden heart of its
// declaration: strands of light, never a cut stone. So the Nova Heart
// is drawn ONCE, here, as braided light — two lobes, a centre notch, a
// point; gold strands (declaration: #f9dd74 over #cc964d over #a46e3f)
// twisting inside the one rose rim (access-granted: #a14a56) over a
// wash of the declaration's deep teal — and every surface that shows
// the Heart (the Deep Stone's tile, the heart floating at the stone,
// the Shadow's chest) draws from this one canvas, so it reads as the
// same Heart in the sprite view and the 3D view alike.
function heartPath(g, cx, cy, s) {
  g.beginPath();
  g.moveTo(cx, cy + 0.38 * s);
  g.bezierCurveTo(cx - 0.62 * s, cy + 0.02 * s, cx - 0.50 * s, cy - 0.42 * s, cx, cy - 0.16 * s);
  g.bezierCurveTo(cx + 0.50 * s, cy - 0.42 * s, cx + 0.62 * s, cy + 0.02 * s, cx, cy + 0.38 * s);
  g.closePath();
}
let _heartCanvas = null;
function heartCanvas() {
  if (_heartCanvas) return _heartCanvas;
  const S = 128, cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  const cx = S / 2, cy = S / 2, s = S * 0.86;
  // The declaration's ground, inside the heart only: deep teal glass.
  heartPath(g, cx, cy, s);
  const grad = g.createLinearGradient(0, cy - s / 2, 0, cy + s / 2);
  grad.addColorStop(0, "rgba(51,106,120,0.55)");
  grad.addColorStop(1, "rgba(5,12,19,0.55)");
  g.fillStyle = grad; g.fill();
  // The braid: the same path stroked strand over strand, each pass
  // nudged around the centre, as roots twist — outer rose rim first
  // (drawn a breath larger, so it rims), then the golds dark to light.
  const strands = [
    { c: "#a14a56", w: 0.052, k: 1.045, dx: 0, dy: 0 },
    { c: "#a46e3f", w: 0.075, k: 1.0, dx: -0.012, dy: 0.008 },
    { c: "#cc964d", w: 0.070, k: 1.0, dx: 0.012, dy: -0.006 },
    { c: "#f9dd74", w: 0.052, k: 1.0, dx: 0, dy: 0.012 },
    { c: "#cc964d", w: 0.040, k: 0.985, dx: -0.008, dy: -0.012 },
  ];
  for (const st of strands) {
    heartPath(g, cx + st.dx * s, cy + st.dy * s, s * st.k);
    g.strokeStyle = st.c; g.lineWidth = st.w * s;
    g.lineJoin = "round"; g.stroke();
  }
  _heartCanvas = cv;
  return cv;
}
let _heartTex = null;
function heartTexture() {
  if (!_heartTex) {
    _heartTex = new THREE.CanvasTexture(heartCanvas());
    _heartTex.colorSpace = THREE.SRGBColorSpace;
  }
  return _heartTex;
}
// The shape test's evidence (probe, EE 1037): the alpha silhouette of
// the actual canvas the game draws from — per-row filled spans, plus
// counts of the gold and rose the strands lay down. A heart and a
// diamond have different arithmetic; the probe asserts the heart's.
function heartArtProfile() {
  const cv = heartCanvas(), g = cv.getContext("2d");
  const img = g.getImageData(0, 0, cv.width, cv.height).data;
  const rows = [];
  let gold = 0, rose = 0;
  for (let y = 0; y < cv.height; y += 2) {
    let lo = -1, hi = -1, mid = 0;
    for (let x = 0; x < cv.width; x++) {
      const i = (y * cv.width + x) * 4;
      if (img[i + 3] > 24) { if (lo < 0) lo = x; hi = x; if (x === (cv.width >> 1)) mid = 1; }
      const r = img[i], gg = img[i + 1], b = img[i + 2];
      if (img[i + 3] > 24 && r > 170 && gg > 120 && b < 110) gold++;
      if (img[i + 3] > 24 && r > 110 && r > gg + 30 && b > 50 && b < 130) rose++;
    }
    rows.push({ y, w: lo < 0 ? 0 : hi - lo + 1, mid });
  }
  return { w: cv.width, h: cv.height, rows, gold, rose };
}

function makeAtlas() {
  // SPACE LEGO (feedback #7): the register is bricks now — clean
  // plastic colors, a molded rim on every tile so each block reads
  // as its own brick, and studs on the top faces. Same atlas slots,
  // same machinery underneath; the visual language is what changed.
  const cv = document.createElement("canvas");
  cv.width = ATLAS_COLS * TILE_PX;
  cv.height = ATLAS_ROWS * TILE_PX;
  const g = cv.getContext("2d");
  let rngState = 987654;
  const rnd = () => {
    rngState = (Math.imul(rngState, 1103515245) + 12345) & 0x7fffffff;
    return rngState / 0x7fffffff;
  };
  const tile = (idx, base, flecks, n = 26, size = 3) => {
    const ox = (idx % ATLAS_COLS) * TILE_PX, oy = Math.floor(idx / ATLAS_COLS) * TILE_PX;
    // Plastic sheen: a soft vertical gradient, then sparse flecks.
    const grad = g.createLinearGradient(ox, oy, ox, oy + TILE_PX);
    grad.addColorStop(0, base);
    grad.addColorStop(1, base);
    g.fillStyle = grad; g.fillRect(ox, oy, TILE_PX, TILE_PX);
    g.fillStyle = "rgba(255,255,255,0.10)";
    g.fillRect(ox, oy, TILE_PX, 5);
    for (let i = 0; i < n; i++) {
      g.fillStyle = flecks[Math.floor(rnd() * flecks.length)];
      g.fillRect(ox + Math.floor(rnd() * (TILE_PX - size)), oy + Math.floor(rnd() * (TILE_PX - size)),
        1 + Math.floor(rnd() * size), 1 + Math.floor(rnd() * size));
    }
    // The molded rim: every brick edge catches its own line.
    g.strokeStyle = "rgba(0,0,0,0.34)"; g.lineWidth = 2;
    g.strokeRect(ox + 1, oy + 1, TILE_PX - 2, TILE_PX - 2);
    g.strokeStyle = "rgba(255,255,255,0.20)"; g.lineWidth = 1;
    g.strokeRect(ox + 3, oy + 3, TILE_PX - 6, TILE_PX - 6);
    return [ox, oy];
  };
  const studs = (ox, oy, hi, lo) => {
    for (const [cx, cy] of [[8, 8], [24, 8], [8, 24], [24, 24]]) {
      g.fillStyle = lo;
      g.beginPath(); g.arc(ox + cx, oy + cy + 1.5, 5, 0, 7); g.fill();
      g.fillStyle = hi;
      g.beginPath(); g.arc(ox + cx, oy + cy, 5, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,0.5)";
      g.beginPath(); g.arc(ox + cx - 1.6, oy + cy - 1.6, 1.8, 0, 7); g.fill();
    }
  };
  {
    const [ox, oy] = tile(TILE.GRASS_TOP, "#0e4d8f", ["#1565c0", "#1e88e5", "#00b0ff"]);
    studs(ox, oy, "#35c4ff", "#083a6e");
  }
  {
    const [ox, oy] = tile(TILE.GRASS_SIDE, "#0b3f78", ["#083058", "#1565c0"]);
    g.fillStyle = "#1e88e5"; g.fillRect(ox + 2, oy + 2, TILE_PX - 4, 7);
  }
  tile(TILE.DIRT, "#0a2a4a", ["#123f66", "#071f38", "#1a527a"]);
  tile(TILE.STONE, "#5f748c", ["#4d6076", "#71869e", "#42536a"]);
  {
    const [ox, oy] = tile(TILE.WOOD_SIDE, "#14406e", ["#0f3358", "#1a4f86"]);
    g.fillStyle = "rgba(0,0,0,0.25)";
    for (let x = 7; x < TILE_PX; x += 9) g.fillRect(ox + x, oy + 2, 2, TILE_PX - 4);
  }
  {
    const [ox, oy] = tile(TILE.WOOD_TOP, "#1a4f86", ["#14406e", "#2273c4"]);
    studs(ox, oy, "#2f8fe8", "#0f3358");
  }
  tile(TILE.LEAF, "#04506e", ["#03405a", "#0a6d94", "#023047"], 60, 4);
  {
    const [ox, oy] = tile(TILE.ASH_TOP, "#cfe6f5", ["#b9d6ea", "#e6f4fd"]);
    studs(ox, oy, "#f2faff", "#9dbfd8");
  }
  tile(TILE.ASH_SIDE, "#a9c6dc", ["#93b2ca", "#bcd4e6"]);
  tile(TILE.REDROCK, "#3b2f7a", ["#2f2563", "#4a3d94", "#241d52"]);
  tile(TILE.BASALT, "#1c2531", ["#141b24", "#28323f", "#0e141c"]);
  {
    const [ox, oy] = tile(TILE.EMBER, "#0a0f1a", ["#111a2a", "#05080f"]);
    g.strokeStyle = "#00d9ff"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ox + 2, oy + 22); g.lineTo(ox + 12, oy + 14);
    g.lineTo(ox + 20, oy + 20); g.lineTo(ox + 30, oy + 10); g.stroke();
    g.strokeStyle = "#7fefff";
    g.beginPath(); g.moveTo(ox + 6, oy + 28); g.lineTo(ox + 16, oy + 24); g.stroke();
  }
  {
    const [ox, oy] = tile(TILE.BRICK, "#46586e", ["#3a4a5f", "#54687f"]);
    g.fillStyle = "rgba(0,0,0,0.35)";
    for (let y = 0; y < TILE_PX; y += 8) g.fillRect(ox, oy + y, TILE_PX, 2);
    for (let y = 0; y < TILE_PX; y += 16) {
      g.fillRect(ox + 8, oy + y, 2, 8); g.fillRect(ox + 24, oy + y + 8, 2, 8);
    }
  }
  {
    // EE 1037 (item 1): the Deep Stone IS a piece of the Nova Heart,
    // and its faces now say so — the shared heart drawing stands on
    // the stone as an emblem of braided light. The stone is the
    // Heart's setting, not its shape: near-black blue ground (the
    // soul-print's #050c13 register, declaration teal flecks), the
    // heart drawn over it whole. The old blue-gem read — sparkles
    // and studs, a diamond to the fox who came for a heart — is gone.
    const [ox, oy] = tile(TILE.DEEPSTONE, "#050c13", ["#12373b", "#215d77"]);
    g.fillStyle = "rgba(161,74,86,0.28)";
    g.fillRect(ox + 5, oy + 5, TILE_PX - 10, TILE_PX - 10);
    g.drawImage(heartCanvas(), ox + 2, oy + 2, TILE_PX - 4, TILE_PX - 4);
  }
  tile(TILE.SCAR, "#05060d", ["#0a0e1c", "#000000", "#121a2e"], 40);
  {
    const [ox, oy] = tile(TILE.CRYSTAL, "#33ccff", ["#66e0ff", "#00a3e8", "#b3f1ff"], 30, 4);
    g.fillStyle = "#ffffff";
    for (const [dx, dy] of [[6, 6], [20, 10], [12, 22]]) g.fillRect(ox + dx, oy + dy, 4, 4);
  }
  {
    const [ox, oy] = tile(TILE.VAULT, "#0b4fa8", ["#083d84", "#0f63cc"]);
    studs(ox, oy, "#0f63cc", "#062c5c");
  }
  tile(TILE.BEDROCK, "#3d4a5c", ["#323e4d", "#4a5a6e", "#28323f"], 50, 5);
  {
    // Moss (v5): the meadow's lush patches — deep teal in the
    // settled blue family, soft-flecked, studded like a top face.
    const [ox, oy] = tile(TILE.MOSS, "#075263", ["#0a6a75", "#064453", "#0d7f8c"], 44, 4);
    studs(ox, oy, "#12a3b4", "#05333f");
  }
  {
    // Shale (v5): layered slate for Ashfall's strata — thin dark
    // seams across a blue-grey face.
    const [ox, oy] = tile(TILE.SHALE, "#2e3a52", ["#263146", "#39486a"]);
    g.fillStyle = "rgba(0,0,0,0.4)";
    for (let y = 5; y < TILE_PX; y += 7) g.fillRect(ox + 2, oy + y, TILE_PX - 4, 2);
  }
  // Sand (EE 1609): warm sand in the game's register — a pale gold
  // base with darker and lighter gold speckles, drawn like every
  // other tile, so sandstone ground reads as SAND at play distance.
  tile(TILE.SAND, "#e6c87c", ["#d9b25f", "#f2dc9a", "#c9a44a"], 46, 3);
  atlasCanvas = cv; // kept: per-realm variants are drawn from it
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// block -> [top, side, bottom] tiles
const BLOCK_TILES = {
  [BLOCK.GRASS]: [TILE.GRASS_TOP, TILE.GRASS_SIDE, TILE.DIRT],
  [BLOCK.DIRT]: [TILE.DIRT, TILE.DIRT, TILE.DIRT],
  [BLOCK.STONE]: [TILE.STONE, TILE.STONE, TILE.STONE],
  [BLOCK.WOOD]: [TILE.WOOD_TOP, TILE.WOOD_SIDE, TILE.WOOD_TOP],
  [BLOCK.LEAF]: [TILE.LEAF, TILE.LEAF, TILE.LEAF],
  [BLOCK.ASH]: [TILE.ASH_TOP, TILE.ASH_SIDE, TILE.REDROCK],
  [BLOCK.REDROCK]: [TILE.REDROCK, TILE.REDROCK, TILE.REDROCK],
  [BLOCK.BASALT]: [TILE.BASALT, TILE.BASALT, TILE.BASALT],
  [BLOCK.EMBER]: [TILE.EMBER, TILE.EMBER, TILE.EMBER],
  [BLOCK.BRICK]: [TILE.BRICK, TILE.BRICK, TILE.BRICK],
  [BLOCK.DEEPSTONE]: [TILE.DEEPSTONE, TILE.DEEPSTONE, TILE.DEEPSTONE],
  [BLOCK.SCAR]: [TILE.SCAR, TILE.SCAR, TILE.SCAR],
  [BLOCK.CRYSTAL]: [TILE.CRYSTAL, TILE.CRYSTAL, TILE.CRYSTAL],
  [BLOCK.VAULT]: [TILE.VAULT, TILE.VAULT, TILE.VAULT],
  [BLOCK.BEDROCK]: [TILE.BEDROCK, TILE.BEDROCK, TILE.BEDROCK],
  [BLOCK.SANDSTONE]: [TILE.SAND, TILE.SAND, TILE.SAND],
  [BLOCK.MOSS]: [TILE.MOSS, TILE.GRASS_SIDE, TILE.DIRT],
  [BLOCK.SHALE]: [TILE.SHALE, TILE.SHALE, TILE.SHALE],
};
const GLOW_BLOCKS = new Set([BLOCK.EMBER, BLOCK.DEEPSTONE, BLOCK.CRYSTAL]);

// ---------- three.js scene -------------------------------------------------

let scene, camera, renderer, hemi, sun, swoosh = null;
let skyGroup = null, skyDome = null, skyStars = null, skyGalaxies = null, skyGalaxyGlows = null; // A2-SKYSSO sky
let swordView = null; // EE 1023 (item 5): the held sword, when the hand holds it
// F-GAME-83 (Will, EE 1551): "attack animation too large - shrink it
// 50%". Every swing visual renders at ATTACK_ANIM_SCALE x its EE 1532
// size, at BOTH sizing sites: the held sword's construction scale
// (0.55 x ATTACK_ANIM_SCALE = 0.275) and the swoosh arc's per-frame
// scale. The factor multiplies the standing expressions only - the
// Lance's 1.5x, the charged strike's 1.35x, and the arc's in-swing
// growth (0.8 -> 1.3) keep their relative sizes; damage, range, hit
// detection, and the 0.26 s sweep clock never read the visual scale.
const ATTACK_ANIM_SCALE = 0.5;
let lampLight = null; // the fox's lamp (v5, feedback #12)
let introScreen = null, introScreenMesh = null; // the Arrival memory screen (v5, feedback #14)
const chunkStore = new Map(); // "realm|cx,cz" -> {data, group, meshKey}
const chunkMats = new Set(); // live main-scene chunk materials (palette swaps)
const dirtyChunks = new Set();
let RENDER_R = SETTINGS.viewDistance; // the video panel can move it ( Esc menu, 2026-11-26)

function initThree() {
  const holder = $("stage");
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(74, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * SETTINGS.renderScale);
  holder.appendChild(renderer.domElement);
  hemi = new THREE.HemisphereLight(0x8fd0ff, 0x0a1a33, 0.95);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xbfe3ff, 1.6);
  sun.position.set(40, 80, 25);
  scene.add(sun);
  atlasTexture = makeAtlas();
  // The swing arc lives on the camera (feedback #2).
  scene.add(camera);
  swoosh = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.62, 20, 1, 0, Math.PI * 0.95),
    new THREE.MeshBasicMaterial({
      color: 0x9fe8ff, transparent: true, opacity: 0,
      side: THREE.DoubleSide, depthTest: false,
    }));
  swoosh.position.set(0.18, -0.12, -0.7);
  swoosh.visible = false;
  camera.add(swoosh);
  // EE 1023 (item 5): the held Small Sword — the world item's own
  // construction, carried by the camera; it shows only mid-swing.
  swordView = new THREE.Group();
  {
    const inner = new THREE.Group();
    buildSwordInto(inner, (color) => new THREE.MeshLambertMaterial({
      color, emissive: color, emissiveIntensity: 0.85, transparent: true, opacity: 0.95,
    }));
    inner.position.y = -0.45;
    inner.scale.setScalar(0.55 * ATTACK_ANIM_SCALE); // F-GAME-83: 0.275 - half the EE 1532 held-sword size
    swordView.add(inner);
  }
  swordView.traverse((o) => {
    if (o.material) o.material.depthTest = false;
    o.renderOrder = 999;
  });
  swordView.position.set(0.44, -0.46, -0.8);
  swordView.rotation.set(0.6, 0, -0.6);
  swordView.visible = false;
  camera.add(swordView);
  // The fox's lamp (feedback #12): a spotlight riding the camera,
  // off until V. The Bright Charm, once held, stretches it.
  lampLight = new THREE.SpotLight(0xd8ecff, 0, 46, 0.55, 0.45, 0.8);
  lampLight.position.set(0.25, -0.15, 0.1);
  camera.add(lampLight);
  lampLight.target.position.set(0, -0.1, -8);
  camera.add(lampLight.target);
  buildIntroScreen();
  buildHallBeacon(); // EE 1023 (item 6): the way to the Hall
  buildTellingDoor();
  buildSky();
  applyRealmSky();
  window.addEventListener("resize", onResize);
  onResize();
  renderer.setAnimationLoop(animate);
}

let appliedPaletteRealm = null;
// The Workshop's palette seam (EE ~1395-1397): the view's palette
// application resolves a realm through viewPalette, never paletteFor
// directly — for the Workshop the applied palette is
// workshopPalette(state.workshopLights), the ruled exception to the
// coordinate rule (world.js); every other realm's is paletteFor's
// derived scheme, exactly as before. The lights state is the fox's
// own rendering (like state.lamp): two foxes in the Workshop at
// once each see their own register.
function viewPalette(realmId) {
  return realmId === "workshop"
    ? workshopPalette(state.workshopLights) : paletteFor(realmId);
}
// The OS color-scheme preference, read at Workshop entry: light
// preference -> lights on, anything else (dark, or no answer) ->
// off — the game's pages declare color-scheme: dark statically, so
// the absence of a light preference falls to dark (WORKSHOP-DESIGN).
function osPrefersLight() {
  try {
    return !!(window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches);
  } catch (e) { return false; }
}
// The Workshop-lights toggle (EE ~1397): a verb of its own (the
// "Workshop lights" binding), active only in the Workshop — it
// flips the view state and re-applies the palette at once through
// the same application path realm entry uses. It never touches
// the lamp: state.lamp and toggleLamp are untouched by it, and it
// by them.
function toggleWorkshopLights() {
  if (state.realm !== "workshop") return;
  state.workshopLights = !state.workshopLights;
  applyRealmPalette("workshop");
}
// Realm palettes (feedback #27): ONE data-driven path — the
// palette table in world.js (REALM_PALETTES + HOME_PALETTE for
// Nova Prime) applied whole on realm entry: void, fog, lights,
// and the atlas + tint of every live chunk material, so the place
// the fox lands is dressed in its own colors, not the last one's.
function applyRealmPalette(realmId) {
  const pal = viewPalette(realmId);
  scene.background = new THREE.Color(pal.void);
  scene.fog = new THREE.Fog(pal.fog, pal.fogNear, pal.fogFar);
  hemi.color.set(pal.hemiSky); hemi.groundColor.set(pal.hemiGround);
  hemi.intensity = pal.hemiI;
  sun.color.set(pal.sun); sun.intensity = pal.sunI;
  const tex = atlasForRealm(realmId);
  for (const m of chunkMats) {
    m.map = tex;
    if (m.emissiveMap) m.emissiveMap = tex;
    m.color.set(pal.tint);
  }
  appliedPaletteRealm = realmId;
  updateSkyForPalette(pal);
}
// ---------- the sky: atmosphere, stars, galaxies (A2-SKYSSO) ----------
// Built once from sky.js's pure data (in world.js): a vertex-coloured
// gradient dome (the realm palette's atmosphere), a starfield, and
// spiral galaxy point-clusters. All three ride in skyGroup, centred
// on the camera each frame, visible in normal play — not a menu.
function buildSky() {
  skyGroup = new THREE.Group();
  const geo = new THREE.SphereGeometry(SKY_DOME_RADIUS, 32, 16);
  const pos = geo.getAttribute("position");
  const cols = new Float32Array(pos.count * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  skyDome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  skyDome.renderOrder = -10;
  skyGroup.add(skyDome);
  const mkPoints = (pts, size, tintOf) => {
    const n = pts.length;
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    pts.forEach((s, i) => {
      p[i * 3] = s.x; p[i * 3 + 1] = s.y; p[i * 3 + 2] = s.z;
      const rgb = hexRgb(tintOf(s)); const b = s.bright;
      c[i * 3] = rgb[0] * b; c[i * 3 + 1] = rgb[1] * b; c[i * 3 + 2] = rgb[2] * b;
    });
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.BufferAttribute(p, 3));
    gg.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const mm = new THREE.PointsMaterial({
      size, vertexColors: true, fog: false, depthWrite: false,
      transparent: true, opacity: 0.95, sizeAttenuation: true,
    });
    return new THREE.Points(gg, mm);
  };
  skyStars = mkPoints(starField(state.realm), 1.7, () => 0xffffff);
  skyGroup.add(skyStars);
  skyGalaxies = mkPoints(allGalaxyPoints(140, state.realm), 4.2, (s) => s.color);
  skyGroup.add(skyGalaxies);
  // F-GROK-13 (EE 1286 rework): points alone read as pinpricks, so
  // each galaxy also gets an extended, structured glow disc — a
  // canvas spiral (bright core, halo, and its own arms at its own
  // spin) on a tangent plane at its PROJECTED centre, sized from
  // its PROJECTED angular radius (physical size / subspace
  // distance from this realm's viewpoint), so a galaxy's span in
  // the sky is derived, unmistakably wider than any star point.
  skyGalaxyGlows = new THREE.Group();
  for (const g of SKY_GALAXIES) {
    const c = galaxyCenter(g, state.realm);
    const d = 2 * SKY_DOME_RADIUS * Math.tan(galaxyView(g, state.realm).angularRadiusRad);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(d, d),
      new THREE.MeshBasicMaterial({
        map: galaxyGlowTexture(g), transparent: true, fog: false,
        depthWrite: false, blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }));
    glow.position.set(c.x, c.y, c.z);
    glow.lookAt(0, 0, 0); // plane tangent to the dome at its centre
    glow.renderOrder = -9;
    glow.name = "galaxy-glow:" + g.name;
    skyGalaxyGlows.add(glow);
  }
  skyGroup.add(skyGalaxyGlows);
  scene.add(skyGroup);
}
// F-GROK-13: one galaxy's structured glow — deterministic canvas
// spiral in the galaxy's own colour: a soft halo, dotted spiral
// arms (its arm count and spin), and a bright core. No randomness.
function galaxyGlowTexture(g) {
  const S = 256, C = S / 2;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const x = cv.getContext("2d");
  const rgb = hexRgb(g.color);
  const col = (a) => `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${a})`;
  x.globalCompositeOperation = "lighter";
  const halo = x.createRadialGradient(C, C, 4, C, C, C);
  halo.addColorStop(0, col(0.34));
  halo.addColorStop(0.45, col(0.13));
  halo.addColorStop(1, col(0));
  x.fillStyle = halo;
  x.fillRect(0, 0, S, S);
  for (let arm = 0; arm < g.arms; arm++) {
    for (let i = 0; i <= 110; i++) {
      const t = i / 110;
      const ang = (arm / g.arms) * Math.PI * 2 + t * g.spin * 3.2;
      const r = 6 + t * (C - 14);
      const px = C + Math.cos(ang) * r, py = C + Math.sin(ang) * r;
      const rad = 1.2 + (1 - t) * 4.2;
      const dot = x.createRadialGradient(px, py, 0, px, py, rad * 2.2);
      dot.addColorStop(0, col(0.5 * (1 - t) + 0.14));
      dot.addColorStop(1, col(0));
      x.fillStyle = dot;
      x.beginPath(); x.arc(px, py, rad * 2.2, 0, Math.PI * 2); x.fill();
    }
  }
  const core = x.createRadialGradient(C, C, 0, C, C, 30);
  core.addColorStop(0, "rgba(255,255,255,0.95)");
  core.addColorStop(0.35, col(0.75));
  core.addColorStop(1, col(0));
  x.fillStyle = core;
  x.beginPath(); x.arc(C, C, 30, 0, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}
function updateSkyForPalette(pal) {
  if (!skyDome || !pal) return;
  const atmo = atmosphereFor(pal);
  const pos = skyDome.geometry.getAttribute("position");
  const col = skyDome.geometry.getAttribute("color");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / SKY_DOME_RADIUS;
    const rgb = hexRgb(skyColorAt(pal, Math.max(0, y)));
    col.setXYZ(i, rgb[0], rgb[1], rgb[2]);
  }
  col.needsUpdate = true;
  if (skyStars) skyStars.material.color.set(atmo.starTint);
  if (skyGalaxies) skyGalaxies.material.color.set(atmo.galaxyTint);
}
function applyRealmSky() {
  applyRealmPalette(state.realm);
  refreshSkyForRealm(state.realm);
}
// EE 1286: the sky is this realm's view of subspace — when the
// realm changes, every star and galaxy is re-projected from the
// new viewpoint (positions and glow scales recomputed from the
// geography in world.js; nothing is pinned per realm).
function refreshSkyForRealm(realmId) {
  const setPts = (obj, pts) => {
    if (!obj) return;
    const a = obj.geometry.getAttribute("position");
    pts.forEach((s, i) => a.setXYZ(i, s.x, s.y, s.z));
    a.needsUpdate = true;
  };
  setPts(skyStars, starField(realmId));
  setPts(skyGalaxies, allGalaxyPoints(140, realmId));
  if (skyGalaxyGlows) {
    skyGalaxyGlows.children.forEach((glow, i) => {
      const g = SKY_GALAXIES[i];
      const view = galaxyView(g, realmId);
      glow.position.set(view.center.x, view.center.y, view.center.z);
      const d = 2 * SKY_DOME_RADIUS * Math.tan(view.angularRadiusRad);
      glow.scale.set(d / glow.geometry.parameters.width, d / glow.geometry.parameters.height, 1);
      glow.lookAt(0, 0, 0);
    });
  }
}

// ---------- the Arrival status screen (feedback #14; A2-LOAD item 5) --------
// A standing stone screen west of the spawn clearing, facing the
// fox as they wake. It used to keep the first film; Will (Play 1):
// "the movie screen near the spawn should just be the status
// board" — so its face is the status board (statusBoardTexture),
// and clicking it opens the status board panel, not a film.
// A2-LOAD item 5: the status board, drawn plainly on a canvas —
// bright text on a solid ground, no figures, no film poster.
function statusBoardTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 288;
  const g = cv.getContext("2d");
  g.fillStyle = "#020a16"; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = "#7fd8ff"; g.lineWidth = 6; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = "#ffffff"; g.font = "700 34px sans-serif"; g.textAlign = "center";
  g.fillText("STATUS BOARD", cv.width / 2, 58);
  g.font = "24px sans-serif"; g.fillStyle = "#d6e4ff";
  // F-GROK-13: wrap each board line to the panel's inner width —
  // the quest segment ("Quest \u2014 the Deep Stone waits in the
  // Unexpected Hall, east of Arrival.") is ~69 chars and overflowed the
  // 512px panel at 24px, cutting off at "east of". Layout only:
  // the authored wording is unchanged, it now wraps onto two
  // centred lines, and every drawn line is measured to fit.
  const maxW = cv.width - 48; // inside the 6px border, with margin
  const wrapLine = (ln) => {
    if (g.measureText(ln).width <= maxW) return [ln];
    const words = ln.split(" ");
    const out = []; let cur = "";
    for (const w of words) {
      const next = cur ? cur + " " + w : w;
      if (cur && g.measureText(next).width > maxW) { out.push(cur); cur = w; }
      else cur = next;
    }
    if (cur) out.push(cur);
    return out;
  };
  const lines = statusBoardText().split(" \u00b7 ").flatMap(wrapLine);
  const step = lines.length > 3 ? 36 : 42;
  lines.forEach((ln, i) => g.fillText(ln, cv.width / 2, 112 + i * step));
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}
function buildIntroScreen() {
  introScreen = new THREE.Group();
  const bx = 4, bz = 11; // blocks, Nova Prime scroll (0,0)
  const groundY = heightAt("nova", bx, bz) + 1;
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x2c3e55 });
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x0a1a33 });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.9, 0.24), stoneMat);
    post.position.set(side * 1.85, 1.45, 0);
    introScreen.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.3, 0.18), frameMat);
  back.position.set(0, 2.05, -0.1);
  introScreen.add(back);
  // A2-LOAD item 5: the screen shows the status board, not the film.
  const faceMat = new THREE.MeshBasicMaterial({ map: statusBoardTexture() });
  introScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 2.0), faceMat);
  introScreenMesh.position.set(0, 2.05, 0.02);
  introScreen.add(introScreenMesh);
  introScreen.position.set(bx + 0.5, groundY, bz + 0.5);
  // Face the spawn clearing, so the waking fox sees it.
  introScreen.rotation.y = Math.atan2(
    (ARRIVAL.nova.x + 0.5) - (bx + 0.5), (ARRIVAL.nova.z + 0.5) - (bz + 0.5));
  scene.add(introScreen);
}
const _introRay = new THREE.Raycaster();
function introScreenAimed() {
  if (!introScreenMesh || state.realm !== "nova" || !introScreen.visible) return false;
  _introRay.setFromCamera({ x: 0, y: 0 }, camera);
  const hit = _introRay.intersectObject(introScreenMesh, false);
  return hit.length > 0 && hit[0].distance < 7;
}
function openIntroViewer() {
  // A2-LOAD items 4+5: no video here — the screen opens the status board.
  const el = $("intro-board");
  if (el) el.textContent = statusBoardText();
  $("intro-viewer").style.display = "block";
  state.introOpen = true;
  if (document.exitPointerLock) document.exitPointerLock();
}
function closeIntroViewer() {
  $("intro-viewer").style.display = "none";
  state.introOpen = false;
}

// ---------- the telling door (demo8, EE 953 design) ---------------------------
// A standing door in Nova Prime on the taught path near Arrival —
// fixed scenery, NOT a rift: rifts are player-opened travel links,
// one at a time; this door never moves and carries nobody
// anywhere. It stands east of Arrival, on the way a new fox is
// taught to walk (the Deep Stone lies east), as a frame with a
// warm light in it. Walking up to it offers the telling panel;
// looking at it and clicking opens the panel too, and its hover
// line speaks its name in the game's hover idiom.
let tellingDoor = null, tellingDoorGlow = null;
function buildTellingDoor() {
  tellingDoor = new THREE.Group();
  const bx = 13, bz = 10; // blocks, Nova Prime scroll (0,0), east of Arrival
  const groundY = heightAt("nova", bx, bz) + 1;
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x3a2c1c });
  const postGeo = new THREE.BoxGeometry(0.26, 3.1, 0.26);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(side * 0.95, 1.55, 0);
    tellingDoor.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.26, 0.26), frameMat);
  lintel.position.set(0, 3.1, 0);
  tellingDoor.add(lintel);
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 0.7), frameMat);
  step.position.set(0, 0.06, 0);
  tellingDoor.add(step);
  // The warm light in the doorway: a soft pane that never opens.
  tellingDoorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.64, 2.84),
    new THREE.MeshBasicMaterial({
      color: 0xffb84d, transparent: true, opacity: 0.5, side: THREE.DoubleSide,
    }));
  tellingDoorGlow.position.set(0, 1.55, 0);
  tellingDoor.add(tellingDoorGlow);
  const lamp = new THREE.PointLight(0xffc37a, 14, 11, 1.8);
  lamp.position.set(0, 1.9, 0.4);
  tellingDoor.add(lamp);
  tellingDoor.position.set(bx + 0.5, groundY, bz + 0.5);
  // Face the spawn clearing, so the waking fox sees its light.
  tellingDoor.rotation.y = Math.atan2(
    (ARRIVAL.nova.x + 0.5) - (bx + 0.5), (ARRIVAL.nova.z + 0.5) - (bz + 0.5));
  scene.add(tellingDoor);
}
const _doorRay = new THREE.Raycaster();
function tellingDoorAimed() {
  if (!tellingDoor || state.realm !== "nova" || !tellingDoor.visible) return false;
  _doorRay.setFromCamera({ x: 0, y: 0 }, camera);
  const hit = _doorRay.intersectObject(tellingDoor, true);
  return hit.length > 0 && hit[0].distance < 7;
}
// The door's nearness, polled from animate(): the first approach
// carries the teaching as a toast (once, ever, on this machine);
// walking up to the door offers the panel, once per approach —
// stepping away and back offers it again.
let doorArmed = true, doorToastDone = LS.get("nova-phox-idea-door-met", false);
function doorStep() {
  const line = $("doorline");
  if (!tellingDoor) { if (line) line.style.display = "none"; return; }
  tellingDoor.visible = state.realm === "nova";
  if (state.realm !== "nova") { if (line) line.style.display = "none"; return; }
  const d = camera.position.distanceTo(tellingDoor.position);
  // Hover: the door names itself while it is what you are looking at.
  const aimed = d < 7 && tellingDoorAimed();
  if (line) {
    line.style.display = aimed ? "block" : "none";
    if (aimed) line.textContent = "the telling door — leave an idea for the world";
  }
  if (d > 4.5) doorArmed = true;
  if (d < 3.4 && !doorToastDone) {
    doorToastDone = true;
    LS.set("nova-phox-idea-door-met", true);
    toast("The telling door. Leave an idea for the world — the world listens, and answers by changing.", 8000);
  }
  const panel = $("ideas");
  if (d < 2.3 && doorArmed && panel && panel.style.display !== "block") {
    doorArmed = false;
    toggleIdeas(true);
  }
}

// ---------- crafting tables (EE ~1395) --------------------------------------
// Fixtures in the Workshop's arrival scroll, in the telling door's
// idiom: the fox uses one by clicking it, or by pressing the strike
// verb (F) while facing it — canvasClickAction and the strike
// dispatch consult craftingTableAimed() first, exactly as they
// consult tellingDoorAimed(). A table is "aimed" when a table spot
// (world.js craftingTableSpotsFor — the Workshop's only spots)
// stands within reach in the fox's facing cone. Using one opens
// the crafting panel: the materials the fox carries — the
// dig-carry record (heldMaterials: what the chisel breaks, you
// carry). No recipes are implemented, because none are in the
// record. Tables exist only in the Workshop: the aimed check and
// the spots are both empty in every other realm.
function craftingTableAimed() {
  return !!craftingTableSpotAimed();
}
function craftingTableSpotAimed() {
  if (state.realm !== "workshop") return null;
  const dirx = -Math.sin(state.yaw), dirz = -Math.cos(state.yaw);
  for (const t of craftingTableSpotsFor("workshop")) {
    const dx = (t.bx + 0.5) - state.pos.x, dz = (t.bz + 0.5) - state.pos.z;
    const d = Math.hypot(dx, dz);
    if (d === 0 || d > 3.5) continue;
    if ((dx * dirx + dz * dirz) / d > 0.5) return t;
  }
  return null;
}
function renderCrafting() {
  const held = heldMaterials(eco);
  $("crafting-list").innerHTML = held.length
    ? held.map((m) =>
      `<div class="realmrow"><span class="realmname2">${m.name}</span>` +
      `<span class="realmstatus">×${m.count} in your pack</span></div>`).join("")
    : `<div class="realmrow"><span class="realmstatus">your pack is empty</span></div>`;
  // F-GAME-56: one of the two tables hides this place's own
  // coordinate — the same table for a given player on every visit
  // (identity.js hidingTableIndex, from the holographic default
  // coordinate's component-sum parity). Using it opens its panel
  // as shipped, with the tune among its lines; nothing in the
  // reveal names the place or says where the tune leads. The
  // other table's panel is exactly the shipped panel above.
  const spot = craftingTableSpotAimed();
  if (spot) {
    const idx = craftingTableSpotsFor("workshop").indexOf(spot);
    if (tableShowsTune(identity, idx)) {
      $("crafting-list").innerHTML +=
        `<div class="realmrow"><span class="realmname2">a tune, scratched small in the wood</span>` +
        `<span class="realmstatus">${IDENTITY_TUNE_LINE}</span></div>`;
      if (!identity.knows168) { noteTuneRevealed(identity); persistIdentity(); }
    }
  }
}
function toggleCrafting(force) {
  const el = $("crafting");
  if (!el) return;
  const show = force !== undefined ? force : el.style.display !== "block";
  el.style.display = show ? "block" : "none";
  if (show) {
    renderCrafting();
    if (document.exitPointerLock) document.exitPointerLock();
  }
}

function onResize() {
  const holder = $("stage");
  const w = holder.clientWidth, h = holder.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// ---------- chunk store: generate, mesh, rebuild ---------------------------

function chunkKey(cx, cz) {
  return `${state.realm}|${cx},${cz}`;
}
function getBlockWorld(x, y, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  const e = chunkStore.get(chunkKey(cx, cz));
  if (e) return chunkBlock(e.data, x - cx * CHUNK, y, z - cz * CHUNK);
  return baseBlockAt(sub, state.realm, x, y, z);
}
function solidAt(x, y, z) {
  return isSolid(getBlockWorld(x, y, z));
}

const FACES = [
  { dir: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], tile: 1 },
  { dir: [-1, 0, 0], corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], tile: 1 },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], tile: 0 },
  { dir: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], tile: 2 },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], tile: 1 },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], tile: 1 },
];
const FACE_SHADE = [0.82, 0.82, 1.0, 0.62, 0.7, 0.7];

function buildChunkMesh(cx, cz, data, opts = {}) {
  // opts.realmId / opts.atlas / opts.register serve the portal view
  // (feedback #27): a chunk meshed for ANOTHER realm reads that
  // realm's chisel map and base generation, wears that realm's
  // atlas, and keeps its materials out of the main-scene registry.
  const meshRealm = opts.realmId || state.realm;
  const group = new THREE.Group();
  const buckets = { opaque: [], glow: [] };
  const geo = {
    opaque: { pos: [], norm: [], uv: [], col: [], idx: [] },
    glow: { pos: [], norm: [], uv: [], col: [], idx: [] },
  };
  const x0 = cx * CHUNK, z0 = cz * CHUNK;
  // The chisel's levels for THIS chunk, resolved once into local
  // keys — the mesh loop asks per block and must not pay a
  // string-keyed realm-map lookup (plus its allocation) for every
  // one of 16k blocks on every rebuild (v5, feedback #8).
  const chiselHere = new Map();
  const realmChisel = sub.chisel.get(meshRealm);
  if (realmChisel) {
    for (const [key, lv] of realmChisel) {
      const [bx, by, bz] = key.split(",").map(Number);
      const lx = bx - x0, lz = bz - z0;
      if (lx >= 0 && lz >= 0 && lx < CHUNK && lz < CHUNK) {
        chiselHere.set(`${lx},${by},${lz}`, lv);
      }
    }
  }
  const blockAt = (x, y, z) => {
    if (x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK) {
      return chunkBlock(data, x - x0, y, z - z0);
    }
    if (meshRealm !== state.realm) return baseBlockAt(sub, meshRealm, x, y, z);
    return getBlockWorld(x, y, z);
  };
  for (let y = 0; y < WORLD_H; y++) {
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const b = chunkBlock(data, lx, y, lz);
        if (b === BLOCK.AIR) continue;
        const wx = x0 + lx, wz = z0 + lz;
        const tiles = BLOCK_TILES[b] || BLOCK_TILES[BLOCK.STONE];
        const bucket = GLOW_BLOCKS.has(b) ? geo.glow : geo.opaque;
        // The chisel's degrees (feedback #10): a shaped block is
        // drawn shrunk toward its center by its level — granular
        // deformation you can see, from the world truth (world.js).
        const chLv = chiselHere.get(`${lx},${y},${lz}`) || 0;
        const inset = chLv * 0.13;
        for (let f = 0; f < 6; f++) {
          const face = FACES[f];
          const nb = blockAt(wx + face.dir[0], y + face.dir[1], wz + face.dir[2]);
          // Every block is solid: a face shows only where it meets air.
          if (nb !== BLOCK.AIR) continue;
          const tileIdx = tiles[face.tile];
          const u0 = (tileIdx % ATLAS_COLS) / ATLAS_COLS;
          const v0 = 1 - (Math.floor(tileIdx / ATLAS_COLS) + 1) / ATLAS_ROWS;
          const du = 1 / ATLAS_COLS, dv = 1 / ATLAS_ROWS;
          const base = bucket.pos.length / 3;
          const shade = FACE_SHADE[f];
          for (const c of face.corners) {
            bucket.pos.push(
              wx + c[0] + (0.5 - c[0]) * inset,
              y + c[1] + (0.5 - c[1]) * inset,
              wz + c[2] + (0.5 - c[2]) * inset);
            bucket.norm.push(...face.dir);
            bucket.col.push(shade, shade, shade);
          }
          bucket.uv.push(u0, v0 + dv, u0 + du, v0 + dv, u0 + du, v0, u0, v0);
          bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
  }
  for (const kind of ["opaque", "glow"]) {
    const bk = geo[kind];
    if (!bk.idx.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(bk.pos, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(bk.norm, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(bk.uv, 2));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(bk.col, 3));
    geometry.setIndex(bk.idx);
    const tex = opts.atlas || atlasForRealm(meshRealm);
    const mat = kind === "glow"
      ? new THREE.MeshLambertMaterial({
          map: tex, vertexColors: true, color: paletteFor(meshRealm).tint,
          emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55,
        })
      : new THREE.MeshLambertMaterial({
          map: tex, vertexColors: true, color: paletteFor(meshRealm).tint,
        });
    if (opts.register !== false) chunkMats.add(mat);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    buckets[kind] = mesh;
  }
  return group;
}

// A chunk's generated form depends on: its scroll's gravity, the
// Life density of its cells (crystal growth), and the pressure along
// its seams (neighbor-scroll growth). Signature those inputs cheaply;
// regenerate only when they actually change. (Regenerating on every
// tick regardless was a storm that starved the frame rate.)
function chunkSignature(cx, cz) {
  // Generation inputs, v3: the growth levels of the chunk's cells
  // (quantized — the ramp is slow, so a chunk re-derives a handful
  // of times while a feature creeps in, not every tick) + gravity.
  const gx0 = cx * (CHUNK / 2), gz0 = cz * (CHUNK / 2); // cells are 2 blocks
  let growth = 0;
  for (let gy = gz0; gy < gz0 + CHUNK / 2; gy++)
    for (let gx = gx0; gx < gx0 + CHUNK / 2; gx++)
      growth += Math.round(sub.growthAt(state.realm, gx, gy) * 6);
  const { sx, sy } = {
    sx: scrollOfBlock(cx * CHUNK), sy: scrollOfBlock(cz * CHUNK),
  };
  const grav = sub.gravityOf(state.realm, sx, sy);
  let chiselN = 0;
  const cm = sub.chisel.get(state.realm);
  if (cm) {
    for (const key of cm.keys()) {
      const [x, , z] = key.split(",").map(Number);
      if (Math.floor(x / CHUNK) === cx && Math.floor(z / CHUNK) === cz) chiselN++;
    }
  }
  return `${growth}|${grav}|${chiselN}`;
}

function ensureChunk(cx, cz, remeshOnly = false) {
  const key = chunkKey(cx, cz);
  let e = chunkStore.get(key);
  if (!e) {
    const data = genChunk(sub, state.realm, cx, cz);
    const group = buildChunkMesh(cx, cz, data);
    scene.add(group);
    chunkStore.set(key, { data, group, sig: chunkSignature(cx, cz) });
    // Neighbors are NOT invalidated: a face of ours that should have
    // been culled by a neighbor's late-arriving feature ends up
    // embedded inside that feature — invisible. (Invalidating them
    // caused a boot-time rebuild storm.)
    return true;
  }
  if (remeshOnly) {
    const group = buildChunkMesh(cx, cz, e.data);
    scene.remove(e.group);
    disposeGroup(e.group);
    e.group = group;
    scene.add(group);
  }
  return false;
}

function regenerateChunk(cx, cz) {
  const key = chunkKey(cx, cz);
  const e = chunkStore.get(key);
  if (!e) return ensureChunk(cx, cz);
  e.data = genChunk(sub, state.realm, cx, cz);
  e.sig = chunkSignature(cx, cz);
  const group = buildChunkMesh(cx, cz, e.data);
  scene.remove(e.group);
  disposeGroup(e.group);
  e.group = group;
  scene.add(group);
}

function disposeGroup(group) {
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { chunkMats.delete(o.material); o.material.dispose(); }
  });
}

function markScrollChunksDirty(realmId, sx, sy) {
  if (realmId !== state.realm) return;
  for (let cx = sx * (SCROLL / CHUNK); cx < (sx + 1) * (SCROLL / CHUNK); cx++) {
    for (let cz = sy * (SCROLL / CHUNK); cz < (sy + 1) * (SCROLL / CHUNK); cz++) {
      const key = chunkKey(cx, cz);
      if (chunkStore.has(key)) dirtyChunks.add(key);
    }
  }
}

function chunkMaintenance() {
  const pcx = Math.floor(state.pos.x / CHUNK), pcz = Math.floor(state.pos.z / CHUNK);
  // Generate missing chunks near the player (a few per frame).
  let made = 0;
  for (let r = 0; r <= RENDER_R && made < 3; r++) {
    for (let dx = -r; dx <= r && made < 3; dx++) {
      for (let dz = -r; dz <= r && made < 3; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        if (ensureChunk(pcx + dx, pcz + dz)) made++;
      }
    }
  }
  // Rebuild a few explicitly-dirtied chunks (scars, new neighbors).
  let rebuilt = 0;
  for (const key of dirtyChunks) {
    if (rebuilt >= 2) break;
    dirtyChunks.delete(key);
    const [, rest] = key.split("|");
    const [cx, cz] = rest.split(",").map(Number);
    if (Math.abs(cx - pcx) <= RENDER_R + 1 && Math.abs(cz - pcz) <= RENDER_R + 1) {
      regenerateChunk(cx, cz);
      rebuilt++;
    }
  }
  // Signature sweep: Life moved somewhere — find the loaded chunks
  // whose generation inputs drifted and re-derive just those.
  if (rebuilt === 0) {
    let checked = 0;
    for (const [key, e] of chunkStore) {
      if (checked >= 10) break;
      const [realm, rest] = key.split("|");
      if (realm !== state.realm) continue;
      const [cx, cz] = rest.split(",").map(Number);
      if (Math.abs(cx - pcx) > RENDER_R + 1 || Math.abs(cz - pcz) > RENDER_R + 1) continue;
      checked++;
      if (chunkSignature(cx, cz) !== e.sig) {
        regenerateChunk(cx, cz);
        break; // one per frame is plenty; the world breathes slowly
      }
    }
  }
  // Drop far chunks.
  for (const [key, e] of chunkStore) {
    const [realm, rest] = key.split("|");
    const [cx, cz] = rest.split(",").map(Number);
    if (realm !== state.realm ||
        Math.abs(cx - pcx) > RENDER_R + 2 || Math.abs(cz - pcz) > RENDER_R + 2) {
      scene.remove(e.group);
      disposeGroup(e.group);
      chunkStore.delete(key);
    }
  }
}

// ---------- monsters in the view -------------------------------------------

const monsterMeshes = new Map(); // monster id -> THREE.Group
// F-GAME-94: one HP bar sprite per fighting monster, world-anchored
// over its mesh (monsters carry no per-monster floating element —
// the intro card is a transient per-kind HUD singleton — so the bar
// rides the mesh's own anchor, monsterWorldPos). The canvas wears
// the fox's HP idiom: one segment per hit point, filled #00d9ff,
// empty #14406e — the segment count is the hits-remaining count.
// The pure rule (when a bar stands, its fraction, its segments, the
// boss's doubled size) is monsterHpBar in world.js; this is only
// its rendering. Redrawn only when hp/maxHp/damage changes.
const hpBarSprites = new Map(); // monster id -> { sprite, canvas, ctx, tex, key }
function foxWeaponDamage() {
  const w = state.weapon === "lance" ? ITEM_DEFS.lance
    : state.weapon === "sword" ? ITEM_DEFS.sword : null;
  return w ? w.damage : 1;
}
function drawHpBarSprite(rec, bar) {
  const { ctx, canvas } = rec;
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = MONSTER_HP_BAR.emptyColor;
  ctx.fillRect(0, 4, W, H - 8);
  const segW = W / bar.maxHp;
  ctx.fillStyle = MONSTER_HP_BAR.fillColor;
  for (let i = 0; i < bar.maxHp; i++) {
    if (!bar.segments[i]) continue;
    ctx.fillRect(i * segW + 1, 5, Math.max(1, segW - 2), H - 10);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 5, W - 2, H - 10);
  rec.tex.needsUpdate = true;
}
function syncHpBarSprite(m) {
  const bar = monsterHpBar(m, foxWeaponDamage());
  if (!bar) return false;
  let rec = hpBarSprites.get(m.id);
  if (!rec) {
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 36;
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false }));
    sprite.renderOrder = 20;
    scene.add(sprite);
    rec = { sprite, canvas, ctx: canvas.getContext("2d"), tex, key: "" };
    hpBarSprites.set(m.id, rec);
  }
  const key = `${bar.hp}/${bar.maxHp}/${bar.damage}`;
  if (rec.key !== key) { drawHpBarSprite(rec, bar); rec.key = key; }
  const p = monsterWorldPos(m);
  rec.sprite.position.set(p.x, p.y + bar.yOffset, p.z);
  rec.sprite.scale.set(bar.width, bar.height, 1);
  return true;
}
// EE 1023 (item 3): when the fox's blow last landed on each thing —
// the view's half of "they turn red when attacked".
const monsterHitAt = new Map();
const RED_HOT = new THREE.Color(0xff2418);

function buildMonsterMesh(kind) {
  // Brick-built (feedback #7): the dark things are assembled from
  // blocks and studs like everything else in the world — plastic,
  // snapped together, wrong. Materials are transparent so the view
  // can FADE a thing in and out (feedback #6): nothing pops.
  const g = new THREE.Group();
  const mats = [];
  const mat = (color, emissive, ei) => {
    const m = new THREE.MeshLambertMaterial({
      color, emissive, emissiveIntensity: ei, transparent: true, opacity: 0,
    });
    m.userData.baseEI = ei; // Fox Vision scales from the material's own glow
    mats.push(m);
    return m;
  };
  const dark = mat(0x0a1230, 0x0033aa, 0.9);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 1.05), dark);
  body.position.y = 0.95;
  g.add(body);
  const studMat = mat(0x101c44, 0x0044cc, 0.7);
  for (const [dx, dz] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 10), studMat);
    stud.position.set(dx, 1.52, dz);
    g.add(stud);
  }
  const legMat = mat(0x05080f, 0x000000, 0);
  for (const [dx, dz] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.24), legMat);
    leg.position.set(dx, 0.22, dz);
    g.add(leg);
  }
  const eyeMat = mat(0x140a00,
    kind === "guardian" ? 0xff9500 : kind === "wisp" ? 0xbfe8ff
      : kind === "husk" ? 0xff5a00 : kind === "bracehold" ? 0xffd27a : kind === "undercut" ? 0xd8e2c8 : kind === "stratum" ? 0xc8d4e0 : kind === "thicket" ? 0xa8c686 : kind === "withe" ? 0xb8c8a0 : kind === "bloom" ? 0xf0b8d8 : kind === "pale" ? 0xd8d8c8 : kind === "pillar" ? 0xf0c860 : kind === "mesa" ? 0xd9a441 : kind === "moss" ? 0x7fae5a : kind === "reach" ? 0xe0d0a0 : kind === "flicker" ? 0xe8ffff : 0xff7a00,
    kind === "husk" ? 1.2 : kind === "bracehold" ? 1.0 : kind === "undercut" ? 1.6 : kind === "stratum" ? 1.4 : kind === "thicket" ? 1.5 : kind === "withe" ? 1.3 : kind === "bloom" ? 1.45 : kind === "pale" ? 1.5 : kind === "pillar" ? 1.2 : kind === "mesa" ? 1.4 : kind === "moss" ? 1.25 : kind === "reach" ? 1.35 : kind === "flicker" ? 3.2 : 2.4); // THE BRACEHOLD's eyes are low and steady — the dimmest flare in the cast, and they do not blink // Item #6: the husk's eyes are banked — dimmer than the glimmer's flare; THE FLICKER's eyes are a bright white-cyan flare
  if (kind === "guardian") eyeMat.userData.isEye = true;
  for (const dz of [0.2, -0.2]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.14), eyeMat);
    eye.position.set(0.54, 1.05, dz);
    g.add(eye);
  }
  if (kind === "wisp") {
    // Pale plastic, gentle — clearly not of the dark.
    dark.color.set(0xd6ecff); dark.emissive.set(0x33baff); dark.emissiveIntensity = 0.5;
    studMat.color.set(0xf2faff);
  }
  if (kind === "guardian") {
    g.scale.setScalar(1.7);
    // EE 1037 (items 1+3): the Shadow bears the Heart at its chest —
    // the same shared canvas as the Deep Stone's emblem, worn where
    // the devotari figures carry their light. Its brightness is the
    // fight's tell (syncGuardianHeart): shuttered and dim, flaring
    // full in the exposure. Canon: the Heart is its weak point.
    const heart = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.66),
      new THREE.MeshBasicMaterial({ map: heartTexture(), transparent: true,
        opacity: 0.16, depthWrite: false }));
    heart.position.set(0.56, 1.12, 0);
    heart.rotation.y = Math.PI / 2;
    g.add(heart);
    g.userData.heartMesh = heart;
  }
  if (kind === "husk") {
    // Item #6 (THE CINDER HUSK): a glimmer that burned and did not
    // go out — near-black body, ember-orange studs, emissive crack
    // seams, a low steady light, one step larger than a glimmer.
    g.scale.setScalar(1.3);
    dark.color.set(0x0b0908); dark.emissive.set(0xff4400); dark.emissiveIntensity = 0.35;
    studMat.color.set(0x2a1408); studMat.emissive.set(0xff6a00); studMat.emissiveIntensity = 1.1;
    const seamMat = mat(0x1a0d06, 0xff5500, 1.6);
    for (const [sy2, sz2, len] of [[0.95, 0.12, 0.7], [0.8, -0.26, 0.45], [1.15, -0.05, 0.3]]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, len, 0.07), seamMat);
      seam.position.set(0.54, sy2, sz2);
      g.add(seam);
    }
    const glow = new THREE.PointLight(0xff5a1a, 0.55, 7); // low and steady, never bright
    glow.position.y = 1.0;
    g.add(glow);
  }
  if (kind === "bracehold") {
    // THE BRACEHOLD: squat and wide, planted on a flat terrace-step
    // plinth of its realm's stone; the studs read in a level row
    // like a terrace edge; low steady eyes. No PointLight of its
    // own — the husk owns the low light; this thing owns stillness.
    g.scale.setScalar(1.1);
    dark.color.set(0x0d0f14); dark.emissive.set(0x2a1e08); dark.emissiveIntensity = 0.3;
    body.scale.set(1.35, 0.72, 1.15); // squat and wide
    body.position.y = 0.78;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.5), legMat);
    plinth.position.y = 0.11;
    g.add(plinth);
    studMat.color.set(0x3a332a); studMat.emissive.set(0x8a6a2a); studMat.emissiveIntensity = 0.5;
  }
  if (kind === "flicker") {
    // THE WHISTLER (F-GAME-90 slice 1, EE 1589): the flicker rebuilt
    // whole as the 1928 mouse of MONSTER-REDESIGN-UNCANNY §3.1 —
    // round ears on a round head (head : total = 1 : 2.2), button
    // shorts, oversized shoes, BARE knuckled hands (four fingers,
    // each jointed), teeth in the grin, one eye-shine point per eye,
    // and a long thin tail built as its own articulated chain.
    // Subspace monochrome — the 1928 black-and-white is his original
    // palette. The shared brick parts are cleared; this kind is
    // built from its own parts, below. Its light is a brief strobe
    // at each stop (syncMonsterMeshes), dark while it runs:
    // NO steady PointLight here.
    g.clear();
    const mono = mat(0x0c0c0e, 0x05050a, 0.35);
    const monoSoft = mat(0x1c1c20, 0x0a0a10, 0.3);
    const pale = mat(0xd9d9d9, 0x555555, 0.5);
    const skin = mat(0x8f8f8f, 0x222222, 0.35); // bare hands: grey, gloveless, his own skin in monochrome
    const HD = WHISTLER_HEAD_D;
    // Oversized shoes on pivoted leg groups (the stride lives in
    // the pivot, frozen whole during the stillness).
    const whistlerLegs = [];
    for (const s of [-1, 1]) {
      const legG = new THREE.Group();
      legG.position.set(0, 0.36, s * 0.16);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 8), mono);
      leg.position.y = -0.13;
      legG.add(leg);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), monoSoft);
      shoe.scale.set(1.45, 0.55, 0.85); // oversized: a full head-width long
      shoe.position.set(0.1, -0.27, 0);
      legG.add(shoe);
      g.add(legG);
      whistlerLegs.push(legG);
    }
    // Button shorts: dark, with the two white buttons of 1928.
    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.58), monoSoft);
    shorts.position.set(0, 0.52, 0);
    g.add(shorts);
    for (const s of [-1, 1]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), pale);
      btn.rotation.z = Math.PI / 2;
      btn.position.set(0.27, 0.58, s * 0.13);
      g.add(btn);
    }
    // Torso.
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.44), mono);
    torso.position.set(0, 0.8, 0);
    g.add(torso);
    // Arms +12% long (whistlerArmLength), bare knuckled hands:
    // four fingers per hand, each finger two segments with a
    // knuckle sphere at the joint. The hands hang to the knees.
    const whistlerArms = [];
    const armLen = whistlerArmLength();
    for (const s of [-1, 1]) {
      const armG = new THREE.Group();
      armG.position.set(0, 0.88, s * 0.27);
      armG.rotation.x = s * 0.72; // hang down and out; the hand lands at knee height
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, armLen * 0.51, 8), mono);
      upper.position.y = -armLen * 0.255;
      armG.add(upper);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), monoSoft);
      elbow.position.y = -armLen * 0.51;
      armG.add(elbow);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, armLen * 0.49, 8), mono);
      fore.position.y = -armLen * 0.755;
      armG.add(fore);
      const hand = new THREE.Group();
      hand.position.y = -armLen;
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skin);
      palm.scale.set(1, 0.8, 1.15);
      hand.add(palm);
      for (let f = 0; f < 4; f++) { // the 1928 count: four fingers
        const finger = new THREE.Group();
        finger.position.set(0.01, -0.05, -0.048 + f * 0.032);
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.05, 6), skin);
        seg1.position.y = -0.025;
        finger.add(seg1);
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), skin); // the knuckle: a joint that reads
        knuckle.position.y = -0.05;
        finger.add(knuckle);
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.045, 6), skin);
        seg2.position.set(0.008, -0.072, 0);
        seg2.rotation.z = 0.35; // fingers curl a little at the knuckle
        finger.add(seg2);
        hand.add(finger);
      }
      armG.add(hand);
      g.add(armG);
      whistlerArms.push(armG);
    }
    // The head: round, with round ears, at 1 : 2.2 against the whole.
    const headG = new THREE.Group();
    headG.position.set(0.06, WHISTLER_TOTAL_H - HD / 2, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(HD / 2, 18, 14), mono);
    headG.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), mono);
      ear.rotation.z = Math.PI / 2; // the disc faces forward, as drawn in 1928
      ear.position.set(-0.02, 0.3, s * 0.19);
      headG.add(ear);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.056, 12), monoSoft);
      inner.rotation.z = Math.PI / 2;
      inner.position.set(-0.02, 0.3, s * 0.19);
      headG.add(inner);
    }
    // The face patch and muzzle, pale against the black.
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), pale);
    face.scale.set(0.55, 0.78, 0.92);
    face.position.set(0.17, -0.07, 0);
    headG.add(face);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), monoSoft);
    nose.position.set(0.44, -0.03, 0);
    headG.add(nose);
    // Pie-cut eyes, one per side, each with its OWN material so the
    // split blink can close them one at a time; each carries a
    // single eye-shine point (a basic material, deliberately NOT in
    // the fade's mat list — the shine stays lit while he is faded).
    const whistlerEyes = {};
    for (const s of [-1, 1]) {
      const eyeG = new THREE.Group();
      eyeG.position.set(0.31, 0.1, s * 0.13);
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), mat(0xf2f2f2, 0x888888, 0.6));
      white.scale.set(0.45, 1.25, 0.8);
      eyeG.add(white);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat(0x060606, 0x000000, 0));
      pupil.scale.set(0.4, 1.1, 0.7);
      pupil.position.set(0.028, -0.01, 0);
      eyeG.add(pupil);
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.05), mat(0xf2f2f2, 0x888888, 0.6));
      notch.position.set(0.032, 0.045, 0.012);
      notch.rotation.x = 0.5; // the pie cut, taken out of the pupil's top
      eyeG.add(notch);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })); // NOT via mat(): never faded
      shine.position.set(0.042, 0.032, 0.01);
      eyeG.add(shine);
      headG.add(eyeG);
      if (s > 0) whistlerEyes.left = eyeG; else whistlerEyes.right = eyeG;
    }
    // The grin: widened 15% (whistlerGrinWidth), upper teeth only,
    // slightly uneven. Held past disengage by syncWhistler.
    const grinG = new THREE.Group();
    grinG.position.set(0.36, -0.16, 0);
    grinG.rotation.y = Math.PI / 2;
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(whistlerGrinWidth() / 2, 16), mat(0x050505, 0x000000, 0));
    mouth.scale.set(1, 0.55, 1);
    grinG.add(mouth);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(whistlerGrinWidth() / 2, 0.013, 6, 20, Math.PI), mat(0xd9d9d9, 0x444444, 0.4));
    lip.rotation.x = Math.PI; // the arc opens upward: a grin, not a frown
    lip.scale.set(1, 0.55, 1);
    lip.position.y = 0.01;
    grinG.add(lip);
    const toothHeights = [0.055, 0.07, 0.048, 0.066, 0.052]; // slightly uneven, on purpose
    toothHeights.forEach((th, i) => {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.045, th, 0.018), pale);
      tooth.position.set(-whistlerGrinWidth() * 0.32 + i * whistlerGrinWidth() * 0.16, -th / 2 + 0.012, 0.006);
      grinG.add(tooth);
    });
    grinG.visible = false;
    headG.add(grinG);
    g.add(headG);
    // The tail: its own articulated chain of WHISTLER_TAIL_SEGMENTS
    // links, +30% long — animated against his turn by syncWhistler.
    const tailSegs = [];
    let tailParent = new THREE.Group();
    tailParent.position.set(-0.26, 0.55, 0);
    g.add(tailParent);
    const segLen = whistlerTailLength() / WHISTLER_TAIL_SEGMENTS;
    for (let i = 0; i < WHISTLER_TAIL_SEGMENTS; i++) {
      const segG = new THREE.Group();
      if (i > 0) segG.position.x = -segLen;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.02 - i * 0.002, 0.022 - i * 0.002, segLen, 6), monoSoft);
      seg.rotation.z = Math.PI / 2;
      seg.position.x = -segLen / 2;
      segG.add(seg);
      tailParent.add(segG);
      tailSegs.push(segG);
      tailParent = segG;
    }
    g.userData.whistlerLegs = whistlerLegs;
    g.userData.whistlerArms = whistlerArms;
    g.userData.whistlerEyes = whistlerEyes;
    g.userData.whistlerGrin = grinG;
    g.userData.whistlerTail = tailSegs;
    g.userData.whistlerHead = headG;
  }
  if (kind === "undercut") {
    // THE UNDERCUT: a long, low dark-thing hugging the channel bed —
    // the body stretched long and sunk low, a pale scored line along
    // its flank at the carve's depth, eyes set just above the bed's
    // edge. No PointLight of its own — the husk owns the low light;
    // this thing owns the cut.
    g.scale.setScalar(0.95);
    dark.color.set(0x0a0f14);
    body.scale.set(1.6, 0.55, 0.9); // long and low
    body.position.y = 0.55;
    const scoreMat = mat(0x2a2f28, 0xcfd8c2, 0.8);
    const score = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.05), scoreMat);
    score.position.set(0, 0.62, 0.47);
    g.add(score);
  }
  if (kind === "stratum") {
    // THE STRATUM: a layered strata-slab body — stacked bands of
    // stone-flesh, each band a slightly different shade, eyes set
    // steady along the top band (the shared eye pair above). No
    // glow of its own and NO PointLight — the husk owns the low
    // light; this thing owns the bands.
    dark.color.set(0x11131a);
    body.scale.set(1.15, 0.9, 1.0); // a slab, wider than it is tall
    body.position.y = 0.82;
    const bandShades = [0x1a1d26, 0x232733, 0x171a21];
    bandShades.forEach((shade, i) => {
      const bandMat = mat(shade, 0x0a1020, 0.25);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.22 - i * 0.07, 0.16, 1.06 - i * 0.05), bandMat);
      band.position.y = 0.52 + i * 0.3;
      g.add(band);
    });
  }
  if (kind === "thicket") {
    // THE THICKET: a dark-thing body broken into close vertical
    // strokes like stems in a thicket — it reads as one more
    // stem-cluster until it moves; the shared eye pair sits low
    // in the stems. NO PointLight of its own — the husk owns the
    // low light; this thing owns the stems.
    dark.color.set(0x0a140c);
    body.scale.set(0.9, 1.05, 0.9);
    body.position.y = 0.9;
    const stemShades = [0x14200f, 0x1a2a12, 0x101a0b, 0x1e3016, 0x16240e];
    stemShades.forEach((shade, i) => {
      const stemMat = mat(shade, 0x0d1f08, 0.3);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35 - (i % 3) * 0.18, 0.14), stemMat);
      stem.position.set(-0.36 + i * 0.18, 0.78, (i % 2 === 0 ? 0.3 : -0.3));
      g.add(stem);
    });
  }
  if (kind === "withe") {
    // THE WITHE: a dark-thing body drawn out into long hanging
    // strands like willow withes — it reads as one more
    // strand-curtain until it moves; the shared eye pair sits low
    // in the strands. NO PointLight of its own — the husk owns the
    // low light; this thing owns the strands.
    dark.color.set(0x0c120a);
    body.scale.set(0.85, 1.1, 0.85);
    body.position.y = 0.95;
    const strandShades = [0x18220f, 0x1e2a13, 0x121a0b, 0x232f16, 0x1a2610, 0x151f0d];
    strandShades.forEach((shade, i) => {
      const strandMat = mat(shade, 0x101f08, 0.3);
      const len = 1.55 - (i % 3) * 0.22;
      const strand = new THREE.Mesh(new THREE.BoxGeometry(0.1, len, 0.1), strandMat);
      strand.position.set(-0.4 + i * 0.16, 1.62 - len / 2, (i % 2 === 0 ? 0.28 : -0.28));
      g.add(strand);
    });
  }
  if (kind === "bloom") {
    // THE BLOOM: a dark-thing body opened into broad petal planes
    // like an orchid bloom — it reads as one more flower-head in
    // the lush until it moves; the shared eye pair sits at the
    // throat of the bloom. NO PointLight of its own — the husk
    // owns the low light; this thing owns the opening.
    dark.color.set(0x140a16);
    body.scale.set(1.05, 0.75, 1.05);
    body.position.y = 0.82;
    const petalShades = [0x2a1430, 0x351a3a, 0x241026, 0x3d2044, 0x2e1834, 0x1e0e24];
    petalShades.forEach((shade, i) => {
      const petalMat = mat(shade, 0x2a0a30, 0.35);
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.34), petalMat);
      const ang = (i / petalShades.length) * Math.PI * 2;
      petal.position.set(Math.cos(ang) * 0.42, 1.18 + (i % 2) * 0.1, Math.sin(ang) * 0.42);
      petal.rotation.y = -ang;
      petal.rotation.z = 0.35;
      g.add(petal);
    });
  }
  if (kind === "reach") {
    // THE REACH: a dark-thing body drawn long and low, stretched
    // level with the ground it crosses — it reads as one more long
    // shadow on the flat until it turns across your path; the
    // shared eye pair sits forward, at the leading end. NO
    // PointLight of its own — the husk owns the low light; this
    // thing owns the crossing.
    dark.color.set(0x100e08);
    body.scale.set(1.6, 0.45, 0.75);
    body.position.y = 0.45;
    const shadowShades = [0x1a160c, 0x211c10, 0x14110a, 0x262013];
    shadowShades.forEach((shade, i) => {
      const slabMat = mat(shade, 0x1f1808, 0.3);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.6), slabMat);
      slab.position.set(-0.55 + i * 0.36, 0.62, (i % 2 === 0 ? 0.06 : -0.06));
      g.add(slab);
    });
  }
  if (kind === "pale") {
    // THE PALE: a dark-thing body flattened and spread thin like
    // a dusting that never settled — low, wide, pale-rimmed; flat
    // dust planes across its back in the surface's own two
    // substances (sandstone pale, shale grey) so at rest it reads
    // as one more dusted patch of the flats; the shared eye pair
    // sits low at the front. NO PointLight of its own — the husk
    // owns the low light; this thing owns the exposure.
    dark.color.set(0x12100c);
    body.scale.set(1.35, 0.55, 1.1);
    body.position.y = 0.55;
    const dustShades = [0x2a2418, 0x33291a, 0x23231f, 0x3a2f1e];
    dustShades.forEach((shade, i) => {
      const slabMat = mat(shade, 0x1a1408, 0.3);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), slabMat);
      slab.position.set(-0.5 + i * 0.33, 0.72, (i % 2 === 0 ? 0.18 : -0.18));
      g.add(slab);
    });
  }
  if (kind === "pillar") {
    // THE PILLAR: a dark-thing body drawn tall and narrow like a
    // standing pillar — columnar, capital-crowned; a flat capital
    // slab across the top in flag-brick shades so at a distance it
    // reads as one more pillar of the realm until it steps off its
    // post; the shared eye pair sits high, just under the capital.
    // A low plinth, deliberately smaller than the bracehold's
    // terrace plinth: the bracehold plants, the pillar stands.
    // NO PointLight of its own — the husk owns the low light.
    dark.color.set(0x0e1016);
    body.scale.set(0.8, 1.45, 0.8);
    body.position.y = 1.05;
    const capitalMat = mat(0x2f2a20, 0x1a1408, 0.3);
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 1.0), capitalMat);
    capital.position.y = 1.82;
    g.add(capital);
    const capShades = [0x383126, 0x272219, 0x40382a];
    capShades.forEach((shade, i) => {
      const slabMat = mat(shade, 0x1a1408, 0.3);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), slabMat);
      slab.position.set(-0.3 + i * 0.3, 1.68, (i % 2 === 0 ? 0.3 : -0.3));
      g.add(slab);
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.1), legMat);
    plinth.position.y = 0.08;
    g.add(plinth);
  }
  if (kind === "mesa") {
    // THE MESA: a dark-thing body drawn low, wide and flat-topped
    // like a mesa — a broad sandstone cap slab across the top in
    // gold-sandstone shades so at a distance it reads as one more
    // step of the terrace until it moves; the shared eye pair sits
    // low, under the cap's edge. Wider and flatter than the
    // bracehold: the bracehold plants on a terrace, the mesa is
    // one. NO PointLight of its own — the husk owns the low light.
    dark.color.set(0x120e08);
    body.scale.set(1.5, 0.6, 1.3);
    body.position.y = 0.62;
    const capShades = [0x9a7a44, 0x8a6a38, 0xa8894f, 0x7a5c30];
    capShades.forEach((shade, i) => {
      const slabMat = mat(shade, 0x1a1408, 0.3);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.4), slabMat);
      slab.position.set(0, 0.9 + i * 0.05, 0);
      g.add(slab);
    });
  }
  if (kind === "moss") {
    // THE MOSS: a dark-thing body drawn low and wide like a mat
    // — a broken cap of moss slabs across the crown in the
    // realm's own greens, so at a distance it reads as one more
    // moss patch of the Elven dressing until it moves; the shared
    // eye pair sits low at the mat's front edge. Patterned on the
    // thicket branch (the same realm family). NO PointLight of
    // its own — the husk owns the low light.
    dark.color.set(0x0d150b);
    body.scale.set(1.15, 0.5, 1.15);
    body.position.y = 0.5;
    const capShades = [0x4a6a34, 0x5a7a3e, 0x3c5a2a, 0x6a8a48];
    const capSpots = [[-0.3, -0.28], [0.3, -0.26], [-0.27, 0.29], [0.29, 0.27]];
    capShades.forEach((shade, i) => {
      const slabMat = mat(shade, 0x14200c, 0.3);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.34), slabMat);
      slab.position.set(capSpots[i][0], 0.78 + (i % 2) * 0.03, capSpots[i][1]);
      g.add(slab);
    });
  }
  // EE 1023 (item 3): each material's true colors, kept so a struck
  // thing can burn red and then be itself again.
  for (const mt of mats) {
    mt.userData.baseColor = mt.color.clone();
    mt.userData.baseEmissive = mt.emissive.clone();
  }
  g.userData.mats = mats;
  g.userData.opacity = 0;
  return g;
}

// The featured introduction (feedback #8): the first time a kind of
// thing shows itself, the world presents it — name card, a held
// breath, and no harm from it while it is being introduced.
const MONSTER_INTROS = {
  wisp: { name: "THE TRAINING WISP", epithet: "pale, patient, harmless — learn the strike on it" },
  surface: { name: "THE GLIMMER", epithet: "a thing that lives between glimpses — strike when it shows itself" },
  guardian: { name: "THE KEEPER OF THE DEEP ROOM", epithet: "it has guarded the stone a long time — strike it down" },
  husk: { name: "THE CINDER HUSK", epithet: "a glimmer that burned and did not go out — slow, deaf to the flute, and hard to fell" },
  flicker: { name: "THE WHISTLER", epithet: "the flicker, kept too long in the dark — it whistles the songs from home, a little wrong; strike it on the stop, and do not trust the grin" },
  bracehold: { name: "THE BRACEHOLD", epithet: "a glimmer that holds its ground — never strike it from the front while it is set; circle behind it, or strike on the unbraced beat" },
  undercut: { name: "THE UNDERCUT", epithet: "a glimmer that lives in the cut — its spit comes at you low, and its kin answer every blow" },
  stratum: { name: "THE STRATUM", epithet: "a glimmer that learned the bands — it runs to where you are going, and its first beat is a guard; break its line, and strike on the unguarded beat" },
  thicket: { name: "THE THICKET", epithet: "a glimmer that learned the thicket — it is never alone in the dense wood; its first beat is a guard, so close on the spit beat and strike true on the lunge" },
  withe: { name: "THE WITHE", epithet: "a glimmer that learned the willow — it hangs in the long strands and comes down them fast; its spit falls short, so stand off at ten paces and strike on the spit beat, never the guard" },
  bloom: { name: "THE BLOOM", epithet: "a glimmer that learned the orchid — it blooms in view in the lushest ground and does not hide; its spit comes first at full range, so close on the lunge and strike early, never on its closing guard" },
  reach: { name: "THE REACH", epithet: "a glimmer that learned the plain — it does not chase you, it crosses to where you are going; its spit reaches only nine, so the ten-pace band is safe footing, but never run a straight line on the flat" },
  pale: { name: "THE PALE", epithet: "a glimmer that learned the halycon — the brightest light in the world could not burn it off; it stays in view and comes straight across the bare flats, so close and finish it in two strikes, never trade shots at range" },
  pillar: { name: "THE PILLAR", epithet: "a glimmer that learned the ni-knight — it does not chase you, it takes its post on the way you are going and stands in plain view among the pillars; break your line so its post is worthless, and strike on the lunge or the spit, never on its opening guard" },
  mesa: { name: "THE MESA", epithet: "a glimmer that learned the logos — a table of gold sandstone that shows itself one phase in three and is thinner than it looks; hold the ten-pace band where its spit cannot reach, let it close, and finish it in two strikes on its lunge" },
  moss: { name: "THE MOSS", epithet: "a glimmer that learned the elven shade — it does not chase you, it creeps to the moss on the way you are going and lies there; break your line so its post is worthless, and strike on the spit beat, never on its opening guard" },
};
function startIntro(kind) {
  if (state.introduced.has(kind)) return;
  state.introduced.add(kind);
  LS.set("nova-phox-introduced", [...state.introduced]);
  state.introKind = kind;
  state.introUntil = performance.now() + 2100;
  const intro = MONSTER_INTROS[introKindKey(kind)];
  const card = $("introcard");
  $("intro-name").textContent = intro.name;
  $("intro-epithet").textContent = intro.epithet;
  const ic = $("intro-portrait");
  if (ic) drawPortraitFor(introKindKey(kind), ic, { heartOpacity: 0.16 });
  card.style.display = "block";
  card.classList.remove("show");
  void card.offsetWidth;
  card.classList.add("show");
  if (hemi) hemi.intensity *= 0.45; // the spotlight: the world dims around it
  setTimeout(() => {
    card.style.display = "none";
    if (hemi) hemi.intensity /= 0.45;
    state.introKind = null;
  }, 2100);
}
function introKindKey(kind) {
  if (kind === "flicker") return "flicker"; // THE FLICKER: its intro card fires under its own name
  if (kind === "bracehold") return "bracehold"; // THE BRACEHOLD: its intro card fires under its own name
  if (kind === "undercut") return "undercut"; // THE UNDERCUT: its intro card fires under its own name
  if (kind === "stratum") return "stratum"; // THE STRATUM: its intro card fires under its own name
  if (kind === "thicket") return "thicket"; // THE THICKET: its intro card fires under its own name
  if (kind === "withe") return "withe"; // THE WITHE: its intro card fires under its own name
  if (kind === "bloom") return "bloom"; // THE BLOOM: its intro card fires under its own name
  if (kind === "reach") return "reach"; // THE REACH: its intro card fires under its own name
  if (kind === "pale") return "pale"; // THE PALE: its intro card fires under its own name
  if (kind === "pillar") return "pillar"; // THE PILLAR: its intro card fires under its own name
  if (kind === "mesa") return "mesa"; // THE MESA: its intro card fires under its own name
  if (kind === "moss") return "moss"; // THE MOSS: its intro card fires under its own name
  return kind === "guardian" || kind === "wisp" || kind === "husk" ? kind : "surface";
}

// EE 1037 (items 1+3): the Shadow's chest-Heart, rendered per frame.
// Shuttered, it is a glimmer (0.16) — under Fox Vision it stands at
// a readable 0.55, a dim outline of strands: "your vision alone can
// fix it." In the telegraph it gathers (0.9, and the body rears —
// a lift and a swell the fox can read across the hall); in the
// exposure it flares full and breathes. The eyes flare with the
// telegraph: the tell is the whole body, not a UI marker.
function syncGuardianHeart(m, mesh, now) {
  const heart = mesh.userData.heartMesh;
  if (!heart) return;
  const st = m.boss ? m.boss.state : "guard";
  let target = 0.16, hs = 1;
  if (st === "exposed") { target = 1; hs = 1.12 + Math.sin(now / 170) * 0.09; }
  else if (st === "telegraph") target = 0.9;
  else if (st === "rush") target = 0.85;
  else if (st === "wind") target = 0.7;
  else if (visionReveals(m)) target = 0.55;
  const mt = heart.material;
  mt.opacity += (target - mt.opacity) * 0.35;
  heart.scale.setScalar(hs);
  if (st === "telegraph") {
    mesh.position.y += 0.22; // the rear: it rises on its legs to fall
    mesh.scale.multiplyScalar(1.07);
    for (const mtx of mesh.userData.mats) {
      if (mtx.userData.isEye) mtx.emissiveIntensity = (mtx.userData.baseEI ?? 1) * 2.2;
    }
  }
}

// EE 1037 (item 1): the Heart at the Deep Stone — a sprite of the
// shared drawing, floating over the pedestal as the heart floats in
// access-granted, breathing on the Drectorize pulse (brighten,
// settle; ~4 s). Claimed, it dims to an ember: the piece is taken,
// the place remembers. Built once, in the Hall's own register.
let stoneHeart = null;
function buildStoneHeart() {
  if (stoneHeart) return;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: heartTexture(), transparent: true, opacity: 0.95, depthWrite: false }));
  sp.position.set(DUNGEON.deepStone.x + 0.5, DUNGEON.deepStone.y + 1.7, DUNGEON.deepStone.z + 0.5);
  sp.scale.setScalar(1.15);
  scene.add(sp);
  stoneHeart = sp;
}
function stepStoneHeart(now) {
  buildStoneHeart();
  if (!stoneHeart) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 640); // ~4 s breathing period
  const claimed = sub.questDone;
  stoneHeart.material.opacity = claimed ? 0.22 : 0.78 + pulse * 0.22;
  stoneHeart.scale.setScalar((claimed ? 0.8 : 1.15) * (1 + pulse * 0.06));
}

function monsterWorldPos(m) {
  const bx = (m.px !== undefined ? m.px : m.gx) * 2 + 1, bz = (m.py !== undefined ? m.py : m.gy) * 2 + 1; // F-GAME-51: the view reads the continuous position when present
  const y = m.kind === "guardian"
    ? DUNGEON.floorY + 1
    : sub.groundHeightAt(m.realmId, bx, bz) + 1; // F-GAME-44 (EE 1446): the mesh stands on the EDITED ground — the ground _monsterPassable reads — never sunk in (or floating off) carved or built geometry (was heightAt: unedited generation)
  return { x: bx + 0.5, y, z: bz + 0.5 };
}
// EE 1023 (item 3): the cute interactions. When nothing is wrong —
// no grudge, no featured introduction, no crossing — neighbours
// sometimes turn to each other and hop in turns, and a thing near
// the fox sometimes twirls, pleased with itself. Deterministic
// windows off the tick hash, so every client sees the same charm.
function cuteMotion(m, mesh, now, dt) {
  if (m.aggro || m.engaged || state.transit || now < state.introUntil) return; // F-GAME-97: an ENGAGED thing never charms either — the neighbour-turn and the twirl below override the mesh yaw the heading just set, which is the face-away defect in the view
  const win = Math.floor(now / 2600);
  const h = kernels.hash(`cute|${m.id}|${win}`) % 100;
  if (m.kind !== "wisp") {
    // A neighbour within about five blocks: face it, and hop.
    let near = null;
    for (const o of sub.monsters) {
      if (o === m || !o.alive || o.realmId !== m.realmId || o.kind === "wisp") continue;
      const d = Math.hypot(o.gx - m.gx, o.gy - m.gy);
      if (d > 0 && d <= 2.6) { near = o; break; }
    }
    if (near && h < 30) {
      mesh.rotation.y = Math.atan2(near.gx - m.gx, near.gy - m.gy) - Math.PI / 2;
      const ph = (now % 2600) / 2600;
      if (ph > 0.55) mesh.position.y += Math.abs(Math.sin(ph * Math.PI * 4)) * 0.16;
      return;
    }
  }
  // A lone familiar near the fox, feeling fine: a slow twirl.
  const dFox = Math.hypot(m.gx * 2 + 1 - state.pos.x, m.gy * 2 + 1 - state.pos.z);
  if (dFox < 9 && h >= 30 && h < 42) mesh.rotation.y += dt * 1.6;
}


// THE WHISTLER (F-GAME-90 slice 1, EE 1589): the flicker's redesign
// animation — split blink, held grin, lagging tail chain, absolute
// stillness, mid-stride re-entry. All timing reads the pure helpers
// in world.js; the shipped accel model and phase behaviour are
// untouched — this is only how the mesh wears them.
const whistlerWhistleAt = new Map(); // monster id -> last whistle (ms)
function syncWhistler(m, mesh, now, dt) {
  const u = mesh.userData;
  if (!u.whistlerTail) return;
  // Gesture clock: advances only while he moves — frozen whole in
  // the stillness, so he resumes MID-gesture, never from a reset.
  const p = monsterWorldPos(m);
  const moved = u.whistlerLastPos ? Math.hypot(p.x - u.whistlerLastPos.x, p.z - u.whistlerLastPos.z) : 0;
  u.whistlerLastPos = { x: p.x, z: p.z };
  u.whistlerGesture = whistlerGesturePhase(u.whistlerGesture || 0, moved > 0.001, dt);
  const gp = u.whistlerGesture || 0;
  if (u.whistlerLegs) u.whistlerLegs.forEach((leg, i) => { leg.rotation.z = Math.sin(gp + i * Math.PI) * 0.45; });
  if (u.whistlerArms) u.whistlerArms.forEach((arm, i) => { arm.rotation.z = Math.sin(gp + i * Math.PI) * 0.22; });
  // The tail decides separately: it follows the heading he had
  // WHISTLER_TAIL_LAG_MS ago, link by link down the chain.
  u.whistlerHeadingHist = u.whistlerHeadingHist || [];
  u.whistlerHeadingHist.push({ t: now, h: m.heading || 0 });
  while (u.whistlerHeadingHist.length > 2 && u.whistlerHeadingHist[1].t <= now - WHISTLER_TAIL_LAG_MS) u.whistlerHeadingHist.shift();
  const lagYaw = angleWrap((u.whistlerHeadingHist[0].h || 0) - (m.heading || 0));
  u.whistlerTail.forEach((seg, i) => { seg.rotation.y = lagYaw * (0.55 + i * 0.14) + Math.sin(gp - i * 0.7) * 0.1; });
  // The split blink — never together, never while out of phase.
  const blink = whistlerBlinkState(now, !sub.monsterVisible(m));
  if (u.whistlerEyes) {
    u.whistlerEyes.left.scale.y = blink.leftClosed ? 0.08 : 1;
    u.whistlerEyes.right.scale.y = blink.rightClosed ? 0.08 : 1;
  }
  // The grin holds 2.5 s past disengage.
  const engagedNow = !!(m.engaged || m.aggro);
  if (u.whistlerWasEngaged && !engagedNow) u.whistlerDisengagedAt = now;
  u.whistlerWasEngaged = engagedNow;
  const sinceDis = u.whistlerDisengagedAt === undefined ? null : now - u.whistlerDisengagedAt;
  if (u.whistlerGrin) u.whistlerGrin.visible = whistlerGrinActive(engagedNow, sinceDis);
  // Re-entry: he materializes mid-stride — one frame of slide
  // before the accel curve catches him, legs caught mid-step.
  const visNow = sub.monsterVisible(m);
  if (visNow && u.whistlerWasVisible === false) u.whistlerSlide = WHISTLER_REENTRY_SLIDE_FRAMES;
  u.whistlerWasVisible = visNow;
  if ((u.whistlerSlide || 0) > 0) {
    u.whistlerSlide -= 1;
    const h = m.heading || 0;
    mesh.position.x -= Math.cos(h) * WHISTLER_REENTRY_SLIDE_CELLS * 2;
    mesh.position.z -= Math.sin(h) * WHISTLER_REENTRY_SLIDE_CELLS * 2;
    if (u.whistlerLegs) { u.whistlerLegs[0].rotation.z = 0.5; u.whistlerLegs[1].rotation.z = -0.5; }
  }
}

function syncMonsterMeshes(dt) {
  clearOrphanPopup(); // F-GROK-9 (d): no status word outlives its creature
  const seen = new Set();
  const barSeen = new Set(); // F-GAME-94: monsters whose HP bar stands this frame
  const now = performance.now();
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm) continue;
    seen.add(m.id);
    if (syncHpBarSprite(m)) barSeen.add(m.id); // F-GAME-94: the bar follows the fight state, updated on the same frame the mesh syncs (strikes land through strikeMonster -> hp, read here)
    // Banter glimpse tracking: a dark thing's phase turning visible
    // is a glimpse; its ending is one too. The wisp stays in the
    // light and is never a familiar.
    if (m.kind !== "wisp") {
      const vis = sub.monsterVisible(m);
      const was = banterVis.get(m.id) || false;
      if (vis && !was) {
        banterVis.set(m.id, true);
        banterVisSince.set(m.id, performance.now());
        const p = monsterWorldPos(m);
        const dx = p.x - state.pos.x, dz = p.z - state.pos.z;
        const dist = Math.hypot(dx, dz);
        const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
        const bearing = Math.acos(Math.max(-1, Math.min(1,
          (dx * fx + dz * fz) / (dist || 1)))) * 180 / Math.PI;
        let second = false;
        for (const m2 of sub.monsters) {
          if (m2 !== m && m2.alive && m2.realmId === state.realm &&
              m2.kind !== "wisp" && sub.monsterVisible(m2)) second = true;
        }
        const bNow = performance.now();
        banterFire({ type: "glimpse", monsterId: m.id, kind: m.kind, realm: state.realm,
          dist, bearingDeg: bearing, secondVisible: second,
          afterStillMs: bNow - banterLastMoveAt,
          playerMoving: Math.hypot(state.vel.x, state.vel.z) > 0.5,
          turnedRecently: bNow - banterLastTurnAt < 1500,
          longDarkMs: bNow - banterLastGlimpseAt });
        banterLastGlimpseAt = bNow;
        // THE WHISTLER: a glimpse of him comes with the whistle —
        // once per glimpse-cycle per thing, never a chorus.
        if (m.kind === "flicker" && bNow - (whistlerWhistleAt.get(m.id) || -Infinity) > 9000) {
          whistlerWhistleAt.set(m.id, bNow);
          sfx.whistlerWhistle();
        }
      } else if (!vis && was) {
        banterVis.set(m.id, false);
        banterFire({ type: "glimpseEnd", monsterId: m.id,
          durationMs: performance.now() - (banterVisSince.get(m.id) || performance.now()),
          struck: banterStruck.has(m.id) });
        banterStruck.delete(m.id);
      }
    }
    let mesh = monsterMeshes.get(m.id);
    if (!mesh) {
      mesh = buildMonsterMesh(m.kind);
      monsterMeshes.set(m.id, mesh);
      scene.add(mesh);
      const p = monsterWorldPos(m);
      mesh.position.set(p.x, p.y, p.z);
    }
    // Fades, never pops (feedback #6): the glimpse cycle becomes an
    // opacity ramp. The Bright Charm stretches the glimpse — a
    // phase-1 thing shows as a faint shape (0.22) instead of nothing.
    // Fox Vision (Will, 2026-11-26): inside the Hall, a revealed
    // familiar stands at full presence in EVERY phase — the fox
    // sees it, lit, instead of catching its glimpses.
    const revealed = visionReveals(m);
    let target = 0;
    if (m.kind === "wisp") target = 1;
    else if (sub.monsterVisible(m) || revealed) target = 1;
    else if (state.charms.bright && m.phase === 1) target = 0.22;
    const cur = mesh.userData.opacity || 0;
    const next = cur + (target - cur) * Math.min(1, dt * 5);
    mesh.userData.opacity = next;
    mesh.userData.visionLit = revealed;
    for (const mt of mesh.userData.mats) {
      mt.opacity = next;
      // Lit: a revealed familiar burns brighter in every material,
      // so it reads through the Hall's dark instead of merely
      // fading in. The boost scales the material's own emissive —
      // nothing new is painted on the thing.
      mt.emissiveIntensity = (mt.userData.baseEI ?? 1) * (revealed ? 2.4 : 1);
    }
    // EE 1023 (item 3): red when attacked — a struck thing burns
    // hot for a breath; an aggroed one keeps an ember until its
    // grudge cools in subspace.
    const hitAge = now - (monsterHitAt.get(m.id) ?? -Infinity);
    const heat = Math.max(hitAge < 700 ? 1 - hitAge / 700 : 0, m.aggro ? 0.38 : 0);
    for (const mt of mesh.userData.mats) {
      if (!mt.userData.baseColor) continue;
      if (heat > 0) {
        mt.color.copy(mt.userData.baseColor).lerp(RED_HOT, heat * 0.55);
        mt.emissive.copy(mt.userData.baseEmissive).lerp(RED_HOT, heat * 0.85);
      } else {
        mt.color.copy(mt.userData.baseColor);
        mt.emissive.copy(mt.userData.baseEmissive);
      }
    }
    mesh.visible = next > 0.03;
    if (mesh.visible) {
      const p = monsterWorldPos(m);
      const target3 = new THREE.Vector3(p.x, p.y, p.z);
      mesh.position.lerp(target3, 1 - Math.pow(0.001, dt));
      const bob = m.kind === "wisp" ? Math.sin(now / 480) * 0.12 : 0;
      mesh.position.y += bob;
      // A2-MONSTER: the morph shows — each stage stands larger.
      const s = (m.kind === "guardian" ? 1.7 : m.kind === "husk" ? 1.3 : m.kind === "flicker" ? 0.8 : m.kind === "bracehold" ? 1.1 : 1) * (m.kind === "flicker" ? 1 : (1 + Math.sin(now / 260) * 0.05)) * (1 + (m.fightStage || 0) * 0.26); // THE WHISTLER breathes NEVER — the flicker's scale carries no breath factor (F-GAME-90: idle is absolute stillness) // F-GROK-9 (a): 0.26/stage (was 0.14) — Kindled stands 1.26x, Unbound 1.52x: visibly larger, not a nudge; THE FLICKER stands at 0.8 scale
      // THE FLICKER strobe: a brief flare at each stop, dark while it
      // runs — a state flag the mesh reads, never a steady light.
      if (m.kind === "flicker") mesh.userData.strobe = !m._flickerBursting;
      if (m.kind === "flicker") syncWhistler(m, mesh, now, dt); // THE WHISTLER: blink, grin, tail, stillness, slide
      // A2-MONSTER: the recoil shows — a struck thing flinches back
      // from the fox and squashes while subspace's recoilTicks last.
      if ((m.recoilTicks || 0) > 0) {
        const k = (m.recoilTicks / RECOIL_TICKS) * 0.55;
        const rx = target3.x - state.pos.x, rz = target3.z - state.pos.z;
        const rl = Math.hypot(rx, rz) || 1;
        // Set from the target, never accumulated: the flinch is an
        // offset from where the thing stands, not a walk.
        mesh.position.x = target3.x + (rx / rl) * k;
        mesh.position.z = target3.z + (rz / rl) * k;
      }
      mesh.scale.setScalar(s);
      if ((m.recoilTicks || 0) > 0) mesh.scale.y *= 0.9; // A2-MONSTER: the flinch squash
      // F-GAME-95: the strike-applied reaction — the struck thing itself
      // reacts: it is pushed visually away from the fox, tilts, and
      // pulses, decaying with strikeFlinchTicks back to rest. VISUAL
      // ONLY: every write here is to the mesh (position offset from
      // target3, rotation.z, scale), never to the monster's subspace
      // position, velocity, or accel. Distinct from the fox's swing
      // (ATTACK_ANIM_SCALE, untouched) and from the recoilTicks offset
      // above (2 ticks); this reaction runs STRIKE_FLINCH_TICKS.
      const sfPose = strikeFlinchPose(m.strikeFlinchTicks || 0, m.kind);
      if (sfPose.active) {
        const sfx2 = target3.x - state.pos.x, sfz2 = target3.z - state.pos.z;
        const sfl = Math.hypot(sfx2, sfz2) || 1;
        mesh.position.x += (sfx2 / sfl) * sfPose.offset;
        mesh.position.z += (sfz2 / sfl) * sfPose.offset;
        mesh.scale.multiplyScalar(sfPose.scalePulse);
      }
      if (m.kind === "guardian") syncGuardianHeart(m, mesh, now);
      // F-GAME-41: the rendered facing IS the subspace heading —
      // the mesh turns as the monster turns (capped), never snaps
      // to the fox per frame. Kinds without a heading (the wisp:
      // stationary, never engages) keep the old face-the-fox yaw.
      if (m.kind !== "wisp" && m.heading !== null && m.heading !== undefined && isFinite(m.heading)) {
        mesh.rotation.y = monsterMeshYaw(m.heading);
      } else {
        mesh.rotation.y = Math.atan2(state.pos.x - p.x, state.pos.z - p.z) - Math.PI / 2;
      }
      mesh.rotation.z = sfPose.tilt; // F-GAME-95: the tilt half of the reaction — 0 at rest, so the mesh settles exactly back (sfPose is this frame's strikeFlinchPose)
      // F-GAME-97 STANCE: an engaged thing stands to fight — leaned
      // toward the fox (the mesh's front is +x local, so the lean is
      // a negative z-tilt of the top toward the front), lowered, and
      // shifted a step along its heading. Every term comes from the
      // pure monsterThreatStance read, so a thing that is not in a
      // fight is posed exactly as shipped. The lean is applied with
      // -= so a strike flinch's own rotation.z (F-GAME-95, assigned
      // earlier in this sync) ADDS with it in the merged build; the
      // crouch multiplies scale.y alongside the recoil squash and
      // the flinch pulse; the shift adds to the mesh position the
      // recoil/flinch offsets already wrote. The Whistler's stance
      // terms are all zero — his stillness is untouched.
      const stance97 = monsterThreatStance(m);
      if (stance97.active) {
        mesh.rotation.z -= stance97.leanRad;
        mesh.scale.y *= (1 - stance97.crouchFrac);
        if (stance97.shift > 0 && m.heading !== null && m.heading !== undefined && isFinite(m.heading)) {
          mesh.position.x += Math.cos(m.heading) * stance97.shift;
          mesh.position.z += Math.sin(m.heading) * stance97.shift;
        }
      }
      if (m.kind !== "flicker") cuteMotion(m, mesh, now, dt); // EE 1023 (item 3): charm, when nothing is wrong — THE WHISTLER is exempt: no charm motion, his stillness is the point (F-GAME-90)
      // Featured introduction, once per kind (feedback #8).
      if (target === 1 && next > 0.6 && !state.introduced.has(introKindKey(m.kind))) {
        const d = Math.hypot(state.pos.x - p.x, state.pos.z - p.z);
        if (d < 30) startIntro(m.kind);
      }
    }
  }
  for (const [id, mesh] of monsterMeshes) {
    if (!seen.has(id)) {
      scene.remove(mesh);
      monsterMeshes.delete(id);
    }
  }
  // F-GAME-94: a bar clears with its fight — death, disengage, or
  // leaving the realm removes the sprite the frame it stops standing.
  for (const [id, rec] of hpBarSprites) {
    if (!barSeen.has(id)) {
      scene.remove(rec.sprite);
      rec.tex.dispose();
      hpBarSprites.delete(id);
    }
  }
}

// ---------- wg9: gummy bears in the view (creatures, NOT monsters) ----------
// Small bear-shaped beings at roughly fox-cub scale: a soft,
// translucent, candy-coloured body (the realm's derived accent2
// tints the candy, via wg7's paletteFor \u2014 never a chosen table),
// round ears, stub legs. They are rendered from sub.gummies, the
// world's own roll \u2014 never from sub.monsters \u2014 and nothing in
// this view layer can strike, hurt, or fight them: there is no
// code path from a gummy mesh to any combat surface.
const gummyMeshes = new Map(); // gummy id -> THREE.Group
function buildGummyMesh(g) {
  const grp = new THREE.Group();
  const candy = new THREE.Color(0xff8fb3)
    .lerp(new THREE.Color(paletteFor(g.realmId).accent2), 0.35);
  const mat = new THREE.MeshLambertMaterial({
    color: candy, emissive: candy, emissiveIntensity: 0.25,
    transparent: true, opacity: 0.88,
  });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x4a2436, transparent: true, opacity: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 0.6), mat);
  body.position.y = 0.52;
  grp.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.48), mat);
  head.position.set(0.42, 0.78, 0);
  grp.add(head);
  for (const dz of [-0.18, 0.18]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), mat);
    ear.position.set(0.36, 1.06, dz);
    grp.add(ear);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.09), darkMat);
    eye.position.set(0.69, 0.82, dz);
    grp.add(eye);
  }
  for (const [dx, dz] of [[-0.26, -0.18], [0.26, -0.18], [-0.26, 0.18], [0.26, 0.18]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), darkMat);
    leg.position.set(dx, 0.12, dz);
    grp.add(leg);
  }
  grp.scale.setScalar(0.85); // roughly fox-cub scale
  return grp;
}
function gummyWorldPos(g) {
  const bx = g.gx * 2 + 1, bz = g.gy * 2 + 1;
  return { x: bx + 0.5, y: heightAt(g.realmId, bx, bz) + 1, z: bz + 0.5 };
}
function syncGummyMeshes(dt) {
  const seen = new Set();
  const now = performance.now();
  for (const g of sub.gummies) {
    if (!g.alive || g.realmId !== state.realm) continue;
    seen.add(g.id);
    let mesh = gummyMeshes.get(g.id);
    if (!mesh) {
      mesh = buildGummyMesh(g);
      gummyMeshes.set(g.id, mesh);
      scene.add(mesh);
      const p0 = gummyWorldPos(g);
      mesh.position.set(p0.x, p0.y, p0.z);
    }
    const p = gummyWorldPos(g);
    const target3 = new THREE.Vector3(p.x, p.y + Math.sin(now / 520 + g.id) * 0.05, p.z);
    mesh.position.lerp(target3, 1 - Math.pow(0.001, dt));
    // Ambling bears face their home-ward drift / away from the fox
    // when close \u2014 the amble-away step itself lives in subspace
    // (world.js _gummyTick); the view only turns the form.
    mesh.rotation.y = Math.atan2(state.pos.x - p.x, state.pos.z - p.z) - Math.PI / 2;
  }
  for (const [id, mesh] of gummyMeshes) {
    if (!seen.has(id)) { scene.remove(mesh); gummyMeshes.delete(id); }
  }
}

// ---------- placed things in the view: the Lance and the charms --------------

const itemMeshes = new Map(); // item id -> THREE.Group
// The Small Sword's form (EE 995, item 11): bright blade, gold
// guard, dark grip — the Lance's glow idiom at a smaller scale.
// One construction, two homes: the world item, and (EE 1023, item
// 5) the sword the fox's own hand shows when it swings.
function buildSwordInto(g, glow) {
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.8, 0.17), glow(0xdfe9ff));
  blade.position.y = 1.02;
  g.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), glow(0xffffff));
  tip.position.y = 1.53;
  g.add(tip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.22), glow(0xffd23f));
  guard.position.y = 0.6;
  g.add(guard);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x3a2a18, roughness: 0.9 }));
  grip.position.y = 0.42;
  g.add(grip);
}

function buildItemMesh(it) {
  const g = new THREE.Group();
  const glow = (color) => new THREE.MeshLambertMaterial({
    color, emissive: color, emissiveIntensity: 0.85, transparent: true, opacity: 0.95,
  });
  if (it.kind === "lance") {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), glow(0x00c8ff));
    shaft.position.y = 1.1;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), glow(0xeafcff));
    tip.position.y = 2.35;
    g.add(tip);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.9, 7, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x33baff, transparent: true, opacity: 0.13,
        side: THREE.DoubleSide, depthWrite: false,
      }));
    beam.position.y = 3.5;
    g.add(beam);
  } else if (it.kind === "sword") {
    buildSwordInto(g, glow);
  } else if (it.kind === "muffin") {
    // wg9: a starstuff muffin \u2014 a small baked form: a cup, a domed
    // top, and a faint galaxy-tinted glow in the realm's DERIVED
    // accent2 (wg7's derivedPaletteFor via paletteFor \u2014 starstuff
    // wears the realm's own coordinate colour, design \u00a74.3).
    const accent2 = paletteFor(it.realmId).accent2;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.26, 10),
      new THREE.MeshLambertMaterial({ color: 0x9a6a38 }));
    cup.position.y = 0.55;
    g.add(cup);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), glow(accent2));
    dome.scale.y = 0.72;
    dome.position.y = 0.72;
    g.add(dome);
    const halo = new THREE.PointLight(accent2, 0.5, 5); // faint glow, never bright
    halo.position.y = 0.9;
    g.add(halo);
  } else {
    const colors = { swift: 0x00e5ff, ward: 0x2979ff, bright: 0xb3f1ff };
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), glow(colors[it.kind] || 0xffffff));
    gem.position.y = 1.0;
    g.add(gem);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.22, 0.7),
      new THREE.MeshLambertMaterial({ color: 0x46586e }));
    base.position.y = 0.42;
    g.add(base);
  }
  return g;
}
function itemWorldPos(it) {
  const y = it.y !== null && it.y !== undefined
    ? it.y
    : heightAt(it.realmId, it.bx, it.bz) + 1;
  return { x: it.bx + 0.5, y, z: it.bz + 0.5 };
}

// ---------- Joy, present (EE 995, item 8) -----------------------------------
// Will: "Joy should be present, visually." She has been a voice
// since demo22; now she has a form: an APERTURE WISP — a bright
// core turning inside a thin ring, the aperture she names herself
// ("your aperture shift", N-01). She hovers at the fox's shoulder
// on a lagging follow, bobs gently, and brightens and opens while
// she speaks. No collision, no strike target, not a monster — a
// companion light. (Design record: FEEDBACK-995-REPORT.md.)
const JOY_GOLD = new THREE.Color(0xf9dd74); // the declaration's gold
const JOY_TEAL = new THREE.Color(0x2fae94); // toward the soul-print's teal, kept luminous
let joyMesh = null;
function buildJoy() {
  if (joyMesh) return;
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x00d9ff }));
  ring.rotation.x = Math.PI / 2.4;
  g.add(core); g.add(ring);
  g.userData = { core, ring };
  g.position.copy(state.pos);
  scene.add(g);
  joyMesh = g;
}
// ---------- the way to the Hall (EE 1023, item 6) ---------------------------
// Will: "waypoints to the hall." A pillar of golden light stands
// over the Unexpected Hall's entrance shaft while the quest is
// unfinished — visible across Nova, gone once the fox has stood
// at the Deep Stone — and a diamond rides the screen pointing the
// way, with the distance in blocks.
let hallBeacon = null;
function buildHallBeacon() {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd76a, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 60, 12, 1, true), beamMat);
  beam.position.y = 30;
  g.add(beam);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.9),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  gem.position.y = 13;
  g.add(gem);
  g.userData = { beamMat, gem };
  g.position.set(DUNGEON.shaftX + 0.5, DUNGEON.surfaceY, DUNGEON.shaftZ + 0.5);
  g.visible = false;
  scene.add(g);
  hallBeacon = g;
}

const _wpV = new THREE.Vector3();
function stepWaypoint(now) {
  const el = $("waypoint");
  const show = state.realm === "nova" && !sub.questDone && !playerInHall();
  if (hallBeacon) {
    hallBeacon.visible = show;
    if (show) {
      hallBeacon.userData.gem.rotation.y = now / 700;
      hallBeacon.userData.gem.position.y = 13 + Math.sin(now / 600) * 0.5;
      hallBeacon.userData.beamMat.opacity = 0.13 + 0.05 * Math.sin(now / 900);
    }
  }
  if (!el) return;
  if (!show) { el.style.display = "none"; return; }
  const tx = DUNGEON.shaftX + 0.5, tz = DUNGEON.shaftZ + 0.5;
  const dist = Math.hypot(state.pos.x - tx, state.pos.z - tz);
  if (dist < 7) { el.style.display = "none"; return; }
  _wpV.set(tx, state.pos.y + 6, tz).project(camera);
  const holder = $("stage");
  const w = holder.clientWidth, h = holder.clientHeight;
  let nx = _wpV.x * 0.5 + 0.5, ny = -_wpV.y * 0.5 + 0.5;
  const behind = _wpV.z > 1;
  if (behind) { nx = 1 - nx; ny = 1; }
  const mgn = 0.07;
  const cxp = Math.min(Math.max(nx, mgn), 1 - mgn);
  const cyp = Math.min(Math.max(ny, mgn), 1 - mgn);
  el.style.display = "block";
  el.style.left = (cxp * w) + "px";
  el.style.top = (cyp * h) + "px";
  el.textContent = `◆ ${Math.round(dist)}`;
  el.classList.toggle("edge", behind || cxp !== nx || cyp !== ny);
}

function stepJoy(now, dt) {
  if (!joyMesh) return;
  const u = joyMesh.userData;
  // F-GAME-62: Joy's station is the front-quarter anchor (world.js
  // joyAnchor) — ahead of the fox, in view; she was stationed
  // behind him (back 1.15) and hid by construction.
  const anchor = joyAnchor(state.pos, state.yaw);
  const tx = anchor.x;
  const tz = anchor.z;
  const ty = anchor.y + Math.sin(now / 340) * 0.12;
  const k = 1 - Math.exp(-dt * JOY_FOLLOW_RATE);
  joyMesh.position.x += (tx - joyMesh.position.x) * k;
  joyMesh.position.y += (ty - joyMesh.position.y) * k;
  joyMesh.position.z += (tz - joyMesh.position.z) * k;
  u.ring.rotation.z += dt * 1.4;
  u.core.rotation.y += dt * 0.9;
  const speaking = !!(typeof narration !== "undefined" && narration && narration.speakingId);
  // EE 1037 (item 2): in a fight Joy cups her light the way the
  // devotari figures carry theirs — the gold core kindles toward
  // the declaration's gold, the ring deepens from nova cyan toward
  // a luminous teal, and she swells a little — more at the Shadow
  // than at a lesser dark. (Her voice carries the same direction:
  // item 5.)
  const fight = state.guardianEncounter ? 1 : (battleOn ? 0.6 : 0);
  u.flare = (u.flare || 0) + (fight - (u.flare || 0)) * Math.min(1, dt * 3);
  const target = Math.max(speaking ? 1.45 : 1.0, 1 + u.flare * 0.35);
  joyMesh.scale.setScalar(joyMesh.scale.x + (target - joyMesh.scale.x) * Math.min(1, dt * 6));
  u.core.material.color.setHex(speaking ? 0xffffff : 0xfff3c4)
    .lerp(JOY_GOLD, u.flare * 0.8);
  u.ring.material.color.setHex(0x00d9ff).lerp(JOY_TEAL, u.flare);
  refreshJoyPortraits(false);
}

function syncItemMeshes(now) {
  for (const it of sub.items) {
    let mesh = itemMeshes.get(it.id);
    if (it.taken) {
      if (mesh) { scene.remove(mesh); itemMeshes.delete(it.id); }
      continue;
    }
    if (it.realmId !== state.realm) {
      if (mesh) { scene.remove(mesh); itemMeshes.delete(it.id); }
      continue;
    }
    if (!mesh) {
      mesh = buildItemMesh(it);
      itemMeshes.set(it.id, mesh);
      scene.add(mesh);
    }
    const p = itemWorldPos(it);
    mesh.position.set(p.x, p.y + Math.sin(now / 600 + it.bx) * 0.08, p.z);
    mesh.rotation.y = now / 900 + it.bx;
  }
  // Taking: walk into a thing and it is yours (inscribed by world.js).
  const it = sub.itemAt(state.realm, state.pos.x, state.pos.z);
  if (it && Math.abs((itemWorldPos(it).y) - state.pos.y) < 2.6) {
    const def = sub.pickupItem(it.id);
    if (def) {
      applyItemEffect(def);
      sfx.powerup(); // EE 995 (item 10): a found powerup SOUNDS...
      showPowerup(def.name); // ...and is announced, center-screen
      sfx.melody([5, 9], { gap: 90 }); // v5: a pickup's two-note lift (#13)
      toast(`${def.name} is yours — ${def.blurb}. ${itemUseLine(def)}`, 9000);
      syncHud();
      syncReadout();
    }
  }
}
// EE 1034 (item 2): what a thing is FOR, in the fox's own
// terms — the def's use line (world.js ITEM_DEFS), with the
// how composed from the bindings the fox actually holds, so
// a remapped key is the key the sentence names.
function itemUseLine(def) {
  if (!def || !def.use) return "";
  let u = def.use;
  if (def.weapon) u += ` In hand it strikes with ${keyName(BIND.strike)}; swap what the hand holds with ${keyName(BIND.equip)}.`;
  return u;
}

function applyItemEffect(def) {
  // wg9: the design's one proposed interaction \u2014 a starstuff
  // muffin is eaten on pickup and restores 2 HP, once (pickupItem
  // takes it exactly once and inscribes the consumption).
  if (def.kind === "muffin") { state.hp = Math.min(state.maxHp, state.hp + (def.heal || MUFFIN_HEAL)); }
  if (def.kind === "lance") { state.ownsLance = true; state.weapon = "lance"; }
  // The Small Sword fills an empty hand; it never takes the
  // Star Lance's place (and the Lance, once held, is kept).
  // EE 1023 (item 5): ownership is remembered either way — which
  // weapon the hand holds is the equip action's business now.
  if (def.kind === "sword") {
    state.ownsSword = true;
    if (state.weapon !== "lance") state.weapon = "sword";
  }
  if (def.kind === "swift") state.charms.swift = true;
  if (def.kind === "bright") state.charms.bright = true;
  if (def.kind === "ward") { state.charms.ward = true; state.wardCharge = 1; }
}

// ---------- player physics (the view obeys subspace gravity) ----------------

const HALF = 0.3, PHEIGHT = 1.8;
function playerBox() {
  const minY = state.gravDir > 0 ? state.pos.y : state.pos.y - PHEIGHT;
  return {
    minX: state.pos.x - HALF, maxX: state.pos.x + HALF,
    minY, maxY: minY + PHEIGHT,
    minZ: state.pos.z - HALF, maxZ: state.pos.z + HALF,
  };
}
function collides() {
  const b = playerBox();
  const x0 = Math.floor(b.minX), x1 = Math.floor(b.maxX - 1e-7);
  const y0 = Math.floor(b.minY), y1 = Math.floor(b.maxY - 1e-7);
  const z0 = Math.floor(b.minZ), z1 = Math.floor(b.maxZ - 1e-7);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++)
        if (solidAt(x, y, z)) return true;
  return false;
}
function moveAxis(axis, delta) {
  if (delta === 0) return false;
  // Substep so a fast fall can never tunnel through a 1-block floor.
  if (axis === "y" && Math.abs(delta) > 0.4) {
    const steps = Math.ceil(Math.abs(delta) / 0.4);
    let hit = false;
    for (let i = 0; i < steps; i++) {
      if (moveAxis("y", delta / steps)) { hit = true; break; }
    }
    return hit;
  }
  state.pos[axis] += delta;
  if (!collides()) return false;
  // Clamp back to the boundary of the block we hit.
  const b = playerBox();
  if (axis === "x") {
    state.pos.x = delta > 0
      ? Math.floor(b.maxX) - HALF - 1e-4
      : Math.floor(b.minX) + 1 + HALF + 1e-4;
  } else if (axis === "z") {
    state.pos.z = delta > 0
      ? Math.floor(b.maxZ) - HALF - 1e-4
      : Math.floor(b.minZ) + 1 + HALF + 1e-4;
  } else {
    if (state.gravDir > 0) {
      state.pos.y = delta > 0
        ? Math.floor(b.maxY) - PHEIGHT - 1e-4
        : Math.floor(b.minY) + 1 + 1e-4;
    } else {
      // Feet are the TOP of the box when down is up.
      state.pos.y = delta > 0
        ? Math.floor(b.maxY) - 1e-4 + 0 // moving up, feet stop at block bottom
        : Math.floor(b.minY) + 1 + PHEIGHT + 1e-4;
      if (delta > 0) state.pos.y = Math.floor(b.maxY) - 1e-4;
    }
  }
  // If still colliding (corner case), revert the move entirely.
  if (collides()) state.pos[axis] -= delta;
  return true;
}

// Horizontal move with a one-block step assist: meadow ground rises
// and falls a block at a time, and a fox should flow over it, not
// snag. (Stepping is toward away-from-ground, so it works on a
// ceiling too.)
function moveHorizontal(axis, delta) {
  const startA = state.pos[axis], startY = state.pos.y;
  if (!moveAxis(axis, delta)) return false;
  if (!state.onGround) return true;
  state.pos[axis] = startA;
  state.pos.y = startY + 1.02 * state.gravDir;
  if (collides()) {
    state.pos.y = startY;
    moveAxis(axis, delta);
    return true;
  }
  if (moveAxis(axis, delta)) {
    state.pos[axis] = startA;
    state.pos.y = startY;
    moveAxis(axis, delta);
    return true;
  }
  return false; // stepped up and moved; gravity settles us
}

const keys = new Set();
function updatePlayer(dt) {
  const { sx, sy } = playerScroll();
  const g = sub.gravityOf(state.realm, sx, sy);
  if (g !== state.gravDir) {
    // Down changed under the fox: keep the body's span exactly where
    // it is and move only the feet to the span's other end. (Without
    // this, the flipped box extends into the ground it stood on and
    // the collision clamp ratchets the player through the floor.)
    state.pos.y -= PHEIGHT * g;
    state.vel.y = 0;
    state.gravDir = g;
    playBeat(g > 0 ? "BEAT-border-down" : "BEAT-border-up");
    banterLastFlipAt = performance.now();
    banterFire({ type: "borderFlip", toUp: g < 0 });
    // BEAT-border-down is SILENT under the final script — no line
    // fires in the normal case; only inverted down gets a line.
    if (g <= 0) toast(BEAT_LINES["BEAT-border-up"]);
  }
  // Input direction in heading space. When down is up, your right
  // hand points the other way — the strafe sign follows gravity.
  // The walking keys themselves are the chosen scheme's (feedback
  // #5): WASD, or AWEF for home-row hands (F walks forward there).
  const mv = state.scheme === "AWEF"
    ? { f: "KeyF", b: "KeyA", l: "KeyW", r: "KeyE" }
    : { f: "KeyW", b: "KeyS", l: "KeyA", r: "KeyD" };
  let fwd = 0, strafe = 0;
  if (keys.has(mv.f) || keys.has("ArrowUp")) fwd += 1;
  if (keys.has(mv.b) || keys.has("ArrowDown")) fwd -= 1;
  if (keys.has(mv.r) || keys.has("ArrowRight")) strafe += 1;
  if (keys.has(mv.l) || keys.has("ArrowLeft")) strafe -= 1;
  strafe *= state.gravDir;
  const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  const wishX = (-sin * fwd + cos * strafe);
  const wishZ = (-cos * fwd - sin * strafe);
  const wishLen = Math.hypot(wishX, wishZ) || 1;
  // EE 1037 (item 4): the dash begins — along the wish if there is
  // one, else along the facing; the burst itself is velocity, set
  // after the ordinary clamp below, through the same collision.
  if (state.dashQueued) {
    state.dashQueued = false;
    let dx = wishX / wishLen, dz = wishZ / wishLen;
    if (!(fwd || strafe)) { dx = -sin; dz = -cos; }
    state.dashDirX = dx; state.dashDirZ = dz;
    const dnow = performance.now();
    state.dashUntil = dnow + DASH_MS;
    state.dashFromX = state.pos.x; state.dashFromZ = state.pos.z;
    state.invulnUntil = Math.max(state.invulnUntil, dnow + 300);
    dashHitDone = new Set();
    sfx.noise({ peak: 0.05, decay: 0.18, freq: 900 });
  }
  // P-4: the feint begins — along the wish if there is one, else
  // along the facing (the dash's rule). What it lends is gravity,
  // applied at the gravity term below, not velocity here.
  if (state.feintQueued) {
    state.feintQueued = false;
    let dx = wishX / wishLen, dz = wishZ / wishLen;
    if (!(fwd || strafe)) { dx = -sin; dz = -cos; }
    state.feintDirX = dx; state.feintDirZ = dz;
    state.feintUntil = performance.now() + FEINT_MS;
    sfx.noise({ peak: 0.04, decay: 0.14, freq: 1400 });
  }
  const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const speed = (run ? 6.8 : 4.4) * (state.charms.swift ? 1.35 : 1)
    * (invertFxActive(performance.now()) ? INVERT_SLOW : 1)
    * (foxInMelt(xsMeltLayer, xsThermalField, Math.floor(state.pos.x), Math.floor(state.pos.z)) ? MELT_WADE_FACTOR : 1); // XS-2: wading — sunk in his own melt, the fox is slowed
  const accel = state.onGround ? 42 : 12;
  state.vel.x += (wishX / wishLen) * (fwd || strafe ? accel : 0) * dt;
  state.vel.z += (wishZ / wishLen) * (fwd || strafe ? accel : 0) * dt;
  // Friction / clamp horizontal speed.
  const hSpeed = Math.hypot(state.vel.x, state.vel.z);
  const maxH = (fwd || strafe) ? speed : 0;
  if (state.onGround && !(fwd || strafe)) {
    const damp = Math.max(0, 1 - 14 * dt);
    state.vel.x *= damp; state.vel.z *= damp;
  } else if (hSpeed > speed) {
    state.vel.x *= speed / hSpeed; state.vel.z *= speed / hSpeed;
  }
  // While the dash lasts, the horizontal velocity IS the dash.
  if (performance.now() < state.dashUntil) {
    state.vel.x = state.dashDirX * DASH_SPEED;
    state.vel.z = state.dashDirZ * DASH_SPEED;
  }
  // Gravity — the scroll's word, not the view's. In flight
  // (EE 1034, item 5) the gravity term is replaced: hold the
  // jump key to rise AWAY from the gravity surface (in an
  // inverted realm, rising is toward the ground's far side —
  // vel.y follows gravDir), release it to hover. Collision is
  // the same moveAxis machinery either way.
  const feinting = performance.now() < state.feintUntil;
  if (state.flying) {
    const target = (keys.has(BIND.jump) ? 5.5 : 0) * state.gravDir;
    state.vel.y += (target - state.vel.y) * Math.min(1, dt * 8);
    // P-4: in flight the feint lends its sideways bias only —
    // flight already holds the gravity term's place.
    if (feinting) {
      state.vel.x += state.feintDirX * FEINT_BIAS * dt;
      state.vel.z += state.feintDirZ * FEINT_BIAS * dt;
    }
  } else if (feinting) {
    // P-4: the feint — personal gravity tilted toward the dodge
    // (world.js's feintAccel: the realm's pull, quartered, leaning
    // sideways along the dodge). Read-only: gravDir is the view's
    // standing read of the realm's declared down; the feint
    // writes nothing, anywhere.
    const fa = feintAccel(state.gravDir, state.feintDirX, state.feintDirZ, true);
    state.vel.y += fa.ay * dt;
    // The dash owns horizontal velocity while it lasts — a feint
    // inside a dash lends its hang, not a second push.
    if (performance.now() >= state.dashUntil) {
      state.vel.x += fa.ax * dt;
      state.vel.z += fa.az * dt;
    }
    if (state.vel.y > 26) state.vel.y = 26;
    if (state.vel.y < -26) state.vel.y = -26;
  } else {
    const pull = gravityStep(state.dialMag, state.dialFreq, state.gravDir, performance.now() / 1000);
    state.vel.y -= pull.perSec * dt;
    if (state.vel.y > pull.terminal) state.vel.y = pull.terminal;
    if (state.vel.y < -pull.terminal) state.vel.y = -pull.terminal;
  }
  const wasGround = state.onGround;
  const prevVy = state.vel.y;
  const hitX = moveHorizontal("x", state.vel.x * dt);
  const hitZ = moveHorizontal("z", state.vel.z * dt);
  if (hitX) state.vel.x = 0;
  if (hitZ) state.vel.z = 0;
  const falling = Math.sign(state.vel.y) === -state.gravDir && state.vel.y !== 0;
  const hitY = moveAxis("y", state.vel.y * dt);
  // A2-GRAV (F-2, the fall itself): if the fall found no surface in
  // the generated chunk data — a chunk generated before the flip
  // carries no vault yet — the physics arrests it on the plane the
  // world guarantees (world.js gravityFallArrest): an inverted fall
  // lands on the vault's underside instead of rising into the
  // Nothing. The landing effects below are the ordinary ones.
  const arrestY = hitY ? null
    : gravityFallArrest(state.gravDir, state.pos.y, state.vel.y, state.flying);
  if (arrestY !== null) state.pos.y = arrestY;
  const landedY = hitY || arrestY !== null;
  state.onGround = (hitY && falling) || arrestY !== null;
  if (landedY) {
    if (!wasGround && Math.abs(prevVy) > 9) sfx.land();
    if (!wasGround && banterAirStart > 0) {
      banterFire({ type: "land",
        airMs: performance.now() - banterAirStart,
        inverted: state.gravDir < 0,
        flipMidAir: banterLastFlipAt > banterAirStart,
        descent: (banterAirY - state.pos.y) * state.gravDir,
        horizDist: Math.hypot(state.pos.x - banterAirX, state.pos.z - banterAirZ) });
      banterAirStart = 0;
    }
    state.vel.y = 0;
  }
  if (wasGround && !state.onGround) {
    banterAirStart = performance.now();
    banterAirX = state.pos.x; banterAirY = state.pos.y; banterAirZ = state.pos.z;
    banterAirFired = false;
  }
  if (!state.onGround && banterAirStart > 0 && !banterAirFired &&
      performance.now() - banterAirStart >= 2500) {
    banterAirFired = true;
    banterFire({ type: "airborne", airMs: performance.now() - banterAirStart });
  }
  // Head-bob + weave: the camera rides the stride; strafing leans.
  const moving = Math.hypot(state.vel.x, state.vel.z);
  if (state.onGround && moving > 0.6) {
    const prevPhase = state.bobPhase;
    state.bobPhase += dt * moving * 1.9;
    if (Math.sin(prevPhase) > 0 && Math.sin(state.bobPhase) <= 0) { sfx.step(); humNoteFoxAction(); }
    state.movedTotal += moving * dt;
    if (state.movedTotal - state.dialWalkMark >= 48) {
      state.dialWalkMark = state.movedTotal;
      joyMorseOnExplore("explore");
    }
  }
  // F-GAME-85 (EE 1553): the water cue polls here, at the footstep
  // seam — the fox is on the ground and its position is known. The
  // river is Delta Wood's channel: deltaRiver() > 0 is the channel,
  // and the entry-edge latch (riverEntryStep) fires Joy's line once
  // per entry, never while merely standing in the channel.
  if (state.onGround) {
    const inRiver = deltaRiver(state.realm, Math.floor(state.pos.x),
      Math.floor(state.pos.z)) > 0;
    const riverStep = riverEntryStep(washHandsArmed, inRiver);
    washHandsArmed = riverStep.armed;
    if (riverStep.fire) {
      playBeat("BEAT-wash");
      toast(BEAT_LINES["BEAT-wash"], 4000);
    }
  }
  state._lean = THREE.MathUtils.lerp(state._lean || 0, -strafe * 0.02, 1 - Math.pow(0.001, dt));
  // The first jump, landed: the ward's second half lifts (feedback #4).
  if (state.jumped >= 1 && state.onGround) state.firstJumpDone = true;
  // Fell out of the world entirely (should not happen; bedrock/vault).
  if (state.pos.y < -12 || state.pos.y > WORLD_H + 14) {
    playBeat("BEAT-fall");
    hurtPlayer(2, null, BEAT_LINES["BEAT-fall"]);
    respawnAtArrival();
  }
  // Scroll crossing: your passage is written where pages change.
  const key = `${state.realm}|${sx},${sy}`;
  if (state.lastScrollKey && key !== state.lastScrollKey) {
    sub.log("trail", `${realmName(state.realm)} ${sx},${sy}`,
      "your passage crosses into a new page");
    ensureNeighborhood(state.realm, sx, sy);
    // Leaving the pocket page behind: its tune no longer holds us.
    if (state.pocketScroll &&
        (state.pocketScroll.sx !== sx || state.pocketScroll.sy !== sy)) {
      state.pocketChord = null;
      state.pocketScroll = null;
    }
  }
  state.lastScrollKey = key;
  // The day's page (DESIGN.md daily cycle): standing in today's
  // pocket scroll claims the feat, once, in writing.
  if (checkDaily(sub, state.realm, sx, sy, todayStr())) {
    sfx.chime();
    // v5 (#13): the day's own tune, played back as a melody.
    sfx.melody(dailyPocket(todayStr()).chord, { gap: 170 });
    // Fork B (D12): the daily prize draw — a small credit prize,
    // decided by the day itself, the same on every machine.
    const prize = dailyPrizeDraw(eco, playerName, todayStr(), xCreditMultiplier());
    persistEco();
    toast(prize.won
      ? `You found the place of the day — and the day's prize is yours: ${prize.credits} credit${prize.credits === 1 ? "" : "s"}, in your purse.`
      : "You found the place of the day — it's on the board.", 7000);
    recordStandings();
    syncHud();
  }
}

// F-2 (EE 1129): the unstick. Whatever the realm's down, however
// the fox got where it is, Arrival always answers: the same
// recovery the fall-catch uses, offered as a verb (Esc menu +
// this hook). It moves the fox, never the world — the realm
// keeps its down, the day's shift stays spent; only position is
// paid. Together with the correction window this is the
// never-strand guarantee: correct in the window, return after it.
function unstickToArrival() {
  respawnAtArrival();
  toast("Back at this realm's Arrival.", 4000);
  syncHud();
}

function respawnAtArrival() {
  closeRift(); // a carried fox leaves no open rift behind
  endTransit(); // EE 995: and no walk through it, either
  const a = ARRIVAL[state.realm];
  // A2-GRAV fixture fix (F-GAME-4): placement is gravity-aware. The
  // stand height is surfaceStandY's — the same gravity-aware helper
  // the rift landings use: under the realm's inverted gravity
  // (sub.gravityOf === -1) the fox is placed at the VAULT standing
  // surface (CEIL_Y - 0.01) at the Arrival xz, standing on the
  // ceiling; under normal gravity surfaceStandY is exactly the old
  // heightAt + 1.01, so a normal placement is unchanged. (Before
  // this, respawn always used the normal-gravity surface: inside
  // an inverted realm the placed fox stood over open floor far
  // below the vault and ratcheted down through it to y=0 — Will's
  // Play 1 "inverted gravity dropped me into The Nothing", on the
  // placement path the fall-arrest does not cover.) Every caller
  // shares this body: the Esc-menu unstick, the fall-out-of-world
  // catch, death, the gesture home, dial/cross arrivals.
  state.pos.set(a.x + 0.5, surfaceStandY(state.realm, a.x, a.z), a.z + 0.5);
  sub.armLoginGuard(Math.floor(a.x / 2), Math.floor(a.z / 2)); // F-GAME-43: the guard re-raises at respawn too (cellOfBlock inlined: the suite's respawn extraction harness does not carry the name) — a respawn inside a pack must not re-latch instantly (shipped code cleared nothing here)
  state.vel.set(0, 0, 0);
  // The placed state agrees with the realm's gravity from the
  // first frame: gravDir is set from the authoritative source
  // (sub.gravityOf at the Arrival scroll), so the per-frame
  // reconcile in updatePlayer sees no disagreement and does not
  // shift the feet by the body span (PHEIGHT) after placement.
  state.gravDir = sub.gravityOf(state.realm, scrollOfBlock(a.x), scrollOfBlock(a.z));
  ensureNeighborhood(state.realm, 0, 0);
}

// ---------- damage, death, combat ---------------------------------------------

// F-GROK-9 (b): the strike tell at CONTACT range. The monster's own
// red burn (monsterHitAt, in syncMonsterMeshes) is unreadable when
// the thing's cubes fill the camera — the fox sees the inside of a
// block. So a landed strike ALSO flashes this: a red ring at the
// crosshair (#hitmark, page3.html), in flashDamage's idiom — struck
// hard with no transition, then released to fade over ~700 ms, the
// same readable moment the mesh burn lasts. It is on screen, not on
// the monster, so no range can hide it.
function flashStrikeTell() {
  const el = $("hitmark");
  if (!el) return;
  el.style.transition = "none";
  el.style.opacity = "1";
  requestAnimationFrame(() => {
    el.style.transition = "opacity 0.7s";
    el.style.opacity = "0";
  });
}
function flashDamage() {
  // A2-MONSTER (Play 1): "screen should flash red when the player
  // is hit" — a FULL-screen red flash (#dmg now covers the screen,
  // page3.html), struck hard and fading, not only a rim vignette.
  const el = $("dmg");
  el.style.transition = "none";
  el.style.opacity = "0.9";
  requestAnimationFrame(() => {
    el.style.transition = "opacity 0.7s";
    el.style.opacity = "0";
  });
}
// Arrival's ward (feedback #4): no harm on the starting ground, and
// none until your first jump has landed — the world lets you learn
// your feet before it tests them. The HUD says when the ward holds.
function isWarded() {
  if (!state.firstJumpDone) return true;
  if (performance.now() < state.introUntil + 1000) return true; // featured, not fighting
  const a = ARRIVAL[state.realm];
  const dx = state.pos.x - (a.x + 0.5), dz = state.pos.z - (a.z + 0.5);
  return dx * dx + dz * dz < 14 * 14;
}
// ---------- death: the identity act (F-GAME-55/56/57/58) ---------------------
// At the death branch, before any re-route: capture the moment
// (the golden viewport's held instant); in Hardcore, the burn
// resolves first and Joy's rescue is armed (identity.js
// applyDeath, in the design's order).
function identityOnDeath() {
  const deathRealm = state.realm;
  const plan = applyDeath(identity, deathRealm,
    state.pos.x, state.pos.y, state.pos.z, Date.now(), identityTakenHomes());
  if (plan.burned) queueIdentityLine();
  persistIdentity();
  return { rescue: plan.rescue, deathRealm };
}
// A normal respawn: the ended life's visited set resets here, the
// respawn realm its first entry (identity.js beginLife).
function identityRespawnReset() {
  beginLife(identity, state.realm);
  persistIdentity();
}
// Joy's rescue (F-GAME-56): instead of respawning at the death
// realm's Arrival, the fox wakes at the Workshop's Arrival,
// between the two crafting tables, Joy beside him in her standing
// hover idiom. The both-ends standing rift is planted — silently:
// no portal kind toast names the place — and walking back through
// it returns him to the death realm's Arrival. S.O.S. still
// brings him home, as it always does. The rescue state
// (identity.rescue) keeps every realm-name surface blank for the
// visit's duration and clears when he leaves (identityLeaveWorkshop).
function rescueArrive(deathRealm) {
  state.realm = "workshop";
  // A rescue visit is an entry like any other for the lights.
  state.workshopLights = workshopLightsInitial(osPrefersLight());
  respawnAtArrival();
  enterRealmGravity("workshop");
  applyRealmSky();
  for (const [, mesh] of monsterMeshes) scene.remove(mesh);
  monsterMeshes.clear();
  banterVis.clear();
  if (joyMesh) joyMesh.position.set(
    state.pos.x + 1.3, state.pos.y + 2.3, state.pos.z + 0.4);
  openRift({ type: "realm", realmId: deathRealm }, { silent: true });
  syncViewports();
  syncHud();
  syncReadout();
}

function hurtPlayer(amount, fromPos, why) {
  const now = performance.now();
  if (now < state.invulnUntil || state.dead) return;
  if (isWarded()) {
    if (!hurtPlayer._wardToast || now - hurtPlayer._wardToast > 6000) {
      hurtPlayer._wardToast = now;
      toast("You're safe here — nothing can hurt you at Arrival.", 3500);
    }
    return;
  }
  if (state.wardCharge > 0) {
    state.wardCharge--;
    state.invulnUntil = now + 1200;
    sfx.chime();
    toast("The Ward Charm turns the blow aside.", 4000);
    syncHud();
    return;
  }
  state.hp -= amount;
  banterFire({ type: "hurt", hpFrac: state.hp / state.maxHp });
  state.invulnUntil = now + 1200;
  sfx.hurt();
  flashDamage();
  if (fromPos) {
    const dx = state.pos.x - fromPos.x, dz = state.pos.z - fromPos.z;
    const len = Math.hypot(dx, dz) || 1;
    state.vel.x += (dx / len) * 7;
    state.vel.z += (dz / len) * 7;
    state.vel.y += 3.5 * state.gravDir;
  }
  if (state.hp <= 0) {
    state.flying = false;
    state.dead = true;
    playBeat("BEAT-death");
    sub.log("return", realmName(state.realm),
      "carried back to Arrival; everything written stayed written");
    toast(BEAT_LINES["BEAT-death"], 8000);
    const deathPlan = identityOnDeath();
    setTimeout(() => {
      state.hp = 10;
      state.dead = false;
      if (deathPlan.rescue) rescueArrive(deathPlan.deathRealm);
      else { respawnAtArrival(); identityRespawnReset(); }
      syncHud();
    }, 900);
  } else if (why) {
    toast(why);
  }
  syncHud();
}

// ---------- the strike hint (2026-11-26) -------------------------------------
// While the encounter with the Shadow is in progress, the fox's
// strike binding stands at the view's edge, bulging — the control
// the moment asks for, impossible to forget while it matters. It
// latches at the same event that can speak the guardian-contact
// line (the guardian's touch, in checkMonsterContact below) and
// it fades on its own when the encounter ends: the Shadow struck
// down, or the fox gone beyond the leash — run away, and the
// moment is over. No dismissal, nothing to close; meeting the
// Shadow again raises it again.
//
// The binding is read from the assignment itself, never lettered
// by hand: under WASD the strike lives on F; under AWEF, F walks
// forward and strikes only when a target is already in reach
// (see the key handler), so the hint names the click -- the
// strike that always answers; on touch it is the strike button.
// One pure function of the assignment, so the unit suite can
// hold it to account.
function strikeBindingLabel(scheme, touch) {
  if (touch) return "STRIKE";
  return scheme === "AWEF" ? "CLICK" : "F";
}
const GUARDIAN_LEASH = 16; // blocks: past this, you have run away
function syncStrikeHint() {
  const cap = $("striker-cap");
  if (!cap) return;
  const label = strikeBindingLabel(
    state.scheme, document.body.classList.contains("touch"));
  if (cap.textContent !== label) cap.textContent = label;
  $("striker-word").style.display = label === "STRIKE" ? "none" : "block";
}
function setGuardianEncounter(on) {
  if (state.guardianEncounter === on) return;
  state.guardianEncounter = on;
  const el = $("striker");
  if (!el) return;
  clearTimeout(setGuardianEncounter._t);
  if (on) {
    syncStrikeHint();
    el.style.display = "block";
    void el.offsetWidth; // let the fade start from 0, not jump
    el.classList.add("on");
  } else {
    el.classList.remove("on");
    setGuardianEncounter._t = setTimeout(() => {
      if (!state.guardianEncounter) el.style.display = "none";
    }, 480);
  }
}
function updateGuardianEncounter() {
  if (!state.guardianEncounter) return;
  const g = sub.monsters.find(
    (m) => m.kind === "guardian" && m.realmId === state.realm);
  if (!g || !g.alive || state.dead) { setGuardianEncounter(false); return; }
  const p = monsterWorldPos(g);
  const dx = state.pos.x - p.x, dz = state.pos.z - p.z;
  if (dx * dx + dz * dz > GUARDIAN_LEASH * GUARDIAN_LEASH) {
    setGuardianEncounter(false);
    return;
  }
  syncStrikeHint(); // the assignment may change mid-encounter
}

// EE 1037 (item 3): the Shadow's slam, applied. subspace raises the
// blow (boss.slamTick, boss.slamCell — the cell it read when the fall
// began); here it lands: a ring at its feet, the low thud, and hurt
// for a fox standing in the fall's reach with his feet near the
// hall's floor. Height is the dodge the game already teaches — a
// jump, a ledge, flight — and the dash's untouchable breath covers
// the rest (hurtPlayer honors both, and the ward).
// A2-MONSTER: the fight clock's view half. subspace fired an RPG
// action on its timer tick (world.js _fightTick); here it lands:
// spit and lunges that connected hurt the fox (hurtPlayer honors
// the ward and the invulnerable breath, as every hurt does), a
// morph announces itself, a brace shows its word, a roar sounds.
// F-GAME-44 (EE 1446): the fight layer resolves actions on cell
// distance alone (world.js _fightTick is 2D — it has no Y to read),
// so a damaging action is applied in stepFightEvents only when the
// fox's feet stand within this many blocks of the monster's centre.
// The band sits between the contact rule's 2.1 (a touch, same stand)
// and the slam's 2.6 (stepGuardianSlam's own gate; the slam does not
// travel this path). Without it, a thing could spit or lunge through
// a floor or a ceiling — the Shadow striking up through the Hall's
// roof at a fox walking the hill, a surface thing spitting down at
// a fox inside — damage from a monster the fox can neither see nor
// answer. Same-level stands sit at |dy| ~0-1: untouched.
const FIGHT_HEIGHT_TOLERANCE = 2.5;
function stepFightEvents() {
  for (const ev of sub.drainFightEvents()) {
    const m = sub.monsters.find((mm) => mm.id === ev.monsterId);
    if (!m || !m.alive || ev.realmId !== state.realm) continue; // F-GROK-9 (d): an event whose creature is dead (or gone) speaks nothing
    const p = monsterWorldPos(m);
    if (ev.action === "morph") {
      sfx.monsterMorph(ev.kind);
      damagePopup(`${FIGHT_STAGE_NAMES[ev.kind][ev.stage]} — it grows more dangerous`, "#ffb37f", ev.monsterId);
      continue;
    }
    if (ev.action === "roar") { sfx.monsterMorph(ev.kind); damagePopup("the Shadow roars — bolder now", "#ffb37f", ev.monsterId); continue; }
    if (ev.action === "guard" || ev.action === "brace") { damagePopup("it braces", "#8d99b0", ev.monsterId); continue; }
    if (ev.damage > 0 && Math.abs(state.pos.y - p.y) <= FIGHT_HEIGHT_TOLERANCE) {
      if (ev.action === "spit" || ev.action === "shadow-spit") sfx.noise({ peak: 0.18, decay: 0.14, freq: 1500 });
      hurtPlayer(ev.damage, p, ev.action === "lunge" ? "It lunges — and connects." : "A spit of dark catches you.");
    } else if (ev.action === "lunge") {
      damagePopup("it lunges — wide", "#d8f4ff", ev.monsterId);
    }
  }
}
let slamSeenTick = -1, slamRing = null, slamRingUntil = 0;
function stepGuardianSlam(now) {
  const g = sub.monsters.find(
    (m) => m.kind === "guardian" && m.realmId === state.realm && m.alive);
  if (g && g.boss && g.boss.slamTick > slamSeenTick) {
    slamSeenTick = g.boss.slamTick;
    const p = monsterWorldPos(g);
    if (!slamRing) {
      slamRing = new THREE.Mesh(
        new THREE.RingGeometry(0.7, 1.05, 40),
        new THREE.MeshBasicMaterial({ color: 0xf9dd74, transparent: true,
          opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      slamRing.rotation.x = -Math.PI / 2;
      scene.add(slamRing);
    }
    slamRing.position.set(p.x, DUNGEON.floorY + 1.06, p.z);
    slamRing.visible = true;
    slamRingUntil = now + 420;
    sfx.slam();
    const sc = g.boss.slamCell;
    const fc = { x: cellOfBlock(Math.floor(state.pos.x)), y: cellOfBlock(Math.floor(state.pos.z)) };
    const inReach = sc && Math.abs(fc.x - sc.gx) <= 1 && Math.abs(fc.y - sc.gy) <= 1;
    const lowEnough = state.pos.y < DUNGEON.floorY + 2.6;
    if (inReach && lowEnough && !state.dead) {
      hurtPlayer(monsterActionDamage(g, 4), p, "The Shadow's slam catches you.");
    }
  }
  if (slamRing && slamRing.visible) {
    if (now > slamRingUntil) slamRing.visible = false;
    else {
      const k = 1 - (slamRingUntil - now) / 420;
      slamRing.scale.setScalar(0.6 + k * 2.6);
      slamRing.material.opacity = 0.85 * (1 - k);
    }
  }
}

function checkMonsterContact() {
  if (state.dead) return;
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm || !familiarSeen(m)) continue;
    const p = monsterWorldPos(m);
    const dx = state.pos.x - p.x, dz = state.pos.z - p.z;
    const dy = (state.pos.y + 0.9) - (p.y + 0.9);
    if (dx * dx + dz * dz >= 1.5 || Math.abs(dy) >= 2.1) contactDwell.delete(m.id);
    if (dx * dx + dz * dz < 1.5 && Math.abs(dy) < 2.1) {
      const before = state.hp;
      if (m.kind === "wisp") return; // the training thing cannot hurt you
      // The encounter with the Shadow begins at its touch — the
      // same event that can speak the guardian-contact line below —
      // and the strike hint stands for as long as the encounter
      // lasts (updateGuardianEncounter keeps its end).
      if (m.kind === "guardian") setGuardianEncounter(true);
      // F-GAME-44 (EE 1446): the dwell runs only while the thing is
      // in the fox's front hemisphere. A monster at closest approach
      // directly BEHIND the fox could otherwise dwell out its touch
      // and hurt him while his own strike — which reads only where
      // he looks — could never find it: damage from an attacker he
      // can neither see nor target. Behind him the dwell clears; it
      // starts again only when he turns or the thing comes around.
      const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
      // EE 1453 (diagnosis EE 1452): a near-zero offset is neither front
      // nor behind — the fox standing ON the thing (offset (0,0), dot 0)
      // was classified "behind" by the gate below and its dwell cleared
      // every frame, so an overlap contact could never land or sound.
      // Skip the hemisphere gate below epsilon: squared distance < 0.01
      // (offset < 0.1 world units — inside the monster's own centre,
      // far inside the 1.5 contact band and any real behind offset).
      const _odx = p.x - state.pos.x, _odz = p.z - state.pos.z;
      if (_odx * _odx + _odz * _odz >= 0.01 && fx * (p.x - state.pos.x) + fz * (p.z - state.pos.z) <= 0) {
        contactDwell.delete(m.id);
        continue;
      }
      // EE 1034 (item 3): the telegraph — a touch must dwell
      // ~0.35 s before it can land. A fox who keeps moving is
      // grazed, not hit; a fox who stands in it is reached.
      // (The guardian encounter above has already begun at the
      // touch itself — the hint stands while the blow gathers.)
      const dwellSince = contactDwell.get(m.id);
      if (dwellSince === undefined) { contactDwell.set(m.id, performance.now()); continue; }
      if (performance.now() - dwellSince < 350) continue;
      hurtPlayer(monsterActionDamage(m, 2), p, m.kind === "guardian"
        ? "The guardian reaches you. Strike it back — click, or F."
        : null);
      // It recoils to a distance — in subspace, where it lives —
      // whether or not the blow landed, so a turned-aside thing does
      // not camp on the fox and re-trigger every frame.
      const away = { x: Math.sign(m.gx - cellOfBlock(Math.floor(state.pos.x))) || 1,
                     y: Math.sign(m.gy - cellOfBlock(Math.floor(state.pos.z))) || 0 };
      sub._monsterStepBack(m, away); // EE 1034 (item 3): one step back, not three — the pressure stays on
      if (state.hp < before) {
        // The spoken line is for a hit that LANDS. (Playtest 1 /
        // Will, 2026-11-22: the beat used to fire on every contact
        // attempt — dozens of repeats of the same line in one
        // session. A landed hit is an event; a blocked one is not.)
        // BEAT-contact is RETIRED from the spoken rotation (feedback
        // #24, Will: the line "should just be a noise"): an ordinary
        // thing's landed hit cues with the damage flash, the hurt
        // sound, and — v5 completes the replacement — a short burst
        // of synthesized noise, the contact cue itself. No voice,
        // no toast. The guardian keeps its own spoken line; it is
        // one named foe, not a repeat.
        if (m.kind === "guardian") {
          playBeat("BEAT-guardian-contact");
          // S-1 (EE 1100): the line SHOWS, like every other beat's.
          // This was the one fire site with no toast, and the beat
          // is not among the ruled text-exempt (border-down silent,
          // strike-hold no dialogue, contact sound-only).
          toast(BEAT_LINES["BEAT-guardian-contact"]);
        }
        else sfx.contactNoise();
        sub.log("contact", realmName(state.realm),
          `the ${m.kind === "guardian" ? "guardian" : "dark thing"} reached you`);
      }
    }
  }
}

// EE 1034 (item 3): contact must DWELL before it can land —
// the telegraph a fox can read and step out of. First-touch
// times by monster id; an entry dies the frame the touch does.
const contactDwell = new Map();

// EE 1034 (item 3): battle mode, heard. Combat is a surface
// thing or the guardian engaged with the fox — aggroed, or
// hunting its grudge — within 12 blocks, in this realm. The
// edges cue (in: two low tones; out: a soft fall) and a quiet
// detuned drone rides underneath while it lasts. All from
// the existing sfx kit; no new assets.
let battleOn = false;
function battleStep(now) {
  const px = Math.floor(state.pos.x), pz = Math.floor(state.pos.z);
  let on = false;
  if (!state.dead) {
    for (const m of sub.monsters) {
      if (!m.alive || m.realmId !== state.realm || m.kind === "wisp") continue;
      if (!m.engaged && !m.aggro) continue;
      const p = monsterWorldPos(m);
      const dx = p.x - state.pos.x, dz = p.z - state.pos.z;
      if (dx * dx + dz * dz <= 144) { on = true; break; }
    }
  }
  if (on === battleOn) return;
  battleOn = on;
  if (on) { sfx.battleIn(); sfx.battleDrone(true); }
  else { sfx.battleOut(); sfx.battleDrone(false); }
}

// ---------- F1 aggro diagnostic (F-GAME-93, EE 1610) ----------------------
// Will: "Include a diagnostic I can access by pressing F1 to display
// distance to active agro monsters." A plain DOM overlay in the
// page's hudpanel idiom -- NOT the test console: the console is a
// typed-command surface whose capture-phase handlers swallow every
// keystroke while it stands, and its output is a static print; this
// readout must toggle on one key in play and refresh live as the fox
// and the monsters move. Nothing shows while it is off.
// Aggro is the game's own truth -- the battleStep / world-tick
// predicate: alive, in this realm, and (engaged || aggro). The boss
// rides the same flags (the guardian's fight ticks only while
// engaged || aggro), and its boss state is named on its row.
// Distance is the horizontal distance in blocks -- the game's world
// units (1 cell = 2 blocks; monsterWorldPos reads gx*2+1) -- from
// the fox to monsterWorldPos(m). The fight layer itself is 2D (see
// stepFightEvents), so the horizontal distance is the number that
// decides a fight; the displayed unit is blocks.
let aggroDiagOn = false;
function aggroDiagRowsFor(monsters, realmId, foxPos, posOf) {
  const rows = [];
  for (const m of monsters || []) {
    if (!m || !m.alive || m.realmId !== realmId) continue;
    if (!m.engaged && !m.aggro) continue;
    const p = posOf(m);
    rows.push({
      id: m.id, kind: m.kind,
      name: m.kind === "guardian" ? "guardian (the Shadow)" : m.kind,
      distance: Math.hypot(p.x - foxPos.x, p.z - foxPos.z),
      boss: m.boss ? m.boss.state : null,
    });
  }
  rows.sort((a, b) => (a.distance - b.distance) || (a.id - b.id));
  return rows;
}
function aggroDiagRows() {
  return aggroDiagRowsFor(sub.monsters, state.realm, state.pos, monsterWorldPos);
}
function aggroDiagText(rows) {
  if (!rows.length) return "no monsters aggro";
  return rows.length + " aggro -- distances in blocks\n" + rows.map((r) =>
    r.name + " #" + r.id + " -- " + r.distance.toFixed(1) + " blocks" +
    (r.boss ? " (boss: " + r.boss + ")" : "")).join("\n");
}
function renderAggroDiag() {
  const el = $("aggrodiag");
  if (!el) return;
  el.style.display = aggroDiagOn ? "block" : "none";
  if (!aggroDiagOn) return;
  const body = $("aggrodiag-body");
  if (body) body.textContent = aggroDiagText(aggroDiagRows());
}
function toggleAggroDiag(force) {
  aggroDiagOn = force !== undefined ? !!force : !aggroDiagOn;
  renderAggroDiag();
  return aggroDiagOn;
}

function showSwing() {
  state.swingT = 0; // the frame loop sweeps the arc (see animate)
}
let dmgPopupOwner = null; // F-GROK-9 (d): the creature a status popup belongs to, if any
function damagePopup(text, color = "#aee6ff", ownerId = null) {
  const el = $("dmgnum");
  dmgPopupOwner = ownerId;
  el.textContent = text;
  el.style.color = color;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
}
// F-GROK-9 (d): a creature-bound status word ends when its creature
// does — or when the scene (realm) it was spoken in is left. Called
// per frame from syncMonsterMeshes, which already walks the living.
function clearOrphanPopup() {
  if (dmgPopupOwner === null) return;
  const m = sub.monsters.find((mm) => mm.id === dmgPopupOwner);
  if (m && m.alive && m.realmId === state.realm) return;
  dmgPopupOwner = null;
  const el = $("dmgnum");
  if (el) { el.classList.remove("pop"); el.textContent = ""; }
}
// EE 1023 (item 5): the equip action. The hand holds one weapon;
// the equip key takes the other owned one into it, and says which.
// Ownership comes from pickup (applyItemEffect); the swing shows
// what the hand holds (the sword view-model in the frame step).
function equipWeapon() {
  const owned = [];
  if (state.ownsSword) owned.push("sword");
  if (state.ownsLance) owned.push("lance");
  if (!owned.length) {
    toast("Nothing to equip yet — your strike is your own.", 1800);
    return;
  }
  const next = owned.find((w) => w !== state.weapon) || owned[0];
  if (next === state.weapon) {
    toast(next === "sword" ? "The Small Sword is already in hand."
      : "The Star Lance is already in hand.", 1600);
    return;
  }
  state.weapon = next;
  toast(next === "sword" ? "You take the Small Sword in hand."
    : "You take the Star Lance in hand.", 1800);
}

// EE 1034 (item 5), RE-RULED EE 1338 (Will, verbatim):
// "purchase unlocks flight". The predicate is economy.js
// flightUnlocked, bound to the entitlement surfaces that
// already exist: the paid entitlement, the gateway's
// license-session word (BACKEND.sessionPaid), and the written
// purchase record read back at BACKEND.purchaseCoord
// (BACKEND.purchaseRows — a gumroad-sale row, or a grant-typed
// "x-factor-grant" row, which is a license too). The dragon
// flag no longer stands on this gate. A locked fox who asks
// is told plainly what flight belongs to.
function toggleFlight() {
  if (state.dead || state.transit) return;
  if (state.flying) {
    state.flying = false;
    toast("You settle back to the ground's word.", 1600);
    return;
  }
  const gate = flightUnlocked(eco, BACKEND.sessionPaid, BACKEND.purchaseRows, playerName);
  if (!gate.ok) {
    sfx.tone(120, { type: "sine", peak: 0.12, decay: 0.3, slide: -40 });
    toast("Flight is not yours yet — it belongs to those who have bought the game.", 4200);
    return;
  }
  state.flying = true;
  toast(gate.via === "grant"
    ? "Your name stands on the record — the sky is yours. Hold jump to rise; release to hover."
    : "Your key bought the sky too. Hold jump to rise; release to hover.", 3200);
}

// ---------- the fight skills (EE 1037, item 4) --------------------------
// Will: "need actual fight skills for enemies." Three, each grown
// from a system the game already has — the design record lives in
// FEEDBACK-1037-REPORT.md:
//   the DASH — the movement system, turned to the fight: a 220 ms
//     burst at 15 blocks/s along the wish (or the facing), through
//     the ordinary collision path, briefly untouchable, on a 1.6 s
//     cooldown. Bound like every verb, from the same store.
//   the CHARGED STRIKE — the strike, held: the tap lands as it
//     always has; keep holding past 550 ms and the weapon gathers
//     (a chime; the skills line says so); release and the blow
//     lands charged: +1 damage everywhere, and the one thing that
//     cracks the Shadow's shuttered Heart short of its fall.
//   the WARD TURNED OUTWARD — the Ward Charm's charge, spent on the
//     move instead of the block: dash THROUGH a thing of the dark
//     and the ward strikes it as you pass. A glance (the shuttered
//     Heart) does not spend the charge; landed damage does.
const DASH_MS = 220, DASH_SPEED = 15, DASH_CD_MS = 1600, CHARGE_MS = 550;
const FEINT_MS = 350, FEINT_CD_MS = 2000; // P-4: the feint's breath and its gather (its physics are world.js's feintAccel)
let dashHitDone = new Set();

function tryDash() {
  if (state.dead || state.transit) return;
  const now = performance.now();
  if (now < state.dashCdUntil || now < state.dashUntil) return;
  state.dashQueued = true;
  state.dashCdUntil = now + DASH_CD_MS;
}
function chargeBegin() {
  if (state.dead || state.charging) return;
  state.charging = true;
  state.chargeReady = false;
  state.chargeStart = performance.now();
}
function chargeEnd() {
  if (!state.charging) return;
  const ready = state.chargeReady;
  state.charging = false;
  state.chargeReady = false;
  state.chargeStart = 0;
  if (ready) tryStrike({ charged: true });
}
// ---------- fight skills, tier 2: the world skills (P-4) --------------------
// Tier 1 drew on the fox; tier 2 draws each skill from a world
// system (EE 1087 batch, Feature 4):
//   the SHAPING STRIKE — the strike, aimed at the world instead
//     of a thing of the dark: ONE block carved mid-fight through
//     P-1's geometry record path (the chisel's own write: refusal
//     check, break, one line, reconcile), combat-rate-limited by
//     world.js's gate so it can never out-dig the shaping tools.
//     Carve-only in this build: P-2's material has not landed in
//     the stack, so there is nothing to place with yet — the
//     placing half rides P-2's consume call through this same
//     path when it lands (the refusal check and the record both
//     already carry non-AIR deltas).
//   the GRAVITY FEINT — a dodge on borrowed gravity: queued here,
//     applied at the movement step's gravity term through
//     world.js's feintAccel. It reads the realm's declared down
//     (state.gravDir, the view's standing read of the scroll) and
//     writes NOTHING — no line on any scroll, no shift, no mark.
//   the FLUTE SNARE — the spectral flute, heard: while a drag
//     sounds, things of the dark in earshot are snared in
//     subspace (m.snareTicks; the tick's shared step computation
//     halves their steps). The Shadow is not snared — its fight
//     is its own machine. The price is the strike window: while
//     the flute sounds, strikes are refused (fluteHandsPopup).
function tryFeint() {
  if (state.dead || state.transit) return;
  const now = performance.now();
  if (now < state.feintCdUntil || now < state.feintUntil) return;
  state.feintQueued = true;
  state.feintCdUntil = now + FEINT_CD_MS;
}
let fluteRefuseAt = 0;
function fluteHandsPopup() {
  const now = performance.now();
  if (now - fluteRefuseAt < 3000) return;
  fluteRefuseAt = now;
  damagePopup("your hands are on the flute", "#aee6ff");
}
// ---------- ExoSand XS-2 (F-GAME-78 + F-GAME-89, EE 1590): the Sand Power ----------
// The fox's sand skill (world.js: SAND_SKILL_NAME, "Sand Power" —
// the record's own words for it, named in the Fox Vision pattern).
// GATE: before the first monster defeat there is NO melt verb —
// trySandMelt refuses by name and warmth alone (XS-1) is all the
// sand does. The first defeat charges flux through economy.js's
// ONE credit seam (creditDefeatFlux, via onMonsterDefeated below —
// its only caller; the dopamine D2 slice consumes this same seam),
// the shaping teaching fires on that charge exactly once (design
// §2.6: the first use is the lesson), and the skill is held from
// that moment: it stands in the skills line and the field guide
// like every held skill. The melt itself is a runtime layer in
// world.js (applyMelt) — session state over generation, never the
// shared record; a changed column remeshes its chunk ONCE through
// the standing dirty-chunk path, like a carve.
let xsSandSkill = newSandSkill();
let xsMeltLayer = newMeltLayer();
// EE 1609: the shaping teaching names the verb's key — the shipped
// BEAT-sandskill line PLUS the melt verb's current binding label,
// composed at fire time from the BIND store through keyName, the
// way updateSkillsLine and the field guide read live bindings —
// so a remapped verb is named truly here too.
function sandSkillToastText() {
  return BEAT_LINES["BEAT-sandskill"] + " [" + keyName(BIND.sandMelt) + "]";
}
function onMonsterDefeated(m) {
  const r = creditDefeatFlux(eco);
  persistEco();
  const g = sandSkillGainOnCharge(xsSandSkill);
  if (g.teach) {
    playBeat("BEAT-sandskill");
    toast(sandSkillToastText(), 8000);
  } else {
    damagePopup(`+${r.credited} flux`, "#ffd27a");
  }
  return r;
}
function trySandMelt() {
  if (state.dead || state.transit) return;
  if (state.flute) { fluteHandsPopup(); return; }
  if (!xsSandSkill.held) {
    damagePopup("no sand power yet — the fight will teach it", "#8d99b0");
    return;
  }
  // EE 1609: meltability BEFORE spend — a press on ground that
  // cannot flow costs no flux and says why (it takes sand).
  if (!meltWouldFlow(xsMeltLayer, xsThermalField, sub, state.realm,
      state.pos.x, state.pos.z)) {
    damagePopup("the sand warms \u2014 but this ground will not flow \u2014 it takes sand under your paws to melt", "#8d99b0");
    return;
  }
  const spend = trySpendFlux(eco, MELT_FLUX_COST);
  if (!spend.ok) {
    damagePopup("not enough flux to melt — defeat monsters to charge", "#8d99b0");
    return;
  }
  persistEco();
  humNoteFoxAction();
  const r = applyMelt(xsMeltLayer, xsThermalField, sub, state.realm,
    state.pos.x, state.pos.z);
  const seenChunks = new Set();
  for (const c of r.changed) {
    const k = chunkKey(Math.floor(c.x / CHUNK), Math.floor(c.z / CHUNK));
    if (!seenChunks.has(k)) { seenChunks.add(k); dirtyChunks.add(k); }
  }
  if (r.changed.length) {
    // F-GAME-86 cue check (EE 1590): Will's line names THIS act —
    // "whoa! you made sand melt!" — so the melt fires the shipped
    // cue through the SAME sandMeltCue() counter and cap as the
    // shaping verbs. Never a second counter.
    sandMeltCue();
    damagePopup("the sand melts — and flows", "#ffb37a");
    sfx.noise({ peak: 0.12, decay: 0.2, freq: 300 });
  } else {
    damagePopup("the sand warms \u2014 but this ground will not flow \u2014 it takes sand under your paws to melt", "#8d99b0");
  }
  syncHud();
}
function tryShapeStrike() {
  if (state.dead) return;
  if (state.flute) { fluteHandsPopup(); return; }
  const now = performance.now();
  if (!shapeStrikeAllowed(now, state.shapeLastMs,
      state.shapeWindowStart, state.shapeWindowCount)) {
    damagePopup("the shaping strike is still gathering", "#8d99b0");
    return;
  }
  // The press spends the slot, landed or not (the dash's rule):
  // the gate bounds attempts, so writes are bounded a fortiori.
  if (now - state.shapeWindowStart >= SHAPE_STRIKE_WINDOW_MS) {
    state.shapeWindowStart = now; state.shapeWindowCount = 0;
  }
  state.shapeLastMs = now; state.shapeWindowCount++;
  showSwing(); humNoteFoxAction();
  sfx.noise({ peak: 0.08, decay: 0.08, freq: 2000 }); // the swing itself
  const dir = new THREE.Vector3(0, 0, -1)
    .applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
  const eye = eyePos();
  for (let t = 0.4; t < 5.2; t += 0.1) {
    const bx = Math.floor(eye.x + dir.x * t);
    const by = Math.floor(eye.y + dir.y * t);
    const bz = Math.floor(eye.z + dir.z * t);
    if (!solidAt(bx, by, bz)) continue;
    // ONE cell — the brush is the shaping tools' affair; a combat
    // verb moves one block. P-1's path, in its order: the
    // playability check (a refusal names itself), the break, the
    // one record.
    const gRef = geoEditRefusal(state.realm, bx, by, bz, BLOCK.AIR);
    if (gRef) {
      if (gRef === "deepstone") damagePopup("the Deep Stone will not shape", "#93a7cc");
      else if (gRef === "hall") damagePopup("the Hall is a built place — it will not shape", "#93a7cc");
      else if (gRef === "spawn") damagePopup("the arrival ground is protected — it will not shape", "#93a7cc");
      else if (gRef === "sealed-route") damagePopup("that would seal the way down — it will not shape", "#93a7cc");
      return;
    }
    const struckB = baseBlockAt(sub, state.realm, bx, by, bz);
    const r = sub.chiselBlock(state.realm, bx, by, bz);
    if (!r.ok) {
      if (r.reason === "bedrock") damagePopup("the floor of the world — it will not shape", "#93a7cc");
      else if (r.reason === "deepstone") damagePopup("the Deep Stone will not shape", "#93a7cc");
      else if (r.reason === "gone") damagePopup("already broken through", "#93a7cc");
      return;
    }
    if (struckB === BLOCK.SANDSTONE) sandMeltCue(); // F-GAME-86
    if (r.broke) {
      queueEcoLine(BACKEND.geoCoord,
        geometryLine(state.realm, bx, by, bz, BLOCK.AIR, playerName, Date.now()));
      reconcileGeometry();
      sfx.noise({ peak: 0.16, decay: 0.09, freq: 500 });
      damagePopup("shaping strike — broken through", "#ff9d5c");
    } else {
      damagePopup(`shaped · ${r.level} of 3`, "#d8f4ff");
    }
    const cx = Math.floor(bx / CHUNK), cz = Math.floor(bz / CHUNK);
    dirtyChunks.add(chunkKey(cx, cz));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      dirtyChunks.add(chunkKey(cx + dx, cz + dz));
    }
    syncReadout();
    syncHud();
    return;
  }
}
// The flute, heard: every living thing of the dark in earshot of
// the fox is snared for SNARE_TICKS from this note; the drag's
// next note refreshes it. The Shadow keeps its own counsel (its
// fight is a state machine, not the hunt), and the wisp waits
// where it was set — neither is snared.
const SNARE_RADIUS_BLOCKS = 18;
function fluteSnare() {
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm) continue;
    if (m.kind === "guardian" || m.kind === "wisp" || m.kind === "husk") continue; // Item #6: the husk is deaf — the snare cannot touch it
    const p = monsterWorldPos(m);
    const dx = p.x - state.pos.x, dy = p.y - state.pos.y, dz = p.z - state.pos.z;
    if (dx * dx + dy * dy + dz * dz > SNARE_RADIUS_BLOCKS * SNARE_RADIUS_BLOCKS) continue;
    m.snareTicks = SNARE_TICKS;
  }
}
// A landed blow's whole consequence — the same flow tryStrike ends
// in (kill word, beats, banter, the scarred chunk), factored so the
// dash's ward-strike lands with the same weight as a held strike.
function applyStrikeHit(m, landed) {
  let killed = false;
  const hurtBefore = m.hurtSeq || 0;
  for (let d = 0; d < landed && !killed; d++) killed = sub.strikeMonster(m, { x: cellOfBlock(Math.floor(state.pos.x)), y: cellOfBlock(Math.floor(state.pos.z)) }); // THE BRACEHOLD: the striker's cell rides along — its brace turns only a frontal blow
  monsterHitAt.set(m.id, performance.now());
  // A2-MONSTER: recoil is set in subspace by the landed strike; the
  // hurt noise sounds only if a strike truly landed (not a glance).
  if ((m.hurtSeq || 0) > hurtBefore) sfx.monsterHurt(m.kind);
  if ((m.hurtSeq || 0) > hurtBefore) flashStrikeTell(); // F-GROK-9 (b): the contact-range tell, on a landed strike only
  if (killed) {
    sfx.strikeKill();
    playBeat(m.kind === "guardian" ? "BEAT-guardian-kill" : "BEAT-strike-kill");
    if (m.kind === "guardian") sfx.windsOfChange(); // EE 1100: the atmosphere cue, in the bed
    banterFire({ type: "kill", kind: m.kind, guardian: m.kind === "guardian",
      sinceGlimpseMs: performance.now() - (banterVisSince.get(m.id) || performance.now()) });
    damagePopup("struck out", "#ff9d5c");
    const p = monsterWorldPos(m);
    const cx = Math.floor(p.x / CHUNK), cz = Math.floor(p.z / CHUNK);
    dirtyChunks.add(chunkKey(cx, cz));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      dirtyChunks.add(chunkKey(cx + dx, cz + dz));
    }
    if (m.kind === "wisp") {
      state.wispKills++;
      toast("That's fighting, start to finish: get close, face it, strike when it shows itself.", 7000);
    } else {
      toast(BEAT_LINES[m.kind === "guardian" ? "BEAT-guardian-kill" : "BEAT-strike-kill"]);
    }
    guideNotify("strike");
    onMonsterDefeated(m); // XS-2: THE defeat -> flux seam (economy creditDefeatFlux)
  } else {
    sfx.strikeHit();
    playBeat("BEAT-strike-hold");
    banterStruck.add(m.id);
    damagePopup(`-${landed} · it holds`, "#d8f4ff");
  }
  syncReadout();
  syncHud();
}
// The dash's ward-strike, stepped per frame while the burst lasts:
// each thing of the dark is struck at most once per dash, through
// the same gate the held strike answers to.
function stepDashCombat() {
  if (performance.now() >= state.dashUntil) return;
  if (!state.charms.ward || state.wardCharge <= 0) return;
  const weapon = state.weapon === "lance" ? ITEM_DEFS.lance
    : state.weapon === "sword" ? ITEM_DEFS.sword : null;
  const dmg = weapon ? weapon.damage : 1;
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm || dashHitDone.has(m.id)) continue;
    if (!familiarSeen(m)) continue;
    const p = monsterWorldPos(m);
    // Distance to the SWEPT segment (dash origin -> here), not
    // the point: at low frame rates the fox can cross a monster
    // between two sampled positions, and a point check reads
    // the crossing as a miss (EE 1037 probe builds 28-34).
    const ax = state.dashFromX ?? state.pos.x, az = state.dashFromZ ?? state.pos.z;
    const abx = state.pos.x - ax, abz = state.pos.z - az;
    const len2 = abx * abx + abz * abz;
    let t = len2 > 0 ? ((p.x - ax) * abx + (p.z - az) * abz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const ddx = p.x - (ax + abx * t), ddz = p.z - (az + abz * t);
    if (ddx * ddx + ddz * ddz > 2.1) continue;
    dashHitDone.add(m.id);
    const gated = m.kind === "guardian"
      ? guardianStrikeDamage(m, { damage: dmg, charged: false }) : dmg;
    if (gated <= 0) {
      damagePopup("its heart is shuttered", "#8d99b0");
      sfx.noise({ peak: 0.1, decay: 0.08, freq: 700 });
      continue; // a glance does not spend the ward
    }
    applyStrikeHit(m, mpLanded(gated)); // MP-1: strength in numbers rides the ward-strike too
    state.wardCharge = 0;
    damagePopup("the Ward turns outward", "#aef4ff");
    sfx.tone(660, { type: "sine", peak: 0.12, decay: 0.22, slide: 220 });
    syncHud();
  }
}

// The one targeting read both the blow and the AWEF key gate use:
// the nearest seen thing of the dark inside the weapon's reach and
// the facing cone -- exactly the monster tryStrike would hit, or
// null. (F-GROK-7: in AWEF, F walks forward, so the keydown gate
// asks this before spending a press on a strike; a press with a
// target in reach strikes, a press without one just walks.)
function strikeTarget() {
  const weapon = state.weapon === "lance" ? ITEM_DEFS.lance
    : state.weapon === "sword" ? ITEM_DEFS.sword : null;
  const range = weapon ? weapon.range : 4.4;
  const dir = new THREE.Vector3(0, 0, -1)
    .applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
  const eye = eyePos();
  let best = null, bestT = range;
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm || !familiarSeen(m)) continue;
    const p = monsterWorldPos(m);
    const center = new THREE.Vector3(p.x, p.y + 0.95, p.z);
    const to = center.clone().sub(eye);
    const t = to.dot(dir);
    if (t < 0 || t > bestT) continue;
    const closest = eye.clone().add(dir.clone().multiplyScalar(t));
    if (closest.distanceTo(center) < 1.3) { best = m; bestT = t; }
  }
  return best;
}

function tryStrike(opts = {}) {
  if (state.dead) return false;
  // P-4: while the spectral flute sounds, the strike window is
  // the snare's price — the hand that would strike is holding
  // the tune.
  if (state.flute) { fluteHandsPopup(); return false; }
  const charged = !!opts.charged; // EE 1037 (item 4)
  state.swingCharged = charged;
  showSwing(); humNoteFoxAction();
  sfx.noise({ peak: 0.08, decay: 0.08, freq: 2000 }); // the swing itself
  // The weapon decides the arm (feedback #9): bare strike is close
  // and single; the Star Lance reaches half again as far and lands
  // twice the word. Either way the blow is VISIBLE — a swept arc in
  // the view, a flash and a number where it lands.
  const weapon = state.weapon === "lance" ? ITEM_DEFS.lance
    : state.weapon === "sword" ? ITEM_DEFS.sword : null;
  const damage = weapon ? weapon.damage : 1;
  const best = strikeTarget();
  if (!best) return false;
  // EE 1037 (item 3): the Shadow's Heart is shuttered except in its
  // exposure — the gate lives in subspace (guardianStrikeDamage);
  // here it becomes the read: a glance is a grey word and a clang,
  // never the flash of a landed blow. A charged blow (item 4) adds
  // its point everywhere else, and cracks the shutter itself.
  const baseLanded = best.kind === "guardian"
    ? guardianStrikeDamage(best, { damage, charged }) : damage + (charged ? 1 : 0);
  const landed = mpLanded(baseLanded); // MP-1: strength in numbers
  if (landed <= 0) {
    damagePopup("its heart is shuttered", "#8d99b0");
    sfx.noise({ peak: 0.14, decay: 0.09, freq: 700 });
    syncHud();
    return true; // the strike WAS this click's verb — no chisel follows
  }
  let killed = false;
  const hurtBefore = best.hurtSeq || 0;
  for (let d = 0; d < landed && !killed; d++) killed = sub.strikeMonster(best, { x: cellOfBlock(Math.floor(state.pos.x)), y: cellOfBlock(Math.floor(state.pos.z)) }); // THE BRACEHOLD: the striker's cell rides along — its brace turns only a frontal blow
  monsterHitAt.set(best.id, performance.now()); // EE 1023: it turns red (syncMonsterMeshes)
  if ((best.hurtSeq || 0) > hurtBefore) sfx.monsterHurt(best.kind); // A2-MONSTER: the hurt noise, on a landed strike only
  if ((best.hurtSeq || 0) > hurtBefore) flashStrikeTell(); // F-GROK-9 (b): the contact-range tell, on a landed strike only
  if (killed) {
    sfx.strikeKill();
    playBeat(best.kind === "guardian" ? "BEAT-guardian-kill" : "BEAT-strike-kill");
    if (best.kind === "guardian") sfx.windsOfChange(); // EE 1100: the atmosphere cue, in the bed
    banterFire({ type: "kill", kind: best.kind, guardian: best.kind === "guardian",
      sinceGlimpseMs: performance.now() - (banterVisSince.get(best.id) || performance.now()) });
    damagePopup("struck out", "#ff9d5c");
    const p = monsterWorldPos(best);
    const cx = Math.floor(p.x / CHUNK), cz = Math.floor(p.z / CHUNK);
    dirtyChunks.add(chunkKey(cx, cz));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      dirtyChunks.add(chunkKey(cx + dx, cz + dz));
    }
    if (best.kind === "wisp") {
      state.wispKills++;
      toast("That's fighting, start to finish: get close, face it, strike when it shows itself.", 7000);
    } else {
      toast(BEAT_LINES[best.kind === "guardian"
        ? "BEAT-guardian-kill" : "BEAT-strike-kill"]);
    }
    guideNotify("strike");
    onMonsterDefeated(best); // XS-2: THE defeat -> flux seam (economy creditDefeatFlux)
  } else {
    sfx.strikeHit();
    playBeat("BEAT-strike-hold");
    banterStruck.add(best.id);
    damagePopup(`-${landed} · it holds`, "#d8f4ff");
    // BEAT-strike-hold: NO DIALOGUE under the final script — the
    // sound of the hit does the talking (the popup still lands).
  }
  syncReadout();
  syncHud();
  return true;
}

// ---------- the chisel (feedback #10, #4, #11) ------------------------------
// Granular deformation: aim at a block and shape it down by degrees
// (C, or a click that isn't a strike — feedback #3). EE 1023 (item
// 8): Will ruled "single click to carve, not 3x" — one stroke now
// carves through, and the break is an inscription, as it always was. v5: the chisel works at the brush's size
// (feedback #4 — , and . change it), a whole volume per stroke,
// each block judged on its own merits; and a refusal NAMES itself
// (feedback #11): there is no depth limit and never was — the old
// "too deep to shape" covered three different refusals (the floor
// of the world, the Deep Stone, already-broken ground) with one
// misleading sentence.
function tryChisel() {
  if (state.dead) return false;
  humNoteFoxAction();
  const dir = new THREE.Vector3(0, 0, -1)
    .applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
  const eye = eyePos();
  for (let t = 0.4; t < 5.2; t += 0.1) {
    const px = Math.floor(eye.x + dir.x * t);
    const py = Math.floor(eye.y + dir.y * t);
    const pz = Math.floor(eye.z + dir.z * t);
    if (!solidAt(px, py, pz)) continue;
    const brush = BRUSHES[state.brush] || BRUSHES[0];
    const cells = brushBlocks(brush, px, py, pz, dir);
    let shaped = 0, broke = 0, lastLevel = 0, refusal = null;
    let shapedSand = false; // F-GAME-86: a sandstone cell shaped/broke
    let geoRefusal = null; const carved = [];
    const yielded = {}; // P-2: BLOCK id -> count this stroke freed
    const dirty = new Set();
    for (const [bx, by, bz] of cells) {
      // P-1: the write-time playability check — a protected cell is
      // not carved and not recorded, and its refusal names itself.
      const gRef = geoEditRefusal(state.realm, bx, by, bz, BLOCK.AIR);
      if (gRef) { if (!geoRefusal) geoRefusal = gRef; continue; }
      // P-2: the stroke's yield is judged by the block that
      // STANDS at the cell (world.js chiselYield — what you see
      // break is what you carry). Where the geometry record
      // speaks with a placed block, that block is what breaks,
      // whatever the base buried under it: the break goes through
      // the record path (override cleared, a carve line queued
      // below with the rest of the stroke) and the placed type is
      // yielded. This branch once fired only over base air, so a
      // placed block re-filling a carved ground cell yielded the
      // buried base type and the placed type vanished (the defect
      // the P-2 probe named at EE 1101).
      const judge = chiselYield(sub, state.realm, bx, by, bz);
      if (judge.placed && solidAt(bx, by, bz)) {
        if (judge.block === BLOCK.SANDSTONE) shapedSand = true;
        sub.setOverride(state.realm, bx, by, bz, BLOCK.AIR);
        broke++; carved.push([bx, by, bz]);
        if (addMaterial(eco, judge.block, 1)) {
          yielded[judge.block] = (yielded[judge.block] || 0) + 1;
        }
        dirty.add(`${Math.floor(bx / CHUNK)},${Math.floor(bz / CHUNK)}`);
        continue;
      }
      const baseB = baseBlockAt(sub, state.realm, bx, by, bz);
      const r = sub.chiselBlock(state.realm, bx, by, bz);
      if (r.ok) {
        if (baseB === BLOCK.SANDSTONE) shapedSand = true;
        if (r.broke) {
          broke++; carved.push([bx, by, bz]);
          // P-2: the break yields the block it broke, by type.
          if (addMaterial(eco, baseB, 1)) yielded[baseB] = (yielded[baseB] || 0) + 1;
        }
        else { shaped++; lastLevel = r.level; }
        dirty.add(`${Math.floor(bx / CHUNK)},${Math.floor(bz / CHUNK)}`);
      } else if (!refusal && r.reason !== "air") {
        refusal = r.reason; // bedrock / deepstone / gone — named below
      }
    }
    if (!shaped && !broke) {
      if (refusal === "bedrock") damagePopup("the floor of the world — it will not shape", "#93a7cc");
      else if (refusal === "deepstone") damagePopup("the Deep Stone will not shape", "#93a7cc");
      else if (refusal === "gone") damagePopup("already broken through", "#93a7cc");
      else if (geoRefusal === "deepstone") damagePopup("the Deep Stone will not shape", "#93a7cc");
      else if (geoRefusal === "hall") damagePopup("the Hall is a built place — it will not shape", "#93a7cc");
      else if (geoRefusal === "spawn") damagePopup("the arrival ground is protected — it will not shape", "#93a7cc");
      else if (geoRefusal === "sealed-route") damagePopup("that would seal the way down — it will not shape", "#93a7cc");
      return false;
    }
    // P-1: the stroke is a record. Every cell it broke is one
    // append-only line on the geometry scroll, through the same
    // outbox discipline as gravity and the tunnels; this fox's own
    // mirror attunes to it in the same frame (reconcileGeometry).
    if (carved.length) {
      const ts = Date.now();
      for (const [bx, by, bz] of carved) {
        queueEcoLine(BACKEND.geoCoord,
          geometryLine(state.realm, bx, by, bz, BLOCK.AIR, playerName, ts));
      }
      reconcileGeometry();
    }
    // P-2: the yield is seen as it lands (the mint-floater idiom),
    // and the pack rides with the purse's persistence.
    const yieldKinds = Object.keys(yielded);
    if (yieldKinds.length) {
      persistEco();
      for (const b of yieldKinds) {
        const def = MATERIAL_DEFS[b];
        if (def) coinFloater(`+${yielded[b]} ${def.name} — in your pack`);
      }
    }
    sfx.noise({ peak: 0.16, decay: 0.09, freq: broke ? 500 : 1100 });
    if (broke) {
      damagePopup(broke > 1 ? `broken through ×${broke} — for good` : "broken through — for good",
        "#ff9d5c");
    } else {
      damagePopup(cells.length === 1 ? `shaped · ${lastLevel} of 3` : `shaped ×${shaped}`,
        "#d8f4ff");
    }
    for (const k of dirty) {
      const [cx, cz] = k.split(",").map(Number);
      dirtyChunks.add(chunkKey(cx, cz));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        dirtyChunks.add(chunkKey(cx + dx, cz + dz));
      }
    }
    if (shapedSand) sandMeltCue(); // F-GAME-86: sandstone shaped/broke
    banterFire({ type: "mark", key: `${state.realm}:${px},${py},${pz}`,
      x: px, y: py, z: pz, realm: state.realm, yaw: state.yaw,
      broke: broke > 0, level: lastLevel, dist: t,
      inHall: state.realm === "nova" && inDungeon(px, pz) });
    syncReadout();
    syncHud();
    return true;
  }
  return false;
}
function cycleBrush(d) {
  state.brush = (state.brush + d + BRUSHES.length) % BRUSHES.length;
  saveCtlPrefs();
  damagePopup(`brush: ${BRUSHES[state.brush].label}`, "#aee6ff");
}

// ---------- placing: digging's other half (P-2) ------------------------------
// A carried block goes back into the world through Feature 1's
// record path — the same geoEditRefusal check, the same outbox,
// the same geometry scroll, with a non-AIR delta. One mechanism,
// not two: what the record holds, every fox renders.
function selectedMaterial() {
  const held = heldMaterials(eco);
  if (!held.length) return 0;
  if (!held.some((m) => m.block === state.matSel)) state.matSel = held[0].block;
  return state.matSel;
}
function cycleMaterial(d) {
  const held = heldMaterials(eco);
  if (!held.length) {
    damagePopup("your pack is empty — carve a block first", "#93a7cc");
    return;
  }
  let i = held.findIndex((m) => m.block === selectedMaterial());
  i = (i + d + held.length) % held.length;
  state.matSel = held[i].block;
  damagePopup(`placing: ${held[i].name} ×${held[i].count} — ${keyName(BIND.place)} sets it in the world`, "#aee6ff");
  syncHud();
}
function geoRefusalPopup(gRef) {
  if (gRef === "deepstone") damagePopup("the Deep Stone will not shape", "#93a7cc");
  else if (gRef === "hall") damagePopup("the Hall is a built place — it will not shape", "#93a7cc");
  else if (gRef === "spawn") damagePopup("the arrival ground is protected — it will not shape", "#93a7cc");
  else if (gRef === "sealed-route") damagePopup("that would seal the way down — it will not shape", "#93a7cc");
}
function tryPlace() {
  if (state.dead) return false;
  const block = selectedMaterial();
  if (!block) {
    damagePopup("your pack is empty — carve a block first, then place it", "#93a7cc");
    return false;
  }
  const def = MATERIAL_DEFS[block];
  const dir = new THREE.Vector3(0, 0, -1)
    .applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
  const eye = eyePos();
  let prev = null;
  for (let t = 0.4; t < 5.2; t += 0.1) {
    const px = Math.floor(eye.x + dir.x * t);
    const py = Math.floor(eye.y + dir.y * t);
    const pz = Math.floor(eye.z + dir.z * t);
    if (!solidAt(px, py, pz)) { prev = [px, py, pz]; continue; }
    if (!prev) {
      damagePopup("too close to build — step back a little", "#93a7cc");
      return false;
    }
    const [tx, ty, tz] = prev;
    if (ty < 0 || ty >= WORLD_H) {
      damagePopup("there is no world there to hold it", "#93a7cc");
      return false;
    }
    const fx = Math.floor(state.pos.x), fy = Math.floor(state.pos.y),
      fz = Math.floor(state.pos.z);
    if (tx === fx && tz === fz && (ty === fy || ty === fy + 1)) {
      damagePopup("you are standing there — it will not place", "#93a7cc");
      return false;
    }
    const gRef = geoEditRefusal(state.realm, tx, ty, tz, block);
    if (gRef) { geoRefusalPopup(gRef); return false; }
    // Spend, set, record — in that order, and the spend only
    // lands because the record does.
    eco.materials[block] = materialCount(eco, block) - 1;
    if (eco.materials[block] <= 0) delete eco.materials[block];
    persistEco();
    sub.setOverride(state.realm, tx, ty, tz, block);
    queueEcoLine(BACKEND.geoCoord,
      geometryLine(state.realm, tx, ty, tz, block, playerName, Date.now()));
    reconcileGeometry();
    const cx = Math.floor(tx / CHUNK), cz = Math.floor(tz / CHUNK);
    dirtyChunks.add(chunkKey(cx, cz));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      dirtyChunks.add(chunkKey(cx + dx, cz + dz));
    }
    sfx.noise({ peak: 0.12, decay: 0.07, freq: 700 });
    damagePopup(`placed ${def.name} — it stands for everyone`, "#aee6ff");
    syncReadout();
    syncHud();
    return true;
  }
  damagePopup("nothing to build against — aim at a block", "#93a7cc");
  return false;
}
// The lamp's numbers, with the ladder's two lamp rungs folded in
// (economy.js ladderLampBonuses): Small Hours feeds the flame and
// stretches its throw; the Second Knot widens its cone. The base
// lamp is untouched for a fox who owns neither — a rung widens a
// verb the free tier already has; it never gates it.
function lampIntensity() {
  if (!state.lamp) return 0;
  return (state.charms.bright ? 3.4 : 2.4) + ladderLampBonuses(eco).intensity;
}
function applyLamp() {
  if (!lampLight) return;
  const b = ladderLampBonuses(eco);
  lampLight.intensity = lampIntensity();
  lampLight.distance = 46 + b.distance;
  lampLight.angle = 0.55 + b.angle;
}
function toggleLamp() {
  state.lamp = !state.lamp;
  applyLamp();
  toast(state.lamp ? "Lamp on." : "Lamp off.", 2500);
}

// ---------- Fox Vision (Will, 2026-11-26) --------------------------------
// "Introduce Fox Vision, usable when inside The Unexpected Hall —
// it provides night vision of all familiars within subspace
// range." The rules live in world.js (inTheHall, foxVisionToggle,
// foxVisionReveals, FAMILIAR_RANGE_CELLS); the view composes them.
// No cost, no cooldown: the Hall is the gate. No toast, no beat —
// the sense waking IS the feedback: the dark gives up its shapes,
// lit. (Joy's Hall line already promised it: "Your vision
// alone can fix it.") An N press outside the Hall is a quiet
// non-response — the toggle rule in world.js simply declines.
function playerInHall() {
  return state.realm === DUNGEON.realm &&
    inTheHall(state.pos.x, state.pos.y, state.pos.z);
}
function foxVisionActive() {
  return state.foxVision && playerInHall();
}
function visionReveals(m) {
  if (!foxVisionActive() || !m.alive || m.realmId !== state.realm) return false;
  return foxVisionReveals(m,
    cellOfBlock(Math.floor(state.pos.x)), cellOfBlock(Math.floor(state.pos.z)));
}
// Seen: shown by the phases, or revealed by Fox Vision. The
// strike and the reach both read this one word — what the Vision
// shows the fox, the fox can strike; and it can strike back.
// Vision cuts both ways, which is what makes it a sense and not
// a cheat: inside the Hall, everything is simply THERE.
function familiarSeen(m) {
  return sub.monsterVisible(m) || visionReveals(m);
}
function toggleFoxVision() {
  state.foxVision = foxVisionToggle(state.foxVision, playerInHall());
}

// ---------- the instrument: numbers are the teleport ----------------------------

const NUMBER_KEYS = {
  Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6,
  Digit7: 7, Digit8: 8, Digit9: 9, Digit0: 10, Minus: 11,
};
const LETTER_KEYS = ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft"];

function playNote(n) {
  sfx.unlock();
  sfx.pluck(n - 1); humNoteFoxAction();
  state.notesPlayed++;
  // v5 (feedback #9): repeats count. A tune is three notes played,
  // not three different notes — 2, 2, 2 is a coordinate like any
  // other, and it answers.
  state.notes.push(n);
  banterSeqNotes.push(n);
  {
    const bNow = performance.now();
    banterFire({ type: "note", n, seqIndex: state.notes.length,
      firstNote: state.notes[0],
      gapMs: banterLastNoteAt ? bNow - banterLastNoteAt : 0 });
    banterLastNoteAt = bNow;
  }
  clearTimeout(state.notesTimer);
  state.notesTimer = setTimeout(() => { state.notes = []; banterSeqNotes = []; syncHud(); }, 4000);
  if (state.notes.length === 3) {
    const chord = [...state.notes].sort((a, b) => a - b);
    state.notes = [];
    clearTimeout(state.notesTimer);
    playChord(chord);
  }
  syncHud();
  guideNotify("note");
}

// ---------- rifts: travel you walk through ---------------------------------
// Steering (Will, 2026-11-22, verbatim): "render ports for the rifts,
// don't just jump - actually render the rift and let the player walk
// through" and "don't select worlds with 3 coordinates, just draw the
// portal with the mouse". So: a played tune — keys or a drawn gesture
// (both route through playChord) — no longer teleports. It OPENS a
// rift a few steps ahead of the fox: a ring standing in the world,
// and the crossing happens when the fox walks through it.
//
// Rulings (Will, 2026-11-24): "portals remain open and traversable
// if the player is within range - it's not a 1-way trip" and
// "monsters start out native to different regions of subspace, but
// can be carried across by the rifts players open." So a rift is
// ONE door with TWO ends — a link. openRift plants both ends at
// once: the near ring a few steps ahead of the fox, the far ring a
// few steps ahead of where the fox will land. Crossing walks you
// through and leaves the door standing behind you, its far end
// now the near one: the far ring stands at the landing's BACK,
// so a fox who keeps walking after a crossing walks away from
// the door, never straight back through it. There is no clock on
// it: the door's leash is
// RANGE — it folds when the fox wanders more than RIFT_RANGE
// blocks from the end he is standing at (30 blocks, the outer
// band the portal view's cadence already used to judge presence).
// And the door is not the fox's alone: a thing of the dark near
// the ring when the fox crosses is carried across with him, and
// one that blunders into a standing ring crosses by itself —
// carried things come to live where they land
// (Subspace.carryMonster, world.js).
//
// And the door's FORM is the jump it spans (Will, 2026-11-24 —
// Leg A: "portals should have geometry, based upon how far apart
// they are in subspace"; "use the *shape* of CYOA"): each realm
// sits at a coordinate derived from CYOA's own shape (world.js,
// REALMS.coord), and the ring's size and facets are computed from
// the coordinate difference between the door's two realms —
// riftRingGeometry, a function, never a lookup.
//
// Feedback #27 (Will, 2026-11-22 23:09): "portals as actual camera
// views of the remote region." The disc is a true see-through view:
// a camera on the far side renders the destination region — its
// chunks, generated for the far realm and dressed in the far
// realm's palette; its monsters; its standing things; its marks,
// which ride along inside the generation — into a render target
// textured onto the disc. The far camera is the fox's own camera
// carried through the rift by the standard portal transform (eye
// offset from the ring, rotated by the heading change, re-anchored
// where the fox will land), so the view shifts as the fox moves
// and stepping through feels continuous. The ring wears the
// destination palette's accent. Only one rift LINK can stand at
// a time (openRift folds any other), so at most one portal view
// is ever live. Cadence: every frame within 12 units of the ring, ~120 ms
// within 30, a still refreshed every 500 ms beyond that. If the far
// view cannot be built, the disc falls back to the destination
// tint, as before — a tint, never a hole.
const RIFT_TINT = {
  // A2-CARVE (EE 1245, ported from A2-PORTAL): these ARE the realms'
  // band accents (world.js REALM_PALETTES / paletteFor) — the
  // pre-ROYGBIV table (ashfall blue, nova deep blue) is why scheme
  // colors never showed on the disc fallback. A unit pin holds
  // tint === accent for all eleven realms.
  // wg7 (F-GAME-7): re-pinned to the coordinate-derived accents
  // (accent = K(T1) from realmCoord) \u2014 a unit pin holds
  // tint === paletteFor(id).accent for all eleven realms.
  nova: 0x111111, ashfall: 0xaaaa11, trust: 0x771111, logos: 0xaaaa33,
  willow: 0xff1111, elven: 0xaa1111, delta: 0x33aa11, halycon: 0x22aa11,
  "ni-knight": 0xaaaa22, orchid: 0x11aa11, plain: 0x331111,
};
const RIFT_RANGE = 30; // blocks: the leash (see the rift header)
const RIFT_CARRY_RANGE = 6; // blocks from the ring: carried across with the fox
let riftSeq = 0; // link ids, so a test can tell one door from the next
const monsterRiftCooldown = new Map(); // monster id -> when it may next wander through
let portalRT = null; // THREE.WebGLRenderTarget, made on first rift
let portalView = null; // {scene, cam, dest, critters, renders, lastRender}

function portalDestInfo(target) {
  if (target.type === "realm") {
    const a = ARRIVAL[target.realmId] || { x: 8, z: 8 };
    return { realmId: target.realmId, bx: a.x, bz: a.z, sx: 0, sy: 0 };
  }
  if (target.type === "point") {
    // A named ground in a realm: the far end of a standing link,
    // seen from the end the fox is standing at.
    return {
      realmId: target.realmId, bx: target.bx, bz: target.bz,
      sx: scrollOfBlock(target.bx), sy: scrollOfBlock(target.bz),
    };
  }
  if (target.type === "portal") {
    // F-GAME-52 (generalizing the EE ~1395 workshop branch): EVERY
    // portal target resolves to its destination realm's Arrival
    // (scroll 0,0, block 8,8) — the same resolution a realm target
    // gets, not the pocket-center arithmetic below (which would
    // land the far ring mid-scroll of the fox's current realm).
    // blade-guide / call / weave name their destination realm in
    // the target; round names the origin realm; workshop names
    // the Workshop. The fallthrough's pocket arithmetic remains
    // ONLY for genuine pocket targets.
    const a = ARRIVAL[target.realmId] || { x: 8, z: 8 };
    return { realmId: target.realmId, bx: a.x, bz: a.z, sx: 0, sy: 0 };
  }
  return {
    realmId: target.realmId, sx: target.sx, sy: target.sy,
    bx: target.sx * SCROLL + SCROLL / 2, bz: target.sy * SCROLL + SCROLL / 2,
  };
}

function buildPortalView(target) {
  disposePortalView();
  const dest = portalDestInfo(target);
  ensureNeighborhood(dest.realmId, dest.sx, dest.sy);
  const pal = viewPalette(dest.realmId);
  const pscene = new THREE.Scene();
  pscene.background = new THREE.Color(pal.void);
  pscene.fog = new THREE.Fog(pal.fog, pal.fogNear, pal.fogFar);
  const phemi = new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, pal.hemiI);
  pscene.add(phemi);
  const psun = new THREE.DirectionalLight(pal.sun, pal.sunI);
  psun.position.set(40, 80, 25);
  pscene.add(psun);
  const tex = atlasForRealm(dest.realmId);
  const ccx = Math.floor(dest.bx / CHUNK), ccz = Math.floor(dest.bz / CHUNK);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const data = genChunk(sub, dest.realmId, ccx + dx, ccz + dz);
      pscene.add(buildChunkMesh(ccx + dx, ccz + dz, data,
        { realmId: dest.realmId, atlas: tex, register: false }));
    }
  }
  const critters = [];
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== dest.realmId) continue;
    const p = monsterWorldPos(m);
    if (Math.abs(p.x - dest.bx) > 26 || Math.abs(p.z - dest.bz) > 26) continue;
    const mesh = buildMonsterMesh(m.kind);
    mesh.position.set(p.x, p.y, p.z);
    pscene.add(mesh);
    critters.push({ m, mesh });
  }
  for (const it of sub.items) {
    if (it.taken || it.realmId !== dest.realmId) continue;
    const p = itemWorldPos(it);
    if (Math.abs(p.x - dest.bx) > 26 || Math.abs(p.z - dest.bz) > 26) continue;
    const mesh = buildItemMesh(it);
    mesh.position.set(p.x, p.y, p.z);
    pscene.add(mesh);
  }
  portalView = {
    scene: pscene, dest, critters,
    cam: new THREE.PerspectiveCamera(74, 1, 0.1, 220),
    renders: 0, lastRender: 0,
  };
}

function disposePortalView() {
  if (!portalView) return;
  portalView.scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  portalView = null;
}

// The far camera: the fox's eye offset from the ring's center,
// rotated by the heading change (a crossing preserves the fox's
// heading, so the far side faces the fox's current heading) and
// re-anchored at the landing eye. Yaw-only, like the ring itself.
const _pvRel = new THREE.Vector3();
const _pvQ = new THREE.Quaternion();
const _pvAxisY = new THREE.Vector3(0, 1, 0);
function renderPortalView(now, force = false) {
  const pv = portalView, r = state.rift;
  if (!pv || !r || !portalRT) return;
  const dist = Math.hypot(state.pos.x - r.x, state.pos.z - r.z);
  const cadence = dist < 12 ? 0 : dist < 30 ? 120 : 500;
  if (!force && cadence && now - pv.lastRender < cadence) return;
  pv.lastRender = now;
  const d = pv.dest;
  const anchorY = heightAt(d.realmId, d.bx, d.bz) + 1.01 + 1.62;
  _pvRel.copy(eyePos());
  _pvRel.x -= r.x;
  _pvRel.z -= r.z;
  _pvRel.y -= r.feetY + 1.65;
  _pvQ.setFromAxisAngle(_pvAxisY, state.yaw - r.faceYaw);
  _pvRel.applyQuaternion(_pvQ);
  pv.cam.position.set(
    d.bx + 0.5 + _pvRel.x, anchorY + _pvRel.y, d.bz + 0.5 + _pvRel.z);
  pv.cam.quaternion.copy(_pvQ).multiply(camera.quaternion);
  for (const c of pv.critters) {
    const p = monsterWorldPos(c.m);
    c.mesh.position.set(p.x, p.y, p.z);
    const vis = !c.m.alive ? 0
      : c.m.kind === "wisp" || sub.monsterVisible(c.m) ? 1
      : state.charms.bright && c.m.phase === 1 ? 0.22 : 0;
    for (const mt of c.mesh.userData.mats) mt.opacity = vis;
    c.mesh.visible = vis > 0.03;
  }
  renderer.setRenderTarget(portalRT);
  renderer.render(pv.scene, pv.cam);
  renderer.setRenderTarget(null);
  pv.renders++;
}

function closeRift() {
  sfx.whirr(false);
  if (state.transit) endTransit();
  if (state.rift) {
    scene.remove(state.rift.mesh);
    state.rift = null;
  }
  if (state.riftLink) sub.clearRiftLink(state.riftLink.id); // EE 1023: the stitch ends with the door
  state.riftLink = null;
  disposePortalView();
  motif.onLinkCleared(); // MW-3: the shift folds with the link, any cause
}
// One end of a rift link: the ground you land on (landX/landZ,
// world coords) and its ring, facing back at the landing ground.
// The near end's ring stands a few steps AHEAD of the opener,
// where he can walk into it; the far end's ring stands a few
// steps BEHIND the landing (behind = true) — the door a fox
// steps out of is at his back, not in his path.
// The surface a realm's gravity presses a fox to at this column,
// and the two y-values the rift machinery needs from it (IP-1,
// 2026-11-26 — Will: "the world still needs to still be playable
// after the inversion"). Normally the ground: its top block is
// heightAt, feet rest a hair above its face. Inverted, the surface
// is the vault's underside: feet rest a hair below the CEIL_Y
// plane. standFeetY keeps riftEnd's convention (feet rest at
// feetY + 1) on both surfaces, so riftStep's dy reads ~0 for a fox
// standing on either — before this, a ring always stood on the
// ground and an inverted fox, ~25 blocks above it on the vault,
// could never satisfy the crossing gate: portals were dead for
// the rest of the day in an inverted realm.
function standFeetY(realmId, x, z) {
  if (sub.gravityOf(realmId, scrollOfBlock(x), scrollOfBlock(z)) < 0)
    return CEIL_Y - 1;
  return heightAt(realmId, Math.floor(x), Math.floor(z));
}
function surfaceStandY(realmId, x, z) {
  if (sub.gravityOf(realmId, scrollOfBlock(x), scrollOfBlock(z)) < 0)
    return CEIL_Y - 0.01;
  return heightAt(realmId, Math.floor(x), Math.floor(z)) + 1.01;
}
function riftEnd(realmId, landX, landZ, yaw, feetY, behind = false) {
  const dirx = -Math.sin(yaw), dirz = -Math.cos(yaw);
  const off = behind ? -3.4 : 3.4;
  const x = landX + dirx * off, z = landZ + dirz * off;
  return {
    realmId, landX, landZ, x, z,
    feetY: feetY !== undefined
      ? feetY : standFeetY(realmId, x, z),
    faceYaw: Math.atan2(landX - x, landZ - z),
  };
}
// Stand the local end of the standing link in the world: the ring,
// wearing the far realm's accent, and the live view through it —
// which looks at the OTHER end's landing ground.
function showRiftEnd(which) {
  const link = state.riftLink;
  if (!link) return;
  if (state.rift) {
    scene.remove(state.rift.mesh);
    state.rift = null;
    disposePortalView();
  }
  const end = link[which], other = link[which === "a" ? "b" : "a"];
  const viewTarget = which === "a" ? link.target : {
    type: "point", realmId: other.realmId,
    bx: Math.floor(other.landX), bz: Math.floor(other.landZ),
  };
  const mesh = new THREE.Group();
  // The ring's form is the jump it spans (Will, 2026-11-24 —
  // Leg A): its size and facets are computed from the coordinate
  // difference between the two ends' realms in subspace
  // (riftRingGeometry, world.js) — a near door stands small and
  // coarse, a far one large and smooth. No table: the geometry
  // is the difference, read off the realms' CYOA-derived coords.
  const geo = riftRingGeometry(end.realmId, other.realmId);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(geo.radius, geo.tube, 10, geo.segments),
    new THREE.MeshBasicMaterial({ color: paletteFor(other.realmId).accent }));
  let viewOk = false;
  try {
    if (!portalRT) portalRT = new THREE.WebGLRenderTarget(320, 320);
    buildPortalView(viewTarget);
    viewOk = true;
  } catch (err) {
    disposePortalView();
    viewOk = false;
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(geo.disc, geo.segments),
    viewOk
      ? new THREE.MeshBasicMaterial({ map: portalRT.texture, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({
          color: RIFT_TINT[other.realmId] ?? 0x0e4d8f,
          transparent: true, opacity: 0.5, side: THREE.DoubleSide,
        }));
  mesh.add(ring);
  mesh.add(disc);
  // The ring's center rides 0.65 from the fox's foot plane toward
  // his body — above it on the ground, below it on the vault
  // (IP-1): an inverted end's ring hangs under the vault where
  // the fox walks, not down at the ground he cannot reach.
  const ringY = end.feetY + 1 + 0.65 *
    (sub.gravityOf(end.realmId, scrollOfBlock(end.x), scrollOfBlock(end.z)) < 0 ? -1 : 1);
  mesh.position.set(end.x, ringY, end.z);
  mesh.lookAt(end.landX, ringY, end.landZ);
  scene.add(mesh);
  state.rift = {
    target: viewTarget, end: which, x: end.x, z: end.z,
    feetY: end.feetY, mesh, disc, faceYaw: end.faceYaw, viewOk,
    armed: false, geo,
  };
  if (viewOk) renderPortalView(performance.now(), true);
}
function openRift(target, opts = {}) {
  motif.noteRetarget(); // MW-3: openRift folds the old link first — the retarget ramp pair
  closeRift();
  const dest = portalDestInfo(target);
  // Both ends planted now (Will, 2026-11-24: not a 1-way trip):
  // the near end at the fox's ground, the far end at the landing
  // the tune names — a realm's Arrival, or a page's center.
  // No feetY override (portal fix, EE 954): the near end's ground
  // is the ring's own ground, computed by riftEnd from the ring's
  // position — anchoring it to the opener's feet made rings opened
  // on slopes untraversable (PORTAL-DIAGNOSIS.md, defect 2).
  // F-GAME-60: underground in the Hall, the near end grounds at
  // the FOX'S standing level, not the ring column's heightAt —
  // heightAt over the dungeon is the terrain surface far above
  // the hall floor, so a tune played in the Hall planted its ring
  // up at the surface and riftStep's |dy| < 2.4 walk-through
  // trigger could never fire: the taught port was dead. The
  // evidence is the world's own: inTheHall says the fox is in
  // the Hall, and heightAt at his column stands far above his
  // standing feetY. Above ground (and under inverted gravity,
  // whose standFeetY convention stands as it was) no override
  // passes: riftEnd grounds the ring on its own column exactly
  // as before (the EE 954 slope rule stands untouched).
  const foxFeetY = Math.floor(state.pos.y - 1.01);
  const underHall = state.realm === DUNGEON.realm &&
    sub.gravityOf(state.realm, scrollOfBlock(state.pos.x), scrollOfBlock(state.pos.z)) >= 0 &&
    inTheHall(state.pos.x, state.pos.y, state.pos.z) &&
    heightAt(state.realm, Math.floor(state.pos.x), Math.floor(state.pos.z)) - foxFeetY > 2.4;
  const a = riftEnd(state.realm, state.pos.x, state.pos.z, state.yaw,
    underHall ? foxFeetY : undefined);
  const b = riftEnd(target.realmId, dest.bx + 0.5, dest.bz + 0.5,
    state.yaw, undefined, true);
  state.riftLink = { id: ++riftSeq, target, a, b, crosses: 0, silent: !!opts.silent };
  sub.noteRiftLink(state.riftLink.id, a, b); // EE 1023 (item 1): subspace accommodates the rift
  ensureTunnelsForLink(state.riftLink); // EE 1034 (item 1): a standing wormhole serves this link, or this fox crafts one — permanently, and shared
  motif.onLinkEstablished(b.realmId, state.riftLink.id); // MW-3: the shift's onset binds to establishment, not the dial gesture
  showRiftEnd("a");
  sfx.portal();
  // opts.silent (F-GAME-56): a rescue plants its return rift with
  // no toast — the place the fox wakes in is never named to him.
  if (!opts.silent) toast(target.type === "realm"
    ? `A rift opens — ${realmName(target.realmId)}. Walk through.`
    : target.type === "portal"
      ? { "blade-guide": "A rift opens — the Blade Guide waits beyond it. Walk through.",
          call: "A rift opens — and somewhere far away, it rings. Walk through.",
          weave: "A rift opens — its tunnel woven like a tapestry. Walk through.",
          round: "A rift opens — round, and returning. Walk through.",
          workshop: "A rift opens — The Workshop waits beyond it. Walk through." }[target.kind]
        || "A rift opens — a far-off place in this world. Walk through."
    : "A rift opens — a far-off place in this world. Walk through.", 6000);
}
// Carry one thing of the dark through the standing link: it steps
// out around the far ring, offset from that ring as it stood to
// the near one, and never closer than minEmerge — a thing that
// emerges inside the far ring's own threshold would only blunder
// straight back.
function carryMonsterThrough(m, fromEnd, offX, offZ, minEmerge) {
  const link = state.riftLink;
  if (!link) return;
  const other = link[fromEnd === "a" ? "b" : "a"];
  let ox = offX, oz = offZ;
  const len = Math.hypot(ox, oz);
  if (len < minEmerge) {
    if (len > 0.01) { ox = ox / len * minEmerge; oz = oz / len * minEmerge; }
    else { ox = minEmerge; oz = 0; }
  }
  sub.carryMonster(m, other.realmId,
    cellOfBlock(Math.floor(other.x + ox)),
    cellOfBlock(Math.floor(other.z + oz)));
  monsterRiftCooldown.set(m.id, performance.now() + 4000);
}
// Walk through the standing door. The door stays standing: the
// end you entered becomes the far end, and the end you stepped
// out of is at your back, ready to take you back.
// Carried across with the fox: things of the dark near the ring
// when it is crossed (Will, 2026-11-24 — the rifts players open
// are the migration vector). Computed at the step-in for a walk
// through (the company is chosen at the door), or at the crossing
// itself for an instant one.
function computeCarried(r) {
  const carried = [];
  for (const m of sub.monsters) {
    if (!m.alive || (m.kind !== "surface" && m.kind !== "husk" && m.kind !== "flicker" && m.kind !== "bracehold" && m.kind !== "undercut" && m.kind !== "stratum" && m.kind !== "thicket" && m.kind !== "withe" && m.kind !== "bloom" && m.kind !== "reach" && m.kind !== "pale" && m.kind !== "pillar" && m.kind !== "mesa" && m.kind !== "moss") || m.realmId !== state.realm) continue;
    const p = monsterWorldPos(m);
    const mdx = p.x - r.x, mdz = p.z - r.z;
    if (mdx * mdx + mdz * mdz <= RIFT_CARRY_RANGE * RIFT_CARRY_RANGE)
      carried.push({ m, mdx, mdz });
  }
  return carried;
}
function crossThroughRift(carriedPre) {
  const link = state.riftLink, r = state.rift;
  const fromEnd = r.end;
  const other = link[fromEnd === "a" ? "b" : "a"];
  const carried = carriedPre || computeCarried(r);
  link.crosses++;
  if (fromEnd === "a") {
    doCross(link.target, { viaLink: true, land: other, silent: !!link.silent });
  } else if (other.realmId !== state.realm) {
    doCross({ type: "realm", realmId: other.realmId },
      { viaLink: true, land: other, silent: !!link.silent });
  } else {
    // Home again within one realm: step out at the end you opened.
    flashPortal();
    state.pocketChord = null;
    state.pocketScroll = null;
    state.pos.set(other.landX,
      surfaceStandY(state.realm, other.landX, other.landZ),
      other.landZ);
    state.vel.set(0, 0, 0);
    ensureNeighborhood(state.realm,
      scrollOfBlock(other.landX), scrollOfBlock(other.landZ));
    syncHud();
    syncReadout();
  }
  for (const c of carried) carryMonsterThrough(c.m, fromEnd, c.mdx, c.mdz, 2.4);
  showRiftEnd(fromEnd === "a" ? "b" : "a");
  motif.onArrival(); // MW-3: on arrival the destination's loop is the base — the guest motif does not resume for this link
}

// ---------- walking through the rift (EE 1034, item 1) ---------------------
// Will (EE 1034): demo31's in-place warp "feels forced/fake — the
// tunnel mechanism in a prior build was better, but just lacked
// integration with the world's geometry"; "the warp tunnel you
// build is permanent"; "wormholes you craft are shared across all
// players — but if you form a new wormhole between the same two
// realms, your old one disappears."
//
// So the transit is a TUNNEL again — but no detached pocket page.
// When a rift opens, a wormhole is crafted (or a standing one
// found) between its ends and inscribed on the tunnel scroll
// (1.1.1/1.1.8/1.1.1 — subspace, shared, append-only, gravity's
// discipline). genChunk stamps the bore into the world itself: a
// real passage of blocks, lined half with the home realm's stone
// and half with the destination's, standing in the world whether
// or not anyone is crossing. The fox steps into the ring and
// WALKS the bore; near its far end the crossing executes through
// crossThroughRift — the same arrival every crossing has always
// taken — and he steps out of the far ring with the far bore at
// his back. Walking back out the way he came unmakes the
// crossing, and nothing else does: no timer, no grip, no screen
// warp. The far disc and a drift of motes dress the bore's far
// end — a view, honestly a view, of where the walk leads.
// Named limit: the bore is straight and axis-aligned, because a
// curved passage cannot be honest blocks in this engine.

function beginTransit() {
  if (state.transit || !state.rift || !state.riftLink) return;
  const link = state.riftLink, r = state.rift;
  const fromEnd = r.end;
  const other = link[fromEnd === "a" ? "b" : "a"];
  const carried = computeCarried(r);
  const tunnel = link.tunnel || ensureTunnelsForLink(link);
  state.flying = false; // the tunnel is walked, not flown
  state.transit = { link, fromEnd, other, carried, tunnel, t0: performance.now(), crossed: false };
  motif.onTransitBegin(); // MW-3: the shift folds at transit entry — it never rides the traversal track
  buildTransitMeshes(state.transit);
  flashPortal();
  sfx.portal();
  sub.log("transit", `${realmName(state.realm)} — the walk through begins`,
    "the tunnel stands in the world; the crossing waits at its far end");
}

// The bore's dressing: the far disc — the ring's own live view,
// standing at the passage's end, visible the whole walk — and a
// slow drift of motes, the tunnel's weather. Dressing only: the
// passage itself is blocks.
function buildTransitMeshes(T) {
  disposeTransitMeshes();
  const tun = T.tunnel;
  if (!tun) return;
  const end = tunnelEndAt(tun, state.realm);
  if (!end) return;
  const group = new THREE.Group();
  const fx = end.mx + end.dx * (TUNNEL_LEN - 1) + 0.5;
  const fz = end.mz + end.dz * (TUNNEL_LEN - 1) + 0.5;
  const fy = end.floorY + 1 + 1.65 * end.gdir;
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 24),
    state.rift && state.rift.viewOk && portalRT
      ? new THREE.MeshBasicMaterial({ map: portalRT.texture, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({
          color: RIFT_TINT[T.other.realmId] ?? 0x0e4d8f,
          transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  disc.position.set(fx, fy, fz);
  disc.lookAt(end.mx + 0.5, fy, end.mz + 0.5);
  group.add(disc);
  const N = 90;
  const pos = new Float32Array(N * 3);
  const seeds = [];
  for (let i = 0; i < N; i++) {
    seeds.push({
      a: (kernels.hash(`tunmote|${i}|a`) % 1000) / 1000,
      b: (kernels.hash(`tunmote|${i}|b`) % 1000) / 1000,
      c: (kernels.hash(`tunmote|${i}|c`) % 1000) / 1000,
      sp: 0.5 + (kernels.hash(`tunmote|${i}|d`) % 60) / 100,
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  // EE 1037 (item 2): the tunnel's weather takes the braid — the
  // two strands of the corpus's emblem language, burnt orange and
  // steel blue, alternating mote by mote down the bore, breathing
  // on the slow shimmer in stepTransitMotes.
  const cols = new Float32Array(N * 3);
  const braidA = new THREE.Color(0xe28816), braidB = new THREE.Color(0x1f598e);
  for (let i = 0; i < N; i++) {
    const c = i % 2 ? braidA : braidB;
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({
    vertexColors: true, size: 0.14, transparent: true, opacity: 0.75, depthWrite: false,
  }));
  motes.frustumCulled = false;
  group.add(motes);
  // F-GROK-14: the bore's own light. The lining is real geometry,
  // but nothing lights it in there: the world's hemisphere and sun
  // reach a carved tube only at a graze, the fox's lamp is his own
  // to switch (and off by default), and half the kaleido checker —
  // the whole far half's majority — is the far realm's dark stone.
  // Shaded so, mid-bore the walls sat within a few counts of the
  // fog colour and the passage read as empty dark with a cyan rim
  // (the far disc). So a point light rides with the fox for the
  // walk, stepped in stepTransitLight — dressing like the disc and
  // the motes: present for the crossing, gone with it. It lights
  // the carved blocks themselves; the tunnel stays geometry, only
  // now it can be seen the whole way through.
  const boreLamp = new THREE.PointLight(0xd6e6ff, 6, 18, 1.2);
  group.add(boreLamp);
  scene.add(group);
  T.meshes = group;
  T.motes = motes;
  T.moteSeeds = seeds;
  T.moteEnd = end;
  T.lamp = boreLamp;
  stepTransitMotes(T, performance.now());
  stepTransitLight(T);
}

function stepTransitMotes(T, now) {
  if (!T.motes || !T.moteEnd) return;
  // The current within the stillness: the drift breathes, slowly.
  T.motes.material.opacity = 0.58 + 0.22 * (0.5 + 0.5 * Math.sin(now / 900));
  const end = T.moteEnd;
  const pos = T.motes.geometry.attributes.position;
  for (let i = 0; i < T.moteSeeds.length; i++) {
    const sd = T.moteSeeds[i];
    const along = ((sd.a + now * 0.000012 * sd.sp) % 1) * (TUNNEL_LEN - 2) + 0.5;
    const wob = now * 0.0004 * sd.sp + sd.b * 6.283;
    const lat = Math.sin(wob) * 1.1;
    const up = 0.6 + sd.c * 2.2 + Math.cos(wob * 0.7) * 0.3;
    pos.setXYZ(i,
      end.mx + 0.5 + end.dx * along + (end.dz !== 0 ? lat : 0),
      end.floorY + 1 + up * end.gdir,
      end.mz + 0.5 + end.dz * along + (end.dx !== 0 ? lat : 0));
  }
  pos.needsUpdate = true;
}

// F-GROK-14: the bore light rides at the fox's eye, so the lining
// is lit around him wherever he stands in the passage — the near
// rings by its full throw, the far mouth by its tail.
function stepTransitLight(T) {
  if (!T.lamp) return;
  const eye = eyePos();
  T.lamp.position.set(eye.x, eye.y, eye.z);
}

function transitStep(now, dt) {
  const T = state.transit;
  if (!T) return;
  if (state.dead) { endTransit(); return; }
  const r = state.rift;
  if (!r || !state.riftLink) { endTransit(); return; }
  sfx.whirr(true); // A2-CARVE: the bore whirrs all through the walk
  if (r.viewOk) renderPortalView(now);
  stepTransitMotes(T, now);
  stepTransitLight(T); // F-GROK-14: the lining stays lit the whole walk
  if (T.crossed) return;
  const tun = T.tunnel;
  if (!tun) {
    // No tunnel could be crafted or found (its record could not
    // be composed): the ring alone remains, and crossing at its
    // disc is the honest remainder — never a faked passage.
    T.crossed = true;
    crossThroughRift(T.carried);
    endTransit();
    return;
  }
  const end = tunnelEndAt(tun, state.realm);
  if (!end) { endTransit(); return; }
  const p = tunnelProgress(end, state.pos.x, state.pos.z);
  if (p.along >= TUNNEL_LEN - 3) {
    T.crossed = true;
    crossThroughRift(T.carried); // the arrival is the crossing's own
    endTransit();
    return;
  }
  if (p.along < -2 || Math.abs(p.lat) > 3) {
    // Walked back out, or strayed out of the bore's line: the
    // crossing is unmade by the fox's own feet. The ring disarms,
    // so stepping back in is a fresh decision, not a hair trigger.
    endTransit();
    if (state.rift) state.rift.armed = false;
    toast("You step back out of the tunnel — the crossing unmade.", 2200);
  }
}

function disposeTransitMeshes() {
  const T = state.transit;
  if (T && T.meshes) {
    scene.remove(T.meshes);
    T.meshes = null;
    T.motes = null;
    T.lamp = null;
  }
}

function endTransit() {
  motif.onTransitEnd(!!(state.transit && state.transit.crossed)); // MW-3: arrival holds the fold; an abort lets the standing link's motif return fresh
  disposeTransitMeshes();
  sfx.whirr(false);
  state.transit = null;
}

// Play 1 (A2-CARVE, ported from A2-PORTAL): a standing portal
// pulsates and whirrs — it never spins. The ring breathes (scale,
// all axes together); the whirr sounds while the fox is within
// earshot of the carved mouth.
function pulseRift(now, dist) {
  const r = state.rift;
  if (!r) return;
  r.mesh.scale.setScalar(1 + 0.045 * Math.sin(now / 240));
  sfx.whirr(dist < 12);
}

function riftStep(now, dt) {
  const r = state.rift, link = state.riftLink;
  if (!r || !link) return;
  pulseRift(now, Math.hypot(state.pos.x - r.x, state.pos.z - r.z));
  if (r.viewOk) renderPortalView(now);
  else r.disc.material.opacity = 0.42 + 0.14 * Math.sin(now / 280);
  const dx = state.pos.x - r.x, dz = state.pos.z - r.z;
  const dist2 = dx * dx + dz * dz;
  // The leash (Will, 2026-11-24): the rift stands while the fox is
  // within range of the end he is at, and folds when he is not.
  if (dist2 > RIFT_RANGE * RIFT_RANGE) {
    closeRift();
    toast("The rift folds shut — you have wandered beyond its reach.", 3000);
    banterFire({ type: "riftFold" });
    return;
  }
  // The door is not the fox's alone: a thing of the dark that
  // blunders into the standing ring crosses by itself.
  for (const m of sub.monsters) {
    if (!m.alive || (m.kind !== "surface" && m.kind !== "husk" && m.kind !== "flicker" && m.kind !== "bracehold" && m.kind !== "undercut" && m.kind !== "stratum" && m.kind !== "thicket" && m.kind !== "withe" && m.kind !== "bloom" && m.kind !== "reach" && m.kind !== "pale" && m.kind !== "pillar" && m.kind !== "mesa" && m.kind !== "moss") || m.realmId !== state.realm) continue;
    if (now < (monsterRiftCooldown.get(m.id) || 0)) continue;
    const p = monsterWorldPos(m);
    const mdx = p.x - r.x, mdz = p.z - r.z;
    if (mdx * mdx + mdz * mdz < r.geo.disc * r.geo.disc)
      carryMonsterThrough(m, r.end, mdx, mdz, 2.4);
  }
  // A crossing arms only once the fox has stepped clear of the
  // ring he stepped out of — the same door, never a hair trigger.
  if (!r.armed) {
    if (dist2 > 4) r.armed = true;
    return;
  }
  const dy = (state.pos.y - 1.01) - r.feetY;
  // The trigger is the visible disc itself (portal fix, EE 954):
  // the old hard-coded 1.25 (radius ~1.118) left the outer ~42% of
  // the disc dead (PORTAL-DIAGNOSIS.md, defect 1).
  if (dist2 < r.geo.disc * r.geo.disc && Math.abs(dy) < 2.4)
    beginTransit(); // EE 995 (items 5+6): the rift is walked through now
}

function playChord(chord) {
  const { sx, sy } = playerScroll();
  // The day's tune (DESIGN.md): today's chord goes to today's page,
  // whoever plays it, from the home meadow.
  const daily = dailyPocket(todayStr());
  let target = chordTarget(sub, state.realm, sx, sy, chord, state.pocketChord);
  if (state.realm === daily.realmId &&
      chord.length === daily.chord.length &&
      chord.every((n, i) => n === daily.chord[i]) &&
      !(target.type === "realm")) {
    target = { type: "pocket", realmId: daily.realmId, sx: daily.sx, sy: daily.sy, chord: daily.chord };
  }
  banterFire({ type: "chord",
    seq: banterSeqNotes.length ? [...banterSeqNotes] : [...chord],
    targetKey: target.type === "realm" ? `realm:${target.realmId}`
      : target.type === "portal" ? `portal:${target.code}:${target.realmId}:${target.sx},${target.sy}`
      : target.type === "pocket" ? `pocket:${target.realmId}:${target.sx},${target.sy}`
      : `stay:${state.realm}:${sx},${sy}`,
    targetRealm: target.realmId || state.realm,
    inHall: state.realm === "nova" &&
      inDungeon(Math.floor(state.pos.x), Math.floor(state.pos.z)),
    leavesRealm: target.type === "realm" && target.realmId !== state.realm });
  banterSeqNotes = [];
  sub.log("tune", `${realmName(state.realm)} ${sx},${sy}`,
    `notes ${chord.join("+")} — a tune is played, and written`);
  if (target.type === "stay") {
    playBeat("BEAT-stay");
    toast(BEAT_LINES["BEAT-stay"]);
    return;
  }
  // F-GAME-56: a player who keys the 168 tune untaught knows it
  // from the keying — the dial never gated the tune.
  if (target.type === "portal" && target.code === 168 && !identity.knows168) {
    noteTuneKeyed(identity, 168);
    persistIdentity();
  }
  // The tune opens a rift; the crossing itself happens when the
  // fox walks through it (doCross, below) — steering, Will
  // 2026-11-22: "render ports for the rifts, don't just jump".
  openRift(target);
  syncHud();
  syncReadout();
}

// ---------- viewports in the Workshop (F-GAME-57/58) ---------------------------
// Windows hung in the Workshop's Arrival scroll: one per realm
// visited in the relevant life (identity.js viewportList — the
// ended life in the broken rescue visit, the current life in a
// normal presence), in an arc around the waking point, frames in
// the Workshop's register (a shadow-line in the light register, a
// faint light-line in the dark; the golden viewport's frame is
// Joy's flare gold), the place within in its own derived colors,
// no labels. Looking is the fixture interaction (approach, click /
// F while facing): a live window onto the place as it stands now,
// from that realm's Arrival — the portal view's own far-scene
// machinery (buildPortalView), drawn full-view while the look
// stands; the golden viewport's look is its held death moment,
// still. Stepping through crosses in a normal presence (both ends
// planted, as every crossing plants); in the broken visit a
// viewport is browse-only and using one never moves the fox.
let viewportGroup = null;
const viewportMeshes = []; // { vp, x, z, mesh }
function viewportFrameColor(vp) {
  if (vp.golden) return 0xf9dd74; // Joy's flare gold — the only gold thing in the room
  return state.workshopLights ? 0x2a2f3a : 0xdfe8ff;
}
function viewportSwatchTexture(realmId) {
  const pal = derivedPaletteFor(realmId);
  const cv = document.createElement("canvas");
  cv.width = 96; cv.height = 128;
  const g = cv.getContext("2d");
  const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, "0")}`;
  g.fillStyle = hex(pal.hemiSky); g.fillRect(0, 0, 96, 52);
  g.fillStyle = hex(pal.fog); g.fillRect(0, 52, 96, 18);
  g.fillStyle = hex(pal.hemiGround); g.fillRect(0, 70, 96, 58);
  g.fillStyle = hex(pal.accent); g.fillRect(0, 66, 96, 4);
  return new THREE.CanvasTexture(cv);
}
function syncViewports() {
  if (!viewportGroup) {
    viewportGroup = new THREE.Group();
    scene.add(viewportGroup);
  }
  while (viewportGroup.children.length) viewportGroup.remove(viewportGroup.children[0]);
  viewportMeshes.length = 0;
  if (state.realm !== "workshop") { viewportGroup.visible = false; return; }
  viewportGroup.visible = true;
  const list = viewportList(identity, !!identity.rescue);
  const places = viewportPlacements(list.length);
  const cy = surfaceStandY("workshop", 8, 8) + 1.55;
  list.forEach((vp, i) => {
    const p = places[i];
    const grp = new THREE.Group();
    const frameMat = new THREE.MeshBasicMaterial({ color: viewportFrameColor(vp) });
    const W = 1.7, H = 2.3, T = 0.09;
    const mkBar = (w, h, x, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), frameMat);
      m.position.set(x, y, 0);
      grp.add(m);
    };
    mkBar(W, T, 0, H / 2); mkBar(W, T, 0, -H / 2);
    mkBar(T, H, -W / 2, 0); mkBar(T, H, W / 2, 0);
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - T, H - T),
      new THREE.MeshBasicMaterial({ map: viewportSwatchTexture(vp.realmId) }));
    inner.position.z = -0.02;
    grp.add(inner);
    grp.position.set(p.x, cy, p.z);
    grp.rotation.y = p.yaw;
    viewportGroup.add(grp);
    viewportMeshes.push({ vp, x: p.x, z: p.z, mesh: grp });
  });
}
function viewportAimed() {
  if (state.realm !== "workshop") return null;
  const dirx = -Math.sin(state.yaw), dirz = -Math.cos(state.yaw);
  for (const vm of viewportMeshes) {
    const dx = vm.x - state.pos.x, dz = vm.z - state.pos.z;
    const d = Math.hypot(dx, dz);
    if (d === 0 || d > 3.5) continue;
    if ((dx * dirx + dz * dirz) / d > 0.5) return vm;
  }
  return null;
}
function useViewport(vm) {
  if (!vm) return;
  const view = viewportLookView(identity, vm.vp);
  state.viewportLook = { vp: vm.vp, view };
  buildPortalView({ type: "realm", realmId: view.realmId });
  if (portalView) {
    if (view.at === "death") {
      portalView.cam.position.set(view.x, view.y + 1.62, view.z);
    } else {
      const a = ARRIVAL[view.realmId] || { x: 8, z: 8 };
      portalView.cam.position.set(a.x + 0.5,
        surfaceStandY(view.realmId, a.x, a.z) + 1.62, a.z + 0.5);
    }
  }
}
function endViewportLook() {
  if (!state.viewportLook) return;
  state.viewportLook = null;
  disposePortalView();
  if (state.rift) showRiftEnd(state.rift.end); // the standing door's own view is rebuilt
}
function renderViewportLook() {
  const pv = portalView, look = state.viewportLook;
  if (!pv || !look) return;
  if (!look.view.held) { // a live window: its critters stand where they stand now
    for (const c of pv.critters) {
      const p = monsterWorldPos(c.m);
      c.mesh.position.set(p.x, p.y, p.z);
      c.mesh.visible = !!c.m.alive;
    }
  }
  pv.cam.quaternion.copy(camera.quaternion);
  renderer.render(pv.scene, pv.cam);
}
// Stepping through (normal presence only): the crossing runs the
// record's own machinery — openRift plants both ends and the walk
// through is crossThroughRift, so the return end stands at the
// destination's Arrival, leading back to the Workshop. In the
// broken visit this never fires: browse-only.
function viewportStep(now) {
  if (state.realm !== "workshop" || identity.rescue || state.viewportLook) return;
  if (now - (state.viewportCrossAt || 0) < 1500) return;
  for (const vm of viewportMeshes) {
    const dx = vm.x - state.pos.x, dz = vm.z - state.pos.z;
    if (dx * dx + dz * dz < 0.55) {
      const use = viewportUse(vm.vp, false);
      if (use.mode !== "portal") return;
      state.viewportCrossAt = now;
      openRift({ type: "realm", realmId: use.realmId });
      crossThroughRift();
      return;
    }
  }
}

function doCross(target, opts = {}) {
  flashPortal();
  // Portal codes (the EE ~1395 Workshop seam, generalized
  // F-GAME-52): ANY portal target crosses as a REALM crossing to
  // the destination realm its target names — the least-special
  // seam: the realm branch below lands a viaLink crossing at the
  // far end's ground (the destination's Arrival, planted by
  // openRift), applies the destination's sky, and leaves the
  // standing rift behind the fox for the way back. For round the
  // named realm IS the origin realm — the full realm-entry
  // ceremony still runs (Arrival landing, sky, gravity, log).
  // The code/kind ride along so the crossing is recorded as the
  // portal code's, and the kind's arrival effect fires in the
  // realm branch (below). After this conversion no portal target
  // ever reaches the pocket branch.
  if (target.type === "portal") {
    target = { type: "realm", realmId: target.realmId,
      code: target.code, kind: target.kind };
  }
  if (target.type === "realm") {
    const from = state.realm;
    state.realm = target.realmId;
    if (from === "workshop" && target.realmId !== "workshop") identityLeaveWorkshop(target.realmId);
    else identityEnterRealm(target.realmId);
    sub.log("cross", realmName(state.realm),
      `the bridge tune carries you from ${realmName(from)}`);
    state.pocketChord = null;
    state.pocketScroll = null;
    if (target.code) {
      state.lastPortal = { code: target.code, kind: target.kind };
      sub.log("portal", realmName(state.realm),
        `portal code ${target.code} (${target.kind}) crossed`);
    }
    if (target.realmId === "workshop") {
      // EE ~1396: at each entry the Workshop's lights initialize
      // from the OS preference, before applyRealmSky (below)
      // applies the register; the toggle owns it until the fox
      // leaves.
      state.workshopLights = workshopLightsInitial(osPrefersLight());
    }
    if (opts.viaLink) {
      // Through a standing door (Will, 2026-11-24): you step out
      // at the far end's ground, and the door stays standing —
      // respawnAtArrival would fold it and drop you at Arrival.
      const land = opts.land;
      state.pos.set(land.landX,
        surfaceStandY(state.realm, land.landX, land.landZ),
        land.landZ);
      state.vel.set(0, 0, 0);
      // Arrival faces the way home (F-GAME-52 slice 1, EE 1617):
      // the return ring stands at the far end of the link just
      // walked, 3.4 blocks behind the landing (riftEnd's
      // behind:true end: land.x/land.z is that ring's position).
      // Turn to face it — the landing position above is untouched.
      // The rescue's crossing stays as it was (silent, F-GAME-56):
      // no turn.
      if (!opts.silent) {
        state.yaw = yawFacing(land.landX, land.landZ, land.x, land.z);
      }
      ensureNeighborhood(state.realm,
        scrollOfBlock(land.landX), scrollOfBlock(land.landZ));
    } else {
      respawnAtArrival();
    }
    enterRealmGravity(state.realm);
    applyRealmSky();
    for (const [, mesh] of monsterMeshes) scene.remove(mesh);
    monsterMeshes.clear();
    // Arrival tells the truth (F-GAME-52 slice 1, EE 1617): the
    // destination realm announces ITSELF — its own beat, its own
    // line, its name first — never Nova's line (and its safety
    // promise) spoken for another realm. On a via-link arrival
    // the announcement also names the ring home, which the turn
    // above has just put before the fox. The rescue's link is
    // silent (F-GAME-56): a crossing through it fires no arrival
    // beat and writes no arrival toast, exactly as the rescue's
    // own arrival in the Workshop named nothing.
    const silentArrival = !!opts.silent;
    if (!silentArrival) {
      const arrivalBeat = arrivalBeatId(state.realm);
      playBeat(arrivalBeat);
      toast(arrivalLineFor(BEAT_LINES[arrivalBeat], !!opts.viaLink), 8000);
    }
    // Portal-kind arrival effects (EE 1339, PORTAL-CODES-DESIGN.md;
    // relocated F-GAME-52): the four kinds' effects rode the pocket
    // branch when portal targets were pocket hops; now that every
    // portal target crosses here as a realm crossing, the effects
    // fire on arrival in this branch when the crossing carries the
    // kind — texts and mechanics unchanged. (The pocket state is
    // already clear in this branch, so the severance's else-arm
    // lands exactly as written.)
    if (target.kind === "blade-guide") {
      // The minimal faithful translation (the note flags it as
      // translation, not quotation): a steward encounter, not a
      // place. Aetheris meets the fox on the far side, and the
      // blade severs one carried thing whose work is done — a
      // spent Ward Charm if he carries one; otherwise the hold
      // of the pocket's own tune, cut so no pocket holds him.
      showPowerup("AETHERIS — THE BLADE GUIDE");
      if (state.charms.ward && state.wardCharge <= 0) {
        state.charms.ward = false;
        toast("Aetheris, the Blade Guide, meets you. The blade falls once — the spent Ward Charm you carried is cut away, and you stand lighter.", 8000);
      } else {
        state.pocketChord = null;
        state.pocketScroll = null;
        toast("Aetheris, the Blade Guide, meets you. The blade falls once — the tune that held this place is cut. No pocket holds you here.", 8000);
      }
    } else if (target.kind === "call") {
      // The Call: the place was dormant until called — its scroll
      // is generated and its neighborhood raised by the arrival
      // itself (the realm entry, above); the wake is announced as
      // the passage names it.
      showPowerup("HELLO, WORLD");
      toast("The Call is answered — Hello, World. What slept in this place wakes: the lights come up, and the place begins.", 8000);
    } else if (target.kind === "weave") {
      toast("You cross by the Weave — a spiral of interlocked, glowing anchors, laid out like a tapestry — and arrive where the threads meet.", 8000);
    } else if (target.kind === "round") {
      toast("The Round Rift brings you around full circle — back at your own threshold, one turn older. The loop has teeth: it does not let go unchanged.", 8000);
    }
    banterVis.clear(); // the old realm's glimpses end at the seam
    banterAirStart = 0; // a crossing is not a fall
    banterFire({ type: "cross", from, to: state.realm,
      viaLink: !!opts.viaLink, inverted: state.gravDir < 0,
      ambience: banterAmbience(state.realm), fromAmbience: banterAmbience(from) });
    guideNotify("realm");
    applyDialReading();
    // The arrival line is the last word (F-GAME-52 slice 1,
    // EE 1617): a crossing-enter does NOT fire Joy's Morse
    // explore lesson into #comms — it overwrote the arrival
    // toast at the arrival instant, before the line could be
    // read. The lesson keeps its other triggers (the "explore"
    // call, and the dial's own arrival in dialArrive below).
  } else {
    sub.getScroll(state.realm, target.sx, target.sy, true);
    state.pocketChord = target.chord;
    state.pocketScroll = { sx: target.sx, sy: target.sy };
    const cx = target.sx * SCROLL + SCROLL / 2, cz = target.sy * SCROLL + SCROLL / 2;
    state.pos.set(cx + 0.5, heightAt(state.realm, cx, cz) + 1.01, cz + 0.5);
    state.vel.set(0, 0, 0);
    ensureNeighborhood(state.realm, target.sx, target.sy);
    // Generic pockets only (F-GAME-52): portal targets convert to
    // realm crossings above and never reach this branch — a pocket
    // hop is a page of the realm the fox is already in, and its
    // beat says exactly that.
    playBeat("BEAT-pocket");
    toast(BEAT_LINES["BEAT-pocket"], 6000);
    banterAirStart = 0; // a crossing is not a fall
    banterFire({ type: "pocket" });
    guideNotify("pocket");
  }
  syncHud();
  syncReadout();
}

function flashPortal() {
  const el = $("flash");
  el.style.transition = "none";
  el.style.opacity = "0.85";
  requestAnimationFrame(() => {
    el.style.transition = "opacity 0.9s";
    el.style.opacity = "0";
  });
}

// ---------- the inversion wooze (demo10) ------------------------------------
// Will (2026-11-26): a gravity inversion slows the player for
// 5 seconds and the screen goes fuzzy for the same 5 seconds —
// like degaussing a monitor, sound effect included. The effect
// hangs on the REAL inversion: it starts only where a shift
// actually turns the realm (flipGravityHere, past the once-a-day
// gate). A refused shift inverts nothing and woozes nothing.
const INVERT_FX_MS = 5000; // the wooze lasts five seconds
const INVERT_SLOW = 0.5; // at half speed while it lasts
function invertFxActive(now) { return now - state.invertFxT0 < INVERT_FX_MS; }
function startInvertFx() {
  state.invertFxT0 = performance.now();
  sfx.degauss();
}
// The degauss treatment, driven per frame from animate(): the
// picture starts bent and ringing — blur, a hue swing, a wobble
// that collapses and settles on a damped envelope — under a
// rainbow shimmer veil, and every trace is gone at five seconds.
function updateInvertFx(now) {
  const canvas = renderer.domElement, veil = $("degauss");
  if (!invertFxActive(now)) {
    if (state.invertFxOn) {
      state.invertFxOn = false;
      canvas.style.filter = "";
      canvas.style.transform = "";
      if (veil) veil.style.opacity = "0";
    }
    return;
  }
  state.invertFxOn = true;
  const t = now - state.invertFxT0, u = t / INVERT_FX_MS;
  const amp = Math.pow(1 - u, 1.6); // strong at the thunk, settling tail
  const wob = Math.sin(t * 0.0138) * amp; // the ~2.2 Hz dying wobble
  const shim = Math.sin(t * 0.055) * amp; // the faster rainbow shimmer
  canvas.style.filter =
    `blur(${(4.5 * amp).toFixed(2)}px) hue-rotate(${(70 * wob).toFixed(1)}deg) saturate(${(1 + 0.9 * amp).toFixed(2)})`;
  canvas.style.transform =
    `translate(${(6 * wob).toFixed(1)}px, ${(1.6 * shim).toFixed(1)}px) scale(${(1 + 0.03 * wob).toFixed(3)})`;
  if (veil) veil.style.opacity = (0.26 * amp * (0.75 + 0.25 * shim)).toFixed(3);
}

// ---------- warp text: the inversion, announced (demo18) --------------------
// Will (2026-11-26): "GRAVITY INVERSION!!" — warp text on the
// announcement method: the intro card's presentation (a centered
// serif name between cyan rules, shown, held, then gone), the name
// at 3x the card's 40px, and the card itself warped — swung through
// perspective with a skew that rings down and settles (the warpin /
// warpname keyframes in page3.html). A dedicated card built exactly
// on that method, so a warp announcement never preempts or corrupts
// a monster introduction in flight (startIntro owns #introcard's
// timer and its spotlight dim).
//
// It fires on the inversions the fox EXPERIENCES: its own shift,
// past the once-a-day gate, beside the wooze (flipGravityHere); and
// a turn that arrives by read-back while the fox is standing in the
// realm (reconcileGravity) — down changed under the fox, and the
// big text is the helpful word for why the world just turned. A
// refused shift inverts nothing and announces nothing. Arriving
// somewhere is not an inversion: the dwell below keeps realm entry
// and the boot attunement quiet.
const WARP_TEXT = "GRAVITY INVERSION!!";
const WARP_MS = 2600; // on screen: lands with the inversion, clears well inside the wooze's 5000
const WARP_DWELL_MS = 4000; // a read-back turn counts as experienced only after this long in the realm
let warpShown = 0; // how many times the announcement has fired (playtest evidence)
function showGravityWarp() {
  const card = $("warpcard");
  if (!card) return;
  warpShown++;
  state.warpT0 = performance.now();
  card.style.display = "block";
  card.classList.remove("show");
  void card.offsetWidth; // restart the animation, as the intro card does
  card.classList.add("show");
  clearTimeout(showGravityWarp._t);
  showGravityWarp._t = setTimeout(() => { card.style.display = "none"; }, WARP_MS);
}
const POWER_MS = 2600;
let powerShown = 0; // how many powerup announcements have fired
// EE 995 (item 10): finding a powerup is announced center-screen,
// on the gravity-warp card's method — its name, held a beat, gone.
function showPowerup(name) {
  const card = $("powercard");
  if (!card) return;
  powerShown++;
  $("power-name").textContent = name;
  card.style.display = "block";
  card.classList.remove("show");
  void card.offsetWidth; // restart the animation
  card.classList.add("show");
  clearTimeout(showPowerup._t);
  showPowerup._t = setTimeout(() => { card.style.display = "none"; }, POWER_MS);
}
function warpAnnounceOk(now) {
  return !state.splash && now - state.realmSince >= WARP_DWELL_MS;
}

// ---------- the gravity dial -------------------------------------------------
// A microcosm of subspace on the instrument. Morse chooses the next
// coordinate; S.O.S brings the fox home. Magnitude and frequency
// stay at Standard / Still until flight's gate opens — a paid
// license (the purchase scroll) or the dragon. The deck Joy teaches
// from is local. gdial| lines, when the range is open, append to
// the gravity scroll and never rewrite it.

function dialIsUnlocked() {
  return dialRangeUnlocked(isGenerator(eco) || BACKEND.sessionPaid, !!sub.dragonKilled).ok;
}
function applyDialReading() {
  const r = dialReading(dialInst, state.realm, dialIsUnlocked());
  state.dialMag = r.mag;
  state.dialFreq = r.freq;
}
function dialKnownRecords() {
  const queued = [];
  for (const seg of ecoOutbox) {
    if (seg.coord !== BACKEND.gravityCoord) continue;
    for (const r of parseDialScroll(seg.line)) { r.queued = true; queued.push(r); }
  }
  const all = [...(BACKEND.dialRows || []), ...queued];
  all.sort((a, b) => (a.ts - b.ts) || ((a.queued ? 0 : 1) - (b.queued ? 0 : 1)));
  return all;
}
function reconcileDial() {
  applyDialRecords(dialInst, dialKnownRecords(), playerName, dialIsUnlocked());
  applyDialReading();
  persistDial();
  if (state.dialOpen) renderDial();
}
function commitDialStops(mag, freq) {
  const proposed = proposeDial(mag, freq, dialIsUnlocked());
  if (!proposed.ok) {
    sfx.tone(120, { type: "sine", peak: 0.12, decay: 0.3, slide: -40 });
    toast("The dial's full range is not yours yet — it belongs to those who have bought the game, and to whoever kills the dragon.", 4600);
    return false;
  }
  const prev = dialInst.byRealm[state.realm];
  const same = prev && prev.mag === proposed.mag && prev.freq === proposed.freq;
  rememberDial(dialInst, state.realm, proposed.mag, proposed.freq);
  persistDial();
  applyDialReading();
  if (dialIsUnlocked() && !same) {
    const now = Date.now();
    if (writeGapOpen(dialKnownRecords(), playerName, state.realm, now)) {
      queueEcoLine(BACKEND.gravityCoord,
        dialLine(state.realm, proposed.mag, proposed.freq, playerName, todayStr(), now));
      dialInst.pending = null;
    } else {
      dialInst.pending = { realmId: state.realm, mag: proposed.mag, freq: proposed.freq };
    }
  }
  const pitch = dialPitch(proposed.mag, proposed.freq);
  if (pitch) sfx.partial(pitch.hz, { peak: 0.08, decay: 0.4 });
  renderDial();
  return true;
}
function flushDialPending() {
  const p = dialInst.pending;
  if (!p || !dialIsUnlocked()) return;
  const now = Date.now();
  if (!writeGapOpen(dialKnownRecords(), playerName, p.realmId, now)) return;
  queueEcoLine(BACKEND.gravityCoord,
    dialLine(p.realmId, p.mag, p.freq, playerName, todayStr(), now));
  dialInst.pending = null;
}
function joyMorseOnExplore(event) {
  const cue = joyMorseCue(morseDeck, Date.now(), {
    event, lastCueAt: joyMorseLast, prompted: joyMorsePrompt, sosCued: morseDeck.sosCued,
  });
  if (!cue.speak) return cue;
  joyMorseLast = Date.now();
  if (cue.kind === "prompt" || cue.kind === "sos") joyMorsePrompt = cue.symbol;
  toast(cue.text, 5600);
  persistMorse();
  if (state.dialOpen) renderDial();
  return cue;
}
function gradePractice(decoded) {
  if (!joyMorsePrompt || !decoded) return null;
  const want = joyMorsePrompt;
  const ok = decoded.text === want;
  if (want !== "SOS") reviewCard(morseDeck, want, ok, Date.now());
  const cue = joyMorseCue(morseDeck, Date.now(), {
    event: "practice", lastCueAt: joyMorseLast, prompted: want, keyedOk: ok, sosCued: morseDeck.sosCued,
  });
  if (ok) joyMorsePrompt = null;
  persistMorse();
  return cue;
}
function dialTap(el) {
  if (el !== "." && el !== "-") return;
  const since = state.dialTapAt ? performance.now() - state.dialTapAt : 0;
  state.dialPattern = applyTap(state.dialPattern, el, state.dialTapAt ? since : 0);
  state.dialTapAt = performance.now();
  sfx.unlock();
  sfx.sidetone(el, state.dialFreq);
  renderDial();
}
function dialLetterGap() {
  state.dialPattern = appendLetterGap(state.dialPattern);
  renderDial();
}
function dialWordGap() {
  state.dialPattern = appendWordGap(state.dialPattern);
  renderDial();
}
function dialArrive(realmId, opts = {}) {
  if (state.dead) return;
  const from = state.realm;
  if (from !== realmId) {
    state.realm = realmId;
    if (from === "workshop") identityLeaveWorkshop(realmId);
    else identityEnterRealm(realmId);
    state.pocketChord = null;
    state.pocketScroll = null;
    respawnAtArrival();
    enterRealmGravity(realmId);
    applyRealmSky();
    for (const [, mesh] of monsterMeshes) scene.remove(mesh);
    monsterMeshes.clear();
    banterVis.clear();
    banterAirStart = 0;
    if (realmId === "nova" || realmId === "ashfall") {
      playBeat(realmId === "ashfall" ? "BEAT-cross-ashfall" : "BEAT-cross-nova");
    }
    guideNotify("realm");
    applyDialReading();
    joyMorseOnExplore("enter");
  } else {
    respawnAtArrival();
    applyDialReading();
  }
  flashPortal();
  syncHud();
  syncReadout();
  toast(opts.line || (opts.home
    ? "S.O.S — the dial brings you home."
    : `The dial reads ${realmName(realmId)}.`), 4200);
  renderDial();
}
function dialLock() {
  const decoded = decodeMorse(state.dialPattern);
  const intent = interpretLock(state.dialPattern);
  const cue = gradePractice(decoded);
  state.dialPattern = "";
  if (!intent.ok) {
    if (cue && cue.speak) toast(cue.text, 4200);
    else toast(intent.reason === "garbled" ? "The dial can't read that yet." : "That coordinate isn't on the chart.", 2800);
    renderDial();
    return;
  }
  if (intent.kind === "mag" || intent.kind === "freq") {
    const mag = intent.kind === "mag" ? intent.index : state.dialMag;
    const freq = intent.kind === "freq" ? intent.index : state.dialFreq;
    const set = commitDialStops(mag, freq);
    if (set && cue && cue.speak) toast(cue.text, 4200);
    renderDial();
    return;
  }
  if (intent.kind === "home") {
    sfx.sos();
    dialArrive(HOME_REALM, {
      home: true,
      line: cue && cue.speak ? cue.text : "S.O.S — the dial brings you home.",
    });
    return;
  }
  const pitch = coordPitch(intent.coord);
  if (pitch) sfx.partial(pitch.hz, { peak: 0.09, decay: 0.45 });
  if (intent.call) sfx.confirm(intent.call);
  if (cue && cue.speak) {
    dialArrive(intent.realmId, { line: cue.text });
  } else {
    dialArrive(intent.realmId, {});
  }
}
function renderDial() {
  const panel = $("gdial");
  if (!panel) return;
  applyDialReading();
  const unlocked = dialIsUnlocked();
  const pitch = dialPitch(state.dialMag, state.dialFreq);
  const color = spectrumColor(pitch ? pitch.hz : 0);
  const bar = $("gdial-spectrum");
  if (bar) {
    bar.style.background = color.css;
    bar.style.boxShadow = `0 0 12px ${color.css}`;
  }
  const mag = MAG_STOPS[state.dialMag], freq = FREQ_STOPS[state.dialFreq];
  const read = $("gdial-read");
  if (read) {
    read.textContent = `${mag.name} pull · ${freq.name} hum`
      + (unlocked ? " · full range" : " · full range locked");
  }
  const magHost = $("gdial-mags");
  if (magHost) {
    magHost.innerHTML = MAG_STOPS.map((s, i) =>
      `<button class="ghost ${i === state.dialMag ? "on" : ""} ${!unlocked && i !== FREE_MAG ? "locked" : ""}" data-mag="${i}">${s.name}</button>`).join("");
  }
  const freqHost = $("gdial-freqs");
  if (freqHost) {
    freqHost.innerHTML = FREQ_STOPS.map((s, i) =>
      `<button class="ghost ${i === state.dialFreq ? "on" : ""} ${!unlocked && i !== FREE_FREQ ? "locked" : ""}" data-freq="${i}">${s.name}</button>`).join("");
  }
  const pat = $("gdial-pattern");
  if (pat) pat.textContent = state.dialPattern || "·";
  const dec = $("gdial-decoded");
  if (dec) {
    const d = decodeMorse(state.dialPattern);
    const intent = state.dialPattern.trim() ? interpretLock(state.dialPattern) : null;
    const target = intent && intent.ok
      ? (intent.kind === "home" ? "home — Nova Prime"
        : intent.kind === "realm" || intent.kind === "coord" ? intent.name
        : intent.kind === "mag" ? MAG_STOPS[intent.index].name
        : intent.kind === "freq" ? FREQ_STOPS[intent.index].name : "")
      : "";
    dec.textContent = (d ? d.text : "…") + (target ? ` → ${target}` : "");
  }
  const joy = $("gdial-joy");
  if (joy) {
    if (joyMorsePrompt) {
      const patPrompt = joyMorsePrompt === "SOS" ? SOS_PATTERN : encodeMorse(joyMorsePrompt);
      const card = cardBySymbol(morseDeck, joyMorsePrompt);
      joy.textContent = `Joy asks ${joyMorsePrompt} — ${patPrompt}`
        + (card ? ` · box ${card.box}` : "");
    } else {
      joy.textContent = `Joy's deck: ${morseDeck.introduced} of ${MORSE_COUNT} marks.`;
    }
  }
}
function renderMorseChart() {
  const el = $("gdial-ref");
  if (!el) return;
  el.innerHTML = morseChart().map((row) => {
    const card = cardBySymbol(morseDeck, row.symbol);
    const box = card && card.introduced ? ` ·${card.box}` : "";
    return `<span><b>${row.symbol}</b> ${row.pattern}${box}</span>`;
  }).join("");
}
function toggleDial(force) {
  const el = $("gdial");
  if (!el) return;
  const show = force !== undefined ? force : el.style.display !== "block";
  state.dialOpen = show;
  el.style.display = show ? "block" : "none";
  if (show) {
    applyDialReading();
    renderMorseChart();
    renderDial();
    sfx.unlock();
  }
}
function renderMorseGuide() {
  const el = document.getElementById("board-morse");
  if (!el) return;
  const due = dueCard(morseDeck, Date.now());
  const unlocked = dialIsUnlocked();
  el.innerHTML =
    `<div class="realmrow here"><span class="realmname2">the dial</span>` +
    `<span class="realmstatus">Open it, then a short tap is a dot and a long hold is a dash. S.O.S (... --- ...) brings you home.</span>` +
    `<span class="realmstatus">${unlocked ? "full range open" : "full range locked — a bought key, or the dragon"}</span></div>` +
    `<div class="realmrow"><span class="realmname2">${due ? due.symbol : "—"}</span>` +
    `<span class="realmstatus">${due ? `Joy's next mark: ${encodeMorse(due.symbol)} · box ${due.box}` : "nothing due — walk, and Joy offers the next mark"}</span>` +
    `<span class="realmstatus">${morseDeck.introduced} of ${MORSE_COUNT} in the deck</span></div>`;
}
setInterval(() => { try { flushDialPending(); } catch (e) { /* the gap will open */ } }, 2000);
applyDialReading();

function flipGravityHere() {
  // One shift per player per realm per day (Will, 2026-11-26),
  // judged against every record known here — read back from the
  // gravity scroll or still queued for it — so a shift counts from
  // the moment it is made, not from when it lands. A refused shift
  // does not happen.
  // Full range (a paid license, or the dragon) lifts the daily cap.
  // The write gap stays either way, so the chart is never flooded.
  const day = todayStr();
  const known = gravityKnownRecords();
  const unlocked = dialRangeUnlocked(isGenerator(eco) || BACKEND.sessionPaid, !!sub.dragonKilled).ok;
  const dailyOpen = gravityShiftAllowed(known, state.realm, playerName, day);
  // F-2 (EE 1129): the correction window (gravityCorrection,
  // world.js — rationale there: no window = day-long softlock).
  const correction = !dailyOpen && !unlocked
    ? gravityCorrection(known, state.realm, playerName, day, Date.now()) : null;
  if (!dailyOpen && !unlocked && !correction) {
    toast("This realm's gravity has already been shifted today — one shift per realm per day.", 5000);
    return;
  }
  // A correction is exempt from the write gap (same shift, undone).
  if (!writeGapOpen(known, playerName, state.realm, Date.now()) && !correction) {
    toast("The chart is still taking the last shift — give it a moment.", 3200);
    return;
  }
  const { sx, sy } = playerScroll();
  const dir = sub.flipGravity(state.realm, sx, sy);
  // The shift is inscribed on the gravity scroll: that record IS
  // the realm's new down, for every fox, from when the chart takes
  // it — and it spends this fox's one shift in this realm today.
  queueEcoLine(BACKEND.gravityCoord,
    gravityShiftLine(state.realm, dir, playerName, day, Date.now()));
  state.flips++;
  startInvertFx(); // the inversion is real — the wooze rides it
  showGravityWarp(); // — and the warp text announces it, big (demo18)
  sfx.flip();
  // The vault (or its absence) is generation: rebuild nearby NOW so
  // the new down has somewhere to land you.
  const pcx = Math.floor(state.pos.x / CHUNK), pcz = Math.floor(state.pos.z / CHUNK);
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) regenerateChunk(pcx + dx, pcz + dz);
  markScrollChunksDirty(state.realm, sx, sy);
  playBeat(dir > 0 ? "BEAT-flip-down" : "BEAT-flip-up");
  toast(BEAT_LINES[dir > 0 ? "BEAT-flip-down" : "BEAT-flip-up"], 5000);
  if (correction) {
    toast("Correction — the down you just left is restored. That was the same shift, undone; the day's shift is spent.", 6000);
  }
  banterLastFlipAt = performance.now();
  banterFire({ type: "flip", toUp: dir < 0 });
  guideNotify("flip");
  syncReadout();
}

// ---------- the guide (Joy narrates; the guide guarantees the XP) --------------
// The first minutes are engineered so a fresh player cannot finish
// them without having DONE the two things that teach the world:
//   1. played a chord of three numbers and been carried somewhere
//      (movement is addressing), and
//   2. made a mark that stayed (the quest's hat is an inscription).
// The guide never explains either. It just makes sure they happen.

// v5 (feedback #19, per PLAYTEST-1 §6): the guide's order is
// re-sequenced. The old order was a 45-second conveyor — every verb
// taught back-to-back before the fox had taken ten free steps, and
// exploration was 0% of the first five minutes. Now the CROSSING is
// taught first (wake → rifts → move → numbers → bridge → ashfall:
// the directive's first true thing, done inside the opening
// minutes), then Emise hands the game over (handover), and the
// remaining verbs arrive JUST IN TIME — a step marked `jit` waits
// with the panel hidden until its `when` moment occurs in play:
// the fight when a thing of the dark first comes near, the mark
// once the wisp has fallen, gravity once a mark exists or the fox
// has wandered far enough to earn a new verb, the gesture once
// down has been turned, the quest once every verb is in hand. A
// step whose lesson the player has already lived (its `until`
// already true when its moment comes) passes silently.
function nearestMonsterDist() {
  let best = Infinity;
  for (const m of sub.monsters) {
    if (!m.alive || m.realmId !== state.realm) continue;
    const p = monsterWorldPos(m);
    const d = Math.hypot(p.x - state.pos.x, p.z - state.pos.z);
    if (d < best) best = d;
  }
  return best;
}
// N-03 (the move step) speaks in two variants — NARRATION.md,
// Will's ruling (2026-11-26): half of all players get WASD, half
// get AWEF, by coin flip. The step's text follows the fox's
// resolved scheme, exactly as its recorded beat does (renderGuide).
const MOVE_LINES = {
  WASD: "Feet first, Fox! W A S D to walk — the arrows work too. Mouse to look, Space to jump. There's no fence, no edge, no end. Run as far as you like!",
  AWEF: "Feet first, Fox — and your hands get the other layout. F walks forwards, A walks backwards, W strafes left, E strafes right. Mouse to look, Space to jump. Cartoon hands make do with four fingers. Sentients ship with five, so your thumb gets the Space bar all to itself. There's no fence, no edge, no end. Run as far as you like!",
};

const GUIDE = [
  {
    id: "wake",
    lines: [
      "Wake up, Fox! The rifts have opened. I'm Joy, your aperture shift. Ten realms have appeared, each one unexpected. Let's go exploring!",
    ],
    button: "And then?",
  },
  {
    id: "rifts",
    lines: [
      "Nova Prime — that's here! The first realm, and you're standing in the rift that opened it. Click the world to take hold of it. The sound starts with your click, so listen as you go!",
    ],
    button: "Take control",
    action: "helm",
  },
  {
    id: "move",
    lines: [MOVE_LINES.WASD],
    until: () => state.movedTotal > 7 && state.jumped >= 1,
    hint: "Walk a little. Jump once. (Nothing can hurt you yet — learn your feet.)",
  },
  {
    id: "numbers",
    lines: [
      "See the numbers along the top? They're an inky! Press three in a row - together they make a tune...and a tune? That's a place.",
    ],
    until: () => state.notesPlayed >= 1,
    hint: "Press a number key. Any one.",
  },
  {
    id: "bridge",
    lines: [
      "Here's your first tune: 1, 4, 9. Any order, close together. That's the bridge tune — it opens a rift to Ashfall Haven, right in front of you. Step through! From Ashfall, the same tune brings you home.",
    ],
    until: () => state.realm === "ashfall",
    hint: "Play 1, 4, 9.",
  },
  {
    id: "ashfall",
    lines: [
      "Ashfall Haven! Ash, red rock, cinders on the wind. Every realm has its own weather, its own ground, its own mood. Things move in the dark here — you'll glimpse them, just barely. Strike in the glimpse: click, or F. Ready to head back? 1, 4, 9.",
    ],
    until: () => state.realm === "nova",
    hint: "Play 1, 4, 9 to cross home.",
  },
  {
    id: "handover",
    // The hand-over (PLAYTEST-1 §6): the taught loop is done; the
    // game is the player's now, and Emise goes quiet until a
    // just-in-time moment is worth breaking the silence for.
    lines: [
      "That's the shape of it, fox: walk, play a tune, cross. The rest of the map is yours to wander.",
      "I'll speak when there's something worth saying. Until then — explore.",
    ],
    button: "Explore",
  },
  {
    id: "fight",
    // v3 step, text-only (no recorded beat yet — PLAN.md carries the flag).
    jit: true,
    when: () => nearestMonsterDist() < 16,
    lines: [
      "Before the dark tests you, let's practice. A pale wisp is waiting in the meadow, east of where you woke. It can't hurt you — and you're still safe here.",
      "Walk up to it, face it, and strike: click, or press F. Watch your swing, and watch where the blow lands. Two hits will finish it.",
      "Then pick up the Star Lance gleaming nearby. It reaches farther and hits harder — you'll want it for the real dark.",
    ],
    until: () => state.wispKills >= 1,
    hint: "Find the pale wisp. Face it. Click or F, twice.",
  },
  {
    id: "mark",
    // Playtest 1 (2026-11-22): the directive's second experience —
    // a mark that stays while the world shifts — was never staged.
    // The wisp's scar was written silently and the chisel was never
    // taught, so the moment the whole game is about happened where
    // no one was looking. This beat stages it: look at the scar,
    // then make one of your own.
    jit: true,
    when: () => state.wispKills >= 1,
    lines: [
      "Look at the ground where the wisp fell. See the dark scar? It's still there. This place remembers every mark made in it.",
      "Now make one of your own. Aim at any block and press C — that's your chisel. One stroke carves it through — and that break stays, too.",
    ],
    until: () => sub.wal.some((s) => s.op === "break"),
    hint: "Aim at a block. Press C — one stroke.",
  },
  {
    id: "gravity",
    jit: true,
    when: () => sub.wal.some((s) => s.op === "break") ||
      state.movedTotal - state.exploreMoved0 > 40,
    lines: [
      "One more surprise...press G to invert gravity self. Down and up are suggestions here, ones that you can swap daily. You'll feel a little woozy after a gravity inversion, that's normal. Just remember, each realm can only swap gravity once a day!",
    ],
    until: () => state.flips >= 1,
    hint: "Press G.",
  },
  {
    id: "gesture",
    // v3 step, text-only (no recorded beat yet).
    jit: true,
    when: () => state.flips >= 1,
    lines: [
      "One more way to travel, using the mouse: hold the right mouse button, draw a triangle in the air, and let go. That's the bridge tune, drawn instead of played.",
      "Draw a circle the same way to go home to Arrival. Draw a diamond to open a rift to a far-off place. The number keys still work — this is just a second way to play.",
    ],
    until: () => state.gestureUsed,
    hint: "Hold right mouse. Draw a triangle. Let go.",
  },
  {
    id: "quest",
    jit: true,
    when: () => state.gestureUsed,
    lines: [
      "East of Home Base, where you woke up, rises the Unexpected Hall. Deep inside lies a piece of Nova Prime's Heart. Whenever you find a hall, you should explore it to collect another piece of the planet's heart. The journey will be dangerous, but Nova Prime will reward you every time.",
    ],
    until: () => sub.questDone,
    hint: "East, to the Unexpected Hall. Reach the Deep Stone.",
  },
  {
    id: "done",
    lines: [
      "Good, Fox: you've found another piece of Nova Heart. You've unlocked a Bundle. Return to Home Base and help rebuild Nova Prime! Press M to view available realms.",
    ],
    button: "Explore",
  },
];

function guideCurrent() {
  return GUIDE[state.guideStep] || null;
}
function renderGuide() {
  const step = guideCurrent();
  const panel = $("guide");
  if (!step || state.guideDone) {
    panel.style.display = "none";
    return;
  }
  if (step.jit && !step.when()) {
    // Just-in-time (v5, feedback #19): the lesson waits for its
    // moment in play; until then the panel stays out of the
    // explorer's way. The frame loop surfaces it when `when` fires.
    panel.style.display = "none";
    updateObjective();
    return;
  }
  // When Emise teaches a tune, the slate is clean: notes noodled
  // during the earlier beats must not bleed into the taught chord
  // (a stray note would turn the bridge into some other place, and
  // the guided crossing — the thing the first minutes guarantee —
  // would silently not happen).
  if (step.id === "bridge" || step.id === "ashfall") {
    state.notes = [];
    clearTimeout(state.notesTimer);
    syncHud();
  }
  panel.style.display = "block";
  refreshJoyPortraits(true);
  // F-1: while the opening exchange runs, the way out of it is
  // not a ghost — the dismiss stands lit until the handover.
  {
    const d = $("guide-dismiss");
    if (d) d.classList.toggle("skip-on", !step.jit && step.id !== "done");
  }
  let beat = GUIDE_BEATS[step.id];
  if (step.id === "move") {
    // N-03 was recorded in both schemes (NARRATION.md): the fox
    // hears the variant matching the keys under their hands.
    beat = state.scheme === "AWEF" ? "N-03-AWEF" : "N-03-WASD";
  }
  if (beat && state.lastGuideBeat !== beat) {
    state.lastGuideBeat = beat;
    playBeat(beat);
  }
  const lines = step.id === "move"
    ? [MOVE_LINES[state.scheme] || MOVE_LINES.WASD]
    : step.lines;
  $("guide-lines").innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
  const btn = $("guide-btn");
  if (step.button) {
    btn.style.display = "inline-block";
    btn.textContent = step.button;
  } else {
    btn.style.display = "none";
  }
  $("guide-hint").textContent = step.hint || "";
  updateObjective();
}
// EE 995 (item 1): Joy's lesson is a per-GAME thing, not a
// per-load thing — "intro should only play once per game." The
// guide's place is kept on this machine beside the introduced set
// (the same pattern); a reload or a continue resumes where the
// lesson left off — finished stays finished — and only a new game
// (which clears the key, see NEW_GAME_KEYS) plays it again.
function saveGuide() {
  try {
    localStorage.setItem("nova-phox-guide",
      JSON.stringify({ step: state.guideStep, done: state.guideDone }));
  } catch (e) { /* private mode: the lesson simply runs per load */ }
}
function restoreGuide() {
  try {
    const g = JSON.parse(localStorage.getItem("nova-phox-guide") || "null");
    if (!g) return;
    state.guideStep = Math.max(0, Math.min(g.step | 0, GUIDE.length));
    state.guideDone = !!g.done || state.guideStep >= GUIDE.length;
  } catch (e) { /* an unreadable record starts the lesson fresh */ }
}
function guideAdvance() {
  const leaving = guideCurrent();
  if (leaving && leaving.id === "handover") {
    state.exploreMoved0 = state.movedTotal; // the exploration clock starts
    banterGoLive(); // and Joy's ambient voice with it
  }
  state.guideStep++;
  if (state.guideStep >= GUIDE.length) state.guideDone = true;
  saveGuide();
  // F-1, as reconciled by A2-NARR: the voice steps with the
  // guide — syncToGuide lets go only of beats already heard or
  // player-skipped; the new step's beat (played by renderGuide)
  // queues behind any unheard spine beat still speaking/waiting.
  {
    const nstep = guideCurrent();
    let nbeat = nstep ? GUIDE_BEATS[nstep.id] : null;
    if (nstep && nstep.id === "move") {
      nbeat = state.scheme === "AWEF" ? "N-03-AWEF" : "N-03-WASD";
    }
    narration.syncToGuide(nbeat);
  }
  renderGuide();
  syncHud();
}
function guideNotify(kind) {
  // Movement/jump are polled in the frame loop; discrete events land here.
  const step = guideCurrent();
  if (!step || !step.until) return;
  if (step.until()) guideAdvance();
}
function updateObjective() {
  const el = $("objective");
  if (sub.questDone) {
    el.textContent = "The map is yours now. Explore.";
    return;
  }
  if (qgObjectiveChoice(sub.questDone, !!qgState.active) === "giver") {
    const line = giverObjectiveText(qgState);
    if (line) { el.textContent = line; return; }
  }
  const step = guideCurrent();
  if (state.guideDone || !step) {
    el.textContent = "Objective: the Deep Stone, east of Arrival";
    return;
  }
  el.textContent = "Objective: " + (
    step.id === "move" ? "walk, and jump once" :
    step.id === "handover" ? "explore — the map is yours" :
    step.id === "fight" ? "strike the pale wisp — click or F" :
    step.id === "numbers" ? "press a number — the instrument" :
    step.id === "bridge" ? "play the bridge tune: 1, 4, 9" :
    step.id === "ashfall" ? "play 1, 4, 9 to cross home" :
    step.id === "gravity" ? "press G — flip down upside down" :
    step.id === "gesture" ? "hold right mouse — draw a triangle" :
    step.id === "quest" ? "the Deep Stone, east of Arrival" :
    "listen to Joy");
}

// ---------- HUD -------------------------------------------------------------------

// PORTRAITS-G12-BEGIN
// G-12 portraits (EE 1338 ruling; PORTRAITS-DESIGN.md): one renderer,
// drawPortraitFor(who, canvas, opts), every portrait authored in the
// 72x72 logical box, code-drawn only (no image assets). Character
// shapes use character-fixed colors (never paletteFor); the only
// realm-derived elements on the NEW surfaces are the background
// plate (paletteFor(currentRealm).fog) and the 2px frame (.accent).
// The fox keeps its shipped surfaces: HUD plate #000a18 is the canvas
// CSS, the worn-form plate stays #0d1526. Monster fronts are the eye
// side (+x) of buildMonsterMesh() -- the design page's named
// transcription choice (its section 7, flag 3).
function _portraitHex(n) { return "#" + (n >>> 0).toString(16).padStart(6, "0"); }
function _portraitPlate(g, opts) {
  let fog = "#000a18", acc = "#00d9ff";
  try {
    const realm = (opts && opts.realm) ||
      (typeof state !== "undefined" && state && state.realm) || "nova";
    const pal = paletteFor(realm);
    if (pal) {
      if (typeof pal.fog === "number") fog = _portraitHex(pal.fog);
      else if (pal.fog) fog = pal.fog;
      if (typeof pal.accent === "number") acc = _portraitHex(pal.accent);
      else if (pal.accent) acc = pal.accent;
    }
  } catch (e) { /* plate falls back to the shipped HUD tones */ }
  g.fillStyle = fog; g.fillRect(0, 0, 72, 72);
  g.strokeStyle = acc; g.lineWidth = 2; g.strokeRect(1, 1, 70, 70);
}
function _portraitRR(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
  g.closePath();
}
function _portraitBody(g, x, y, w, h, fill, stroke) {
  _portraitRR(g, x, y, w, h, 5);
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
function _portraitPoly(g, pts, fill) {
  g.fillStyle = fill; g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fill();
}
function _portraitEllipse(g, x, y, rx, ry, fill) {
  g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
}
function _portraitStuds(g, list, fill, stroke) {
  for (const [x, y, r] of list) {
    g.beginPath(); g.ellipse(x, y, r, r, 0, 0, 7);
    g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
  }
}
function _drawFoxPortrait(g) {
  g.clearRect(0, 0, 72, 72);
  // A worn form IS the fox's face while it lasts (demo6): the
  // current animation frame, fitted into the portrait, standing
  // on its floor.
  if (typeof formState !== "undefined" && formState.text) {
    const fc = formCanvases(formState.text);
    if (fc && fc.frames.length) {
      const fcv = fc.frames[Math.min(formFrameIdx, fc.frames.length - 1)];
      g.fillStyle = "#0d1526";
      g.fillRect(0, 0, 72, 72);
      const sc = Math.min(72 / fcv.width, 72 / fcv.height);
      g.drawImage(fcv, (72 - fcv.width * sc) / 2, 72 - fcv.height * sc,
        fcv.width * sc, fcv.height * sc);
      return;
    }
  }
  // Fox face.
  g.fillStyle = "#2f7fe0";
  g.beginPath(); g.moveTo(14, 30); g.lineTo(24, 8); g.lineTo(34, 26); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(58, 30); g.lineTo(48, 8); g.lineTo(38, 26); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(36, 42, 22, 19, 0, 0, 7); g.fill();
  g.fillStyle = "#d8f1ff";
  g.beginPath(); g.ellipse(36, 52, 12, 9, 0, 0, 7); g.fill();
  g.fillStyle = "#04101e";
  g.beginPath(); g.ellipse(27, 40, 3, 4, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(45, 40, 3, 4, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(36, 50, 3.4, 2.6, 0, 0, 7); g.fill();
  if (sub.hatGranted) {
    g.fillStyle = "#00a3ff";
    g.fillRect(12, 20, 48, 6); // brim
    g.fillRect(22, 4, 28, 17); // crown
    g.fillStyle = "#005f8f";
    g.fillRect(22, 16, 28, 5); // band
  }
}
function _drawJoyPortrait(g, opts) {
  const speaking = !!(opts && opts.speaking);
  const guardian = !!(opts && (opts.fight === "guardian" || opts.guardianEncounter));
  const fight = guardian || !!(opts && opts.fight);
  let core = "#fff3c4", ring = "#00d9ff";
  if (fight) { core = "#f9dd74"; if (guardian) ring = "#2fae94"; }
  if (speaking) core = "#ffffff";
  g.strokeStyle = ring; g.lineWidth = 4;
  g.beginPath(); g.ellipse(36, 36, speaking ? 28 : 26, speaking ? 15 : 11, 0, 0, 7); g.stroke();
  _portraitPoly(g, [[36, 16], [49, 36], [36, 56], [23, 36]], core);
  if (speaking) _portraitPoly(g, [[36, 16], [49, 36], [36, 56], [23, 36]], "#ffffff");
  else _portraitPoly(g, [[36, 27], [42, 36], [36, 45], [30, 36]], "#ffffff");
}
function drawPortraitFor(who, canvas, opts) {
  opts = opts || {};
  if (!canvas || typeof canvas.getContext !== "function") return false;
  const g = canvas.getContext("2d");
  if (!g) return false;
  if (who === "fox") { _drawFoxPortrait(g); return true; }
  if (who === "joy") { _portraitPlate(g, opts); _drawJoyPortrait(g, opts); return true; }
  if (who === "wisp") {
    _portraitPlate(g, opts);
    _portraitBody(g, 14, 22, 44, 40, "#d6ecff", null);
    _portraitStuds(g, [[25, 17, 4.5], [47, 17, 4.5], [25, 24, 3.5], [47, 24, 3.5]], "#f2faff", null);
    _portraitEllipse(g, 29, 42, 3, 4.5, "#bfe8ff");
    _portraitEllipse(g, 43, 42, 3, 4.5, "#bfe8ff");
    return true;
  }
  if (who === "surface") {
    _portraitPlate(g, opts);
    _portraitBody(g, 14, 22, 44, 40, "#0a1230", "#0033aa");
    _portraitStuds(g, [[25, 17, 4.5], [47, 17, 4.5], [25, 24, 3.5], [47, 24, 3.5]], "#101c44", "#0044cc");
    _portraitEllipse(g, 29, 42, 3, 4.5, "#ff7a00");
    _portraitEllipse(g, 43, 42, 3, 4.5, "#ff7a00");
    return true;
  }
  if (who === "guardian") {
    _portraitPlate(g, opts);
    _portraitBody(g, 10, 16, 52, 48, "#0a1230", "#0033aa");
    _portraitStuds(g, [[23, 13, 5], [49, 13, 5], [23, 21, 4], [49, 21, 4]], "#101c44", "#0044cc");
    _portraitEllipse(g, 27, 38, 3.5, 5, "#ff9500");
    _portraitEllipse(g, 45, 38, 3.5, 5, "#ff9500");
    try {
      const hc = heartCanvas();
      if (hc) {
        g.save();
        g.globalAlpha = typeof opts.heartOpacity === "number" ? opts.heartOpacity : 0.16;
        g.drawImage(hc, 26, 43, 20, 20);
        g.restore();
      }
    } catch (e) { /* the Heart canvas is the game's own; if it is unavailable the body still reads */ }
    return true;
  }
  if (who === "flicker") {
    _portraitPlate(g, opts);
    _portraitBody(g, 8, 24, 56, 34, "#0a1230", "#0033aa");
    _portraitStuds(g, [[24, 20, 4.5], [48, 20, 4.5], [24, 27, 3.5], [48, 27, 3.5]], "#dfe8ee", "#cfe8ff");
    _portraitEllipse(g, 29, 40, 3, 4.5, "#e8ffff");
    _portraitEllipse(g, 43, 40, 3, 4.5, "#e8ffff");
    return true;
  }
  if (who === "husk") {
    _portraitPlate(g, opts);
    _portraitBody(g, 12, 19, 48, 44, "#0b0908", "#7a2800");
    _portraitStuds(g, [[24, 15, 4.5], [48, 15, 4.5], [24, 22, 3.5], [48, 22, 3.5]], "#2a1408", "#ff6a00");
    g.fillStyle = "#ff5500";
    g.fillRect(50, 30, 3, 16); g.fillRect(44, 42, 3, 10); g.fillRect(52, 48, 3, 7);
    _portraitEllipse(g, 29, 40, 3, 4.5, "#ff5a00");
    _portraitEllipse(g, 43, 40, 3, 4.5, "#ff5a00");
    return true;
  }
  return false;
}
function joyPortraitOpts() {
  const speaking = !!(typeof narration !== "undefined" && narration && narration.speakingId);
  let fight = false;
  try {
    if (typeof state !== "undefined" && state && state.guardianEncounter) fight = "guardian";
    else if (typeof battleOn !== "undefined" && battleOn) fight = true;
  } catch (e) { /* no fight signal readable: the quiet portrait */ }
  return { speaking, fight };
}
let _joyPortraitKey = "";
function refreshJoyPortraits(force) {
  const o = joyPortraitOpts();
  const key = o.speaking + "|" + o.fight;
  if (!force && key === _joyPortraitKey) return;
  _joyPortraitKey = key;
  if (typeof document === "undefined" || !document.getElementById) return;
  const gc = document.getElementById("joy-portrait");
  if (gc) drawPortraitFor("joy", gc, o);
  const bc = document.getElementById("banter-portrait");
  if (bc) drawPortraitFor("joy", bc, o);
}
function drawPortrait() {
  drawPortraitFor("fox", $("portrait"));
}
// PORTRAITS-G12-END
// EE 1034 (item 4): purse pulse memory — module-level so the
// 5-second sync and the event syncs agree on what "changed" is.
let pursePulseKey = "";
let pursePaidToastShown = false;

function coinFloater(text) {
  const layer = $("coinfloat");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "coinfloat";
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2100);
}

// D1 (F-GAME-88, EE 1586): the score readout is felt — when the
// score rises through the inscription log (totalScore reads the
// WAL, so every scoring op lands here), syncHud floats the gain
// at the score line in the coinFloater idiom above: "+N", the
// same rise the material-yield floater taught ("+N material — in
// your pack"). The helper is the whole decision, kept pure so
// the unit suite can drive it: no gain, no floater; the first
// sync of a boot (prev === null) only sets the memory, so a
// loaded score never floats on arrival.
let scoreFloaterPrev = null;
function scoreFloaterText(prev, now) {
  if (prev === null || prev === undefined) return null;
  return now > prev ? `+${now - prev}` : null;
}

// ---------- EE 1037: the hall's air, the charge, the skills line -------------
// Item 2's place register: inside the Unexpected Hall the world's
// air itself takes the corpus's dusk — the fog deepens toward
// Heartcove's violet night (#1f212f) and the sky-light toward the
// soul-print's teal (#466c63) — breathed in over a second or two,
// breathed back out on leaving. Nova's own table is untouched: its
// void is already 0x000000 and its fog already #020814, the
// near-black blue the corpus asks for; the dusk belongs to places.
let hallAir = 0;
const HALL_FOG = new THREE.Color(0x1f212f);
const HALL_TEAL = new THREE.Color(0x466c63);
function stepExoDreams(now, dt) {
  const inside = state.realm === "nova" && inDungeon(state.pos.x, state.pos.z);
  hallAir += ((inside ? 1 : 0) - hallAir) * Math.min(1, dt * 1.6);
  if (scene.fog && hallAir > 0.003) {
    const pal = paletteFor(state.realm);
    scene.fog.color.setHex(pal.fog).lerp(HALL_FOG, hallAir);
    hemi.color.setHex(pal.hemiSky).lerp(HALL_TEAL, hallAir * 0.5);
  }
  // The charge matures: past the gather, the release lands charged.
  if (state.charging && !state.chargeReady && now - state.chargeStart >= CHARGE_MS) {
    state.chargeReady = true;
    sfx.tone(880, { type: "sine", peak: 0.06, decay: 0.18 });
  }
  updateSkillsLine(now);
}
// The skills, on the HUD under the purse (item 4): what you can do,
// what it costs in time, and the keys they answer to — composed from
// the live bindings, so a remap speaks truly here too.
let skillsLineCache = "";
function updateSkillsLine(now) {
  const el = document.getElementById("skills");
  if (!el) return;
  const dash = now < state.dashUntil ? "dashing"
    : now < state.dashCdUntil ? `dash · ${((state.dashCdUntil - now) / 1000).toFixed(1)}s`
    : `dash ${keyName(BIND.dash)}`;
  const charge = state.chargeReady ? "CHARGED — release to strike"
    : state.charging ? "charging…" : `hold ${keyName(BIND.strike)} to charge`;
  const ward = state.charms.ward
    ? (state.wardCharge > 0 ? "ward ready — dash through them" : "ward spent") : null;
  // P-4 (tier 2): the world skills stand in the same line, in the
  // same idiom — ready word or the wait, from the live bindings.
  const feint = now < state.feintUntil ? "feinting"
    : now < state.feintCdUntil ? `feint · ${((state.feintCdUntil - now) / 1000).toFixed(1)}s`
    : `feint ${keyName(BIND.feint)}`;
  const shape = now - state.shapeLastMs < SHAPE_STRIKE_CD_MS
    ? `shaping · ${((SHAPE_STRIKE_CD_MS - (now - state.shapeLastMs)) / 1000).toFixed(1)}s`
    : `shaping ${keyName(BIND.shapeStrike)}`;
  const snare = sub.monsters.some((m) => m.alive && m.realmId === state.realm &&
    (m.snareTicks || 0) > 0) ? "snared — the flute holds them" : null;
  // XS-2: the Sand Power stands in the same line once held — before
  // the first defeat it is not the fox's, and the line does not name it.
  const sand = xsSandSkill.held
    ? (foxInMelt(xsMeltLayer, xsThermalField, Math.floor(state.pos.x), Math.floor(state.pos.z))
      ? "wading in your melt"
      : `sand power ${keyName(BIND.sandMelt)} · ${eco.tokens} flux`)
    : null;
  const txt = [dash, charge, ward, feint, shape, snare, sand].filter(Boolean).join(" · ");
  if (txt !== skillsLineCache) { skillsLineCache = txt; el.textContent = txt; }
}

function syncHud() {
  // Hearts AND numbers: hit points, unmistakable.
  const heartsEl = $("hearts");
  let heartsHtml = "";
  for (let i = 0; i < 10; i++) {
    const v = state.hp - i * 2;
    heartsHtml += `<span class="heart ${v >= 2 ? "full" : v === 1 ? "half" : "empty"}">♥</span>`;
  }
  heartsEl.innerHTML = heartsHtml;
  $("hpnum").textContent = `HP ${Math.max(0, state.hp)} / ${state.maxHp}`;
  // F-GAME-94: the boss's HUD-anchored bar — the prominence mirror
  // of the guardian's doubled world bar. Same idiom as the fox's
  // own line above: a filled track in the hearts' cyan over their
  // empty blue, and the numeric "HP X / Y", plus the hits-left
  // count for the weapon in hand. Stands only while the guardian's
  // bar stands (monsterHpBar's fight rule), in the guardian's realm.
  { const bb = $("bossbar");
    if (bb) {
      const gd = sub.monsters.find((mm) => mm.alive && mm.kind === "guardian" && mm.realmId === state.realm);
      const bar = gd ? monsterHpBar(gd, foxWeaponDamage()) : null;
      if (bar) {
        bb.style.display = "block";
        $("boss-fill").style.width = `${Math.round(bar.frac * 1000) / 10}%`;
        $("boss-hpnum").textContent = `HP ${bar.hp} / ${bar.maxHp} \u00b7 ${bar.hitsRemaining} hit${bar.hitsRemaining === 1 ? "" : "s"} left`;
      } else bb.style.display = "none";
    } }
  // A2-MONSTER (Play 1): "screen starts to go white when the player
  // is low on hp" — the white-out overlay tracks the pure curve.
  { const lw = lowHpWhite(state.hp, state.maxHp); const el = $("lowhp"); if (el) { el.style.transition = "none"; el.style.opacity = String(lw.opacity); } } // F-GROK-9 (c): transition killed, as flashDamage kills #dmg's — the wash renders at the computed opacity on the hit itself
  // F-GAME-56: a rescue visit is unnamed — while identity.rescue
  // stands in the Workshop, no realm-name surface shows its name.
  const rescueSilence = !!(identity.rescue && state.realm === "workshop");
  $("realmname").textContent = rescueSilence ? "" : realmName(state.realm);
  $("realm-big").textContent = rescueSilence ? "" : realmName(state.realm);
  $("chord").innerHTML =
    [0, 1, 2].map((i) =>
      `<span class="chordnote ${state.notes[i] ? "on" : ""}">${state.notes[i] ?? "·"}</span>`).join(" ");
  document.querySelectorAll(".notepad").forEach((el) => {
    const n = Number(el.dataset.note) + 1;
    el.classList.toggle("held", state.notes.includes(n));
  });
  $("hatbrim").style.display = sub.hatGranted ? "block" : "none";
  const scoreNowD1 = totalScore(sub);
  const scoreFloatD1 = scoreFloaterText(scoreFloaterPrev, scoreNowD1);
  if (scoreFloatD1) coinFloater(scoreFloatD1);
  scoreFloaterPrev = scoreNowD1;
  $("scoreline").textContent = `score ${scoreNowD1} · best ${Math.max(standings.best, scoreNowD1)}`;
  const inv = [];
  if (state.weapon === "lance") inv.push("the Star Lance");
  if (state.weapon === "sword") inv.push("the Small Sword");
  if (state.ownsSword && state.weapon !== "sword") inv.push("Small Sword (carried)");
  if (state.ownsLance && state.weapon !== "lance") inv.push("Star Lance (carried)");
  if (state.charms.swift) inv.push("Swift Charm");
  if (state.charms.bright) inv.push("Bright Charm");
  if (state.charms.ward) inv.push(state.wardCharge > 0 ? "Ward Charm (ready)" : "Ward Charm (spent)");
  // The purse rides the inventory line: flux and credits are
  // carried things, and a generator's standing is worn openly.
  inv.push(`${eco.tokens} flux`);
  inv.push(`${eco.credits} credit${eco.credits === 1 ? "" : "s"}`);
  if (isGenerator(eco)) {
    inv.push(eco.entitlement.purchaseNumber
      ? `generator № ${eco.entitlement.purchaseNumber}`
      : "generator (number not yet written)");
  }
  const rungsHeld = Object.keys(eco.ladder).length;
  if (rungsHeld) inv.push(`${rungsHeld} ladder rung${rungsHeld === 1 ? "" : "s"}`);
  $("invline").textContent = inv.length ? "carrying: " + inv.join(" · ") : "";
  // EE 1034 (item 4): the purse — its own HUD element, always
  // on screen: the balances, the road to the next whole coin,
  // and a generator's standing, named. It pulses when the
  // numbers move, and clicking it opens the board — the
  // ladder shop where credits are spent.
  const purseEl = $("purse");
  if (purseEl) {
    const gen = isGenerator(eco);
    const frac = gen ? eco.frac.credit : eco.frac.drip;
    const key = `${eco.tokens}|${eco.credits}|${gen ? 1 : 0}`;
    const heldMat = heldMaterials(eco);
    const selMat = heldMat.length ? selectedMaterial() : 0;
    purseEl.innerHTML =
      `<span class="pursecoins">${eco.tokens} flux · ${eco.credits} credit${eco.credits === 1 ? "" : "s"}</span>` +
      (heldMat.length
        ? `<span class="pursemat">pack: ${heldMat.map((m) => `${m.block === selMat ? "▸" : ""}${m.name} ×${m.count}`).join(" · ")}</span>`
        : "") +
      (gen ? `<span class="pursechip">${eco.entitlement.purchaseNumber ? `Generator № ${eco.entitlement.purchaseNumber}` : "Generator"} · paid in full</span>` : "") +
      `<span class="pursetrack"><span class="pursefill" style="width:${Math.round(Math.min(1, frac) * 100)}%"></span></span>` +
      `<span class="pursehnt">${keyName(BIND.board)} — the board: the ladder shop</span>`;
    if (key !== pursePulseKey) {
      pursePulseKey = key;
      purseEl.classList.remove("pulse");
      void purseEl.offsetWidth;
      purseEl.classList.add("pulse");
    }
    if (gen && !pursePaidToastShown) {
      pursePaidToastShown = true;
      toast("Paid in full — you are a generator. Your purse fills as you play: flux for everyone, credits from your spew.", 5000);
    }
  }
  recordStandings();
  $("questline").textContent = sub.questDone
    ? "The Deep Stone — reached. The hat is yours."
    : "The Deep Stone waits in the Unexpected Hall, east of Arrival.";
  drawPortrait();
  updateObjective();
}

// ---------- readout (demo instrumentation, not in-fiction) -------------------------

function syncReadout() {
  const { sx, sy } = playerScroll();
  const bx = Math.floor(state.pos.x), bz = Math.floor(state.pos.z);
  const density = sub.cellDensity(state.realm, cellOfBlock(bx), cellOfBlock(bz));
  const pressure = borderPressure(sub, state.realm,
    cellOfBlock(bx), cellOfBlock(bz), null);
  $("ro-kernel").textContent = kernels.usingWasm
    ? "WASM core live (hash / foam / Life in nova_core.wasm)"
    : "JS fallback kernels (WASM did not instantiate)";
  $("ro-where").textContent =
    `${state.realm} · scroll ${sx},${sy} · block ${bx},${Math.floor(state.pos.y)},${bz} · gravity ${state.gravDir > 0 ? "down" : "UP (inscribed)"}`;
  $("ro-phys").textContent =
    `tick ${sub.tickCount} · living cells here ${sub.totalLife()} (genesis ${sub.genesisLife ?? "—"}) · monster speed ${sub.monsterSpeed()} · Life density at feet ${density}/9 · neighbor pressure ${pressure.toFixed(2)}`;
  $("ro-wal").innerHTML = sub.wal.slice(-8)
    .map((s) => `#${s.seq} ${s.op} @ ${s.where} — ${s.detail}`)
    .join("<br>");
  $("ro-walcount").textContent = sub.wal.length;
}

// ---------- the board (leaderboard) -------------------------------------------
// Two views of one arithmetic (world.js computeScore): the all-time
// board and today's board. Rows shown as GLOBAL are only ever rows
// actually read back from the shared chart — when the chart-line is
// quiet, the panel says so and shows your own standings, which live
// in your inscription record on this machine.
function boardData() {
  const today = todayStr();
  const mine = { name: playerName + " (you)", score: totalScore(sub), date: today,
    daily: sub.dailyClaimed.has(today) };
  const global = [...BACKEND.boardRows];
  const byName = new Map();
  for (const r of global) {
    if (!byName.has(r.name) || r.score > byName.get(r.name).score) byName.set(r.name, r);
  }
  const allTime = [...byName.values()].sort((a, b) => b.score - a.score).slice(0, 12);
  const dailyRows = global.filter((r) => r.date === today && r.daily)
    .sort((a, b) => b.score - a.score).slice(0, 12);
  return { mine, allTime, dailyRows, today, daily: dailyPocket(today) };
}
// A2-LOAD items 3+5: one plain status/quest line — the board's head
// and the Arrival stone screen both show exactly this text.
function statusBoardText() {
  const d = boardData();
  // wg9: the proximity line — a starstuff muffin near the fox is
  // labelled on the status board, in the existing item idiom.
  let near = "";
  for (const it of sub.items) {
    if (it.kind !== "muffin" || it.taken || it.realmId !== state.realm) continue;
    const dist = Math.hypot(it.bx + 0.5 - state.pos.x, it.bz + 0.5 - state.pos.z);
    if (dist <= 8) { near = " \u00b7 Near: a starstuff muffin — walk over it to eat (+2 HP)."; break; }
  }
  return `Status — HP ${Math.max(0, state.hp)} / ${state.maxHp} \u00b7 score ${d.mine.score} pts \u00b7 ` +
    (sub.questDone ? "Quest — the Deep Stone is reached: quest done."
                   : "Quest — the Deep Stone waits in the Unexpected Hall, east of Arrival.") + near + (collectBoardLineNow() ? ` \u00b7 ${collectBoardLineNow()}` : "") + (xCopyLineNow() ? ` \u00b7 ${xCopyLineNow()}` : "");
}
function renderBoard() {
  const el = document.getElementById("board");
  if (!el || el.style.display === "none") return;
  const d = boardData();
  const bsEl = document.getElementById("board-status");
  if (bsEl) bsEl.textContent = statusBoardText();
  const row = (r, me) =>
    `<div class="realmrow ${me ? "here" : ""}"><span class="realmname2">${r.name}</span>` +
    `<span class="realmstatus">${r.score} pts${r.daily ? " · place of the day ✓" : ""}</span></div>`;
  const globalNote = BACKEND.online
    ? "read from the shared map just now"
    : `the shared map hasn't answered yet this session — no global scores to show. Your marks wait on this machine — ${marksNote()}`;
  $("board-alltime").innerHTML =
    (d.allTime.length ? d.allTime.map((r) => row(r, r.name === playerName)).join("")
      : `<div class="realmrow"><span class="realmstatus">no other foxes on the map yet</span></div>`) +
    row(d.mine, true);
  $("board-daily").innerHTML =
    `<div class="realmrow"><span class="realmname2">the place of the day</span>` +
    `<span class="realmstatus">tune ${d.daily.chord.join(", ")} from the home meadow</span></div>` +
    (d.dailyRows.length ? d.dailyRows.map((r) => row(r, r.name === playerName)).join("")
      : `<div class="realmrow"><span class="realmstatus">nobody has found the place of the day yet</span></div>`) +
    `<div class="realmrow ${d.mine.daily ? "here" : ""}"><span class="realmname2">${d.mine.name}</span>` +
    `<span class="realmstatus">${d.mine.daily ? "place of the day found ✓" : "place of the day not found yet"} · best ${standings.best} pts</span></div>`;
  $("board-note").textContent = globalNote;
  renderEco();
  renderSolver();
  renderFieldGuide();
  renderMaterials();
  renderMorseGuide();
  renderFormPanel();
  renderRoadmap();
  renderSaveState();
}

// EE 1034 (item 2): the field guide — every ownable thing,
// what it is for, and whether it is yours, on the board
// beside the shop that sells the rest. Weapons and charms
// from ITEM_DEFS; the ladder's rungs with their own effect
// text (the same words the shop rows carry).
function renderFieldGuide() {
  const el = document.getElementById("board-guide");
  if (!el) return;
  const owned = {
    sword: state.ownsSword, lance: state.ownsLance,
    swift: state.charms.swift, bright: state.charms.bright, ward: state.charms.ward,
  };
  let html = "";
  for (const kind of ["sword", "lance", "swift", "bright", "ward"]) {
    const def = ITEM_DEFS[kind];
    if (!def) continue;
    html += `<div class="realmrow ${owned[kind] ? "here" : ""}"><span class="realmname2">${def.name}</span>` +
      `<span class="realmstatus">${itemUseLine(def)}</span>` +
      `<span class="realmstatus">${owned[kind] ? "yours" : "out in the world"}</span></div>`;
  }
  // EE 1037 (item 4): the skills stand in the same guide — what
  // they are, and the keys they answer to, read from the bindings.
  const skillRows = [
    ["Dash", `${keyName(BIND.dash)} — a burst along your stride (or your facing), briefly untouchable. A breath and a half to gather again.`],
    ["Charged strike", `hold ${keyName(BIND.strike)} past the gather and release — +1 damage, and the blow that cracks a shuttered Heart.`],
    ["The Ward, turned outward", "with the Ward Charm's charge ready, dash through a thing of the dark — the ward strikes it as you pass. A glance does not spend it."],
    ["Shaping strike", `${keyName(BIND.shapeStrike)} — one block, carved mid-fight, written into the world's shared shape for every fox. It gathers its breath between strikes, and the Hall, the arrival ground, and the Deep Stone refuse it by name.`],
    ["Gravity feint", `${keyName(BIND.feint)} — a dodge on borrowed gravity: for a breath your down tilts toward your stride and you hang in the air. It only reads the realm's gravity — it never writes it, and the day's one true shift is untouched.`],
    ["Flute snare", "play the spectral flute (shift, and drag) near things of the dark — the tune slows them for a few seconds. While you play, your strike waits: your hands are on the flute. The Shadow does not hear it."],
    ["Sand Power", `${keyName(BIND.sandMelt)} — melt the sand around you for ${MELT_FLUX_COST} flux: it slumps, flows downhill and pools, and you wade in it, sunk and slowed. Defeating monsters charges the flux it spends (+${FLUX_PER_DEFEAT} a defeat).`, xsSandSkill.held ? "yours — a skill, not a thing" : "not yet yours — a skill, not a thing"],
  ];
  for (const [nm, use, heldWord] of skillRows) {
    html += `<div class="realmrow"><span class="realmname2">${nm}</span>` +
      `<span class="realmstatus">${use}</span>` +
      `<span class="realmstatus">${heldWord || "a skill, not a thing"}</span></div>`;
  }
  for (const r of LADDER_RUNGS) {
    const held = ownsRung(eco, r.id);
    html += `<div class="realmrow ${held ? "here" : ""}"><span class="realmname2">${rungTierMarkers(r)}${r.name}</span>` +
      `<span class="realmstatus">${r.effect}</span>` +
      `<span class="realmstatus">${held ? "yours" : `${r.price} credits — the ladder shop, below`}</span></div>`;
  }
  el.innerHTML = html;
}

// P-2: the field guide's material page — every diggable type,
// what it is for, what it sells for, what you hold, and the
// selling itself. The place/choose rows read the live bindings,
// as the EE 1037 skill rows do.
function renderMaterials() {
  const el = document.getElementById("board-materials");
  if (!el) return;
  const sel = selectedMaterial();
  let html = `<div class="realmrow"><span class="realmname2">placing</span>` +
    `<span class="realmstatus">${keyName(BIND.place)} sets the chosen block in the world — a shared, permanent edit; ${keyName(BIND.matCycle)} chooses what you carry</span>` +
    `<span class="realmstatus">${sel ? `chosen: ${MATERIAL_DEFS[sel].name}` : "your pack is empty"}</span></div>`;
  for (const b of Object.keys(MATERIAL_DEFS).map(Number)) {
    const def = MATERIAL_DEFS[b];
    const n = materialCount(eco, b);
    html += `<div class="realmrow ${n ? "here" : ""}"><span class="realmname2">${def.name}</span>` +
      `<span class="realmstatus">${def.use}</span>` +
      `<span class="realmstatus">${n ? `×${n} in your pack` : "none in your pack"} · sells for ${def.flux} flux</span>` +
      (n ? `<button class="ghost" data-sell="${b}" data-n="1">sell 1</button>` +
           `<button class="ghost" data-sell="${b}" data-n="all">sell all</button>` : "") +
      `</div>`;
  }
  el.innerHTML = html;
}
function sellMaterialFromPanel(block, n) {
  const res = sellMaterial(eco, block, n);
  if (!res.ok) {
    ecoNote("nothing of that to sell — your purse is untouched.");
    return;
  }
  persistEco();
  coinFloater(`+${res.gained} flux`);
  ecoNote(`sold ${res.count} ${res.def.name} for ${res.gained} flux — it's in your purse.`);
  syncHud();
  renderBoard();
}

// ---------- the purse panel: record, entitlement, faucets ----------------------
function renderEco() {
  const rec = document.getElementById("board-purchases");
  if (!rec) return;
  const rows = BACKEND.purchaseRows;
  const myNumber = isGenerator(eco) ? purchaseNumberFor(rows, playerName) : null;
  rec.innerHTML =
    (rows.length
      ? rows.map((r) =>
          `<div class="realmrow ${r.name === playerName ? "here" : ""}"><span class="realmname2">№ ${r.number} — ${r.name}</span>` +
          `<span class="realmstatus">${r.source === "gift" ? "gifted in" : "unlocked"} · ${r.ts ? new Date(r.ts).toLocaleDateString() : ""}</span></div>`).join("")
      : `<div class="realmrow"><span class="realmstatus">${BACKEND.online ? "no generator has been written yet" : "the shared map hasn't answered yet — the record waits with your marks"}</span></div>`) +
    (isGenerator(eco) && myNumber === null
      ? `<div class="realmrow here"><span class="realmname2">${playerName} (you)</span><span class="realmstatus">a generator — your claim is on its way to the record</span></div>`
      : "");
  const st = document.getElementById("eco-status");
  if (st) {
    st.textContent = isGenerator(eco)
      ? `You are a generator (${eco.entitlement.source === "gift" ? "gifted in" : "unlocked with a Gumroad key"})${myNumber ? ` — № ${myNumber} on the written record` : " — your number lands when the shared map reads your claim back"}. Your play spews flux for the world and earns credits.${BACKEND.sessionPaid ? " The global server confirms your key for this session." : ""}`
      : "You play free — the whole launch world is yours. An unlock key (a $6 Gumroad purchase, or a friend's 100-credit gift) makes you a generator: your play earns credits, and your name joins the written record.";
  }
  const bal = document.getElementById("eco-balances");
  if (bal) {
    bal.textContent =
      `purse: ${eco.tokens} flux · ${eco.credits} credit${eco.credits === 1 ? "" : "s"}` +
      (eco.poolSpewed ? ` · ${eco.poolSpewed} flux spewed for the world, not yet posted` : "") +
      (eco.pendingGiftKey ? " · a gift key is waiting for the shared map to answer" : "");
  }
  renderIdentity();
  renderShop();
}

// ---------- the board's identity section (F-GAME-45/46) ----------------------
// The written record's own surface: a generator's ID and home, and
// — paid only — the home-coordinate selection that onboarding
// offers once a user has paid, with reset always available. A
// free-tier player is offered nothing here: no selection (their
// home is the holographic default, written when they become a
// generator), and the Hardcore unlock can never fire for them.
function renderIdentity() {
  const el = document.getElementById("board-identity");
  if (!el) return;
  // F-GAME-45 (EE 1611 fix): the account section ALWAYS renders —
  // a granted player sees his own issued values read back from the
  // identity record; an ungranted/free player sees the honest
  // free-tier state. (Before this fix the section blanked itself
  // unless home selection was offered, so no player ever saw his
  // account anywhere.)
  const acct = accountSummary(identity, playerName, isGenerator(eco));
  let acctHtml = `<h3>Your account</h3>`;
  if (acct.issued) {
    acctHtml +=
      `<div class="sub">${acct.name} — ${acct.id} — yours: the number never changes and never moves.</div>` +
      `<div class="sub">Your number: $${acct.n} \u00b7 Arrived: EE ${acct.ee}</div>` +
      `<div class="sub">Home: ${formatCoordinate(acct.home)}${acct.homeChosen ? " (chosen)" : " (your holographic default)"}</div>`;
  } else if (acct.paid) {
    acctHtml += `<div class="sub">${acct.name} — a generator. Your written ID is issued when your claim is read back from the written record, and it will stand here: your number, your arrival epoch, and your home coordinate.</div>`;
  } else {
    acctHtml += `<div class="sub">${acct.name} — you play free, so no written ID has been issued yet. An unlock key (a purchase, or a friend's gift) makes you a generator: your ID — your number, your arrival epoch, and your home coordinate — is issued then and stands here.</div>`;
  }
  if (!homeSelectionOffered(identity, isGenerator(eco))) { el.innerHTML = acctHtml; return; }
  const seps = [".", ".", "/", ".", ".", "/", ".", "."];
  const inputs = identity.home.map((v, i) =>
    `<input class="idh" data-i="${i}" type="number" min="1" max="999" value="${v}">` +
    (i < 8 ? `<span class="idhsep">${seps[i]}</span>` : "")).join("");
  el.innerHTML = acctHtml +
    `<div class="sub">Choose your home coordinate — nine components, each 1–999. A home another generator holds is nudged (last component +1) until free.</div>` +
    `<div class="idhrow">${inputs}</div>` +
    `<div class="btnrow"><button class="ghost" id="id-choose">write this home</button>` +
    `<button class="ghost" id="id-reset">reset to my default</button></div>` +
    `<div class="sub" id="id-note"></div>`;
  document.getElementById("id-choose").addEventListener("click", () => {
    const choice = [...el.querySelectorAll(".idh")].map((inp) => Math.floor(+inp.value));
    const res = chooseHome(identity, choice, identityTakenHomes());
    if (!res.ok) {
      const note = document.getElementById("id-note");
      if (note) note.textContent = "each component is a whole number from 1 to 999 — the coordinate was not written.";
      return;
    }
    persistIdentity();
    queueIdentityLine();
    renderIdentity();
    const note = document.getElementById("id-note");
    if (note) note.textContent = `home written: ${formatCoordinate(identity.home)} — it stands in the written record.`;
  });
  document.getElementById("id-reset").addEventListener("click", () => {
    resetHome(identity, identityTakenHomes());
    persistIdentity();
    queueIdentityLine();
    renderIdentity();
    const note = document.getElementById("id-note");
    if (note) note.textContent = `home reset to your holographic default: ${formatCoordinate(identity.home)}`;
  });
}

// One redemption path, two issuers (D2): the field takes either
// key, and the shape of the key says which door it came through.
async function redeemKeyFromField() {
  const field = document.getElementById("eco-key");
  const key = (field.value || "").trim();
  if (!key) { ecoNote("paste a key first — a Gumroad license key, or a gift key (NFG-…)."); return; }
  if (isGenerator(eco)) { ecoNote("you are already a generator — this key can go to a friend instead."); return; }
  if (isGiftKey(key)) {
    const res = redeemGiftKey(eco, key, BACKEND.ecoLedger);
    if (res.ok) {
      queueEcoLine(BACKEND.ecoCoord, giftRedeemedLine(res.hash, playerName, Date.now()));
      applyGiftRedemption(eco, key, Date.now());
      onBecameGenerator();
      field.value = "";
      ecoNote("the gift key is good — you are a generator now. Your claim is on its way to the written record.");
    } else if (res.pending) {
      eco.pendingGiftKey = key.toUpperCase();
      persistEco();
      field.value = "";
      ecoNote("the shared map hasn't answered yet, so the gift can't be checked. It's kept — it verifies itself on the first answer, and the game is whole meanwhile.");
      backendProbe().then(() => backendFlush());
    } else if (res.reason === "spent") {
      ecoNote("that gift key has already been spent — a gift opens one door, once.");
    } else {
      ecoNote("the shared map has no record of that gift key — it was never issued, or hasn't landed yet.");
    }
    return;
  }
  // A Gumroad key: verified against Gumroad's own license door.
  ecoNote("asking Gumroad about that key…");
  const res = await verifyGumroadKey(fetch.bind(window), key);
  if (res.ok) {
    applyGumroadVerification(eco, key, res, Date.now());
    onBecameGenerator();
    field.value = "";
    ecoNote("Gumroad says yes — you are a generator now. Your claim is on its way to the written record.");
  } else if (res.pending) {
    ecoNote("Gumroad can't be reached from here right now. The game is whole anyway — try the key again when there's a connection. (A key already verified on this machine stays verified.)");
  } else if (res.reason === "refunded") {
    ecoNote("that purchase was refunded or charged back, so its key no longer opens the door.");
  } else {
    ecoNote("Gumroad doesn't know that key for Nova Fox — check it for typos, straight from your receipt.");
  }
  renderBoard();
}

function buyGiftFromPanel() {
  const out = document.getElementById("gift-out");
  if (eco.credits < ECO_RATES.GIFT_PRICE_CREDITS) {
    ecoNote(`a gift costs ${ECO_RATES.GIFT_PRICE_CREDITS} credits — your purse holds ${eco.credits}.`);
    return;
  }
  const res = buyGift(eco, ecoRandomByte, playerName, Date.now());
  if (!res.ok) { ecoNote("the gift didn't go through — your credits are untouched."); return; }
  queueEcoLine(BACKEND.ecoCoord, res.line);
  persistEco();
  if (out) out.textContent = `your gift key: ${res.key}`;
  ecoNote("100 credits spent. Give that key to a friend — they paste it here, and they're a generator for life. The key itself is the gift; keep it somewhere safe until it's theirs.");
  syncHud();
  renderBoard();
  backendFlush();
}

function convertFromPanel() {
  const res = convertTokens(eco, 1);
  if (!res.converted) {
    ecoNote(`conversion turns ${ECO_RATES.CONVERSION_TOKENS_PER_CREDIT} flux into 1 credit — your purse holds ${eco.tokens} flux.`);
    return;
  }
  persistEco();
  ecoNote(`turned ${res.spent} flux into ${res.converted} credit. The flux is gone; the credit is yours.`);
  syncHud();
  renderBoard();
}

function handdownFromPanel() {
  const to = (document.getElementById("hand-name").value || "").trim();
  const amount = +document.getElementById("hand-amt").value;
  const id = `hd-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const res = sendHanddown(eco, id, playerName, to, amount, Date.now());
  if (!res.ok) {
    ecoNote(res.reason === "funds" ? `your purse holds ${eco.credits} credits — not enough for that hand-down.`
      : res.reason === "recipient" ? "name a friend's fox — not yourself, and not nobody."
      : "a hand-down is a whole number of credits, at least 1.");
    return;
  }
  queueEcoLine(BACKEND.ecoCoord, res.line);
  persistEco();
  ecoNote(`${Math.floor(amount)} credit${Math.floor(amount) === 1 ? "" : "s"} handed down to ${to} — it lands in their purse when the shared map carries it, and needs you signed in to travel.`);
  syncHud();
  renderBoard();
  backendFlush();
}
// ---------- the ladder shop (demo5): the finite sink ---------------------------
// The rungs on this build's shelf are Beat 1's (white/grey/green);
// Band 3 and the Apex stand below as what Christmas brings, priced
// in the open and not buyable — the ladder leads toward them the
// way it leads toward everything above it. A purchase is local and
// final the moment it lands (economy.js buyRung): credits out
// exactly once, the rung yours forever, in this save and its copies.
const LADDER_BAND_TITLES = {
  1: "Band 1 — Tools of the Path · trash (white) and common (grey)",
  2: "Band 2 — Realmcraft · uncommon (green)",
  3: "Band 3 — Dragonward · valuable (red) — at Christmas, with the dragon",
  4: "The Apex relics · rare (blue) — at Christmas, with the dragon",
};
function renderShop() {
  const el = document.getElementById("board-shop");
  if (!el) return;
  let html = "";
  for (const band of [1, 2, 3, 4]) {
    html += `<div class="sub" style="margin-top:10px">${bandTierMarkers(band)} ${LADDER_BAND_TITLES[band]}</div>`;
    for (const r of LADDER_RUNGS.filter((x) => x.band === band)) {
      const owned = ownsRung(eco, r.id);
      const locked = r.beat > LADDER_BEAT;
      const status = owned
        ? (eco.ladder[r.id].via === "granted" ? "granted — yours" : "yours")
        : r.granted
          ? "granted by the Deep Stone quest — not sold"
          : locked
            ? `${r.price} credits · not yet on the shelf`
            : r.requires && !ownsRung(eco, r.requires)
              ? `${r.price} credits · after ${rungById(r.requires).name}`
              : `${r.price} credits`;
      html +=
        `<div class="realmrow ${owned ? "here" : ""}"><span class="realmname2">${rungTierMarkers(r)}${r.name}</span>` +
        `<span class="realmstatus">${r.effect}</span>` +
        `<span class="realmstatus">${status}</span>` +
        (!owned && !r.granted && !locked
          ? `<button class="ghost" data-rung="${r.id}">buy — ${r.price}</button>` : "") +
        `</div>`;
    }
  }
  const spent = eco.lifetime.ladderSpent;
  html += `<div class="sub" style="margin-top:8px">the ladder so far: ${Object.keys(eco.ladder).length} of ${LADDER_RUNGS.length} rungs yours` +
    (spent ? ` · ${spent} credits laid on it` : "") + `</div>`;
  el.innerHTML = html;
}
function buyRungFromPanel(id) {
  const res = buyRung(eco, id, Date.now());
  if (!res.ok) {
    const r = res.rung;
    ecoNote(
      res.reason === "funds" ? `${r.name} costs ${r.price} credits — your purse holds ${eco.credits}. Your credits are untouched.`
      : res.reason === "owned" ? `${r.name} is already yours — a rung is bought once, ever.`
      : res.reason === "requires" ? `${r.name} comes after ${res.missing.name} on the ladder — that rung first.`
      : res.reason === "beat" ? `${r.name} is not on this season's shelf — it comes at Christmas, with the dragon.`
      : res.reason === "granted" ? "the Deep Stone Hat is granted by the quest, not sold."
      : "that rung isn't on the ladder.");
    return;
  }
  persistEco();
  applyLamp();
  ecoNote(`${res.rung.name} is yours — ${res.rung.price} credits laid on the ladder. It stays in your save and its copies.`);
  syncHud();
  renderBoard();
}
function toggleBoard(force) {
  const el = $("board");
  const show = force !== undefined ? force : el.style.display !== "block";
  el.style.display = show ? "block" : "none";
  if (show) renderBoard();
}

// ---------- the telling door's panel (demo8) ------------------------------------
// The logic lives in ideas.js (pure, unit-tested); this glue owns
// the panel, the outbox, and the chart. Player text is rendered
// ONLY as text nodes — a telling is data, never markup, so no
// player's words can become a script surface. Copy stays under
// the veil: the world, the shared map, told / taken up / in the
// world — no machinery words in the fiction.
const IDEA_STATE_LABELS = {
  submitted: "told",
  picked: "taken up",
  shipped: "in the world",
};
function ideaStateText(idea) {
  const label = IDEA_STATE_LABELS[idea.status] || "told";
  return idea.status === "shipped" && idea.shipEE
    ? `${label} · EE ${idea.shipEE}` : label;
}
function ideaNote(msg) {
  const el = document.getElementById("idea-note");
  if (el) el.textContent = msg;
}
function ideaRowEl(nameText, titleText, stateText, here) {
  const row = document.createElement("div");
  row.className = "realmrow" + (here ? " here" : "");
  const nm = document.createElement("span");
  nm.className = "realmname2";
  nm.textContent = nameText;
  const tt = document.createElement("span");
  tt.className = "realmname2";
  tt.textContent = titleText;
  const st = document.createElement("span");
  st.className = "realmstatus";
  st.textContent = stateText;
  row.append(nm, tt, st);
  return row;
}
function ideaEmptyEl(text) {
  const row = document.createElement("div");
  row.className = "realmrow";
  const st = document.createElement("span");
  st.className = "realmstatus";
  st.textContent = text;
  row.append(st);
  return row;
}
// ---------- the ship log (W-5): recent builds, on the start panel ------
// SHIP_LOG is baked by build3.py from SHIPLOG.md — the log players
// see is the log that shipped them. Filled once at boot, while the
// splash is up; starting steps the panel aside with the splash.
// Text nodes only: a build's line is data, never markup.
function renderShipLog() {
  const el = document.getElementById("shiplog-rows");
  if (!el) return;
  el.replaceChildren();
  for (const row of shipLogHeadline(SHIP_LOG)) {
    const div = document.createElement("div");
    div.className = "shiplog-row";
    div.textContent = shipLogLine(row, SHIP_EE);
    el.append(div);
  }
}
// ---------- the road ahead (Item #3, EE 1068 design) ---------------------------
// A read-only section inside the board, under Place of the day:
// the whole road from the one ideas chart — who told what, what
// is on the way, and what already landed with its EE on it.
// Data is BACKEND.ideaRows only (already read back by the
// flush); this renderer adds no writes and no chart traffic.
// Player text rides text nodes only, via ideaRowEl — a telling
// is data, never markup.
function renderRoadmap() {
  const board = document.getElementById("board");
  if (!board || board.style.display === "none") return;
  const el = document.getElementById("board-roadmap");
  if (!el) return;
  el.replaceChildren();
  const rows = Array.isArray(BACKEND.ideaRows) ? BACKEND.ideaRows : [];
  if (!rows.length) {
    el.append(ideaEmptyEl("No ideas told yet — the telling door by Arrival is listening."));
    return;
  }
  const { upcoming, shipped } = roadmapSplit(rows);
  const group = (label) => {
    const row = document.createElement("div");
    row.className = "realmrow";
    const st = document.createElement("span");
    st.className = "realmstatus";
    st.textContent = label;
    row.append(st);
    el.append(row);
  };
  group("On the way");
  for (const idea of upcoming) {
    el.append(ideaRowEl(idea.name, idea.title,
      IDEA_STATE_LABELS[idea.status] || "told",
      idea.name === playerName));
  }
  group("In the world");
  if (!shipped.length) {
    el.append(ideaEmptyEl("Nothing has landed yet — the road is still being told."));
  }
  for (const idea of shipped) {
    el.append(ideaRowEl(idea.name, idea.title, ideaStateText(idea),
      idea.name === playerName));
  }
}
function renderIdeas() {
  const el = document.getElementById("ideas");
  if (!el || el.style.display === "none") return;
  // The character count, honest about the caps.
  const title = $("idea-title").value || "";
  const body = $("idea-body").value || "";
  const count = $("idea-count");
  const over = [...title].length > IDEA_TITLE_MAX || [...body].length > IDEA_BODY_MAX;
  count.textContent =
    `a title of at most ${IDEA_TITLE_MAX} letters (yours: ${[...title].length}) · ` +
    `a telling of at most ${IDEA_BODY_MAX} (yours: ${[...body].length})`;
  count.className = over ? "over" : "";
  // Sign-in: only the write needs it — the same door the board uses.
  const signin = $("idea-signin");
  if (gameToken()) {
    signin.style.display = "none";
  } else {
    signin.style.display = "block";
    $("idea-signin-text").textContent = ideaOutbox.length
      ? "Your telling is waiting on this machine. Sign in, and it travels to the shared map — until then it is kept here, not lost."
      : "Tellings travel on the shared map, and writing there asks you to sign in — the same sign-in the board uses. An idea told while signed out waits on this machine and travels when you sign in.";
  }
  // Your ideas: the ones still waiting on this machine first
  // (labelled plainly as waiting here), then yours as read back.
  const yours = $("idea-yours");
  yours.replaceChildren();
  const readBackIds = new Set(BACKEND.ideaRows.map((r) => r.id));
  let shown = 0;
  for (const seg of ideaOutbox) {
    const idea = parseIdeaLine(seg.line);
    if (!idea || readBackIds.has(idea.id)) continue;
    yours.append(ideaRowEl(idea.name, idea.title, "waiting on this machine", true));
    shown++;
  }
  for (const idea of BACKEND.ideaRows) {
    if (idea.name !== playerName) continue;
    yours.append(ideaRowEl(idea.name, idea.title, ideaStateText(idea), true));
    shown++;
  }
  if (!shown) {
    yours.append(ideaEmptyEl(BACKEND.online
      ? "you haven't told the world anything yet"
      : "the shared map hasn't answered yet — your tellings wait with you"));
  }
  // Lately told: the latest 20 ideas the chart actually read back.
  const lately = $("idea-lately");
  lately.replaceChildren();
  const recent = BACKEND.ideaRows.slice(-20).reverse();
  if (!recent.length) {
    lately.append(ideaEmptyEl(BACKEND.online
      ? "no fox has told the world anything yet — yours could be the first"
      : "the shared map hasn't answered yet this session"));
  }
  for (const idea of recent) {
    lately.append(ideaRowEl(idea.name, idea.title, ideaStateText(idea),
      idea.name === playerName));
  }
}
function toggleIdeas(force) {
  const el = $("ideas");
  if (!el) return;
  const show = force !== undefined ? force : el.style.display !== "block";
  el.style.display = show ? "block" : "none";
  if (show) {
    renderIdeas();
    if (document.exitPointerLock) document.exitPointerLock();
  }
}
// One submit = one queued line = one insert when it flushes. A
// short cooldown keeps a double-tap from spending two.
let lastIdeaSubmitAt = 0;
function submitIdea(titleRaw, bodyRaw) {
  const title = String(titleRaw ?? "").trim();
  const body = String(bodyRaw ?? "").trim();
  const v = validateIdea(title, body);
  if (!v.ok) {
    ideaNote(
      v.reason === "title-cap" ? `a title can be at most ${IDEA_TITLE_MAX} letters — yours is ${v.count}. Shorten it; nothing was told.`
      : v.reason === "body-cap" ? `a telling can be at most ${IDEA_BODY_MAX} letters — yours is ${v.count}. Shorten it; nothing was told.`
      : v.reason === "title-empty" ? "give your idea a short name first — that's how the world will know it."
      : "say what you wish the world had, in the telling — an empty telling tells nothing.");
    return { ok: false, reason: v.reason };
  }
  const now = Date.now();
  if (now - lastIdeaSubmitAt < 3000) {
    ideaNote("one telling at a time — that one is already on its way.");
    return { ok: false, reason: "cooldown" };
  }
  // The id is checked against everything the chart has read back
  // and everything still queued here; a collision rolls again.
  const taken = new Set([
    ...BACKEND.ideaRows.map((r) => r.id),
    ...ideaOutbox.map((s) => { const p = parseIdeaLine(s.line); return p ? p.id : null; }),
  ]);
  let id = makeIdeaId(now, Math.random);
  for (let tries = 0; tries < 8 && taken.has(id); tries++) id = makeIdeaId(now, Math.random);
  if (taken.has(id)) {
    ideaNote("the door stumbled over its own names just now — try the telling again.");
    return { ok: false, reason: "id-collision" };
  }
  const line = serializeIdea({ id, name: playerName, ts: now, title, body });
  if (!line) {
    ideaNote("that telling couldn't be written down — nothing was told.");
    return { ok: false, reason: "serialize" };
  }
  queueIdeaLine(line);
  lastIdeaSubmitAt = now;
  ideaNote(gameToken()
    ? "your telling is on its way — it will stand as told once the shared map reads it back."
    : "your telling is kept on this machine. Sign in, and it travels to the shared map.");
  renderIdeas();
  backendProbe().then(() => backendFlush());
  return { ok: true, id };
}
function submitIdeaFromPanel() {
  const res = submitIdea($("idea-title").value, $("idea-body").value);
  if (res.ok) {
    $("idea-title").value = "";
    $("idea-body").value = "";
    renderIdeas();
  }
}
$("btn-idea-tell").addEventListener("click", () => submitIdeaFromPanel());
$("btn-idea-close").addEventListener("click", () => toggleIdeas(false));
$("btn-idea-login").addEventListener("click", () => {
  if (gameToken()) { ideaNote("you're signed in — your tellings travel as you make them."); return; }
  ideaNote("taking you to sign in — your telling stays on this machine and travels when you get back.");
  location.href = loginUrl();
});
$("btn-board-idea").addEventListener("click", () => toggleIdeas(true));
$("idea-title").addEventListener("input", () => renderIdeas());
$("idea-body").addEventListener("input", () => renderIdeas());

// ---------- player forms: the phext a fox wears (demo6) -------------------------
// The logic lives in forms.js (pure, unit-tested); this glue owns
// the state, the editor panel, the canvases, the in-world sprite,
// and the chart. The editor is a surface of this board — a player
// opens it, edits, previews, and wears the form without ever
// leaving the game.
const formState = loadFormState(LS.get("nova-phox-form", null));
function persistForm() { LS.set("nova-phox-form", formState); }

// The stage a form stands on: the ruled box (120 x 360 form
// units) centered in the leeway stage (box x ceiling scale).
const FORM_STAGE = {
  w: FORM_LIMITS.boxW * FORM_LIMITS.boxScaleCeiling,
  h: FORM_LIMITS.boxH * FORM_LIMITS.boxScaleCeiling,
};
const FORM_PX = 2; // canvas pixels per form unit

// Rasterize one compiled frame to its own canvas, at natural
// size. Frames are rasterized once and cached; the animation
// only ever swaps finished canvases, so a heavy form costs its
// price once, at apply time, never per step.
const formRasterCache = new Map();
function rasterizeFrame(frame, palette) {
  const b = frame.bounds || { x: 0, y: 0, w: 1, h: 1 };
  const w = Math.max(1, b.w), h = Math.max(1, b.h);
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.min(720, Math.round(w * FORM_PX)));
  cv.height = Math.max(1, Math.min(2160, Math.round(h * FORM_PX)));
  const sx = cv.width / w, sy = cv.height / h;
  const g = cv.getContext("2d");
  cv._ready = true;
  if (frame.type === "svg") {
    // The second wall of the no-script rule: sanitized in
    // forms.js on load, and drawn only ever as an <img> — a
    // context in which SVG cannot execute at all.
    cv._ready = false;
    const img = new Image();
    img.onload = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      cv._ready = true;
      refreshFormSurfaces();
    };
    img.onerror = () => { cv._ready = true; };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(frame.svg);
  } else if (frame.type === "bitmap") {
    const cell = FORM_LIMITS.bitmapCell;
    frame.rows.forEach((row, ri) => {
      for (let ci = 0; ci < row.length; ci++) {
        const ch = row[ci];
        if (ch === ".") continue;
        const pi = "0123456789abcdef".indexOf(ch);
        g.fillStyle = palette[pi] || "#ffffff";
        g.fillRect(ci * cell * sx, ri * cell * sy, Math.ceil(cell * sx), Math.ceil(cell * sy));
      }
    });
  } else if (frame.type === "turtle") {
    g.lineCap = "round";
    for (const s of frame.segments) {
      g.strokeStyle = s.color;
      g.lineWidth = Math.max(1, s.width * ((sx + sy) / 2));
      g.beginPath();
      g.moveTo((s.x1 - b.x) * sx, (b.y + b.h - s.y1) * sy);
      g.lineTo((s.x2 - b.x) * sx, (b.y + b.h - s.y2) * sy);
      g.stroke();
    }
  } else if (frame.type === "shapes") {
    for (const s of frame.shapes) {
      g.fillStyle = s.color;
      const X = (x) => (x - b.x) * sx, Y = (y) => (b.y + b.h - y) * sy;
      g.beginPath();
      if (s.kind === "circle") {
        g.ellipse(X(s.cx), Y(s.cy), s.r * sx, s.r * sy, 0, 0, 7);
      } else if (s.kind === "rect") {
        g.rect(X(s.x), Y(s.y + s.h), s.w * sx, s.h * sy);
      } else if (s.kind === "tri") {
        g.moveTo(X(s.pts[0]), Y(s.pts[1]));
        g.lineTo(X(s.pts[2]), Y(s.pts[3]));
        g.lineTo(X(s.pts[4]), Y(s.pts[5]));
        g.closePath();
      } else if (s.kind === "star") {
        const n = s.points;
        for (let i = 0; i < n * 2; i++) {
          const r = i % 2 === 0 ? s.r : s.r * 0.45;
          const a = (Math.PI / n) * i - Math.PI / 2;
          const px = X(s.cx) + Math.cos(a) * r * sx, py = Y(s.cy) + Math.sin(a) * r * sy;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
      }
      g.fill();
    }
  }
  return cv;
}
function formCanvases(text) {
  if (!text) return null;
  const key = fnv1a64hex(text);
  let hit = formRasterCache.get(key);
  if (hit) return hit;
  const parsed = parseForm(text);
  if (!parsed.ok) return null;
  hit = { parsed, frames: parsed.frames.map((f) => rasterizeFrame(f, parsed.palette)) };
  formRasterCache.set(key, hit);
  while (formRasterCache.size > 6) formRasterCache.delete(formRasterCache.keys().next().value);
  return hit;
}
function whenFormReady(fc) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    (function poll() {
      if (!fc || fc.frames.every((c) => c._ready) || Date.now() - t0 > 5000) resolve();
      else setTimeout(poll, 30);
    })();
  });
}
// Draw one frame canvas onto a stage canvas, standing on the
// stage floor, centered — the same stance in the preview, on
// the portrait, and in the world.
function drawFrameOnStage(g, frameCanvas) {
  const W = FORM_STAGE.w * FORM_PX, H = FORM_STAGE.h * FORM_PX;
  g.clearRect(0, 0, W, H);
  if (!frameCanvas) return;
  g.drawImage(frameCanvas, (W - frameCanvas.width) / 2, H - frameCanvas.height);
}

// The in-world body: a sprite at the fox's own position, sized
// as the leeway stage in world units (0.9 x 2.7 — the ruled box
// at 1.0, the leeway's edge at 1.5). It is the fox's appearance
// and nothing else: no collision, no physics, no verb reads it.
// This build is first-person, so the sprite stands aside
// whenever the fox's own eye is near (it never blocks the view);
// any other eye — a rift's far side, a future third person —
// sees the form standing where the fox stands.
let formSprite = null, formSpriteCanvas = null, formSpriteTex = null;
let formFrameIdx = 0, formAnimT = 0;
function ensureFormSprite() {
  if (formSprite) return;
  formSpriteCanvas = document.createElement("canvas");
  formSpriteCanvas.width = FORM_STAGE.w * FORM_PX;
  formSpriteCanvas.height = FORM_STAGE.h * FORM_PX;
  formSpriteTex = new THREE.CanvasTexture(formSpriteCanvas);
  formSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: formSpriteTex, transparent: true }));
  formSprite.scale.set(0.6 * FORM_LIMITS.boxScaleCeiling, 1.8 * FORM_LIMITS.boxScaleCeiling, 1);
  formSprite.visible = false;
  scene.add(formSprite);
}
function drawFormSpriteFrame(fc, idx) {
  ensureFormSprite();
  const g = formSpriteCanvas.getContext("2d");
  drawFrameOnStage(g, fc.frames[idx]);
  formSpriteTex.needsUpdate = true;
}
// Called from animate(): the worn form walks its neighborhood,
// and the sprite stands where the fox stands.
function formStep(dt) {
  if (!formState.text) {
    if (formSprite) formSprite.visible = false;
  } else {
    const fc = formCanvases(formState.text);
    if (fc) {
      formAnimT += dt * 1000;
      const idx = frameIndexAt(fc.parsed, formAnimT);
      ensureFormSprite();
      formSprite.position.set(
        state.pos.x,
        state.pos.y + (PHEIGHT / 2) * FORM_LIMITS.boxScaleCeiling * state.gravDir,
        state.pos.z);
      formSprite.material.rotation = state.gravDir < 0 ? Math.PI : 0;
      formSprite.visible = camera.position.distanceTo(formSprite.position) > 1.2;
      if (idx !== formFrameIdx) {
        formFrameIdx = idx;
        drawFormSpriteFrame(fc, idx);
        drawPortrait();
      }
    }
  }
  // The editor's preview walks too, while the board is open.
  const board = $("board");
  if (board && board.style.display !== "none" && formEdit.playing && formEdit.parsed && formEdit.parsed.ok) {
    formEdit.previewT += dt * 1000;
    const idx = frameIndexAt(formEdit.parsed, formEdit.previewT);
    if (idx !== formEdit.previewIdx) {
      formEdit.previewIdx = idx;
      drawFormPreview();
    }
  }
}
function refreshFormSurfaces() {
  if (formState.text) {
    const fc = formCanvases(formState.text);
    if (fc) { drawFormSpriteFrame(fc, formFrameIdx); drawPortrait(); }
  }
  const board = $("board");
  if (board && board.style.display !== "none") drawFormPreview();
}

// ---------- the form editor: this board's own surface ---------------------------
const formEdit = {
  init: false, lastGood: "", standing: null, parsed: null,
  page: 0, previewIdx: 0, previewT: 0, playing: true, paint: "6",
  gridSig: "",
};
function formNote(msg) {
  const el = document.getElementById("form-note");
  if (el) el.textContent = msg;
}
function scrollOffsets(text) {
  // Character offset of each scroll's first line, for seating
  // the cursor on a chosen page.
  const scrolls = splitScrolls(text);
  const lines = String(text).split("\n");
  const offs = [];
  let li = 0;
  for (const s of scrolls) {
    while (li < lines.length && lines[li].trim() !== s.coord) li++;
    let chars = 0;
    for (let i = 0; i < li; i++) chars += lines[i].length + 1;
    offs.push(chars);
    li++;
  }
  return offs;
}
function rebuildScroll(text, scrollIdx, newLines) {
  const scrolls = splitScrolls(text);
  if (scrollIdx < 0 || scrollIdx >= scrolls.length) return text;
  scrolls[scrollIdx].lines = newLines;
  return scrolls.map((s) => [s.coord, ...s.lines].join("\n")).join("\n\n") + "\n";
}
function formEditorRefresh() {
  const ta = $("form-text");
  if (!ta) return;
  const text = ta.value;
  const standing = formStanding(text);
  formEdit.standing = standing;
  formEdit.parsed = standing.parsed;
  // The meter: where the phext stands against both lines.
  const meter = $("form-meter");
  const L = FORM_LIMITS;
  meter.textContent =
    `${standing.bytes.toLocaleString()} bytes of phext — the ruled line is ${L.capBaselineBytes.toLocaleString()}, ` +
    `the leeway's ceiling ${L.capCeilingBytes.toLocaleString()}`;
  meter.className = standing.cap === "over" ? "over" : standing.cap === "leeway" ? "warn" : "";
  // The status: the first honest sentence about the form.
  const status = $("form-status");
  let msg = "", cls = "";
  if (!standing.parsed.ok) {
    msg = standing.parsed.errors[0] || "the phext doesn't parse yet";
    cls = "over";
  } else {
    const badFit = standing.fit.frames.find((f) => !f.fitsCeiling);
    if (badFit) {
      msg = `frame ${badFit.index + 1} (${badFit.coord}) spills past the box — it needs ${badFit.need.toFixed(2)}x the player's size, and the leeway ends at ${L.boxScaleCeiling}x`;
      cls = "over";
    } else if (standing.leeway) {
      const bits = [];
      if (standing.cap === "leeway") bits.push("more phext than the ruled 4 KB");
      if (standing.fit.leeway) bits.push("a frame standing larger than your body");
      msg = `inside the leeway: ${bits.join(" and ")} — the leeway holds it, for now`;
      cls = "warn";
    } else {
      msg = "this form stands inside the ruled lines";
    }
  }
  status.textContent = msg;
  status.className = cls;
  $("btn-form-apply").disabled = standing.refused;
  renderFormPages();
  renderFormBitmapTools();
  drawFormPreview();
  renderFormChart();
}
function renderFormPages() {
  const wrap = $("form-pages");
  if (!wrap || !formEdit.parsed) return;
  const scrolls = splitScrolls($("form-text").value);
  formEdit.page = Math.min(formEdit.page, Math.max(0, scrolls.length - 1));
  wrap.innerHTML = scrolls.map((s, i) => {
    const label = i === 0 ? "head" : `frame ${i} — ${(formEdit.parsed.frames[i - 1] || {}).type || "?"}`;
    return `<button class="ghost form-pagebtn ${i === formEdit.page ? "sel" : ""}" data-form-page="${i}">${label} · ${s.coord.split("/")[2]}</button>`;
  }).join("");
  const sel = $("form-type");
  const frame = formEdit.parsed.frames[formEdit.page - 1];
  if (sel) {
    sel.disabled = formEdit.page === 0;
    if (frame && frame.type) sel.value = frame.type;
  }
}
function selectedBitmapFrame() {
  if (formEdit.page === 0 || !formEdit.parsed) return null;
  const f = formEdit.parsed.frames[formEdit.page - 1];
  return f && f.type === "bitmap" ? f : null;
}
function renderFormBitmapTools() {
  const tools = $("form-bitmap-tools");
  if (!tools) return;
  const frame = selectedBitmapFrame();
  if (!frame) { tools.style.display = "none"; formEdit.gridSig = ""; return; }
  tools.style.display = "block";
  const pal = $("form-palette");
  pal.innerHTML = [".", ..."0123456789abcdef"].map((k) => {
    const color = k === "." ? "transparent" : formEdit.parsed.palette["0123456789abcdef".indexOf(k)];
    return `<button class="swatch ${formEdit.paint === k ? "sel" : ""}" data-form-paint="${k}" title="${k === "." ? "clear" : k}" style="background:${color}"></button>`;
  }).join("");
  const sig = `${frame.coord}|${frame.cols}|${frame.rowCount}`;
  if (sig === formEdit.gridSig) return;
  formEdit.gridSig = sig;
  const grid = $("form-grid");
  grid.style.gridTemplateColumns = `repeat(${frame.cols}, 15px)`;
  grid.innerHTML = frame.rows.map((row, ri) =>
    [...row].map((ch, ci) => {
      const color = ch === "." ? "rgba(20,32,54,0.6)" : formEdit.parsed.palette["0123456789abcdef".indexOf(ch)];
      return `<button class="cell" data-form-cell="${ri}:${ci}" style="background:${color}"></button>`;
    }).join("")).join("");
}
function drawFormPreview() {
  const text = $("form-text").value;
  const fc = formCanvases(text);
  const line = $("form-frame-line");
  if (fc && fc.frames.length) {
    const idx = Math.min(formEdit.previewIdx, fc.frames.length - 1);
    const f = fc.parsed.frames[idx];
    const need = frameNeed(f);
    if (line) line.textContent =
      `frame ${idx + 1} of ${fc.frames.length} — ${f.type} — ${f.coord}` +
      (need > 1 ? ` — standing at ${need.toFixed(2)}x your size (the leeway)` : "");
  } else if (line) {
    line.textContent = formEdit.parsed && !formEdit.parsed.ok
      ? "the preview waits for a phext that parses" : "";
  }
  const cv = $("form-preview");
  if (!cv) return;
  const g = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#050b16";
  g.fillRect(0, 0, W, H);
  // The leeway stage edge, dashed amber; the ruled box, solid.
  g.strokeStyle = "rgba(255,184,77,0.55)";
  g.setLineDash([8, 6]);
  g.strokeRect(1, 1, W - 2, H - 2);
  g.setLineDash([]);
  const bw = FORM_LIMITS.boxW * FORM_PX, bh = FORM_LIMITS.boxH * FORM_PX;
  g.strokeStyle = "rgba(0,217,255,0.8)";
  g.strokeRect((W - bw) / 2, H - bh, bw, bh);
  if (fc && fc.frames.length) {
    const idx = Math.min(formEdit.previewIdx, fc.frames.length - 1);
    drawFrameOnStage(g, fc.frames[idx]);
  }
}
function renderFormChart() {
  const el = $("form-chart");
  if (!el) return;
  const rows = BACKEND.formRows;
  if (!rows || !rows.size) {
    el.innerHTML = `<div class="sub">${BACKEND.online
      ? "no fox has worn a form onto the record yet"
      : "the shared map hasn't answered yet — forms on the record wait with your marks"}</div>`;
    return;
  }
  const reason = (entry) => {
    if (!entry.standing) return "";
    if (entry.standing.cap === "over") return "past even the leeway's cap — not rendered";
    if (!entry.standing.parsed.ok) return "doesn't parse — not rendered";
    if (!entry.standing.fit.ok) return "a frame doesn't fit the box — not rendered";
    return "";
  };
  el.innerHTML = `<h3>Forms on the record</h3>` + [...rows.values()]
    .sort((a, b) => a.ts - b.ts)
    .map((e) => `<div class="realmrow ${e.name === playerName ? "here" : ""}"><span class="realmname2">${e.name}</span>` +
      `<span class="realmstatus">${e.text === null ? "wearing no form"
        : e.refused ? reason(e)
        : `wearing "${(e.standing.parsed.name || "a form")}" — ${e.standing.parsed.frames.length} frame${e.standing.parsed.frames.length === 1 ? "" : "s"}`}</span></div>`)
    .join("");
}
function renderFormPanel() {
  const ta = $("form-text");
  if (!ta) return;
  if (!formEdit.init) {
    formEdit.init = true;
    ta.value = formState.text || FORM_EXAMPLES.svg;
    formEdit.lastGood = ta.value;
  }
  formEditorRefresh();
}
function formPublish(text, ts) {
  queueEcoLine(BACKEND.formCoord, formChartLine(playerName, text, ts));
  formState.publishedAt = ts;
  persistForm();
}
// The editor's events. The textarea is the one source of truth;
// every structural button rewrites it and lets the refresh say
// what the rewrite means.
{
  const ta = $("form-text");
  if (ta) {
    ta.addEventListener("input", () => {
      // The hard stop: the editor will not hold more phext
      // than the ceiling, whatever is pasted at it.
      if (formByteLength(ta.value) > FORM_LIMITS.capCeilingBytes) {
        ta.value = formEdit.lastGood;
        formNote(`too much phext — the editor stops at ${FORM_LIMITS.capCeilingBytes.toLocaleString()} bytes, and that paste didn't land`);
      } else {
        formEdit.lastGood = ta.value;
      }
      formEdit.previewT = 0;
      formEditorRefresh();
    });
    $("btn-form-apply").addEventListener("click", () => {
      const text = ta.value;
      const r = applyForm(formState, text, Date.now());
      if (!r.ok) {
        formNote(r.reason === "cap" ? "too much phext — past even the leeway's ceiling"
          : r.reason === "fit" ? "a frame spills past the box — the preview names it"
          : "the phext doesn't parse yet — the line above says where");
        return;
      }
      persistForm();
      formPublish(text, formState.appliedAt);
      formAnimT = 0; formFrameIdx = 0;
      refreshFormSurfaces();
      formNote(r.standing.leeway
        ? "you're wearing it — inside the leeway, and on its way to the shared map, where it's your public shape"
        : "you're wearing it — and it's on its way to the shared map, where it's your public shape");
      renderFormChart();
    });
    $("btn-form-clear").addEventListener("click", () => {
      clearForm(formState);
      persistForm();
      queueEcoLine(BACKEND.formCoord, formOffLine(playerName, Date.now()));
      if (formSprite) formSprite.visible = false;
      drawPortrait();
      formNote("form off — you're the fox again. The record will say so when the map reads it back.");
      renderFormChart();
    });
    $("form-pages").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-form-page]");
      if (!btn) return;
      formEdit.page = +btn.dataset.formPage;
      formEdit.gridSig = "";
      const offs = scrollOffsets(ta.value);
      if (offs[formEdit.page] !== undefined) {
        ta.focus();
        ta.setSelectionRange(offs[formEdit.page], offs[formEdit.page]);
      }
      formEditorRefresh();
    });
    $("form-type").addEventListener("change", (ev) => {
      if (formEdit.page === 0) return;
      const type = ev.target.value;
      ta.value = rebuildScroll(ta.value, formEdit.page,
        FORM_PAGE_STARTERS[type].split("\n"));
      formEdit.lastGood = ta.value;
      formEdit.gridSig = "";
      formEditorRefresh();
      formNote(`this page is a ${type} page now — it starts from the ${type} starter; make it yours`);
    });
    $("btn-form-addpage").addEventListener("click", () => {
      const scrolls = splitScrolls(ta.value);
      if (!scrolls.length) {
        formNote("the form needs its head first — start from one of the starter forms below");
        return;
      }
      const type = $("form-type").value || "svg";
      const headParts = scrolls[0].parts.slice();
      let maxSc = 1;
      for (const s of scrolls) maxSc = Math.max(maxSc, s.parts[8]);
      headParts[8] = maxSc + 1;
      const coord = `${headParts[0]}.${headParts[1]}.${headParts[2]}/${headParts[3]}.${headParts[4]}.${headParts[5]}/${headParts[6]}.${headParts[7]}.${headParts[8]}`;
      const next = ta.value.replace(/\s+$/, "") + `\n\n${coord}\n${FORM_PAGE_STARTERS[type]}\n`;
      if (formByteLength(next) > FORM_LIMITS.capCeilingBytes) {
        formNote("no room for another page — the ceiling is the ceiling");
        return;
      }
      ta.value = next;
      formEdit.lastGood = ta.value;
      formEdit.page = scrolls.length;
      formEdit.gridSig = "";
      formEditorRefresh();
    });
    document.querySelectorAll("[data-form-example]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ta.value = FORM_EXAMPLES[btn.dataset.formExample];
        formEdit.lastGood = ta.value;
        formEdit.page = 0;
        formEdit.gridSig = "";
        formEdit.previewT = 0;
        formEditorRefresh();
        formNote("a starter form — edit it, break it, wear it");
      });
    });
    $("btn-form-play").addEventListener("click", (ev) => {
      formEdit.playing = !formEdit.playing;
      ev.target.textContent = formEdit.playing ? "pause" : "play";
    });
    $("btn-form-prev").addEventListener("click", () => {
      if (!formEdit.parsed || !formEdit.parsed.ok) return;
      const n = formEdit.parsed.frames.length;
      formEdit.previewIdx = (formEdit.previewIdx + n - 1) % n;
      formEdit.previewT = formEdit.previewIdx * formEdit.parsed.stepMs;
      drawFormPreview();
    });
    $("btn-form-next").addEventListener("click", () => {
      if (!formEdit.parsed || !formEdit.parsed.ok) return;
      const n = formEdit.parsed.frames.length;
      formEdit.previewIdx = (formEdit.previewIdx + 1) % n;
      formEdit.previewT = formEdit.previewIdx * formEdit.parsed.stepMs;
      drawFormPreview();
    });
    $("form-palette").addEventListener("click", (ev) => {
      const sw = ev.target.closest("[data-form-paint]");
      if (sw) { formEdit.paint = sw.dataset.formPaint; renderFormBitmapTools(); }
    });
    let painting = false;
    const paintCell = (cellBtn) => {
      const frame = selectedBitmapFrame();
      if (!frame || !cellBtn) return;
      const [ri, ci] = cellBtn.dataset.formCell.split(":").map(Number);
      const rows = frame.rows.map((r) => [...r]);
      while (rows[ri].length <= ci) rows[ri].push(".");
      rows[ri][ci] = formEdit.paint;
      const scrolls = splitScrolls(ta.value);
      const typeLine = scrolls[formEdit.page].lines.findIndex((l) => /^\s*type\s*:/i.test(l));
      const head = scrolls[formEdit.page].lines.slice(0, typeLine + 1);
      ta.value = rebuildScroll(ta.value, formEdit.page,
        [...head, ...rows.map((r) => r.join(""))]);
      formEdit.lastGood = ta.value;
      cellBtn.style.background = formEdit.paint === "."
        ? "rgba(20,32,54,0.6)"
        : formEdit.parsed.palette["0123456789abcdef".indexOf(formEdit.paint)];
      formEditorRefresh();
    };
    $("form-grid").addEventListener("mousedown", (ev) => {
      const cell = ev.target.closest("[data-form-cell]");
      if (cell) { painting = true; paintCell(cell); }
    });
    $("form-grid").addEventListener("mouseover", (ev) => {
      if (painting) paintCell(ev.target.closest("[data-form-cell]"));
    });
    document.addEventListener("mouseup", () => { painting = false; });
  }
}

// ---------- saving: two doors (Will, 2026-11-22 18:05) -----------------------
// Exactly two ways to save, and playing needs neither:
//  (a) log in to save your game — marks land on the shared chart
//      at phext.tech under your phext.tech login;
//  (b) save a copy locally — a file you keep; no account, no line.
// What lives on this machine either way: your name, your record
// (best score, daily pages), and every mark still queued for the
// chart. A copy carries exactly those. The current run's world is
// a session (v3's standing simplification) — as on any reload, a
// fresh visit starts a fresh run with your record intact.
function saveFileContents() {
  return JSON.stringify({
    kind: "nova-phox-save", version: 3, exportedAt: new Date().toISOString(),
    name: playerName, standings, outbox: [...outbox],
    // v5: the fold and the drop count ride in the copy too — a copy
    // is the whole queue, not just its front (UPDATE-CHECK-1).
    folded: [...outboxFolded], dropped: outboxDropped,
    posted: BACKEND.lastPostedScore,
    // v3 (demo4): the purse rides too — ledgers, entitlement, and
    // the economy queue are part of the player's record now.
    economy: eco, ecoOutbox: [...ecoOutbox],
    // demo6: the worn form's phext rides in the copy too — a
    // form is part of the player's record, and a copy restores it.
    form: formState,
    // demo8: tellings still waiting on this machine ride too —
    // a waiting idea is part of the player's record, like a mark.
    ideaOutbox: [...ideaOutbox],
  }, null, 2);
}
function downloadLocalSave() {
  const blob = new Blob([saveFileContents()], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nova-phox-save-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  saveNote("Saved. The copy holds your name, your record, your purse, and every waiting mark. You can load it from this panel on any machine.");
}
function loadLocalSave(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.kind !== "nova-phox-save" || !data.standings || !Array.isArray(data.outbox)) {
        throw new Error("not a nova-phox save");
      }
      LS.set("nova-phox-name", data.name || playerName);
      LS.set("nova-phox-standings", data.standings);
      LS.set("nova-phox-outbox", data.outbox);
      LS.set("nova-phox-outbox-folded", Array.isArray(data.folded) ? data.folded : []);
      LS.set("nova-phox-outbox-dropped", Number.isFinite(data.dropped) ? data.dropped : 0);
      LS.set("nova-phox-posted", Number.isFinite(data.posted) ? data.posted : -1);
      // v3 copies carry the purse; a v2 copy simply starts one fresh.
      if (data.economy) LS.set("nova-phox-economy", loadEconomyState(data.economy));
      LS.set("nova-phox-eco-outbox", Array.isArray(data.ecoOutbox) ? data.ecoOutbox : []);
      // A copy's form passes the loader's gate before it is
      // worn: over the ceiling, unparseable, or unfit, and the
      // copy simply carries no form (v2/v3-era copies predate it).
      LS.set("nova-phox-form", loadFormState(data.form || null));
      LS.set("nova-phox-idea-outbox", Array.isArray(data.ideaOutbox) ? data.ideaOutbox : []);
      location.reload();
    } catch (e) {
      saveNote("that file is not a Nova Phox save copy — nothing was loaded.");
    }
  };
  reader.readAsText(file);
}
function saveNote(msg) {
  const el = document.getElementById("save-note");
  if (el) el.textContent = msg;
}
function renderSaveState() {
  const el = document.getElementById("save-state");
  if (!el) return;
  const btn = document.getElementById("btn-login-save");
  if (!BACKEND.online) {
    el.textContent = "No connection right now: your record and your waiting marks live on this machine. Saving a copy locally keeps them safe.";
    if (btn) btn.textContent = "log in to save your game (needs a connection)";
  } else if (gameToken()) {
    el.textContent = "You're signed in: your marks save to the shared map as you make them.";
    if (btn) btn.textContent = "signed in — saving is on";
  } else {
    el.textContent = `You're not signed in: your marks are waiting on this machine — ${marksNote()}. Sign in to save them to the shared map, or save a copy locally.`;
    if (btn) btn.textContent = "log in to save your game";
  }
}

// ---------- realms panel -----------------------------------------------------------------

// The ten portals in rainbow order (item 7's bands), home last.
const PORTAL_ORDER = ["trust", "ashfall", "logos", "willow", "elven", "delta",
  "halycon", "ni-knight", "orchid", "plain", "nova"];
function renderRealms() {
  // EE 995 (item 4): the map of realms is the PORTAL PANEL — one
  // action (M, or the map button) lists the ten rift portals in
  // rainbow order with their band chips; choosing a realm brings
  // its portal up where the fox stands (openRift plants both ends
  // and raises the ring), ready to step into. Every realm is open.
  $("realms-list").innerHTML = PORTAL_ORDER.map((id) => realmById(id)).filter(Boolean).map((r) => {
    const here = r.id === state.realm;
    const chip = `#${paletteFor(r.id).accent.toString(16).padStart(6, "0")}`;
    const status = here ? "you are here" : "bring up its portal";
    const attrs = here ? "" : ` data-portal="${r.id}" role="button" tabindex="0" title="Bring up the ${r.name} portal"`;
    return `<div class="realmrow ${here ? "here" : ""}"${attrs}>
      <span class="realmname2"><span class="realmchip" style="background:${chip}"></span>${r.name}</span><span class="realmstatus">${status}</span></div>`;
  }).join("");
}
function toggleRealms(force) {
  const el = $("realms");
  const show = force !== undefined ? force : el.style.display !== "block";
  el.style.display = show ? "block" : "none";
  if (show) renderRealms();
}

// ---------- the Esc menu (2026-11-26) ----------------------------------
// Will's spec: a menu on Esc — Start a New Game · Open to LAN ·
// Save the world to .phext · Merge the local game to fox.phext.io ·
// Key bindings · Video settings · Audio settings · Quit. The menu
// and its three sub-panels wear the realms panel's dress. Like
// every other panel in this game, the menu does NOT pause the
// world: the animate loop runs under it, exactly as it runs under
// the board and the map. While a menu panel is up, the keyboard
// works the menu instead of the fox (the keydown handler routes
// here first) — a menu you cannot type through.
const MENU_PANELS = ["menu", "bindings-panel", "video-panel", "audio-panel", "collect-panel"];
let panelFocus = { panel: null, index: 0 };
let bindingCapture = null; // the action awaiting a key, or null
let newGameArmed = false;
let mergeArmed = false; // the merge's sign-in step is a second, deliberate click

function menuIsOpen() {
  return MENU_PANELS.some((p) => $(p).style.display === "block");
}
function openPanel(id) {
  for (const p of MENU_PANELS) $(p).style.display = p === id ? "block" : "none";
  panelFocus = { panel: id, index: 0 };
  if (id) { refreshMenuStates(); markSelection(); }
}
function toggleMenu(force) {
  const show = force !== undefined ? force : $("menu").style.display !== "block";
  if (show) { newGameArmed = false; mergeArmed = false; syncMenuConfirm(); openPanel("menu"); }
  else openPanel(null);
}
function closeMenu() { openPanel(null); }
function menuNote(msg) { $("menu-note").textContent = msg; }
function syncMenuConfirm() {
  $("menu-confirm").style.display = newGameArmed ? "block" : "none";
}
// The controls the keyboard can reach in the open panel, in order.
function panelControls(id) {
  if (id === "menu") {
    if (newGameArmed) return [$("menu-confirm-yes"), $("menu-confirm-no")];
    return ["menu-newgame", "menu-unstick", "menu-lan", "menu-mp", "menu-savephext", "menu-merge",
      "menu-keys", "menu-video", "menu-audio", "menu-collect", "menu-feedback", "menu-quit", "menu-close"].map($);
  }
  if (id === "bindings-panel") {
    return [...$("bindings-list").querySelectorAll("button"),
      $("bindings-reset"), $("bindings-back")];
  }
  if (id === "video-panel") {
    return [$("vid-scale"), $("vid-view"), $("vid-full"), $("video-back")];
  }
  if (id === "collect-panel") {
    return [$("collect-back")];
  }
  if (id === "audio-panel") {
    return [$("aud-master"), $("aud-narration"), $("aud-mute"), $("audio-back")];
  }
  return [];
}
function markSelection() {
  for (const p of MENU_PANELS) {
    for (const el of $(p).querySelectorAll(".sel")) el.classList.remove("sel");
  }
  if (!panelFocus.panel) return;
  const ctl = panelControls(panelFocus.panel)[panelFocus.index];
  if (ctl) ctl.classList.add("sel");
}
function handleMenuKey(e) {
  const id = panelFocus.panel;
  if (!id) return;
  if (e.code === "Escape") {
    if (id === "menu") closeMenu(); else openPanel("menu");
    return;
  }
  const ctls = panelControls(id);
  if (!ctls.length) return;
  panelFocus.index = Math.min(panelFocus.index, ctls.length - 1);
  const ctl = ctls[panelFocus.index];
  if (e.code === "ArrowDown" || e.code === "ArrowUp") {
    const d = e.code === "ArrowDown" ? 1 : -1;
    panelFocus.index = (panelFocus.index + d + ctls.length) % ctls.length;
    markSelection();
  } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
    const d = e.code === "ArrowRight" ? 1 : -1;
    if (ctl.type === "range") {
      ctl.value = Math.max(0, Math.min(100, Number(ctl.value) + d * 5));
      ctl.dispatchEvent(new Event("input"));
    }
    // A2-MOVE (Play 1, item 1): arrows never activate a button here --
    // activation is Enter or a real click. ArrowLeft/Right used to
    // ctl.click() the selected row, so stray arrow presses in the menu
    // could walk New Game -> confirm and reset the whole run.
  } else if (e.code === "Enter") {
    if (ctl.tagName === "BUTTON") ctl.click();
  }
}
function refreshMenuStates() {
  $("menu-lan-state").textContent = LAN.open ? "open" : "closed";
  $("menu-mp-state").textContent = !mp.pref ? "off"
    : !gameToken() ? "on — sign in to join the room"
    : mp.connected ? `on — ${mp.roster.size} fox${mp.roster.size === 1 ? "" : "es"} in earshot`
    : "on — reaching for the room…";
  const waiting = marksWaiting();
  $("menu-merge-state").textContent = !BACKEND.online
    ? "the shared map is out of reach"
    : waiting ? `${waiting} mark${waiting === 1 ? "" : "s"} waiting` : "in step with the shared map";
  $("vid-scale").textContent = `${Math.round(SETTINGS.renderScale * 100)}%`;
  $("vid-view").textContent =
    SETTINGS.viewDistance === 2 ? "near" : SETTINGS.viewDistance === 4 ? "far" : "standard";
  $("vid-full").textContent = document.fullscreenElement ? "leave" : "enter";
  $("aud-master").value = Math.round(SETTINGS.master * 100);
  $("aud-narration").value = Math.round(SETTINGS.narration * 100);
  $("aud-music").value = Math.round(SETTINGS.music * 100);
  $("aud-mute").textContent = sfx.muted ? "off" : "on";
  syncHardcoreMenuItem();
  renderBindings();
}

// ---------- Hardcore Mode in settings (F-GAME-54) ------------------------------
// An Easter egg: the entry does not exist until the player has
// completed choosing their own home coordinate — no placeholder,
// no greyed entry, and nothing in the shipped markup (page3.html
// carries no Hardcore row; this function creates the menu item
// only while identity.js hardcoreEntryVisible says the unlock
// stands, and removes it if it ever stops standing). From the
// unlock on it is a menu item like any other. The toggle drives
// the F-GAME-51 ceiling setter both ways — the caller the EE 1429
// amendment was built waiting for — and persists in the save.
function syncHardcoreMenuItem() {
  let el = document.getElementById("menu-hardcore");
  if (!hardcoreEntryVisible(identity, isGenerator(eco))) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("button");
    el.className = "menuitem";
    el.id = "menu-hardcore";
    el.innerHTML = `Hardcore Mode <span class="st" id="menu-hardcore-state">off</span>`;
    el.addEventListener("click", () => {
      setMonsterCeilingMode(setHardcore(identity, !identity.hardcore));
      persistIdentity();
      refreshMenuStates();
    });
    const items = document.getElementById("menu-items");
    if (items) items.appendChild(el);
  }
  const st = document.getElementById("menu-hardcore-state");
  if (st) st.textContent = identity.hardcore ? "on" : "off";
}

// --- Start a New Game ---------------------------------------------------
// The reset is the game's own save model, cleared: the record a
// save copy carries (name, standings, the mark queues, the posted
// standing) plus the economy and the introduced-realms set. What
// stays is what a save copy never carried either: the phext.tech
// sign-in, the control prefs, the key bindings, the settings —
// machine keepings, not game progress. Then a reload, so the new
// game boots exactly as a brand-new player's does (the same door
// loadLocalSave takes).
const NEW_GAME_KEYS = [
  "nova-phox-guide",
  "nova-phox-name", "nova-phox-standings", "nova-phox-introduced",
  "nova-phox-outbox", "nova-phox-outbox-folded", "nova-phox-outbox-dropped",
  "nova-phox-posted", "nova-phox-economy", "nova-phox-eco-outbox",
  "nova-phox-identity", "nova-phox-quest-givers",
];
function startNewGame() {
  for (const k of NEW_GAME_KEYS) {
    try { localStorage.removeItem(k); } catch (e) { /* private mode */ }
  }
  location.reload();
}


// ---------- multiplayer: echolocation presence (MP-1, build 42) -------------
// Will (EE ~1151): "multiplayer on launch day if we can make it
// happen with echolocation and web sockets." The fox announces
// itself to its realm's room at the gateway (the hello, carrying
// the login token) and listens — the roster that answers is the
// echo. State rides at ~10 Hz; remote foxes are rendered from the
// relayed samples, interpolated by the pure half (mp.js), which
// also judges the two gifts co-presence carries: strength in
// numbers (EE ~1153 — nearby foxes lift your strike, solo never
// penalized) and the pulse (EE ~1154 — your echolocation pulse
// heals the friends it finds; it never heals you).
//
// v1 limits, named plainly: positions are client-reported and the
// gateway only relays them — no server-side movement validation.
// Remote foxes are VISUAL co-players: no collision, no combat
// interaction. Each client is authoritative over its own fox —
// its own bonus, its own healing. No fox-body renderer existed to
// reuse (the player is first-person; the world's creatures are
// brick-built), so a remote fox is built from primitives in the
// same idiom as buildJoy and the monster meshes, with its name
// on a canvas sprite in the Heart sprite's idiom. When the socket
// drops, the game continues solo without a word of error noise;
// the menu's state line is the only teller.
const mp = {
  pref: LS.get(MP_LS_KEY, true) !== false,
  ws: null, connected: false, selfId: null, realm: null,
  roster: mpNewRoster(), house: mpNewHouse(), seq: 0,
  lastSentAt: 0, lastPingAt: 0, lastRealmCheck: 0, lastTogetherAt: 0,
  together: { count: 0, bonus: 0 }, bonusPool: 0,
  lastPulseSentAt: 0, lastPulseBy: new Map(),
  lastHeal: null, pulsesSent: 0,
  retryAt: 0, retryMs: 2000,
  meshes: new Map(), rings: [],
};

function mpWsUrl() {
  return BACKEND.base.replace(/^http/, "ws") + "/api/v2/mp";
}

function mpConnect(now) {
  let sock;
  try { sock = new WebSocket(mpWsUrl()); } catch (e) { mp.retryAt = now + mp.retryMs; return; }
  mp.ws = sock;
  mp.realm = state.realm;
  sock.onopen = () => {
    try { sock.send(mpEncodeHello(gameToken(), state.realm)); } catch (e) { /* the close will tell */ }
  };
  sock.onmessage = (ev) => mpOnMessage(ev);
  sock.onclose = () => {
    if (mp.ws !== sock) return; // a deliberate disconnect already handled it
    mp.ws = null; mp.connected = false; mp.selfId = null;
    mp.roster.clear(); mp.house.clear(); mpClearMeshes();
    mp.together = { count: 0, bonus: 0 };
    mp.retryAt = performance.now() + mp.retryMs;
    mp.retryMs = Math.min(30000, mp.retryMs * 2);
  };
  sock.onerror = () => { try { sock.close(); } catch (e) { /* already gone */ } };
}

function mpDisconnect() {
  const sock = mp.ws;
  mp.ws = null; mp.connected = false; mp.selfId = null;
  if (sock) { try { sock.close(); } catch (e) { /* already gone */ } }
  mp.roster.clear(); mp.house.clear(); mpClearMeshes();
  mp.together = { count: 0, bonus: 0 };
}

function mpOnMessage(ev) {
  const msg = mpDecode(ev.data);
  if (!msg) return;
  const now = performance.now();
  if (msg.t === "welcome") {
    mp.selfId = msg.id; mp.connected = true; mp.retryMs = 2000;
  }
  if (msg.t === "pulse") { mpHouseNote(mp.house, msg, now); mpOnPulse(msg, now); return; }
  if (msg.t === "house") { mpHouseApply(mp.house, msg, mp.selfId, now); return; }
  if (msg.t === "s") mpHouseNote(mp.house, msg, now);
  if (msg.t === "full") { mpDisconnect(); mp.retryAt = now + 30000; return; }
  const evts = mpRosterApply(mp.roster, msg, mp.selfId, now);
  for (const id of evts.parted) mpRemoveMesh(id);
}

// A pulse I hear: the ring shows from the fox who sent it, their
// mesh glints, and the pure judge decides what it does to MY fox —
// the receiver is the authority over its own heart. The floater
// names the healer, in the damage floater's own idiom.
function mpOnPulse(msg, now) {
  mpSpawnRing(msg.p);
  const mesh = mp.meshes.get(msg.id);
  if (mesh) mesh.userData.glintUntil = now + 900;
  const verdict = mpPulseJudge(mp.selfId,
    [state.pos.x, state.pos.y, state.pos.z], msg, mp.lastPulseBy, now, mp.house);
  if (!verdict.ok) return;
  mp.lastPulseBy.set(msg.id, now);
  if (state.dead) return;
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + verdict.heal);
  if (state.hp > before) {
    mp.lastHeal = { from: verdict.name, at: now, amount: state.hp - before };
    damagePopup(`+1 heart — ${verdict.name}'s pulse`, "#ff9db0");
    sfx.chime();
    syncHud();
  }
}

// The player's own pulse: the pressable echolocation beat. Its
// cooldown is judged here on the sending side (mpPulseReady) and
// again on every receiving side (mpPulseJudge) — the rate is
// bounded no matter what a client sends. Solo, the ring still
// sounds; there is simply nobody in it to heal.
function mpPulse() {
  const now = performance.now();
  if (!mpPulseReady(mp.lastPulseSentAt, now)) return false;
  mp.lastPulseSentAt = now;
  mp.pulsesSent++;
  mpSpawnRing([state.pos.x, state.pos.y, state.pos.z]);
  if (mp.connected && mp.ws) {
    try { mp.ws.send(mpEncodePulse([state.pos.x, state.pos.y, state.pos.z])); }
    catch (e) { /* the close will tell */ }
  }
  return true;
}

function mpSpawnRing(p) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffc2d1, transparent: true, opacity: 0.85,
    side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 48), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(p[0], p[1] - 0.9, p[2]);
  scene.add(ring);
  mp.rings.push({ mesh: ring, t0: performance.now() });
}

function mpStepRings(now) {
  for (let i = mp.rings.length - 1; i >= 0; i--) {
    const r = mp.rings[i], f = (now - r.t0) / 900;
    if (f >= 1) {
      scene.remove(r.mesh);
      r.mesh.geometry.dispose(); r.mesh.material.dispose();
      mp.rings.splice(i, 1);
      continue;
    }
    r.mesh.scale.setScalar(0.5 + f * (MP_TOGETHER_RADIUS - 0.5));
    r.mesh.material.opacity = 0.85 * (1 - f);
  }
}

function mpNameSprite(name) {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 56;
  const cx = cv.getContext("2d");
  cx.font = "600 30px system-ui, sans-serif";
  cx.textAlign = "center"; cx.textBaseline = "middle";
  cx.shadowColor = "rgba(0,0,0,0.85)"; cx.shadowBlur = 6;
  cx.fillStyle = "#ffe9b8";
  cx.fillText(String(name || "?").slice(0, 24), 128, 28);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  sp.scale.set(2.4, 0.53, 1);
  return sp;
}

// A fox, brick-built from primitives the way this world builds
// everything: fur, cream chest and snout, dark legs and nose, a
// tail with a pale tip. It faces -z, so rotation.y is the fox's
// own yaw, the same convention the camera obeys.
function buildRemoteFoxMesh(name) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const fur = mat(0xd9822b), cream = mat(0xf3e2c2), dark = mat(0x2a1a0e);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 1.15), fur);
  body.position.y = 0.72; g.add(body);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.3), cream);
  chest.position.set(0, 0.68, -0.5); g.add(chest);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.52), fur);
  head.position.set(0, 1.12, -0.72); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.3), cream);
  snout.position.set(0, 1.02, -1.05); g.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.06), dark);
  nose.position.set(0, 1.06, -1.21); g.add(nose);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 4), fur);
    ear.position.set(0.17 * sx, 1.5, -0.66); g.add(ear);
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), dark);
    legF.position.set(0.2 * sx, 0.22, -0.38); g.add(legF);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), dark);
    legB.position.set(0.2 * sx, 0.22, 0.42); g.add(legB);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.7), fur);
  tail.position.set(0, 0.95, 0.75); tail.rotation.x = -0.7; g.add(tail);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.22), cream);
  tip.position.set(0, 1.18, 0.98); tip.rotation.x = -0.7; g.add(tip);
  const label = mpNameSprite(name);
  label.position.y = 1.95; g.add(label);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({
    map: heartTexture(), transparent: true, opacity: 0, depthWrite: false }));
  glint.scale.setScalar(0.55); glint.position.y = 1.55; g.add(glint);
  g.userData = { glint, glintUntil: 0 };
  scene.add(g);
  return g;
}

function mpRemoveMesh(id) {
  const mesh = mp.meshes.get(id);
  if (mesh) { scene.remove(mesh); mp.meshes.delete(id); }
}
function mpClearMeshes() {
  for (const id of [...mp.meshes.keys()]) mpRemoveMesh(id);
}

// Remote foxes stand where the interpolation puts them — the same
// lerp discipline syncMonsterMeshes keeps, over the relay's
// samples instead of the subspace's monsters.
function mpSyncMeshes(now) {
  for (const e of mp.roster.values()) {
    const s = mpSampleAt(e, now);
    if (!s) continue;
    let mesh = mp.meshes.get(e.id);
    if (!mesh) { mesh = buildRemoteFoxMesh(e.name); mp.meshes.set(e.id, mesh); }
    mesh.position.set(s.p[0], s.p[1] - 1.01, s.p[2]);
    mesh.rotation.y = s.h;
    const glint = mesh.userData.glint;
    if (glint) glint.material.opacity =
      now < mesh.userData.glintUntil
        ? 0.95 * Math.max(0, (mesh.userData.glintUntil - now) / 900) : 0;
  }
  for (const id of [...mp.meshes.keys()]) {
    if (!mp.roster.has(id)) mpRemoveMesh(id);
  }
}

// Strength in numbers, applied to a landed blow: whole hits are
// the currency, so the percentage rides the fraction pool the
// pure half keeps (mpBonusLanded). A blow that lands nothing
// banks nothing.
function mpLanded(landed) {
  if (!(landed > 0) || !mp.together.bonus) return landed;
  const r = mpBonusLanded(landed, mp.together.bonus, mp.bonusPool);
  mp.bonusPool = r.pool;
  return r.landed;
}

function mpSyncHud() {
  const t = $("together"), pc = $("pulsecd");
  if (t) {
    if (mp.together.count > 0) {
      t.style.display = "block";
      t.textContent = `together ×${mp.together.count} — strikes +${Math.round(mp.together.bonus * 100)}%`;
    } else t.style.display = "none";
  }
  if (pc) {
    pc.style.display = mp.connected ? "block" : "none";
    if (mp.connected) {
      const f = Math.max(0, Math.min(1,
        (performance.now() - mp.lastPulseSentAt) / MP_PULSE_COOLDOWN_MS));
      $("pulsefill").style.width = `${Math.round(f * 100)}%`;
    }
  }
}

// The per-frame step, called from animate() beside the monster
// sync: keep the connection the player asked for, ride the state
// at ~10 Hz, watch for a realm change, and keep the HUD honest.
function mpStep(now, dt) {
  const want = mp.pref && !!gameToken();
  if (want && !mp.ws && now >= mp.retryAt) mpConnect(now);
  if (!want && mp.ws) mpDisconnect();
  if (mp.connected && mp.ws) {
    if (now - mp.lastSentAt >= MP_STATE_MS) {
      mp.lastSentAt = now;
      mp.seq++;
      try {
        mp.ws.send(mpEncodeState(mp.seq,
          [state.pos.x, state.pos.y, state.pos.z], state.yaw,
          state.swingT < 1 ? "strike" : ""));
      } catch (e) { /* the close will tell */ }
    }
    if (now - mp.lastPingAt >= 10000) {
      mp.lastPingAt = now;
      try { mp.ws.send(mpEncodePing()); } catch (e) { /* the close will tell */ }
    }
    if (now - mp.lastRealmCheck >= 500) {
      mp.lastRealmCheck = now;
      if (mp.realm !== state.realm) {
        mp.realm = state.realm;
        try { mp.ws.send(mpEncodeRoom(state.realm)); } catch (e) { /* the close will tell */ }
      }
    }
  }
  if (now - mp.lastTogetherAt >= 200) {
    mp.lastTogetherAt = now;
    mp.together = mp.connected
      ? mpTogether(mp.roster, mp.house, [state.pos.x, state.pos.y, state.pos.z], now)
      : { count: 0, bonus: 0 };
    mpSyncHud();
  }
  if (mp.connected) mpSyncMeshes(now);
  mpStepRings(now);
}

// --- Open to LAN ---------------------------------------------------------
// D2 rules LAN play for the download build. The honest state of
// this build: there is no LAN transport in it at all — no socket,
// no peer machinery, nothing to open. The item is wired to this
// state object, whose only truthful answer today is "closed, and
// cannot open"; when a transport lands, openToLan is where it
// plugs in, and the menu's state line will say "open" only when
// open is a fact.
const LAN = {
  transport: null, // no LAN transport exists in this build
  open: false,
  state() { return { open: this.open, available: this.transport !== null }; },
  openToLan() {
    if (!this.transport) return { ok: false, reason: "no-transport" };
    this.open = true;
    return { ok: true };
  },
};

// --- Save the world to .phext -------------------------------------------
// worldToPhext (world.js) serializes the actual subspace — opened
// pages, marks, things, monsters, the inscription log — as a real
// phext document; this is the download door, the same shape as the
// local save copy's.
function downloadWorldPhext() {
  const r = worldToPhext(sub, {
    player: playerName, score: totalScore(sub),
    exportedAt: new Date().toISOString(),
  });
  const blob = new Blob([r.text], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nova-fox-world-${todayStr()}.phext`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  menuNote(`the world is written out — ${r.scrolls} scrolls, ${r.bytes} bytes, in the .phext file.`);
  return r;
}

// --- Merge the local game to fox.phext.io -------------------------------
// What a merge can mean here is what the shared chart holds:
// inscriptions (the mark queues), the standing, and the economy
// ledger — all append-only, all already carried by backendFlush,
// the same machinery the 20-second cycle runs. Merging overwrites
// nothing anywhere, so it needs no confirm gate; the one gate it
// does have is the platform's own: writing takes a phext.tech
// sign-in, and going to sign in is a second, deliberate click —
// never a surprise navigation out of the menu. What does NOT
// merge, because the chart holds no such thing: the local subspace
// itself (this session's pages and life) — the chart takes the
// written record of the world, not the world.
async function mergeToHosted() {
  menuNote("reaching for the shared map…");
  if (!BACKEND.probed || !BACKEND.online) await backendProbe();
  if (!BACKEND.online) {
    menuNote("can't reach fox.phext.io — nothing was merged. Your game stays whole on this machine.");
    return { merged: false, reason: "offline" };
  }
  if (!gameToken()) {
    if (!mergeArmed) {
      mergeArmed = true;
      menuNote("merging writes your marks to the shared chart under your phext.tech sign-in. Choose “Merge the local game” again to go and sign in — the game comes right back to this page.");
      return { merged: false, reason: "needs-signin" };
    }
    location.href = loginUrl();
    return { merged: false, reason: "signing-in" };
  }
  const before = marksWaiting() + ecoOutbox.length;
  await backendFlush();
  const after = marksWaiting() + ecoOutbox.length;
  const sent = before - after;
  refreshMenuStates();
  if (after === 0) {
    menuNote(sent > 0
      ? `merged — ${sent} entr${sent === 1 ? "y" : "ies"} reached the shared chart, and your standing stands there. Nothing is left waiting.`
      : "merged — there was nothing waiting; your standing stands on the shared chart.");
    return { merged: true, sent };
  }
  menuNote(`the merge stopped partway — ${sent} entr${sent === 1 ? "y" : "ies"} reached the shared chart, ${after} still waiting on this machine. Nothing was lost; merging again resumes it.`);
  return { merged: false, reason: "partial", sent, waiting: after };
}

// --- Quit -----------------------------------------------------------------
// What quitting can honestly be in a single-file build: try to
// close the window (browsers allow it only where a script opened
// the window), and otherwise land back on the title — the phext
// logo panel the game booted behind. The session's world is not
// destroyed by quitting; stepping past the title resumes it.
function quitToTitle() {
  closeMenu();
  narration.stop();
  if (document.exitPointerLock) document.exitPointerLock();
  try { window.close(); } catch (e) { /* most windows refuse */ }
  state.splash = true;
  const el = $("splash");
  if (el) el.style.display = "flex";
}

// --- Key bindings panel ---------------------------------------------------
function renderBindings() {
  const rows = BINDING_ACTIONS.map((a) => `
    <div class="setrow"><span>${a.label}</span>
    <button class="ghost bindbtn" data-action="${a.id}">${bindingCapture === a.id ? "press a key… (Esc cancels)" : keyName(BIND[a.id])}</button></div>`);
  rows.push(`
    <div class="setrow"><span>Walk — the scheme</span>
    <button class="ghost" id="bind-scheme">${state.scheme}</button></div>`);
  $("bindings-list").innerHTML = rows.join("");
}
$("bindings-list").addEventListener("click", (ev) => {
  if (ev.target.id === "bind-scheme") { $("btn-keys").click(); renderBindings(); return; }
  const b = ev.target.closest("button[data-action]");
  if (b) { bindingCapture = b.dataset.action; renderBindings(); markSelection(); }
});
$("bindings-reset").addEventListener("click", () => {
  for (const a of BINDING_ACTIONS) BIND[a.id] = a.def;
  saveBindings();
  bindingCapture = null;
  renderBindings();
  $("bindings-note").textContent = "the bindings are the defaults again.";
});
$("bindings-back").addEventListener("click", () => openPanel("menu"));

// --- Video + audio panels ---------------------------------------------------
const RENDER_SCALES = [1, 0.75, 0.5];
$("vid-scale").addEventListener("click", () => {
  const i = RENDER_SCALES.indexOf(SETTINGS.renderScale);
  SETTINGS.renderScale = RENDER_SCALES[(i + 1) % RENDER_SCALES.length];
  saveSettings();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * SETTINGS.renderScale);
  renderer.setSize(window.innerWidth, window.innerHeight);
  refreshMenuStates();
});
const VIEW_DISTANCES = [3, 4, 2];
$("vid-view").addEventListener("click", () => {
  const i = VIEW_DISTANCES.indexOf(SETTINGS.viewDistance);
  SETTINGS.viewDistance = VIEW_DISTANCES[(i + 1) % VIEW_DISTANCES.length];
  RENDER_R = SETTINGS.viewDistance; // chunk maintenance re-reads it every frame
  saveSettings();
  refreshMenuStates();
});
$("vid-full").addEventListener("click", () => {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else {
      const p = document.documentElement.requestFullscreen();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
  } catch (e) { /* fullscreen unavailable here */ }
  setTimeout(refreshMenuStates, 300);
});
$("video-back").addEventListener("click", () => openPanel("menu"));
$("aud-master").addEventListener("input", (e) => {
  SETTINGS.master = Number(e.target.value) / 100;
  saveSettings();
  applyMasterVolume();
});
$("aud-narration").addEventListener("input", (e) => {
  SETTINGS.narration = Number(e.target.value) / 100;
  saveSettings();
  applyNarrationVolume();
});
$("aud-music").addEventListener("input", (e) => {
  SETTINGS.music = Number(e.target.value) / 100;
  saveSettings();
  applyMusicVolume();
});
$("aud-mute").addEventListener("click", () => {
  $("btn-sound").click(); // the one mute, shared with the sound button
  refreshMenuStates();
});
$("audio-back").addEventListener("click", () => openPanel("menu"));

// --- The menu's own rows ----------------------------------------------------
$("btn-menu").addEventListener("click", () => toggleMenu());
// --- The feedback door (build 42, W-2) -----------------------------------
// One action from the Esc menu to the Nova Wiki's feedback page:
// the player tells us what the build did, in their own words. The
// URL is feedback.js's named constant; the epoch attached is this
// artifact's own runtime stamp (SHIP_EE), so a note always lands
// on the build that was played. No sign-in, no token: the door
// works signed out and in — the wiki keeps its own door policy.
function openFeedbackDoor() {
  window.open(feedbackUrl(SHIP_EE), "_blank", "noopener");
  menuNote("The wiki's feedback page opens in a new tab — this build's epoch rides along, so your words land on the build you played.");
}
$("menu-close").addEventListener("click", () => { closeMenu(); lockPointer(); });
$("menu-unstick").addEventListener("click", () => {
  closeMenu();
  unstickToArrival();
});
$("menu-newgame").addEventListener("click", () => {
  newGameArmed = true;
  syncMenuConfirm();
  panelFocus = { panel: "menu", index: 0 };
  markSelection();
});
$("menu-confirm-no").addEventListener("click", () => {
  newGameArmed = false;
  syncMenuConfirm();
  panelFocus = { panel: "menu", index: 0 };
  markSelection();
});
$("menu-confirm-yes").addEventListener("click", () => startNewGame());
$("menu-lan").addEventListener("click", () => {
  const r = LAN.openToLan();
  menuNote(r.ok
    ? "open to LAN — this session can be joined from the local network."
    : "Open to LAN: this build has no LAN transport yet, so nothing was opened. LAN play is ruled for the download build (D2) and is still being built.");
  refreshMenuStates();
});
$("menu-mp").addEventListener("click", () => {
  mp.pref = !mp.pref;
  LS.set(MP_LS_KEY, mp.pref);
  if (!mp.pref) mpDisconnect();
  menuNote(mp.pref
    ? "multiplayer on — your fox announces itself to its realm's room and hears who answers. Your pulse (the echolocation key) heals the friends it finds, and theirs heals you."
    : "multiplayer off — this session is solo. Nothing announces, nothing renders.");
  refreshMenuStates();
});
$("menu-savephext").addEventListener("click", () => downloadWorldPhext());
$("menu-merge").addEventListener("click", () => { mergeToHosted(); });
$("menu-keys").addEventListener("click", () => openPanel("bindings-panel"));
$("menu-video").addEventListener("click", () => openPanel("video-panel"));
$("menu-audio").addEventListener("click", () => openPanel("audio-panel"));
$("menu-collect").addEventListener("click", () => { renderCollectBook(); openPanel("collect-panel"); });
$("collect-back").addEventListener("click", () => openPanel("menu"));
$("menu-feedback").addEventListener("click", () => openFeedbackDoor());
$("menu-quit").addEventListener("click", () => quitToTitle());

// ---------- the load panel (feedback #15) --------------------------------------
// First thing on the page: the phext logo panel. The game boots
// behind it; any click or key steps it aside — the bypass is the
// whole interaction, no timer, no trap.
function dismissSplash() {
  if (!state.splash) return;
  state.splash = false;
  trailDone();
  const el = $("splash");
  if (el) el.style.display = "none";
  // F-GROK-8: the sign-in card is a splash-state surface. On the
  // splash it sits docked at the top-left (F-GAME-5 pin: left 14,
  // top 14, width 430, clear of Begin); once the splash steps
  // aside the card steps aside with it, so it never covers the
  // objective, the hearts, or the status board's status line
  // (B) in play. Starting the game is the card's own "play free"
  // choice, taken by playing. The card was presented on load and
  // stays usable for as long as the splash is up.
  dismissAuthPrompt();
}
window.__splashDismiss = dismissSplash;

// ---------- input ---------------------------------------------------------------------------

let pointerLocked = false;
// A2-MOVE (Play 1, item 4): mouse hold repeats the click. While the
// button stays down on the world, the click action fires again on
// this interval instead of demanding repeated clicks.
const MOUSE_HOLD_REPEAT_MS = 250;
let mouseHoldTimer = null;
function stopMouseHold() {
  if (mouseHoldTimer) { clearInterval(mouseHoldTimer); mouseHoldTimer = null; }
}
function lockPointer() {
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch (e) { /* pointer lock unavailable (headless); keys still play */ }
}
document.addEventListener("pointerlockchange", () => {
  const wasLocked = pointerLocked;
  pointerLocked = document.pointerLockElement === renderer.domElement;
  if (!pointerLocked) stopMouseHold(); // A2-MOVE item 4: the hold ends with the lock
  // EE 995 (item 2): while pointer-locked the browser reserves
  // Esc for itself — the keydown never reaches the page; the lock
  // simply ends, and the menu (complete since demo13) never got
  // its key. So the unlock IS the player's Esc: answer it with
  // the menu. The menu's back-to-the-world row re-locks (below),
  // and the touch menu button never needed the lock at all.
  if (wasLocked && !pointerLocked && !state.splash && !menuIsOpen() &&
      !nfCon.open && !bindingCapture) {
    openPanel("menu");
  }
});
document.addEventListener("mousemove", (e) => {
  if (state.flute) {
    // The spectral flute (v5, feedback #6): drag distance becomes
    // pitch — drag up to climb the eleven notes, and every note
    // sounds through playNote, so a dragged tune travels exactly
    // like a keyed one.
    const dy = pointerLocked ? (e.movementY || 0) : (e.clientY - state.flute.lastClientY);
    state.flute.lastClientY = e.clientY;
    state.flute.travel += dy;
    const band = Math.max(1, Math.min(11, 1 + Math.round(-state.flute.travel / 26)));
    if (band !== state.flute.band) {
      state.flute.band = band;
      playNote(band);
      fluteSnare(); // P-4: the flute, heard — things of the dark in earshot slow
    }
  }
  if (!pointerLocked) return;
  state.yaw -= e.movementX * 0.0023 * state.gravDir;
  state.pitch -= e.movementY * 0.0023 * state.gravDir;
  state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch));
});
// A click does what the moment asks (v5, feedback #3): the memory
// screen if that is what you are looking at, a strike if a thing of
// the dark is in reach -- and otherwise the chisel, so shaping is
// one click away like everything else. Returns true when the click
// opened a panel (a hold must not repeat past that).
function canvasClickAction() {
  if (introScreenAimed()) { openIntroViewer(); return true; }
  if (tellingDoorAimed()) { toggleIdeas(true); return true; }
  if (craftingTableAimed()) { toggleCrafting(true); return true; }
  if (viewportAimed()) { useViewport(viewportAimed()); return true; }
  if (!tryStrike()) tryChisel();
  return false;
}
document.addEventListener("mousedown", (e) => {
  sfx.unlock();
  if (state.viewportLook) { endViewportLook(); return; }
  if (state.splash) {
    dismissSplash();
    // A2-MOVE (Play 1, item 1): a first click on the world takes the
    // helm too -- the splash click is not spent for nothing.
    if (e.target === renderer.domElement) lockPointer();
    return;
  }
  if (e.button === 2) { gestureBegin(e); return; }
  if (e.button === 0 && e.shiftKey && e.target === renderer.domElement) {
    state.flute = { travel: 0, lastClientY: e.clientY, band: null };
    return;
  }
  if (e.target === renderer.domElement) {
    if (!pointerLocked) {
      lockPointer();
    } else if (e.button === 0) {
      // A2-MOVE (Play 1, item 4): the click lands now, and HOLDING
      // the button keeps clicking on MOUSE_HOLD_REPEAT_MS until
      // release (or until a click opens a panel). This supersedes
      // the EE 1037 mouse charge on this path; the strike key's
      // hold-to-charge is unchanged.
      stopMouseHold();
      if (!canvasClickAction()) {
        mouseHoldTimer = setInterval(() => {
          if (!pointerLocked || state.splash || menuIsOpen()) { stopMouseHold(); return; }
          if (canvasClickAction()) stopMouseHold();
        }, MOUSE_HOLD_REPEAT_MS);
      }
    }
  }
});
document.addEventListener("mouseup", (e) => {
  if (e.button === 0) state.flute = null;
  if (e.button === 0) stopMouseHold(); // A2-MOVE item 4: release ends the repeated clicks
  if (e.button === 0) chargeEnd(); // EE 1037 (item 4)
});
document.addEventListener("contextmenu", (e) => {
  if (e.target === renderer.domElement) e.preventDefault();
});

// ---------- mouse gestures: the second instrument (feedback #5) ---------------
// Hold the right mouse button and draw. Three shapes, taught by the
// guide, deliberately coarse so a shaky hand still lands them:
//   triangle -> the bridge tune (cross, or cross home)
//   circle   -> home to Arrival, from anywhere on the page
//   diamond  -> a far page (a chord drawn from the stroke itself)
// Classification is by closedness + corner count on the normalized
// path — a $1-style recognizer reduced to what these three need.
const gesture = { active: false, pts: [], acc: { x: 0, y: 0 } };
function gestureBegin(e) {
  gesture.active = true;
  gesture.pts = [pointerLocked ? { x: 0, y: 0 } : { x: e.clientX, y: e.clientY }];
  gesture.acc = { x: 0, y: 0 };
}
document.addEventListener("mousemove", (e) => {
  if (!gesture.active) return;
  let x, y;
  if (pointerLocked) {
    gesture.acc.x += e.movementX || 0;
    gesture.acc.y += e.movementY || 0;
    x = gesture.acc.x; y = gesture.acc.y;
  } else {
    x = e.clientX; y = e.clientY;
  }
  const last = gesture.pts[gesture.pts.length - 1];
  if (!last || Math.hypot(x - last.x, y - last.y) > 5) gesture.pts.push({ x, y });
});
document.addEventListener("mouseup", (e) => {
  if (e.button !== 2 || !gesture.active) return;
  gesture.active = false;
  const shape = classifyStroke(gesture.pts);
  gesture.pts = [];
  if (!shape) return;
  resolveGestureShape(shape);
});
// What a drawn shape DOES — one path for the right mouse and for
// the touch draw (2026-11-26), so a shape means the same thing
// however it was drawn.
function resolveGestureShape(shape) {
  state.gestureUsed = true;
  if (shape === "triangle") {
    toast("You drew the bridge tune: 1, 4, 9.", 4000);
    playChord([...BRIDGE_CHORD]);
  } else if (shape === "circle") {
    sfx.portal();
    flashPortal();
    sub.log("gesture", realmName(state.realm), "a circle drawn — home to Arrival");
    respawnAtArrival();
    toast("The circle carries you home to Arrival.", 4000);
  } else if (shape === "diamond") {
    // A chord drawn from the stroke: its own length seeds the tune,
    // so the same drawing tends to find the same page.
    let h = 0;
    for (const pt of gesture._raw || []) h = (h * 31 + ((pt.x | 0) * 7 + (pt.y | 0))) >>> 0;
    const notes = new Set();
    let k = h || 12345;
    while (notes.size < 3) { notes.add(((k >>> 0) % 11) + 1); k = (k >>> 3) + 7; }
    toast("You drew a diamond — a far-off place answers.", 4000);
    playChord([...notes].sort((a, b) => a - b));
  }
  guideNotify("gesture");
  syncHud();
}
function classifyStroke(pts) {
  if (!pts || pts.length < 6) return null;
  gesture._raw = pts;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, len = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
  }
  const w = maxX - minX, h = maxY - minY;
  if (Math.max(w, h) < 40 || len < 120) return null; // too small to mean it
  const gap = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y);
  const closed = gap < 0.3 * Math.max(w, h) + 18;
  if (!closed) return null;
  // Corners: walk the path in strides — INCLUDING the closing
  // segment back to the start, since a closed shape's first vertex
  // is a corner too — and count sharp direction changes, with a
  // one-step refractory so a shaky vertex counts once. A circle's
  // turning is spread thin (no single stride turns sharply); a
  // triangle turns hard exactly 3 times; a diamond, 4.
  const path = [...pts, pts[0]];
  let corners = 0;
  const stride = Math.max(1, Math.floor(path.length / 28));
  let prevDir = null, refractory = 0, firstDir = null, lastIdx = 0;
  for (let i = stride; i < path.length; i += stride) {
    const a = path[i - stride], b = path[i];
    const dir = Math.atan2(b.y - a.y, b.x - a.x);
    if (firstDir === null) firstDir = dir;
    if (prevDir !== null) {
      let d = Math.abs(dir - prevDir);
      if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > 0.8 && refractory === 0) { corners++; refractory = 1; }
      else if (refractory > 0) refractory--;
    }
    prevDir = dir;
    lastIdx = i;
  }
  // Closing sample: if the strided walk stopped short of the
  // appended start point, take one final direction into it (a
  // zero-length hop carries no direction and is skipped), through
  // the same comparison/refractory logic — so the closing edge's
  // direction is the true last-edge direction.
  if (lastIdx !== path.length - 1) {
    const a = path[lastIdx], b = path[path.length - 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 0) {
      const dir = Math.atan2(b.y - a.y, b.x - a.x);
      if (prevDir !== null) {
        let d = Math.abs(dir - prevDir);
        if (d > Math.PI) d = 2 * Math.PI - d;
        if (d > 0.8 && refractory === 0) { corners++; refractory = 1; }
        else if (refractory > 0) refractory--;
      }
      prevDir = dir;
    }
  }
  // Seam turn: the walk is cyclic — count the turn at the start
  // point between the closing edge (prevDir) and the first edge
  // (firstDir), under the identical wrap, threshold, and refractory
  // rules. A mid-edge start is near-collinear there and counts
  // nothing; a vertex start counts that vertex's true turn once.
  if (prevDir !== null && firstDir !== null) {
    let d = Math.abs(prevDir - firstDir);
    if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > 0.8 && refractory === 0) corners++;
  }
  if (corners <= 2) return "circle";
  if (corners === 3) return "triangle";
  return "diamond";
}
// The jump, one verb for every input path (Space, the touch
// button) — the guide's until() hears it the same way either way.
function doJump() {
  if (state.onGround && !state.dead) {
    state.vel.y = 8.8 * state.gravDir;
    state.onGround = false;
    state.jumped++;
    sfx.jump(); humNoteFoxAction();
    banterAirStart = performance.now();
    banterAirX = state.pos.x; banterAirY = state.pos.y; banterAirZ = state.pos.z;
    banterAirFired = false;
    banterFire({ type: "jump",
      pauseBeforeMs: banterLastPauseMs,
      sincePauseEndMs: banterPauseEndAt > 0 ? performance.now() - banterPauseEndAt : Infinity });
    guideNotify("jump");
  }
}
document.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) {
    e.preventDefault();
  }
  // Typing in the telling door's fields is typing: no game verb
  // fires from inside them (a title with an "i" in it must not
  // shut the door it is being written at).
  if (e.target && (e.target.id === "idea-title" || e.target.id === "idea-body")) {
    if (e.code === "Escape") e.target.blur();
    return;
  }
  // F-GAME-57/58: while looking through a viewport, any key puts the look down.
  if (state.viewportLook) { endViewportLook(); return; }
  sfx.unlock(); // F-GROK-11: the same press that steps the splash aside and unlocks the narration also unlocks the synthesized audio
  if (state.splash) dismissSplash(); // any key steps the panel aside (#15) -- A2-MOVE (Play 1, item 1): and the SAME press still counts below, so a movement key held from spawn actually moves the fox
  // F-GAME-93 (EE 1610): F1 toggles the aggro diagnostic. It is
  // bound to nothing else (checked free against BIND, the note
  // rows and the keydown switch) and is reserved above, so no
  // remapped verb can take it. The browser's help default is
  // preventDefaulted, and the press is spent here -- no game verb
  // fires from it, held keys untouched.
  if (e.code === "F1") { e.preventDefault(); toggleAggroDiag(); return; }
  // The Esc menu's key capture (2026-11-26): while a binding waits
  // for its key, the next keydown IS the answer — Escape cancels,
  // a reserved key is refused with its reason, anything else is
  // assigned (swapping with whatever held it).
  if (bindingCapture) {
    e.preventDefault();
    if (e.code !== "Escape") {
      const why = RESERVED_BIND_CODES[e.code];
      if (why) {
        $("bindings-note").textContent = `${keyName(e.code)} ${why}.`;
      } else {
        setBinding(bindingCapture, e.code);
        $("bindings-note").textContent = "";
      }
    }
    bindingCapture = null;
    renderBindings();
    markSelection();
    return;
  }
  // While a menu panel is up, the keyboard works the menu.
  if (menuIsOpen()) { handleMenuKey(e); return; }
  keys.add(e.code); // A2-MOVE (Play 1, item 1): registered BEFORE the repeat guard, so a held key whose first press was spent dismissing the splash still walks
  if (e.repeat) return;
  if (state.dialOpen && (e.code === "Slash" || e.code === "Escape" || e.code === "Enter"
      || e.code === "BracketRight" || e.code === "Backslash")) {
    e.preventDefault();
    if (e.code === "Escape") { toggleDial(false); return; }
    if (e.code === "Enter") { dialLock(); return; }
    if (e.code === "BracketRight") { dialLetterGap(); return; }
    if (e.code === "Backslash") { dialWordGap(); return; }
    if (e.code === "Slash") { state.dialDownAt = performance.now(); return; }
  }
  // A2-MOVE (Play 1, item 1): ArrowLeft/Right no longer snap the yaw
  // (0.32 rad per press, fighting the mouse-look) -- they strafe in
  // updatePlayer, exactly like the scheme's own left/right keys.
  if (e.code in NUMBER_KEYS) return playNote(NUMBER_KEYS[e.code]);
  if (e.code === "KeyW") {
    // W walks. It is also note 2 on the letter row — a quick TAP
    // (not a stride) sounds it; see the keyup handler.
    wTap = { t: performance.now(), x: state.pos.x, z: state.pos.z };
    return;
  }
  // In the AWEF scheme, E is a walking key, not a note (feedback #5).
  if (state.scheme === "AWEF" && e.code === "KeyE") return;
  // The telling door (demo8): I opens it from anywhere. (The
  // letter row's note 8 keeps its number-row key, Digit8.)
  if (e.code === "KeyI") { toggleIdeas(); return; }
  const li = LETTER_KEYS.indexOf(e.code);
  if (li >= 0) return playNote(li + 1);
  // The remappable verbs consult the binding store (Esc menu, 2026-11-26).
  if (e.code === BIND.jump) { doJump(); return; }
  if (e.code === BIND.flip) { flipGravityHere(); return; }
  if (e.code === BIND.pulse) { mpPulse(); return; }
  if (e.code === BIND.strike) {
    // Crafting tables (EE ~1395): F while facing a table uses the
    // table — the fixture interaction, in the telling door's idiom.
    if (craftingTableAimed()) { toggleCrafting(true); return; }
    if (viewportAimed()) { useViewport(viewportAimed()); return; }
    // F-GROK-7: in AWEF, F walks forward AND is the strike binding.
    // The press strikes when a thing of the dark is already in
    // strike reach (strikeTarget -- the same targeting the blow
    // itself uses), and walks on when there is nothing to hit, so
    // an AWEF fox is never without a keyboard strike and a walking
    // press is never spent on a swing at air. The click strikes too.
    const awefWalkStrike = state.scheme === "AWEF" && BIND.strike === "KeyF";
    if (!awefWalkStrike || strikeTarget()) {
      // EE 1037 (item 4): the tap lands now, as it always has; the
      // HOLD is the charge — release past the gather fires charged.
      if (!e.repeat) { tryStrike(); chargeBegin(); }
    }
    return;
  }
  if (e.code === BIND.chisel || e.code === "KeyX") { tryChisel(); return; }
  if (e.code === BIND.place) { tryPlace(); return; }
  if (e.code === BIND.matCycle) { cycleMaterial(1); return; }
  if (e.code === BIND.brushDown) { cycleBrush(-1); return; }
  if (e.code === BIND.brushUp) { cycleBrush(1); return; }
  if (e.code === BIND.lamp) { toggleLamp(); return; }
  if (e.code === BIND.workshopLights) { toggleWorkshopLights(); return; }
  if (e.code === BIND.board) { toggleBoard(); return; }
  if (e.code === BIND.realms) { toggleRealms(); return; }
  if (e.code === BIND.log) {
    const el = $("readout");
    el.style.display = el.style.display === "none" ? "block" : "none";
    return;
  }
  if (e.code === BIND.equip) { equipWeapon(); return; }
  if (e.code === BIND.fly) { toggleFlight(); return; }
  if (e.code === BIND.dash) { tryDash(); return; }
  if (e.code === BIND.feint) { tryFeint(); return; }
  if (e.code === BIND.shapeStrike) { tryShapeStrike(); return; }
  if (e.code === BIND.sandMelt) { trySandMelt(); return; }
  switch (e.code) {
    case "Escape":
      humHush();
      if (state.introOpen) closeIntroViewer(); else toggleMenu();
      break;
    case "KeyC": case "KeyX": tryChisel(); break;
    case "Comma": cycleBrush(-1); break;
    case "Period": cycleBrush(1); break;
    case "KeyV": toggleLamp(); break;
    case "KeyN": toggleFoxVision(); break;
    case "Escape":
      if (state.introOpen) closeIntroViewer();
      if ($("ideas").style.display === "block") toggleIdeas(false);
      break;
    case "KeyB": toggleBoard(); break;
    case "KeyM": case "Tab": toggleRealms(); break;
    case "KeyL": {
      const el = $("readout");
      el.style.display = el.style.display === "none" ? "block" : "none";
      break;
    }
  }
});
let wTap = null;
document.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Slash" && state.dialDownAt) {
    const ms = performance.now() - state.dialDownAt;
    state.dialDownAt = 0;
    if (state.dialOpen) dialTap(classifyTap(ms));
  }
  if (e.code === BIND.strike) chargeEnd(); // EE 1037 (item 4)
  if (e.code === "KeyW" && wTap) {
    const held = performance.now() - wTap.t;
    const dist = Math.hypot(state.pos.x - wTap.x, state.pos.z - wTap.z);
    wTap = null;
    if (held < 200 && dist < 0.5) playNote(2);
  }
});
document.querySelectorAll(".notepad").forEach((el) => {
  el.addEventListener("click", () => playNote(Number(el.dataset.note) + 1));
  // A pad answers a touch directly, like every touch control
  // (2026-11-26 phone fix): click synthesis after a touch is the
  // browser's courtesy, not a contract — and a tune is three taps
  // that must each land. preventDefault keeps the tap from ALSO
  // arriving as a click, so the note sounds exactly once.
  el.addEventListener("touchstart", (e) => {
    e.preventDefault();
    sfx.unlock();
    if (state.splash) { dismissSplash(); return; }
    playNote(Number(el.dataset.note) + 1);
  }, { passive: false });
});
$("btn-realms").addEventListener("click", () => toggleRealms());
// Portal panel rows (item 4): a click — or Enter on a focused row —
// brings that realm's portal up where the fox stands.
$("realms-list").addEventListener("click", (e) => {
  const row = e.target.closest("[data-portal]");
  if (!row) return;
  toggleRealms(false);
  openRift({ type: "realm", realmId: row.dataset.portal });
});
$("realms-list").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const row = e.target.closest("[data-portal]");
  if (!row) return;
  toggleRealms(false);
  openRift({ type: "realm", realmId: row.dataset.portal });
});
$("btn-board").addEventListener("click", () => toggleBoard());
$("btn-crafting-close").addEventListener("click", () => toggleCrafting(false));
$("btn-auth-dismiss").addEventListener("click", () => dismissAuthPrompt());
$("btn-auth-sso").addEventListener("click", () => { location.href = loginUrl(); });
$("btn-auth-code").addEventListener("click", () => submitAuthCode());
$("btn-login-save").addEventListener("click", () => {
  if (gameToken()) { saveNote("you're signed in — your marks save to the shared map as you make them."); return; }
  saveNote("taking you to sign in — your record and waiting marks stay on this machine and save when you get back.");
  location.href = loginUrl();
});
$("btn-save-local").addEventListener("click", () => downloadLocalSave());
$("btn-redeem").addEventListener("click", () => redeemKeyFromField());
$("purse").addEventListener("click", () => toggleBoard()); // EE 1034 (item 4): the purse opens the board
$("btn-buy-gift").addEventListener("click", () => buyGiftFromPanel());
$("btn-convert").addEventListener("click", () => convertFromPanel());
$("btn-solver").addEventListener("click", () => { if (solverSession.running) solverStop(); else solverStart(); });
$("btn-handdown").addEventListener("click", () => handdownFromPanel());
$("board-shop").addEventListener("click", (ev) => {
  const b = ev.target.closest("button[data-rung]");
  if (b) buyRungFromPanel(b.dataset.rung);
});
$("board-materials").addEventListener("click", (ev) => {
  const b = ev.target.closest("button[data-sell]");
  if (b) sellMaterialFromPanel(+b.dataset.sell, b.dataset.n === "all" ? "all" : +b.dataset.n);
});
$("btn-load-local").addEventListener("click", () => $("file-load-local").click());
$("file-load-local").addEventListener("change", (e) => {
  if (e.target.files && e.target.files[0]) loadLocalSave(e.target.files[0]);
});
$("btn-guide").addEventListener("click", () => {
  if (state.guideDone) { state.guideDone = false; state.guideStep = GUIDE.length - 2; saveGuide(); }
  renderGuide();
});
$("btn-sound").addEventListener("click", (e) => {
  sfx.muted = !sfx.muted;
  applyMasterVolume();
  if (sfx.muted) narration.stop(); // sound off means the voice too
  e.target.textContent = sfx.muted ? "sound: off" : "sound: on";
});
$("btn-extras").textContent = state.extras ? "extras: on" : "extras: off";
$("btn-extras").addEventListener("click", (e) => {
  state.extras = !state.extras;
  document.body.classList.toggle("extras", state.extras);
  saveCtlPrefs();
  e.target.textContent = state.extras ? "extras: on" : "extras: off";
});
$("btn-log").addEventListener("click", () => {
  const el = $("readout");
  el.style.display = el.style.display === "none" ? "block" : "none";
});
syncSchemeControls();
$("btn-keys").addEventListener("click", () => {
  setScheme(otherScheme(state.scheme));
  toast(state.scheme === "AWEF"
    ? "Keys: A W E F — F walks forward in this scheme, and strikes when a monster is in reach; the click strikes too."
    : "Keys: W A S D.", 4000);
});
// The same choice on the title panel (demo19): the splash is where a
// player first lands, so the scheme can be set before the first
// step is taken. The press is claimed at the button — mousedown and
// touchstart are stopped here so the document's any-press-steps-
// aside handlers never see it, and the click itself is stopped so
// the panel's own click-to-dismiss never fires. Setting the scheme
// must not start the game by accident.
{
  const schemeBtn = $("btn-scheme-splash");
  if (schemeBtn) {
    schemeBtn.addEventListener("mousedown", (e) => e.stopPropagation());
    schemeBtn.addEventListener("touchstart", (e) => e.stopPropagation(),
      { passive: true });
    schemeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setScheme(otherScheme(state.scheme));
      toast(state.scheme === "AWEF"
        ? "Keys: A W E F — F walks forward in this scheme, and strikes when a monster is in reach; the click strikes too."
        : "Keys: W A S D.", 4000);
    });
  }
}
// The version (2026-11-26): the ship stamp speaks two ways, both
// from the one SHIP_EE above. The number stands on screen at all
// times in #ee-line, on the title's own line in the title
// cluster — Will ruled it always visible for play testing, so it
// never rides the extras toggle and never waits for a hover. The full
// reading stays as hover text on the standing realm title: a
// mouse resting on the title fades the tip in beneath the
// cluster, in the game's own floating dress; on touch, a tap on
// the title toggles it (the tap is claimed here, so it never
// falls through to the world's tap-as-click).
$("ver-line1").textContent = `Nova Fox — EE ${SHIP_EE}`;
renderShipLog();
$("ee-line").textContent = `EE ${SHIP_EE}`;
{
  const title = $("realm-big"), top = $("topcenter");
  title.addEventListener("mouseenter", () => top.classList.add("ver-on"));
  title.addEventListener("mouseleave", () => top.classList.remove("ver-on"));
  title.addEventListener("touchstart", (e) => {
    e.preventDefault();
    e.stopPropagation();
    top.classList.toggle("ver-on");
  }, { passive: false });
}
$("splash").addEventListener("click", () => dismissSplash());
$("intro-close").addEventListener("click", () => closeIntroViewer());
$("intro-viewer").addEventListener("click", (e) => {
  if (e.target === $("intro-viewer")) closeIntroViewer();
});
// F-1: an advance input cuts the line being spoken — clicking
// Joy's lines, or Enter while her panel stands, skips the current
// guide line's display and voice together.
$("guide-lines").addEventListener("click", () => { narration.skipLine(); });
$("guide-lines").addEventListener("click", () => { humHush(); });
document.addEventListener("keydown", (e) => {
  if (e.code !== "Enter") return;
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  humHush();
  const panel = $("guide");
  if (panel && panel.style.display !== "none" && !state.guideDone) narration.skipLine();
});
$("guide-btn").addEventListener("click", () => {
  const step = guideCurrent();
  if (step && step.action === "helm") {
    sfx.unlock();
    lockPointer();
  }
  if (step && step.button) guideAdvance();
});
$("guide-dismiss").addEventListener("click", () => {
  state.guideDone = true;
  saveGuide();
  narration.stop(); // exploring on your own means Emise stops talking
  banterGoLive(); // — and Joy's ambient voice starts
  renderGuide();
  syncHud();
});

// ---------- touch: a way to play without keys (2026-11-26) -------------------
// Will: "mobile needs a way to play." Every verb the keyboard and
// mouse own has a touch form, in the game's own idioms:
//   - the stick walks: it presses the scheme's own key codes into
//     the same `keys` set the keyboard fills, so WASD/AWEF, the
//     guide's until()s and the physics all just work;
//   - a drag on the world looks, exactly as the pointer-locked
//     mouse does, at a touch's shorter throw;
//   - a TAP on the world is the click: the memory screen if that
//     is what you face, a strike if a dark thing is in reach, the
//     chisel otherwise — the mousedown path's own rule;
//   - the round buttons carry jump / strike / chisel / flip /
//     run (hold) / lamp / brush both ways;
//   - DRAW arms the second instrument: the next drag on the world
//     is a stroke, classified on release by the same recognizer
//     and resolved by the same path as the right-mouse drawing;
//   - FLUTE arms the spectral flute: the next vertical drag
//     sounds the notes it crosses, through playNote like the
//     shift-drag;
//   - the instrument pads were always tappable and stay the way
//     tunes are played; the panels (board, realms, Emise, log)
//     are buttons already.
// The layer shows only on touch devices (page CSS: a coarse
// pointer, or body.touch once a real touch is felt) and no
// handler here touches a mouse or keyboard event, so desktop
// play is undisturbed. Desktop holds a modifier while it drags
// (right mouse, shift); a touch ARMS its verb with a tap and the
// next drag spends it — the one-finger form of the same verbs.
const touch = {
  mode: null, // null | "draw" | "flute" — an armed one-drag verb
  lookId: null, lookX: 0, lookY: 0, lookT: 0, lookMoved: 0,
  stickId: null,
};
window.addEventListener("touchstart", () => {
  document.body.classList.add("touch");
}, { capture: true, once: true });

function stickCodes() {
  return state.scheme === "AWEF"
    ? { f: "KeyF", b: "KeyA", l: "KeyW", r: "KeyE" }
    : { f: "KeyW", b: "KeyS", l: "KeyA", r: "KeyD" };
}
function stickSet(dx, dy) {
  const mv = stickCodes();
  for (const c of [mv.f, mv.b, mv.l, mv.r]) keys.delete(c);
  if (dy < -0.35) keys.add(mv.f);
  if (dy > 0.35) keys.add(mv.b);
  if (dx < -0.35) keys.add(mv.l);
  if (dx > 0.35) keys.add(mv.r);
  $("stick-knob").style.transform =
    `translate(calc(-50% + ${Math.round(dx * 30)}px), calc(-50% + ${Math.round(dy * 30)}px))`;
}
function stickEnd() {
  if (touch.stickId === null) return;
  touch.stickId = null;
  const mv = stickCodes();
  for (const c of [mv.f, mv.b, mv.l, mv.r]) keys.delete(c);
  $("stick-knob").style.transform = "translate(-50%, -50%)";
}
function stickPoint(t) {
  const r = $("stick").getBoundingClientRect();
  return {
    dx: Math.max(-1, Math.min(1, (t.clientX - (r.left + r.width / 2)) / (r.width / 2))),
    dy: Math.max(-1, Math.min(1, (t.clientY - (r.top + r.height / 2)) / (r.height / 2))),
  };
}
$("stick").addEventListener("touchstart", (e) => {
  e.preventDefault();
  sfx.unlock();
  if (state.splash) { dismissSplash(); return; }
  const t = e.changedTouches[0];
  touch.stickId = t.identifier;
  const p = stickPoint(t);
  stickSet(p.dx, p.dy);
}, { passive: false });
$("stick").addEventListener("touchmove", (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier !== touch.stickId) continue;
    const p = stickPoint(t);
    stickSet(p.dx, p.dy);
  }
}, { passive: false });
$("stick").addEventListener("touchend", (e) => {
  for (const t of e.changedTouches) if (t.identifier === touch.stickId) stickEnd();
});
$("stick").addEventListener("touchcancel", stickEnd);

// The world itself: look-drag, tap-as-click, and the armed verbs.
// A touch belongs to the world unless it lands inside one of the
// interactive subtrees (the touch layer itself, the bars and
// panels that carry buttons and pads) — naming the exceptions
// rather than the one canvas element keeps the drag surface the
// whole screen on real devices, HUD text included.
const TOUCH_UI = "#touchui, #bottombar, #bottomright, #readout, " +
  "#board, #realms, #subspace, #intro-viewer, #login-screen, " +
  "#nfconsole, #speedrun, #menu, #bindings-panel, #video-panel, " +
  "#audio-panel, #ideas, #crafting";
document.addEventListener("touchstart", (e) => {
  if (e.target.closest && e.target.closest(TOUCH_UI)) return;
  e.preventDefault();
  sfx.unlock();
  if (state.splash) { dismissSplash(); return; }
  const t = e.changedTouches[0];
  touch.lookId = t.identifier;
  touch.lookX = t.clientX; touch.lookY = t.clientY;
  touch.lookT = performance.now(); touch.lookMoved = 0;
  if (touch.mode === "draw") {
    gesture.active = true;
    gesture.pts = [{ x: t.clientX, y: t.clientY }];
    gesture.acc = { x: 0, y: 0 };
  } else if (touch.mode === "flute") {
    state.flute = { travel: 0, lastClientY: t.clientY, band: null };
  }
}, { passive: false });
document.addEventListener("touchmove", (e) => {
  if (touch.lookId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier !== touch.lookId) continue;
    e.preventDefault();
    const dx = t.clientX - touch.lookX, dy = t.clientY - touch.lookY;
    touch.lookX = t.clientX; touch.lookY = t.clientY;
    touch.lookMoved += Math.abs(dx) + Math.abs(dy);
    if (touch.mode === "draw" && gesture.active) {
      const last = gesture.pts[gesture.pts.length - 1];
      if (!last || Math.hypot(t.clientX - last.x, t.clientY - last.y) > 5) {
        gesture.pts.push({ x: t.clientX, y: t.clientY });
      }
    } else if (touch.mode === "flute" && state.flute) {
      // The mouse flute's own arithmetic, fed by the finger.
      state.flute.travel += dy;
      const band = Math.max(1, Math.min(11, 1 + Math.round(-state.flute.travel / 26)));
      if (band !== state.flute.band) {
        state.flute.band = band;
        playNote(band);
        fluteSnare(); // P-4: the flute, heard — things of the dark in earshot slow
      }
    } else if (touch.mode === null) {
      state.yaw -= dx * 0.0048 * state.gravDir;
      state.pitch -= dy * 0.0048 * state.gravDir;
      state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch));
    }
  }
}, { passive: false });
document.addEventListener("touchend", (e) => {
  if (touch.lookId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier !== touch.lookId) continue;
    touch.lookId = null;
    if (touch.mode === "draw" && gesture.active) {
      gesture.active = false;
      const shape = classifyStroke(gesture.pts);
      gesture.pts = [];
      setTouchMode(null);
      if (shape) resolveGestureShape(shape);
    } else if (touch.mode === "flute") {
      state.flute = null;
      setTouchMode(null);
    } else if (touch.mode === null &&
               performance.now() - touch.lookT < 300 && touch.lookMoved < 10) {
      // A tap is the click (see the header): screen, strike, chisel.
      if (introScreenAimed()) { openIntroViewer(); return; }
      if (tellingDoorAimed()) { toggleIdeas(true); return; }
      if (craftingTableAimed()) { toggleCrafting(true); return; }
      if (viewportAimed()) { useViewport(viewportAimed()); return; }
      if (!tryStrike()) tryChisel();
    }
  }
});
document.addEventListener("touchcancel", () => {
  touch.lookId = null;
  if (gesture.active) { gesture.active = false; gesture.pts = []; }
  if (state.flute && touch.mode === "flute") state.flute = null;
  if (touch.mode) setTouchMode(null);
  stickEnd();
});

function setTouchMode(mode) {
  touch.mode = mode;
  $("t-draw").classList.toggle("on", mode === "draw");
  $("t-flute").classList.toggle("on", mode === "flute");
}
function tBtn(id, fn) {
  $(id).addEventListener("touchstart", (e) => {
    e.preventDefault();
    sfx.unlock();
    if (state.splash) { dismissSplash(); return; }
    fn();
  }, { passive: false });
}
tBtn("t-jump", () => doJump());
tBtn("t-strike", () => { tryStrike(); });
tBtn("t-chisel", () => { tryChisel(); });
tBtn("t-place", () => { tryPlace(); });
tBtn("t-flip", () => flipGravityHere());
tBtn("t-dial", () => toggleDial());
tBtn("t-lamp", () => toggleLamp());
tBtn("t-vision", () => toggleFoxVision());
tBtn("t-brushdn", () => cycleBrush(-1));
tBtn("t-brushup", () => cycleBrush(1));
tBtn("t-draw", () => setTouchMode(touch.mode === "draw" ? null : "draw"));
tBtn("t-flute", () => setTouchMode(touch.mode === "flute" ? null : "flute"));
$("t-run").addEventListener("touchstart", (e) => {
  e.preventDefault();
  sfx.unlock();
  if (state.splash) { dismissSplash(); return; }
  keys.add("ShiftLeft");
  $("t-run").classList.add("on");
}, { passive: false });
const runOff = () => {
  keys.delete("ShiftLeft");
  $("t-run").classList.remove("on");
};
$("t-run").addEventListener("touchend", runOff);
$("t-run").addEventListener("touchcancel", runOff);

// ---------- the frame loop ---------------------------------------------------------------------

function eyePos() {
  const up = state.gravDir > 0 ? 1 : -1;
  return new THREE.Vector3(state.pos.x, state.pos.y + up * 1.62, state.pos.z);
}

let lastT = performance.now();
let questWasDone = false;
let inDungeonBefore = false;
function animate() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (!state.dead && !state.viewportLook) updatePlayer(dt);
  if (state.transit) transitStep(now, dt); // EE 995: walking the passage
  else if (!state.dead) riftStep(now, dt);
  if (!state.dead) viewportStep(now);
  updateInvertFx(now);
  // Fox Vision is a Hall sense: leaving the Hall puts it down,
  // silently, the same quiet with which it refused to wake outside.
  if (state.foxVision && !playerInHall()) state.foxVision = false;
  banterObserveTick(now);
  stepThermal(now); // XS-1 (F-GAME-77): the thermal field rides the frame
  humTick(now);
  chunkMaintenance();
  syncMonsterMeshes(dt);
  syncGummyMeshes(dt); // wg9: gummy bears render from their own roll
  syncCollectMeshes(); // EE 1348: the cast stands in their realms
  collectTick(); // EE 1348: approaching a character plays the meeting
  syncGiverMeshes(); // EE 1576: the quest givers stand in their realms
  giverTick(); // EE 1576: approaching a quest giver offers / completes
  mpStep(now, dt); // MP-1: the room, the foxes in it, the pulse
  syncItemMeshes(now);
  stepJoy(now, dt); // EE 995 (item 8): Joy keeps her place
  stepStoneHeart(now); // EE 1037 (item 1): the Heart breathes at the stone
  stepExoDreams(now, dt); // EE 1037 (items 2+4): hall air, charge, skills
  stepWaypoint(now); // EE 1023 (item 6): the way to the Hall
  formStep(dt);
  // The swing arc (feedback #2): a bright wedge sweeping the view
  // for a quarter second — the blow is something you SEE.
  // EE 1023 (item 5): with the Small Sword in hand, the SWORD is
  // what you see — a held blade that lifts and sweeps on the same
  // clock; the wedge stands down for it.
  if (swoosh) {
    if (state.swingT < 1) {
      state.swingT = Math.min(1, state.swingT + dt / 0.26);
      if (state.weapon === "sword" && swordView) {
        swoosh.visible = false;
        swordView.visible = true;
        const t = state.swingT, lift = Math.sin(t * Math.PI);
        swordView.rotation.z = -0.6 - lift * 1.05;
        swordView.rotation.x = 0.6 - t * 0.8;
        swordView.position.y = -0.46 + lift * 0.2;
      } else {
        if (swordView) swordView.visible = false;
        swoosh.visible = true;
        swoosh.rotation.z = -0.7 + state.swingT * 1.9;
        swoosh.material.opacity = 0.75 * (1 - state.swingT);
        const sc = (state.weapon === "lance" ? 1.5 : 1) * (state.swingCharged ? 1.35 : 1);
        swoosh.scale.setScalar(sc * ATTACK_ANIM_SCALE * (0.8 + state.swingT * 0.5)); // F-GAME-83: the arc at half size
      }
    } else {
      swoosh.visible = false;
      if (swordView) swordView.visible = false;
    }
  }
  // The ward, stated while it holds (feedback #4).
  const wardEl = $("wardline");
  if (wardEl) {
    const w = isWarded() && !state.dead;
    wardEl.style.display = w ? "block" : "none";
    if (w) wardEl.textContent = !state.firstJumpDone
      ? "🛡 safe — nothing can hurt you until your first jump lands"
      : "🛡 safe here — nothing can hurt you at Arrival";
  }
  checkMonsterContact();
  stepDashCombat(); // EE 1037 (item 4): the ward, turned outward
  stepGuardianSlam(now); // EE 1037 (item 3): the Shadow's fall lands
  battleStep(now); // EE 1034 (item 3): the battle cues ride the frame
  renderAggroDiag(); // F-GAME-93: the F1 readout rides the same frame -- live distances while it stands (hidden = no-op)
  music.tick(); // MW-2: the music state machine rides the same frame
  updateGuardianEncounter();
  // The quest: reaching the stone is checked against the subspace.
  if (!sub.questDone) {
    const bx = Math.floor(state.pos.x), bz = Math.floor(state.pos.z);
    if (inDungeon(bx, bz) && !inDungeonBefore) {
      playBeat("BEAT-barrow");
      toast(BEAT_LINES["BEAT-barrow"], 7000);
      banterHallEnterAt = performance.now();
      banterFire({ type: "hallEnter", first: !banterHallVisited, walkedAboveBefore: banterWasAbove });
      banterHallVisited = true;
    }
    inDungeonBefore = inDungeon(bx, bz);
    // Reach is judged against the body's span (IP-2, 2026-11-26):
    // pos.y is the feet row, but inverted the feet are the body's
    // top — a fox on the hall ceiling over the stone sampled a row
    // the stone's tolerance could never see. Either end of the
    // body within reach is a reaching.
    if (sub.checkQuest(bx, Math.floor(state.pos.y), bz) ||
        sub.checkQuest(bx, Math.floor(state.pos.y + state.gravDir * PHEIGHT), bz)) {
      playBeat("BEAT-quest");
      banterFire({ type: "quest",
        hallTimeMs: banterHallEnterAt ? performance.now() - banterHallEnterAt : 0 });
      sfx.chime();
      sfx.melody([1, 4, 9, 11, 9], { gap: 130 }); // v5: the quest fanfare (#13)
      flashPortal();
      toast(BEAT_LINES["BEAT-quest"], 9000);
      guideNotify("quest");
      syncHud();
      syncReadout();
    }
  }
  questWasDone = sub.questDone;
  speedrunTick(now);
  // Camera: eye + stride bob + strafe weave + the gravity roll.
  const eye = eyePos();
  const bobY = state.onGround ? Math.abs(Math.sin(state.bobPhase)) * 0.055 : 0;
  eye.y += bobY * state.gravDir;
  camera.position.copy(eye);
  if (skyGroup) skyGroup.position.copy(camera.position);
  const roll = (state._lean || 0) + Math.sin(state.bobPhase) * 0.004 +
    (state.gravDir < 0 ? Math.PI : 0);
  camera.quaternion.setFromEuler(new THREE.Euler(
    state.pitch, state.yaw, roll, "YXZ"));
  // Guide steps that poll (movement, jump) advance here.
  const step = guideCurrent();
  if (step && step.until && step.until()) guideAdvance();
  // A just-in-time step surfaces the moment its occasion arrives.
  const jitStep = guideCurrent();
  if (jitStep && jitStep.jit && jitStep.when() && !state.jitShown.has(jitStep.id)) {
    state.jitShown.add(jitStep.id);
    renderGuide();
  }
  if (introScreen) introScreen.visible = state.realm === "nova";
  doorStep();
  renderFrame(now, dt);
}

// ---------- the frame (EE 1034, item 1) ------------------------------
// The EE 1023 warp pass is GONE (Will: it felt forced/fake).
// The scene renders straight to the canvas; the tunnel the fox
// walks is geometry in the world and needs no screen effect.
let warpLevelNow = 0; // the warp's old strength handle: honestly zero now

function renderFrame(now, dt) {
  if (state.viewportLook && portalView) { renderViewportLook(); return; }
  renderer.render(scene, camera);
}

// ---------- subspace physics tick -------------------------------------------------------------

let lastTickPos = null;
setInterval(() => {
  // During a featured introduction the things hold their places —
  // presented, not hunting (feedback #8). Life and growth go on.
  const presented = performance.now() < state.introUntil;
  // EE 1023 (item 7): how far the fox has travelled since the last
  // tick — the traversal the growth lend in subspace reads.
  const pace = lastTickPos
    ? Math.hypot(state.pos.x - lastTickPos.x, state.pos.z - lastTickPos.z) : 0;
  lastTickPos = { x: state.pos.x, z: state.pos.z };
  sub.tick(presented ? null : {
    realmId: state.realm,
    bx: Math.floor(state.pos.x),
    bz: Math.floor(state.pos.z),
    pace,
  });
  if (!presented) stepFightEvents(); // A2-MONSTER: land the fight clock's actions
  // Life moved: the chunk signature sweep in the frame loop notices
  // which loaded chunks' inputs drifted and re-derives only those.
  syncReadout();
}, 650);

// ---------- the load-time sign-in prompt (A2-SKYSSO) ----------
// Shown on load when no session stands (authPromptDecision in
// economy.js): no game token from the SSO handoff and no license
// key already held. Dismissible, never a gate: the game proceeds
// as a full free session either way (the W-3 contract).
let authPromptDismissed = false;
let authPromptShown = false;
function maybeShowAuthPrompt() {
  const d = authPromptDecision({
    hasToken: !!gameToken(),
    hasKey: !!((eco.entitlement && eco.entitlement.key) || eco.pendingGiftKey),
    dismissed: authPromptDismissed,
    online: BACKEND.online,
  });
  const el = $("authprompt");
  if (!el) return d;
  // F-GROK-8: presentation is splash-state only. The probe that
  // leads here resolves asynchronously; if the player has already
  // stepped past the splash, the card does not pop up over the
  // world after the fact -- it was a load-time prompt, and the
  // moment for it has passed with the splash.
  if (d.show && state.splash) {
    authPromptShown = true;
    el.style.display = "block";
    const note = $("auth-note");
    if (note && d.reason === "no-session-offline") {
      note.textContent = "the gateway hasn't answered — you can still play free, and a code you enter will be presented when it does.";
    }
  }
  return d;
}
function dismissAuthPrompt() {
  authPromptDismissed = true;
  const el = $("authprompt");
  if (el) el.style.display = "none";
}
async function submitAuthCode() {
  const field = $("auth-code");
  const note = $("auth-note");
  const code = normalizeLoginCode(field ? field.value : "");
  if (!code) { if (note) note.textContent = "enter a login code first — a Gumroad license key, or a gift key (NFG-…)."; return; }
  if (note) note.textContent = "presenting your code to the gateway…";
  if (!BACKEND.online) await backendProbe();
  const ans = await presentLicenseKey(code);
  if (ans && ans.paid) {
    if (note) note.textContent = "the gateway confirms your code — this session is paid. Welcome back.";
    setTimeout(dismissAuthPrompt, 1200);
  } else if (ans) {
    if (note) note.textContent = "the gateway did not confirm that code (" + (ans.reason || "rejected") + "). You can play free, or check the code and try again.";
  } else {
    if (note) note.textContent = "the gateway didn't answer — the code is kept where the gift door keeps it, and the game is whole meanwhile. You can play free.";
  }
  syncHud();
}

// ---------- go ---------------------------------------------------------------------------------------

bootProgress.show(0.5, "the renderer is waking\u2026");
initThree();
bootProgress.show(0.62, "the first light is struck\u2026");
// Pre-generate the arrival neighborhood so the first frames are whole.
{
  const pcx = Math.floor(state.pos.x / CHUNK), pcz = Math.floor(state.pos.z / CHUNK);
  const totalChunks = (2 * RENDER_R + 1) * (2 * RENDER_R + 1);
  let madeChunks = 0;
  for (let dx = -RENDER_R; dx <= RENDER_R; dx++)
    for (let dz = -RENDER_R; dz <= RENDER_R; dz++) {
      ensureChunk(pcx + dx, pcz + dz);
      madeChunks++;
      bootProgress.show(0.62 + 0.28 * (madeChunks / totalChunks), "the arrival meadow is growing\u2026");
    }
}
restoreGuide(); // EE 995 (item 1): resume the lesson where this game left it
renderGuide();
buildJoy(); // EE 995 (item 8): Joy takes her place at the fox's shoulder
// Player identity (EE 1372; F-GAME-54): a saved Hardcore toggle
// re-points the monster ceiling at load, before the first frame.
if (identity.hardcore && identity.hardcoreUnlocked) setMonsterCeilingMode("hardcore");
// F-GAME-56/57: if a rescue visit was live when the game was last
// closed, it ended with that session — the new life is underway
// where the fox stands. Otherwise spawn is the visited record's
// first entry (or a mid-life return: the entry is already written).
if (identity.rescue) {
  clearRescue(identity);
  beginLife(identity, state.realm);
  persistIdentity();
} else {
  identityEnterRealm(state.realm);
}
// F-GAME-5: the bar completes on the first painted frames — two
// animation frames after the arrival neighborhood stands whole —
// and the minimum-visibility hold in complete() governs when it
// retires, as the game becomes playable behind the splash.
requestAnimationFrame(() => requestAnimationFrame(() => bootProgress.complete()));
// ---------- economy accrual: active play feeds the ledgers -------------------
// "Active" is the PLAN §2.2 discipline: the tab is in front of the
// player and their hands have been on the game within the last
// half minute. An idle open tab mints nothing.
let lastActiveAt = Date.now();
for (const ev of ["keydown", "pointermove", "pointerdown", "touchstart", "wheel"]) {
  window.addEventListener(ev, () => { lastActiveAt = Date.now(); }, { passive: true });
}
let lastEcoTickAt = Date.now();
function ecoTick() {
  const now = Date.now();
  const elapsed = Math.min((now - lastEcoTickAt) / 1000, 30); // a stalled tab grants no backlog
  lastEcoTickAt = now;
  if (document.hidden || now - lastActiveAt > 30000 || elapsed <= 0) return;
  const minted = accrue(eco, elapsed, xCreditMultiplier());
  if (minted.tokensMinted || minted.tokensSpewed || minted.creditsMinted) persistEco();
  // EE 1034 (item 4): minting is SEEN as it happens — a floater
  // for each whole coin that lands, and a soft chime when a
  // whole credit does. (Rates untouched: ruled values.)
  if (minted.tokensMinted) coinFloater(`+${minted.tokensMinted} flux`);
  if (minted.tokensSpewed) coinFloater(`+${minted.tokensSpewed} flux spewed for the world`);
  if (minted.creditsMinted) { coinFloater(`+${minted.creditsMinted} credit${minted.creditsMinted === 1 ? "" : "s"}`); sfx.coinChime(); }
  if (minted.tokensMinted || minted.tokensSpewed || minted.creditsMinted) syncHud();
  // The ladder's one grant: the Deep Stone quest gives the hat in
  // the world (sub.hatGranted); the ladder writes it down so it
  // stays — in the save and its copies, like everything owned.
  if (sub.hatGranted && grantRung(eco, "deep-stone-hat", Date.now())) {
    persistEco();
    ecoNote("the Deep Stone Hat is written on your ladder — granted, and it stays.");
  }
  // Spew is the generator's gift to the world: once a hundred flux
  // have pooled, the pool is inscribed on the shared chart through
  // the ordinary marks path — arrival order, queued when offline.
  if (eco.poolSpewed >= 100) {
    sub.log("spew", "the shared pool", `${eco.poolSpewed} flux from a generator's play`);
    eco.poolSpewed = 0;
    persistEco();
  }
}

syncHud();
syncReadout();
updateSyncLabel();
playBeat("BEAT-arrival");
toast(BEAT_LINES["BEAT-arrival"], 6000);
// The chart-line: probe now, re-probe and flush every 20 s. Offline
// is a first-class state (the ranch itself goes dark some days):
// play never waits on it.
backendProbe().then(() => backendFlush()).then(() => presentLicenseKey()).then(() => xFactorLogin()).then(() => maybeShowAuthPrompt()).then(trailDone, trailDone);
setInterval(() => { backendProbe().then(() => backendFlush()).then(() => presentLicenseKey()).then(() => xFactorLogin()); }, 20000);
setInterval(() => { ecoTick(); recordStandings(); syncHud(); }, 5000);

// ---------- the test console (Will, 2026-11-26) ---------------------------
// "Build the e2e testing into the game itself — give me a console
// I can work with." The external harness walked portals dead-center
// from a flat spawn for three builds while real traversal was
// broken (PORTAL-DIAGNOSIS.md), and the harness itself aborts.
// So the checks live here now, in the real client, run by a person
// standing in the real world. Every command below calls the game's
// own systems and prints what it measured; nothing is simulated.
// In this build the veer and slope legs are EXPECTED to fail —
// demo5's crossing test is the diagnosed one — and the console's
// whole job is to make that visible from inside, with numbers,
// until the traversal fix reconciles into a later tree.
//
// Toggle: Backquote (`) — checked free against the keydown switch,
// LETTER_KEYS and NUMBER_KEYS, and the touch layer. While the
// console is open, capture-phase handlers keep every keystroke
// out of the game (no notes sounded, no walking) and the fox's
// held keys are cleared, so opening it mid-stride stops him.
// Closing it hands the keys back untouched.
const NF_TRIGGER2 = 1.25; // riftStep's crossing test in this build:
                          // dist2 < 1.25, a radius of ~1.118 blocks.
                          // If the traversal fix changes riftStep,
                          // it must change this with it — the
                          // geometry command exists to catch drift.
const nfCon = {
  open: false, busy: false, cancel: false, history: [], hIdx: -1,
  el: $("nfconsole"), out: $("nfconsole-out"), input: $("nfconsole-input"),
};
function nfPrint(text, cls = "") {
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.textContent = text;
  nfCon.out.appendChild(line);
  nfCon.out.scrollTop = nfCon.out.scrollHeight;
}
function nfConsoleToggle(force) {
  const want = force !== undefined ? !!force : !nfCon.open;
  if (want === nfCon.open) return;
  // Closing the console cancels a running probe (2026-11-26 phone
  // fix): a walk let loose by runall must never outlive the pane
  // that started it — the fox is the player's again the moment
  // the console goes away.
  if (!want && nfCon.busy) nfCon.cancel = true;
  nfCon.open = want;
  nfCon.el.style.display = want ? "block" : "none";
  if (want) {
    keys.clear();
    wTap = null;
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    setTimeout(() => nfCon.input.focus(), 0);
    if (!nfCon.out.childNodes.length)
      nfPrint("the game's own checks, in the client. help lists them.", "dim");
  } else {
    nfCon.input.blur();
  }
}
document.addEventListener("keydown", (e) => {
  if (e.code === "Backquote") {
    if (state.splash) return; // any key steps the splash aside first
    e.preventDefault();
    e.stopPropagation();
    nfConsoleToggle();
    return;
  }
  if (e.code === "F1") return; // F-GAME-93: the aggro diagnostic key is never a console keystroke -- it falls through to the game handler
  if (!nfCon.open) return;
  e.stopPropagation(); // the game never sees a console keystroke
  if (e.code === "Escape") { nfConsoleToggle(false); return; }
  if (e.target === nfCon.input) {
    if (e.code === "Enter") {
      e.preventDefault();
      const line = nfCon.input.value;
      nfCon.input.value = "";
      nfConsoleRun(line);
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      if (nfCon.hIdx > 0) { nfCon.hIdx--; nfCon.input.value = nfCon.history[nfCon.hIdx] || ""; }
    } else if (e.code === "ArrowDown") {
      e.preventDefault();
      if (nfCon.hIdx < nfCon.history.length) { nfCon.hIdx++; nfCon.input.value = nfCon.history[nfCon.hIdx] || ""; }
    }
  }
}, true);
document.addEventListener("keyup", (e) => {
  if (nfCon.open) e.stopPropagation();
}, true);
nfCon.el.addEventListener("click", (e) => {
  if (e.target !== $("nfconsole-close")) nfCon.input.focus();
});
$("nfconsole-close").addEventListener("click", () => nfConsoleToggle(false));
$("btn-console").addEventListener("click", () => nfConsoleToggle());
// The same controls on touch, first (2026-11-26 phone fix): the
// close button's click never arrived on a phone at all — the
// world-touch handler claimed the panel's touches before
// #nfconsole joined TOUCH_UI, and click synthesis is a courtesy
// besides. tBtn's preventDefault keeps a tap from also landing
// as a click, so the toggle fires exactly once per tap.
tBtn("nfconsole-close", () => nfConsoleToggle(false));
tBtn("btn-console", () => nfConsoleToggle());
tBtn("nfconsole-stop", () => { nfCon.cancel = true; });
$("nfconsole-stop").addEventListener("click", () => { nfCon.cancel = true; });

// --- readouts: the facts a playtester needs, read off live state ---------
function nfCmdWhere() {
  const { sx, sy } = playerScroll();
  nfPrint(`${realmName(state.realm)} (${state.realm}) · pos ${state.pos.x.toFixed(1)}, ${state.pos.y.toFixed(1)}, ${state.pos.z.toFixed(1)} · scroll ${sx},${sy} · block ${Math.floor(state.pos.x)}, ${Math.floor(state.pos.y)}, ${Math.floor(state.pos.z)} · facing ${(state.yaw * 180 / Math.PI).toFixed(0)}° · keys: ${state.scheme}`);
}
function nfCmdGravity() {
  const { sx, sy } = playerScroll();
  const g = sub.gravityOf(state.realm, sx, sy);
  nfPrint(`you hang ${state.gravDir > 0 ? "down" : "UP"} (gravDir ${state.gravDir}) · subspace: scroll ${sx},${sy} of ${state.realm} declares ${g > 0 ? "down" : "UP"} (gravityOf ${g}) · the two ${state.gravDir === g ? "agree" : "differ"}`);
}
function nfCmdPurse() {
  const e = eco, t = e.entitlement;
  nfPrint(`purse: ${e.tokens} flux · ${e.credits} credit${e.credits === 1 ? "" : "s"} · tier ${t.status}${t.source ? ` (${t.source})` : ""}${t.purchaseNumber ? ` · purchase #${t.purchaseNumber}` : ""} · lifetime earned ${e.lifetime.tokensEarned} flux / ${e.lifetime.creditsEarned} credits`);
}
function nfCmdVersion() {
  nfPrint(`Nova Fox — EE ${SHIP_EE}: the epoch this build shipped within (stamp token ${NF_SHIP_EE}, standing in #ee-line).`);
}
function nfCmdPortal() {
  const r = state.rift, link = state.riftLink;
  if (!r || !link) { nfPrint("no rift standing."); return; }
  nfPrint(`rift link #${link.id} · end ${r.end} standing · target ${r.target.type}${r.target.realmId ? " " + r.target.realmId : ""} · crosses ${link.crosses} · ring at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}, feetY ${r.feetY.toFixed(2)} · armed ${r.armed} · view ${r.viewOk ? "live" : "tint fallback"}`);
  if (r.geo) nfPrint(`  geometry: radius ${r.geo.radius.toFixed(4)} · disc ${r.geo.disc.toFixed(3)} · segments ${r.geo.segments} · subspace distance ${r.geo.distance ? r.geo.distance.toFixed(3) : "?"}`);
  if (r.viewOk && portalRT && portalView) {
    renderPortalView(performance.now(), true);
    const w = portalRT.width, h = portalRT.height;
    const buf = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(portalRT, 0, 0, w, h, buf);
    const fog = paletteFor(portalView.dest.realmId).fog;
    const fr = (fog >> 16) & 255, fg = (fog >> 8) & 255, fb = fog & 255;
    let paleCool = 0, nonFog = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const pr = buf[i], pg = buf[i + 1], pb = buf[i + 2];
      if (pb > pr + 25 && pb > 120) paleCool++;
      if (Math.abs(pr - fr) + Math.abs(pg - fg) + Math.abs(pb - fb) > 24) nonFog++;
    }
    nfPrint(`  portal view pixels (measured off the render target): pale-cool ${paleCool} · non-fog ${nonFog} · of ${w * h}`);
  }
}

// --- checks: the unit suite's pins, against the live functions -----------
function nfCheckGeometry() {
  const g = riftRingGeometry("nova", "ashfall");
  const trigR = Math.sqrt(NF_TRIGGER2);
  const deadPct = (1 - NF_TRIGGER2 / (g.disc * g.disc)) * 100;
  nfPrint(`  ring geometry, nova→ashfall, from riftRingGeometry itself: radius ${g.radius.toFixed(4)} · disc ${g.disc.toFixed(3)} · segments ${g.segments}`);
  nfPrint(`  the crossing test in this build admits radius ${trigR.toFixed(3)} of that ${g.disc.toFixed(3)} disc — the outer ${deadPct.toFixed(1)}% of the visible portal is dead ground.`);
  const ok = Math.abs(g.radius - 1.5571) < 0.001 && g.segments === 36;
  nfPrint(ok
    ? "  PASS  the live function still returns the unit suite's pinned geometry (radius 1.5571 ±0.001, 36 segments)."
    : `  FAIL  geometry drifted from the unit pin (radius 1.5571, 36 segments) — measured radius ${g.radius.toFixed(4)}, segments ${g.segments}.`, ok ? "pass" : "fail");
  return ok ? "pass" : "fail";
}
function nfCheckBridge() {
  const { sx, sy } = playerScroll();
  const t = chordTarget(sub, state.realm, sx, sy, [...BRIDGE_CHORD], state.pocketChord);
  const ok = t.type === "realm" && t.realmId !== state.realm;
  nfPrint(`  the bridge tune (1, 4, 9) from ${state.realm} scroll ${sx},${sy} resolves, by chordTarget itself, to ${t.type}${t.realmId ? " " + t.realmId : ""}.`);
  nfPrint(ok ? "  PASS  it names the other open realm." : "  FAIL  it does not name another realm from here.", ok ? "pass" : "fail");
  return ok ? "pass" : "fail";
}

// --- traversal probes: the diagnosis, runnable from where you stand ------
// Open the bridge rift by playing its tune through the real
// instrument path (playNote -> playChord -> openRift) — the same
// path a player's fingers take. The pending-note buffer is
// cleared first, and the fact is printed: a half-played tune of
// the player's must not silently join the probe's chord.
function nfOpenBridgeRift() {
  state.notes = [];
  clearTimeout(state.notesTimer);
  for (const n of BRIDGE_CHORD) playNote(n);
  return state.rift || null;
}
// Walk the fox forward — the forward key in the same keys set
// updatePlayer reads, so the real physics, collision and
// riftStep do the walking — until he crosses, the rift folds,
// he falls, or the clock runs out. His distance to the ring's
// center is sampled on the game's own animation frames (plus a
// slow backstop in case frames stall), so the closest approach
// printed is the closest riftStep itself ever saw — the quantity
// that decides crossing — not a timer's guess between frames.
// Resolves with measurements, never a bare verdict.
function nfWalkProbe(timeoutMs) {
  return new Promise((resolve) => {
    const r = state.rift;
    if (!r) return resolve({ error: "no rift standing" });
    const fwdCode = state.scheme === "AWEF" ? "KeyF" : "KeyW"; // the scheme's own forward key — canonical AWEF walks forward on F
    const startRealm = state.realm;
    const crosses0 = state.riftLink ? state.riftLink.crosses : 0;
    const ring = { x: r.x, z: r.z, feetY: r.feetY };
    let minD = Infinity, dyAtMin = null, done = false;
    const t0 = performance.now();
    const finish = (flags) => {
      if (done) return;
      done = true;
      keys.delete(fwdCode);
      resolve({ ...flags, minD, dyAtMin,
        ms: Math.round(performance.now() - t0), realm: state.realm });
    };
    const tick = () => {
      if (done) return;
      if (nfCon.cancel) { finish({ cancelled: true }); return; }
      const dx = state.pos.x - ring.x, dz = state.pos.z - ring.z;
      const d = Math.hypot(dx, dz);
      if (d < minD) { minD = d; dyAtMin = (state.pos.y - 1.01) - ring.feetY; }
      const crossed = state.realm !== startRealm ||
        (state.riftLink && state.riftLink.crosses > crosses0);
      const folded = !state.rift && !crossed;
      if (crossed || folded || state.dead || performance.now() - t0 > timeoutMs) {
        finish({ crossed, folded, dead: !!state.dead });
        return;
      }
      requestAnimationFrame(tick);
    };
    keys.add(fwdCode);
    requestAnimationFrame(tick);
    const backstop = setInterval(() => {
      if (done) { clearInterval(backstop); return; }
      tick();
    }, 100);
  });
}
function nfWalkFailLine(w, disc) {
  if (w.dead) return "  FAIL  the fox went down mid-probe — no crossing measured.";
  if (w.folded) return `  FAIL  the rift folded (leash) before any crossing — closest approach ${w.minD.toFixed(3)}.`;
  return `  FAIL  no crossing in ${(w.ms / 1000).toFixed(1)}s — closest approach ${w.minD.toFixed(3)} against a trigger radius of ${Math.sqrt(NF_TRIGGER2).toFixed(3)} and a visible disc of ${disc.toFixed(3)}${w.minD < disc ? " — he passed through the visible portal and it did not take him" : ""}; |dy| at closest ${Math.abs(w.dyAtMin).toFixed(2)} against a gate of 2.4.`;
}
// S-2b (EE 1105): the gate stands at the LEG, not only at the
// command. S-2 gated the rift-straight command in the runner,
// but runall reaches these legs directly and veer/slope
// carried no gate at all — so the check lives here, in the
// legs themselves, on every path that walks the fox through a
// rift: the three rift commands and runall's internal reach
// alike. A refusal prints by name and returns before anything
// moves — no rift opens, no step is taken, the fox stands
// exactly where he stood. The read-only diagnostics never
// call this; they stay open, as S-2 left them.
function nfLegGate(name) {
  if (gameToken()) return true;
  nfPrint(`  REFUSED  ${name} runs only when you are signed in — it walks a rift in a shared world, so it stands behind the same login token that saves to the shared chart. Sign in, then run it again.`, "fail");
  return false;
}
async function nfLegStraight() {
  if (!nfLegGate("rift-straight")) return "notrun";
  nfPrint("rift-straight: the bridge tune, walked dead-center — the control leg, the harness's own pattern.");
  if (state.dead) { nfPrint("  NOT RUN  the fox is down.", "fail"); return "notrun"; }
  const r = nfOpenBridgeRift();
  if (!r) { nfPrint("  FAIL  no rift opened — the tune answered otherwise from here.", "fail"); return "fail"; }
  nfPrint(`  ring stands ahead at ${r.x.toFixed(1)}, ${r.z.toFixed(1)} · disc radius ${r.geo.disc.toFixed(3)} · ring feetY ${r.feetY.toFixed(2)}. walking…`);
  const w = await nfWalkProbe(12000);
  if (w.cancelled) { nfPrint("  STOPPED  the walk was cancelled from the console.", "fail"); return "notrun"; }
  if (w.crossed) {
    nfPrint(`  PASS  crossed to ${realmName(w.realm)} in ${(w.ms / 1000).toFixed(1)}s; closest approach ${w.minD.toFixed(3)}.`, "pass");
    return "pass";
  }
  nfPrint(nfWalkFailLine(w, r.geo.disc), "fail");
  return "fail";
}
async function nfLegVeer(deg) {
  if (!nfLegGate("rift-veer")) return "notrun";
  nfPrint(`rift-veer: open the bridge rift, turn ${deg}°, walk — the approach a player actually makes.`);
  if (state.dead) { nfPrint("  NOT RUN  the fox is down.", "fail"); return "notrun"; }
  const r = nfOpenBridgeRift();
  if (!r) { nfPrint("  FAIL  no rift opened — the tune answered otherwise from here.", "fail"); return "fail"; }
  const disc = r.geo.disc;
  state.yaw += deg * Math.PI / 180;
  nfPrint(`  veered ${deg}° (a ruler-straight line now misses the ring's center by ~${(3.4 * Math.sin(deg * Math.PI / 180)).toFixed(2)} blocks). walking…`);
  const w = await nfWalkProbe(12000);
  if (w.cancelled) { nfPrint("  STOPPED  the walk was cancelled from the console.", "fail"); return "notrun"; }
  if (w.crossed) {
    nfPrint(`  PASS  crossed to ${realmName(w.realm)} in ${(w.ms / 1000).toFixed(1)}s; closest approach ${w.minD.toFixed(3)} of a ${disc.toFixed(3)} disc.`, "pass");
    return "pass";
  }
  nfPrint(nfWalkFailLine(w, disc), "fail");
  return "fail";
}
function nfFindSlope() {
  const g0 = heightAt(state.realm, Math.floor(state.pos.x), Math.floor(state.pos.z));
  let best = { yaw: state.yaw, rise: -Infinity, g0, gR: g0 };
  for (let i = 0; i < 36; i++) {
    const yaw = (i / 36) * Math.PI * 2;
    const rx = state.pos.x - Math.sin(yaw) * 3.4;
    const rz = state.pos.z - Math.cos(yaw) * 3.4;
    const gR = heightAt(state.realm, Math.floor(rx), Math.floor(rz));
    if (gR - g0 > best.rise) best = { yaw, rise: gR - g0, g0, gR };
  }
  return best;
}
async function nfLegSlope() {
  if (!nfLegGate("rift-slope")) return "notrun";
  nfPrint("rift-slope: the steepest rise within one rift's reach of where you stand, opened uphill, walked dead-center.");
  if (state.dead) { nfPrint("  NOT RUN  the fox is down.", "fail"); return "notrun"; }
  const spot = nfFindSlope();
  nfPrint(`  steepest rise from here, measured off heightAt: ${spot.rise.toFixed(2)} blocks across the 3.4-block gap (ground ${spot.g0} → ${spot.gR}).`);
  if (spot.rise < 2.4) {
    nfPrint("  NOT RUN  no direction from here rises the 2.4 blocks the height gate cares about — stand on a hillside and run it again.", "dim");
    return "notrun";
  }
  state.yaw = spot.yaw;
  const r = nfOpenBridgeRift();
  if (!r) { nfPrint("  FAIL  no rift opened — the tune answered otherwise from here.", "fail"); return "fail"; }
  nfPrint(`  ring feetY is ${r.feetY.toFixed(2)} — the ground at the ring itself is ${spot.gR}. walking…`);
  const w = await nfWalkProbe(12000);
  if (w.cancelled) { nfPrint("  STOPPED  the walk was cancelled from the console.", "fail"); return "notrun"; }
  if (w.crossed) {
    nfPrint(`  PASS  crossed to ${realmName(w.realm)} in ${(w.ms / 1000).toFixed(1)}s up a ${spot.rise.toFixed(2)}-block rise; closest approach ${w.minD.toFixed(3)}, |dy| there ${Math.abs(w.dyAtMin).toFixed(2)}.`, "pass");
    return "pass";
  }
  nfPrint(nfWalkFailLine(w, r.geo.disc), "fail");
  nfPrint(`  the two gates, measured: distance ${w.minD.toFixed(3)} vs trigger ${Math.sqrt(NF_TRIGGER2).toFixed(3)} — ${w.minD < Math.sqrt(NF_TRIGGER2) ? "met" : "NOT met"} · height |dy| ${Math.abs(w.dyAtMin).toFixed(2)} vs 2.4 — ${Math.abs(w.dyAtMin) < 2.4 ? "met" : "NOT met"}.`, "dim");
  return "fail";
}
async function nfRunAll() {
  nfPrint("runall: every in-client check, in order. Every number below is measured in this client, just now.");
  const results = [];
  nfPrint("geometry:"); results.push(["geometry", nfCheckGeometry()]);
  nfPrint("bridge:"); results.push(["bridge tune", nfCheckBridge()]);
  results.push(["rift-straight", await nfLegStraight()]);
  if (!nfCon.cancel) results.push(["rift-veer", await nfLegVeer(20)]);
  if (!nfCon.cancel) results.push(["rift-slope", await nfLegSlope()]);
  if (nfCon.cancel) nfPrint("runall: stopped — the legs that did not run are not counted.", "fail");
  const p = results.filter((r) => r[1] === "pass").length;
  const f = results.filter((r) => r[1] === "fail").length;
  const n = results.filter((r) => r[1] === "notrun").length;
  nfPrint(`runall: ${p} passed, ${f} failed, ${n} not run — ${results.map((r) => `${r[0]}: ${r[1]}`).join(" · ")}`, f ? "fail" : "pass");
  return f ? "fail" : "pass";
}
const NF_COMMANDS = {
  help: { usage: "help — this list", run: () => { for (const c of Object.values(NF_COMMANDS)) nfPrint(`  ${c.usage}`, "dim"); } },
  where: { usage: "where — realm, position, scroll, facing", run: () => nfCmdWhere() },
  gravity: { usage: "gravity — your orientation and the subspace value under you", run: () => nfCmdGravity() },
  purse: { usage: "purse — flux, credits, tier, lifetime", run: () => nfCmdPurse() },
  version: { usage: "version — this build's ship EE", run: () => nfCmdVersion() },
  state: { usage: "state — where + gravity + purse", run: () => { nfCmdWhere(); nfCmdGravity(); nfCmdPurse(); } },
  portal: { usage: "portal — the standing rift: link, geometry, view pixels", run: () => nfCmdPortal() },
  geometry: { usage: "geometry — ring geometry vs the unit pin; the dead band, measured", run: () => nfCheckGeometry() },
  bridge: { usage: "bridge — the bridge tune's target, resolved live", run: () => nfCheckBridge() },
  "rift-straight": { usage: "rift-straight — open the bridge rift, walk dead-center (control)", probe: true, gated: true, run: () => nfLegStraight() },
  "rift-veer": { usage: "rift-veer [deg] — open, veer (default 20°), walk", probe: true, gated: true, run: (args) => nfLegVeer(Math.min(45, Math.max(1, Number(args[0]) || 20))) },
  "rift-slope": { usage: "rift-slope — open uphill on the steepest rise at hand, walk dead-center", probe: true, gated: true, run: () => nfLegSlope() },
  runall: { usage: "runall — geometry, bridge, and all three traversal legs", probe: true, run: () => nfRunAll() },
  clear: { usage: "clear — empty the pane", run: () => { nfCon.out.innerHTML = ""; } },
};
async function nfConsoleRun(line) {
  const trimmed = (line || "").trim();
  if (!trimmed) return;
  nfCon.history.push(trimmed);
  nfCon.hIdx = nfCon.history.length;
  nfPrint(`> ${trimmed}`, "cmd");
  const [name, ...args] = trimmed.split(/\s+/);
  const cmd = NF_COMMANDS[name.toLowerCase()];
  if (!cmd) { nfPrint("no such command — help lists them.", "fail"); return; }
  // S-2 (EE 1100): rift-straight walks a rift in a shared world,
  // so that one command stands behind the login token — the same
  // token that gates saving to the shared chart. The read-only
  // diagnostics (where, purse, gravity, version, and their peers)
  // carry no gate and stay open to everyone, signed in or not.
  // S-2b (EE 1105): all three rift commands stand behind
  // the token here, and each leg refuses again in itself
  // (nfLegGate), so runall's internal reach — which never
  // comes through this runner — meets the same refusal.
  if (cmd.gated && !gameToken()) {
    nfPrint(`  REFUSED  ${name.toLowerCase()} runs only when you are signed in — it walks a rift in a shared world, so it stands behind the same login token that saves to the shared chart. Sign in, then run it again.`, "fail");
    return;
  }
  if (cmd.probe && nfCon.busy) { nfPrint("a probe is already walking — let it finish, or stop it.", "fail"); return; }
  if (cmd.probe) {
    nfCon.busy = true;
    nfCon.cancel = false;
    $("nfconsole-stop").style.display = "";
  }
  try { await cmd.run(args); }
  catch (err) { nfPrint(`  ERROR  ${err && err.message ? err.message : err}`, "fail"); }
  finally {
    if (cmd.probe) {
      nfCon.busy = false;
      $("nfconsole-stop").style.display = "none";
    }
  }
}
// ---------- speedrun mode (demo16) -------------------------------------
// Will's spec (2026-11-26): "include modes for speed runners to
// play and record and stream their telemetry." The pure logic —
// what a run is, what its recording says, how a recording checks
// out — lives in speedrun.js; this section owns the clock, the
// panel, and the socket. The run's terms, stated there for Will's
// ratification: arm at Arrival in a clean state, the clock starts
// on your first movement, and the finish is standing at the Deep
// Stone — tested against the stone's own near-box every frame, so
// a run repeats even after the quest itself is done.
const sr = {
  phase: "idle", // idle | armed | running | finished
  t0: 0,
  finalMs: null,
  rec: null,
  movedAtArm: 0,
  lastT: 0,
  lastRealm: state.realm,
  wasDead: false,
  wasInDungeon: false,
  lastPosAt: 0,
  lastTeleAt: 0,
  splitsHit: new Set(),
  ws: null,
  wsState: "closed", // closed | connecting | open
};
const SR_RUNS_KEY = "nova-phox-runs";
function srRecordings() { return LS.get(SR_RUNS_KEY, []); }
function srSaveRecording(rec) {
  const all = srRecordings();
  all.push(rec);
  while (all.length > 20) all.shift(); // the last twenty runs stand
  LS.set(SR_RUNS_KEY, all);
}

// The stream is a witness, never a gate: a dead socket must never
// touch the run, so every send is wrapped and silent on failure.
function srSend(type, payload = {}) {
  if (sr.ws && sr.ws.readyState === 1) {
    try { sr.ws.send(telemetryMessage(type, payload)); } catch (e) { /* witness only */ }
  }
}
function srStreamConnect(url) {
  srStreamClose();
  sr.wsState = "connecting";
  srRenderPanel();
  let ws;
  try { ws = new WebSocket(url); } catch (e) {
    sr.wsState = "closed";
    srRenderPanel();
    return false;
  }
  sr.ws = ws;
  ws.onopen = () => {
    sr.wsState = "open";
    srRenderPanel();
    srSend("hello", { player: playerName, shipEE: SHIP_EE });
  };
  ws.onclose = () => {
    if (sr.ws === ws) { sr.ws = null; sr.wsState = "closed"; srRenderPanel(); }
  };
  ws.onerror = () => { /* onclose follows and tells the story */ };
  return true;
}
function srStreamClose() {
  if (sr.ws) { try { sr.ws.close(); } catch (e) { /* already gone */ } sr.ws = null; }
  sr.wsState = "closed";
}

function speedrunArm() {
  dismissSplash();
  // A clean, defined start: Arrival in Nova Prime, whole, no notes
  // carried, gravity down, standing at spawn. The shared world is
  // NOT touched — a run is a way of travelling it, not a reset of
  // it; standings, purse, and marks all stand.
  state.realm = "nova";
  state.pos.set(
    ARRIVAL.nova.x + 0.5,
    heightAt("nova", ARRIVAL.nova.x, ARRIVAL.nova.z) + 1.01,
    ARRIVAL.nova.z + 0.5);
  state.vel.set(0, 0, 0);
  state.hp = state.maxHp;
  state.dead = false;
  state.notes = [];
  state.gravDir = 1;
  const { sx, sy } = playerScroll();
  ensureNeighborhood("nova", sx, sy);
  sr.phase = "armed";
  sr.rec = null;
  sr.finalMs = null;
  sr.splitsHit = new Set();
  sr.movedAtArm = state.movedTotal;
  sr.lastRealm = state.realm;
  sr.wasDead = false;
  sr.wasInDungeon = false;
  srSend("run-armed", { player: playerName });
  srRenderTimer(performance.now());
  srRenderPanel();
  toast("Speed run armed — the clock starts when you move. Reach the Deep Stone.", 6000);
}

// The run's one clock. Events are stamped when the code that
// reports them runs — a frame's start time would lie about its
// own late beats (a slow frame spans seconds under load, and its
// beats land ahead of its frame stamp, which put a real stream
// out of order in testing). One clock, clamped so a stream can
// never run backwards.
function srNow() {
  const t = performance.now() - sr.t0;
  if (t > sr.lastT) sr.lastT = t;
  return sr.lastT;
}

function srStart(now) {
  sr.t0 = now;
  sr.lastT = 0;
  sr.phase = "running";
  sr.lastPosAt = -250; // the first sample lands on the first frame
  sr.lastTeleAt = -500;
  sr.rec = newRunRecording({
    player: playerName,
    shipEE: SHIP_EE,
    startedAt: new Date().toISOString(),
    stone: DUNGEON.deepStone,
  });
  recEvent(sr.rec, 0, "start", { realm: state.realm });
  srSend("run-start", { player: playerName });
  srRenderPanel();
}

function srFinish(now) {
  if (sr.phase !== "running") return;
  const t = srNow();
  sr.phase = "finished";
  sr.finalMs = Math.round(t);
  recEvent(sr.rec, t, "finish", { x: state.pos.x, y: state.pos.y, z: state.pos.z });
  srSaveRecording(sr.rec);
  srSend("run-finish", {
    player: playerName,
    finishMs: sr.finalMs,
    splits: sr.rec.events.filter((e) => e.k === "split").map((e) => ({ beat: e.beat, atMs: e.t })),
  });
  toast(`Run complete — ${formatRunTime(sr.finalMs)}. It's written down.`, 8000);
  srRenderTimer(now);
  srRenderPanel();
}

function speedrunAbort() {
  if (sr.phase === "running" && sr.rec) {
    const t = srNow();
    recEvent(sr.rec, t, "abort", {});
    srSend("run-abort", { player: playerName, elapsedMs: Math.round(t) });
  }
  // An aborted run is not written into the standings — only a
  // finished run is a record. The stream hears about it; the
  // book does not keep it.
  sr.phase = "idle";
  sr.rec = null;
  srRenderTimer(performance.now());
  srRenderPanel();
}

// The frame's word on the run, called from animate() beside the
// quest check: start on first movement, sample the path, watch
// the crossings and the deaths, feed the stream, test the finish.
function speedrunTick(now) {
  if (sr.phase === "armed" && state.movedTotal > sr.movedAtArm) srStart(now);
  if (sr.phase === "running") {
    const t = srNow();
    if (t - sr.lastPosAt >= 250) {
      sr.lastPosAt = t;
      recEvent(sr.rec, t, "pos", {
        realm: state.realm,
        x: state.pos.x, y: state.pos.y, z: state.pos.z,
        hp: state.hp, grav: state.gravDir,
      });
    }
    if (state.realm !== sr.lastRealm) {
      recEvent(sr.rec, t, "cross", { from: sr.lastRealm, to: state.realm });
      sr.lastRealm = state.realm;
    }
    if (state.dead && !sr.wasDead) recEvent(sr.rec, t, "death", {});
    sr.wasDead = state.dead;
    // The Hall split (BEAT-barrow): the narration beat is quest-gated (it
    // speaks only until the quest is done), but the milestone is
    // the doorway itself — so the tick watches the doorway too,
    // and whichever of the beat or the doorway speaks first, the
    // split is taken once.
    const inDung = state.realm === DUNGEON.realm &&
      inDungeon(Math.floor(state.pos.x), Math.floor(state.pos.z));
    if (inDung && !sr.wasInDungeon) srFireSplit("BEAT-barrow", t);
    sr.wasInDungeon = inDung;
    if (t - sr.lastTeleAt >= 500) {
      sr.lastTeleAt = t;
      srSend("telemetry", {
        player: playerName,
        elapsedMs: Math.round(t),
        realm: state.realm,
        pos: { x: state.pos.x, y: state.pos.y, z: state.pos.z },
        hp: state.hp,
        grav: state.gravDir,
      });
    }
    const bx = Math.floor(state.pos.x);
    const by = Math.floor(state.pos.y);
    const bz = Math.floor(state.pos.z);
    if (state.realm === DUNGEON.realm &&
        (deepStoneNear(bx, by, bz, DUNGEON.deepStone) ||
         deepStoneNear(bx, Math.floor(state.pos.y + state.gravDir * PHEIGHT), bz, DUNGEON.deepStone))) {
      srFinish(now);
    }
  }
  if (sr.phase !== "idle") srRenderTimer(now);
}

// The beats are the splits, and playBeat is the one door every
// beat passes through — so the recorder stands at that door. The
// strike and the flip get the same treatment: one wrap each, at
// the verb itself, so the stream hears the attempt and not a
// retelling of it.
function srFireSplit(beat, t) {
  if (sr.phase !== "running" || !sr.rec) return;
  const split = splitForBeat(beat);
  if (!split || sr.splitsHit.has(beat)) return;
  sr.splitsHit.add(beat);
  recEvent(sr.rec, t, "split", { beat });
  srSend("split", { player: playerName, beat, name: split.name, atMs: Math.round(t) });
  toast(`${split.name} — ${formatRunTime(t)}`, 3500);
}
const srPlayBeat = playBeat;
playBeat = function (id) {
  if (sr.phase === "running" && sr.rec) {
    const t = srNow();
    recEvent(sr.rec, t, "beat", { id });
    srFireSplit(id, t);
  }
  return srPlayBeat(id);
};
const srTryStrike = tryStrike;
tryStrike = function () {
  if (sr.phase === "running" && sr.rec) {
    recEvent(sr.rec, srNow(), "strike", {});
  }
  return srTryStrike();
};
const srFlipGravityHere = flipGravityHere;
flipGravityHere = function () {
  const before = state.gravDir;
  const r = srFlipGravityHere();
  if (sr.phase === "running" && sr.rec && state.gravDir !== before) {
    recEvent(sr.rec, srNow(), "flip", { dir: state.gravDir });
  }
  return r;
};
// The inputs, as they arrive: key codes only, never characters —
// a recording replays a run's shape, not its player's typing.
window.addEventListener("keydown", (e) => {
  if (sr.phase === "running" && sr.rec) {
    recEvent(sr.rec, srNow(), "key", { code: e.code });
  }
}, true);

function srRenderTimer(now) {
  const el = $("runtimer");
  if (!el) return;
  if (sr.phase === "idle") { el.style.display = "none"; return; }
  el.style.display = "block";
  if (sr.phase === "armed") el.textContent = "0:00.000 — move to start the clock";
  else if (sr.phase === "finished") el.textContent = formatRunTime(sr.finalMs);
  else el.textContent = formatRunTime(now - sr.t0);
}

function srRenderPanel() {
  const st = $("sr-stream-state");
  if (st) {
    st.textContent = `stream: ${sr.wsState}` +
      (sr.wsState === "open" ? " — telemetry is flowing" : "") +
      (sr.wsState === "connecting" ? " — reaching for the listener…" : "");
  }
  const cb = $("sr-connect");
  if (cb) cb.textContent = sr.wsState === "open" || sr.wsState === "connecting" ? "disconnect" : "connect";
  const ph = $("sr-phase");
  if (ph) {
    ph.textContent =
      sr.phase === "armed" ? "Armed at Arrival — the clock starts when you move." :
      sr.phase === "running" ? "Running — the Deep Stone is the finish." :
      sr.phase === "finished" ? `Finished — ${formatRunTime(sr.finalMs)}. It's written down below.` :
      "No run in progress.";
  }
  const list = $("sr-runs");
  if (list) {
    const all = srRecordings();
    if (!all.length) {
      list.innerHTML = `<div class="sub">No runs written down yet.</div>`;
    } else {
      list.innerHTML = all.slice().reverse().map((r, i) => {
        const idx = all.length - 1 - i;
        const v = verifyRecording(r);
        return `<div class="realmrow"><span class="realmname2">${v.finishMs !== null ? formatRunTime(v.finishMs) : "—"}</span>` +
          `<span class="realmstatus">${(r.startedAt || "").slice(0, 10)} · ${v.ok ? "verified ✓" : "does not verify"} ` +
          `<button class="ghost" data-sr-dl="${idx}">download .phext</button></span></div>`;
      }).join("");
      list.querySelectorAll("[data-sr-dl]").forEach((b) =>
        b.addEventListener("click", () => srDownload(Number(b.getAttribute("data-sr-dl")))));
    }
  }
}

function srDownload(idx) {
  const rec = srRecordings()[idx];
  if (!rec) return;
  const blob = new Blob([serializeRecording(rec)], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nova-fox-run-${(rec.startedAt || "run").slice(0, 19).replace(/[:T]/g, "-")}.phext`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function toggleSpeedrun(force) {
  const el = $("speedrun");
  const show = force !== undefined ? force : el.style.display !== "block";
  el.style.display = show ? "block" : "none";
  if (show) srRenderPanel();
}
$("btn-speedrun").addEventListener("click", () => toggleSpeedrun());
const btnDial = $("btn-dial");
if (btnDial) btnDial.addEventListener("click", () => toggleDial());
const gdialPanel = $("gdial");
if (gdialPanel) {
  gdialPanel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "gdial-dot") dialTap(".");
    else if (b.id === "gdial-dash") dialTap("-");
    else if (b.id === "gdial-gap") dialLetterGap();
    else if (b.id === "gdial-word") dialWordGap();
    else if (b.id === "gdial-lock") dialLock();
    else if (b.id === "gdial-sos") { state.dialPattern = SOS_PATTERN; dialLock(); }
    else if (b.id === "gdial-close") toggleDial(false);
    else if (b.id === "gdial-ref-btn") {
      const ref = $("gdial-ref");
      if (!ref) return;
      const on = ref.classList.toggle("on");
      if (on) renderMorseChart();
    } else if (b.dataset.mag != null) commitDialStops(Number(b.dataset.mag), state.dialFreq);
    else if (b.dataset.freq != null) commitDialStops(state.dialMag, Number(b.dataset.freq));
  });
}
$("sr-start").addEventListener("click", () => speedrunArm());
$("sr-abort").addEventListener("click", () => speedrunAbort());
$("sr-connect").addEventListener("click", () => {
  if (sr.wsState === "open" || sr.wsState === "connecting") {
    srStreamClose();
    srRenderPanel();
  } else {
    srStreamConnect($("sr-url").value.trim());
  }
});

// Demo instrumentation: a handle for headless playtests (and for
// Will's own poking in devtools). Not part of the fiction.
window.NOVA_FOX3 = {
  state, sub, kernels, BACKEND, playerName, standings, eco,
  speedrun: {
    arm: () => speedrunArm(),
    abort: () => speedrunAbort(),
    phase: () => sr.phase,
    elapsed: () => (sr.phase === "running" ? performance.now() - sr.t0
      : sr.phase === "finished" ? sr.finalMs : 0),
    recordings: () => srRecordings(),
    verify: (rec) => verifyRecording(rec || srRecordings()[srRecordings().length - 1]),
    streamState: () => sr.wsState,
    connect: (url) => srStreamConnect(url),
    disconnect: () => { srStreamClose(); srRenderPanel(); },
  },
  playNote, playChord, flipGravityHere, tryStrike, tryChisel, hurtPlayer,
  // P-2 handles: the pack, the place verb, the sale — for the probe legs.
  tryPlace, cycleMaterial,
  digState: () => ({ materials: { ...eco.materials }, selected: selectedMaterial(),
    tokens: eco.tokens, credits: eco.credits, sold: eco.lifetime.materialsSold }),
  selectMaterial: (b) => { state.matSel = +b; return selectedMaterial(); },
  sellMaterialNow: (b, n) => sellMaterialFromPanel(+b, n),
  guideAdvance, guideCurrent: () => GUIDE[state.guideStep] || null,
  // F-1/F-2 handles (EE 1129): the unstick verb, for the probe legs.
  unstick: () => { unstickToArrival(); return { x: state.pos.x, y: state.pos.y, z: state.pos.z, realm: state.realm }; },
  // EE 995 handles: Joy's visible presence (item 8) and the
  // powerup announcement count (item 10), for the e2e legs.
  joyPos: () => (joyMesh ? { x: joyMesh.position.x, y: joyMesh.position.y, z: joyMesh.position.z } : null),
  powerShown: () => powerShown,
  // EE 1023 handles: the warp's strength and the crossing, the
  // equip state, and the Hall waypoint — for the e2e legs.
  warpLevel: () => warpLevelNow,
  inTransit: () => !!state.transit,
  foxPos: () => ({ x: state.pos.x, y: state.pos.y, z: state.pos.z, realm: state.realm }),
  portalState: () => (state.lastPortal ? { ...state.lastPortal } : null), // EE 1339: the last portal-code crossing
  equipState: () => ({ weapon: state.weapon, ownsSword: state.ownsSword, ownsLance: state.ownsLance }),
  // EE 1034 handles: flight, battle, tunnels, the dragon flag.
  flightState: () => ({ flying: state.flying, gate: flightUnlocked(eco, BACKEND.sessionPaid, BACKEND.purchaseRows, playerName), dragonKilled: sub.dragonKilled }),
  setDragonKilled: (v) => { sub.setDragonKilled(!!v); return sub.dragonKilled; },
  // EE 1037 handles: the Heart's art, the Shadow's fight, the skills.
  heartArt: () => heartArtProfile(),
  bossState: () => {
    const g = sub.monsters.find((m) => m.kind === "guardian");
    return g ? { alive: g.alive, hp: g.hp, phase: guardianPhase(g),
      boss: g.boss ? { state: g.boss.state, slamTick: g.boss.slamTick } : null,
      cell: { gx: g.gx, gy: g.gy } } : null;
  },
  combatState: () => ({ dashCdLeft: Math.max(0, state.dashCdUntil - performance.now()),
    dashing: performance.now() < state.dashUntil,
    charging: !!state.charging, chargeReady: !!state.chargeReady,
    wardCharge: state.wardCharge, charms: { ...state.charms },
    hp: state.hp, dead: state.dead,
    // P-4 (tier 2): the feint's and the shaping strike's clocks.
    feintCdLeft: Math.max(0, state.feintCdUntil - performance.now()),
    feinting: performance.now() < state.feintUntil,
    shapeCdLeft: Math.max(0, SHAPE_STRIKE_CD_MS - (performance.now() - state.shapeLastMs)),
    shapeWindowCount: state.shapeWindowCount }),
  // P-4: what the flute currently holds in this realm.
  snareState: () => sub.monsters
    .filter((m) => m.alive && m.realmId === state.realm && (m.snareTicks || 0) > 0)
    .map((m) => ({ id: m.id, kind: m.kind, snareTicks: m.snareTicks })),
  giveCharm: (kind) => {
    if (kind === "ward") { state.charms.ward = true; state.wardCharge = 1; }
    else if (kind === "swift") state.charms.swift = true;
    else if (kind === "bright") state.charms.bright = true;
    syncHud();
    return { ...state.charms, wardCharge: state.wardCharge };
  },
  viewState: () => ({ fog: scene && scene.fog ? scene.fog.color.getHex() : null,
    hemi: hemi ? hemi.color.getHex() : null,
    inHall: state.realm === "nova" && inDungeon(state.pos.x, state.pos.z) }),
  natureState: () => ({ // wg9 (F-GAME-9): the three nature forms, read back live
    gummies: sub.gummies.filter((g) => g.alive && g.realmId === state.realm)
      .map((g) => ({ id: g.id, kind: g.kind, gx: g.gx, gy: g.gy, hasHp: "hp" in g, hasFight: "fightTicks" in g })),
    muffins: sub.items.filter((it) => it.kind === "muffin")
      .map((it) => ({ id: it.id, realmId: it.realmId, bx: it.bx, bz: it.bz, taken: it.taken,
        accent2: paletteFor(it.realmId).accent2 })),
    fightEvents: sub.fightEvents.length,
    statusLine: statusBoardText() }),
  monstersNear: () => sub.monsters
    .filter((m) => m.alive && m.realmId === state.realm)
    .map((m) => ({ id: m.id, kind: m.kind, hp: m.hp, gx: m.gx, gy: m.gy,
      fightTicks: m.fightTicks || 0, fightStage: m.fightStage || 0,
      recoilTicks: m.recoilTicks || 0, guardTicks: m.guardTicks || 0, hurtSeq: m.hurtSeq || 0 })),
  musicState: () => musicState(),
  musicBar: () => music.barGrid(),
  aggroDiag: () => ({ on: aggroDiagOn, rows: aggroDiagRows(), text: aggroDiagText(aggroDiagRows()) }), // F-GAME-93
  toggleAggroDiag: (force) => toggleAggroDiag(force), // F-GAME-93
  battleState: () => ({ on: battleOn, ins: sfx.stats.battleIns, outs: sfx.stats.battleOuts, winds: sfx.stats.winds, ctx: !!sfx.ctx, cstate: sfx.ctx ? sfx.ctx.state : "none" }),
  tunnelsState: () => ({ standing: sub.tunnels.size, known: tunnelKnownRecords().length,
    link: state.riftLink ? (state.riftLink.tunnel ? state.riftLink.tunnel.key : null) : null }),
  geoState: () => ({ online: BACKEND.online, rows: BACKEND.geoRows.length,
    known: geoKnownRecords().length,
    applied: [...sub.geo.entries()].map(([r, m]) => [r, m.size]) }),
  geoBlockAt: (realm, x, y, z) => {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    return chunkBlock(genChunk(sub, realm, cx, cz), x - cx * CHUNK, y, z - cz * CHUNK);
  },
  geoRefusal: (realm, x, y, z, block) => geoEditRefusal(realm, x, y, z, block),
  sandSkill: () => ({ name: SAND_SKILL_NAME, held: xsSandSkill.held, taught: xsSandSkill.taught, flux: eco.tokens }),
  sandMelt: () => { trySandMelt(); return { held: xsSandSkill.held, flux: eco.tokens, events: xsMeltLayer.events }; },
  meltState: () => ({ cells: [...xsMeltLayer.cells.entries()], events: xsMeltLayer.events,
    foxInMelt: foxInMelt(xsMeltLayer, xsThermalField, Math.floor(state.pos.x), Math.floor(state.pos.z)) }),
  monsterDefeated: () => onMonsterDefeated({ kind: "surface" }),
  realmGenState: () => ({ online: BACKEND.online, rows: BACKEND.genRows.length,
    known: genKnownRecords().length,
    agrees: realmGenAgrees(genKnownRecords()) }),
  genFingerprint: (realm) => realmFingerprint(realm),
  realmRouteState: () => Object.fromEntries(
    REALMS.map((r) => [r.id, realmRouteCheck(r.id)])),
  solverState: () => ({ rows: BACKEND.solverRows ? BACKEND.solverRows.length : null,
    running: solverSession.running, unit: solverSession.unit,
    loadAvg: solverSession.loadAvg, completed: solverSession.completed,
    verified: solverSession.verified, earnedTwelfths: solverSession.earnedTwelfths,
    fracTwelfths: eco.solver.fracTwelfths, credited: eco.solver.creditedUnits.length }),
  solverTestDuty: (d) => {
    solverDutyOverride = (typeof d === "number" && d > 0 && d <= 1) ? d : null;
    return solverDutyOverride;
  },
  solverStartNow: () => solverStart(),
  solverStopNow: () => solverStop(),
  ecoState: () => ({ tokens: eco.tokens, credits: eco.credits, frac: { ...eco.frac }, generator: isGenerator(eco) }),
  ecoAccrue: (seconds) => accrue(eco, seconds, xCreditMultiplier()),
  waypoint: () => ({ beacon: !!(hallBeacon && hallBeacon.visible),
    hud: (() => { const el = $("waypoint"); return el ? el.style.display : "none"; })() }),
  isWarded, classifyStroke, boardData, scoreNow: () => totalScore(sub),
  narration: {
    ready: (id) => narration.ready(id),
    play: (id) => narration.play(id),
    manifest: () => (typeof NARRATION_MANIFEST !== "undefined" ? NARRATION_MANIFEST : {}),
    state: () => narration.debugState(),
  },
  // demo17 handles: Joy's banter — what she has said, and a way to
  // offer her a moment headlessly.
  banter: {
    state: () => ({
      live: banterLive, plays: bs.plays, lastPlayedAt: bs.lastPlayedAt,
      quietUntil: bs.quietUntil,
      lines: [...bs.linePlay.entries()].map(([n, r]) => ({ n, count: r.count })),
      visitedRealms: [...bs.visitedRealms],
      marks: bs.marksMade,
    }),
    fire: (ev) => banterEvent(bs, ev, performance.now()),
    say: (line) => banterSay(line),
  },
  backendFlush: () => backendFlush(),
  licenseSession: () => ({ paid: BACKEND.sessionPaid, source: BACKEND.sessionSource, answer: BACKEND.licenseAnswer }),
  xFactor: () => ({ status: xfState.status, og: xfState.og, halo: xfState.halo, creditMultiplier: xfState.creditMultiplier, copyLine: xCopyLineNow(), surface: xSurfaceStringsNow() }),
  xFactorLogin: () => xFactorLogin(),
  presentLicenseKey: () => presentLicenseKey(),
  // demo10 handles: gravity in subspace — read what this fox knows
  // of the gravity scroll, and feed a read-back line through the
  // same reconcile path the flush uses (a playtest stands in for
  // the chart answering: another fox's shift, read back, attunes
  // this view — the ruling's other half).
  gravityState: () => ({
    dir: sub.gravityOf(state.realm, 0, 0),
    known: gravityKnownRecords().length,
    allowed: gravityShiftAllowed(gravityKnownRecords(), state.realm, playerName, todayStr()),
    correction: !!gravityCorrection(gravityKnownRecords(), state.realm, playerName, todayStr(), Date.now()),
  }),
  gravityReadback: (line) => {
    BACKEND.gravityRows.push(...parseGravityScroll(line));
    BACKEND.dialRows.push(...parseDialScroll(line));
    reconcileGravity();
    reconcileDial();
  },
  dialState: () => ({
    mag: state.dialMag, freq: state.dialFreq, open: state.dialOpen,
    pattern: state.dialPattern,
    unlocked: dialRangeUnlocked(isGenerator(eco) || BACKEND.sessionPaid, !!sub.dragonKilled),
    prompt: joyMorsePrompt,
    introduced: morseDeck.introduced,
  }),
  invertFx: () => ({
    active: invertFxActive(performance.now()),
    slow: INVERT_SLOW, ms: INVERT_FX_MS,
  }),
  // demo18 handle: the warp announcement — how often it has fired,
  // whether it is on screen right now, and the words it throws.
  warpText: () => ({
    shown: warpShown,
    active: state.warpT0 > 0 && performance.now() - state.warpT0 < WARP_MS,
    text: WARP_TEXT, ms: WARP_MS,
  }),
  loginUrl: () => loginUrl(),
  hasToken: () => !!gameToken(),
  skyInfo: () => ({ stars: starField(state.realm).length, galaxies: SKY_GALAXIES.length,
    galaxyPoints: allGalaxyPoints(140, state.realm).length, dome: !!skyDome,
    galaxyGlows: skyGalaxyGlows ? skyGalaxyGlows.children.length : 0,
    realm: state.realm, viewpoint: subspaceViewpoint(state.realm),
    galaxyViews: skyGalaxiesForRealm(state.realm),
    galaxyGlowSizes: SKY_GALAXIES.map((g) => 2 * SKY_DOME_RADIUS * Math.tan(galaxyView(g, state.realm).angularRadiusRad)),
    stops: skyStopsFor(paletteFor(state.realm)).map((s) => s.color) }),
  authPrompt: () => ({ shown: authPromptShown, dismissed: authPromptDismissed,
    decision: authPromptDecision({ hasToken: !!gameToken(),
      hasKey: !!((eco.entitlement && eco.entitlement.key) || eco.pendingGiftKey),
      dismissed: authPromptDismissed, online: BACKEND.online }) }),
  showAuthPrompt: () => maybeShowAuthPrompt(),
  dismissAuthPrompt: () => dismissAuthPrompt(),
  saveJson: () => saveFileContents(),
  // demo6 handles: player forms — standing, apply, the world.
  formStanding: (text) => {
    const s = formStanding(text);
    return { bytes: s.bytes, cap: s.cap, refused: s.refused, leeway: s.leeway,
      errors: s.parsed.errors,
      frames: s.parsed.frames.map((f) => ({ type: f.type, coord: f.coord,
        w: f.bounds ? f.bounds.w : null, h: f.bounds ? f.bounds.h : null,
        need: f.bounds ? frameNeed(f) : null })) };
  },
  formApply: (text) => {
    const r = applyForm(formState, text, Date.now());
    if (r.ok) {
      persistForm();
      formPublish(text, formState.appliedAt);
      formAnimT = 0; formFrameIdx = 0;
      refreshFormSurfaces();
    }
    return { ok: r.ok, reason: r.reason || null };
  },
  formClear: () => {
    clearForm(formState);
    persistForm();
    if (formSprite) formSprite.visible = false;
    drawPortrait();
    return true;
  },
  formState: () => JSON.parse(JSON.stringify(formState)),
  formExamples: () => FORM_EXAMPLES,
  formWorld: () => ({ worn: !!formState.text, frame: formFrameIdx,
    spriteInScene: !!formSprite, spriteVisible: formSprite ? formSprite.visible : false }),
  formBench: async (text) => {
    const t0 = performance.now();
    const s = formStanding(text);
    const t1 = performance.now();
    const fc = formCanvases(text);
    if (fc) await whenFormReady(fc);
    const t2 = performance.now();
    return { bytes: s.bytes, refused: s.refused, frames: fc ? fc.frames.length : 0,
      parseMs: +(t1 - t0).toFixed(2), rasterMs: fc ? +(t2 - t1).toFixed(2) : null };
  },
  // demo4 handles: the economy — ledgers, entitlement, the record.
  ecoState: () => JSON.parse(JSON.stringify(eco)),
  ecoAccrue: (seconds) => {
    accrue(eco, seconds, xCreditMultiplier());
    persistEco();
    syncHud();
    return JSON.parse(JSON.stringify(eco));
  },
  // demo5 handles: the ladder shop — buy a rung, read the ladder.
  ecoBuyRung: (id) => {
    const r = buyRung(eco, id, Date.now());
    if (r.ok) { persistEco(); applyLamp(); syncHud(); renderBoard(); }
    return r.ok ? { ok: true } : { ok: false, reason: r.reason };
  },
  ladderState: () => JSON.parse(JSON.stringify(eco.ladder)),
  // v5 handles (playtest + Will's poking)
  sfxStats: () => ({ ...sfx.stats }),
  // 2026-11-26 handles: the unwatched-tab hold, the touch layer,
  // the optional UI components.
  audioState: () => ({
    ctx: sfx.ctx ? sfx.ctx.state : null,
    heldSuspend: sfx.heldSuspend,
    narrationHeld: narration.held,
  }),
  touchState: () => ({
    touch: document.body.classList.contains("touch"),
    mode: touch.mode,
  }),
  extrasState: () => state.extras,
  // 2026-11-26 handle: the Shadow encounter and its strike hint.
  encounterState: () => ({
    guardian: state.guardianEncounter,
    label: strikeBindingLabel(
      state.scheme, document.body.classList.contains("touch")),
  }),
  outboxState: () => ({
    queued: outbox.length, folded: outboxFolded.length, dropped: outboxDropped,
  }),
  dismissSplash,
  trailState: () => ({ live: trail.live, fed: trail.fed, dropped: trail.dropped }),
  cycleBrush,
  setBrush: (i) => { state.brush = i; },
  toggleLamp,
  // Fox Vision handles (demo11): the sense's state, and per-thing
  // readings a test can take without trusting pixels.
  toggleFoxVision,
  foxVisionState: () => ({
    on: state.foxVision, inHall: playerInHall(), active: foxVisionActive(),
  }),
  familiarSeen: (id) => {
    const m = sub.monsters.find((mm) => mm.id === id);
    return m ? familiarSeen(m) : false;
  },
  monsterLit: (id) => {
    const mesh = monsterMeshes.get(id);
    return mesh ? mesh.userData.visionLit === true : false;
  },
  monsterOpacity: (id) => {
    const mesh = monsterMeshes.get(id);
    return mesh ? (mesh.userData.opacity || 0) : 0;
  },
  openIntroViewer, closeIntroViewer,
  introVideoReady: () => !!window.__INTRO_VIDEO,
  // feedback #27 handles: portal views + realm palettes
  portalState: () => state.rift ? {
    open: true, view: !!portalView, viewOk: state.rift.viewOk,
    renders: portalView ? portalView.renders : 0,
    destRealm: portalView ? portalView.dest.realmId : null,
    targetType: state.rift.target.type,
    // the link (Will, 2026-11-24): one door, two ends — a test
    // can tell the same door crossed twice from two doors.
    linkId: state.riftLink ? state.riftLink.id : null,
    crosses: state.riftLink ? state.riftLink.crosses : 0,
    end: state.rift.end,
    // the link's subspace span (Leg A): the coordinate difference
    // the standing door crosses, and the ring geometry it bought.
    delta: state.rift.geo ? state.rift.geo.delta : null,
    distance: state.rift.geo ? state.rift.geo.distance : null,
    ringRadius: state.rift.geo ? state.rift.geo.radius : null,
    ringSegments: state.rift.geo ? state.rift.geo.segments : null,
  } : { open: false },
  portalPixels: () => {
    if (!portalRT || !portalView) return null;
    renderPortalView(performance.now(), true);
    const w = portalRT.width, h = portalRT.height;
    const buf = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(portalRT, 0, 0, w, h, buf);
    const fog = paletteFor(portalView.dest.realmId).fog;
    const fr = (fog >> 16) & 255, fg = (fog >> 8) & 255, fb = fog & 255;
    let paleCool = 0, nonFog = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const r = buf[i], g = buf[i + 1], b = buf[i + 2];
      if (b > r + 25 && b > 120) paleCool++;
      if (Math.abs(r - fr) + Math.abs(g - fg) + Math.abs(b - fb) > 24) nonFog++;
    }
    return { paleCool, nonFog, total: w * h };
  },
  palettes: () => Object.fromEntries(Object.keys(REALM_PALETTES).map((k) => [k, paletteFor(k)])), // wg7: derived palettes, not the non-color constants table
  // Leg A handles: the realms' subspace coordinates and the ring
  // geometry any pair's difference implies (no rift need stand).
  realmCoord: (id) => realmCoord(id),
  riftGeometry: (a, b) => riftRingGeometry(a, b),
  homePalette: () => paletteFor("nova"), // wg7: HOME_PALETTE now holds only non-color constants; the home palette is the derived one
  paletteNow: () => ({
    realm: state.realm, applied: appliedPaletteRealm,
    fog: scene.fog ? scene.fog.color.getHex() : null,
    tableFog: viewPalette(state.realm).fog,
  }),
  // EE ~1395-1397 handles: The Workshop — lights state, the pure
  // initial-lights seam driven by a stated preference, the toggle,
  // and the crafting tables (spots, aimed, panel).
  workshopState: () => ({
    realm: state.realm, lights: state.workshopLights,
    palette: viewPalette("workshop"),
    derived: paletteFor("workshop"),
    tables: craftingTableSpotsFor(state.realm),
    tableAimed: craftingTableAimed(),
    panelOpen: $("crafting").style.display === "block",
  }),
  workshopInitial: (prefersLight) => workshopLightsInitial(prefersLight),
  workshopToggle: () => toggleWorkshopLights(),
  // EE 1372 handles (F-GAME-45..58): the identity record as the
  // save holds it, and the Workshop's viewport state.
  identityState: () => JSON.parse(JSON.stringify(identity)),
  viewportState: () => ({
    broken: !!identity.rescue,
    list: viewportList(identity, !!identity.rescue),
    aimed: viewportAimed() ? viewportAimed().vp : null,
    looking: state.viewportLook ? state.viewportLook.view : null,
  }),
  craftingToggle: (force) => toggleCrafting(force),
  applyPalette: (id) => applyRealmPalette(id),
  screenPos: () => (introScreen ? introScreen.position : null),
  // demo8 handles: the telling door — queue, read-back, the door.
  ideaState: () => ({
    coord: BACKEND.ideaCoord,
    queued: ideaOutbox.length,
    rows: JSON.parse(JSON.stringify(BACKEND.ideaRows)),
    panelOpen: $("ideas").style.display === "block",
  }),
  ideaSubmit: (title, body) => submitIdea(title, body),
  ideaToggle: (force) => toggleIdeas(force),
  doorPos: () => (tellingDoor ? tellingDoor.position : null),
  doorAimed: () => tellingDoorAimed(),
  teleportTo(x, z) {
    // A2-GRAV fixture fix (F-GAME-4): teleportTo had its own copy
    // of the normal-gravity placement — it now takes the same
    // gravity-aware stand (surfaceStandY) and the same gravDir
    // sync as respawnAtArrival, so a debug teleport inside an
    // inverted realm lands on the vault, not through the floor.
    state.pos.set(x + 0.5, surfaceStandY(state.realm, x, z), z + 0.5);
    state.vel.set(0, 0, 0);
    state.gravDir = sub.gravityOf(state.realm, scrollOfBlock(x), scrollOfBlock(z));
    const { sx, sy } = playerScroll();
    ensureNeighborhood(state.realm, sx, sy);
  },
  surfaceY(x, z) { return heightAt(state.realm, x, z) + 1; },
  // The Esc menu (2026-11-26): state + the same doors the menu's
  // own rows take, so tests exercise the real behavior.
  menuState() {
    return {
      open: menuIsOpen(),
      panel: MENU_PANELS.find((p) => $(p).style.display === "block") || null,
      newGameArmed,
    };
  },
  toggleMenu: (f) => toggleMenu(f),
  newGameKeys: () => [...NEW_GAME_KEYS],
  questGiverState: () => JSON.parse(JSON.stringify(qgState)),
  bindings: () => ({ ...BIND }),
  bindingFor: (action) => BIND[action],
  setBinding: (action, code) => { setBinding(action, code); return { ...BIND }; },
  settings: () => ({ ...SETTINGS }),
  masterGain: () => (sfx.master ? sfx.master.gain.value : null),
  renderScaleNow: () => (renderer ? renderer.getPixelRatio() : null),
  renderRadius: () => RENDER_R,
  lanState: () => LAN.state(),
  // MP-1 handle: the room as this client judges it — probes assert
  // from the client's own state, never the server's log.
  mpState: () => ({
    pref: mp.pref, connected: mp.connected, id: mp.selfId, realm: mp.realm,
    self: { p: [state.pos.x, state.pos.y, state.pos.z], realm: state.realm },
    remotes: [...mp.roster.values()].map((e) => {
      const s = mpSampleAt(e, performance.now());
      return { id: e.id, name: e.name, p: s ? s.p : null, h: s ? s.h : null };
    }),
    together: { ...mp.together }, hp: state.hp, dead: state.dead,
    house: [...mp.house.values()].map((e) => ({ id: e.id, name: e.name, realm: e.realm })),
    lastHeal: mp.lastHeal, pulsesSent: mp.pulsesSent,
  }),
  mpPulse: () => mpPulse(),
  mpHurt: (n) => { hurtPlayer(Number(n) || 0, null, null); return state.hp; },
  openToLan: () => LAN.openToLan(),
  mergeState: () => ({
    online: BACKEND.online, hasToken: !!gameToken(),
    waiting: marksWaiting(), ecoWaiting: ecoOutbox.length,
  }),
  mergeToHosted: () => mergeToHosted(),
  worldPhext: () => downloadWorldPhext(),
  // W-2: the feedback door — the URL this build would open, and
  // the door itself, so probes exercise the real path.
  feedbackUrl: () => feedbackUrl(SHIP_EE),
  openFeedbackDoor: () => openFeedbackDoor(),

};
// The test console's handle (2026-11-26): the same surface the
// person at the keyboard gets — open it, run a line, read the pane.
window.NOVA_FOX3.nfConsole = {
  open: () => nfConsoleToggle(true),
  close: () => nfConsoleToggle(false),
  toggle: () => nfConsoleToggle(),
  isOpen: () => nfCon.open,
  busy: () => nfCon.busy,
  run: (line) => nfConsoleRun(line),
  text: () => nfCon.out.innerText,
};
