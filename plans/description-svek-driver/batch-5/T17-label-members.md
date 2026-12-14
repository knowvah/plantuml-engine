# T17: #252, #254 and #278

**Context.** The move should have closed all three (D9). This task proves it with the issues' own fixtures.

**Upstream (pin):** `svek/SvekEdge.java:288-300`; `style/FromSkinparamToStyle.java:260`;
`klimt/creole/legacy/CreoleStripeSimpleParser.java:121-139`; `svek/GraphvizImageBuilder.java:425-442`.

**Writes:** `tests/fixtures/description-label-members/` (new), its gate
`tests/oracle/svg-conformance/description-label-members.authored.test.ts` (new, shaped as `state-link-label.authored.test.ts`),
`tests/oracle/svg-conformance/package-title-wrap.authored.test.ts:121`.

## Steps

1. Copy these sources from the pin (`git show b066ee08c:src/test/resources/vega/...`) and render each oracle:
   `stdlib/azure/azure_iot.puml` and its `stdlib2` twin (#252), `stdlib/k8s/example.puml` and its twin (#254).
2. Author one small probe per mechanism: `skinparam wrapWidth`, an arrow style with `MaximumWidth`, a label
   `** a ** ** b **`, and the issue's empty `Inner` package beside `node n`.
3. Put every row at 0 diffs in `ZERO`, `ptw-nested` included. A row that is not at 0 is a finding: diagnose it.

## Acceptance
- Given the eight sources above, then each gate row is in `ZERO` with 0 diffs and the jar's comments.
- Given `ptw-nested`, then it is in `ZERO` and its OPEN row is gone.

Observability: N/A. Rollback: Reversible.
