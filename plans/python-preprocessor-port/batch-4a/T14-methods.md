# T14: `Methods`

**Read** (pin, whole): `Methods.java` (954). The `Character`/case helpers T6 wrote. D3 (the method tables at
:493, :721, :824, :883 are `HashMap`s; `Methods.java:43` iterates one: check whether that order is observable).

## Steps
1. `Methods.ts` + parts per type (`Methods-str.ts`, `Methods-list.ts`, `Methods-dict.ts`...).
2. Case mapping per `Locale.ROOT` as the Java calls it (`Methods.java` `toUpperCase(Locale.ROOT)` sites); test `ß`,
   `ǅ` (titlecase), Turkish dotless `ı`, Greek final sigma, against the JDK result (state it in the test with its
   source: JDK `String.toUpperCase` docs or a jar run through a `.puml` probe and `scripts/oracle-render.sh`).
3. Remove scripts that now pass from the ratchet list.

## Acceptance
- Given `'straße'.upper()`, then `'STRASSE'`.
- Given `'a,b,,c'.split(',')`, then `['a', 'b', '', 'c']`; `'  x  '.strip()`, then `'x'`.
- Given `d.setdefault('k', [])` twice, then the same list object.

Observability: N/A. Rollback: Reversible.
