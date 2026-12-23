## Observation: the class link grammar is stricter and looser than the jar's in two places
- **Context**: probing the review fixes of the class svek driver against the jar. Both are the same on the mission base
  `ebdeed9bb`, so neither was changed there.
- **Finding**: the jar matches a bracket token in any case (`A -[SINGLE]-> B`); `REL_RE`
  (`src/diagrams/class/class-relationship-parser.ts`) has no `i` flag, so ours refuses the upper-case one. The jar's
  label is `[%g]([^%g]+)[%g]` (`CommandLinkClass.java:135`), so `A "" --> C` is a syntax error there; `REL_RE` takes
  `"([^"]*)"` and draws it.
- **Impact**: two parser divergences with no corpus row. Fix them with jar fixtures when the class link line moves to
  the core `CommandLinkClass` regex.
- **Confidence**: High

## Observation: a class AST is laid out once
- **Context**: rendering one parsed source several times.
- **Finding**: `Entity#addKal` keeps the qualifier boxes of every pass, as upstream does, so a second `layoutClass` of
  one AST widens its classes. Rendering one geometry again is safe (`keepDrawState`).
- **Impact**: a test or a caller that lays out twice parses twice.
- **Confidence**: High

## Observation: an emoji in a files listing or in chrome draws nothing without an emoji store
- **Context**: `drawEmojiAtom` for an untinted `<:name:>` with no `assetStore`. The review fixed the svek text path, which
  class links now use.
- **Finding**: `src/core/annotations/blocks-creole-atoms.ts` passes no colour for the platform glyph, and a `UText`
  without one draws nothing, so the folder and file icons of `@startfiles` are blank. Same on `ebdeed9bb`. Nine pinned
  SVGs in `tests/fixtures/extensions/` (`files-*`) hold the blank icons.
- **Impact**: pass `UNTINTED_GLYPH_COLOR` there and re-capture those nine pins in a change of its own.
- **Confidence**: High
