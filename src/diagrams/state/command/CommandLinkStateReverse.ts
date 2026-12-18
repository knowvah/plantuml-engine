import { Direction } from '../../../core/abel/Direction.js';
import { LINE_STYLE } from '../../../core/link-style-regex.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../core/regex/RegexOptional.js';
import { CommandLinkStateCommon } from './CommandLinkStateCommon.js';

/**
 * `A <-- B : label`: a transition whose arrow points left in the source.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateReverse.java:48-90
 */
export class CommandLinkStateReverse extends CommandLinkStateCommon {
  /** @see CommandLinkStateReverse.java:50-52 */
  public constructor() {
    super(CommandLinkStateReverse.getRegex());
  }

  /** @see CommandLinkStateReverse.java:60-83 */
  private static getRegex(): IRegex {
    return RegexConcat.build(
      'CommandLinkStateReverse',
      RegexLeaf.start(),
      CommandLinkStateCommon.getStatePattern('ENT2'),
      RegexLeaf.spaceZeroOrMore(),
      new RegexConcat(
        new RegexLeaf(1, 'ARROW_CIRCLE_END', '(o[%s]+)?'),
        new RegexLeaf('\\<'),
        new RegexLeaf(1, 'ARROW_BODY2', '(-*)'),
        new RegexLeaf(1, 'ARROW_STYLE2', `(?:\\[(${LINE_STYLE})\\])?`),
        new RegexLeaf(1, 'ARROW_DIRECTION', '(left|right|up|down|le?|ri?|up?|do?)?'),
        new RegexLeaf(1, 'ARROW_STYLE1', `(?:\\[(${LINE_STYLE})\\])?`),
        new RegexLeaf(1, 'ARROW_BODY1', '(-+)'),
        new RegexLeaf(1, 'ARROW_CROSS_START', '(x)?'),
      ),
      RegexLeaf.spaceZeroOrMore(),
      CommandLinkStateCommon.getStatePattern('ENT1'),
      RegexLeaf.spaceZeroOrMore(),
      CommandLinkStateCommon.getLinkStereotypePattern(),
      new RegexOptional(
        new RegexConcat(new RegexLeaf(':'), RegexLeaf.spaceZeroOrMore(), new RegexLeaf(1, 'LABEL', '(.+)')),
      ),
      RegexLeaf.end(),
    );
  }

  /** @see CommandLinkStateReverse.java:85-88 */
  protected override getDefaultDirection(): Direction | undefined {
    return Direction.LEFT;
  }
}
