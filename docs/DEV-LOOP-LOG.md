# DEV-LOOP-LOG — Nova Fox dev loop pipeline state

_Persisted pipeline state for the epoch dev loop (DEV-LOOP.md).
Each tick advances the mid-pipeline item by exactly one stage:
harvest → choose → design → build → test → ship → close.
Streams rotate player-idea → monster → engine; player ideas
oldest unshipped first._

> **Scroll claims:** coordinates named in this log are historical as
> written. The planner of record is `docs/SCROLL-REGISTRY.md` — gravity
> `1.1.1/1.1.5/1.1.1`, forms `1.1.1/1.1.6/1.1.1` (Will, ratified
> 2026-11-26), ideas allocated `1.1.1/1.1.7/1.1.1` (planner —
> `ideaCoord` still at 1.1.6 in code must move before the idea door
> merges into a forms-carrying tree).

## EE 952 — 2026-11-26 14:56 CST — HARVEST + CHOOSE (loop start)

- **Log created.** No prior DEV-LOOP-LOG existed; no item was
  mid-pipeline. This is the loop's first recorded tick.
- **Harvest — ideas scroll (phext.tech /api/v2 gateway,
  nova-phox-world):** TOC lists exactly one scroll,
  1.1.1/1.1.1/1.1.1 ("#0 verify — backend round-trip verified
  at deployment [emise-deploy]"). Selects of the board
  (1.1.1/1.1.2/1.1.1) and ledger (1.1.1/1.1.4/1.1.1)
  coordinates returned HTTP 200 with empty bodies — those
  scrolls hold no content yet. **No ideas scroll exists and
  no player ideas have been submitted** — expected state:
  the in-game idea door is not built, so there is no channel
  by which a player idea could have arrived.
- **Harvest — day's dated note (~/memory/2026-11-26.md):**
  no player ideas dropped in chat; the day's Nova Fox intake
  is Will's rulings (D1, D2, D12 Fork B, ship-EE versioning,
  customizable player forms, in-game roadmap — all inscribed
  in LAUNCH.md) and the queued items in DEV-LOOP.md.
- **Standing first task check:** the idea door is NOT built
  in the current build — grep of demo6 sources (game3.js,
  world.js, economy.js) finds no idea-submission code (only
  guideAdvance / Euclidean false positives). Current build
  tree: demo6; live build is EE 948 per LAUNCH.md.
- **CHOOSE:** Item #1 = **the in-game idea door** (stream:
  player-idea; standing first task). An in-world affordance
  that posts player ideas to the ideas scroll through the
  gateway's login-token write path (POST /api/v2/insert,
  ~115/min budget), with submitted / picked / shipped states
  visible to players. Behind it in queue: customizable
  player forms, then the in-game product roadmap panel
  (DEV-LOOP.md, Queued from Will).
- **Next tick:** DESIGN stage for Item #1 — design notes
  for the idea door written before any code.

## EE 953 — 2026-11-26 15:04 CST — DESIGN — Item #1: the in-game idea door

- **Stage advanced:** DESIGN (previous tick EE 952: HARVEST +
  CHOOSE picked Item #1, the idea door). No code written this
  tick. Next tick: BUILD.
- **Grounded in the current build (demo6, read this tick):**
  `BACKEND` in game3.js — base `https://phext.tech`, phext
  `nova-phox-world`, scrolls: log `1.1.1/1.1.1/1.1.1`, board
  `1.1.1/1.1.2/1.1.1`, purchase record `1.1.1/1.1.3/1.1.1`,
  economy ledger `1.1.1/1.1.4/1.1.1`, forms `1.1.1/1.1.5/1.1.1`.
  Writes are `POST /api/v2/insert?p=nova-phox-world&c=<coord>`
  with the game login token as Bearer (token from
  `/api/game-login`, kept in localStorage; reads are public
  `GET /api/v2/select`). All inserts share `insertBudget()` —
  115/min held under the gateway's 120/min. Queues follow the
  marks/eco outbox discipline: persisted locally the moment
  they happen, flushed oldest-first under token + budget,
  401 drops the token and keeps the queue, 429 sets a 25 s
  retry clock, and nothing is shown as landed until it is
  actually read back.

### Design — the door in the world's terms

- **What it is:** a standing door in Nova Prime on the taught
  path near Arrival — fixed scenery, not a rift (rifts are
  player-opened travel links, one at a time; this door never
  moves and carries nobody anywhere). A door frame with a
  warm light and hover text in the game's hover idiom:
  *"the telling door — leave an idea for the world."*
  Walking up to it offers the prompt; the same panel also
  opens with the **I** key and from a "leave an idea" button
  in the board panel (B), so mobile and far-from-the-door
  players reach it too. Player-facing copy stays under the
  veil throughout: no phext / gateway / token words in-game.
- **What the player does:** writes a title and a short
  telling (what they wish the world had), sees it leave with
  their fox name on it, and can come back to watch its state
  change: **told → taken up → in the world**, the last with
  its ship-EE number shown (EE is always visible per the
  2026-11-26 14:56 ruling). If they are not signed in, the
  idea waits on their machine under a plain label and the
  panel offers the same sign-in door the board uses; it is
  never shown as told until the shared chart reads it back.
- **What it teaches:** that the world listens and answers by
  changing — the loop made visible at the exact spot a new
  player already walks. No new narration beat in v1 (keeps
  the build off the recording pipeline); hover text + a
  first-approach toast carry the teaching.

### Design — the build shape (for the BUILD tick)

- **New scroll:** ideas at **`1.1.1/1.1.6/1.1.1`** in
  `nova-phox-world` — the next free coordinate in the
  established row (…1.1.3 purchase, 1.1.4 ledger, 1.1.5
  forms). Added to `BACKEND` as `ideaCoord`, with
  `BACKEND.ideaRows` holding only rows actually read back.
- **New pure module `ideas.js`** (same discipline as
  economy.js / forms.js: no DOM, no storage, no clock —
  unit-testable): line format, parse, status resolution,
  caps. One append-only scroll, two line kinds:
  - `IDEA|v1|<id>|<fox name>|<submitted ts ms>|<title b64>|<body b64>`
    — title/body base64-UTF-8 (the forms chart-line pattern)
    so player text can hold pipes, newlines, and any
    alphabet without breaking the line format.
  - `STATUS|v1|<idea id>|<submitted|picked|shipped>|<ts ms>|<ship EE or ->`
    — submitted is implicit in the IDEA line; picked and
    shipped are appended STATUS lines; the latest STATUS
    for an id wins. The loop's CLOSE stage marks a shipped
    idea by appending its STATUS line (ship EE included)
    through the same write path — no scroll is ever edited.
  - **ID:** submit-ts in base36 + 4 random base36 chars,
    checked against read-back rows for collision.
  - **Caps (module constants, refused past the cap, never
    truncated silently):** title ≤ 80 chars, body ≤ 1,000
    chars. Idea text is data only — rendered via text
    nodes / escaped text, never as HTML; no script surface.
- **Queue:** a dedicated persisted idea outbox
  (`nova-phox-idea-outbox` in localStorage) mirroring the
  eco outbox: queued at submit, flushed inside
  `backendFlush()` under the shared `insertBudget()`,
  token-gated, oldest first, honest stop at first refusal.
  One submit = one insert; a short client cooldown keeps a
  double-tap from spending two.
- **Panel:** `#ideas` overlay in the board panel's idiom
  (hudpanel): a title field, a body field, a "tell the
  world" button, then two lists — *your ideas* (waiting /
  told / taken up / in the world + EE, waiting ones labelled
  as on-this-machine) and *lately told* (latest 20 read-back
  ideas with suggester name + state). This is deliberately
  NOT the queued roadmap panel: the door shows idea states;
  the roadmap item (behind forms in the queue) reuses this
  scroll's data beside the leaderboard when its turn comes.
- **Untouched by this item (rulings preserved):** the Lance
  stays unruled/dormant, token parameters (n)/(o) keep draft
  behavior, price stays $6 via Gumroad only, no tier gating
  — launch-day features are everyone's, so the door is open
  to free and paid foxes alike (sign-in is the gateway's
  requirement for any shared write, not a paywall).
- **BUILD acceptance (next stages):** build in a fresh
  **demo7** tree copied from demo6 (demo6 is never edited
  once staged). TEST must cover: serialize/parse round-trip
  incl. unicode + pipes/newlines in body text, status
  resolution (latest wins; shipped carries its EE), caps
  enforced, offline submit queues and flushes exactly one
  insert to `1.1.1/1.1.6/1.1.1` on sign-in, read-back renders
  state honestly — with the existing unit suite fully green
  and e2e real counts, per DEV-LOOP.md.
- **Next tick:** BUILD — dispatch a builder subagent with a
  self-contained brief against this design, landing in
  demo7.

## EE 955 — 2026-11-26 15:20 CST — BUILD — Item #1: the in-game idea door

- **Stage advanced:** BUILD (previous tick EE 953: DESIGN). Builder
  subagent dispatched with a self-contained brief against the
  EE 953 design; build landed, not staged, not shipped. Next
  tick: TEST.
- **Tree deviation, recorded:** the design named demo7, but
  demo7 already existed with older pre-forms content (no
  forms.js, no formCoord in its game3.js) — not a fresh demo6
  copy and not safe to overwrite. The build instead landed in
  a fresh **demo8** copied from demo6 (`cp -a`); demo6 and
  demo7 were not edited by the builder.
