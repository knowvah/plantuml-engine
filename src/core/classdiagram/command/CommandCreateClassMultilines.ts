import type { Entity } from '../../abel/Entity.js';
import { Stereotag } from '../../abel/Stereotag.js';

/**
 * `$tag1 $tag2` as one `Stereotag` each. The rest of the class comes with the class step of #300.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClassMultilines.java:330-340
 */
export function addTags(entity: Entity, tags: string | undefined): void {
  if (tags === undefined) return;

  for (const tag of tags.split(/[ ]+/)) entity.addStereotag(new Stereotag(tag.substring(1)));
}
