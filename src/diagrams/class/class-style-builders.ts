/**
 * The style builder each class element's image reads (csq D2, the table in
 * `plans/class-style-queries/decisions.md#upstream-query-sites`):
 * - the *entity*'s, `getEntity().getCurrentStyleBuilder()` (`Entity.java:760-773`): the one current when the entity was
 *   made, or the last when the document used a `skinparam`;
 * - the *diagram*'s, `getSkinParam().getCurrentStyleBuilder()`: the last one, read when the diagram draws;
 * - the *link*'s, `link.getStyleBuilder()` (`Link.java:93,130`): the one current at the link's command.
 *
 * Each answers `undefined` for a node with no core object, which only a hand-built AST has (the caller then keeps the
 * expression it had before csq).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:760-773
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { checkedStyleBuilder } from '../../core/style/checked-style-builder.js';
import type { SName } from '../../core/style/SName.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { ClassDiagramAST } from './ast.js';

/** `DiagramType.CLASS#getStyleName()`, objects included (`DiagramType.java:241-245`; jar: `data-diagram-type="CLASS"`). */
export const CLASS_STYLE_NAME: SName = 'classDiagram';

/** A classifier or a namespace: the record of one core entity. */
interface EntityRecord {
  readonly entity?: Entity;
}

/** `getEntity().getCurrentStyleBuilder()`. @see Entity.java:760-773 */
export function entityBuilderOf(node: EntityRecord): StyleBuilder | undefined {
  return node.entity === undefined ? undefined : checkedStyleBuilder(node.entity.getCurrentStyleBuilder());
}

/** `getSkinParam().getCurrentStyleBuilder()`. @see SkinParam.java:156-162 */
export function diagramBuilderOf(node: EntityRecord): StyleBuilder | undefined {
  return node.entity === undefined
    ? undefined
    : checkedStyleBuilder(node.entity.getSkinParam().getCurrentStyleBuilder());
}

/** `link.getStyleBuilder()`. @see Link.java:93,130 */
export function linkBuilderOf(rel: { readonly link?: Link }): StyleBuilder | undefined {
  return rel.link === undefined ? undefined : checkedStyleBuilder(rel.link.getStyleBuilder());
}

/**
 * The {@link diagramBuilderOf} every element of one page shares. `undefined` for a page with no core entity: hand-built,
 * or with nothing to style.
 */
export function pageBuilderOf(page: Pick<ClassDiagramAST, 'classifiers' | 'namespaces'>): StyleBuilder | undefined {
  const node = [...page.classifiers, ...page.namespaces].find((n) => n.entity !== undefined);
  return node === undefined ? undefined : diagramBuilderOf(node);
}
