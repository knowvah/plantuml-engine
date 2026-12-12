# T24: empty the vega ratchet

**Read:** `python-vega.ratchet.expected-failures.json`; per entry, the fixture, the `.preproc` or oracle SVG, our
output, and the Java that produces the first differing line.

## Steps
1. Group residuals by mechanism (preproc first: an SVG diff often follows from a preproc diff). Fix each at its origin
   with the diagnosis artifact (mechanism, origin, causal chain, ruled out) in the journal.
2. A residual outside Python (an engine's drawing of a valid diagram) is filed under the README's filing rules with
   the fixture as its repro, and its entry stays with the issue number in a `reason` map beside the list.
3. A residual only a maintainer can end: a `needs-ruling` issue, same treatment.
4. Survey + verdict-diff at the end (0 lost).

## Acceptance
- Given the vega ratchet, then the list is empty, or each remaining entry cites a filed issue.
- Given the survey, then 0 conformant rows lost.

Observability: N/A. Rollback: Reversible.
