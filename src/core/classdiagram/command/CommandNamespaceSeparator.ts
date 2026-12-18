import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOr } from '../../regex/RegexOr.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';

/** The `TitledDiagram` member `executeArg` calls. */
export interface NamespaceSeparatorTarget {
  setNamespaceSeparator(namespaceSeparator: string | undefined): void;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:95 */
const SEPARATOR_CHAR_DOUBLE = '[\\\\]{2}|::';
/** `:` is allowed as a single-character separator here, and a single backslash too. @see CommandNamespaceSeparator.java:59-67 */
const SEPARATOR_CHAR_SINGLE = '[^%pLN%s_$#{}<>%g]';
/** @see CommandNamespaceSeparator.java:68-69 */
const SEPARATOR = `((?:none|null)|${SEPARATOR_CHAR_DOUBLE}|${SEPARATOR_CHAR_SINGLE})`;

/** `"none".equalsIgnoreCase(s) || "null".equalsIgnoreCase(s)`. */
function isDisabled(separator: string): boolean {
  return /^(?:none|null)$/i.test(separator);
}

/**
 * `set separator X` / `set namespaceSeparator X`: what splits an element name into nested namespaces; `none` or
 * `null` disables the split.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandNamespaceSeparator.java:53-118
 */
export class CommandNamespaceSeparator<
  S extends NamespaceSeparatorTarget = NamespaceSeparatorTarget,
> extends SingleLineCommand2<S> {
  /** @see CommandNamespaceSeparator.java:71-73 */
  public constructor() {
    super(CommandNamespaceSeparator.getRegexConcat());
  }

  /** @see CommandNamespaceSeparator.java:75-86 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandNamespaceSeparator',
      RegexLeaf.start(),
      new RegexLeaf('set'),
      RegexLeaf.spaceOneOrMore(),
      new RegexOr(new RegexLeaf('separator'), new RegexLeaf('namespaceseparator')),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'SEPARATOR', SEPARATOR),
      RegexLeaf.end(),
    );
  }

  /** @see CommandNamespaceSeparator.java:88-99 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const separator = arg.get('SEPARATOR', 0)!;
    if (isDisabled(separator))
      return 'Disabling the namespace separator: element names are no longer split into namespaces';

    return `Setting the namespace separator to '${separator}'`;
  }

  /** @see CommandNamespaceSeparator.java:101-111 */
  protected override executeArg(
    diagram: S,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const s = arg.get('SEPARATOR', 0)!;
    diagram.setNamespaceSeparator(isDisabled(s) ? undefined : s);
    return CommandExecutionResult.ok();
  }
}
