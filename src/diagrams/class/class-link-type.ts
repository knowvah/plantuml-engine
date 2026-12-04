/**
 * `CommandLinkClass`'s arrow groups and the three answers it derives from them (cmc T5): the `LinkType`
 * (`getLinkType`), the direction (`getDirection`) and the queue length (`getQueueLength`). The arrow token is split
 * with upstream's own group sequence, `ARROW_HEAD1 ARROW_BODY1 ARROW_STYLE1 ARROW_DIRECTION INSIDE ARROW_STYLE2
 * ARROW_BODY2 ARROW_HEAD2`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:140-148,499-553
 */
import { Direction } from '../../core/abel/Direction.js';
import { getRegexDecors1, getRegexDecors2, lookupDecors1, lookupDecors2 } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { LINE_STYLE } from '../../core/link-style-regex.js';
import { getQueueDirection } from '../../core/string-utils-arrow.js';

/** The arrow's named groups. @see CommandLinkClass.java:140-148 */
export interface ArrowGroups {
  readonly head1: string;
  readonly body1: string;
  readonly style1?: string | undefined;
  readonly direction: string;
  readonly inside?: string | undefined;
  readonly style2?: string | undefined;
  readonly body2: string;
  readonly head2: string;
}

/**
 * Upstream's ARROW (`CommandLinkClass.java:140-148`) with one change in how it matches, none in what: `ARROW_BODY1` is
 * atomic, `(?=([-=.]+))\2`, so it always takes the whole `[-=.]` run. No group between the two bodies and no
 * `getRegexDecors2()` key can start with `-`, `=` or `.`, so a shorter `ARROW_BODY1` only hands the same suffix to
 * `ARROW_BODY2` and fails the same way. The plain `([-=.]+)` retried every split of a long dash run, quadratic in its
 * length on a rejected token (8,000 dashes about 1.5 s per line), and diagram text is untrusted.
 */
const ARROW_RE = new RegExp(
  `^${getRegexDecors1()}(?=([-=.]+))\\2(?:\\[(${LINE_STYLE})\\])?(left|right|up|down|le?|ri?|up?|do?)?` +
    `(?:(0|\\(0\\)|\\(0|0\\))(?=[-=.~]))?(?:\\[(${LINE_STYLE})\\])?([-=.]*)${getRegexDecors2()}$`,
  'i',
);

/** The arrow token's groups, or undefined when it is not `CommandLinkClass`'s arrow. */
export function arrowGroupsOf(arrow: string): ArrowGroups | undefined {
  const m = ARROW_RE.exec(arrow);
  if (m === null) return undefined;
  return {
    head1: m[1] ?? '',
    body1: m[2]!,
    style1: m[3],
    direction: m[4] ?? '',
    inside: m[5],
    style2: m[6],
    body2: m[7] ?? '',
    head2: m[8] ?? '',
  };
}

/** `getArrowHead`: the group with `_` removed. @see CommandLinkClass.java:546-548 */
function head(raw: string): string {
  return raw.replaceAll('_', '');
}

/** @see CommandLinkClass.java:499-518 */
export function getLinkType(g: ArrowGroups): LinkType {
  let result = new LinkType(lookupDecors2(head(g.head2)), lookupDecors1(head(g.head1)));
  if (g.body1.includes('.') || g.body2.includes('.')) result = result.goDashed();
  if (g.inside === '0') result = result.withMiddleCircle();
  else if (g.inside === '0)') result = result.withMiddleCircleCircled1();
  else if (g.inside === '(0') result = result.withMiddleCircleCircled2();
  else if (g.inside === '(0)') result = result.withMiddleCircleCircled();
  return result;
}

/** @see CommandLinkClass.java:550-553 */
function getFullArrow(g: ArrowGroups): string {
  return head(g.head1) + g.body1 + g.direction + g.body2 + head(g.head2);
}

/** @see CommandLinkClass.java:526-536 */
export function getDirection(g: ArrowGroups): Direction {
  let s = getFullArrow(g).replace(/[^-.=\w]/g, '');
  if (s.startsWith('o')) s = s.substring(1);
  if (s.endsWith('o')) s = s.substring(0, s.length - 1);
  return getQueueDirection(s);
}

/** `getQueueLength`, or 1 for a left/right arrow (`executeArg` `:345-349`). @see CommandLinkClass.java:520-524 */
export function getQueue(g: ArrowGroups): number {
  const dir = getDirection(g);
  if (dir === Direction.LEFT || dir === Direction.RIGHT) return 1;
  return getFullArrow(g).replace(/[^-.=]/g, '').length;
}

/** `dir == LEFT || dir == UP`: the link is replaced by its `getInv()` (`:371-372`). */
export function isInvertedDirection(g: ArrowGroups): boolean {
  const dir = getDirection(g);
  return dir === Direction.LEFT || dir === Direction.UP;
}

/** The link style group, `arg.getLazzy("ARROW_STYLE", 0)` (`:377`). */
export function arrowStyleOf(g: ArrowGroups): string | undefined {
  return g.style1 ?? g.style2;
}
