# Licenses — @knowvah/plantuml-stdlib-aws

| Component | License | File |
|---|---|---|
| `awslib14`: AWS icon artwork (`.puml` sprites) | CC BY-ND 2.0, Amazon.com, Inc. or its affiliates | [`LICENSE`](./LICENSE) |
| `awslib14`: macro/glue code (`.puml` `!define`/`!function` wrappers) | MIT, Amazon.com, Inc. | [`LICENSE-CODE`](./LICENSE-CODE) |
| This package's own generated wrapper code | MIT | same as `LICENSE-CODE` |

`awslib` is a `link:` alias (upstream `Stdlib.java` alias semantics) that
resolves to `awslib14` and carries no separate license — see
[`../stdlib/README.md`](../stdlib/README.md) for the alias-resolution
mechanism shared across every packaged bundle.

Both license files are also kept per-bundle under `licenses/awslib14/` for
consistency with the other `@knowvah/plantuml-stdlib*` packages' provenance
layout.

Source: https://github.com/awslabs/aws-icons-for-plantuml

## Provenance

The bundle is vendored via https://github.com/plantuml/plantuml-stdlib,
commit `5535b9a3102848446180756e5a5763cb98fe6b83`. Per-file sha256 checksums
are committed at `assets/manifests/awslib14.json` and
`assets/manifests/awslib.json` in the
plantuml-engine source repo and are re-verified by
`tests/unit/stdlib-packages.test.ts`.
