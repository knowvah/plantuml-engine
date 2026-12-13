## Observation: a relative include in a stdlib file resolves by how the file was reached
- **Context**: #228. The prefetch walk failed on `themes/shared_style.puml` in `Archimate.puml`'s dead branch.
- **Finding**: Reached by `!include <lib/x>`, the jar's current folder becomes the file's own path, not its parent
  (`nio/InputFileStdlib.java:61`, `tim/TContext.java:1091` at b066ee08c), so a relative include never finds its sibling.
  Reached by `!theme x from <lib>`, the folder stays the caller's (`tim/EaterTheme.java:103`, `tim/TContext.java:995`), so
  it resolves beside the diagram. Both confirmed by oracle render.
- **Impact**: The current-folder port (#247) must reproduce both. "Bundle text is never relative" is wrong for themes.
- **Confidence**: High

## Observation: `oracle-render.sh` needs an absolute output folder
- **Context**: Rendering the `archimate-includes` oracles.
- **Finding**: The jar resolves a relative `-o` against each input file's folder, so `tests/fixtures/x/oracle` is created
  under `tests/fixtures/x/tests/fixtures/x/oracle`, and the intended folder stays empty. Nothing warns about it.
- **Impact**: Pass `"$PWD/tests/fixtures/x/oracle"`.
- **Confidence**: High
