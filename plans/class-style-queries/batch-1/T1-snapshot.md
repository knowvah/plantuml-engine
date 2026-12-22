# T1: capture the snapshots

The scripts in `measurements/` are written and tested. At planning a capture took 43 s, a compare 58 s, for 1,265 cache
rows and 1,067 fixtures in five modes with no throws, and a one-attribute edit to a captured file was reported.

**Do:**
1. Confirm that `git diff <base> -- src` is empty.
2. Capture `/tmp/csq-svg-base`, then `CSQ_ENGINES=state` into `/tmp/csq-svg-state`. Compare each at once.
3. Check that mode 5 bites: `partial` must differ from `survey` on a row with a `<<t>>` class, one with a plain class and
   one with an `<<a>>` class. If a field reaches no input, choose a tag that some input carries, edit `PARTIAL_THEME`,
   recapture, and journal the change.

## Acceptance
- Given the base tree, when `compare` runs right after `capture`, then every mode prints 0 for both engines.
- Given the partial mode, then each field `PARTIAL_THEME` sets changes at least one captured SVG.

Observability: N/A. Rollback: Reversible (revert the commit).
