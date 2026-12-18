import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOptional } from '../../regex/RegexOptional.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../url/Url.js';
import { MANDATORY, URL_KEY, UrlBuilder } from '../../url/UrlBuilder.js';
import { UrlMode } from '../../url/UrlMode.js';
import type { AbstractEntityDiagram } from '../AbstractEntityDiagram.js';

/** The `topurl` skin parameter. @see CommandUrl.java:103 */
const TOP_URL_KEY = 'topurl';

/**
 * `url for A is [[http://x.com]]`: a link on an element that already exists.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandUrl.java:59-114
 */
export class CommandUrl extends SingleLineCommand2<AbstractEntityDiagram> {
  /** @see CommandUrl.java:63-65 */
  public constructor() {
    super(CommandUrl.getRegexConcat());
  }

  /** @see CommandUrl.java:67-80 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandUrl',
      RegexLeaf.start(),
      new RegexLeaf('url'),
      RegexLeaf.spaceZeroOrMore(),
      new RegexOptional(new RegexLeaf('of|for')),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'CODE', '([%pLN_.]+|[%g][^%g]+[%g])'),
      RegexLeaf.spaceOneOrMore(),
      new RegexOptional(new RegexLeaf('is')),
      RegexLeaf.spaceZeroOrMore(),
      MANDATORY,
      RegexLeaf.end(),
    );
  }

  /** @see CommandUrl.java:82-89 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const code = eventuallyRemoveStartingAndEndingDoubleQuote(arg.get('CODE', 0)!);
    return `Attaching a URL link to '${code}': ${arg.get(URL_KEY, 0)!}`;
  }

  /** @see CommandUrl.java:91-107 */
  protected override executeArg(
    diagram: AbstractEntityDiagram,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const idShort = arg.get('CODE', 0)!;

    const quark = diagram.quarkInContext(true, diagram.cleanId(idShort) as string);
    const entity = quark.getData();
    if (entity === undefined) return CommandExecutionResult.error(quark.getName() + ' does not exist');

    const urlString = arg.get(URL_KEY, 0)!;

    const urlBuilder = new UrlBuilder(diagram.getSkinParam().getValue(TOP_URL_KEY), UrlMode.STRICT);
    const url = urlBuilder.getUrl(urlString);
    // `MANDATORY` is the pattern `getUrl` applies, so a matched `URL` group always builds one.
    if (url !== null) entity.addUrl(url);
    return CommandExecutionResult.ok();
  }
}
