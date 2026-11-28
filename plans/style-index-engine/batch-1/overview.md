# Batch 1: the new engine classes, unused

Every class here is new and has no production caller yet, so nothing reachable moves. Each task ports its classes and
their upstream unit tests. Serial, in this order (each needs the one before).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-atoms.md) | `AtomArray`, `StyleAtom`, `LevelConstraint` | typescript-pro | `src/core/style/{AtomArray,StyleAtom,LevelConstraint}.ts`, tests | T0 | [x] |
| [T2](T2-trie-query.md) | `StyleAtomTrie`, `StyleQuery` | typescript-pro | `src/core/style/{StyleAtomTrie,StyleQuery}.ts`, tests | T1 | [x] |
| [T3](T3-style-queries.md) | `StyleQueries` (170 constants) | typescript-pro | `src/core/style/StyleQueries*.ts`, test | T2 | [x] |
| [T4](T4-raw-model.md) | `PrioritizedValue`, `RawSelector`, `RawStyleRule`, `RawStyleSheet`, `StyleParsingException` | typescript-pro | `src/core/style/parser/*.ts` (new files), tests | T2 | [x] |
| [T5](T5-raw-parser.md) | `RawStyleParser`, `MergedStyleNode` | typescript-pro | `src/core/style/parser/{RawStyleParser,MergedStyleNode}.ts` + helpers, tests | T4 | [x] |
| T6a | Cut the d.ts reference: activity style resolvers off the public `Theme` (decisions.md "Ruling 2026-11-28") | typescript-pro | `src/core/theme-graph-colors-b.ts`, `src/core/activity-box-style.ts`, `src/diagrams/activity/{tiles/gtile-action,activity-composite-theme}.ts`, tests | T5 | [x] |
| [T6](T6-flatten-index.md) | `LegacyStyleFlattener`, `StyleIndex` | typescript-pro | `src/core/style/{LegacyStyleFlattener,StyleIndex}.ts`, tests | T6a | [x] |

T6a is the one task in this batch that touches reachable code: it moves where activity keeps its two resolvers, not
what they return. Survey activity (and activity-legacy) against the base before committing it; any verdict change is
stop condition 1.

`Style` still holds a `StyleSignatureBasic` in this batch. T6's `StyleIndex` and `LegacyStyleFlattener` need a `Style`
carrying a `StyleQuery`: add `Style.getQuery()` (and a constructor overload taking a `StyleQuery`) in T6 as the first
half of T8's rewrite, without removing `getSignature()`. Journal it.

## Interface contracts (consumed by batch 2)

```ts
// StyleQuery.ts (StyleQuery.java)
class StyleQuery {
  static of3(...names: SName[]): StyleQuery; static empty(): StyleQuery;
  withStereotype(s: string | Stereotype | undefined): StyleQuery; forStereotypeItself(s: Stereotype | undefined): StyleQuery;
  withStereostyles(s: Stereostyles): StyleQuery; addLevel(level: number): StyleQuery; addStar(): StyleQuery;
  add(...names: SName[]): StyleQuery; addSNames(...names: SName[]): StyleQuery; addClickable(url: Url | undefined): StyleQuery;
  mergeWith(others: readonly Style[]): StyleQuery; hasStereotype(): boolean;
  equals(o: StyleQuery): boolean; keyString(): string; // canonical key for Map lookups
}
// StyleIndex.ts (StyleIndex.java)
class StyleIndex {
  static empty(): StyleIndex; withLoaded(s: Style): StyleIndex; withMuted(s: Iterable<Style>): StyleIndex;
  findMatching(q: StyleQuery): readonly Style[]; getAllStyles(): readonly Style[];
  getMergedStyle(q: StyleQuery, perDiagramCache: Map<string, Style>): Style | undefined; // package-private upstream
}
// RawStyleParser.ts → LegacyStyleFlattener.ts
parse(lines…, …): RawStyleSheet  /  flatten(root: MergedStyleNode): Style[]   // exact signatures from the Java
class StyleParsingException extends Error { getLine(): number } // 0-based, -1 when unknown (96380842043)
```

Overloads follow the Java (`add(SName)`, `add(SName, SName)`, `add(SName, SName, SName)`); a rest parameter is fine if
every upstream arity is covered.

## Batch close

Task contract "Batch close" without the survey (no reachable change). Journal the close sha.
