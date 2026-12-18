# error-trace-umlsource (etu, #287, #371)

## Observation: a refusal must carry the index of the last line its command read
- **Context**: The error page lists `it.getTrace()` (`PSystemCommandFactory.java:204-247`).
- **Finding**: `refuse()` takes a `RefusedLine`; build it with `refusedAt(source, i, last)` (`src/core/parse-refusal.ts`).
  `last` is the closing line of a multi-line command, which executes there (`:218-227`), not at its opener. The index
  also ranks the refusal (`refusalScore`), so an engine that refuses with a bare number loses its place in both.
- **Impact**: Any new command or engine that refuses. `refusalLineOf` in seven factories is for `LineLocationImpl` only.
- **Confidence**: High

## Observation: a multi-line command that fails at its opener is not an error there
- **Context**: `note left of Zed` with no `end note`, against the oracle jar.
- **Finding**: With no closer the opener matches no command, so the page is `Syntax Error?` on the opener. The note's own
  error (`Not known: Zed`) exists only once the closer is read.
- **Impact**: Keep the error on the pending block and raise it at the closer.
- **Confidence**: High

## Observation: an engine replays the `<style>` sheets it is given
- **Context**: A failing `<style>` named `class` where the jar names `sequence`.
- **Finding**: A candidate stopped at a cut still held the failing sheet and refused at line 0 with no index.
  `dispatcher.ts#truncated` now drops the failing sheets (`style-command.ts#withoutFailingSheets`).
- **Impact**: Whatever else is hoisted out of the body must be cut together with the lines.
- **Confidence**: High

## Observation: an error page whose message is as wide as the version line is not comparable
- **Context**: Choosing rows for `error-trace.authored.test.ts`.
- **Finding**: A block that ends between our version line (about 353) and the jar's (about 378) sets our page width but
  not the jar's, and the #283 exemption rightly refuses it.
- **Impact**: Pick a message that is shorter or longer.
- **Confidence**: High
