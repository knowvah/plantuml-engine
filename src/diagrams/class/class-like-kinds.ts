import type { Classifier, ClassifierKind } from './ast.js';

/**
 * The `ClassifierKind`s upstream's `LeafType#isLikeClass` covers
 * (LeafType.java:85-96: ANNOTATION, ABSTRACT_CLASS, CLASS, INTERFACE, ENUM,
 * ENTITY, PROTOCOL, STRUCT, EXCEPTION, METACLASS, STEREOTYPE, DATACLASS,
 * RECORD -- T3 (unknown-bucket-routing-repair) ported the remaining six
 * (`struct`/`exception`/`metaclass`/`stereotype`/`dataclass`/`record`,
 * `class-classifier-ast.ts`'s own doc comment for the citation), so the set
 * here is now the full upstream `LIKE_CLASS` EnumSet (`abel/LeafType.java
 * :88-91`) -- PROTOCOL joined it as its own distinct kind rather than
 * folding into `class`, matching how `entity` and `circle` are already
 * handled: `badgeLetter`/`ClassifierKind` is the natural home for "which
 * keyword was declared", not a synthesized stereotype decoration).
 * Gates `EntityImageClass`-only behavior: the `minClassWidth` /
 * `sameClassWidth` width floors (EntityImageClass.java:104-110) and the
 * groupInheritance `EntityImageProtected` wrap (GeneralImageBuilder
 * .java:110-116).
 */
export const LIKE_CLASS_KINDS: ReadonlySet<ClassifierKind> = new Set<ClassifierKind>([
  'class',
  'abstract',
  'interface',
  'enum',
  'annotation',
  'entity',
  'protocol',
  'struct',
  'exception',
  'metaclass',
  'stereotype',
  'dataclass',
  'record',
]);

/**
 * The leaf record of an emptied plain `package`/`namespace` (`class-namespace.ts#collapseEmptyNamespace`): the one
 * descriptive record without a `usymbol`, as every declared one keeps its keyword.
 */
export function isCollapsedGroup(c: Classifier): boolean {
  return c.kind === 'descriptive' && c.usymbol === undefined;
}
