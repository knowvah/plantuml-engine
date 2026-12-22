# plantuml-engine

[![CI](https://github.com/knowvah/plantuml-engine/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/knowvah/plantuml-engine/actions/workflows/ci.yml)

A TypeScript port of [PlantUML](https://plantuml.com), producing SVG
diagrams synchronously in the browser and Node.js with no server
dependency.

## Layout: one engine, always

**All layout in this port goes through
[`@knowvah/dot-engine`](https://www.npmjs.com/package/@knowvah/dot-engine).**
Upstream PlantUML uses two layout implementations — it shells out to a real
graphviz binary for most diagram types, and uses Smetana, its in-JVM Java
transpile of graphviz, for a few others. This port uses one. Where upstream
would have used Smetana, we use dot-engine and accept that the resulting
geometry differs.

The reason is consistency, not ranking: a single layout implementation means
one set of behaviours to reason about, test, and fix, rather than two that must
be kept in agreement. dot-engine is a port of the graphviz C source, which we
maintain and publish separately.

**What this means for your diagrams.** PlantUML's value is in *what* it draws —
the diagram types, the syntax, the semantics of your source — and that is
preserved. Layout is *how* the drawing is arranged. So on the affected diagram
types you should expect:

- the same diagram: same elements, labels, colours and structure;
- node sizes and text metrics matching upstream;
- **edge routing and node spacing that may differ from the Java.**

Our goals in priority order, on those types: **readability first, SVG fidelity
to upstream second.** That trade applies only to a closed, enumerated set —
`@startjson`, `@startyaml`, `@starthcl`, `@startgit`, and any diagram using
`!pragma layout smetana`. Every other diagram type is held to upstream's
geometry and measured fixture by fixture (see [parity](docs/parity-report.md)).

## Provenance and Attribution

This project is a **derivative work** of PlantUML. The diagram parsing,
AST design, layout semantics, and rendering rules are ported from the
PlantUML Java source.

**PlantUML**
- Author: Arnaud Roques and contributors
- Source: <https://github.com/plantuml/plantuml>
- License: MIT (per the MIT license option in upstream PlantUML's LICENSES.md)

Graph layout comes from `@knowvah/dot-engine`, a separately published
TypeScript port of the Graphviz C source (EPL-2.0). Until June 2026 this
repository carried in-house `dot`, `sfdp`, `fdp`, `neato`, `twopi`, `circo`,
`osage` and `patchwork` engines, ported from **Smetana** — PlantUML's Java
translation of the Graphviz 2.38.0 C source — and from the original Graphviz
algorithms. See [Why no Smetana support?](docs-site/guide/why-no-smetana.md).

**Graphviz**
- Authors: Emden R. Gansner, John C. Ellson, Yifan Hu, and the AT&T
  Research / Lucent Technologies Graphviz team
- Source: <https://gitlab.com/graphviz/graphviz>
- License: Eclipse Public License 2.0 (EPL-2.0)

The algorithms implemented here follow the methods described in:

- Gansner, E. R., Koutsofios, E., North, S. C., & Vo, K.-P. (1993).
  *A technique for drawing directed graphs.* IEEE Transactions on
  Software Engineering, 19(3), 214–230.
- Fruchterman, T. M. J., & Reingold, E. M. (1991). *Graph drawing by
  force-directed placement.* Software: Practice and Experience,
  21(11), 1129–1164.
- Kamada, T., & Kawai, S. (1989). *An algorithm for drawing general
  undirected graphs.* Information Processing Letters, 31(1), 7–15.
- Bruls, M., Huizing, K., & van Wijk, J. J. (2000). *Squarified
  treemaps.* Data Visualization 2000, 33–42.

Modifications relative to the original PlantUML source are recorded
in the Git history of this repository.

### Mirrors upstream's MIT edition

Where upstream PlantUML builds differ by license edition, this port mirrors
the **MIT edition**. In particular, the `sudoku` easter egg
(`@startuml` / `sudoku [seed]` / `@enduml`) is **intentionally not
included**: upstream strips its `sudoku/` package from every non-GPL edition
(`// ::remove folder when __MIT__ …` in `GraphicsSudoku.java`; the factory
registration is commented out for MIT in `PSystemBuilder.java`), so a
`sudoku` line is a syntax error here, as it is in the MIT edition.
The default (GPL) PlantUML jar draws a puzzle there; that difference is
deliberate, not a missing feature. Likewise a `<qrcode:…>` draws the MIT edition's blank
image: the zxing encoder is GPL-only upstream.

`@startditaa` is not included either. Upstream's MIT edition disables it (the
factory registration is commented out for MIT in `PSystemBuilder.java`), and
the library it calls is LGPL-3.0, so a port of it could not ship in this MIT
package.

## The `theme` option

`theme` works as upstream's `--theme` does: it becomes lines inserted right
after `@startuml`, before the preprocessor runs. The document's own
`!theme`, `skinparam` and `<style>` lines come later, so they win.

```js
import { renderSync } from '@knowvah/plantuml-engine';

renderSync('@startuml\nAlice -> Bob : hi\n@enduml', { theme: 'dark' });
```

| `theme` | Inserted line |
|---|---|
| `'default'` | none |
| `'dark'` | `skinparam mode dark` |
| `'monochrome'` | `skinparam monochrome true` |
| `'sketchy'` | `!theme sketchy` |
| any other name, such as `'cerulean'` | `!theme cerulean` |

A name may be a bundled theme, a registered one (see
[Themes that need a package](#themes-that-need-a-package)), or
`<name> from <where>`, with a folder, a url or a `<library>`. Any other name is
a file: `render()`, `renderPages()` and `renderAll()` ask the fetcher for
`puml-theme-<name>.puml`, which in a browser is a request to your own site, and
`renderSync()` looks for it in `includeStore`. When there is none, the diagram
is PlantUML's `Cannot load theme` page. Nothing else signals it: `onWarning` is
not called.

An object sets single values. Each one becomes the `skinparam` or `<style>`
line that means the same, so it reaches the diagram types that read that
line. `@startgit`, for one, reads no font or line colour. In JavaScript:

```js
const theme = { fontSize: 16, colors: { border: '#224488' } };

// Every line and border is #224488.
renderSync('@startuml\nclass A\nclass B\nA --> B\n@enduml', { theme });

// The document's own arrow colour wins; the boxes stay #224488.
renderSync('@startuml\nskinparam arrowColor red\nclass A\nclass B\nA --> B\n@enduml', { theme });
```

The TypeScript type of `theme` is narrower than what it takes: it lists four
names, and `Partial<Theme>` asks for the whole `colors` object. Cast the
options for another name or for a few colours:

```ts
renderSync(source, { theme: 'cerulean' as string } as RenderOptions);
renderSync(source, { theme: { colors: { border: '#224488' } } } as RenderOptions);
```

Set only the fields you want to change. Every field that is there is written,
default or not, so passing a whole `Theme` or a whole `colors` object
restyles elements whose own colours PlantUML would have kept.

- A colour is a PlantUML colour: a name PlantUML knows, `#RGB` or `#RRGGBB`.
  CSS forms such as `rgb(1,2,3)`, `var(--x)` and `currentColor` are not. They
  are drawn as an unknown colour is, and reported to `onWarning`.
- A value that could break out of its line (one with a line break, a brace
  or a `;`, say) is left out and reported to `onWarning`. So are a field or an
  element that does not exist and a value of the wrong type, such as a text
  for a number. A word PlantUML does not know (`linetype: 'zigzag'`) is written
  as it is, and PlantUML ignores it.
- `styleOverrides` is written first, so any other field of the object that
  sets the same thing wins over it. A selector with a stereotype is the
  exception: in a PlantUML style it is stronger than one without.
- These fields have no PlantUML line and are applied directly, over the
  document's own lines: `sequence.participantGap`, `sequence.activationWidth`
  and, inside `colors`, `error`, `graph.classBackgroundExplicit`,
  `graph.classFontColorRelative` and `graph.activity.circleStyle`.
- These have no effect: `colors.note`, `colors.divider`, `graph.edgeLabel`,
  `graph.classTagCascadeGenerations`, and `keyText`, `stringValue`,
  `numberValue`, `booleanValue` and `nullValue` of `graph.json`. `sprites` is
  left out and reported.
- A `---` YAML header works only on the line right after `@startuml`. When a
  theme adds lines there, the header is read as diagram text, which is
  usually a syntax error. An empty `@startuml` block then draws an empty
  diagram, not the welcome page. `--theme` does the same.
- Some diagram types refuse style lines, and draw a syntax error under a
  theme that writes them, as under `--theme`: `@startbpm`, `@startflow` and
  the `help` pages refuse all of them, `@startdot` and one-word diagrams such
  as `version` a `<style>` block or a `!theme`.
- `@startcreole` draws its source, so it also draws the lines of an object or
  of a `!theme`.
- A diagram nested in `{{ }}` keeps mostly its own look, as in PlantUML. It
  takes over the few skinparams read directly, such as `monochrome`, and the
  directly applied fields; the theme's other lines do not reach it.

## Themes that need a package

The MIT build ships only the themes MIT allows (issue #180, maintainer ruling
of 2026-11-13). Core embeds 35 of upstream's 44 themes: the 31 whose headers
say MIT, `_none_`, and `mars`, `toy` and `vibrant`, which say Apache License
2.0 (the licence text ships in `dist/licenses/`). The other nine live in two
opt-in packages:

| Package | Themes | Licence |
| --- | --- | --- |
| `@knowvah/plantuml-themes-unlicensed` | `amiga`, `blueprint`, `carbon-gray`, `crt-amber`, `crt-green`, `mimeograph`, `mono`, `plain` | **None stated** by the authors (`SEE LICENSE IN LICENSE`). "Unlicensed" is not "The Unlicense". |
| `@knowvah/plantuml-themes-gpl` | `sunlust` | **GPL-3.0-or-later** (header: `GPL 3+`). Not part of `@knowvah/plantuml-all`. |

Without its package, `!theme amiga` renders PlantUML's own `Cannot load theme
amiga` error. Register the packages on the include store:

```js
import { renderSync, themeStore, withThemes } from '@knowvah/plantuml-engine';
import { unlicensedThemes } from '@knowvah/plantuml-themes-unlicensed';
import { gplThemes } from '@knowvah/plantuml-themes-gpl';

const base = { get: () => undefined, has: () => false }; // or your own include store
const includeStore = withThemes(base, themeStore(unlicensedThemes, gplThemes));

const svg = renderSync('@startuml\n!theme amiga\nAlice -> Bob : hi\n@enduml', { includeStore });
```

`withThemes` composes with `withStdlib` in either order, and `help themes`
then lists all 44 names. See [DIVERGENCES.md](DIVERGENCES.md) and each
package's `LICENSES.md`.

## License

MIT — see [LICENSE](LICENSE). Third-party components and their licenses are
listed in [NOTICE](NOTICE); the MIT-with-EPL-dependency ruling is recorded in
`planning/adr/ADR-002-mit-with-epl-dependency.md`.

## Dependencies

[KaTeX](https://katex.org) is a required **runtime** dependency, not an
optional or dev-only one — installing this package always installs KaTeX
too. `renderSync` is synchronous by design (see "Layout: one engine,
always" above for the project's general preference for one code path
over two), so the `<latex>` creole tag can't lazy-load a math renderer
on first use the way an async API could; the import has to be resolvable
at module load time for every consumer, whether or not their diagrams
use `<latex>`.

## Supported Diagram Types

Per-diagram-type parity — corpus size, oracle coverage, ratchet pins,
and survey/census/routing/refusal counts — is tracked in one generated
dashboard: [`docs/parity-report.md`](docs/parity-report.md). It is
also published at
[plantuml.knowvah.com/parity](https://plantuml.knowvah.com/parity),
and is the single status surface for this project — no second list is
maintained here.

### Preprocessor scope

The preprocessor supports `!define`/`!undef`, conditionals
(`!ifdef`/`!ifndef`/`!else`/`!endif`), and `!theme`; the
`!procedure`/`!function` macro family is in scope and being ported.

`!include` reads from `options.includeStore`. `render()`/`renderAll()` fill the
rest through `options.fetcher`: urls, which `RenderOptions.securityProfile`
gates (see [Security](#security) below), and paths. A path resolves in the
folder of the file that names it, then in each archive that `!import` adds; its
store key is its path from the folder of the diagram
([the key table](https://plantuml.knowvah.com/guide/api#where-a-target-is-looked-up)).
PlantUML's bundled stdlib (`!include <bundle/thing>`) resolves the same
way once a host supplies bundle data via `options.stdlibRegistry` or
`options.includeStore` (`stdlibStore`/`withStdlib`/`stdlibRegistry`/
`remoteStdlib`/`spriteSplitStdlib`, see [the stdlib seam](https://plantuml.knowvah.com/guide/api#the-stdlib-seam));
this library vendors no stdlib content itself. **The default fetcher reads no
files**: it calls `fetch`. A Node host that wants local files supplies its own
`options.fetcher` reading from `node:fs`.

### Python in the preprocessor

The preprocessor runs Python, as the jar's does (a port of upstream's own interpreter, `src/core/sanskrit/`). These
lines are Python, not PlantUML text:

- a `!` line that is not a legacy directive: `!x = 1` (no `$`), `!def`/`!for`/`!class`/`!try` and the other Python
  keywords, `!if`/`!while`/`!else` when the line ends with a colon, `!f(1)`, `!(…)`, `![…]`, and `!@macro`
  (`src/core/text/PythonLine.ts`, `src/core/tim/TLineType.ts`). The legacy forms (`!$x = 1`, `!local`, `!global`,
  `!x ?= 1`, `!define`, `!if`, `!function`, `!include`, …) stay legacy. Two exceptions keep a Python-looking line
  legacy, decided when its chunk runs (`TContextPython.legacyLines`, TContext.java:456-490): `!name(...)` where `name`
  is a legacy function or procedure declared in the diagram, and `!name = value` when the diagram has no other Python
  and one of the names so assigned is used in a text line;
- every line between `!python` and `!endpy`;
- `!{expr}` inside a text line, replaced by `str(expr)`. `!!text` is the text `!text`, and `!!{` is a literal `!{`. In a
  diagram with no other Python, a `!{expr}` that fails stays in the text as written instead of being an error.

Limits, on the whole diagram: the program may run 10,000,000 interpreter steps (`MAX_STEPS`,
`src/core/tim/PythonRunner.ts`), and the values it holds are bounded (`Memory.MAX_LIVE`, `src/core/sanskrit/Memory.ts`;
the bound is counted in units calibrated to Java object sizes, not a measure of real memory). Going over a limit gives
the error page with `Python error: instruction limit exceeded` (not catchable by `try/except`) or
`Python error: MemoryError: out of memory`. The interpreter's own bounds are upstream's: ints are 32-bit (an
overflowing result raises `OverflowError`, it never wraps), calls nest at most 1000 deep (`RecursionError`), and the
source nests at most 200 deep in brackets and blocks (a syntax error). The call depth also depends on the host's JS stack: recursion through a builtin
(`list(map(f, …))`, `sorted(key=…)`) uses more host frames per Python call and can raise `RecursionError` from a few
hundred calls deep, where the jar goes on. Any other Python failure is `Python error: <Type>: <message>` or
`Python syntax error: <detail> (column N)`, on the diagram line that caused it: an error inside a function is reported
on the diagram line where it was raised (the innermost frame), with no traceback. There is no wall-clock limit.

What the limits do not bound, as in the jar: the step budget is shared by every chunk and `!{…}` of the diagram, and
measured on an Apple M-series laptop (Node 26) 10,000,000 steps take about 0.8 to 1.5 seconds. Work outside the
interpreter takes no steps: expanding macros on long text lines, deciding which `!name = value` chunks stay legacy
(quadratic in their number), and what `puml.emit` writes, which is counted against neither the steps nor the memory
bound (a loop can emit a large string many times). The memory bound is in Java-calibrated units, so real use runs
higher: 3,000,000 one-element lists stay inside it and take about 730 MB of JS heap (0.9 GB resident) in Node.

What the program can reach goes through the seams the legacy preprocessor uses: `print` writes nowhere (upstream drops
it; use `puml.emit`), `puml.getenv` and `puml.file_exists` answer what `%getenv` and `%file_exists` answer (this
library's default environment has no variables and no files: `getenv` gives its default, `file_exists` is false;
`src/core/tim/builtin/TimEnvironment.ts`), and `puml.read` reads what `!include` finds in `options.includeStore` (the same finder,
`IncludeExecutor.readResource`). `puml.read` sees only what is in the include store when the diagram runs: a file that
`options.fetcher` could serve but that no `!include` of the source names is not there. `puml.random` draws from the same
source as `%random`, and `datetime`/`time` read the render clock that `%now` reads (both inert by default; see
DIVERGENCES.md, "File, environment, clock, and RNG builtins are inert by default"). `puml.log` writes `[Log] …` on the
standard error (`console.error`), as `!log` does and as the jar writes its user log to `System.err`
(`Log.java:129-134`); nothing caps how much a diagram logs, and a host cannot redirect it. A fatal error while
preprocessing a line is also written to `console.error` (`TContext.executeOneLineSafe`, the jar's `Logme.error`) as
well as drawn on the error page. `puml.xargs` and the legacy `%xargs()` both give the whole first line of the diagram,
`@startuml` included (`@startuml foo bar`), as the jar does (`TContext.java:1264-1286`).

There is no switch to turn the Python preprocessor off: upstream has none, and this port mirrors it. No
`securityProfile` turns it off either (`SANDBOX` restricts `!include` urls and leaves Python running). Do not render
diagram source you do not trust without bounding the work on your side (a worker with a timeout, a memory limit, a
restrictive `securityProfile` for `!include` urls, and an `includeStore`/`fetcher` that only serve what the author may read): the step
limit stops a runaway loop, but only after 10 million steps, and a diagram can still make your host fetch and read
anything those seams serve, fill its standard error through `puml.log`/`!log`, and hold far more memory than the
interpreter's bound suggests (see the limits above).

## Security

`render()` fetches `!include http(s)://…` targets on the diagram author's
behalf. Like the jar, it gates them with upstream's security profile
(`RenderOptions.securityProfile`, the jar's `PLANTUML_SECURITY_PROFILE`) and
bounds every fetch by that profile's timeout. **The default is upstream's
default, `LEGACY`**: any public host on any port, refused only for IP
literals, dot-less hosts (`localhost`), user info and percent-encoded host
names. This port cannot resolve DNS, so unlike the jar it does **not** refuse
a host *name* that resolves to an internal address.

A `theme` name is trusted as the source is: `theme: 'x from <url>'` is the
line `!theme x from <url>`, as `--theme` makes it, and `render()` fetches that
url within the same profile. A name that is neither bundled nor registered is
fetched too, as `puml-theme-<name>.puml`. If your users choose the name, check
it against a list of your own.

**If you render diagram source you do not trust on a server, set a
restrictive profile:**

```ts
await render(source, { securityProfile: 'INTERNET' });          // ports 80/443 only
await render(source, { securityProfile: 'ALLOWLIST',
                       urlAllowlist: ['https://example.com/diagrams/'] });
await render(source, { securityProfile: 'SANDBOX' });           // no url includes
```

The profile also gates `@startdot`: as in the jar, graphviz's SVG is written
only under `INSECURE` or `INTERNET_WITH_DOTSVG`, and every other profile,
`LEGACY` included, renders the jar's "This feature has been suppressed" page.

The gate covers url targets only; what a local target (`!include a.puml`)
reads is decided by your `fetcher` (`makeNodeFsFetcher` confines reads to its
base directory, symlinks included). `[[javascript:…]]` link targets are
emitted as `href=""`, as the jar does, unless `allowJavascriptInLink: true`.
As in the jar, `INSECURE` also registers the `path <motif>` easter egg
(`PSystemBuilder.java:178-179`); it draws an SVG page where the jar writes a
PNG (DIVERGENCES.md).

## Remote images

`<img:https://…>` needs a host-supplied transport: pass `imageProvider` to
`render()`. Ready-made providers ship in a separate entry, so the core never
loads network code:

```ts
import { render } from '@knowvah/plantuml-engine';
import { createNetworkImageProvider } from '@knowvah/plantuml-engine/image-providers';

await render(source, { imageProvider: createNetworkImageProvider(), securityProfile: 'INTERNET' });
```

In a browser use `createBrowserImageProvider()`; it pre-checks the page's CSP
but sees only `<meta>` policies, so a header-delivered policy must be passed as
`cspPolicy`. Fetches are gated by the security profile (`SANDBOX` never
fetches). Defaults: 5000 ms timeout, 10 MiB. See
[docs-site/guide/image-providers.md](docs-site/guide/image-providers.md).

## Layout Engines

| Engine | Algorithm |
|--------|-----------|
| `dot` | Sugiyama hierarchical (acyclic → rank → mincross → Brandes-Köpf → splines) |
| `neato` | Kamada-Kawai stress majorization |
| `fdp` | Fruchterman-Reingold spring embedder |
| `sfdp` | Multilevel Fruchterman-Reingold |
| `twopi` | BFS radial |
| `circo` | Circular |
| `osage` | Per-component dot + bin-packing |
| `patchwork` | Squarified treemap |

## Development

```sh
npm install
npm test          # vitest + coverage (90/90/90 thresholds)
npm run typecheck # tsc --noEmit
npm run lint      # eslint src tests demo
npm run build     # vite library build
npm run dev       # demo app (Vite dev server)
npm run docs:dev  # docs site and playground (VitePress dev server)
```

The docs site's playground imports the workspace stdlib packages, whose
`generated/` is gitignored. Build them before `docs:dev` or `docs:build`:
`npm run build:stdlib`, which needs the vendored `assets/stdlib/` tree
(`scripts/vendor-stdlib.ts`; CI restores it with
`.github/actions/vendored-stdlib`).