- **Built (demo8):** new pure module `ideas.js` (IDEA/STATUS
  line formats exactly as designed, base64-UTF-8 title/body,
  latest-STATUS-wins resolution, shipped carries its EE,
  `makeIdeaId` ts-base36 + 4 random base36, caps
  title ≤ 80 / body ≤ 1,000 refused never truncated);
  `build3.py` inlines ideas.js like forms.js; `game3.js` gains
  BACKEND.ideaCoord `1.1.1/1.1.6/1.1.1` + read-back into
  BACKEND.ideaRows, the persisted `nova-phox-idea-outbox`
  flushed inside backendFlush() under the shared insertBudget
  (token-gated, oldest-first, 401 keeps queue, 429 sets the
  25 s retry clock, 3 s submit cooldown, id collision re-roll);
  `page3.html` gains the `#ideas` hudpanel (title/body fields,
  cap counter, "tell the world", your-ideas and lately-told
  lists, all player text via textContent — no innerHTML),
  the `#doorline` hover overlay, help entry for I, and the
  board panel's "leave an idea" button. The telling door is
  fixed scenery at blocks (13, 10) in Nova Prime east of
  Arrival on the taught path: wooden frame, warm pane + light,
  hover text as designed, first-approach teaching toast once
  per machine, panel opens on approach / I key / click-tap /
  board button. Signed-out submits queue locally under the
  plain on-this-machine label with the board's sign-in
  affordance. Rulings untouched: Lance dormant, token (n)/(o)
  draft behavior, Gumroad/price code, no tier gating.
- **Builder's own checks (not the TEST verdict):** build3.py
  assembled index.html (5,017,909 bytes at builder's run;
  5,018,996 bytes at coordinator spot-check EE 955);
  `node --check` clean on ideas.js, game3.js, economy.js,
  forms.js, world.js, test3.mjs and the built module;
  builder's test3.mjs run: 271 passed, 0 failed, including
  the 20 new idea checks. Coordinator spot-check: ideas.js
  present and syntax-clean, ideaCoord present in game3.js,
  exactly one NF_SHIP_EE token in built index.html.
- **Deviations named by the builder:** (1) demo8 for demo7,
  above. (2) KeyI conflict: I is note 8 on the instrument's
  letter row — per the binding design, KeyI now opens/closes
  the panel (intercepted before the letter-note path); note 8
  remains playable via Digit8; typing in the idea fields is
  guarded so letters fire no game verbs.
- **Builder observation:** demo6/demo7 mtimes (~21:13 UTC)
  postdate the builder's ~21:12 UTC copy — concurrent activity
  by another process touched those trees; the builder wrote
  only to demo8, which is a faithful copy of demo6 as of the
  copy moment. Flagged for the TEST tick to keep in mind.
- **Next tick:** TEST — full unit suite must be fully green
  and e2e run with real counts against demo8 (builder exposed
  NOVA_FOX3.ideaState/ideaSubmit/ideaToggle/doorPos/doorAimed
  handles for it); any new failure is named and the item
  returns to BUILD or is parked with the reason recorded.

## EE 955 — 2026-11-26 15:24 CST — TEST — Item #1: the in-game idea door — NOT GREEN, returns to BUILD

- **Stage advanced:** TEST (previous tick EE 955: BUILD in
  demo8). Verdict: **NOT GREEN — item does not proceed to
  SHIP; it returns to BUILD** with the failures below named,
  per DEV-LOOP.md (a new failure is named, never absorbed).
  This is the item's first failed TEST stage.
- **Unit suite (demo8, `node test3.mjs`): fully green —
  271 passed, 0 failed**, exit 0, including all 20 new
  `idea:` checks and the exactly-once ship-stamp token check.
  Idea coverage confirmed by test name: serialize/parse
  round-trip incl. unicode + pipes/newlines; status
  resolution latest-STATUS-wins with shipped carrying its
  EE; caps title ≤ 80 / body ≤ 1,000 refused past the cap,
  never truncated.
- **E2E (`node cdp_test3.mjs` against demo8): FAILED TO
  COMPLETE, twice** — exit code 13 both runs, no pass/fail
  summary ever printed, no console-error count reported.
  Failure mode: CDP `Runtime.evaluate` promise never settles
  (Node "unsettled top-level await" at cdp_test3.mjs:161 run
  1 — after 1 ok, "page boots, NOVA_FOX3 handle present" —
  and at :155 run 2, 0 ok). Chrome binary present
  (157.0.8103.81), harness syntax clean. Evidence does not
  attribute this to game code, but e2e is unambiguously not
  green; it needs investigation / a re-run in a clean
  environment before any ship decision.
- **Harness fix made this tick (demo8 only, allowed):**
  cdp_test3.mjs URL corrected demo6 → demo8 — as inherited
  it would have tested the wrong tree. No game code touched.
- **Acceptance items covered by NEITHER suite (named gap):**
  (1) offline submit queues in the idea outbox; (2) flush =
  exactly one insert to `1.1.1/1.1.6/1.1.1` on sign-in;
  (3) read-back renders state honestly (BACKEND.ideaRows /
  panel rendering). Also: e2e has zero idea-door checks —
  `grep -i idea cdp_test3.mjs` = 0 hits; the exposed
  ideaState/ideaSubmit/ideaToggle/doorPos/doorAimed handles
  are unused by the harness.
- **Ship-token check:** exactly one stamped token in built
  index.html, `NF_SHIP_EE:950` (pre-ship value from demo6
  lineage; re-stamped only at SHIP). ideas.js inlined and
  `ideaCoord: "1.1.1/1.1.6/1.1.1"` present in the built file.
- **Next tick:** BUILD (return) — investigate the e2e CDP
  unsettled-await abort and add the missing coverage:
  idea-door e2e using the exposed handles, plus unit/e2e
  coverage for offline queue, single-insert flush on
  sign-in, and read-back state rendering. Item ships
  nothing this tick — a skipped ship, recorded.

## EE 961 — 2026-11-26 16:00 CST — BUILD (return) — Item #1: the in-game idea door

- **Stage advanced:** BUILD return (previous tick EE 955: TEST
  NOT GREEN, returned to BUILD). Builder subagent dispatched
  with a self-contained brief; build landed in a fresh tree,
  not staged, not shipped. Next tick: TEST (second attempt).
- **Tree:** fresh **demo14** copied (`cp -a`) from demo8;
  demo8 and demo9–demo13 untouched (verified: `diff -rq`
  demo8 vs demo14 shows ONLY cdp_test3.mjs and test3.mjs
  differ; game sources and rebuilt index.html /
  _built_module3.mjs byte-identical to demo8). No game-code
  changes were needed and no test seam was needed — the
  fault was entirely in the harness; `window.fetch` is the
  stub point and backendFlush / ideaState / ideaSubmit /
  ideaToggle were already exposed.
- **Root cause of the e2e CDP unsettled-await abort —
  HARNESS, not game code:** (1) the harness hard-coded CDP
  port 9335, shared by every sibling tree; concurrent
  sibling harnesses/ Chromes collide on it — a second
  harness's wsUrl() takes the first page on the shared port
  (another tree's Chrome) and its navigate/shutdown steals
  or kills this run's page mid-evaluate (sibling trees
  already carried private ports for exactly this: demo9
  9347, demo10 9341, with comments naming the collision).
  (2) `send()` had no timeout and no websocket-close
  handling, so a response that never arrives leaves the
  promise pending forever → Node exit 13 "unsettled
  top-level await", no summary — exactly TEST's failures
  at cdp_test3.mjs:155/:161. (3) `evalJs` assumed
  `m.result` always exists; a CDP error response crashed
  it and masked the real error.
- **Fixes (demo14/cdp_test3.mjs only):** URL → demo14;
  port 9335 → **9353** (private, reason commented);
  `send()` bounded 30 s wait that rejects NAMING the method
  + message id (fails the awaiting check by name, swallows
  nothing); CDP `m.error` responses reject with their text;
  `ws.onclose` rejects every pending call by name; `evalJs`
  guards a missing result and names the expression.
