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
