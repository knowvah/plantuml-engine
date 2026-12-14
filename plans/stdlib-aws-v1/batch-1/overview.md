# Batch 1: package, meta-packages, playground

Run in order. T2 and T3 both consume T1's `awsRemote`.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-package.md) | `aws` in `stdlib-aws`: manifest, assets, licence, tests | inline | `packages/stdlib-aws/`, `package-specs.ts`, 4 test files | T0 | [x] |
| [T2](T2-meta-packages.md) | `awsRemote` through `stdlib-all` and `all` | inline | `emit-all-index.ts`, its test, 4 package docs | T1 | [x] |
| [T3](T3-playground.md) | Serve `/stdlib/aws/`, register it, un-fixme the repro | inline | `docs-site/`, 2 test files | T1 | [x] |
