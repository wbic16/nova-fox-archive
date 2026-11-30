# Nova Fox — Consumer Gate Rules (enacted EE 1419, cadence pass 2026-11-28)

Builder/consumer defaults, within standing authority. Born from the
2026-11-28 delay ledger: repeated flake re-proofs and one wrong-tree gate
burned tens of EE across demo71/demo73/demo77/demo80 ships.

1. **Flake rule — one re-proof, not three.** When a Jenkins failure set is
   identical to a set already diagnosed as a harness artifact (today: the
   ladder trio and the touch/flip cascade), ONE identical re-run confirms
   the flake; the gate then passes on substance (unit green + no NEW
   failure names) and the consumer ships. No third or fourth re-proof.
   Precedents where this was done by hand: EE 1290, EE 1333, EE 1360,
   EE 1388. This rule makes it the default, not a per-ship judgment call.
2. **Fixture verdicts persist or they did not run.** Acceptance-fixture
   runs write verdict files to the item's evidence directory before the
   consumer gate opens. A stdout-only run counts as NOT RUN (born
   EE 1266-1272: fixtures ran live with zero persisted verdicts and the
   Attempt 2 gate could not close on them for ~7 EE of re-checks).
3. **Gate-tree HEAD check before triggering Jenkins.** The consumer
   records the tree HEAD it is about to gate and verifies it equals the
   landed exo HEAD for that tree before the trigger. Born EE 1352-1355:
   Jenkins #54 gated the wrong tree (bb9ee49, not f8edfcd) and the
   diagnosis leg cost ~4 EE.

## Rule 4 — Single-evaluate premise pin (EE 1625, born EE 1550)

Any e2e check that asserts on asynchronously-mutated state must pin its
premise and read it in the SAME synchronous evaluate, with a detail string
reporting the premise values at the failing instant. A gate failure on an
unpinned (or separately-pinned) check is charged to the harness, and the
pin build goes FIRST — before any re-gate. (THE PILLAR, EE 1536→1562:
four failed Jenkins runs and three harness rebuild trees; the EE 1548–1549
pin failed because pin and check ran as separate evaluates. The EE 1551
single-evaluate pin passed and held.)

## Rule 5 — Expectations derived, not hard-coded (EE 1625)

Counts the harness asserts (narration beat counts, check totals, line
counts) must be read from the tree under test at run time, never carried
as literals in the harness. A literal that drifts from the tree fails
gates on correct code. (Narration 25-vs-27 at EE 1555–1558, demo105
Jenkins #113; 27-vs-28 at EE 1563–1566, demo108 Jenkins #115.)
