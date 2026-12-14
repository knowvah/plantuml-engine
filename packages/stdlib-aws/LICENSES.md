# Licenses — @knowvah/plantuml-stdlib-aws

This package ships two unrelated icon bundles under different licences.

| Component | License | File |
|---|---|---|
| `awslib14`: AWS icon artwork (`.puml` sprites) | CC BY-ND 2.0, Amazon.com, Inc. or its affiliates | [`LICENSE`](./LICENSE) |
| `awslib14`: macro/glue code (`.puml` `!define`/`!function` wrappers) | MIT, Amazon.com, Inc. | [`LICENSE-CODE`](./LICENSE-CODE) |
| `aws` (legacy v1): the AWS-PlantUML library | MIT, (c) 2015 Chris Passarello | [`licenses/aws/LICENSE`](./licenses/aws/LICENSE) |
| This package's own generated wrapper code | MIT | same as `LICENSE-CODE` |

CC BY-ND 2.0 applies to `awslib14` only.

<!-- Code review: the package.json license field "SEE LICENSE IN LICENSES.md" is
not machine-classifiable by SPDX scanners. Revisit if a consumer or scanner
needs an SPDX expression. -->

## `awslib14` (and its alias `awslib`)

`awslib` is a `link:` alias (upstream `Stdlib.java` alias semantics) that
resolves to `awslib14` and carries no separate license — see
[`../stdlib/README.md`](../stdlib/README.md) for the alias-resolution
mechanism shared across every packaged bundle.

Both license files are also kept per-bundle under `licenses/awslib14/` for
consistency with the other `@knowvah/plantuml-stdlib*` packages' provenance
layout.

Source: https://github.com/awslabs/aws-icons-for-plantuml

## `aws` (legacy v1)

- Source: https://github.com/milo-minderbinder/AWS-PlantUML, version 18.02.22.
  MIT, (c) 2015 Chris Passarello. `licenses/aws/LICENSE` is that repository's
  own `LICENSE`, verbatim.
- **Artwork licence not independently confirmed.** The upstream README says the
  sprites were generated from Amazon's "AWS Simple Icons" set, version
  17.10.18. No separate licence for that icon artwork was found, so nothing
  beyond the repository's MIT licence is claimed for it here.
- The files are shipped unmodified, as PlantUML's own stdlib ships them.

<!-- Code review: the icon artwork terms behind the `aws` v1 sprites are
unconfirmed, as stated above. Revisit if AWS publishes redistribution terms for
the Simple Icons set. -->

## Provenance

Both bundles are vendored via https://github.com/plantuml/plantuml-stdlib,
commit `5535b9a3102848446180756e5a5763cb98fe6b83`. Per-file sha256 checksums
are committed at `assets/manifests/awslib14.json`,
`assets/manifests/awslib.json` and `assets/manifests/aws.json` in the
plantuml-engine source repo and are re-verified by
`tests/unit/stdlib-packages.test.ts`.
