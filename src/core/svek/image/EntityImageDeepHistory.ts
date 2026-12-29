/**
 * `EntityImageDeepHistory` — `[H*]` and `state h <<history*>>`: a pseudo-state lettered `H*` that answers to
 * `history` and `deepHistory`, so `.deepHistory { … }` styles it alone and `.history { … }` styles both kinds.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDeepHistory.java:38-50
 */
import type { Entity } from '../../abel/Entity.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { EntityImagePseudoState } from './EntityImagePseudoState.js';

/** @see EntityImageDeepHistory.java:43 */
export const DEEP_HISTORY_TEXT = 'H*';

/** @see EntityImageDeepHistory.java:38 */
export class EntityImageDeepHistory extends EntityImagePseudoState {
  /** @see EntityImageDeepHistory.java:40-44 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam, DEEP_HISTORY_TEXT);
  }

  /** @see EntityImageDeepHistory.java:46-49 */
  protected override getImplicitStereotypes(): readonly string[] {
    return ['history', 'deepHistory'];
  }
}
