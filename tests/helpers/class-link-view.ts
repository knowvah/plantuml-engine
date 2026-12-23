/**
 * What the core `Link` behind a class relationship holds, read in the record's own `from`/`to` order. The record keeps
 * only what the commands read back; layout and drawing read the link, so tests assert on it through here.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { Link } from '../../src/core/abel/Link.js';
import type { LinkDecor } from '../../src/core/decoration/LinkDecor.js';
import type { LinkMiddleDecor } from '../../src/core/decoration/LinkMiddleDecor.js';
import type { Relationship } from '../../src/diagrams/class/ast.js';
import { recordIdOf, tickOf } from '../../src/diagrams/class/class-parse-entities.js';
import type { ClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import { parseClassLines } from './class-parse.js';

/** The core link `rel` was kept with. */
export function linkOf(rel: Relationship): Link {
  if (rel.link === undefined) throw new Error(`no core link behind ${rel.from} -> ${rel.to}`);
  return rel.link;
}

/** The uid tick (`ent0012` is 12) of the entity a record is bound to, or of a relationship's link. */
export function tickOfRecord(record: { entity?: Entity; link?: Link } | undefined): number | undefined {
  const element = record?.entity ?? record?.link;
  return element === undefined ? undefined : tickOf(element);
}

export interface LinkView {
  readonly label: string | undefined;
  readonly note: string | undefined;
  readonly fromMultiplicity: string | undefined;
  readonly toMultiplicity: string | undefined;
  readonly fromRole: string | undefined;
  readonly toRole: string | undefined;
  readonly sourceDecor: LinkDecor;
  readonly targetDecor: LinkDecor;
  readonly middleDecor: LinkMiddleDecor;
  /** The link's own style is not `NORMAL` (`LinkStyle#isNormal`). */
  readonly dashed: boolean;
  /** The link runs `to` -> `from`: its entity 1 is the record's `to`. */
  readonly reversed: boolean;
}

/** Whether entity 1 of `link` is the record's `to` end. A self link reads as written. */
function isReversed(link: Link, rel: Relationship): boolean {
  if (rel.from === rel.to) return false;
  const first = link.getEntity1();
  return recordIdOf(first['diagram'] as ClassDiagram, first) === rel.to;
}

const textOf = (lines: Iterable<unknown>): string | undefined => {
  const text = [...lines].map(String).join('\n');
  return text === '' ? undefined : text;
};

/** The core link of `rel`, each two-sided field on the end the record names. */
export function linkView(rel: Relationship): LinkView {
  const link = linkOf(rel);
  const type = link.getType();
  const reversed = isReversed(link, rel);
  const sided = <T>(first: T, second: T): readonly [from: T, to: T] => (reversed ? [second, first] : [first, second]);
  const [fromMultiplicity, toMultiplicity] = sided(link.getQuantifier1(), link.getQuantifier2());
  const [fromRole, toRole] = sided(link.getRole1(), link.getRole2());
  const [sourceDecor, targetDecor] = sided(type.getDecor2(), type.getDecor1());
  return {
    label: textOf(link.getLabel()),
    note: textOf(link.getNote()?.getDisplay() ?? []),
    fromMultiplicity,
    toMultiplicity,
    fromRole,
    toRole,
    sourceDecor,
    targetDecor,
    middleDecor: type.getMiddleDecor(),
    dashed: !type.getStyle().isNormal(),
    reversed,
  };
}

/** The record and link of the one relationship line `line`, parsed as a whole diagram. */
export function parsedLink(line: string): { readonly rel: Relationship; readonly link: Link; readonly view: LinkView } {
  const [rel, ...others] = parseClassLines(line).relationships;
  if (rel === undefined || others.length > 0) throw new Error(`not one relationship: ${line}`);
  return { rel, link: linkOf(rel), view: linkView(rel) };
}
