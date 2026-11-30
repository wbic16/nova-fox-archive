# Nova Fox — Delivery Cadence Tracker

Per idea/task: **inception → built → shipped**, measured in Exocortical Epochs
(EE = floor((unix − 1795327200)/420)+1; 1 EE = 7 minutes).

- **Inception** — the EE Will stated the idea, or it entered the pipeline.
- **Built** — the EE its build report landed with tests green.
- **Shipped** — the EE it was staged for install (or, for the repo, pushed).
- **Live** — the EE Will's install step put it in front of players.
- Delays: inception→built is our build delay; built→shipped is our pipeline
  delay; shipped→live is Will's install step — measured, never counted as ours.

Machine-readable twin: `cadence-data.md` (one record per item, append-only).
Graph: `cadence-2026-11-29.png`.

Status: updated for 2026-11-29 evening, snapshot at **EE 1625**.
Every number comes from a record (build reports, the dated note, the repo log);
a `*` marks a reconstructed inception/built, with its basis named in the Sources.

## 2026-11-26 — the table

| Item | Inception | Built | Shipped | Live | Inception→Built | Built→Shipped | Status |
|---|---|---|---|---|---|---|---|
| Sellable core (demo4) | 898* | 946 | 948 | 948 | 48 | 2 | live |
| Ladder shop (demo5) | 948 | 950 | 974 | 976 | 2 | 24 | shipped-live-unverified |
| Form editor (demo6) | 951 | 961 | 974 | 976 | 10 | 13 | shipped-live-playable |
| Portals — diagnosis + fix (demo7) | 952 | 966 | 974 | 976 | 14 | 8 | shipped-live-playable |
| Loading word trail (demo9) | 954 | 958 | 974 | 976 | 4 | 16 | shipped-live-playable |
| Gravity in subspace + wooze (demo10) | 954 | 959 | 974 | 976 | 5 | 15 | shipped-live-unverified |
| Fox Vision (demo11) | 955 | 963 | 974 | 976 | 8 | 11 | shipped-live-unverified |
| Strike hint (demo12) | 955 | 962 | 974 | 976 | 7 | 12 | shipped-live-unverified |
| Esc menu (demo13) | 955 | 976* | 987 | 1004* | 21 | 11 | shipped-live |
| In-game console (demo15) | 956 | 960 | 974 | 976 | 4 | 14 | shipped-live-playable |
| Speedrun modes (demo16) | 956 | 967 | 987 | 1004* | 11 | 20 | shipped-live |
| Test client (REST/MCP) (engine/testclient) | 958 | 976* | - | - | 18 | - | built, not shipped |
| Script inscription (integration/NARRATION.md) | 958 | 959 | - | - | 1 | - | delivered into the integration tree |
| Joy recording (35 takes) (narration-audio-joy) | 959 | 960 | 987 | 1004* | 1 | 27 | recorded; wired EE 980 |
| Banter wiring (demo17) | 959 | 966 | 987 | 1004* | 7 | 21 | shipped-live |
| Warp text (demo18) | 960 | 963 | 974 | 976 | 3 | 11 | shipped-live-unverified |
| Repo canonical home (wbic16/nova-fox@exo) | 963 | 966 | 966 | 966 | 3 | 0 | shipped |
| Scheme preference — AWEF (demo19) (demo19) | 963 | 976* | 987 | 1004* | 13 | 11 | shipped-live |
| Current ship (merge + stage, demo20) (integration -> awsbox staging) | 967 | 974 | 974 | 976 | 7 | 0 | shipped EE 974, live EE 976 |
| Idea door (dev-loop Item #1) (demo8 -> demo14 -> demo23 -> demo24) | 952 | 955 | 987 | 1004* | 3 | 32 | shipped-live |
| Narration wiring (Joy script + Voice 1) (demo22) | 976* | 980 | 987 | 1004* | 4 | 7 | shipped-live |
| Everything ship (demo24) (integration -> awsbox staging) | 979 | 987 | 987 | 1004* | 8 | 0 | shipped-staged EE 987; live EE 1004 inferred |
| Item #1 harness completion (demo25/demo27) (demo25 -> demo27) | 980 | 992 | - | - | 12 | - | built |
| AWEF canonical mapping fix (demo26) | 990* | 995 | 995 | 1004* | 5 | 0 | shipped-live |
| GTM snippet (fox.phext.io) (demo26 index head) | 1001* | 1002 | 1002 | - | 1 | 0 | built + staged on awsbox, NOT live |
| Phone fix (console touch + tune entry + layout) (demo27 (from demo26)) | 998* | - | - | - | - | - | in flight at snapshot |
| EE 995 feedback batch (11 orders) (demo28) | 1004 | - | - | - | - | - | in flight at snapshot |

## Day summary (EE 1009 snapshot)

- **Items tracked: 27** — 25 built, 22 shipped.
- **Median inception→built: 7 EE** (n=25). At the EE 969 snapshot
  the median was 5 EE (n=15). The rise to 7 EE is a composition effect,
  not a slowdown: long-cycle items that were still in flight at EE 969 have
  since entered the built set (Esc menu 21 EE, test client 18 EE, scheme
  preference 13 EE, Item #1 harness 12 EE), while every item both incepted
  and built inside today's window ran 1–5 EE (GTM 1, narration wiring 4,
  AWEF fix 5, idea door 3).
- **Median inception→shipped: 20 EE** (n=22). At EE 969 this was
  not yet meaningful (n=2: 50 EE and 3 EE). Now, with the EE 974 and EE 987
  ships landed, the day's median ship delay is 20 EE (≈140 minutes).
- **Trend vs the EE 969 baseline:** shipping unblocked — 2 shipped at EE 969
  → 22 shipped at EE 1009. The remaining delay is concentrated in
  built→shipped batching and the staged→live install step, not in building.
- **Shipped→live:** EE 974 ship staged→live 2 EE (live-verified by the
  EE 976–978 feature audit); EE 987 ship + EE 995 AWEF fix staged→live
  17 EE / 9 EE (Will installed demo26 at ~EE 1004, inferred from his
  "EE 995 feedback" header at 21:07 CST — hash verification owed at next ship).
- **In flight at snapshot:** phone fix (demo27, inception EE 998*) and the
  EE 995 feedback batch (demo28, inception EE 1004). GTM (EE 1002) is built
  and staged, awaiting Will's sudo install — not live.

## Delay ledger — 2026-11-26, ranked by EE cost

1. **Ship batching — 124 EE aggregate built→shipped wait on the EE 974
   ship alone** (10 items; largest single wait: ladder shop, built EE 950 →
   shipped EE 974 = 24 EE). Features merge into one integration tree and ship
   as one batch, so every finished build waits for the batch. Across the whole
   day the batching pattern, plus the staged→live install wait (17 EE on the
   EE 987 staging), remains the dominant delay — a pipeline-shape cost, not
   a build cost.
2. **Idea door test loop — 35 EE inception→shipped (952 → 987), the day's
   largest single-item delay.** Its own feature legs passed early (focused
   probe 14/0 at EE 961), but the item cycled: TEST failure EE 955, five
   consecutive e2e deferrals EE 961–966 on hatch-cell contention (sibling
   suites saturating a shared CDP port / 1.5-CPU cell), a second TEST failure
   EE 972, and a 4th TEST failure EE 991 in its dev-loop lineage — while the
   feature itself shipped inside demo24 at EE 987, probe-verified 32/0.
3. **Hatch e2e contention — 13 EE on the portal fix (EE 969 ledger, stands).**
   Nine full-suite attempts defeated by sibling builds on the hatch cell;
   direct cause of the 16:43 rule (hatch not trusted; execution on the ranch)
   and of Will's 18:16 rule (e2e only via ranch Jenkins).
4. **Silent first attempts, recovered — 10 EE on the form editor (stands).**
5. **Execution-risk gate — ≥2 EE (stands):** the EE 974 ship blocked at
   Stage 0 (EE 967), Will's go-ahead EE 968, staging discarded and re-done;
   the same gate class re-appeared on the GTM leg (approval EE 1002).

## Optimizations enacted

- **EE 983 (everything ship):** e2e gate queue moved to ranch Jenkins
  (job `nova-fox-e2e`, private CDP ports 9381+) — no direct e2e after
  Will's 18:16 rule; the contention class in ledger items 2–3 is closed
  at the source for future ships.
- **Private CDP ports as builder default:** demo25 port 9385, demo26 scheme
  9393, demo27 9393 — the shared-port 9335 collision root-caused at EE 961
  (DEV-LOOP-LOG) no longer recurs in new trees.
- **This pass (EE 1009): the cadence graph generator is now data-driven** —
  `make_graph.py` parses `cadence-data.md` instead of carrying a hard-coded
  row list. The EE 969 graph needed two hand-fix commits (EE 969–970);
  regeneration is now one command with no hand edits, shrinking every
  future daily pass.
- **Ruling needed (one line):** staged→live is Will's sudo install step —
  17 EE on the EE 987 staging today; a standing install authority (or a
  fixed install cadence) would remove the day's largest remaining
  pipeline wait.

## Sources

Built/shipped stamps: ECONOMY-BUILD-REPORT (946), LADDER-BUILD-REPORT (950),
FORM-EDITOR-REPORT (961), PORTAL-DIAGNOSIS (953) + PORTAL-FIX-REPORT (966),
LOADING-TRAIL-REPORT (958), GRAVITY-SUBSPACE-REPORT (959), FOX-VISION-REPORT
(963), STRIKE-HINT-REPORT (962), CONSOLE-REPORT (960), SPEEDRUN-REPORT (967),
SCRIPT-INSCRIPTION-REPORT (959), RECORDING-REPORT (960), BANTER-REPORT (966),
WARP-TEXT-REPORT (963), GITHUB-HOME-REPORT (966), SHIP-REPORT (EE 974),
FEATURE-AUDIT + FEATURE-STATUS (EE 976–978), NARRATION-WIRING-REPORT (EE 980),
EVERYTHING-SHIP-REPORT (EE 987), AWEF-FIX-REPORT (EE 995), DEV-LOOP-LOG
(EE 952–991), git log on exo (demo25 6420f87, demo27 630cf54, GTM e0054be).
Inceptions: Will's statement times in the 2026-11-26 dated note and session
record, converted by the EE formula. Live EE 1004 is inferred from Will's
"EE 995 feedback" header (dated note, 21:07 CST) and marked `*` in the data.
\* Reconstructed built stamps: Esc menu and test client carry no EE stamp in
their own reports; EE 976* is the FEATURE-AUDIT verification date (EE 976–978).
AWEF fix inception 990* is computed from Will's ruling time, 19:25 CST.
Phone-fix inception 998* is computed from the playtest time, ~20:21 CST.

## 2026-11-27 — the table

| Item | Inception | Built | Deploy-ready (staged) | Live | Inception→Built | Built→Deploy-ready | Status |
|---|---|---|---|---|---|---|---|
| EE 995 feedback batch (11 orders) (demo29) | 1004 | 1023 | 1023 | - | 19 | 0 | shipped-staged, superseded by demo30 |
| Phone fix (demo28 → demo30) | 998* | 1032 | 1032 | - | 34 | 0 | shipped-staged, hash-verified |
| EE 1023 feedback batch (demo31) | 1024* | 1034 | 1034 | - | 10 | 0 | shipped-staged, hash-verified |
| Full/Lite packaging (demo32) | 1009* | 1037 | 1037 | - | 28 | 0 | shipped-staged |
| EE 1034 feedback batch — gate 1 of 2 (demo34) | 1036* | 1046 | 1046 | - | 10 | 0 | shipped-staged, assets verified |
| EE 1037 feedback batch — gate 2 of 2 (demo35 → demo40) | 1037* | 1051 | 1073 | - | 14 | 22 | shipped-staged; landed EE 1076 after name-collision hold |
| Build 42 producer set (P-1..P-6, S-1..S-3) | 1087 | 1118* | 1198 | 1206* | 31 | 80 | shipped-staged in demo66 |
| Build 42 composition (demo55 → demo65 → demo66) | 1094 | 1179 | 1198 | 1206* | 85 | 19 | shipped-staged, hash-verified both ends |
| F-1/F-2 Libby playtest fixes (demo59 → demo66) | 1129 | 1136 | — | 1206* | 7 | — | **FALSE-READY — reopened (see below)** |
| Build 42 launch set (T-3, W-1..W-5, MP-1, gdial, T-2) | 1136* | 1172* | 1198 | 1206* | 36 | 26 | shipped-staged in demo66 |
| Item #6 — The Cinder Husk (demo67 → demo68) | 1200 | 1203 | 1207 | - | 3 | 4 | shipped-staged, awaiting Will's install |
| Play 1 feedback batch | 1206 | - | - | - | - | - | in flight — requirements window open |

## Day summary (EE 1214 snapshot)

- **Items tracked: 37** — 36 built, 32 deploy-ready (staged, hash-verified where the record names hashes).
- **Median inception→built: 8 EE** (n=36). Previous day (EE 1009): 7 EE (n=25).
- **Median inception→deploy-ready: 21 EE** (n=32). Previous day: 20 EE (n=22, as inception→shipped).
- **Trend:** medians are flat (+1 EE each) while throughput tripled — four feedback batches shipped-staged overnight (EE 1023/1032/1034/1037/1046/1073) and the whole build-42 set landed in one day. Same-day items ran fast: Cinder Husk 3 EE to build / 7 EE to deploy-ready; EE 1023 and EE 1034 batches 10 EE to build. The long tails are composition items (build 42 composition 85 EE inception→built spans its own definition at EE 1094 through the full producer stack).
- **FALSE-READY (plainly):** the F-1/F-2 fixes were staged as deploy-ready in demo66 at EE 1198, and Will's Play 1 (EE 1216, 2026-11-27 21:24 CST) hit the same F-2 defect class on that build — "inverted gravity dropped me into The Nothing just like Libby." Per the measurement rule the EE 1198 ready stamp is **false** for F-1/F-2: the row is reopened above, its shipped stamp is removed from the data, and its delay counts from EE 1129 until a build carrying a working F-2 fix is truly deploy-ready. Retrospective note: demo26 (staged EE 995) likewise failed Will's phone playtest ("DOA on phone") — that failure is what incepted the phone fix (EE 998), which closed it at EE 1032.
- **In flight at snapshot:** Play 1 feedback batch (inception EE 1206, requirements window open, dispatch held by Will's window rule).

## Delay ledger — 2026-11-27, ranked by EE cost

1. **Build-42 batching + ruling wait — 80 EE built→deploy-ready on the producer set** (built EE 1118 → staged EE 1198). Producers finished by late morning; the set waited on consumer composition (complete EE 1179) and on Will's stamp direction (19:35 CST), with the F-1/F-2 contracts and gravity-dial rulings deferred to playtest by Will's own order. Largest single delay cause of the day.
2. **EE 1037 batch ship hold — 22 EE built→deploy-ready** (built EE 1051 → stamp EE 1073, landed EE 1076): `builds/demo35` name collision with the dev loop's live tree held the ship; the tree landed as demo40.
3. **Phone-fix seed chain — 34 EE inception→built** (EE 998 → 1032): the fix waited on and rebased onto demo29 under the "first to ship gets the cake" ruling, after the demo27→demo28 renumber.
4. **Name collisions, recurring class:** demo35 hold (above), demo62 taken by MP-1's producer landing mid-composition (series renamed demo63), and untracked demo63/demo65 copies blocking this pass's fast-forward on the hub (preserved to `~/nf-untracked-preserve-2026-11-27/`, FF then clean).

## Optimizations enacted

- **EE 1214 (this pass): `cadence/check-names.sh` added and committed** — a one-command preflight that fails if a proposed `builds/demoNN` name is taken in the tracked tree or as an untracked hub worktree. Builder/consumer dispatch now checks the name before work starts, closing the collision class in ledger item 4 at the source (demo35 hold, demo62→demo63 rename, today's blocked FF were all the same defect).
- **Hub FF hygiene:** untracked pre-landing copies preserved aside (never deleted) before fast-forward — the cadence clone now sits exactly on origin/exo.
- **Ruling needed (one line):** F-1/F-2 contracts + the gravity-dial nuance are Will's rulings, now informed by Play 1 — a working F-2 fix cannot be marked deploy-ready until those contracts are ruled.

## Sources

PHONE-FIX-REPORT; FEEDBACK-995/1023/1034/1037-REPORTs; DEMO32-REPORT; REQUIREMENTS-EE1087-BATCH; F-PRODUCER-REPORT; FEEDBACK-LIBBY-EE1132; FEEDBACK-PLAY1-EE1206; CLOSEOUT-42; LAUNCH-TRIAGE-EE1136; FEATURE-STATUS (hub repo, EE 1198 ship record); DEV-LOOP-LOG (~/workspace/nova-fox-restructure); git log on exo (demo40 754fdf0, demo66 2c7f826, demo68 6931bc2). Reconstructed stamps (`*`) are computed from stated CST times by the EE formula, as named per row in `cadence-data.md`.

## 2026-11-28 — the table

| Item | Inception | Built | Deploy-ready (staged) | Live | Inception→Built | Built→Deploy-ready | Status |
|---|---|---|---|---|---|---|---|
| Play 1 feedback batch (Build 42 Attempt 2) (demo69) | 1206 | 1273 | 1273 | - | 67 | 0 | shipped-staged |
| Playtest-fix ship — Grok demo69 playtest fixes (demo71) | 1282* | 1290 | 1306 | - | 8 | 16 | shipped-staged |
| World geometry batch (F-GAME-7/8/9) (demo72) | 1245* | 1315 | 1319 | 1323 | 70 | 4 | shipped, live on read-back |
| Music Wiring MW-1..MW-4 (demo73) | 1322 | 1330 | 1333 | - | 8 | 3 | shipped-staged |
| EE 1338 ruling batch + collectibles + X-factor surfaces (demo73) | 1338 | 1351 | 1361 | - | 13 | 10 | shipped-staged |
| F-1/F-2 Libby playtest fixes (demo59 → demo66 → demo73) | 1129 | 1340 | 1361 | - | 211 | 21 | **was FALSE-READY at EE 1198 — truly deploy-ready EE 1361** |
| Monster movement tuning v2 + THE FLICKER (demo77) | 1364 | 1369 | 1390 | - | 5 | 21 | shipped-staged |
| Portal 168 Workshop + #24 harness hardening (demo80) | 1392 | 1401 | 1405 | - | 9 | 4 | shipped-staged |
| THE BRACEHOLD (demo81) | 1408 | 1411 | 1414 | - | 3 | 3 | shipped-staged, hash-verified |
| crossHomeToNova logging instrumentation (demo82) | 1416 | 1418 | - | - | 2 | - | built, in flight |
| EE 1405 playtest feedback batch (F-GAME-50..53) | 1416 | - | - | - | - | - | in flight — requirements window open |

## Day summary (EE 1419 snapshot)

- **Items tracked: 46** — 45 built, 41 deploy-ready (staged, hash-verified where the record names hashes).
- **Median inception→built: 8 EE** (n=45). Previous day (EE 1214): 8 EE (n=36).
- **Median inception→deploy-ready: 23 EE** (n=41). Previous day: 21 EE (n=32).
- **Trend:** medians flat-to-slightly-up on composition, while the day shipped eight times (EE 1273, 1306, 1319, 1333, 1361, 1390, 1405, 1414 — roughly one ship per 18 EE of wall-clock across the snapshot window). Same-day items were fast: Bracehold 3 EE to build / 6 EE to deploy-ready; Workshop+#24 9/13 EE; Music Wiring 8/11 EE. The medians are held up by three long-tail items closing today (Play 1 batch 67 EE, world-geometry 70 EE queue wait, F-1/F-2 232 EE cumulative) — all inception-stamped before today.
- **F-1/F-2 FALSE-READY — closed plainly:** the EE 1198 ready stamp was false (Play 1, EE 1216). The correction contract was ruled EE 1338, produced EE 1340, and the item is **truly deploy-ready at EE 1361** in the demo73 stack; its delay is counted 1129 → 1361 = 232 EE, not 1129 → 1198.
- **Install-layer note (not a game-build false-ready):** the EE 1361 staging's install.sh installed only index.html (F-GAME-40, found EE 1363); install.sh was extended the same day and the slot verified PASS in played form EE 1364, with staged game hashes unchanged.
- **In flight at snapshot:** crossHomeToNova instrumentation (demo82, built EE 1418) and the EE 1405 playtest feedback batch (F-GAME-50..53, requirements window open).

## Delay ledger — 2026-11-28, ranked by EE cost

1. **F-1/F-2 cumulative delay — 232 EE inception→deploy-ready (1129 → 1361), the largest single-item delay on the books.** The false-ready at EE 1198 plus the wait for Will's correction-contract ruling (EE 1338) dominate; today's own segment was 1338 → 1361 = 23 EE (producer + stack landing + two re-gates).
2. **Play 1 / Attempt 2 gate chain — 67 EE inception→shipped (1206 → 1273); ~59 EE of it after the EE 1214 snapshot.** Jenkins #37–#40 cycled 250/9, 240/19, 253/6, 253/6; acceptance fixtures ran stdout-only with zero persisted verdicts (EE 1266–1272), so the gate could not close on them; Grok Packet 4 stayed at explicit zero throughout.
3. **Harness flake re-gates, recurring class — 21 EE built→deploy-ready on demo77 alone (1369 → 1390)** (touch/flip cascade + ladder trio, both harness artifacts), plus the demo80 Jenkins #72 CDP abort re-gate (4 EE built→shipped) and the demo73 stack's wrong-tree gate #54 + Lite PART_NAMES defect + ladder re-gate (~10 EE built→shipped). Same defect class, four ships in one day.
4. **World-geometry queue wait — 70 EE inception→built (1245 → 1315), almost none of it build time.** F-GAME-7/8/9 sat front-of-line from EE 1245 behind Attempt 2, the Grok playtest gate, and the playtest-fix ship; the producers themselves ran EE 1313–1315 and shipped 4 EE later. A pipeline-ordering cost.

## Optimizations enacted

- **EE 1419 (this pass): `cadence/GATE-RULES.md` added and committed** — three consumer-gate defaults closing ledger items 2–3 at the source: (1) the flake rule (one identical re-run confirms a diagnosed harness flake; gate passes on substance — no third/fourth re-proof, as was done by hand at EE 1290/1333/1360/1388); (2) fixture verdicts must persist to files before the gate opens — stdout-only counts as not run; (3) gate-tree HEAD check before any Jenkins trigger (born from #54 gating the wrong tree).
- **Ruling needed:** none new today. Will's install of the EE 1414 staging remains his step and is not counted in the metric.

## Sources

DEV-LOOP-LOG (~/workspace/nova-fox-restructure): Attempt 2 EE 1222–1274, demo71 ship EE 1306, world-geo EE 1313–1323, music wiring EE 1322–1334, EE 1338 ruling batch EE 1338–1362, F-GAME-40 EE 1363–1364, tuning/Flicker EE 1364–1391, Workshop/#24 EE 1392–1407, Bracehold EE 1408–1415, demo82 EE 1416–1418; git log on exo (d53e173, 1742cbf, e12f0bf, 0cd784f, ebd9b62, a253445, f753cdc, 500eb1d, c8e7068); ~/memory/2026-11-28.md statement times. Reconstructed stamps (`*`) are computed from stated CST times by the EE formula, as named per row in `cadence-data.md`.

## 2026-11-29 — the table

| Item | Inception | Built | Deploy-ready (staged) | Live | Inception→Built | Built→Deploy-ready | Status |
|---|---|---|---|---|---|---|---|
| crossHomeToNova logging instrumentation (demo82) | 1416 | 1418 | 1427 | - | 2 | 9 | shipped-staged |
| EE 1405 playtest batch F-GAME-50/51/52 (demo86) | 1416 | 1429 | 1440 | - | 13 | 11 | shipped-staged |
| THE UNDERCUT (demo85 → demo86) | 1429 | 1432 | 1440 | - | 3 | 8 | shipped-staged |
| PLAYER IDENTITY F-GAME-45/46/54–58 (demo87 → demo91) | 1372 | 1443 | 1458 | - | 71 | 15 | shipped-staged |
| EE 1427 playtest batch F-GAME-60/61/62/44 + harness (demo88–91) | 1440 | 1454 | 1458 | - | 14 | 4 | shipped-staged |
| THE STRATUM (demo92) | 1460 | 1463 | 1467 | - | 3 | 4 | shipped-staged |
| crossHomeToNova follow-up (demo93) | 1469 | 1474 | 1477 | - | 5 | 3 | shipped-staged |
| THE THICKET (demo94) | 1480 | 1482 | 1487 | - | 2 | 5 | shipped-staged |
| classifyStroke seam fix (demo95) | 1489 | 1491 | 1494 | - | 2 | 3 | shipped-staged |
| THE WITHE (demo96) | 1496 | 1498 | 1504 | - | 2 | 6 | shipped-staged |
| THE BLOOM (demo97) | 1506 | 1508 | 1513 | - | 2 | 5 | shipped-staged |
| THE REACH (demo98) | 1515 | 1517 | 1522 | - | 2 | 5 | shipped-staged |
| THE PALE (demo99) | 1523 | 1525 | 1532 | - | 2 | 7 | shipped-staged |
| THE PILLAR (demo100 → demo107) | 1534 | 1536 | 1562 | - | 2 | 26 | shipped-staged |
| F-GAME-85/86 voice cues (demo104 → demo107) | 1551 | 1553 | 1562 | - | 2 | 9 | shipped-staged |
| F-GAME-83 attack halving (demo104 → demo107) | 1551 | 1554 | 1562 | - | 3 | 8 | shipped-staged |
| F-GAME-87 Joy hum (demo106 → demo111) | 1551 | 1557 | 1578 | - | 6 | 21 | shipped-staged |
| Quest Givers S1 — Seren (demo112 → demo114) | 1555 | 1578 | 1581 | - | 23 | 3 | shipped-staged |
| THE MESA (demo116 → demo124) | 1583 | 1587 | 1598 | - | 4 | 11 | shipped-staged |
| F-GAME-88 D1 dopamine readout (demo115 → demo124) | 1586 | 1587 | 1598 | - | 1 | 11 | shipped-staged |
| F-GAME-77 XS-1 ExoSand (demo117 → demo124) | 1588 | 1590 | 1598 | - | 2 | 8 | shipped-staged |
| F-GAME-90 Whistler slice 1 (demo119 → demo126) | 1589 | 1591 | 1603 | - | 2 | 12 | shipped-staged |
| XS-2 F-GAME-78/89 (demo118 → demo126) | 1588 | 1592 | 1603 | - | 4 | 11 | shipped-staged |
| THE MOSS (demo127 → demo131) | 1606 | 1610 | 1616 | - | 4 | 6 | shipped-staged |
| ExoSand PRESENCE FIX (demo127 → demo131) | 1609 | 1611 | 1616 | - | 2 | 5 | shipped-staged |
| F-GAME-45 FIX (demo129 → demo131) | 1443 | 1612 | 1616 | - | 169 | 4 | shipped-staged |
| F-GAME-92 hum bound (demo128 → demo135) | 1610 | 1612 | 1621 | - | 2 | 9 | shipped-staged |
| F-GAME-95 strike animation (demo128 → demo135) | 1610 | 1610 | 1621 | - | 0 | 11 | shipped-staged |
| F-GAME-53 (combat fun, played-verdict fixture) | 1416 | - | - | - | - | - | OPEN — verdict EE 1616 spawned F-GAME-97 |
| F-GAME-93 / F-GAME-94 (demo136 / demo137) | 1610 | 1610 | - | - | 0 | - | built, rebased EE 1622–1624, MR pending |
| F-GAME-96 / F-GAME-97 (demo130 / demo132) | 1613 / 1616 | 1613 / 1616 | - | - | 0 | - | built, REBASE-NEEDED open |
| Portal Integration Slice 1 (demo133) | 1617 | 1619 | - | - | 2 | - | built, MR pending (not in EE 1618 queue) |
| Modularization Step 1 — music.js (demo138) | 1622 | 1625 | - | - | 3 | - | built, MR pending |
| Quest Givers S2–S10 (F-GAME-84) | 1555 | - | - | - | - | - | branches built, no MR recorded |

## Day summary (EE 1625 snapshot)

- **Items tracked: 80** — 78 built, 69 deploy-ready (staged, hash-verified where the record names hashes).
- **Median inception→built: 4.5 EE** (n=78). Previous day (EE 1419): 8 EE (n=45).
- **Median inception→deploy-ready: 18 EE** (n=69). Previous day: 23 EE (n=41).
- **Trend:** both medians improved on the biggest ship day on record — 18 consumer ship events (EE 1427, 1440, 1458, 1467, 1477, 1487, 1494, 1504, 1513, 1522, 1532, 1562, 1578, 1581, 1598, 1603, 1616, 1621), 28 items deploy-ready in one day. Same-day loop items ran 0–4 EE inception→built almost without exception (eight monsters: UNDERCUT 3, STRATUM 3, THICKET 2, WITHE 2, BLOOM 2, REACH 2, PALE 2, PILLAR 2, MESA 4, MOSS 4). The medians are held up only by long-tail corrections closing today (F-GAME-45 fix 169 EE to built counted from its original EE 1443 claim; PLAYER IDENTITY 71 EE from its EE 1372 claim; Quest Givers S1 23 EE, 21 of it the cast-list wait).
- **FALSE-READY (plainly):** F-GAME-45 (your account on the board) was counted deploy-ready in the EE 1458 PLAYER IDENTITY ship; at EE 1611 Will's verdict ("no, I don't see my user account anywhere") entered claims-register entry 19 FALSE. Per the measurement rule its delay counts from the original claim EE 1443 to truly deploy-ready EE 1616 in demo131 = **173 EE**. Two played-path defects of the same family, named plainly but not reclassifying their whole ships: the F-GAME-87 hum shipped EE 1578 was unbounded in play (looping note sequence after the first boss, diagnosed EE 1611) — its bounding fix F-GAME-92 is deploy-ready EE 1621; and the ExoSand presence shipped EE 1598/1603 read as "no exo sand to speak of" in Will's EE 1603 played verdict — the PRESENCE FIX is deploy-ready EE 1616, staged unverified-in-play under the falsifiable-loop rule adopted EE 1609.
- **F-GAME-53 did not close:** it is a played-verdict fixture, not a build item; F-GAME-50/51/52 shipped EE 1440 and closed EE 1441, and F-GAME-53's EE 1616 verdict spawned F-GAME-97 (threat presentation), itself built EE 1616 and REBASE-NEEDED at snapshot.
- **In flight at snapshot:** F-GAME-93/94 (built EE 1610, rebased EE 1622–1624, MR pending), F-GAME-96/97 (built, REBASE-NEEDED), Portal Slice 1 (built EE 1619, MR pending), Modularization Step 1 (built EE 1625, MR pending), Quest Givers S2–S10 (branches built, no MR), F-GAME-53 (open fixture).

## Delay ledger — 2026-11-29, ranked by EE cost

1. **E2E harness-premise flakes — the day's dominant cause, ≈71 EE of built→deploy-ready delay across seven ships, zero of it a producer feature defect.** Largest single item: **THE PILLAR — 26 EE built→shipped (1536 → 1562)**: four failed Jenkins TEST runs (#108 fox-vision, #109 menu pair, #110 strike+fox-vision, #111 the menu pin itself raced because pin and check ran as separate evaluates), three harness rebuild trees (demo101/102/103), then a fifth failure at the consumer gate (#113, a deterministic narration-count harness regression — 25 expected vs 27 embedded) and a fourth rebuild (demo107). Runner-up: **F-GAME-87 — 21 EE (1557 → 1578)**, three consecutive consumer gate failures (#115 narration count + slope, #116 slope-probe hp-attrition, #117 console-close frame-pace), each charged by the log to the consumer build's harness state. Plus crossHomeToNova 9 EE (two gate failures, #77/#78), THE PALE 4 EE (#106), THE WITHE 3 EE (#99), THE THICKET 3 EE (#94), and the MESA batch 5 EE (stale harness expectation asserting the pre-D1 extras-gating F-GAME-88 deliberately removed).
2. **F-GAME-45 false-ready — 173 EE cumulative inception→deploy-ready (1443 → 1616)**, the largest single-item delay on the books after F-1/F-2 (232 EE). Today's own segment was short (verdict EE 1611 → fix built EE 1612 → deploy-ready EE 1616); the cost was accrued while the item sat counted-ready from EE 1458.
3. **Merge-anchor collisions / REBASE-NEEDED queue — F-GAME-92 waited 9 EE built→shipped (1612 → 1621)** on a test3.mjs import-line collision with the PRESENCE delta, and at snapshot F-GAME-96/97 sit REBASE-NEEDED on the same class of single-line anchors (world.js hitsTaken, game3.js stance-lean) against F-GAME-95's delta; F-GAME-93/94 cleared their rebases EE 1622–1624 and wait on the consumer.
4. **Quest Givers S1 cast-list wait — 21 of its 23 EE inception→built** was waiting on the Emi Prime giver list / producer slot, not build time (producer ran EE 1576–1578, ship 3 EE later).

## Optimizations enacted

- **EE 1625 (this pass): `cadence/GATE-RULES.md` gains rules 4–5, closing ledger item 1 at the source:** (4) the **single-evaluate premise pin** — any e2e check asserting on asynchronously-mutated state must pin its premise and read it in the SAME synchronous evaluate, with a detail string; a gate failure on an unpinned check is charged to the harness and the pin build goes FIRST, before any re-gate (born EE 1550: the PILLAR's EE 1548–1549 pin failed precisely because pin and check were separate evaluates; the diagnose→rebuild→re-fail cycle cost three trees and ~13 EE on that item alone); (5) **expectations derived, not hard-coded** — counts the harness asserts (narration beats, check totals) must be read from the tree under test, never a literal (the 25-vs-27 and 27-vs-28 narration literals failed gates at EE 1555–1558 and EE 1563–1566 on correct trees).
- **EE 1625 (this pass): the cadence pass itself moves to a standing hub worktree (`~/nf-cadence-wt` on exo)** — the main `~/nf-repo` clone was found on a producer branch (`ee1613-recoil-aggression`) with untracked demo trees, the same blocked-FF class as EE 1214's ledger; the cadence clone now fast-forwards independently and producer work is never preserved-aside or disturbed by this pass.
- **Ruling needed:** none new today. Will's install of the EE 1621 staging remains his step and is not counted in the metric.

## Sources

DEV-LOOP-LOG (~/workspace/nova-fox-restructure), EE 1416–1625 entries as cited per row in `cadence-data.md` (full extraction: ~/workspace/nova-fox-cadence-2026-11-29/extract.md); git log on exo (d115c74, cb394e9, b313975, 8b14131, bbd9f32, b658c76, 22f0e0a, 8d9d5c8, 97d43ad, ffa651f, 5636c50, 33aeda0, dd3e97f, 6e27118, e0d4a67, 4cb8b3a stamps); ~/memory/2026-11-29.md statement times. No reconstructed (`*`) stamps were needed today — every EE above is carried in a log heading or computed from a stated CST time named in its row's source.
