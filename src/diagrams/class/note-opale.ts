/**
 * The fuzzy member-line matcher and the class engine's own opalisable-note
 * geo builder — `cucadiagram/BodierAbstract.java#getBestMatch`/`matchScore`,
 * used to resolve a member-tip's `::member` against a classifier's rendered
 * row text.
 *
 * The Opale GEOMETRY that used to share this file moved to
 * `core/svek/image/Opale.ts`, mirroring `Opale.java`'s own package: it was
 * never class-specific, and the state engine was already reaching across an
 * engine boundary to import it from here. Re-exported below so this
 * module's existing importers are unaffected.
 */

export {
  opalePolygonLeft,
  opalePolygonRight,
  opalePolygonUp,
  opalePolygonDown,
  opaleCorner,
  getOpaleStrategy,
  resolveOpaleConnector,
  type OpalePoint,
  type OpaleBox,
  type OpaleConnector,
  type OpaleDirection,
} from '../../core/svek/image/Opale.js';