- **New coverage (demo14):** 15 new e2e `idea door:` checks
  — door at blocks (13,10) (doorPos 13.5/10.5), doorAimed
  live, panel toggles, ideaCoord 1.1.1/1.1.6/1.1.1; with a
  fake chart stubbed at the fetch level (insert appends,
  select reads back; the game's own probe/flush/read-back
  code does the work): signed-out submit via the real panel
  button queues exactly one `nova-phox-idea-outbox` entry
  with zero inserts while signed out, labelled "waiting on
  this machine"; sign-in flush = exactly one insert to
  1.1.1/1.1.6/1.1.1 (a single IDEA|v1| line), queue drained;
  read-back renders told → taken up → in the world · EE 999
  honestly in #idea-yours / #idea-lately as stub STATUS
  lines land. Plus 2 new unit `idea:` checks (one queued
  line resolves to exactly one read-back telling; empty
  chart reads back as zero tellings). Builder's own harness
  bug found + fixed during runs: the sign-in token must be
  set JSON-encoded (the game's LS wrapper JSON-parses it).
- **Builder's own checks (not the TEST verdict):**
  `node --check` clean on cdp_test3.mjs, test3.mjs,
  game3.js, ideas.js. **Unit: 273 passed, 0 failed**
  (271 prior + 2 new), exit 0. **Full e2e: NOT GREEN,
  reported plainly** — two full runs wrecked by host
  contention (load avg 28.9 on this 1.5-CPU shared cell,
  multiple sibling e2e/Chrome runs active): Run A
  (20.6 min) 119 passed / 36 failed, exit 1 — the suite now
  COMPLETES with a summary (previously impossible);
  failures were timing cascades (walking/guide/crossing
  timeouts, eco purse drift over the 20-min runtime) plus
  the idea-flush cascade from the since-fixed token bug
  (8 of 13 idea checks passed in-run). Run B (4.8 min,
  after the token fix) 41 passed / 17 failed, exit 1 —
  Chrome's CDP connection closed mid-run at the gesture
  section, now NAMED by the new hardening ("CDP connection
  closed while waiting for Input.dispatchMouseEvent",
  summary printed); never reached the idea section.
  **Focused idea-door probe** (the harness's idea section
  run standalone against demo14's built page,
  /tmp/idea_probe.mjs): **14 passed, 0 failed** — door,
  panel, offline queue = 1, sign-in flush = exactly 1
  insert to 1.1.1/1.1.6/1.1.1, read-back states + EE,
  panel close.
- **Build:** `python3 build3.py` rebuilt demo14 index.html,
  5,018,996 bytes, byte-identical to demo8's build;
  NF_SHIP_EE:950 stands exactly once — token unchanged.
- **Next tick:** TEST (second attempt) against demo14 —
  full unit suite must be fully green and full e2e must
  complete green with real counts; the TEST tick should
  run e2e when sibling e2e jobs are not saturating the
  host, since both BUILD-return full runs were defeated
  by contention / a Chrome death, not by the (now fixed)
  CDP abort. If TEST fails a second time, that triggers
  the loop's report-to-Will condition (same item fails
  TEST twice). Item ships nothing this tick — a skipped
  ship, recorded.

## EE 961 — 2026-11-26 16:03 CST — TEST (second attempt, partial) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED (not a failure)

- **Stage advanced:** TEST (previous tick EE 961: BUILD return
  in demo14). Verdict this tick: **INCONCLUSIVE — item stays
  at TEST**; this does NOT count as a second TEST failure.
  Item ships nothing this tick.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, including all 22 `idea:`
  checks (20 prior + 2 new from the BUILD return: one queued
  line resolves to exactly one read-back telling; empty chart
  reads back as zero tellings).
- **E2E: NOT RUN — deferred on host contention, per the
  BUILD-return tick's own guidance** ("run e2e when sibling
  e2e jobs are not saturating the host"). At TEST time the
  host (1.5-CPU shared cell) carried THREE concurrent sibling
  e2e suites — demo11 (started ~21:58 UTC), demo13 (~22:00
  UTC), demo18 (~22:01 UTC) — load average 17.07 at tick
  start, 11.79 at deferral. Both prior full e2e runs in the
  BUILD return were defeated by exactly this contention /
  a Chrome death, not by game code, and the focused idea-door
  probe there passed 14/0. Adding a fourth concurrent suite
  would manufacture a timing-cascade result, not evidence.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained; full e2e must complete
  green with real counts before SHIP. If that e2e run fails
  on its merits, that is the item's second TEST failure and
  triggers the report-to-Will condition.

## EE 962 — 2026-11-26 16:08 CST — TEST (continued) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED AGAIN (not a failure)

- **Stage advanced:** TEST continues (previous tick EE 961:
  TEST partial, e2e deferred on contention). Verdict this
  tick: **INCONCLUSIVE — item stays at TEST**; this does NOT
  count as a second TEST failure. Item ships nothing.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, re-confirmed this tick
  including all 22 `idea:` checks.
- **E2E: NOT RUN — deferred again on host contention, worse
  than last tick.** At tick start load average 15.78 with
  sibling e2e suites active (demo11 run3 from 21:58 UTC,
  demo18, plus unnamed suites started 22:04–22:05 UTC);
  by 22:08 UTC load average had risen to **26.34** with
  **6 concurrent `node cdp_test3` processes** on this
  1.5-CPU shared cell. Running a fourth-plus full e2e now
  would manufacture timing-cascade failures, not evidence
  — the same contention that defeated both BUILD-return
  full runs. The focused idea-door probe from the BUILD
  return (14 passed, 0 failed) remains the latest e2e-level
  evidence for the door itself.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained and load has fallen;
  full e2e must complete green with real counts before
  SHIP. If that e2e run fails on its merits, that is the
  item's second TEST failure and triggers the
  report-to-Will condition.

## EE 963 — 2026-11-26 16:13 CST — TEST (continued) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED AGAIN (not a failure)

- **Stage advanced:** TEST continues (previous tick EE 962:
  TEST continued, e2e deferred on contention). Verdict this
  tick: **INCONCLUSIVE — item stays at TEST**; this does NOT
  count as a second TEST failure. Item ships nothing.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, re-confirmed this tick
  including all 22 `idea:` checks.
- **E2E: NOT RUN — deferred again on host contention.**
  At tick start load average 1-min had fallen to 1.48 but
  5/15-min averages remained 10.94/13.41 with sibling e2e
  work still active (demo17 `cdp_test3.mjs` from 22:10 UTC,
  demo13 menu probe, fox-vision probe against demo11);
  during this tick's unit run load rose again to **15.37**
  on this 1.5-CPU shared cell, with a sibling
  `node cdp_test3.mjs` still running at tick end. Running
  the full e2e now would manufacture timing-cascade
  results, not evidence — the same contention that defeated
  both BUILD-return full runs. The focused idea-door probe
  from the BUILD return (14 passed, 0 failed) remains the
  latest e2e-level evidence for the door itself.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained and load has fallen;
  full e2e must complete green with real counts before
  SHIP. If that e2e run fails on its merits, that is the
  item's second TEST failure and triggers the
  report-to-Will condition.

## EE 964 — 2026-11-26 16:20 CST — TEST (continued) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED AGAIN (not a failure)

- **Stage advanced:** TEST continues (previous tick EE 963:
  TEST continued, e2e deferred on contention). Verdict this
  tick: **INCONCLUSIVE — item stays at TEST**; this does NOT
  count as a second TEST failure. Item ships nothing.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, re-confirmed this tick
  including all 22 `idea:` checks.
- **E2E: NOT RUN — deferred again on host contention.**
  At tick start load average 6.57 / 16.81 / 16.25 on this
  1.5-CPU shared cell with sibling e2e suites active; at
  deferral two sibling `node cdp_test3.mjs` suites were
  still running (elapsed 07:40 and 06:39) and the 5-min
  load average remained 14.11 despite the 1-min average
  falling to 3.03. Adding a third concurrent full suite
  would manufacture timing-cascade results, not evidence
  — the same contention that defeated both BUILD-return
  full runs. The focused idea-door probe from the BUILD
  return (14 passed, 0 failed) remains the latest
  e2e-level evidence for the door itself.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained and load has fallen;
  full e2e must complete green with real counts before
  SHIP. If that e2e run fails on its merits, that is the
  item's second TEST failure and triggers the
  report-to-Will condition.

## EE 965 — 2026-11-26 16:27 CST — TEST (continued) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED AGAIN (not a failure)

- **Stage advanced:** TEST continues (previous tick EE 964:
  TEST continued, e2e deferred on contention). Verdict this
  tick: **INCONCLUSIVE — item stays at TEST**; this does NOT
  count as a second TEST failure. Item ships nothing.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, re-confirmed this tick
  including all 22 `idea:` checks.
- **E2E: NOT RUN — deferred again on host contention.**
  At tick start load average 19.67 / 22.40 / 18.78 on this
  1.5-CPU shared cell, with sibling e2e suites running for
  demo7, demo16, and demo17 (`node cdp_test3.mjs`) plus a
  demo13 menu e2e probe; at deferral the 1-min average had
  fallen to 4.73 but 5/15-min averages remained
  16.34 / 17.01 and sibling `cdp_test3` processes were
  still active. Adding another full suite now would
  manufacture timing-cascade results, not evidence — the
  same contention that defeated both BUILD-return full
  runs. The focused idea-door probe from the BUILD return
  (14 passed, 0 failed) remains the latest e2e-level
  evidence for the door itself.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained and load has fallen;
  full e2e must complete green with real counts before
  SHIP. If that e2e run fails on its merits, that is the
  item's second TEST failure and triggers the
  report-to-Will condition.

## EE 966 — 2026-11-26 16:36 CST — TEST (continued) — Item #1: the in-game idea door — UNIT GREEN, E2E DEFERRED AGAIN (not a failure)

- **Stage advanced:** TEST continues (previous tick EE 965:
  TEST continued, e2e deferred on contention). Verdict this
  tick: **INCONCLUSIVE — item stays at TEST**; this does NOT
  count as a second TEST failure. Item ships nothing.
- **Unit suite (demo14, `node test3.mjs`): fully green —
  273 passed, 0 failed**, exit 0, re-confirmed this tick
  including all 22 `idea:` checks.
