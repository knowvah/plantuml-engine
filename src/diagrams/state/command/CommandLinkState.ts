import { LINE_STYLE } from '../../../core/link-style-regex.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../core/regex/RegexOptional.js';
import { CommandLinkStateCommon } from './CommandLinkStateCommon.js';

/**
 * `A --> B : label`: a transition drawn from left to right in the source.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkState.java:47-83
 */
export class CommandLinkState extends CommandLinkStateCommon {
  /** @see CommandLinkState.java:49-51 */
  public constructor() {
    super(CommandLinkState.getRegex());
  }

  /** @see CommandLinkState.java:58-81 */
  private static getRegex(): IRegex {
    return RegexConcat.build(
      'CommandLinkState',
      RegexLeaf.start(),
      CommandLinkStateCommon.getStatePattern('ENT1'),
      RegexLeaf.spaceZeroOrMore(),
      new RegexConcat(
        new RegexLeaf(1, 'ARROW_CROSS_START', '(x)?'),
        new RegexLeaf(1, 'ARROW_BODY1', '(-+)'),
        new RegexLeaf(1, 'ARROW_STYLE1', `(?:\\[(${LINE_STYLE})\\])?`),
        new RegexLeaf(1, 'ARROW_DIRECTION', '(left|right|up|down|le?|ri?|up?|do?)?'),
        new RegexLeaf(1, 'ARROW_STYLE2', `(?:\\[(${LINE_STYLE})\\])?`),
        new RegexLeaf(1, 'ARROW_BODY2', '(-*)'),
        new RegexLeaf('\\>'),
        new RegexLeaf(1, 'ARROW_CIRCLE_END', '(o[%s]+)?'),
      ),
      RegexLeaf.spaceZeroOrMore(),
      CommandLinkStateCommon.getStatePattern('ENT2'),
      RegexLeaf.spaceZeroOrMore(),
      CommandLinkStateCommon.getLinkStereotypePattern(),
      new RegexOptional(
        new RegexConcat(new RegexLeaf(':'), RegexLeaf.spaceZeroOrMore(), new RegexLeaf(1, 'LABEL', '(.+)')),
      ),
      RegexLeaf.end(),
    );
  }
}
