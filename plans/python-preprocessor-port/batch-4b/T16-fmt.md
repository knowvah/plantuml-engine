# T16: `Fmt`

**Read** (pin, whole): `Fmt.java` (1022). T2's `BigDecimal` API. The float paths at `Fmt.java:25-40` (shortest
repr), `:76-83` (fixed), `:98-100` (exponent), `:119-126` (`dot0`).

## Steps
1. `Fmt.ts` + parts (`Fmt-spec.ts`, `Fmt-float.ts`, `Fmt-percent.ts`...). The format-spec parser, int and float
   presentation types, `%`-formatting, width/precision limits (`MemoryError` at `:431`, `precision too big` at :725).
2. Float repr through `BigDecimal` exactly as the Java does; do not substitute JS `toString`/`toPrecision`.
3. Remove scripts that now pass from the ratchet list.

## Acceptance
- Given `repr(0.1)`, then `0.1`; `repr(1e16)`, then `1e+16`; `repr(1/3)`, then `0.3333333333333333`.
- Given `format(2.675, '.2f')`, then `2.67`; `format(1234567, ',')`, then `1,234,567`.
- Given `'%5.1f|%-4d|' % (3.14159, 7)`, then `  3.1|7   |`.

Observability: N/A. Rollback: Reversible.
