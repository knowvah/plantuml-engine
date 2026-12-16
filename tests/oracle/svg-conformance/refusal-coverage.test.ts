/**
 * REFUSAL-coverage gate — do we produce an ERROR DIAGRAM for a source the jar
 * rendered? (`dispatch-by-parse-attempt` / T0, 2026-08-24.)
 *
 * The sibling `routing-conformance.test.ts` asks whether the RIGHT engine drew.
 * This one asks whether ANY engine drew. They are different questions and, once
 * this mission makes the parsers strict, the second becomes the load-bearing
 * one: today every engine's parse loop ends in a chain of `if (…) continue;`
 * with no `else`, so an unrecognised line is silently dropped
 * (`class/parser.ts:439-462`, `state/parser.ts:192-208`) where upstream fails —
 * every line must match a registered `Command`
 * (`PSystemCommandFactory.java:169-175`). Giving our engines the ability to
 * refuse turns all 3158 corpus fixtures into an assertion that OUR COMMAND
 * TABLES MATCH UPSTREAM'S, and nothing in this repo could measure that. This
 * file is that instrument, built BEFORE the change that needs it (D7,
 * `plans/dispatch-by-parse-attempt/decisions.md`) — built after, it would
 * report a number with nothing to compare it against.
 *
 * THE TWO SIDES OF THE MEASUREMENT.
 *
 *   - `jarRendered` — the JAR's answer, read from the fixture's committed
 *     golden by exactly the classifier the routing gate uses, on exactly the
 *     same evidence (`PSystemError.java:148-155` /`ReportLog.java:103-108`;
 *     see {@link isJarErrorPage}). The jar failing is not evidence about us:
 *     such a fixture is excluded from the defect count, and the exclusion is
 *     checked against the golden's own content in both directions so it can
 *     never go stale.
 *   - `weErrored` — OUR answer, read from our own rendered document by the
 *     same shape of test applied to our own banner. Every page in the
 *     `PSystemError` family opens with `PSystemError#header()`
 *     (`src/core/error/PSystemError.ts:156`), which is one whole `<text>`
 *     element carrying `fullDescription()` — the port of
 *     `Version.java#fullDescription`. The needle is BUILT from that function
 *     rather than spelled out, so a version bump cannot silently stop this
 *     gate from seeing errors.
 *
 * WHAT IS DELIBERATELY *NOT* AN ERROR DIAGRAM, each verified by rendering it:
 *
 *   - the Welcome screen (`PSystemWelcome`), which an empty `@startuml` /
 *     `@enduml` block draws (`PSystemWelcomeFactory`). It shares the error
 *     page's opening welcome block but carries NO version banner — which is
 *     why the banner, not the welcome text, is the needle. A source with no
 *     closed `@start…@end` block draws the no-valid-start image instead
 *     (#263), which carries no banner either.
 *   - `Your data does not sound like JSON data`. Upstream renders that inside
 *     the JSON diagram itself (`JsonDiagram.java:118`), not through
 *     `PSystemError`; so does this port. It is a rendered diagram on both
 *     sides and must keep counting as one (D6 leaves the
 *     `PSystemAbstractFactory` family's own error semantics untouched).
 *
 * THE GATE RATCHETS DOWN ONLY, mirroring its sibling.
 *
 *   - a fixture pinned as rendering that now errors, on a source the jar
 *     rendered -> FAIL, with the per-engine table so a reader sees WHICH
 *     command table moved without re-running anything.
 *   - a fixture pinned as erroring that now renders -> PASS, logged `[FIXED]`.
 *     Falls are batches 4-6's entire point and must never fail.
 *   - a fixture that newly errors where the JAR ALSO errored -> PASS, logged
 *     `[MATCHED]`. The gated quantity is `we error AND the jar rendered`; us
 *     joining the jar in failing is not a defect.
 *   - a fixture on disk that is in no baseline entry -> FAIL. An un-measured
 *     corpus is exactly how the original 86 misroutes survived.
 *
 * THE INCLUDE STORE IS PART OF THE MEASUREMENT. Without one `renderSync`
 * throws on any `!include` (`src/index.ts:213`) and returns an error page — so
 * a RESOLUTION failure would read as a refusal, and this gate's whole subject
 * is refusals. The shared `tests/helpers/fixture-include-store.ts` is the same
 * store the sibling gate and every fixture harness uses.
 *
 * THE BASELINE IS 1, NOT 0 — and that is a finding, not a pin.
 * `dot-cache sequence/nuvoja-46-dezu541` is `!includedef macro`, which this
 * port stops on in the PREPROCESSOR (`IncludeExecutor.ts:127`), long before
 * any engine sees a line. It is the routing gate's second standing
 * known-misroute and is named out of scope by this mission's stop condition 10.
 * It is pinned `weErrored: true, status: "ok"` — an honest record of today's
 * behaviour, NOT a `known-gap` excuse, because nothing has gapped yet: no
 * engine can refuse anything at the moment this baseline was taken.
 * It renders since sdd2 T8b: upstream treats a missing `!includedef` file as
 * an empty body, and so does this port now.
 *
 * THE MEASUREMENT IS SPLIT INTO PART FILES (2026-11-05). Vitest shards by file,
 * so one test over the whole corpus kept one shard busy for as long as it took.
 * `refusal-coverage.part-N.test.ts` each render a stable slice of the corpus
 * through `refusal-coverage-gate.ts`; this file keeps the checks that need no
 * render. A whole-corpus count is no longer logged in one place: each part logs
 * its own `[REFUSAL SLI]`, and the baseline is the record of the total.
 *
 * Re-measure by hand:
 *   npx vitest run tests/oracle/svg-conformance/refusal-coverage
 */
import { describe, it, expect } from 'vitest';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CORPUS_WALK_BUDGET_MS,
  isJarErrorPage,
  expectedPartTestFiles,
  partTestFilesOnDisk,
} from './corpus-gate-part.js';
import {
  checkJarClassification,
  checkNoNewRefusal,
  collectFixtures,
  engineOf,
  engineTable,
  isDefect,
  keyOf,
  manifest,
  pinnedErroring,
  pinnedJarErrors,
  pinnedRendering,
  progressNote,
  liveRefusalOf,
  weErroredIn,
  type BaselineFixture,
  type LiveRefusal,
} from './refusal-coverage-gate.js';
import { MY_GREEN } from '../../../src/core/error/error-text.js';
import { fullDescription } from '../../../src/core/version.js';
import { checkNoInvalidColour, INVALID_COLOUR_ALLOWLIST } from './colour-validity-check.js';

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// AC3 -- corpus completeness in BOTH directions. A walk of the trees, with no
// render, so it stays in this file rather than in a part.
// ---------------------------------------------------------------------------

describe('refusal coverage — corpus completeness', () => {
  it(
    'every fixture on disk is pinned, and every pin is on disk',
    () => {
      const seen = new Set(collectFixtures().map(keyOf));
      expect(manifest.fixtures.length, 'the baseline must not be empty').toBeGreaterThan(0);

      const pinnedKeys = new Set(manifest.fixtures.map(keyOf));
      const unpinned = [...seen].filter((k) => !pinnedKeys.has(k));
      expect(
        unpinned.slice(0, 10),
        `${unpinned.length} fixture(s) exist on disk with NO refusal-baseline.json entry. ` +
          `An un-measured fixture cannot be a defect, which is exactly how a missing Command ` +
          `would hide. Measure and pin them — do not narrow the walk.`,
      ).toEqual([]);

      const missing = manifest.fixtures.filter((f) => !seen.has(keyOf(f))).map(keyOf);
      expect(
        missing.slice(0, 10),
        `${missing.length} pinned fixture(s) are absent from the live walk. Both trees are ` +
          `committed, so this is a broken checkout, not a cache awaiting regeneration.`,
      ).toEqual([]);
    },
    CORPUS_WALK_BUDGET_MS,
  );

  it('every part of the corpus has its test file, so no slice goes unmeasured', () => {
    expect(partTestFilesOnDisk(HERE, 'refusal-coverage')).toEqual(expectedPartTestFiles('refusal-coverage'));
  });
});

// ---------------------------------------------------------------------------
// AC2 + AC4 -- the jar-error split, derived from the goldens and checked
// against the pins in BOTH directions, plus the pinned baseline itself.
// ---------------------------------------------------------------------------

