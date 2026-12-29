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
 * The kinds whose image class still sizes and draws itself, until core has `EntityImageClass` and `EntityImageObject`
 * (#303). Every other leaf is the image core's `GeneralImageBuilder` picks (`GeneralImageBuilder.java:104-262`).
 */
const OWN_IMAGE_KINDS: ReadonlySet<ClassifierKind> = new Set<ClassifierKind>([...LIKE_CLASS_KINDS, 'object']);

/** The keyword of a `diamond X` leaf: an `association` record whose leaf is `LeafType.STATE_CHOICE` (`abel/LeafType.java:76-78`). */
export const BRANCH_KEYWORD = 'diamond';

/** Whether class sizes and draws `leaf`'s image itself ({@link OWN_IMAGE_KINDS}); core does every other. */
export function hasOwnImage(leaf: Pick<Classifier, 'kind' | 'usymbol'>): boolean {
  return OWN_IMAGE_KINDS.has(leaf.kind);
}
