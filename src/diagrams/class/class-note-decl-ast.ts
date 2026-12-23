/**
 * Class-diagram Note AST types (NotePosition, ClassNote). Split out of
 * `ast.ts` (line cap); re-exported from `ast.ts` for existing import sites.
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { UrlInfo } from './class-url.js';

export type NotePosition = 'left' | 'right' | 'top' | 'bottom';

/**
 * A note. Two forms:
 *  - `note <pos> of <Entity>` — attached to a classifier; PlantUML lays this
 *    out as its own graphviz node connected to the host by a plain
 *    connector edge. `target` and `position` are set.
 *  - `note as <alias> ... end note` — freestanding/unattached; still becomes
 *    its own graph node (inside its enclosing package, if any), but has no
 *    host classifier and no position until/unless a later relationship
 *    line connects it to something. `target` and `position` are undefined;
 *    `id` is the user-declared alias so relationship endpoints can resolve
 *    to it.
 */
export interface ClassNote {
  /** Generated layout id (e.g. `__note_0`) for attached notes; the
   *  user-declared alias (e.g. `N3`) for freestanding notes. */
  id: string;
  /** Host classifier id the note is attached to (attached notes only). */
  target?: string;
  /**
   * Member/port name from `note <pos> of Class::member` syntax — mirrors
   * `Relationship.fromPort`/`toPort` (same `::` grammar, split the same way
   * via `splitEndpointPort`). The note still anchors to the host classifier
   * (`target`); this is metadata only. Notes anchored to a specific member
   * lay out with an invisible connector (svek routes member-anchored notes
   * as a layout-only constraint, unlike a plain classifier note's visible
   * connector).
   * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java
   */
  targetPort?: string;
  position?: NotePosition;
  /** Note body (may contain newlines for multi-line notes). */
  text: string;
  /**
   * G2 N34: the note's own `#color` override (`note <pos> [of X] #green: ...`
   * / `note "text" as N1 #blue`) -- mirrors {@link Classifier.color} exactly
   * (same `ColorParser.simpleColor(BACK)` grammar, same bare/compound-`back:`
   * extraction at the render boundary, `renderer-note.ts#resolveNoteBackground`).
   * Takes precedence over any `<style> note { BackgroundColor ... }` bucket
   * default (`EntityImageNote.java`'s ctor: `entity.getColors().getColor(BACK)`
   * wins over the style-merged value) -- the LINECOLOR/`text:`/`line:`/
   * `shadowing` compound parts are captured here but not yet consumed by any
   * render-side field, same named-remainder posture as `Classifier.color`'s
   * own doc comment.
   * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java:312
   */
  color?: string;
  /**
   * `$tag` names attached to a freestanding single-line note declaration
   * (`note "text" as N1 $z`) — mirrors {@link Classifier.tags}. In practice
   * these are rarely consulted directly: a note used as a relationship
   * endpoint delegates its `remove`/`restore` status entirely to that
   * neighbor (upstream `CucaDiagram#isNoteWithSingleLinkAttachedTo` —
   * core `CucaDiagram#isRemoved`, cmc T8), so this field only matters
   * when the note has no single non-invisible neighbor to delegate to.
   * @see ~/git/plantuml/.../command/note/CommandFactoryNote.java
   */
  tags?: string[];
  /**
   * Enclosing namespace id, if the note was declared inside a `package`/
   * namespace block — mirrors `Classifier.namespace`. A note's DOT node id
   * (`id` above) is registered bare into `Namespace.classifiers` (same as any
   * other member), which is the record of its
   * cluster membership; upstream has no separate field since notes and
   * classifiers are both leaves in the same Quark tree. Set from the
   * diagram's current group when the note's command runs
   * (`class-note-entities.ts#attachedRecord`).
   */
  namespace?: string;
  /**
   * G2 N37: the note's own `<<stereotype>>` label (`note left of A
   * <<faint>>: text`) -- mirrors {@link Classifier.stereotype} (same
   * `<<...>>` capture grammar, `NOTE_STEREO_CAPTURE` in class-notes.ts).
   * Feeds ONLY the `.tagname` `<style>` cascade (`note { .faint {
   * BackgroundColor red } } }`, `renderer-note.ts#resolveNoteBackground`)
   * -- unlike a classifier, a note never DRAWS its own stereotype text, so
   * there is no visible/invisible-bracket-count distinction to track here
   * (`class-stereotype.ts#splitStereotypeStyleTags` is reused as-is for the
   * tag-membership split, since a note's stereotype blob follows the SAME
   * `<<A>><<B>>` stacking grammar as a classifier's).
   */
  stereotype?: string;
  /**
   * G2 N70: this note's own `[[url]]` (`note <pos> of X [[url]]`), captured
   * from `NOTE_URL` and parsed via `parseUrlBracket`. Upstream's
   * `CommandFactoryNoteOnEntity` calls `note.addUrl(url)`, and the SVG emitter
   * wraps the whole note `<g>` body in a single `<a xlink:href>` -- the port
   * wraps the note's rendered inner SVG via `svg.ts#linkWrap` at
   * `renderer.ts` when this is set. Jar-verified `danozo-79-nunu375`.
   */
  url?: UrlInfo;
  /**
   * cmc D4: the core entity this record projects; absent only on a hand-built AST. Retired with the projection
   * (#301/#303).
   */
  entity?: Entity;
  /**
   * Transitional (cmc D6), removed with D4's projection: a tip after the first on its (host, side) has no entity of its
   * own; this is the shared `TIPS` leaf it was put on (`putTip`, `CommandFactoryTipOnEntity.java:212-232`).
   */
  tipsEntity?: Entity;
}
