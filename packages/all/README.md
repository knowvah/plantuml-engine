# @knowvah/plantuml-all

One install for every [plantuml-engine](https://github.com/knowvah/plantuml-engine)
asset package: the stdlib bundles, the ArchiMate sprites, the Twemoji emoji
artwork, and the PlantUML themes core does not ship under MIT (GPL excepted).

```sh
npm install @knowvah/plantuml-engine @knowvah/plantuml-all
```

## ⚠️ Not an MIT-only dependency tree

This package's own code is MIT, but it pulls asset packages that are not:

| Package | Licence |
| --- | --- |
| `@knowvah/plantuml-emoji` | **CC BY 4.0** — attribution required |
| `@knowvah/plantuml-stdlib-aws` | **CC BY-ND 2.0** for `awslib14` — attribution, no derivatives. The legacy `aws` library in the same package is MIT, from [milo-minderbinder/AWS-PlantUML](https://github.com/milo-minderbinder/AWS-PlantUML) |
| `@knowvah/plantuml-themes-unlicensed` | **No licence stated** by the theme authors |

Installing this package opts you into all three. If you need MIT-only, install
the individual packages and omit those three. The GPL theme package
(`@knowvah/plantuml-themes-gpl`) is never included. See [`LICENSES.md`](./LICENSES.md) for
the full table and the exact attribution text.

```js
import { assetPackages } from '@knowvah/plantuml-all';

assetPackages.filter((p) => p.license !== 'MIT');
// enumerate your obligations rather than reading five READMEs
```

## What you get

- **stdlib bundles** via [`@knowvah/plantuml-stdlib-all`](../stdlib-all) —
  `c4`, `archimate` (`.puml` macros), `cloudinsight`, `cloudogu`, `bootstrap`,
  plus the AWS (`awslib14` and the legacy `aws` v1) and tupadr3 remote
  manifests. `@knowvah/plantuml-stdlib-aws` alone is about 122 MB unpacked
  (7.2 MB to download), nearly all of it the legacy `aws` sprites.
- **ArchiMate sprite artwork** via
  [`@knowvah/plantuml-sprites-archimate`](../sprites-archimate) — the 139
  jar-internal icons behind `<<$archimate/...>>`.
- **Twemoji artwork** via [`@knowvah/plantuml-emoji`](../emoji) — 1174 glyphs
  behind `<:name:>`.
- **Unlicensed PlantUML themes** via
  [`@knowvah/plantuml-themes-unlicensed`](../themes-unlicensed) — `amiga`,
  `blueprint`, `carbon-gray`, `crt-amber`, `crt-green`, `mimeograph`, `mono`
  and `plain`, re-exported as `unlicensedThemes`. Register them with
  `withThemes(base, themeStore(unlicensedThemes))`.

Note that `archimate` appears twice and means two different things: the
stdlib bundle is `.puml` macros; the sprites package is the binary artwork.
They are disjoint corpora with separate provenance.

## Remote manifests still need a baseUrl

`awslib14Remote`, `awslibRemote`, `awsRemote` and `tupadr3Remote` are
`{ key: path }` maps, not bundles — each requires a `baseUrl` (via
`remoteStdlib()`) before it resolves anything. See [`docs/stdlib-remote.md`](../../docs/stdlib-remote.md).
The sprite and emoji packages ship their bytes directly instead.