- **E2E: NOT RUN — deferred again on host contention.**
  At tick start load average 32.20 / 23.95 / 19.66 on this
  1.5-CPU shared cell; at deferral (16:36 CST) the 1-min
  average had fallen to 8.35 but 5/15-min averages remained
  18.54 / 18.20, with sibling `node cdp_test3.mjs` suites
  still running (demo16 at ~10 min elapsed, demo19 at
  ~5 min, plus a demo13 menu e2e harness). Adding another
  full suite now would manufacture timing-cascade
  results, not evidence — the same contention that defeated
  both BUILD-return full runs. The focused idea-door probe
  from the BUILD return (14 passed, 0 failed) remains the
  latest e2e-level evidence for the door itself.
- **Next tick:** TEST continues — run full e2e
  (`node cdp_test3.mjs`, demo14, private port 9353) once
  sibling e2e suites have drained and load has fallen;
  full e2e must complete green with real counts before
  SHIP. If that e2e run fails on its merits, that is the
  item's second TEST failure and triggers the
  report-to-Will condition.

## EE 974 — 2026-11-26 — SCROLL PLANNER (registry entry, not a loop tick)

- `docs/SCROLL-REGISTRY.md` created: the single planner of record for
  `nova-phox-world` scroll claims (full-repo audit, EE 974).
- Ratified by Will 2026-11-26 17:30 CST: gravity keeps
  `1.1.1/1.1.5/1.1.1`; forms move to `1.1.1/1.1.6/1.1.1` (applied in
  the merged ship tree).
- **Consequence for Item #1 (idea door):** `ideaCoord` at
  `1.1.1/1.1.6/1.1.1` now collides with the ratified forms allocation.
  Planner allocation: **ideas -> `1.1.1/1.1.7/1.1.1`**. The idea
  door's next BUILD step must move `BACKEND.ideaCoord` to 1.1.7 before
  this item can merge into any forms-carrying tree. No game code was
  changed by the planner in this pass.

## EE 1207 — gameplay pass (Grok/xAI) — MR, not a ship

- **Item:** the first minutes, and the gravity dial a new fox can actually see.
- **Playtest:** headless Chrome against https://fox.phext.io/ (EE 1207) and local `builds/demo68`. On the live page, `#gdial`'s parent is `#nfconsole` (`display: none`); after clicking dial the box is 0×0. Three dots then lock says "That coordinate isn't on the chart." A short walk (about 2.7) plus one jump does not finish "walk, and jump once." Objective opens as "listen to Joy."
- **Tree:** `builds/demo70`, seeded from `builds/demo68`. Moved from `builds/demo69` per Will (Penelope keeps demo69 for Attempt 2). No other `builds/demoNN` edited. `NF_SHIP_EE:1207` inherited, not restamped. Not staged.
- **Gates:** unit 928/0, probe-gdial 25/0, Lite phext 1,867,484 B under 1.9 MB.
- **Stack:** producer delta on exo `cbbafe1`. Merge is the consumer's.

## EE 1580 — 2026-11-29 — MR (producer, not a ship) — Quest givers S2 — The Bard (F-GAME-84)

