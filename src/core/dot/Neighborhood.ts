/**
 * Neighborhood: the same-tail links of a leaf, and its other links. Only the constructor is ported: `drawU` is what a
 * class image draws (`GeneralImageBuilder.java:110-115`), and no description, state, activity or Chen leaf reads it.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/Neighborhood.java:60-70
 */
import type { Entity } from '../abel/Entity.js';
import type { Link } from '../abel/Link.js';

export class Neighborhood {
  private readonly leaf: Entity;
  private readonly sametailLinks: readonly Link[];
  private readonly allButSametails: readonly Link[];

  /** @see Neighborhood.java:60-65 (`removeAll` drops every occurrence, by identity here as `Link` has no `equals`) */
  constructor(leaf: Entity, sametailLinks: readonly Link[], all: readonly Link[]) {
    this.leaf = leaf;
    this.sametailLinks = sametailLinks;
    this.allButSametails = all.filter((link) => !sametailLinks.includes(link));
  }

  getLeaf(): Entity {
    return this.leaf;
  }

  getSametailLinks(): readonly Link[] {
    return this.sametailLinks;
  }

  getAllButSametails(): readonly Link[] {
    return this.allButSametails;
  }
}
