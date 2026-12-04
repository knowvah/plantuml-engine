import type { Entity } from './Entity.js';
import type { EntityGender } from './EntityGender.js';
import type { LeafType } from './LeafType.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';

/**
 * EntityGenderUtils — the nine `EntityGender` factories the hide/show/
 * remove command family composes. Java's anonymous inner classes become
 * object literals; the class's static methods become free functions
 * (project convention — see `abel/EntityPosition.ts`).
 *
 * SI1/T5 — full port (9/9 factories).
 *
 * ## Consolidation note
 *
 * The class engine's scoped copy of `byStereotype`/`byPackage` (its own
 * hide/show/remove folds over the class AST) was retired at cmc T8: the
 * class commands now compose these factories on the core diagram
 * (`src/diagrams/class/class-hide-commands.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:40
 */

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:42-53 */
export function byEntityType(type: LeafType): EntityGender {
  return {
    contains(test: Entity): boolean {
      return test.getLeafType() === type;
    },
    getGender(): string | undefined {
      return type;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:55-66 */
export function byEntityAlone(entity: Entity): EntityGender {
  return {
    contains(test: Entity): boolean {
      return test.getUid() === entity.getUid();
    },
    getGender(): string | undefined {
      return entity.getUid();
    },
  };
}

/** Exact per-label equality over `Stereotype#getLabels(DOUBLE_COMPARATOR)`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:68-89 */
export function byStereotype(stereotype: string): EntityGender {
  return {
    contains(test: Entity): boolean {
      const testStereotype = test.getStereotype();
      if (testStereotype === undefined) return false;

      for (const label of testStereotype.getLabels(GUILLEMET_DOUBLE_COMPARATOR)) if (label === stereotype) return true;

      return false;
    },
    getGender(): string | undefined {
      return stereotype;
    },
  };
}

/** DIRECT parent-container equality only (no ancestor walk); throws on
 * the root group.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:91-110 */
export function byPackage(group: Entity): EntityGender {
  if (group.isRoot()) throw new Error('IllegalArgumentException');

  return {
    contains(test: Entity): boolean {
      const parentContainer = test.getParentContainer();
      if (parentContainer === undefined || parentContainer.isRoot()) return false;

      if (group === parentContainer) return true;

      return false;
    },
    getGender(): string | undefined {
      return undefined;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:112-123 */
export function and(g1: EntityGender, g2: EntityGender): EntityGender {
  return {
    contains(test: Entity): boolean {
      return g1.contains(test) && g2.contains(test);
    },
    getGender(): string | undefined {
      return undefined;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:125-136 */
export function all(): EntityGender {
  return {
    contains(test: Entity): boolean {
      void test;
      return true;
    },
    getGender(): string | undefined {
      return undefined;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:138-149 */
export function emptyMethods(): EntityGender {
  return {
    contains(test: Entity): boolean {
      return test.getBodier().getMethodsToDisplay().size() === 0;
    },
    getGender(): string | undefined {
      return undefined;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:151-162 */
export function emptyFields(): EntityGender {
  return {
    contains(test: Entity): boolean {
      return test.getBodier().getFieldsToDisplay().size() === 0;
    },
    getGender(): string | undefined {
      return undefined;
    },
  };
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/EntityGenderUtils.java:164-177 */
export function byClassName(className: string): EntityGender {
  return {
    contains(test: Entity): boolean {
      return className === test.getName();
    },
    getGender(): string | undefined {
      return className;
    },
  };
}