describe('refusal coverage — baseline shape', () => {
  it('the manifest is 5309 fixtures, 99 of them jar errors, 269 of them erroring here', () => {
    // DERIVATION, re-measured at T19 rather than carried forward. The 8
    // jar-error fixtures are the same 8 the routing gate pins. The 15 we error
    // on are exactly:
    //
    //     5  of those 8 jar-error fixtures (four `state/` banner pages plus
    //        `svg-class/class-actor-bare-no-allowmixing`) -- the jar errored
    //        too, so they are not defects;
    //   + 1  `nuvoja-46-dezu541`, the include-store gap (below);
    //   + 9  the `known-gap` pins asserted in the next block;
    //   = 15, and 3158 - 15 = 3143 rendering.
    //
    // It was 6 erroring / 3152 rendering when T0 took the baseline, before any
    // engine could refuse anything at all; 169 at the start of this mission.
    //
    // 169 -> 104 at `sequence-command-coverage` batch 3, then 104 -> 22 at
    // batch 4 (the exogenous arrow family, the mission's largest bucket).
    // 22 -> 15 at T19, which is NOT new coverage: seven pins were written by
    // `scripts/repin-sequence-baselines.ts:112` from `score === null`, the
    // SEQUENCE-ENGINE measurement (`sequence-ratchet-adjudicate.ts:317` calls
    // `renderFixtureSequence`), where this gate's `weErrored` means the
    // DISPATCHED `renderSync` produced a `PSystemError` page. For a source the
    // sequence engine refuses but STATE or CLASS draws, those differ. T19
    // re-measured all 3158 through `renderSync` and re-pinned the seven falls.
    //
    // 3158 -> 3531 / 8 -> 31 / 15 -> 105 / 3143 -> 3426 at
    // `activity-oracle-harness` T0b (D11), which pinned that mission's newly
    // captured activity cache tree (373 fixtures) into this baseline
    // additively -- `git diff` shows 4103 insertions and ZERO deletions, so
    // no pre-existing pin moved. The split is 23 jar-error + 90 erroring
    // here + 283 rendering. None is pinned `known-gap`: they are recorded
    // `weErrored: true, status: "ok"`, the honest-record form this file's
    // header defines for `nuvoja-46-dezu541`, because a `known-gap` excuse
    // requires naming the specific unported Command and that census has not
    // been done. They are the tracked queue `activity-oracle-harness` D8
    // declares out of scope for that mission and hands to a later one.
    //
    // 3531 -> 3572 / 31 / 105 / 3426 -> 3467 at `parity-dashboard-refresh`
    // T5, which captured the five never-captured families (board 4, chart 29,
    // chronology 1, files 1, packet 6 = 41) and pinned them additively --
    // 452 insertions, one deletion (the rewritten `$comment`). All 41 render
    // on both sides: `jarRendered: true`, `weErrored: false`, `engine: none`
    // (none of these engines stamps a root `data-diagram-type`; the sibling
    // routing gate pins that). chronology's golden is the jar's own
    // `PSystemUnsupported` page (`PSystemBuilder.java:284`), which is a
    // rendered document, not a `PSystemError` page, so it counts as
    // rendered here exactly as `isJarErrorPage` classifies it.
    //
    // 3572 -> 4484 / 31 -> 73 / 105 -> 237 / 3467 -> 4247 at the
    // parity-dashboard-refresh follow-on (2026-09-20): the eleven buckets
    // that had no oracle (912 fixtures, see the sibling gate's derivation)
    // pinned additively -- 10157 insertions, one deletion (the `$comment`).
    // 42 are jar error pages. Of the 870 the jar rendered, 746 render here
    // too -- for the ten no-engine types this port answers with the
    // dispatcher's error SENTINEL (`src/core/dispatcher.ts:342`), a page
    // with no PSystemError banner, exactly as upstream's own
    // `PSystemUnsupported` is not a PSystemError page; both sides "render"
    // by this gate's definition -- and 124 error here on a source the jar
    // rendered. Every one of the 124 is pinned `known-gap` with a cited
    // mechanism (timing 119: `@startuml` sources refused by all ten legacy
    // factories, `TimingDiagramFactory` unported, `PSystemBuilder.java:187`;
    // c4 2: the nested-call preprocessor gap; network 2: legacy activity
    // `CommandLinkActivity.java:73`; gantt 1: an empty `@startgantt`). The
    // "specific unported Command" the known-gap bar demands is, for a whole
    // missing engine, the factory itself -- named with its line.
    //
    // 237 -> 242 / 4247 -> 4242 at unknown-bucket-routing-repair/T9
    // (2026-09-20): the STATE parser's transition pre-filter matched any
    // line containing `>` and silently swallowed it when the real grammar
    // (`CommandLinkStateCommon`) did not match, so five sources whose own
    // engine refuses (sequence 4: `CommandStyleImport`, the note-on-arrow
    // URL group, `CommandLinkAnchor` x2; timing 1: no engine) were drawn by
    // STATE as EMPTY diagrams and pinned `ok`. State now refuses them the
    // way `PSystemCommandFactory.java:169-175` does; the five moved to
    // `known-gap`, each reason naming the missing Command. Not a new
    // refusal: an old one that was being hidden by a wrong render.
    //
    // 4484 -> 5309 / 73 -> 99 / 198 -> 269 / 4286 -> 5040 at
    // unknown-bucket-routing-repair/T14 (2026-09-20): the 825 `unknown`
    // fixtures pinned additively by `scripts/pin-corpus-tree.ts` (see the
    // sibling gate's derivation). 26 are jar error pages. Of the 799 the
    // jar rendered, 738 render here and 61 error, every one pinned
    // `known-gap` with its mechanism: 12 are jar PSystemError pages whose
    // signature sits past this gate's 4096-byte head window
    // (`PSystemError.java:213-231` prepends the Welcome tutorial), 20 are
    // `@startuml` sources for the unported timing/help engines, 23 are
    // upstream utility/easter-egg factories with no port (listfonts,
    // listemoji, colors, sudoku, openiconic, archimate sprites, charlie,
    // dedication, the stdlib catalog, welcome), 3 are description
    // command gaps, 1 a Tim function gap, 1 a preprocessor-only source,
    // 1 the state parser now refusing a source only `PSystemListFonts`
    // accepts. Batch 2 retired 43 activity + 1 sequence rows of the
    // existing tree (`[FIXED]`), already folded into 198/4286 below.
    //
    // 5309 -> 5428 / 5040 -> 5159 at class-divergence-drive/close-b1
    // (2026-09-21): 119 `goldens:svg-class/<slug>` rows appended when the
    // class ratchet pinned 119 fixtures (314 -> 433). Each is the clone of
    // its byte-identical dot-cache twin (`golden.svg` == `in.svg`, verified
    // with `cmp`), exactly how every prior svg-class golden row was pinned;
    // all render here and on the jar, so erroring/gaps/jar-error are
    // unchanged. Derivation: rendering 5040 + 119 = 5159; 5159 + 269 = 5428.
    //
    // 5428 -> 5452 / 5159 -> 5183 at class-divergence-drive/close-b2
    // (2026-09-21): 24 more svg-class golden rows, same procedure
    // (ratchet 433 -> 457). Derivation: 5183 + 269 = 5452.
    //
    // 5452 -> 5457 / 5183 -> 5188 at class-divergence-drive/close-b3
    // (2026-09-22): 5 more svg-class golden rows, same procedure
    // (ratchet 457 -> 462). Derivation: 5188 + 269 = 5457.
    //
    // 5457 -> 5465 / 5188 -> 5196 at class-divergence-drive/close-b4
    // (2026-09-22): 8 more svg-class golden rows, same procedure
    // (ratchet 462 -> 470). Derivation: 5196 + 269 = 5465.
    //
    // 5465 -> 5488 / 5196 -> 5219 at class-divergence-drive/close-b6
    // (2026-09-22): 23 more svg-class golden rows, same procedure
    // (ratchet 470 -> 493). Derivation: 5219 + 269 = 5488.
    //
    // 5488 -> 5518 / 5219 -> 5249 at class-divergence-drive/close-b7
    // (2026-09-23): 30 more svg-class golden rows, same procedure
    // (ratchet 493 -> 523). Derivation: 5249 + 269 = 5518.
    //
    // 5518 -> 5525 / 5249 -> 5256 at class-divergence-drive/close-b8
    // (2026-09-23): 7 more svg-class golden rows, same procedure
    // (ratchet 523 -> 530). Derivation: 5256 + 269 = 5525.
    //
    // 5525 -> 5543 / 5256 -> 5274 at class-divergence-drive/close-b9
    // (2026-09-23): 18 more svg-class golden rows, same procedure
    // (ratchet 530 -> 548). Derivation: 5274 + 269 = 5543.
    //
    // 5543 -> 5554 / 5274 -> 5285 at class-divergence-drive/close-b10
    // (2026-09-23): 11 more svg-class golden rows, same procedure
    // (ratchet 548 -> 560). Derivation: 5285 + 269 = 5554.
    //
    // 5554 -> 5561 / 5285 -> 5292 at class-divergence-drive-2/close-b1
    // (2026-09-24): 7 more svg-class golden rows, same procedure
    // (ratchet 560 -> 567). Derivation: 5292 + 269 = 5561.
    //
    // 5561 -> 5584 / 5292 -> 5315 at class-divergence-drive-2/close-b2
    // (2026-09-24): 23 more svg-class golden rows, same procedure
    // (ratchet 567 -> 590). Derivation: 5315 + 269 = 5584.
    //
    // 5584 -> 5591 / 5315 -> 5322 at class-divergence-drive-2/close-b3
    // (2026-09-24): 7 more svg-class golden rows, same procedure
    // (ratchet 590 -> 597). Derivation: 5322 + 269 = 5591.
    //
    // 5591 -> 5595 / 5322 -> 5326 at class-divergence-drive-2/close-b4
    // (2026-09-24): 4 more svg-class golden rows, same procedure
    // (ratchet 597 -> 601). Derivation: 5326 + 269 = 5595.
    //
    // 5595 -> 5601 / 5326 -> 5332 at class-divergence-drive-2/close-b5
    // (2026-09-24): 6 more svg-class golden rows, same procedure
    // (ratchet 601 -> 607). Derivation: 5332 + 269 = 5601.
    //
    // 5601 -> 5618 / 5332 -> 5349 at class-divergence-drive-3/close-b1
    // (2026-09-25): 17 more svg-class golden rows, same procedure
    // (ratchet 607 -> 624). Derivation: 5349 + 269 = 5618.
    //
    // 5618 -> 5635 / 5349 -> 5366 at class-divergence-drive-3/close-b2
    // (2026-09-26): 17 more svg-class golden rows, same procedure
    // (ratchet 624 -> 641). Derivation: 5366 + 269 = 5635.
    //
    // 5635 -> 5649 / 5366 -> 5380 at class-divergence-drive-3/close-b3
    // (2026-09-26): 14 more svg-class golden rows, same procedure
    // (ratchet 641 -> 655). Derivation: 5380 + 269 = 5649.
    //
    // 5649 -> 5661 / 5380 -> 5392 at class-divergence-drive-3/close-b4
    // (2026-09-26): 12 more svg-class golden rows, same procedure
    // (ratchet 655 -> 667). Derivation: 5392 + 269 = 5661.
    //
    // 5661 -> 5680 / 5392 -> 5411 at class-divergence-drive-3/close-b5
    // (2026-09-26): 19 more svg-class golden rows, same procedure
    // (ratchet 667 -> 686). Derivation: 5411 + 269 = 5680.
    //
    // 5680 -> 5700 / 5411 -> 5431 at class-divergence-drive-4/close-b2
    // (2026-09-27): 20 more svg-class golden rows, same procedure
    // (ratchet 686 -> 706). Derivation: 5431 + 269 = 5700.
    // 99 -> 105 jar errors at cdd5-T0e (2026-09-27): gantt/votofi-06-rolo321,
    // four wbs/WBS-*-def-* and unknown/zodude-13-tito074 were always jar error
    // pages; their old goldens carried PSystemError.java:218-228's time-based
    // donation banner, which hid the error signature from the head-read.
    // Recaptured in a plain minute. Erroring/rendering splits unchanged.
    // 5700 -> 5822 at cdd5/close-b1 (2026-09-28): 122 svg-class golden rows,
    // 2 class + 120 unknown-tree (D4). Derivation: 5553 + 269 = 5822.
    // 5822 -> 5876 at cdd5/close-b3: 54 unknown-tree golden rows.
    // Derivation: 5607 + 269 = 5876.
    // 5876 -> 5906 at cdd5/close-b4: 30 unknown-tree golden rows.
    // Derivation: 5637 + 269 = 5906.
    // 5906 -> 5924 at cdd5/close-b5: 18 unknown-tree golden rows; erroring
    // 269 -> 267 because unknown/xuloxo-85-vibu502 and c4/gikaju-64-bari602
    // now preprocess and render (cdd5-T5d TokenStack pair order).
    // Derivation: 5657 + 267 = 5924.
    // 5924 -> 5926 at cdd6/close-b0: 2 unknown-tree golden rows (racujo,
    // xicili; cdd6-T0b's dotEqual instrument fix made them pin-eligible).
    // Derivation: 5659 + 267 = 5926.
    // 5926 -> 5946 at cdd6/close-b2: 20 unknown-tree golden rows (the
    // batch-2 fixes). Derivation: 5678 + 268 = 5946.
    // 5946 -> 5967 at cdd6/close-b3: 21 unknown-tree golden rows (the
    // batch-3 fixes). Derivation: 5699 + 268 = 5967.
    // 5967 -> 6104 / 5699 -> 5836 / 268 -> 268 at the cdd6 <- main merge
    // (2026-09-30): mindmap-engine-port's 137 svg-mindmap clone rows (all
    // render on both sides); its two gradient gaps were opened and closed
    // within that mission, so erroring/gaps are unchanged. Derivation:
    // 5836 + 268 = 6104.
    // 6104 -> 6109 / 5836 -> 5841 / 268 -> 268 at class-divergence-drive-7/
    // close-b1 (2026-09-30): 5 unknown-tree golden rows (the batch-1 fixes:
    // bisefo, fepiko, josebu, kexaba, sejube; all render on both sides).
    // Derivation: 5841 + 268 = 6109.
    // 6109 -> 6113 / 5841 -> 5845 / 268 at class-divergence-drive-7/close-b2
    // (2026-09-30): 4 unknown-tree golden rows (bonaco, rojida, tefeco,
    // xuloxo; all render on both sides). Derivation: 5845 + 268 = 6113.
    // 6113 -> 6148 / 5845 -> 5880 / 268 at activity-divergence-drive/close-b1
    // (2026-09-30): 35 `goldens:svg-activity/<slug>` clone rows, the first
    // activity golden-ratchet pins (all render on both sides). Derivation:
    // 5880 + 268 = 6148.
    // 6148 -> 6152 / 5880 -> 5884 / 268 at add1/close-b1b (2026-10-01): 4
    // more svg-activity clone rows (covage, duzumu, femaco, sufupo; all
    // render on both sides). Derivation: 5884 + 268 = 6152.
    // 6152 -> 6168 / 5884 -> 5900 / 268 at add1/close-b2 (2026-10-01): 16
    // more svg-activity clone rows (all render on both sides). Derivation:
    // 5900 + 268 = 6168.
    // 6168 -> 6180 / 5900 -> 5912 / 268 at add1/close-b3 (2026-10-02): 12
    // more svg-activity clone rows (all render on both sides). Derivation:
    // 5912 + 268 = 6180.
    // 6180 -> 6185 / 5912 -> 5921 / 268 -> 264 at add2/close-b1p (2026-10-02):
    // 5 more svg-activity clone rows (saxeku + the 4 `end merge` rows; all
    // render on both sides) and the 4 `end merge` dot-cache rows now render
    // (CommandForkEnd3.java:57-81). Derivation: 5921 + 264 = 6185.
    // 6185 -> 6197 / 5921 -> 5933 / 264 at add2/close-b1 (2026-10-03): 12
    // more svg-activity clone rows (all render on both sides). Derivation:
    // 5933 + 264 = 6197.
    // 6197 -> 6210 / 5933 -> 5980 / 264 -> 230 at add2/close-b2 (2026-10-03):
    // 13 svg-activity clone rows, and the 34 remaining activity parser-gap
    // rows now render (T2e/T2g). Derivation: 5980 + 230 = 6210.
    // 6210 -> 6319 / 5980 -> 6089 / 230 at add2/close-b3w1 (2026-10-03): 109
    // more svg-activity clone rows (all render on both sides). Derivation:
    // 6089 + 230 = 6319.
    // 6319 -> 6337 / 6089 -> 6107 / 230 at add2/close-b3 (2026-10-03): 18
    // more svg-activity clone rows. Derivation: 6107 + 230 = 6337.
    // 6337 -> 6336 / 6107 -> 6106 / 230 at add3/T0a (2026-10-06): `tmp1` retired (D9), a byte-identical duplicate of
    // ruzazu-94-meso880 (pinned since 9524864ff); its dot-cache row is removed.
    // Derivation: 6106 + 230 = 6336.
    // 6336 -> 6349 / 6106 -> 6119 / 230 at add3/close-b1 (2026-10-06): 13
    // svg-activity clone rows. Derivation: 6119 + 230 = 6349.
    // 6349 -> 6385 / 6119 -> 6155 / 230 at add3/close-b2 (2026-10-06): 36
    // svg-activity clone rows. Derivation: 6155 + 230 = 6385.
    // 6385 -> 6396 / 6155 -> 6166 / 230 at add3/close-b3w1 (2026-10-07): 11
    // svg-activity clone rows. Derivation: 6166 + 230 = 6396.
    // 6396 -> 6413 / 6166 -> 6183 / 230 at add3/close-b3 (2026-10-07): 17
    // svg-activity clone rows. Derivation: 6183 + 230 = 6413.
    // 6413 -> 6492 / 6183 -> 6250 / 230 -> 242 at add4/T0b (2026-10-07): the
    // 79 uncaptured tests/corpus/activity fixtures captured -- 66 render on
    // both sides, 5 jar-error pages (we render tajiri-57-sepu092, error the
    // other 4), 8 known-gap refusals (ledger
    // unknown-ledger/add4-T0b-activity.json). Derivation: 6250 + 242 = 6492.
    // 6492 -> 6503 / 6250 -> 6261 / 242 at add4/close-b0 (2026-10-07): 11
    // svg-activity clone rows. Derivation: 6261 + 242 = 6503.
    // 6503 -> 6505 / 6261 -> 6263 at add4/merge-T1a: 2 svg-activity clone
    // rows. Derivation: 6263 + 242 = 6505.
    // 6505 -> 6510 / 6263 -> 6268 at add4/merge-T1c: 5 svg-activity clone
    // rows. Derivation: 6268 + 242 = 6510.
    // 6510 -> 6516 / 6268 -> 6274 at add4/merge-T1b: 6 svg-activity clone
    // rows. Derivation: 6274 + 242 = 6516.
    // 6516 -> 6518 / 6274 -> 6276 at add4/merge-T1g: 2 svg-activity clone
    // rows. Derivation: 6276 + 242 = 6518.
    // 6518 -> 6522 / 6276 -> 6280 at add4/merge-T2c: 4 svg-activity clone
    // rows. Derivation: 6280 + 242 = 6522.
    // 6522 -> 6529 / 6280 -> 6287 at add4/merge-T2a: 7 svg-activity clone
    // rows. Derivation: 6287 + 242 = 6529.
    // 6529 -> 6551 / 6287 -> 6309 at add4/merge-T2d: 22 svg-activity clone
    // rows. Derivation: 6309 + 242 = 6551.
    // 6551 -> 6552 / 6309 -> 6310 at add4/merge-T2e: 1 svg-activity clone
    // rows. Derivation: 6310 + 242 = 6552.
    // 6552 -> 6553 / 6310 -> 6311 at add4/merge-T2d-2: 1 svg-activity clone
    // rows. Derivation: 6311 + 242 = 6553.
    // 6553 -> 6558 / 6311 -> 6316 at add4/merge-T2f: 5 svg-activity clone
    // rows. Derivation: 6316 + 242 = 6558.
    // 6558 -> 6569 / 6316 -> 6327 at add4/merge-T2b: 11 svg-activity clone
    // rows. Derivation: 6327 + 242 = 6569.
    // 6569 -> 6570 / 6327 -> 6328 at add4/merge-T2f-2: 1 svg-activity clone
    // rows. Derivation: 6328 + 242 = 6570.
    // 6570 -> 6572 / 6328 -> 6330 at add4/merge-T2g: 2 svg-activity clone
    // rows. Derivation: 6330 + 242 = 6572.
    // 6572 -> 6578 / 6330 -> 6336 at add4/merge-T3a: 6 svg-activity clone
    // rows. Derivation: 6336 + 242 = 6578.
    // 6578 -> 6579 / 6336 -> 6337 at add4/merge-T3d: 1 svg-activity clone
    // rows. Derivation: 6337 + 242 = 6579.
    // 6579 -> 6581 / 6337 -> 6339 at add4/merge-T3a-2: 2 svg-activity clone
    // rows. Derivation: 6339 + 242 = 6581.
    // 6581 -> 6583 / 6339 -> 6341 at add4/merge-T3c: 2 svg-activity clone
    // rows. Derivation: 6341 + 242 = 6583.
    // 6583 -> 6584 / 6341 -> 6342 at add4/merge-T3c-2: 1 svg-activity clone
    // rows. Derivation: 6342 + 242 = 6584.
    // 6584 -> 6587 / 6342 -> 6345 at add4/merge-T3d-3: 3 svg-activity clone
    // rows. Derivation: 6345 + 242 = 6587.
    // 6587 -> 6590 / 6345 -> 6348 at add4/merge-T3gates-2: 3 svg-activity clone
    // rows. Derivation: 6348 + 242 = 6590.
    // 6590 -> 6591 / 6348 -> 6349 at add4/merge-T3b: 1 svg-activity clone
    // rows. Derivation: 6349 + 242 = 6591.
    // 6591 -> 6592 / 6350 -> 6351 at add4/merge-T3e-2: 1 svg-activity clone
    // rows. Derivation: 6351 + 241 = 6592.
    // 6592 -> 6593 / 6351 -> 6352 at add4/merge-T3f: 1 svg-activity clone
    // rows. Derivation: 6352 + 241 = 6593.
    // 6593 -> 6595 / 6352 -> 6354 at add4/merge-T3g: 2 svg-activity clone
    // rows. Derivation: 6354 + 241 = 6595.
    // 6595 -> 6597 / 6354 -> 6356 at add4/merge-T3h: 2 svg-activity clone
    // rows. Derivation: 6356 + 241 = 6597.
    // 6597 -> 6600 / 6360 -> 6363 at add4/merge-T3k: 3 svg-activity clone
    // rows. Derivation: 6363 + 237 = 6600.
    // 6600 -> 6601 / 6363 -> 6364 at add4/fix-jucidi: 1 svg-activity clone
    // rows. Derivation: 6364 + 237 = 6601.
    // 6601 -> 6605 / 6364 -> 6368 at lgm/close-b1e: 4 svg-activity clone
    // rows. Derivation: 6368 + 237 = 6605.
    // 6605 -> 6606 / 6368 -> 6369 at lgm/close-b1e: 1 svg-class clone row.
    // Derivation: 6369 + 237 = 6606.
    // 110 -> 86 / 237 -> 234 / 6369 -> 6372 at isw/T1b: 24 goldens stopped
    // being jar crash pages under oracle seam #4 (jarRendered true); 3 of them
    // (fakece-07, pixisi-38, runima-82) also render here now (weErrored
    // false). Derivation: 6372 + 234 = 6606.
    // 6606 -> 6624 / 6372 -> 6390 at isw/close: 18 svg-activity clone rows,
    // all rendering on both sides. Derivation: 6390 + 234 = 6624.
    // 6624 -> 6625 at aepp/exit: 1 svg-activity clone row (tidoda-12-juxu745),
    // rendering on both sides. Derivation: 6391 + 234 = 6625.
    // 6625 -> 6629 at cdd8/T0b: 4 svg-class unknown-tree clone rows (vakovo-25,
    // fakone-16, japode-92, tikiti-02; smetana pragma stripped, re-captured),
    // rendering on both sides. Derivation: 6395 + 234 = 6629.
    // 6629 -> 6634 at cdd8/close-b1: 5 svg-class clone rows (unknown-tree
    // dezobu-62, sapofa-97, semutu-45, xagomi-49; class-tree gadufu-56),
    // rendering on both sides. Derivation: 6400 + 234 = 6634.
    // 6634 -> 6641 at cdd8/close-b3: 7 svg-class clone rows (the !pragma layout
    // elk fixtures cadutu-02, cirojo-62, gokoru-18, lagudi-03, rutefe-49,
    // tegefa-14, temofi-63; D12-eligible), rendering on both sides.
    // Derivation: 6407 + 234 = 6641.
    // 6641 -> 6691 at sep/close-b4: 47 svg-salt golden clone rows + 3
    // svg-class embed clone rows (bixogo-47, roxosu-00, unknown-tree
    // lubicu-73), rendering on both sides; the 50 `dot-cache/salt` rows
    // re-pinned in place (engine none -> salt, still `ok`)
    // (plans/salt-engine-port/measurements/repin-salt-routing.mts).
    // Derivation: 6457 + 234 = 6691.
    // 6691 -> 6694 at sep/close-b5-wave1: 3 svg-salt clone rows (mejeki-64,
    // vuxibo-96, neguge-98), rendering on both sides. Derivation: 6460 + 234 = 6694.
    // 6694 -> 6862 at wep/close-b4: 168 svg-wbs golden clone rows, rendering
    // on both sides; the 204 `dot-cache/wbs` rows re-pinned in place (engine
    // none -> wbs; tojixi-05 and zecavo-98 -> known-gap, head-window jar
    // errors) (plans/wbs-engine-port/measurements/repin-wbs-routing.mts).
    // Derivation: 6694 + 168 = 6862.
    // 6862 -> 6870 at wep/close-b5-wave1: 8 svg-wbs clone rows (T5a/T5b fixes),
    // rendering on both sides. Derivation: 6862 + 8 = 6870.
    // 6870 -> 6884 at ufp/close-b2: 14 svg-utility golden clone rows; the 17
    // `dot-cache/unknown` utility rows re-pinned in place
    // (plans/utility-factories-port/measurements/repin-utility-routing.mts).
    // Derivation: 6870 + 14 = 6884.
    // 6884 -> 6885 at ufp/close-b3: 1 svg-utility golden clone row
    // (xucoma-93-jeko861, ufp T3a), rendering on both sides.
    // Derivation: 6884 + 1 = 6885.
    // 6885 -> 6886 at the dot-engine 2.4.0 bump: 1 svg-class golden clone row
    // (nugecu-04-tona107), rendering on both sides. Derivation: 6885 + 1 = 6886.
    // 6886 -> 6923 at description-svek-wrappers T6 (b4): 37 svg-description
    // golden clone rows, rendering on both sides. Derivation: 6886 + 37 = 6923.
    // 6923 -> 6924 at description-svek-wrappers T10 (b5): 1 svg-description
    // golden clone row (depabo-06-kato214). Derivation: 6923 + 1 = 6924.
    // 6924 -> 7187 at component-divergence-drive T11 (b5): 263 svg-description
    // golden clone rows (component 117, usecase 31, unknown 115), rendering on
    // both sides. Derivation: 6924 + 263 = 7187.
    // 7187 -> 7202 at description-url-wrappers T6 (b4): 15 svg-description
    // golden clone rows (component 8, usecase 4, unknown 3), rendering on
    // both sides. Derivation: 7187 + 15 = 7202.
    // 7202 -> 7203 at gtc T1: 1 svg-description golden clone
    // row(s) (unknown 1: rufopi-30-roro642), rendering on both sides.
    // Derivation: 7202 + 1 = 7203.
    // 7203 -> 7214 at gtc T2: 11 svg-description golden clone
    // row(s) (component 4, unknown 7), rendering on both sides.
    // Derivation: 7203 + 11 = 7214.
    // 7214 -> 7249 at gtc S (state lane close): 35 svg-state golden clone
    // row(s) (35 state rows), rendering on both sides.
    // Derivation: 7214 + 35 = 7249.
    // 7249 -> 7251 at gtc T2b: 2 svg-description golden clone
    // row(s) (component 1, unknown 1), rendering on both sides.
    // Derivation: 7249 + 2 = 7251.
    // 7251 -> 7253 at gtc T3: 2 svg-description golden clone
    // row(s) (component 1, usecase 1), rendering on both sides.
    // Derivation: 7251 + 2 = 7253.
    // 7253 -> 7259 at gtc T3b: 6 svg-description golden clone
    // row(s) (component 4, usecase 2), rendering on both sides.
    // Derivation: 7253 + 6 = 7259.
    // 7259 -> 7265 at gtc T4: 6 svg-description golden clone
    // row(s) (component 5, unknown 1), rendering on both sides.
    // Derivation: 7259 + 6 = 7265.
    // 7265 -> 7266 at gtc T5a: 1 svg-description golden clone
    // row(s) (component 1: zosaxo-93-nici652), rendering on both sides.
    // Derivation: 7265 + 1 = 7266.
    // 7266 -> 7268 at gtc T5b: 2 svg-description golden clone
    // row(s) (unknown 1, usecase 1), rendering on both sides.
    // Derivation: 7266 + 2 = 7268.
    // 7268 -> 7274 at gtc T6b: 6 svg-description golden clone
    // row(s) (component 4, unknown 2), rendering on both sides.
    // Derivation: 7268 + 6 = 7274.
    // 7274 -> 7281 at gtc T6d: 7 svg-description golden clone
    // row(s) (component 4, unknown 3), rendering on both sides.
    // Derivation: 7274 + 7 = 7281.
    // 7281 -> 7283 at gtc T6e: 2 svg-description golden clone
    // row(s) (unknown 2), rendering on both sides.
    // Derivation: 7281 + 2 = 7283.
    // 7283 -> 7284 at gtc T6f: 1 svg-description golden clone
    // row(s) (component 1: rekisu-47-pesa949), rendering on both sides.
    // Derivation: 7283 + 1 = 7284.
    // 7284 -> 7285 at gtc T6g: 1 svg-description golden clone
    // row(s) (unknown 1: fefeza-33-xute344), rendering on both sides.
    // Derivation: 7284 + 1 = 7285.
    // 7285 -> 7287 at gtc T6h: 2 svg-description golden clone
    // row(s) (component 1, usecase 1), rendering on both sides.
    // Derivation: 7285 + 2 = 7287.
    // 7287 -> 7288 at gtc T6j: 1 svg-description golden clone
    // row(s) (unknown 1: deroxu-29-gude369), rendering on both sides.
    // Derivation: 7287 + 1 = 7288.
    // 7288 -> 7655 at sdd1 close-b2: 367 svg-sequence golden clone row(s)
    // (pin round 1), rendering on both sides.
    // Derivation: 7288 + 367 = 7655.
    // 7655 -> 7707 at sdd1 close-b3: 52 svg-sequence golden clone row(s)
    // (pin round 2). Derivation: 7655 + 52 = 7707.
    // 7707 -> 7709 at sdd2/close-b1: +2 svg-sequence golden clones (ladiro-50, pucini-86).
    // 7709 -> 7798 at sdd2/close-b2: +89 svg-sequence golden clones (pin round 2).
    // 7798 -> 7975 at sdd2/close-b3: +177 svg-sequence golden clones (pin round 3).
    // 7975 -> 8088 at sdd2/close-b4: +113 svg-sequence golden clones.
    // 8088 -> 8197 at sdd2/close-b5: +109 svg-sequence golden clones.
    // 8197 -> 8250 at sdd2/close-b6: +53 svg-sequence golden clones.
    // 8250 -> 8317 at sdd2/close-b7: +67 svg-sequence golden clones.
    // 8317 -> 8321 at sdd2/close-b8: +4 svg-sequence golden clones.
    // 8321 -> 8322 at sdd2/close-exit: +1 svg-sequence golden clones.
    // 8322 -> 8330 at sdd3-prereqs: +8 svg-sequence golden clones.
    // 8330 -> 8346 at sdd3/close-b1: +16 svg-sequence golden clones.
    // 8346 -> 8371 at sdd3/close-b2: +25 svg-sequence golden clones.
    // 8371 -> 8391 at sdd3/close-b3 (2026-10-23): +20 svg-sequence golden clones.
    // 8391 -> 8421 at sdd3/close-b4 (2026-10-23): +30 svg-sequence golden clones.
    // 8421 -> 8422 at sdd3/close-b5 (2026-10-23): +1 svg-sequence golden clone (jexavi).
    // 8422 -> 8424 at sdd3/close-b6 (2026-10-23): +2 svg-sequence golden clones (tifube, fifasu).
    // 8424 -> 8425 at sdd3/close-b7 (2026-10-23): +1 svg-sequence golden clone (mefeke).
    // 8425 -> 8431 at sdd3/close-b8 (2026-10-24): +6 svg-sequence golden clones (the last open rows).
    // 8431 -> 8432 at gep/close-b7 (2026-10-26): +1 svg-activity golden clone (bozido-07-geze049).
    // 8432 -> 8683 at gep/close-b7 capture: +251 svg-gantt golden clones.
    // 8683 -> 8684 at gep/close-b8: +1 svg-gantt golden clone (ribupo-71-poku778).
    // 8684 -> 8685 at gdd/close-b1 (2026-10-27): +1 svg-gantt golden clone (xureco-57-lene839 promoted, T1a).
    // 8685 -> 8686 at gdd/close-b2 (2026-10-28): +1 svg-gantt golden clone (xikovo-87-rosu902 promoted, T2a).
    // 8686 -> 8694 at ddc/T0c (2026-10-28): +8 dot-cache/files rows (the pdiff @startfiles bucket, all render).
    // 8694 -> 8707 at ddc/close-b1 (2026-10-28): +13 golden clones (9 svg-files, 3 svg-json, 1 svg-yaml), all render.
    // 8707 -> 8708 at ddc/close-b2 (2026-10-28): +1 svg-json golden clone (babico-87-soxo095), renders.
    // 8708 -> 8709 at dss/close-b2 (2026-11-02): +1 svg-state golden clone (lonuti-97-voko521), renders.
    // 8735 -> 9751 at ogc/T5 (2026-11-04): #109's 1016 uncaptured manifest fixtures captured by jar type (D2) and pinned additively from the stage: +1016 dot-cache rows (activity 429, unknown 223, class 151,
    // sequence 94, dot 57, state 26, timing 19, hcl 12, yaml 4, object 1).
    // 9751 -> 9895 at ogc/T6: +144 svg-activity golden clones (zero-diff new rows, pin-goldens.mts ogc-b2).
    // 9895 -> 9906 at stdd/T0b (2026-11-04): +11 svg-state golden clones (census-zero rows, pin-state.mjs), all render.
    // 9906 -> 9965 at stdd/close-b1 (2026-11-04): +59 svg-state golden clones, all render.
    // 9965 -> 9980 at stdd/close-b2 (2026-11-04): +15 svg-state golden clones, all render.
    // 9980 -> 10026 at stdd/close-b3 (2026-11-04): +46 svg-state golden clones, all render.
    // 10026 -> 10042 at stdd/close-b4 (2026-11-04): +16 svg-state golden clones, all render.
    // 10042 -> 10049 at stdd/close-b5 (2026-11-04): +7 svg-state golden clones, all render.
    // 10049 -> 10078 at stdd/close-b6 (2026-11-04): +29 svg-state golden clones, all render.
    // 10078 -> 10079 (2026-11-04): +1 svg-state golden clone, viroxo-69 (border-point anchor fix).
    // 10079 -> 10156 at ddd/T0b (2026-11-04): +77 svg-description golden clones. Derivation: 10079 + 77 = 10156.
    // 10156 -> 10172 at ddd/close-b1 (2026-11-04): +16 svg-description golden clones. Derivation: 10156 + 16 = 10172.
    // 10172 -> 10276 at ddd/close-b3 (2026-11-04): +104 svg-description golden clones. Derivation: 10172 + 104 = 10276.
    // 10276 -> 10327 at b4 (2026-11-04): ddd batch 4 close: flips and pins. Derivation: 10276 + 51 = 10327.
    // 10327 -> 10361 at b5 (2026-11-04): ddd batch 5 close: flips and pins. Derivation: 10327 + 34 = 10361.
    // 10361 -> 10368 at c4dd/T4b (2026-11-05): +2 svg-class under c4/, +5 svg-description, all render.
    // 10368 -> 10414 at odd/T4b (2026-11-05): +46 svg-object, all render.
    // 10414 -> 10415 (2026-11-05): +1 svg-description golden clone, zodela-36 (dot-engine 2.10.3, issue 36).
    // 10415 -> 10444 at cep/T5 (2026-11-05): +29 svg-chart golden clones. Derivation: 10415 + 29 = 10444.
    // 10444 -> 10450 at pep/T4 (2026-11-05): +6 svg-packet golden clones. Derivation: 10444 + 6 = 10450.
    // 10450 -> 10454 at bep/T4 (2026-11-05): +4 svg-board golden clones. Derivation: 10450 + 4 = 10454.
    // 10454 -> 10459 at ubt/T1a (2026-11-06): +5 svg-activity golden clones. Derivation: 10454 + 5 = 10459.
    // 10459 -> 10465 at ubt/T1b (2026-11-06): +6 svg-activity golden clones. Derivation: 10459 + 6 = 10465.
    // 10465 -> 10571 at ubt/T3c (2026-11-06): +106 golden clones under unknown/ (49 svg-activity, 52 svg-sequence, 5 svg-state). Derivation: 10465 + 106 = 10571.
    // 10571 -> 10572 at smc/T3a (2026-11-06): +1 svg-activity golden clone (gigefo-15-cami497).
    // 10572 -> 10574 at smc/T4c (2026-11-06): +2 svg-activity golden clones (finadu-74-duvi890, titope-07-cixa052).
    // 10574 -> 10576 at smc/T4c (2026-11-06): +2 svg-activity golden clones (ronovu-01-voku005, vifiba-70-repa468).
    // 10576 -> 10582 at aar/T1b (2026-11-06): +6 svg-activity golden clones.
    // 10582 -> 10613 at aar/T2a (2026-11-06): +31 svg-activity golden clones.
    // 10613 -> 10624 at aar/T2b (2026-11-06): +11 svg-activity golden clones.
    // 10624 -> 10629 at aar/T3a (2026-11-06): +5 svg-activity golden clones.
    // 10629 -> 10638 at aar/T3b (2026-11-06): +9 svg-activity golden clones.
    // 10638 -> 10642 at aar/T4a (2026-11-06): +4 svg-activity golden clones.
    // 10642 -> 10646 at aar/T4b (2026-11-06): +4 svg-activity golden clones.
    // 10646 -> 10647 at aar/T4c (2026-11-06): +1 svg-activity golden clone.
    // 10647 -> 10650 at aar/T6a (2026-11-06): +3 svg-activity golden clones.
    // 10650 -> 10652 at aar/T6a (2026-11-06): +2 svg-activity golden clones.
    // 10652 -> 10658 at aar/T6a (2026-11-06): +6 svg-activity golden clones.
    // 10658 -> 10667 at aar/T6a (2026-11-06): +9 svg-activity golden clones (8 activity, 1 unknown tree), all rendering.
    // 10667 -> 10668 at aar/T6a (2026-11-06): +1 svg-activity golden clone (bofaxe-86), rendering.
    // 10668 -> 10684 at aar/T6a (2026-11-06): +16 svg-activity golden clones, all rendering.
    // 10684 -> 10685 at aar/T6a (2026-11-06): +1 svg-activity golden clone (denono-78), rendering.
    // 10685 -> 10697 at aar/T6a (2026-11-06): +12 svg-activity golden clones, all rendering.
    // 10697 -> 10707 at aar/T6a (2026-11-06): +10 svg-activity golden clones, all rendering.
    // 10707 -> 10713 at aar/T6a (2026-11-06): +6 svg-activity golden clones, all rendering.
    // 10713 -> 10714 at aar/T6a (2026-11-06): +1 svg-activity golden clone (dovoda-34, conformant since b0, pinnable once the ratchet renders with the survey's asset store), rendering.
    // 10714 -> 10723 at aar/T6a (2026-11-06): +9 svg-activity golden clones, all rendering.
    // 10723 -> 10847 at laep/T4 (2026-11-09): +124 svg-activity-legacy golden clones, all rendering.
    // 10847 -> 10911 at nwp/T4 (2026-11-10): +64 svg-nwdiag golden clones, all rendering. Derivation: 10847 + 64 = 10911.
    // 10911 -> 10954 at eep/T5 (2026-11-10): +43 svg-ebnf golden clones, all rendering. Derivation: 10911 + 43 = 10954.
    // 10954 -> 10998 at rep/T4 (2026-11-10): +44 svg-regex golden clones, all rendering. Derivation: 10954 + 44 = 10998.
    // 10998 -> 11150 at tep/T5 (2026-11-11): +152 svg-timing golden clones, all rendering. Derivation: 10998 + 152 = 11150.
    // 11150 -> 11168 at wrp/T4 (2026-11-11): +18 svg-wire golden clones, all rendering.
    // 11168 -> 11185 at cmf/T4 (2026-11-11): +17 svg-factories golden clones, all rendering.
    // 11185 -> 11192 at bpe/T4 (2026-11-11): +7 svg-bpm golden clones, all rendering.
    // 11192 -> 11196 at gip/T4 (2026-11-11): +4 svg-git golden clones, all rendering.
    // 11196 -> 11197 at flp/T4 (2026-11-12): +1 svg-flow golden clone, rendering.
    // 11197 -> 11199 at lsp/T3 (2026-11-12): +2 svg-factories golden clones, rendering.
    // 11199 -> 11201 at ftp/T3 (2026-11-12): +2 svg-factories golden clones (the Welcome rows), rendering.
    // 11201 -> 11287 at sogr/T1 (2026-11-13): +86 svg-sequence golden clones, all rendering.
    // 11287 -> 11306 at sogr/T2a (2026-11-13): +10 svg-sequence golden clones (teoz-ng-001-11 and the 9 authored
    // sogr-partition-* rows) and +9 authored dot-cache rows, all rendering. Derivation: 11287 + 10 + 9 = 11306.
    // 11306 -> 11308 at sogr/T2b (2026-11-13): +2 svg-sequence golden clones. Derivation: 11306 + 2 = 11308.
    // 11308 -> 11309 at sogr/T2c (2026-11-13): +1 svg-sequence golden clone. Derivation: 11308 + 1 = 11309.
    // 11309 -> 11310 at sogr/T2d (2026-11-13): +1 svg-sequence golden clone. Derivation: 11309 + 1 = 11310.
    // 11310 -> 11315 at sogr/T3a (2026-11-13): +3 svg-sequence golden clones and +2 authored dot-cache rows.
    // Derivation: 11310 + 3 + 2 = 11315.
    // 11315 -> 11316 at sogr/T3b (2026-11-13): +1 svg-sequence golden clone (teoz-ng-001-5).
    // Derivation: 11315 + 1 = 11316.
    // 11316 -> 11317 at sogr/T3c (2026-11-13): +1 svg-sequence golden clone (teoz-ng-001-1).
    // Derivation: 11316 + 1 = 11317.
    // 11317 -> 11427 at cogr/T1 (2026-11-14): +110 svg-class golden clones (the cogr-T1 rows).
    // Derivation: 11317 + 110 = 11427.
    // 11427 -> 11428 at cogr/T1b (2026-11-14): +1 svg-class golden clone (fosufo-93-kozi113).
    // Derivation: 11427 + 1 = 11428.
    // 11428 -> 11430 at cogr/T2a (2026-11-14): +2 svg-class golden clone(s) (mipuzo-23-saji028, tufuru-60-laxo740).
    // Derivation: 11428 + 2 = 11430.
    // 11430 -> 11435 at cogr/T2b (2026-11-14): +5 svg-class golden clone(s) (puboje-01-suna474, secomu-36-pabe790, cokute-29-gezu131, vacuso-72-faro236, mikepu-83-jono930).
    // Derivation: 11430 + 5 = 11435.
    // 11435 -> 11438 at cogr/T2c (2026-11-14): +3 svg-class golden clone(s) (beragu-30-zate466, zitene-13-xeda918, tegipa-83-bilu912).
    // Derivation: 11435 + 3 = 11438.
    // 11438 -> 11440 at cogr/T2d (2026-11-14): +2 svg-class golden clone(s) (bejuve-37-furu333, robuji-68-rise413).
    // Derivation: 11438 + 2 = 11440.
    // 11440 -> 11441 at cogr/T2e (2026-11-14): +1 svg-class golden clone(s) (bofebi-14-gano257).
    // Derivation: 11440 + 1 = 11441.
    // 11441 -> 11443 at cogr/T3a (2026-11-14): +2 svg-class golden clone(s) (kofogo-67-jiju461, zemeco-27-kaje686).
    // Derivation: 11441 + 2 = 11443.
    // 11443 -> 11444 at cogr/T3b (2026-11-14): +1 svg-class golden clone (kibinu-30-pese048).
    // Derivation: 11443 + 1 = 11444.
    // 11444 -> 11447 at cogr/T3c (2026-11-14): +3 svg-class golden clones (gemufi-65-riba175, vapasu-07-fajo818, botome-06-bera894).
    // Derivation: 11444 + 3 = 11447.
    // 11447 -> 11449 at cogr/T3d (2026-11-14): +2 svg-class golden clone(s) (volode-59-safa575, lolovi-23-loji748).
    // Derivation: 11447 + 2 = 11449.
    // 11449 -> 11450 at cogr/T3e (2026-11-14): +1 svg-class golden clone(s) (xupuzi-80-deri689).
    // Derivation: 11449 + 1 = 11450.
    // 11450 -> 11451 at cogr/T3f (2026-11-14): +1 svg-class golden clone(s) (style-stereotype-on-arrow-6).
    // Derivation: 11450 + 1 = 11451.
    // 11451 -> 11453 at cogr/T4a (2026-11-14): +2 svg-class golden clone(s) (bupabi-53-xedu278, nexeno-07-pike819).
    // Derivation: 11451 + 2 = 11453.
    // 11453 -> 11454 at cogr/T4b (2026-11-14): +1 svg-class golden clone(s) (gimumo-81-fuce233).
    // Derivation: 11453 + 1 = 11454.
    // 11454 -> 11455 at cogr/T4c (2026-11-14): +1 svg-class golden clone(s) (gazizi-80-fula677).
    // Derivation: 11454 + 1 = 11455.
    // 11455 -> 11456 at cogr/T4d (2026-11-14): +1 svg-class golden clone(s) (gecaxa-13-jedi612).
    // Derivation: 11455 + 1 = 11456.
    // 11456 -> 11458 at cogr/T4e (2026-11-14): +2 svg-class golden clone(s) (juxugu-89-beki062, mocatu-19-jivi646).
    // Derivation: 11456 + 2 = 11458.
    // 11458 -> 11459 at cogr/T4f (2026-11-14): +1 svg-class golden clone(s) (moxeku-98-gufi234).
    // Derivation: 11458 + 1 = 11459.
    // 11459 -> 11462 at cogr/T4g (2026-11-14): +3 svg-class golden clone(s) (gelefo-99-vexu215, sokivo-58-tijo947, tezefu-05-xuvi984).
    // Derivation: 11459 + 3 = 11462.
    // 11462 -> 11463 at cogr/T4h2 (2026-11-14): +1 svg-class golden clone(s) (sivoso-11-xabi195).
    // Derivation: 11462 + 1 = 11463.
    // 11463 -> 11464 at cogr/T4f2 (2026-11-14): +1 svg-class golden clone(s) (dobefe-98-moji323).
    // Derivation: 11463 + 1 = 11464.
    // 11464 -> 11465 at cogr/T4f3 (2026-11-14): +1 svg-class golden clone(s) (potatu-55-pave291).
    // Derivation: 11464 + 1 = 11465.
    // 11465 -> 11512 at dogr/T1 (2026-11-14): +47 svg-dot golden clone(s) (the 47 zero-diff #109 @startdot rows, #141).
    // Derivation: 11465 + 47 = 11512.
    // 11512 -> 11520 at dogr/T1b (2026-11-14): +8 svg-dot golden clone(s) (the 8 #109 @startdot jar error pages, 2026-10-10 rule, #141).
    // Derivation: 11512 + 8 = 11520.
    // 11520 -> 11527 at hyogr/T1 (2026-11-15): +7 svg-hcl golden clone(s) (the 7 zero-diff #109 @starthcl rows, #142).
    // Derivation: 11520 + 7 = 11527.
    // 11527 -> 11528 at ele/T1c (2026-11-15): +1 svg-state golden clone(s) (xetase-70-zaza808, #144).
    // Derivation: 11527 + 1 = 11528.
    // 11528 -> 11544 at dei/T1a (2026-11-16): +16 rows for the 8 authored dei-* fixtures (#147), each in both walks
    // (dot-cache:component and goldens:svg-description/component). Derivation: 11528 + 16 = 11544.
    // 11544 -> 11546 at dei/T4c (2026-11-16): +2 rows for dei-requirement-lone (both walks). Derivation: 11544 + 2 = 11546.
    // 11546 -> 11548 at dei/T5 (2026-11-16): +2 rows for dei-domain-group-link (both walks). Derivation: 11546 + 2 = 11548.
    // 11548 -> 11551 at dei/T5 (2026-11-16): +3 svg-description golden clones (gacoxo-93-guti295, liripi-72-kefa167, rukitu-26-seme622, pinned
    // by #147). Derivation: 11548 + 3 = 11551.
    // 11551 -> 11556 at pbs/close-b2 (2026-11-17): +5 svg-factories golden clones (cunotu-47-bute165, marese-34-xaro137, pecafo-64-rili177, vocalo-20-dixu237,
    // xanuke-94-tope429, pinned by png-bounder-seam, #170). Derivation: 11551 + 5 = 11556.
    // 11556 -> 11558 at edp/T1a (2026-11-21): +2 svg-class golden clone(s) (nacave-78-dijo807, subdiagram-theme-1, #185).
    // Derivation: 11556 + 2 = 11558.
    // 11558 -> 11560 at dhk/T1 (2026-11-21): +2 svg-dot golden clone(s) (quoted-labels, skinparam-font-color, the #186 accepted host-font rows).
    // Derivation: 11558 + 2 = 11560.
    // 11560 -> 11562 at ppp/T25 (2026-12-09): +2 svg-sequence golden clones (femixi-54-maja138, sarico-38-foxo520), pinned
    // by pin-goldens now that the Python port draws them as the jar does. Derivation: 11560 + 2 = 11562.
    // 11562 -> 11563 at the 1b659af4e re-pin (2026-12-14): +1 svg-description golden (usecase/fepuvo-06-rugi981).
    expect(manifest.fixtures.length).toBe(11563);
    // 86 -> 162 at ogc/T5: +76 jar error pages in the head window (dot 8, unknown 68); 24 more
    // unknown error pages sit past the window behind the Welcome preamble (PSystemError.java:217-218)
    // and are pinned known-gap or known-misroute from the ledger (ogc-T4c) instead.
    // 162 -> 170 at dogr/T1b (2026-11-14): +8 svg-dot jar-error golden clone(s) (the 8 #109 @startdot jar error pages, 2026-10-10 rule, #141).
    // Derivation: 162 + 8 = 170.
    // 170 -> 172 at the a720bdd re-pin (2026-11-20): class/buveco-86-tibo673 in both walks -- an unclosed
    // `!ifdef` is now an error (CodeIteratorIf.java:73-80, 0537b558644). Derivation: 170 + 2 = 172.
    // 172 -> 169 at the a720bdd timing port (2026-11-20): unknown/Timing-short-alias-7..9 stop being jar errors --
    // the jar draws TIMING at a720bdd (`analog CODE`, `analog "N" as C between a and b`, 3cdc46b2092) and so do we after its port (CommandNumericPlayer.java:83-158). Derivation: 172 - 3 = 169.
    // 169 -> 168 at the a720bdd port (2026-11-20): unknown/petiku-70-fogu777 renders in the jar and here, a
    // struct declared after first use (Entity.java:208-213 CLASS_LIKE_TYPES, 592901f0c42). Derivation: 169 - 1 = 168.
    // 168 -> 167 at the 1b659af4e re-pin (2026-12-14): cagego-53 draws.
    expect(pinnedJarErrors.length).toBe(167);
    //
    // 242 -> 241 / 4242 -> 4243 at unknown-bucket-routing-repair/T11
    // (2026-09-20): `sequence/recani-60-licu962` renders now that the
    // multi-line `rnote` body parses (see the sibling gate's derivation);
    // one `[FIXED]` retirement, re-pinned from a fresh measurement.
    //
    // 241 -> 198 / 4243 -> 4286 at unknown-bucket-routing-repair/T10
    // (2026-09-20): the 43 activity honest-record defects (status `ok`,
    // `weErrored: true`) whose activity3 constructs now parse render here
    // (see the sibling gate's derivation); `weErrored` re-pinned false from
    // a fresh measurement, gaps unchanged at 137.
    //
    // 267 -> 268 / 5659 -> 5658 at cdd6/close-b1 (2026-09-28):
    // unknown/kokofa-47-deni140 now errors ("JSON already exists", the state
    // engine refuses a duplicate json id like class does, cdd6-T1c,
    // CommandCreateJson.java:141-142); jarRendered is false (the jar's own
    // crash page), so it stays outside SLI 2. Re-pinned `weErrored: true`,
    // engine class, from a fresh measurement.
    // 268 -> 264 at add2/close-b1p: the 4 `end merge` rows render.
    // 264 -> 230 at add2/close-b2: the 34 remaining activity parser-gap rows render.
    // 230 -> 242 at add4/T0b: of the 79 new activity captures, 8 known-gap
    // refusals + 4 of the 5 jar-error pages error here too (tajiri-57-sepu092's
    // jar errors, we render -- refusal cohort jar-error).
    // 242 -> 241 at add4/merge-T3e-2: fukika-81-gite897 renders (stale pin retired).
    // 241 -> 237 at add4/merge-T3k: the 4 add4-T0b activity parser gaps render.
    // 234 -> 232 / 6390 -> 6392 at isw/close: sequence licole-34-vejo527 (`+ XXX`) and loteba-26-konu854 (`& return`) render after the batch-2 sequence ports; re-pinned from a fresh measurement by scripts/repin-sequence-baselines.ts.
    // 232 -> 238 at wep/close-b4: six wbs rows the jar errors on now error here
    // too (the wbs plugin registers, wep T4a): WBS-monoline-def-0-3 ("Bad tree
    // structure"), WBS-multiline-def-1-{14,15,21} ("Syntax Error?"), and the
    // head-window known-gaps tojixi-05-lusu056 / zecavo-98-kini554. Re-pinned
    // `weErrored: true` from a fresh measurement (repin-wbs-routing.mts).
    // 238 -> 225 at ufp/close-b2: the utility plugins register (ufp T2a), so
    // 14 of the 17 `dot-cache/unknown` utility rows render; lazama-75 and
    // gazale-13 (sudoku, out by D13, MIT edition) and kavama-92 (dedication,
    // no asset store in this gate) still error, and kavama's svg-utility
    // golden twin errors with it. Derivation: 238 - 14 + 1 = 225.
    // 225 -> 219 at sdd2/close-b1: sequence dolice-60, jiliba-03, junide-55,
    // nidozi-08, tegasu-93, vubato-50 render (sdd2 T1a note URL group, T1b
    // CommandActivate2 / CommandUrl / CommandHideShowByGender).
    // 219 -> 216 at sdd2/close-b2: fojomu-60, nizuzi-32, zoturo-25 render (T2e).
    // 216 -> 214 at sdd2/close-b8: bomino-39 (`<style src=>`, T8c; known-gap)
    // and nuvoja-46 (missing `!includedef`, T8b; honest record) render.
    // 214 -> 217 at gep/close-b7 (2026-10-26): gantt turned on; its 3 known-gap rows (jar Welcome
    // page past the 4096-byte head, PSystemError.java:217-218) now count as erroring here.
    // 217 -> 446 at ogc/T5: +229 erroring = 173 known-gap rows (activity 127, sequence 1, timing 19,
    // unknown 26) + 56 of the 76 new jar-error rows where we error too. Derivation: 217 + 229 = 446.
    // 446 -> 441 at ddd/T1a (2026-11-04): 8 rows flip to agree, CommandCreateElementFull's full forms. Derivation: 446 - 5 = 441.
    // 441 -> 438 at ddd/T1c (2026-11-04): 3 rows flip to agree, ported commands. Derivation: 441 - 3 = 438.
    // 438 -> 440 at ddd/close-b3 (2026-11-04): +104 svg-description golden clones. Derivation: 438 + 2 = 440.
    // 440 -> 442 (2026-11-05): dulone-62 and losote-76 error as the jar does (#152).
    // 442 -> 441 at smc/T3a (2026-11-06): gigefo-15-cami497 no longer errors.
    // 441 -> 431 at aar/T1b (2026-11-06): 10 activity3 parser gaps (fuficu-36 ... zugoco-10) no longer error.
    // 431 -> 429 at aar/T6a (2026-11-06): dadelu-44, tusaxu-17 no longer error (stale ubt pins, flipped).
    // 429 -> 318 at laep/T3a (2026-11-07): 111 legacy `(*) -->` rows no longer error (ActivityDiagramFactory
    // registered at PSystemBuilder.java:137). Derivation: 429 - 111 = 318.
    // 318 -> 314 at laep/T3b-1 (2026-11-07): the 4 note-on-link rows no longer error. Derivation: 318 - 4 = 314.
    // 314 -> 312 at laep/T3b-2 (2026-11-07): the 2 swimlane rows no longer error. Derivation: 314 - 2 = 312.
    // 312 -> 316 at nwp/T4 (2026-11-10): the 4 nwdiag jar-error rows (jifoke-84, ligalo-62, torazi-09, zeceme-22)
    // now error as the jar does. Derivation: 312 + 4 = 316.
    // 316 -> 317 at eep/T5 (2026-11-10): ladifa-97-keme950 (a jar error page) now errors as the jar does.
    // Derivation: 316 + 1 = 317.
    // 317 -> 319 at rep/T3a (2026-11-10): bakuza-41-bulo451 and tajefa-31-pefi801 (jar error pages) now error as the
    // jar does. Derivation: 317 + 2 = 319.
    // 319 -> 167 at tep/T5 (2026-11-11): the 152 timing rows the jar draws now render. Derivation: 319 - 152 = 167.
    // 167 -> 161 at cmf/T4 (2026-11-11): the 5 help rows and firiru-71-viki803 render now. Derivation: 167 - 6 = 161.
    // 161 -> 159 at lsp/T3 (2026-11-12): folutu-01-xuzo995 and nujapi-78-mota753 render now (the listsprite factory,
    // PSystemBuilder.java:170). Derivation: 161 - 2 = 159.
    // 159 -> 153 at ftp/T3 (2026-11-12): the 2 Welcome and 4 ListFonts rows render now (PSystemWelcomeFactory
    // java:133, PSystemListFontsFactory java:148). Derivation: 159 - 6 = 153.
    // 153 -> 152 at sogr/T2a (2026-11-13): teoz-ng-001-11 stops erroring here (known-gap -> ok). Derivation: 153 - 1 = 152.
    // 152 -> 160 at dogr/T1b (2026-11-14): +8 svg-dot weErrored golden clone(s) (the 8 #109 @startdot jar error pages, 2026-10-10 rule, #141).
    // Derivation: 152 + 8 = 160.
    // 160 -> 176 at dei/T1a (2026-11-16): +16 dei-* rows (8 authored fixtures x 2 walks, #147) error here today.
    // Derivation: 160 + 16 = 176.
    // 176 -> 157 at dei/T4c (2026-11-16): the 16 dei-* rows and gacoxo-93-guti295, liripi-72-kefa167, rukitu-26-seme622 flip to ok (#147 ports
    // json, map, domain and requirement into description): none errors here now. Derivation: 176 - 16 - 3 = 157.
    // 157 -> 156 at vb/close-b1 (2026-11-16): c4/kipive-74-lele070 renders here now -- `%version()` prints
    // `0.2.0` (#155), a line the jar accepts too; its dev-build oracle (`$version$`) still errors (jar-error).
    // Re-pinned `weErrored: false`, engine class, from a fresh measurement. Derivation: 157 - 1 = 156.
    // 156 -> 160 at the a720bdd re-pin (2026-11-20): buveco-86-tibo673 (unclosed `!ifdef`, both walks) and
    // kicizi-84-lexu138 (the `charlie` easter egg is gone, dadad87bba3; both walks) error here, as the jar does.
    // Derivation: 156 + 2 + 2 = 160.
    // 160 -> 157 at the a720bdd timing port (2026-11-20): unknown/Timing-short-alias-7..9 render here (see pinnedJarErrors).
    // Derivation: 160 - 3 = 157.
    // 157 -> 158 at ssq/T4 (2026-11-28): unknown/zinano-86-zeke427 errors here as the jar does -- a border point at
    // the root is CommandCreateState's error (CommandCreateState.java:236-238); the jar's page is a Welcome-preamble
    // error page past the head window. Derivation: 157 + 1 = 158.
    // 158 -> 159 at cmde/T4 (2026-11-29): unknown/nekote-79-pori818 errors here as the jar does -- `rectangle sameid`
    // after `usecase sameid` is existsWithBadType3 (CommandCreateElementFull.java:320-321) now description creates
    // through core quarks; the jar's page is a Welcome-preamble error page past the head window. Derivation: 158 + 1 = 159.
    // 159 -> 161 at cmc/T4 (2026-12-03): unknown/fegafi-82-xiri255 ("Bad name", CommandCreateClass.java:203-205) and
    // unknown/revosa-68-goci965 ("Not a package: b", CucaDiagram.java:280-281) error here as the jar does, now class
    // creates through core quarks; both jar pages are Welcome-preamble error pages past the head window.
    // Derivation: 159 + 2 = 161.
    // 161 -> 165 at ppp/T22 (2026-12-09): usecase/zoriso-46-vata931 and unknown/zarelu-57-xika172 in both walks error
    // here as the jar does -- `!foo = $myjson.root` is run as Python (TLineType.java:266, PythonLine.java:187-198) and
    // fails with `invalid character '$' (column 7)` in the jar and in the ported interpreter. The jar's page is a
    // Welcome-preamble error page past the head window. Derivation: 161 + 2 + 2 = 165.
    // 165 -> 164 at the 1b659af4e re-pin (2026-12-14): cagego-53 renders.
    expect(pinnedErroring.length).toBe(164);
    // 5285 -> 5292 at class-divergence-drive-2/close-b1 (7 svg-class clones).
    // 5292 -> 5315 at class-divergence-drive-2/close-b2 (23 svg-class clones).
    // 5315 -> 5322 at class-divergence-drive-2/close-b3 (7 svg-class clones).
    // 5322 -> 5326 at class-divergence-drive-2/close-b4 (4 svg-class clones).
    // 5326 -> 5332 at class-divergence-drive-2/close-b5 (6 svg-class clones).
    // 5332 -> 5349 at class-divergence-drive-3/close-b1 (17 svg-class clones).
    // 5349 -> 5366 at class-divergence-drive-3/close-b2 (17 svg-class clones).
    // 5366 -> 5380 at class-divergence-drive-3/close-b3 (14 svg-class clones).
    // 5380 -> 5392 at class-divergence-drive-3/close-b4 (12 svg-class clones).
    // 5392 -> 5411 at class-divergence-drive-3/close-b5 (19 svg-class clones).
    // 5411 -> 5431 at class-divergence-drive-4/close-b2 (20 svg-class clones).
    // 5431 -> 5553 at cdd5/close-b1 (2 class + 120 unknown-tree svg-class clones).
    // 5553 -> 5607 at cdd5/close-b3 (54 unknown-tree svg-class clones).
    // 5607 -> 5637 at cdd5/close-b4 (30 unknown-tree svg-class clones).
    // 5637 -> 5657 at cdd5/close-b5 (18 clones + xuloxo, gikaju now render).
    // 5657 -> 5659 at cdd6/close-b0 (2 unknown-tree svg-class clones).
    // 5659 -> 5658 at cdd6/close-b1 (kokofa now errors, see above).
    // 5658 -> 5678 at cdd6/close-b2 (20 unknown-tree svg-class clones).
    // 5678 -> 5699 at cdd6/close-b3 (21 unknown-tree svg-class clones).
    // 5699 -> 5836 at the cdd6 <- main merge (137 svg-mindmap clones).
    // 5836 -> 5841 at cdd7/close-b1 (5 unknown-tree svg-class clones).
    // 5841 -> 5845 at cdd7/close-b2 (4 unknown-tree svg-class clones).
    // 5845 -> 5880 at add1/close-b1 (35 svg-activity clones).
    // 5880 -> 5884 at add1/close-b1b (4 svg-activity clones).
    // 5884 -> 5900 at add1/close-b2 (16 svg-activity clones).
    // 5900 -> 5912 at add1/close-b3 (12 svg-activity clones).
    // 5912 -> 5921 at add2/close-b1p (5 svg-activity clones + 4 `end merge`
    // dot-cache rows that now render).
    // 5921 -> 5933 at add2/close-b1 (12 svg-activity clones).
    // 5933 -> 5980 at add2/close-b2 (13 svg-activity clones + 34 rows that now render).
    // 5980 -> 6089 at add2/close-b3w1 (109 svg-activity clones).
    // 6089 -> 6107 at add2/close-b3 (18 svg-activity clones).
    // 6107 -> 6106 at add3/T0a (`tmp1` retired, D9).
    // 6106 -> 6119 at add3/close-b1 (13 svg-activity clones).
    // 6119 -> 6155 at add3/close-b2 (36 svg-activity clones).
    // 6155 -> 6166 at add3/close-b3w1 (11 svg-activity clones).
    // 6166 -> 6183 at add3/close-b3 (17 svg-activity clones).
    // 6183 -> 6250 at add4/T0b (66 newly captured corpus fixtures render on
    // both sides, plus jar-error page tajiri-57-sepu092, which we render).
    // 6250 -> 6261 at add4/close-b0 (11 svg-activity clones).
    // 6261 -> 6263 at add4/merge-T1a (2 svg-activity clones).
    // 6263 -> 6268 at add4/merge-T1c (5 svg-activity clones).
    // 6268 -> 6274 at add4/merge-T1b (6 svg-activity clones).
    // 6274 -> 6276 at add4/merge-T1g (2 svg-activity clones).
    // 6276 -> 6280 at add4/merge-T2c (4 svg-activity clones).
    // 6280 -> 6287 at add4/merge-T2a (7 svg-activity clones).
    // 6287 -> 6309 at add4/merge-T2d (22 svg-activity clones).
    // 6309 -> 6310 at add4/merge-T2e (1 svg-activity clones).
    // 6310 -> 6311 at add4/merge-T2d-2 (1 svg-activity clones).
    // 6311 -> 6316 at add4/merge-T2f (5 svg-activity clones).
    // 6316 -> 6327 at add4/merge-T2b (11 svg-activity clones).
    // 6327 -> 6328 at add4/merge-T2f-2 (1 svg-activity clones).
    // 6328 -> 6330 at add4/merge-T2g (2 svg-activity clones).
    // 6330 -> 6336 at add4/merge-T3a (6 svg-activity clones).
    // 6336 -> 6337 at add4/merge-T3d (1 svg-activity clones).
    // 6337 -> 6339 at add4/merge-T3a-2 (2 svg-activity clones).
    // 6339 -> 6341 at add4/merge-T3c (2 svg-activity clones).
    // 6341 -> 6342 at add4/merge-T3c-2 (1 svg-activity clones).
    // 6342 -> 6345 at add4/merge-T3d-3 (3 svg-activity clones).
    // 6345 -> 6348 at add4/merge-T3gates-2 (3 svg-activity clones).
    // 6348 -> 6349 at add4/merge-T3b (1 svg-activity clones).
    // 6349 -> 6350 at add4/merge-T3e-2 (fukika-81-gite897 retired to rendering).
    // 6350 -> 6351 at add4/merge-T3e-2 (1 svg-activity clones).
    // 6351 -> 6352 at add4/merge-T3f (1 svg-activity clones).
    // 6352 -> 6354 at add4/merge-T3g (2 svg-activity clones).
    // 6354 -> 6356 at add4/merge-T3h (2 svg-activity clones).
    // 6356 -> 6360 at add4/merge-T3k (4 activity parser gaps fixed).
    // 6360 -> 6363 at add4/merge-T3k (3 svg-activity clones).
    // 6363 -> 6364 at add4/fix-jucidi (1 svg-activity clones).
    // 6364 -> 6368 at lgm/close-b1e (4 svg-activity clones).
    // 6368 -> 6369 at lgm/close-b1e (1 svg-class clone).
    // 6392 -> 6393 at aepp/exit (1 svg-activity clone, tidoda-12-juxu745).
    // 6393 -> 6397 at cdd8/T0b (4 svg-class unknown-tree clones).
    // 6397 -> 6402 at cdd8/close-b1 (5 svg-class clones).
    // 6402 -> 6409 at cdd8/close-b3 (7 svg-class ELK clones).
    // 6409 -> 6459 at sep/close-b4 (47 svg-salt clones + 3 svg-class embed
    // clones: bixogo-47, roxosu-00, unknown-tree lubicu-73).
    // 6459 -> 6462 at sep/close-b5-wave1 (3 svg-salt clones: mejeki-64,
    // vuxibo-96, neguge-98).
    // 6462 -> 6624 at wep/close-b4 (+168 svg-wbs clones, -6 wbs dot-cache rows
    // that now error on both sides; see the erroring count above).
    // Derivation: 6462 + 168 - 6 = 6624.
    // 6624 -> 6632 at wep/close-b5-wave1 (+8 svg-wbs clones).
    // 6632 -> 6659 at ufp/close-b2 (+14 utility dot-cache rows now rendering,
    // +13 rendering svg-utility clones; kavama-92's clone errors, see above).
    // Derivation: 6632 + 14 + 13 = 6659.
    // 6659 -> 6660 at ufp/close-b3 (+1 rendering svg-utility clone,
    // xucoma-93-jeko861). Derivation: 6659 + 1 = 6660.
    // 6660 -> 6661 at the dot-engine 2.4.0 bump (+1 rendering svg-class clone,
    // nugecu-04-tona107). Derivation: 6660 + 1 = 6661.
    // 6661 -> 6698 at description-svek-wrappers T6 (b4): +37 rendering
    // svg-description golden clone rows. Derivation: 6661 + 37 = 6698.
    // 6698 -> 6699 at description-svek-wrappers T10 (b5): +1 (depabo-06-kato214).
    // 6699 -> 6962 at component-divergence-drive T11 (b5): +263 rendering
    // svg-description golden clone rows. Derivation: 6699 + 263 = 6962.
    // 6962 -> 6977 at description-url-wrappers T6 (b4): +15 rendering
    // svg-description golden clone rows. Derivation: 6962 + 15 = 6977.
    // 6977 -> 6978 at gtc T1: +1 rendering svg-description
    // golden clone row(s). Derivation: 6977 + 1 = 6978.
    // 6978 -> 6989 at gtc T2: +11 rendering svg-description
    // golden clone row(s). Derivation: 6978 + 11 = 6989.
    // 6989 -> 7024 at gtc S (state lane close): +35 rendering svg-state
    // golden clone row(s). Derivation: 6989 + 35 = 7024.
    // 7024 -> 7026 at gtc T2b: +2 rendering svg-description
    // golden clone row(s). Derivation: 7024 + 2 = 7026.
    // 7026 -> 7028 at gtc T3: +2 rendering svg-description
    // golden clone row(s). Derivation: 7026 + 2 = 7028.
    // 7028 -> 7034 at gtc T3b: +6 rendering svg-description
    // golden clone row(s). Derivation: 7028 + 6 = 7034.
    // 7034 -> 7040 at gtc T4: +6 rendering svg-description
    // golden clone row(s). Derivation: 7034 + 6 = 7040.
    // 7040 -> 7041 at gtc T5a: +1 rendering svg-description
    // golden clone row(s). Derivation: 7040 + 1 = 7041.
    // 7041 -> 7043 at gtc T5b: +2 rendering svg-description
    // golden clone row(s). Derivation: 7041 + 2 = 7043.
    // 7043 -> 7049 at gtc T6b: +6 rendering svg-description
    // golden clone row(s). Derivation: 7043 + 6 = 7049.
    // 7049 -> 7056 at gtc T6d: +7 rendering svg-description
    // golden clone row(s). Derivation: 7049 + 7 = 7056.
    // 7056 -> 7058 at gtc T6e: +2 rendering svg-description
    // golden clone row(s). Derivation: 7056 + 2 = 7058.
    // 7058 -> 7059 at gtc T6f: +1 rendering svg-description
    // golden clone row(s). Derivation: 7058 + 1 = 7059.
    // 7059 -> 7060 at gtc T6g: +1 rendering svg-description
    // golden clone row(s). Derivation: 7059 + 1 = 7060.
    // 7060 -> 7062 at gtc T6h: +2 rendering svg-description
    // golden clone row(s). Derivation: 7060 + 2 = 7062.
    // 7062 -> 7063 at gtc T6j: +1 rendering svg-description
    // golden clone row(s). Derivation: 7062 + 1 = 7063.
    // 7063 -> 7430 at sdd1 close-b2: +367 rendering svg-sequence
    // golden clone row(s). Derivation: 7063 + 367 = 7430.
    // 7430 -> 7482 at sdd1 close-b3: +52 rendering svg-sequence golden
    // clone row(s). Derivation: 7430 + 52 = 7482.
    // 7482 -> 7490 at sdd2/close-b1: 6 sequence known-gaps render (dolice-60,
    // jiliba-03, junide-55, nidozi-08, tegasu-93, vubato-50) + 2 golden clones.
    // 7490 -> 7582 at sdd2/close-b2: 3 link-anchor rows render + 89 golden clones.
    // 7582 -> 7759 at sdd2/close-b3: +177 golden clones.
    // 7759 -> 7872 at sdd2/close-b4: +113 svg-sequence golden clones.
    // 7872 -> 7981 at sdd2/close-b5: +109 svg-sequence golden clones.
    // 7981 -> 8034 at sdd2/close-b6: +53 svg-sequence golden clones.
    // 8034 -> 8101 at sdd2/close-b7: +67 svg-sequence golden clones.
    // 8101 -> 8107 at sdd2/close-b8: +4 svg-sequence golden clones and +2
    // rows that render (bomino-39, nuvoja-46; see the erroring derivation).
    // Derivation: 8107 + 214 = 8321.
    // 8107 -> 8108 at sdd2/close-exit: +1 svg-sequence golden clones.
    // 8108 -> 8116 at sdd3-prereqs: +8 svg-sequence golden clones.
    // 8116 -> 8132 at sdd3/close-b1: +16 svg-sequence golden clones.
    // 8132 -> 8157 at sdd3/close-b2: +25 svg-sequence golden clones.
    // 8157 -> 8177 at sdd3/close-b3 (2026-10-23): +20 svg-sequence golden clones.
    // 8177 -> 8207 at sdd3/close-b4 (2026-10-23): +30 svg-sequence golden clones.
    // 8207 -> 8208 at sdd3/close-b5 (2026-10-23): +1 svg-sequence golden clone (jexavi).
    // 8208 -> 8210 at sdd3/close-b6 (2026-10-23): +2 svg-sequence golden clones (tifube, fifasu).
    // 8210 -> 8211 at sdd3/close-b7 (2026-10-23): +1 svg-sequence golden clone (mefeke).
    // 8211 -> 8217 at sdd3/close-b8 (2026-10-24): +6 svg-sequence golden clones (the last open rows).
    // 8217 -> 8215 at gep/close-b7: 8432 rows - 217 erroring (gantt +3 known-gap, +1 activity clone).
    // 8215 -> 8466 at gep/close-b7 capture: 8683 rows - 217 erroring (+251 golden clones, all rendering).
    // 8466 -> 8467 at gep/close-b8: 8684 rows - 217 erroring.
    // 8467 -> 8468 at gdd/close-b1 (2026-10-27): 8685 rows - 217 erroring (xureco-57-lene839 clone renders).
    // 8468 -> 8469 at gdd/close-b2 (2026-10-28): 8686 rows - 217 erroring (xikovo-87-rosu902 clone renders).
    // 8469 -> 8477 at ddc/T0c (2026-10-28): 8694 rows - 217 erroring (+8 dot-cache/files rows, all render on both sides).
    // 8477 -> 8490 at ddc/close-b1 (2026-10-28): 8707 rows - 217 erroring (+13 golden clones, all render).
    // 8490 -> 8491 at ddc/close-b2 (2026-10-28): 8708 rows - 217 erroring (+1 svg-json clone).
    // 8491 -> 8492 at dss/close-b2 (2026-11-02): 8709 rows - 217 erroring (+1 svg-state clone).
    // 8518 -> 9305 at ogc/T5: 9751 rows - 446 erroring (+767 ok rows that render on both sides,
    // +20 jar-error rows we draw). Derivation: 8518 + 787 = 9305.
    // 9305 -> 9449 at ogc/T6: +144 svg-activity golden clones, all rendering. Derivation: 9895 - 446 = 9449.
    // 9449 -> 9460 at stdd/T0b (2026-11-04): +11 svg-state golden clones, all rendering. Derivation: 9906 - 446 = 9460.
    // 9460 -> 9519 at stdd/close-b1 (2026-11-04): +59 svg-state golden clones, all rendering. Derivation: 9965 - 446 = 9519.
    // 9519 -> 9534 at stdd/close-b2 (2026-11-04): +15 svg-state golden clones, all rendering. Derivation: 9980 - 446 = 9534.
    // 9534 -> 9580 at stdd/close-b3 (2026-11-04): +46 svg-state golden clones, all rendering. Derivation: 10026 - 446 = 9580.
    // 9580 -> 9596 at stdd/close-b4 (2026-11-04): +16 svg-state golden clones, all rendering. Derivation: 10042 - 446 = 9596.
    // 9596 -> 9603 at stdd/close-b5 (2026-11-04): +7 svg-state golden clones, all rendering. Derivation: 10049 - 446 = 9603.
    // 9603 -> 9632 at stdd/close-b6 (2026-11-04): +29 svg-state golden clones, all rendering.
    // 9632 -> 9633 (2026-11-04): +1, viroxo-69. Derivation: 10079 - 446 = 9633.
    // 9633 -> 9710 at ddd/T0b (2026-11-04): +77 svg-description golden clones.
    // 9710 -> 9715 at ddd/T1a (2026-11-04): 8 rows flip to agree, CommandCreateElementFull's full forms. Derivation: 9710 + 5 = 9715.
    // 9715 -> 9718 at ddd/T1c (2026-11-04): 3 rows flip to agree, ported commands. Derivation: 9715 + 3 = 9718.
    // 9718 -> 9734 at ddd/close-b1 (2026-11-04): +16 svg-description golden clones. Derivation: 9718 + 16 = 9734.
    // 9734 -> 9836 at ddd/close-b3 (2026-11-04): +104 svg-description golden clones. Derivation: 9734 + 102 = 9836.
    // 9836 -> 9887 at b4 (2026-11-04): ddd batch 4 close: flips and pins. Derivation: 9836 + 51 = 9887.
    // 9887 -> 9921 at b5 (2026-11-04): ddd batch 5 close: flips and pins. Derivation: 9887 + 34 = 9921.
    // 9921 -> 9928 at c4dd/T4b (2026-11-05): the same 7 golden clones, all rendering.
    // 9928 -> 9974 at odd/T4b (2026-11-05): the same 46 golden clones, all rendering.
    // 9974 -> 9975 (2026-11-05): +1 svg-description golden clone, zodela-36 (dot-engine 2.10.3, issue 36).
    // 9975 -> 9973 (2026-11-05): dulone-62 and losote-76 error as the jar does (#152). Derivation: 10415 - 442 = 9973.
    // 9973 -> 10002 at cep/T5 (2026-11-05): +29 svg-chart golden clones. Derivation: 9973 + 29 = 10002.
    // 10002 -> 10008 at pep/T4 (2026-11-05): +6 svg-packet golden clones. Derivation: 10002 + 6 = 10008.
    // 10008 -> 10012 at bep/T4 (2026-11-05): +4 svg-board golden clones. Derivation: 10008 + 4 = 10012.
    // 10012 -> 10017 at ubt/T1a (2026-11-06): +5 svg-activity golden clones. Derivation: 10012 + 5 = 10017.
    // 10017 -> 10023 at ubt/T1b (2026-11-06): +6 svg-activity golden clones. Derivation: 10017 + 6 = 10023.
    // 10023 -> 10129 at ubt/T3c (2026-11-06): +106 golden clones under unknown/ (49 svg-activity, 52 svg-sequence, 5 svg-state), all rendering. Derivation: 10023 + 106 = 10129.
    // 10129 -> 10131 at smc/T3a (2026-11-06): gigefo-15-cami497 flips to ok, plus its golden clone.
    // 10131 -> 10133 at smc/T4c (2026-11-06): +2 svg-activity golden clones (finadu-74-duvi890, titope-07-cixa052).
    // 10133 -> 10135 at smc/T4c (2026-11-06): +2 svg-activity golden clones (ronovu-01-voku005, vifiba-70-repa468).
    // 10135 -> 10151 at aar/T1b (2026-11-06): 10 activity rows flip to ok, +6 svg-activity golden clones. Derivation: 10135 + 16 = 10151.
    // 10151 -> 10182 at aar/T2a (2026-11-06): +31 svg-activity golden clones, all rendering.
    // 10182 -> 10193 at aar/T2b (2026-11-06): +11 svg-activity golden clones, all rendering.
    // 10193 -> 10198 at aar/T3a (2026-11-06): +5 svg-activity golden clones, all rendering.
    // 10198 -> 10207 at aar/T3b (2026-11-06): +9 svg-activity golden clones, all rendering.
    // 10207 -> 10211 at aar/T4a (2026-11-06): +4 svg-activity golden clones, all rendering.
    // 10211 -> 10215 at aar/T4b (2026-11-06): +4 svg-activity golden clones, all rendering.
    // 10215 -> 10216 at aar/T4c (2026-11-06): +1 svg-activity golden clone, rendering.
    // 10216 -> 10219 at aar/T6a (2026-11-06): +3 svg-activity golden clones, all rendering.
    // 10219 -> 10223 at aar/T6a (2026-11-06): +2 svg-activity golden clones, and dadelu-44/tusaxu-17 flip to ok.
    // 10223 -> 10229 at aar/T6a (2026-11-06): +6 svg-activity golden clones, all rendering.
    // 10229 -> 10238 at aar/T6a (2026-11-06): +9 svg-activity golden clones (8 activity, 1 unknown tree), all rendering.
    // 10238 -> 10239 at aar/T6a (2026-11-06): +1 svg-activity golden clone (bofaxe-86), rendering.
    // 10239 -> 10255 at aar/T6a (2026-11-06): +16 svg-activity golden clones, all rendering.
    // 10255 -> 10256 at aar/T6a (2026-11-06): +1 svg-activity golden clone (denono-78), rendering.
    // 10256 -> 10268 at aar/T6a (2026-11-06): +12 svg-activity golden clones, all rendering.
    // 10268 -> 10278 at aar/T6a (2026-11-06): +10 svg-activity golden clones, all rendering.
    // 10278 -> 10284 at aar/T6a (2026-11-06): +6 svg-activity golden clones, all rendering.
    // 10284 -> 10285 at aar/T6a (2026-11-06): +1 svg-activity golden clone (dovoda-34, conformant since b0, pinnable once the ratchet renders with the survey's asset store), rendering.
    // 10285 -> 10294 at aar/T6a (2026-11-06): +9 svg-activity golden clones, all rendering.
    // 10294 -> 10405 at laep/T3a (2026-11-07): the same 111 legacy rows render. Derivation: 10294 + 111 = 10405.
    // 10405 -> 10409 at laep/T3b-1 (2026-11-07): the same 4 rows render. Derivation: 10405 + 4 = 10409.
    // 10409 -> 10411 at laep/T3b-2 (2026-11-07): the same 2 rows render. Derivation: 10409 + 2 = 10411.
    // 10411 -> 10535 at laep/T4 (2026-11-09): +124 svg-activity-legacy golden clones, all rendering. Derivation: 10411 + 124 = 10535.
    // 10535 -> 10595 at nwp/T4 (2026-11-10): +64 svg-nwdiag golden clones, all rendering; the 4 nwdiag rows whose
    // golden is a jar error page now error here too. Derivation: 10535 + 64 - 4 = 10595.
    // 10595 -> 10637 at eep/T5 (2026-11-10): +43 svg-ebnf golden clones, all rendering; ladifa-97-keme950, whose
    // golden is a jar error page, now errors here too. Derivation: 10595 + 43 - 1 = 10637.
    // 10637 -> 10635 at rep/T3a (2026-11-10): bakuza-41-bulo451 and tajefa-31-pefi801 (jar ErrorUml pages past the
    // head window) now error here too, pinned known-gap. Derivation: 10637 - 2 = 10635.
    // 10635 -> 10679 at rep/T4 (2026-11-10): +44 svg-regex golden clones, all rendering. Derivation: 10635 + 44 = 10679.
    // 10679 -> 10983 at tep/T5 (2026-11-11): the 152 timing rows render now, plus +152 svg-timing golden clones, all
    // rendering. Derivation: 10679 + 152 + 152 = 10983.
    // 10983 -> 11001 at wrp/T4 (2026-11-11): +18 svg-wire golden clones.
    // 11001 -> 11024 at cmf/T4 (2026-11-11): the 6 known-gap rows above render now, +17 svg-factories golden clones.
    // Derivation: 11001 + 6 + 17 = 11024.
    // 11024 -> 11031 at bpe/T4 (2026-11-11): +7 svg-bpm golden clones; the 7 dot-cache bpm rows already rendered
    // (engine none -> bpm, still ok). Derivation: 11024 + 7 = 11031.
    // 11031 -> 11035 at gip/T4 (2026-11-11): +4 svg-git golden clones; the 4 dot-cache git rows already rendered
    // (engine none -> git, still ok). Derivation: 11031 + 4 = 11035.
    // 11035 -> 11036 at flp/T4 (2026-11-12): +1 svg-flow golden clone; the dot-cache bemixo row already rendered
    // (engine none -> flow, still ok). Derivation: 11035 + 1 = 11036.
    // 11036 -> 11040 at lsp/T3 (2026-11-12): the 2 listsprite rows flip known-gap -> ok, +2 svg-factories golden
    // clones. Derivation: 11036 + 2 + 2 = 11040.
    // 11040 -> 11048 at ftp/T3 (2026-11-12): the 6 Welcome/ListFonts rows flip known-gap -> ok, +2 svg-factories
    // golden clones. Derivation: 11040 + 6 + 2 = 11048.
    // 11048 -> 11134 at sogr/T1 (2026-11-13): +86 svg-sequence golden clones, all ok. 11048 + 86 = 11134.
    // 11134 -> 11154 at sogr/T2a (2026-11-13): teoz-ng-001-11 flips known-gap -> ok, +9 authored sogr-partition-*
    // dot-cache rows render, +10 svg-sequence golden clones. Derivation: 11134 + 1 + 9 + 10 = 11154.
    // 11154 -> 11156 at sogr/T2b (2026-11-13): +2 svg-sequence golden clones, both rendering.
    // Derivation: 11154 + 2 = 11156.
    // 11156 -> 11157 at sogr/T2c (2026-11-13): +1 svg-sequence golden clone, rendering.
    // Derivation: 11156 + 1 = 11157.
    // 11157 -> 11158 at sogr/T2d (2026-11-13): +1 svg-sequence golden clone, rendering.
    // 11158 -> 11163 at sogr/T3a (2026-11-13): +3 svg-sequence golden clones and +2 authored dot-cache rows, all rendering.
    // Derivation: 11158 + 3 + 2 = 11163.
    // 11163 -> 11164 at sogr/T3b (2026-11-13): +1 svg-sequence golden clone, rendering.
    // Derivation: 11163 + 1 = 11164.
    // 11164 -> 11165 at sogr/T3c (2026-11-13): +1 svg-sequence golden clone, rendering.
    // Derivation: 11164 + 1 = 11165.
    // 11165 -> 11275 at cogr/T1 (2026-11-14): +110 svg-class golden clones (the cogr-T1 rows), rendering.
    // Derivation: 11165 + 110 = 11275.
    // 11275 -> 11276 at cogr/T1b (2026-11-14): +1 svg-class golden clone (fosufo-93-kozi113).
    // Derivation: 11275 + 1 = 11276.
    // 11276 -> 11278 at cogr/T2a (2026-11-14): +2 svg-class golden clone(s) (mipuzo-23-saji028, tufuru-60-laxo740).
    // Derivation: 11276 + 2 = 11278.
    // 11278 -> 11283 at cogr/T2b (2026-11-14): +5 svg-class golden clone(s) (puboje-01-suna474, secomu-36-pabe790, cokute-29-gezu131, vacuso-72-faro236, mikepu-83-jono930).
    // Derivation: 11278 + 5 = 11283.
    // 11283 -> 11286 at cogr/T2c (2026-11-14): +3 svg-class golden clone(s) (beragu-30-zate466, zitene-13-xeda918, tegipa-83-bilu912).
    // Derivation: 11283 + 3 = 11286.
    // 11286 -> 11288 at cogr/T2d (2026-11-14): +2 svg-class golden clone(s) (bejuve-37-furu333, robuji-68-rise413).
    // Derivation: 11286 + 2 = 11288.
    // 11288 -> 11289 at cogr/T2e (2026-11-14): +1 svg-class golden clone(s) (bofebi-14-gano257).
    // Derivation: 11288 + 1 = 11289.
    // 11289 -> 11291 at cogr/T3a (2026-11-14): +2 svg-class golden clone(s) (kofogo-67-jiju461, zemeco-27-kaje686).
    // Derivation: 11289 + 2 = 11291.
    // 11291 -> 11292 at cogr/T3b (2026-11-14): +1 svg-class golden clone (kibinu-30-pese048).
    // Derivation: 11291 + 1 = 11292.
    // 11292 -> 11295 at cogr/T3c (2026-11-14): +3 svg-class golden clones (gemufi-65-riba175, vapasu-07-fajo818, botome-06-bera894).
    // Derivation: 11292 + 3 = 11295.
    // 11295 -> 11297 at cogr/T3d (2026-11-14): +2 svg-class golden clone(s) (volode-59-safa575, lolovi-23-loji748).
    // Derivation: 11295 + 2 = 11297.
    // 11297 -> 11298 at cogr/T3e (2026-11-14): +1 svg-class golden clone(s) (xupuzi-80-deri689).
    // Derivation: 11297 + 1 = 11298.
    // 11298 -> 11299 at cogr/T3f (2026-11-14): +1 svg-class golden clone(s) (style-stereotype-on-arrow-6).
    // Derivation: 11298 + 1 = 11299.
    // 11299 -> 11301 at cogr/T4a (2026-11-14): +2 svg-class golden clone(s) (bupabi-53-xedu278, nexeno-07-pike819).
    // Derivation: 11299 + 2 = 11301.
    // 11301 -> 11302 at cogr/T4b (2026-11-14): +1 svg-class golden clone(s) (gimumo-81-fuce233).
    // Derivation: 11301 + 1 = 11302.
    // 11302 -> 11303 at cogr/T4c (2026-11-14): +1 svg-class golden clone(s) (gazizi-80-fula677).
    // Derivation: 11302 + 1 = 11303.
    // 11303 -> 11304 at cogr/T4d (2026-11-14): +1 svg-class golden clone(s) (gecaxa-13-jedi612).
    // Derivation: 11303 + 1 = 11304.
    // 11304 -> 11306 at cogr/T4e (2026-11-14): +2 svg-class golden clone(s) (juxugu-89-beki062, mocatu-19-jivi646).
    // Derivation: 11304 + 2 = 11306.
    // 11306 -> 11307 at cogr/T4f (2026-11-14): +1 svg-class golden clone(s) (moxeku-98-gufi234).
    // Derivation: 11306 + 1 = 11307.
    // 11307 -> 11310 at cogr/T4g (2026-11-14): +3 svg-class golden clone(s) (gelefo-99-vexu215, sokivo-58-tijo947, tezefu-05-xuvi984).
    // Derivation: 11307 + 3 = 11310.
    // 11310 -> 11311 at cogr/T4h2 (2026-11-14): +1 svg-class golden clone(s) (sivoso-11-xabi195).
    // Derivation: 11310 + 1 = 11311.
    // 11311 -> 11312 at cogr/T4f2 (2026-11-14): +1 svg-class golden clone(s) (dobefe-98-moji323).
    // Derivation: 11311 + 1 = 11312.
    // 11312 -> 11313 at cogr/T4f3 (2026-11-14): +1 svg-class golden clone(s) (potatu-55-pave291).
    // Derivation: 11312 + 1 = 11313.
    // 11313 -> 11360 at dogr/T1 (2026-11-14): +47 svg-dot golden clone(s) (the 47 zero-diff #109 @startdot rows, #141).
    // Derivation: 11313 + 47 = 11360.
    // 11360 -> 11367 at hyogr/T1 (2026-11-15): +7 svg-hcl golden clone(s) (the 7 zero-diff #109 @starthcl rows, #142).
    // Derivation: 11360 + 7 = 11367.
    // 11367 -> 11368 at ele/T1c (2026-11-15): +1 svg-state golden clone(s) (xetase-70-zaza808, #144).
    // Derivation: 11367 + 1 = 11368.
    // 11368 -> 11389 at dei/T4c (2026-11-16): the 16 dei-* rows and the 3 #147 unknown rows render here now, plus the
    // 2 dei-requirement-lone rows. Derivation: 11368 + 16 + 3 + 2 = 11389.
    // 11389 -> 11391 at dei/T5 (2026-11-16): +2 rows for dei-domain-group-link (both walks). Derivation: 11389 + 2 = 11391.
    // 11391 -> 11394 at dei/T5 (2026-11-16): +3 svg-description golden clones (gacoxo-93-guti295, liripi-72-kefa167, rukitu-26-seme622, pinned
    // by #147). Derivation: 11391 + 3 = 11394.
    // 11394 -> 11395 at vb/close-b1 (2026-11-16): c4/kipive-74-lele070 renders (#155, see pinnedErroring).
    // Derivation: 11394 + 1 = 11395.
    // 11395 -> 11400 at pbs/close-b2 (2026-11-17): +5 svg-factories golden clones (cunotu-47-bute165, marese-34-xaro137, pecafo-64-rili177, vocalo-20-dixu237,
    // xanuke-94-tope429, pinned by png-bounder-seam, #170). Derivation: 11395 + 5 = 11400.
    // 11400 -> 11396 at the a720bdd re-pin (2026-11-20): the 4 rows of pinnedErroring's derivation.
    // Derivation: 11400 - 4 = 11396.
    // 11396 -> 11399 at the a720bdd timing port (2026-11-20): unknown/Timing-short-alias-7..9 (see pinnedErroring).
    // Derivation: 11396 + 3 = 11399.
    // 11399 -> 11401 at edp/T1a (2026-11-21): +2 svg-class golden clone(s) (nacave-78-dijo807, subdiagram-theme-1, #185).
    // Derivation: 11399 + 2 = 11401.
    // 11401 -> 11403 at dhk/T1 (2026-11-21): +2 svg-dot golden clone(s) (quoted-labels, skinparam-font-color, the #186 accepted host-font rows).
    // Derivation: 11401 + 2 = 11403.
    // 11403 -> 11402 at ssq/T4 (2026-11-28): unknown/zinano-86-zeke427 errors here (see pinnedErroring).
    // Derivation: 11403 - 1 = 11402.
    // 11402 -> 11401 at cmde/T4 (2026-11-29): unknown/nekote-79-pori818 errors here (see pinnedErroring).
    // Derivation: 11402 - 1 = 11401.
    // 11401 -> 11399 at cmc/T4 (2026-12-03): unknown/fegafi-82-xiri255 and unknown/revosa-68-goci965 error here
    // (see pinnedErroring). Derivation: 11401 - 2 = 11399.
    // 11399 -> 11395 at ppp/T22 (2026-12-09): the 4 zoriso-46 / zarelu-57 rows (see pinnedErroring).
    // Derivation: 11399 - 4 = 11395.
    // 11395 -> 11397 at ppp/T25 (2026-12-09): +2 svg-sequence golden clones (femixi-54-maja138, sarico-38-foxo520), both
    // rendering. Derivation: 11395 + 2 = 11397.
    // 11397 -> 11399 at the 1b659af4e re-pin (2026-12-14): cagego-53 renders, and the svg-description golden of
    // fepuvo-06 is new. Derivation: 11397 + 1 + 1 = 11399.
    expect(pinnedRendering.length).toBe(11399);
  });

  it('every known-gap pin names the unported Command that explains it', () => {
    // T0 asserted NOTHING was pinned known-gap, because at that commit no
    // engine could refuse anything. That is no longer the world. What must
    // hold now is D7's actual bar: a known-gap excuses a refusal ONLY when a
    // specific missing Command is named, so the excuse cannot become a
    // dumping ground.
    const gaps = manifest.fixtures.filter((f) => f.status === 'known-gap');
    // 10 at T13 (the exo-arrow family alone), then 163 once batch 4's whole
    // sequence residual was censused: every one carries the refusing LINE and
    // the upstream Command that explains it, which is what keeps a growing
    // count from becoming the dumping ground D7 warns about. The number is
    // pinned exactly so growth stays deliberate.
    //
    // 163 -> 98 at `sequence-command-coverage` batch 3. That net figure hides
    // two opposite movements, and both are real:
    //
    //  - 86 of the original 163 closed outright.
    //  - 21 fixtures BECAME known-gap that were not one before. They were
    //    misrouted to another engine which rendered them without erroring, so
    //    `weErrored` was legitimately false. Batch 3 fixed their routing, so
    //    they now reach the sequence engine and honestly refuse on a command
    //    it does not yet port. That is an improvement -- a wrong diagram
    //    silently produced is worse than an honest refusal -- but it is only
    //    visible as a known-gap once the routing is right.
    //
    // `nuvoja-46-dezu541` deliberately stayed OUT of this set: its defect was
    // a missing `!includedef` file, not an unported Command. It renders since
    // sdd2 T8b, so SLI 2 now reports no non-gapped defect at all.
    //
    // 98 -> 16 at batch 4 (the exogenous arrow family), then 16 -> 9 at T19.
    // The last step closed NOTHING: seven of those sixteen were mis-measured
    // (see the derivation above), and re-measuring them through `renderSync`
    // found they render -- as STATE or CLASS, which is a routing defect the
    // sibling gate still pins, not a refusal. Every one of the surviving nine
    // was re-probed at HEAD and carries a reason true at HEAD; seven of the
    // sixteen named a line this port now parses.
    //
    // 9 -> 133 at the parity-dashboard-refresh follow-on (2026-09-20): the
    // 124 known-gap pins described in the derivation above. Not a dumping
    // ground: 119 share one named mechanism (no timing engine), and the
    // other five each name theirs.
    //
    // 133 -> 138 at unknown-bucket-routing-repair/T9 (2026-09-20): the five
    // sources STATE had been drawing as empty diagrams (see the manifest
    // derivation above).
    // 138 -> 137 at unknown-bucket-routing-repair/T11: recani retired.
    // 137 -> 198 at unknown-bucket-routing-repair/T14: 61 unknown gaps.
    // 198 -> 197 at cdd5-T0e (2026-09-27): `unknown/zodude-13-tito074`'s gap
    // excused a MEASUREMENT artifact -- its golden was captured in a minute
    // where PSystemError.java:218-228 adds a time-based donation banner,
    // pushing the error signature past HEAD_BYTES. Recaptured in a plain
    // minute it reads jarRendered: false, so it is no defect to excuse.
    // 197 -> 196 at cdd5/close-b5: unknown/xuloxo-85-vibu502's Tim gap is
    // fixed (cdd5-T5d); it renders, so there is no refusal left to excuse.
    // 196 -> 204 at add4/T0b: 8 newly captured activity fixtures -- 4 parser
    // gaps (each names its missing Command) and 4 jar ErrorUml pages past
    // the head window (Welcome preamble, PSystemError.java:217-218).
    // 204 -> 200 at add4/merge-T3k: the 4 add4-T0b activity parser-gap
    // known-gaps are fixed (CommandPage, CommandLink3, CommandFootboxIgnored,
    // CommandHideShowByGender ported) and re-pinned ok.
    // 200 -> 198 at isw/close: licole-34 and loteba-26 known-gap -> ok.
    // 198 -> 200 at wep/close-b4: wbs/tojixi-05-lusu056 and zecavo-98-kini554
    // are jar ErrorUml pages past the head window (Welcome preamble,
    // PSystemError.java:217-218; stock record "WBS diagram only accepts one
    // root first declared."), which the port now refuses with the same string.
    // 200 -> 187 at ufp/close-b2: 14 utility known-gaps -> ok; kavama-92 stays
    // known-gap (asset-store seam) and its svg-utility twin is cloned known-gap.
    // Derivation: 200 - 14 + 1 = 187.
    // 187 -> 181 at sdd2/close-b1: the same six sequence known-gaps -> ok.
    // 181 -> 178 at sdd2/close-b2: fojomu-60, nizuzi-32, zoturo-25 render
    // (sdd2 T2e, CommandLinkAnchor).
    // 178 -> 177 at sdd2/close-b8: bomino-39's `<style src=>` gap is fixed (T8c).
    // 177 -> 179 at gep/close-b7: two more gantt known-gap rows (nakude-77, papava-92).
    // 179 -> 352 at ogc/T5: +173 known-gap rows, each citing the upstream command that accepts its
    // first refused line (ogc-T4a: 113 legacy activity + 19 timing; T4b: 14 activity3/legacy + 1
    // sequence; T4c: 8 DESCRIPTION + 18 head-window error pages). Derivation: 179 + 173 = 352.
    // 352 -> 347 at ddd/T1a (2026-11-04): 8 rows flip to agree, CommandCreateElementFull's full forms. Derivation: 352 - 5 = 347.
    // 347 -> 344 at ddd/T1c (2026-11-04): 3 rows flip to agree, ported commands. Derivation: 347 - 3 = 344.
    // 344 -> 346 at ddd/close-b3 (2026-11-04): +104 svg-description golden clones. Derivation: 344 + 2 = 346.
    // 346 -> 345 at smc/T3a (2026-11-06): gigefo-15-cami497 flips to ok (stale since ubt fixed its while-stereotype refusal).
    // 345 -> 335 at aar/T1b (2026-11-06): 10 activity3 parser gaps flip to ok.
    // 335 -> 333 at aar/T6a (2026-11-06): dadelu-44, tusaxu-17 flip to ok.
    // 333 -> 222 at laep/T3a (2026-11-07): 111 legacy rows flip to ok.
    // 222 -> 218 at laep/T3b-1 (2026-11-07): 4 note-on-link rows flip to ok.
    // 218 -> 216 at laep/T3b-2 (2026-11-07): 2 swimlane rows flip to ok.
    // 216 -> 218 at rep/T3a (2026-11-10): bakuza-41-bulo451, tajefa-31-pefi801 -- jar ErrorUml pages past the head
    // window, which the regex factory refuses with the jar's string (the wbs tojixi/zecavo precedent).
    // 218 -> 66 at tep/T5 (2026-11-11): the 152 timing rows flip known-gap -> ok. Derivation: 218 - 152 = 66.
    // 66 -> 60 at cmf/T4 (2026-11-11): the 5 help rows and the @startdef row (firiru-71-viki803) flip known-gap -> ok.
    // Derivation: 66 - 6 = 60.
    // 60 -> 58 at lsp/T3 (2026-11-12): folutu-01-xuzo995 and nujapi-78-mota753 flip known-gap -> ok.
    // 58 -> 52 at ftp/T3 (2026-11-12): the 2 Welcome and 4 ListFonts rows flip known-gap -> ok.
    // 52 -> 51 at sogr/T2a (2026-11-13): teoz-ng-001-11 flips known-gap -> ok (`partition`, CommandGrouping.java:67).
    // 51 -> 67 at dei/T1a (2026-11-16): +16 dei-* rows (8 fixtures x 2 walks) pinned known-gap, each citing the
    // DescriptionDiagramFactory.java:129-137 command description lacks until #147 ports it. Derivation: 51 + 16 = 67.
    // 67 -> 48 at dei/T4c (2026-11-16): the 16 dei-* rows and gacoxo-93-guti295, liripi-72-kefa167, rukitu-26-seme622 flip to ok (#147 ports
    // json, map, domain and requirement into description). Derivation: 67 - 16 - 3 = 48.
    // 48 -> 50 at the a720bdd re-pin (2026-11-20): kicizi-84-lexu138 in both walks, a jar error page whose
    // signature sits past the head window (PSystemError.java:261-262). Derivation: 48 + 2 = 50.
    // 50 -> 51 at ssq/T4 (2026-11-28): unknown/zinano-86-zeke427, a jar error page past the head window that we now
    // refuse too (CommandCreateState.java:236-238), the xozabi-32-tagi234 precedent. Derivation: 50 + 1 = 51.
    // 51 -> 52 at cmde/T4 (2026-11-29): unknown/nekote-79-pori818, a jar error page past the head window that we now
    // refuse too (CommandCreateElementFull.java:320-321), the zinano-86-zeke427 precedent. Derivation: 51 + 1 = 52.
    // 52 -> 54 at cmc/T4 (2026-12-03): unknown/fegafi-82-xiri255 and unknown/revosa-68-goci965, jar error pages past
    // the head window that class now refuses too, the nekote-79-pori818 precedent. Derivation: 52 + 2 = 54.
    // 54 -> 58 at ppp/T22 (2026-12-09): usecase/zoriso-46-vata931 and unknown/zarelu-57-xika172 in both walks, jar error
    // pages past the head window that we now refuse too (PythonLine.java:187-198), the nekote-79-pori818 precedent.
    // Derivation: 54 + 4 = 58.
    expect(gaps.length).toBe(58);
    for (const g of gaps) {
      // The bar is a specific upstream ORIGIN, cited as `File.java:line`.
      //
      // This asserted `/Command\w+/`, which was too narrow twice over.
      // Upstream names commands both ways — `CommandArrow`, and the
      // factory-built `FactorySequenceNoteCommand` where `Command` is the
      // suffix — and some refusals are not command gaps at all:
      // `EmbeddedDiagram`'s `{{`/`}}`, `ReadLineWithYamlHeader`'s `---`
      // block, and the `%newline()` builtin are PREPROCESSOR and
      // embedded-diagram mechanisms. Demanding the citation instead of the
      // word keeps D7's real bar (a named, locatable mechanism) while
      // admitting the gaps that are honestly not Commands.
      expect(g.reason ?? '', `${keyOf(g)} must cite its upstream origin`).toMatch(/\w+\.java:\d+/);
      expect(g.weErrored, `${keyOf(g)} is pinned known-gap but not erroring`).toBe(true);
    }
  });

  it('no non-gapped defect remains, in or outside the activity queue', () => {
    // Deliberately NOT flattened into a list of 83. `activity-oracle-harness`
    // T0b (D11) added 82 activity fixtures that error here on a source the
    // jar rendered -- that mission's D8 declares them a tracked queue for a
    // LATER mission and captures them rather than fixing them. Asserting the
    // flat 83 would let a future non-activity regression hide inside a number
    // that is expected to be large. Splitting keeps the original invariant
    // exactly as strong as it was: outside activity, nuvoja is still the only
    // one.
    // ['nuvoja'] -> [] at sdd2/close-b8: nuvoja-46 renders (T8b).
    const defects = manifest.fixtures.filter((f) => f.weErrored && f.jarRendered && f.status === 'ok');
    expect(defects.filter((f) => f.type !== 'activity').map(keyOf)).toEqual([]);
    // The activity queue's size is pinned so it can only shrink deliberately.
    // 82 -> 39 at unknown-bucket-routing-repair/T10 (2026-09-20): 43 of the
    // queue render now that their activity3 constructs parse (see the
    // manifest derivation above).
    // 39 -> 35 at add2/close-b1p (2026-10-02): the 4 `end merge` rows render
    // (CommandForkEnd3.java:57-81, ParallelBuilderMerge.java).
    // 35 -> 1 at add2/close-b2: the 34 remaining parser-gap rows render (T2e/T2g).
    // 1 -> 0 at add4/merge-T3e-2 (2026-10-07): the last, dot-cache
    // activity/fukika-81-gite897, has rendered since add1 b3 (journal row 52);
    // its stale `weErrored: true` pin is retired from a fresh measurement.
    expect(defects.filter((f) => f.type === 'activity')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Branch discrimination. In-memory only: fabricated fixtures and fabricated
// live readings, never a baseline edit. A branch nobody has seen fire is not
// a gate.
// ---------------------------------------------------------------------------

const SAMPLE: BaselineFixture = {
  tree: 'dot-cache',
  type: 'sequence',
  slug: 'branch-probe',
  jarRendered: true,
  weErrored: false,
  engine: 'sequence',
  status: 'ok',
  measuredAt: '2026-08-24',
  measuredAgainstCommit: '1aec6731',
};

const RENDERS: LiveRefusal = {
  jarRendered: true,
  weErrored: false,
  engine: 'sequence',
  invalidColours: [],
  negativeZeros: [],
};
const REFUSES: LiveRefusal = {
  jarRendered: true,
  weErrored: true,
  engine: 'class',
  invalidColours: [],
  negativeZeros: [],
};

describe('refusal coverage — branch discrimination', () => {
  it('a fixture that still renders passes', () => {
    expect(checkNoNewRefusal(SAMPLE, RENDERS).ok).toBe(true);
  });

  it('a newly-erroring fixture fails, naming the slug and the refusing engine', () => {
    const { ok, message } = checkNoNewRefusal(SAMPLE, REFUSES);
    expect(ok).toBe(false);
    expect(message).toContain('branch-probe');
    expect(message).toContain('NEWLY REFUSED');
    expect(message).toContain('class');
  });

  it('a newly-erroring fixture whose JAR also errors is not a defect', () => {
    expect(checkNoNewRefusal(SAMPLE, { ...REFUSES, jarRendered: false }).ok).toBe(true);
    expect(isDefect({ ...REFUSES, jarRendered: false }, 'ok')).toBe(false);
  });

  it('a known-gap pin excuses a refusal from the defect count', () => {
    expect(isDefect(REFUSES, 'known-gap')).toBe(false);
    expect(checkNoNewRefusal({ ...SAMPLE, status: 'known-gap' }, REFUSES).ok).toBe(true);
  });

  it('a pinned fixture missing from the live walk fails rather than passing vacuously', () => {
    const { ok, message } = checkNoNewRefusal(SAMPLE, undefined);
    expect(ok).toBe(false);
    expect(message).toContain('ABSENT');
  });

  it('a fall to rendering is reported [FIXED] and never fails', () => {
    const pinned: BaselineFixture = { ...SAMPLE, weErrored: true, engine: 'class' };
    const note = progressNote(pinned, RENDERS);
    expect(note).toContain('[FIXED]');
    expect(note).toContain('STALE');
    expect(checkNoNewRefusal(pinned, RENDERS).ok).toBe(true);
  });

  it('joining the jar in erroring is [MATCHED], not a regression', () => {
    const note = progressNote(SAMPLE, { ...REFUSES, jarRendered: false });
    expect(note).toContain('[MATCHED]');
  });

  it('a refusal that moves to a different engine is [CHANGED]', () => {
    const pinned: BaselineFixture = { ...SAMPLE, weErrored: true, engine: 'sequence' };
    const note = progressNote(pinned, REFUSES);
    expect(note).toContain('[CHANGED]');
    expect(note).not.toContain('[FIXED]');
  });

  it('a fixture that has not moved is reported as neither', () => {
    const pinned: BaselineFixture = { ...SAMPLE, weErrored: true, engine: 'class' };
    expect(progressNote(pinned, REFUSES)).toBeUndefined();
  });

  it('the engine table counts each refusing engine, ordered by size', () => {
    const table = engineTable([{ ...REFUSES }, { ...REFUSES }, { ...REFUSES, engine: 'state' }]);
    expect(table).toContain('class: 2');
    expect(table).toContain('state: 1');
    expect(table.indexOf('class:')).toBeLessThan(table.indexOf('state:'));
    expect(table).toContain('3 erroring');
  });

  it('a jarRendered pin that disagrees with its golden fails, so a jar fix is never silent', () => {
    const { ok, message } = checkJarClassification(SAMPLE, {
      ...RENDERS,
      jarRendered: false,
    });
    expect(ok).toBe(false);
    expect(message).toContain('branch-probe');
    expect(message).toContain('re-measure and re-pin');
  });

  it('a jar-error pin whose golden stopped erroring fails too', () => {
    expect(checkJarClassification({ ...SAMPLE, jarRendered: false }, RENDERS).ok).toBe(false);
  });

  it('an absent fixture is left to the completeness gate rather than failed twice', () => {
    expect(checkJarClassification(SAMPLE, undefined).ok).toBe(true);
  });

  it('recognises OUR error banner as a whole text element in the banner fill, and nothing else', () => {
    expect(weErroredIn(`<svg><text x="5" fill="${MY_GREEN}">${fullDescription()}</text></svg>`)).toBe(true);
    // `testdot` draws the same text black on white (vkt, #182): not an error page.
    expect(weErroredIn(`<svg><text x="5" fill="#000">${fullDescription()}</text></svg>`)).toBe(false);
    // The Welcome screen shares the error page's opening block but carries no
    // banner -- which is why the banner is the needle.
    expect(weErroredIn('<svg><text x="5">Welcome to PlantUML!</text></svg>')).toBe(false);
    // Upstream renders this INSIDE the JSON diagram (JsonDiagram.java:118).
    expect(weErroredIn('<svg><text>Your data does not sound like JSON data</text></svg>')).toBe(false);
  });

  it('recognises the JAR banner and crash page, whole text element only', () => {
    expect(
      isJarErrorPage('<text x="5" y="17">PlantUML version $version$ / $git.commit.id$ [Unknown compile time]</text>'),
    ).toBe(true);
    expect(isJarErrorPage('<text x="5" y="14">An error has occurred : java.lang.NPE</text>')).toBe(true);
    expect(isJarErrorPage('<text x="5">Upgrade to PlantUML version 1.2024 [wiki] now</text>')).toBe(false);
    expect(isJarErrorPage('<svg width="10"><text x="5">Alice</text>')).toBe(false);
  });

  it('names the engine from the assumed type when we errored, the root attribute otherwise', () => {
    expect(engineOf('<text>Empty description (Assumed diagram type: sequence)</text>', true)).toBe('sequence');
    expect(engineOf('<text>Fatal crash</text>', true)).toBe('unknown');
    expect(engineOf('<svg data-diagram-type="CLASS" width="10">', false)).toBe('class');
    expect(engineOf('<svg width="10">', false)).toBe('none');
  });

  it('reads every field from OUR document, so that no check can pass on a field nothing fills', () => {
    const ours = '<svg data-diagram-type="CLASS"><rect x="-0" fill="$bogus"/></svg>';
    expect(liveRefusalOf(ours, { tree: 'goldens', type: 'svg-utility', slug: 'kenari-17-dajo806' })).toEqual({
      jarRendered: true,
      weErrored: false,
      engine: 'class',
      invalidColours: ['fill=$bogus'],
      negativeZeros: ['rect/@x=-0'],
    });
  });
});

// ---------------------------------------------------------------------------
// ucol T1a (2026-11-15, D3) -- every rendered row draws only colours the jar
// can emit. The render-dependent half is in each part; these are its branches.
// ---------------------------------------------------------------------------

describe('refusal coverage — colour validity branches', () => {
  const KEY = 'dot-cache:class/branch-probe';

  it('a row drawing only valid colours passes', () => {
    expect(checkNoInvalidColour(KEY, { invalidColours: [] }, {}).ok).toBe(true);
  });

  it('a row drawing an unresolved token fails, naming the row and the value', () => {
    const { ok, message } = checkNoInvalidColour(KEY, { invalidColours: ['stroke=zzblue'] }, {});
    expect(ok).toBe(false);
    expect(message).toContain(KEY);
    expect(message).toContain('stroke=zzblue');
    expect(message).toContain('HColorSet.java:58-76');
  });

  it('an allowlist entry naming an issue excuses the row', () => {
    const allow = { [KEY]: '#999: jar errors' };
    const { ok, message } = checkNoInvalidColour(KEY, { invalidColours: ['fill=zzblue'] }, allow);
    expect(ok).toBe(true);
    expect(message).toContain('#999');
  });

  it('an allowlist entry that names no issue fails, even on a clean row', () => {
    const allow = { [KEY]: 'later' };
    expect(checkNoInvalidColour(KEY, { invalidColours: ['fill=zzblue'] }, allow).ok).toBe(false);
    expect(checkNoInvalidColour(KEY, { invalidColours: [] }, allow).message).toContain('names no issue');
  });

  it('a stale allowlist entry fails once the row is clean', () => {
    const { ok, message } = checkNoInvalidColour(KEY, { invalidColours: [] }, { [KEY]: '#999' });
    expect(ok).toBe(false);
    expect(message).toContain('stale');
  });

  it('an absent row is left to the completeness gate', () => {
    expect(checkNoInvalidColour(KEY, undefined, {}).ok).toBe(true);
  });

  it('the allowlist starts empty and every entry names an issue', () => {
    expect(Object.entries(INVALID_COLOUR_ALLOWLIST).filter(([, v]) => !/#\d+/.test(v))).toEqual([]);
    expect(Object.keys(INVALID_COLOUR_ALLOWLIST)).toEqual([]);
  });
});