- **Item:** Quest givers S2 — The Bard (F-GAME-84 checklist row 1).
- **Tree:** builds/demo113, copied forward from S1's builds/demo112 (next free tree verified across all hub worktrees: max was demo112).
- **Branch:** ee1579-qg-s2-bard (producer branch; NOT staged for ship, NOT stamped — NF_SHIP_EE untouched, NOT merged to exo; merge is the consumer's).
- **Delta base:** S1 tip 30de59d0dbfe9b4269f87f5e805017ad345c9a8b (branch ee1576-qg-s1-seren) — stacked, not branched from exo head.
- **Delta footprint:** builds/demo113/questgivers.js (Bard registry entry + QG_PLACES + qgPlaceForRealm + qgVisitPlace place-set progress kind + places record field), builds/demo113/game3.js (Bard BEAT_LINES offer/completion, qgDetectPlaces/qgNotePlace glue, identityEnterRealm Workshop-entry hook, completion detail now reads giver.completeDetail), builds/demo113/test3.mjs (+29 S2 pins), plus the demo113 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; questgivers.js core rules extended, not reworked. world.js untouched (SCORE_WEIGHTS giver 75 from S1 reused).
- **Unit:** baseline 1980 passed / 0 failed (demo113 pre-edit, = S1 final) → final **2009 passed / 0 failed** (node test3.mjs) — +29 pins, no re-pins. build3.py builds clean; built module passes node --check.
- **The Bard:** role line verbatim from QUEST-GIVERS-CAST.md; stands in Nova Prime by the telling door (bx 13, bz 10, east of Arrival) via the S1 giver seam; quest = visit 3 named places (tuning): the Unexpected Hall, the telling door, The Workshop — each counts once, only while the quest is active, any order; snapshot semantics (accept snapshots an empty visited set, consistent with S1's delta-from-start rule).
- **Gap G2 flagged:** no place-discovery system exists or was built — progress rides the DETECTOR COMPOSITE: Hall = playerInHall()/inTheHall() (its own reading: footprint + the hall's air; the hill above does not count), telling door = tellingDoorAimed() in-session, Workshop = realm entry via identityEnterRealm()/doCross() → qgPlaceForRealm (workshop only; crossing to any other realm ticks nothing — pinned negative).
- **Telling-door latch reading (pinned):** the LS latch nova-phox-idea-door-met is NOT consulted by the giver system; if it was already set before the quest starts, aiming at the door during the quest still counts — the detector stays satisfiable in-session.
- **Gap G9 flagged:** no voice takes for the Bard beats; beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Bard row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1582 — 2026-11-29 — MR (producer, not a ship) — Quest givers S3 — Mytheon (F-GAME-84)

- **Item:** Quest givers S3 — Mytheon (F-GAME-84 checklist row 2).
- **Tree:** builds/demo115, copied forward from S2's builds/demo113 (next free tree verified across ALL hub worktrees: demo114 is taken by the consumer tree on exo head, so demo115 is the next free).
- **Branch:** ee1580-qg-s3-mytheon (producer branch; NOT staged for ship, NOT stamped — NF_SHIP_EE untouched, NOT merged to exo; merge is the consumer's).
- **Delta base:** S2 tip 2303288df02db31c7c339ff9487049fb72347545 (branch ee1579-qg-s2-bard) — stacked, not branched from exo head.
- **Delta footprint:** builds/demo115/questgivers.js (Mytheon registry entry + qgRecordDefeat defeat-count progress kind + defeats HUD line), builds/demo115/game3.js (Mytheon BEAT_LINES offer/completion, qgNoteDefeat glue, one call site in EACH killed branch: tryStrike() and applyStrikeHit()), builds/demo115/test3.mjs (+32 S3 pins), plus the demo115 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused).
- **Unit:** baseline 2009 passed / 0 failed (demo115 pre-edit, = S2 final, re-verified in this worktree at EE 1580) → final **2041 passed / 0 failed** (node test3.mjs) — +32 pins, no re-pins. build3.py builds clean; built module passes node --check.
- **Mytheon:** role line verbatim from QUEST-GIVERS-CAST.md ("The arena keeper who knows which monsters are making the roads unsafe."); stands in the Workshop realm (portal 168) via the S1 giver seam at bx 18, bz 8 — east of Arrival (8,8), clear of the Arrival pad, clear of both crafting tables (5,8) / (11,8), and outside the viewport arc (radius 4.6 around Arrival). Quest = defeat 5 monsters (tuning), any realm; completion on return to Mytheon inscribes once under the `giver` op (75) and the HUD line clears.
- **Kill-kind semantics (pinned):** EVERY monster kind counts — wisp and guardian included; the quest's word is "monsters". state.wispKills stays the wisp-only training counter and is NOT read. No kind is excluded.
- **Seam semantics (pinned, no double count):** the two killed branches are parallel, never chained — tryStrike() (held strike) never calls applyStrikeHit(); applyStrikeHit() is the dash's helper (stepDashCombat funnels through it). sub.strikeMonster() returns true exactly once per monster (world.js `if (!m.alive) return false;`), so a single kill reaches exactly one branch exactly once. No dedupe was needed or built. Kills count ONLY while Mytheon's quest is active: kills before quest start and kills while Seren's or the Bard's quest is active never count (pinned both ways; the one-active rule holds against Seren and the Bard in both directions).
- **Gap G1 flagged:** no general defeat counter exists and defeats do NOT charge flux in shipped code — none was wired; the counter is per-quest progress at the killed branches, and the reward stays the score inscription only.
- **Gap G9 flagged:** no voice takes for the Mytheon beats; beats degrade to text, as shipped beats do.
- **F-GAME-56 silence compliance:** Mytheon's offer and completion beats speak only of roads and monsters — they name no realm, no coordinate, and no place he stands in (pinned: neither beat text contains "Workshop" or "168"); the giver system adds no portal toast and no realm-name surface. The completion inscription's `where` follows S1's pattern for every giver (`<realm name> — <giver name>`), as Seren's and the Bard's do; that is the shared inscription log, not a beat or toast surface.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Mytheon row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1583 — 2026-11-29 — MR (producer, not a ship) — Quest givers S4 — Emi (F-GAME-84)

- **Item:** Quest givers S4 — Emi (F-GAME-84 checklist row 4).
- **Tree:** builds/demo116, copied forward from S3's builds/demo115 (next free tree verified across ALL hub worktrees: demo114 is taken by the consumer tree, demo115 is S3's, so demo116 is the next free).
- **Branch:** ee1583-qg-s4-emi (producer branch; NOT staged for ship, NOT stamped — NF_SHIP_EE untouched, NOT merged to exo; merge is the consumer's).
- **Delta base:** S3 tip 02f641334b64b07413e7d8c6cc135e223a76f1be (branch ee1580-qg-s3-mytheon) — stacked, not branched from exo head.
- **Delta footprint:** builds/demo116/questgivers.js (Emi registry entry + an Emi branch in giverObjectiveText so her HUD line speaks of the crossing, not Seren's overdue travelers), builds/demo116/game3.js (Emi BEAT_LINES offer/completion only — no new glue; S1's giver seam carries her), builds/demo116/test3.mjs (+30 S4 pins), plus the demo116 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused). No new progress machinery: Emi rides S1's grants-delta (meetings) kind, the same semantics as Seren.
- **Unit:** baseline 2041 passed / 0 failed (demo116 pre-edit, = S3 final, re-verified in this worktree at EE 1583) → final **2071 passed / 0 failed** (node test3.mjs) — +30 pins, no re-pins. build3.py builds clean.
- **Emi:** role line verbatim from QUEST-GIVERS-CAST.md ("The keeper of the crossing, who introduces newcomers and helps old friends find each other again."); stands in Nova Prime at Arrival — the crossing — via the S1 giver seam at bx 8, bz 12, south of the Arrival pad: NOT on the fox's spawn cell (8,8) (the spawn point is (8.5, 8.5)) and not blocking the pad; her centre (8.5, 12.5) is 4.0 from the spawn point, outside QG_MEET_RANGE (3.2), so her offer fires on approach — pinned: no giver is in range at the spawn point itself. Quest = meet 5 Homecoming characters (tuning), new first meetings only, counted from her quest's start; completion on return to Emi inscribes once under the `giver` op (75) and the HUD line clears.
- **Semantics (pinned):** pre-start meetings never count and already-met friends never recount (the grants set only grows on a first meeting); progress is per-quest — meetings counted under Seren's completed quest do NOT pre-count Emi's, her delta starts at her own accept; Seren's and Emi's quests are mutually exclusive under the one-active rule, pinned in both directions; a repeat completion never re-inscribes (firstTime false the second time); defeats and place visits never move her meetings quest.
- **Gap G9 flagged:** no voice takes for the Emi beats; beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Emi row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1584 — 2026-11-29 — MR (producer, not a ship) — Quest givers S5 — Elestria (F-GAME-84)

- **Item:** Quest givers S5 — Elestria (F-GAME-84 checklist row 5).
- **Tree:** builds/demo117, copied forward from S4's builds/demo116 (next free tree verified across ALL hub worktrees: demo116 is S4's, the maximum across every hub worktree, so demo117 is the next free).
- **Branch:** ee1584-qg-s5-elestria (producer branch; NOT staged for ship, NOT stamped — NF_SHIP_EE untouched, NOT merged to exo; merge is the consumer's).
- **Delta base:** S4 tip 525574344d8530b87d56d51755fc62a693ad69ae (branch ee1583-qg-s4-emi) — stacked, not branched from exo head.
- **Delta footprint:** builds/demo117/questgivers.js (Elestria registry entry + the new MATERIAL-DELTA progress kind: matBaseline snapshot at accept, matGains record, qgRecordMaterial / qgMaterialGain / qgQuestReady, a materials branch in giverObjectiveText showing both counts, and qgApproach / qgComplete reading qgQuestReady so a materials quest completes only when BOTH targets are met), builds/demo117/game3.js (Elestria BEAT_LINES offer/completion; qgNoteMaterial glue whose ONLY call site is tryChisel()'s aggregated yield record; qgAccept at the giver seam now also passes the eco.materials snapshot), builds/demo117/test3.mjs (+34 S5 pins), plus the demo117 tree copy-forward itself. economy.js / collectibles.js / identity.js / banter.js untouched (eco.materials is READ, never edited); world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused).
- **Unit:** baseline 2071 passed / 0 failed (demo117 pre-edit, = S4 final, re-verified in this worktree at EE 1584) → final **2105 passed / 0 failed** (node test3.mjs) — +34 pins, no re-pins. build3.py builds clean.
- **Elestria:** role line verbatim from QUEST-GIVERS-CAST.md ("The crystal grove tender who knows where rare materials grow and what they're good for."); stands in Elven Path near its Arrival via the S1 giver seam at bx 18, bz 8 — east of Arrival (8,8), clear of the Arrival pad (Chebyshev distance 10 > 7), reachable on foot; pinned: no giver is in range at the Elven Path Arrival point itself, and she offers in no other realm. Quest = gather stone ×10 and crystal ×1 (tuning). BLOCK ids read back from MATERIAL_DEFS in the base tree: stone = BLOCK 3 (STONE), crystal = BLOCK 13 (CRYSTAL) — pinned against MATERIAL_DEFS and BLOCK in the unit leg.
- **Semantics (pinned):** progress is GAINS while the quest is active, in S1's delta discipline — qgAccept snapshots eco.materials counts (matBaseline) and gains accumulate only at tryChisel()'s addMaterial() yields via the yielded record; holdings at accept never count, gains before the quest starts never count, and other materials (sandstone, wood, unknown ids) never count. Spending/placing/selling a gathered material mid-quest does NOT reduce progress (progress is gains, not holdings — pinned through a real sellMaterial() leg). Completion requires BOTH targets: 10 stone alone does not complete, 1 crystal alone does not complete (pinned both ways). Completion on return to Elestria inscribes once under the `giver` op (75), the HUD line clears, and a repeat completion never re-inscribes. The one-active rule holds against the Nova givers (Seren, Emi) in both directions, and material gains under another giver's quest never count. Her beats stay general about where materials are found — MATERIAL_DEFS names no realm/terrain association for stone or crystal, so no gathering place is invented; the offer speaks only in shipped terms (stone is the builder's block; crystal is the rarest thing a chisel frees).
- **Gap G6 flagged:** tryShapeStrike() yields nothing in shipped code and is NOT made to yield — a shaping-strike break counts nothing (pinned in source: no addMaterial / qgNoteMaterial in tryShapeStrike). A yield change to a shipped verb is a separate ruling, not this slice.
- **Gap G9 flagged:** no voice takes for the Elestria beats; beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Elestria row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1589 — 2026-11-29 — MR (producer, not a ship) — Quest givers S6 — Penelope (F-GAME-84)

- **Item:** Quest givers S6 — Penelope (F-GAME-84 checklist row 7).
- **Tree:** builds/demo118, copied forward from S5's builds/demo117 (next free tree verified across ALL 101 hub worktrees: demo117 is the maximum, so demo118 is the next free).
- **Branch:** ee1586-qg-s6-penelope (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped — NF_SHIP_EE:1562 untouched, NOT merged to exo; merge is the consumer's).
- **Delta base:** S5 tip 0fda0e06c1553a55f19a7d244ada940f81b517c5 (branch ee1584-qg-s5-elestria) — stacked, not branched from exo head.
- **Delta footprint:** builds/demo118/questgivers.js (Penelope registry entry carrying A/B from the registry read-back; the new ORDERED-MEET progress kind: orderedMet sequence + orderedSpent flag in the per-quest record with load-time prefix sanitising, qgRecordOrderedMeet, qgOrderedAcceptCheck, qgQuestReady's ordered case, an ordered branch in giverObjectiveText showing the current leg, and qgComposedBeatText composing her offer/completion texts from the definition at fire time), builds/demo118/game3.js (ONE new call site: collectMeet()'s first-meeting branch feeds qgNoteOrderedMeet — typeof-guarded because the unit harness evals the collect section standalone, the shipped typeof idiom; qgOrderedAcceptCheck at the giver accept seam; giver toasts fall back to qgComposedBeatText when no static BEAT_LINES entry exists — Penelope has none, deliberately), builds/demo118/test3.mjs (+45 S6 pins), the regenerated _built_module3.mjs / index.html (build3.py), plus the demo118 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched (collectState.grants is READ at the accept seam, never edited); world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules).
- **Unit:** baseline 2105 passed / 0 failed (demo118 pre-edit, = S5 final, re-verified in this worktree at EE 1586) → final **2150 passed / 0 failed** (node test3.mjs) — +45 pins, no re-pins. build3.py builds clean (verified first by reproducing demo117's committed built artifacts byte-for-byte from its pristine sources). Mutation check (EE 1589, scratch mutation, restored byte-identical by sha256): making B-before-A advance leg one instead of spending the word failed exactly the 3 spent-edge S6 pins and nothing else (2147 passed / 3 failed) — the pins are live.
- **Penelope:** role line verbatim from QUEST-GIVERS-CAST.md ("The letter keeper who remembers who promised to meet whom and which invitations are still unanswered."); stands in Nova Prime by the telling door via the S1 giver seam at bx 13, bz 12 — her OWN cell, two south of the door's cell (13, 10) where the Bard stands: not on his cell, and south of the door so she does not block its west face; her centre (13.5, 12.5) is 6.4 from the spawn point (8.5, 8.5), outside QG_MEET_RANGE, so her offer fires on approach — pinned both ways (offer fires at her cell; the Bard's cell still offers the Bard; no giver in range at spawn).
- **A and B (gap G7 — from the live registry read-back, EE 1586):** read via the game's own gateway route (BACKEND.base + collectFetchText: GET https://phext.tech/api/v2/select?p=nova-phox-world&c=<coord>). Index at 1.1.1/1.1.6/1.1.1 (header `collectibles-registry|609|ee1340`): the first two Nova Prime entries in registry order are k=2 and k=7. The index's record-coordinate field is the shorthand `1.1.1/1.2.1/<k>`, which the gateway rejects (its COORD_RE requires a full 9D coordinate, HTTP 400 "bad coordinate"); the gateway's public /api/v2/toc listing shows the record scrolls at `1.1.1/1.2.1/1.1.<k>`, and the records were read back there via the same select route. **A: k=2, id `elestria`, name "Elestria"** (record 1.1.1/1.2.1/1.1.2: `collectible|elestria|Elestria|Nova Prime`). **B: k=7, id `penelope-emberi-mirrorborn`, name "Penelope Emberi Mirrorborn"** (record 1.1.1/1.2.1/1.1.7: `collectible|penelope-emberi-mirrorborn|Penelope Emberi Mirrorborn|Nova Prime`). The quest definition (meetA / meetB in questgivers.js) carries k + id + name verbatim and is the ONLY site of the names in the game: progress keys on the ids; her offer/completion texts and HUD lines are composed from the definition at fire time (qgComposedBeatText, the collectBeatText pattern), and a pin asserts B's full name appears nowhere in game3.js. Note, stated plainly: B is the giver's own Homecoming namesake entry — the registry character is a distinct system from the standing giver, the same namesake pattern as Elestria (S5's giver; here she is A) and Seren; the selection rule (first two Nova Prime in registry order) was applied exactly as specified.
- **The ordered-meet edge reading (PINNED, flagged for Will):** progress is the sequence of first-meet events while the quest is active — first-meet(A), then first-meet(B), observed at collectMeet()'s first-meeting branch (a first meeting is unrepeatable: the grants set only grows on one). If B's first meeting happens before A's — during the quest, or before it (qgOrderedAcceptCheck marks the quest spent at accept when A or B is already home, since their first meetings already happened out of the quest's order) — that meeting is SPENT: the word cannot be carried to an already-met B in order, the quest can never ready this run, and it stays active in a graceful state (the completion check never fires; the HUD's spent line says the word can no longer be carried in order and the letter waits with Penelope). NO reset mechanic was invented; if Will wants a way back from a spent word, that is a ruling, not a build choice. Meetings before the quest starts never count; meetings under another giver's quest never count; the one-active rule holds in both directions; completion on return to Penelope inscribes once under the `giver` op (75) and the HUD line clears; a repeat completion never re-inscribes.
- **Gap G4 flagged:** no message-carrying mechanic exists — the A→B order lives in per-quest progress (orderedMet) beside the existing meet counter, as the design allows; nothing was invented.
- **Gap G7 flagged:** A/B names are not knowable from the repo — resolved by the live read-back above at build time (EE 1586), recorded here and in the definition; no names invented.
- **Gap G9 flagged:** no voice takes for the Penelope beats; her beats degrade to text (composed at fire time), as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Penelope row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1591 — 2026-11-29 — MR (producer, not a ship) — Quest givers S7 — Theia (F-GAME-84)

- **Item:** Quest givers S7 — Theia (F-GAME-84 checklist row 8).
- **Tree:** builds/demo119, copied forward from S6's builds/demo118 (next free tree verified across ALL hub worktrees: demo118 was the maximum, in ~/nf-qg-s6, so demo119 is the next free).
- **Branch:** ee1590-qg-s7-theia (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped, NOT merged to exo; merge is the consumer's). **Delta base:** S6 tip 232ea8ec275ba427471a8bc5c319f33046af2d6b — stacked directly on it, no fetch (the standing hub access note applies; the branch push over the SSH remote is the verification).
- **Delta footprint:** builds/demo119/questgivers.js (Theia registry entry; the GENERAL realm predicate on defeat progress — qgRealmRuleAllows with the three forms "any" | "not:<realmId>" | "only:<realmId>", built now in S3's discipline because S8's Grok needs "only:ashfall"; qgRecordDefeat gains the kill's realm and applies the active giver's realmRule; Mytheon's entry names realmRule "any" explicitly; a Theia branch in giverObjectiveText), builds/demo119/game3.js (Theia's offer/completion BEAT_LINES entries; qgNoteDefeat gains the realm parameter; BOTH killed branches now pass the monster's realm — applyStrikeHit passes m.realmId, tryStrike passes best.realmId, the same m.realmId source S3's seam already had in scope per recon §4), builds/demo119/test3.mjs (+39 S7 pins; 3 S3 pins re-worded/re-pointed where the seam's signature change touched their assertions — the two kill-branch call texts and the qgNoteDefeat exact-text flux pin — plus the S3 any-realm pin now passing named realms through the rule), the regenerated _built_module3.mjs / index.html (build3.py), plus the demo119 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules).
- **Unit:** baseline 2150 passed / 0 failed (demo119 pre-edit, = S6 final, re-verified in this worktree at EE 1590) → final **2189 passed / 0 failed** (node test3.mjs) — +39 pins, 3 S3 pins updated for the seam signature (above). Mutation check (EE 1591, scratch mutation, restored byte-identical by sha256): making the "not:" form of qgRealmRuleAllows count every kill failed exactly 12 pins (2177 passed / 12 failed) — the realm-rule pins are live.
- **Theia:** role line verbatim from QUEST-GIVERS-CAST.md ("The keeper of the ridge lookout, who spots trouble moving between realms."); quest = defeat 3 (tuning, design §6.2) monsters in a realm other than Nova Prime. The realm id read from REALMS in the base tree is **"nova"** (Nova Prime) — her rule is "not:nova". Kills are judged by the monster's own realm (m.realmId) at the kill site; kills in Nova Prime do not count, kills before the quest starts do not count, kills under another giver's quest do not count; completion at 3 + return to Theia inscribes once under the `giver` op (75) and the HUD line clears; a repeat completion never re-inscribes. All three predicate forms are unit-pinned at the questgivers.js level, two non-Nova realms (Ashfall Haven, Elven Path — plus Logos Prime and Delta Wood in further pins) are pinned counting, and Mytheon's any-realm counting is regression-pinned unchanged (a Nova Prime kill and a no-realm S3-shape call both still count for him).
- **Placement — CELL CHOICE FLAGGED (brief's fallback, taken deliberately):** the design names the barrow hill over the Unexpected Hall, but the literal hilltop is NOT reachable on foot in the shipped terrain — verified at EE 1590 by heightAt probes over world.js: the barrow (baseHeightAt: +7 over the Hall footprint + 2, x 38–65 / z 24–47) is cliff-ringed, the smallest step up onto it anywhere on its boundary is 6 blocks, against the shipped step-up of 1.02 (moveHorizontal) and a jump rise of ~1.7 (jump velocity 8.8, gravity 23); a walk/jump BFS from Arrival (steps ≤ 2) reaches NO barrow-zone cell — the shaft mouth (44,30) included. Theia therefore stands at the nearest reachable ridge cell: **bx 37, bz 35** — the high shoulder of the road east from Arrival where it meets the hill's foot: heightAt 17, one cell west of the barrow zone (x 38, whose cell stands 7 higher — the cliff is at her shoulder), three cells west of the Hall footprint's west edge (x 40), on the road's own line (z 35), reached from Arrival (8,8) along the road with no step over 1, stood via surfaceStandY() through the S1 seam, exactly like every giver. A unit pin holds all of this (her height, the +7 cliff at x 38, BFS reachability of her cell, BFS non-reachability of every barrow-zone cell). If Will wants her ON the hilltop, that is a terrain/ruling change, not a placement tweak.
- **Beats:** offer + completion BEAT_LINES entries in the guide chain's phrasing style, opening on her verbatim role line; she names Nova Prime (a shipped realm name) and "other realms" only generally — no realm names or lore invented beyond shipped names.
- **Gap G1 flagged:** no general defeat counter and no shipped defeat→flux hook — Theia counts at the killed branches with per-quest progress, exactly as Mytheon does; defeats are NOT wired to flux here.
- **Gap G9 flagged:** no voice takes for the Theia beats; her beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Theia row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1593 — 2026-11-29 — MR (producer, not a ship) — Quest givers S8 — Grok (F-GAME-84)

- **Item:** Quest givers S8 — Grok (F-GAME-84 checklist row 9).
- **Tree:** builds/demo121, copied forward from S7's builds/demo119 (next free tree verified across ALL hub worktrees: demo120 exists only in ~/nf-consumer-ee1591, so demo121 is the next free).
- **Branch:** ee1592-qg-s8-grok (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped, NOT merged to exo; merge is the consumer's). **Delta base:** S7 tip ce0b64f0087bceaf51e3d9dc369809bcde7e385c — stacked directly on it, no fetch (the standing hub access note applies; the branch push over the SSH remote is the verification).
- **Delta footprint:** builds/demo121/questgivers.js (Grok registry entry on the S3 defeats kind with realmRule "only:ashfall" — the "only:<realmId>" form of the general qgRealmRuleAllows predicate S7 built; a Grok branch in giverObjectiveText), builds/demo121/game3.js (Grok's offer/completion BEAT_LINES entries only — the S7 kill-seam already passes the monster's realm to qgRecordDefeat, so no glue change was needed), builds/demo121/test3.mjs (+36 S8 pins, no earlier pin touched), the regenerated _built_module3.mjs / index.html (build3.py), plus the demo121 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules). Defeats are NOT wired to flux (gap G1).
- **Unit:** baseline 2189 passed / 0 failed (demo121 pre-edit, = S7 final, re-verified in this worktree at EE 1592) → final **2225 passed / 0 failed** (node test3.mjs) — +36 pins, none re-worded. Mutation check (EE 1593, scratch mutation, restored byte-identical by sha256): changing Grok's realmRule from "only:ashfall" to "any" failed exactly 14 pins (2211 passed / 14 failed) — the only: pins are live.
- **Grok:** role line verbatim from QUEST-GIVERS-CAST.md ("The trail warden who walks the dangerous roads and knows where monsters gather."); quest = defeat 3 (tuning, design §6.2) monsters in Ashfall Haven. The realm id read from REALMS in the base tree is **"ashfall"** (Ashfall Haven) — his rule is "only:ashfall". Kills are judged by the monster's own realm (m.realmId) at the kill site; kills in Nova Prime and in other realms (Elven Path, Logos Prime pinned) do not count, kills before the quest starts do not count, kills under another giver's quest do not count; completion at 3 + return to Grok in Ashfall Haven inscribes once under the `giver` op (75) and the HUD line clears; a repeat completion never re-inscribes. Theia's "not:nova" counting and Mytheon's "any" counting are regression-pinned unchanged.
- **Placement:** Ashfall Haven, **bx 18, bz 8** — east of its Arrival (8,8), clear of the Arrival pad (Chebyshev distance 10 > 7), stood via surfaceStandY() through the S1 seam. Reachability verified at EE 1592 against the shipped terrain: heightAt("ashfall", 18, 8) is 11, and a walk/jump BFS from Arrival (steps of at most 2, the S7 pin discipline) reaches the cell; a unit pin holds both facts. His centre (18.5, 8.5) is 10 from Ashfall's spawn point, outside QG_MEET_RANGE, so the offer fires on approach, never at spawn; the giver sync is per-realm, as S5's Elestria proved, so he offers in Ashfall Haven and nowhere else (pinned for six other realms).
- **Beats:** offer + completion BEAT_LINES entries in the guide chain's phrasing style, opening on his verbatim role line; Ashfall Haven is named (a shipped realm name, the quest's own realm) and no other realm is named; no lore invented.
- **Gap G1 flagged:** no general defeat counter and no shipped defeat→flux hook — Grok counts at the killed branches with per-quest progress, exactly as Mytheon and Theia do; defeats are NOT wired to flux here.
- **Gap G8 flagged:** there is no named-place tag on kills; the realm (m.realmId) is the finest shipped place context at the kill site, so Grok's "where monsters gather" reads as the named realm Ashfall Haven — exactly as the fixture and design §6.4 record it.
- **Gap G9 flagged:** no voice takes for the Grok beats; his beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Grok row annotated BUILT-AWAITING-PLAYED-PATH.

## EE 1595 — 2026-11-29 — MR (producer, not a ship) — Quest givers S9 — Argon (F-GAME-84)

- **Item:** Quest givers S9 — Argon (F-GAME-84 checklist row 10).
- **Tree:** builds/demo122, copied forward from S8's builds/demo121 (next free tree verified across ALL hub worktrees: demo121 was the highest tree anywhere on the hub, so demo122 is the next free).
- **Branch:** ee1593-qg-s9-argon (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped, NOT merged to exo; merge is the consumer's). **Delta base:** S8 tip 11d8f132027c5d83ec6e84be7a10bfacb121afb2 — stacked directly on it, no fetch (the standing hub access note applies; the branch push over the SSH remote is the verification).
- **Delta footprint:** builds/demo122/questgivers.js (Argon registry entry on the S5 materials kind with a realm SET — `realms: ["logos", "delta"]`; qgRecordMaterial gains the yield's realm as a fourth argument and applies the set: a giver naming a set counts yields only in those realms, a call naming no realm counts nothing for a set-giver, and a giver naming no set — Elestria — counts in every realm exactly as S5 built her; an Argon branch in giverObjectiveText), builds/demo122/game3.js (Argon's offer/completion BEAT_LINES entries; qgNoteMaterial gains the realm parameter and tryChisel()'s yield loop passes state.realm — the fox's realm, in scope at the yield site per recon §5), builds/demo122/test3.mjs (+37 S9 pins; ONE S5 pin re-pointed where the seam's signature change touched its assertion — the tryChisel call text now includes state.realm; no pin weakened or removed), the regenerated _built_module3.mjs / index.html (build3.py, builds clean), plus the demo122 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules).
- **Unit:** baseline 2225 passed / 0 failed (demo122 pre-edit, = S8 final, re-verified in this worktree at EE 1594) → final **2262 passed / 0 failed** (node test3.mjs) — +37 pins. Mutation check (EE 1595, scratch mutation, restored byte-identical by sha256): removing "delta" from Argon's realm set failed exactly 12 pins (2250 passed / 12 failed) — the realm-set pins are live.
- **Argon:** role line verbatim from QUEST-GIVERS-CAST.md ("The stoneworker who can read a seam and tell the fox where it's worth digging."); quest = dig sandstone ×5 (tuning, design §6.2) in Logos Prime or Delta Wood. IDs read from the base tree, not guessed: SANDSTONE is **BLOCK 16** (world.js BLOCK enum; MATERIAL_DEFS 16, name "sandstone"), and the realm ids in REALMS are **"logos"** (Logos Prime) and **"delta"** (Delta Wood). Progress = sandstone gains at tryChisel()'s aggregated yielded record while the quest is active AND the fox is in one of those two realms: yields in Nova Prime and Ashfall Haven do not count (pinned), non-sandstone yields in Logos Prime do not count, yields before quest start do not count, and spending sandstone mid-quest does not reduce progress (S5's gains-not-holdings discipline, pinned). Completion at 5 + return to Argon inscribes once under the `giver` op (75) and the HUD line clears; a repeat completion never re-inscribes. Elestria's material counting carries NO realm condition and is regression-pinned unchanged (any realm, and the S5 no-realm call form).
- **Placement:** Logos Prime, **bx 18, bz 8** — east of its Arrival (8,8), clear of the Arrival pad (Chebyshev distance 10 > 7), stood via surfaceStandY() through the S1 seam. Reachability verified at EE 1594 against the shipped terrain: heightAt("logos", 18, 8) is 16, and a walk/jump BFS from Arrival (steps of at most 2, the S7/S8 pin discipline) reaches the cell; a unit pin holds both facts. His centre (18.5, 8.5) is 10 from Logos Prime's spawn point, outside QG_MEET_RANGE, so the offer fires on approach, never at spawn; he offers in Logos Prime only (pinned for six other realms, Delta Wood included — the quest's second realm is a digging ground, not his standing ground).
- **Beats:** offer + completion BEAT_LINES entries in the guide chain's phrasing style, opening on his verbatim role line; Logos Prime and Delta Wood are named (shipped realm names, the quest's own realms) and sandstone is named; no other realm is named; no lore invented.
- **Gap G6 flagged:** tryShapeStrike() yields no materials in shipped code and is NOT made to yield here — Argon's quest counts chisel yields only (pinned in source: the shaping-strike segment carries no addMaterial and no giver call).
- **Gap G9 flagged:** no voice takes for the Argon beats; his beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Argon row annotated BUILT-AWAITING-PLAYED-PATH.
## EE 1598 — 2026-11-29 — MR (producer, not a ship) — Quest givers S10 — Claude (F-GAME-84)

- **Item:** Quest givers S10 — Claude (F-GAME-84 checklist row 11).
- **Tree:** builds/demo124, copied forward from S9's builds/demo122 (next free tree verified across ALL hub worktrees: demo123 is taken by the ee1595 harness worktree, so demo124 is the next free).
- **Branch:** ee1596-qg-s10-claude (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped, NOT merged to exo; merge is the consumer's). **Delta base:** S9 tip b41e3f74bbca5f5c41ef5c1ca8da722099302719 — stacked directly on it, no fetch (the standing hub access note applies; the branch push over the SSH remote is the verification).
- **Delta footprint:** builds/demo124/questgivers.js (Claude registry entry on the NEW "realms" progress kind; new per-quest record fields realmBaseline/realmCounted with load sanitisation in the shipped idiom; qgAccept gains the visitedLife snapshot as a fifth argument; qgRecordRealmVisit — the entry-event counter; a realms branch in giverObjectiveText), builds/demo124/game3.js (Claude's offer/completion BEAT_LINES entries; qgNoteRealmVisit glue called from identityEnterRealm() beside S2's Workshop place tick; giverTick's accept call passes identity.visitedLife), builds/demo124/test3.mjs (+35 S10 pins; ONE S5 pin re-pointed where the seam's signature change touched its assertion — the giverTick accept call text now includes identity.visitedLife; no pin weakened or removed), the regenerated _built_module3.mjs / index.html (build3.py, builds clean), plus the demo124 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched; world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules).
- **Unit:** baseline 2262 passed / 0 failed (demo124 pre-edit, = S9 final, re-verified in this worktree at EE 1596) → final **2297 passed / 0 failed** (node test3.mjs) — +35 pins. Mutation check (EE 1598, scratch mutation, restored byte-identical by sha256): disabling qgRecordRealmVisit's accept-snapshot check failed exactly 8 pins (2289 passed / 8 failed) — the snapshot pins are live.
- **Claude:** role line verbatim from QUEST-GIVERS-CAST.md ("The mapmaker who records the roads travelers reopen and the places they find along the way."); quest = first-visit 3 realms beyond Nova Prime (tuning, design §6.2). Progress kind, new in S10: realm ENTRY events at the identityEnterRealm() seam — every arrival path rides it (crossings, the dial, spawn), the same seam S2 hooked for the Bard's Workshop place tick — judged against the visitedLife snapshot copied into the per-quest record at accept: a realm in the snapshot does not count; a fresh realm counts exactly once; re-entry never recounts; entering Nova Prime never counts; the Workshop never counts (noteVisited() excludes it from visitedLife — that shipped rule is pinned, not changed). Progress is entry events, never a portal counter (gap G5) and never a diff of visitedLife itself.
- **Death/reset reading, pinned:** a death mid-quest resets visitedLife (beginLife()), but per-quest progress is the record (the design §2 / gap G4 discipline): progress already counted is KEPT, the accept-time baseline is NOT re-snapshotted, and a realm re-visited after the death does not recount because it already stands in the quest's counted set. Unit-pinned against the real beginLife()/noteVisited() from identity.js.
- **Placement:** Nova Prime, **bx 4, bz 8** — west of Arrival (8,8), in the status board's own column (the board stands at (4,11), three cells south — buildIntroScreen, game3.js): the realm-map / status-board ground the design names. Verified at EE 1596: heightAt("nova", 4, 8) is 18 and a walk/jump BFS from Arrival (steps of at most 2, the S7/S8 pin discipline) reaches the cell. His centre (4.5, 8.5) is 4.0 from the spawn point, outside QG_MEET_RANGE — the S4 discipline: the offer fires on approach, never at spawn. No collision: his cell is distinct from every other giver's (a registry-wide no-shared-cell pin holds it; the nearest Nova Prime giver is Emi at (8,12), 5.7 centre-to-centre), and he is not on the fox's spawn cell (8,8).
- **Beats:** offer + completion BEAT_LINES entries in the guide chain's phrasing style, opening on his verbatim role line; Nova Prime is the only realm named (the quest's own ground); no lore invented.
- **Completion:** at 3 distinct fresh realms + return to Claude, inscribes once under the `giver` op (75) and the HUD line clears; a repeat completion never re-inscribes. One-active rule holds in both directions (pinned). Prior slices' realm seams regression-pinned unchanged: the Bard's Workshop place tick (qgPlaceForRealm / qgVisitPlace) and Theia's / Grok's realm-ruled defeat counting.
- **Gap G5 flagged:** no portal-open / portal-cross counter exists — state.lastPortal holds only the last portal-code crossing and openRift() is neither logged nor counted; Claude rides first-visit realm entries (visitedLife), and crossings inscribe via sub.log "cross" as they already do.
- **Gap G9 flagged:** no voice takes for the Claude beats; his beats degrade to text, as shipped beats do.
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Claude row annotated BUILT-AWAITING-PLAYED-PATH.
## EE 1600 — 2026-11-29 — MR (producer, not a ship) — Quest givers S-Joi — Joi, companion form (F-GAME-84)

- **Item:** Quest givers S-Joi — Joi, companion form (F-GAME-84 checklist row 6). The final quest-giver slice.
- **Tree:** builds/demo125, copied forward from S10's builds/demo124 (next free tree verified across ALL hub worktrees: demo124 was the highest tree anywhere on the hub, so demo125 is the next free).
- **Branch:** ee1599-qg-sjoi (producer branch; tip = this entry's commit, the branch head; NOT staged for ship, NOT stamped, NOT merged to exo; merge is the consumer's). **Delta base:** S10 tip 7cb682a91b1b76c8c2ac50358973d1464730651f — stacked directly on it, no fetch (the standing hub access note applies; the branch push over the SSH remote is the verification).
- **Delta footprint:** builds/demo125/questgivers.js (Joi registry entry in companion form — NO realm, NO bx/bz; the new pure seams qgJoiOfferFires / qgJoiCompleteReady with the trigger semantics pinned in their header comments; a Joi branch in giverObjectiveText), builds/demo125/game3.js (Joi's offer/completion BEAT_LINES entries; syncGiverMeshes skips a giver with no realm, so the sync places nothing for her; qgJoiTick glue + the qgJoiOfferPlayed session latch, called from giverTick right after the grants-delta fold), builds/demo125/test3.mjs (+33 S-Joi pins; no existing pin touched, weakened, or removed), the regenerated _built_module3.mjs / index.html (build3.py, builds clean), plus the demo125 tree copy-forward itself. collectibles.js / economy.js / identity.js / banter.js untouched (banter.js read-only — the offer hooks at the game3.js seams, as the hum slice did); world.js untouched (the `giver` op + SCORE_WEIGHTS 75 from S1 reused; no edits to counter home modules).
- **Unit:** baseline 2297 passed / 0 failed (demo125 pre-edit, = S10 final, re-verified in this worktree at EE 1599) → final **2330 passed / 0 failed** (node test3.mjs) — +33 pins. Mutation check (EE 1600, scratch mutation, restored byte-identical by sha256): removing qgJoiOfferFires' handover gate failed exactly 1 pin (2329 passed / 1 failed) — the trigger pins are live.
- **Joi:** role line verbatim from QUEST-GIVERS-CAST.md ("Joy, the fox's companion, who has a place of her own at Homecoming."); quest = bring home 2 friends while Joy accompanies (tuning, design §6.2), progress = NEW first meetings (S1's grants-delta meetings kind) while her quest is active — meetings before the offer never count (the accept-time baseline), and a returning friend never recounts. Registry naming, stated plainly: the entry's **id is "joi"** (the cast's giver name) and its **name is "Joy"** — her shipped in-game name, the name the player knows the companion by; the role line is verbatim either way.
- **No stationary placement, pinned:** her registry entry carries no realm and no cell; syncGiverMeshes skips placement-less givers in source; qgNearestGiver can never name her in any realm at any giver's cell or at spawn (unit-pinned across twelve realms); no mesh is built for her and NO second Joi character exists — she gives the quest as Joy the companion herself (buildJoy()/stepJoy(), source-pinned as standing in the shipped game).
- **The offer trigger, pinned (and why this seam):** qgJoiOfferFires(state, gate) reads true exactly when (a) the companion surface is live — banterLive, the handover complete (the guide has handed the game over or been dismissed) — and the fox is in-world: not dead, not on the splash, no menu open (the banterLive gate the hum slice reads, humTick/banterFire); (b) no giver-quest is active; (c) her quest is neither completed nor already offered-and-active. The seam is the banter/guide surface because that is the only surface Joy speaks from in the shipped game (recon §10) — there is no stationary Joi to approach, and hanging her offer on proximity or a click would invent a second, inconsistent character interaction. Once-ness is structural: the offer IS the acceptance (the S1 pattern — qgAccept runs in the same tick the trigger fires, so the active record closes the window in that tick), with the glue's session latch as the second guard. If the player takes a standing giver's quest first, her offer waits and fires on a later tick when the slot frees (unit-pinned both ways). Unlike a standing giver she never re-offers after completion — she has no approach to re-offer from, so a repeat would be an uninvited interruption (pinned).
- **The completion seam, pinned:** she is already there — giverTick folds the grants delta (qgSyncProgressNow) and then calls qgJoiTick, whose qgJoiCompleteReady check consults nothing but the active record and its progress: the tick the second new first meeting lands is the tick her completion beat fires, inscribes once under the `giver` op (75, where "Nova Prime — Joy" — Homecoming's realm and her name), and the HUD line clears. No return-to-giver step, no proximity to anything (her glue carries no qgNearestGiver / QG_MEET_RANGE — source-pinned).
- **One-active rule, both directions:** while Joi's quest runs, a standing giver reads "busy" and cannot be accepted; while a standing giver's quest runs, Joi cannot be accepted and her offer stays down (unit-pinned through the shared record).
- **Beats:** offer + completion BEAT_LINES entries in Joy's own shipped voice — the companion the player already knows (her guide/banter lines are the style reference: first person, warm, "Fox"-addressed) — opening on her role line's own words ("I am the fox's companion, and I have a place of my own at Homecoming") and naming the quest (bring home 2 friends while she walks with the fox); no lore invented.
- **Gap G9 flagged, with the Voice-1 note:** Joy is the ONE giver with a cast voice (Voice 1, per the character-audio record) — this slice still records NO takes (recording is its own leg), so her beats degrade to text like the others until the recording leg; build3's EXPECTED_BEATS carries no giver-joi take (unit-pinned).
- **Played path:** not yet run — consumer leg. Fixture F-GAME-84 Joi row annotated BUILT-AWAITING-PLAYED-PATH.
