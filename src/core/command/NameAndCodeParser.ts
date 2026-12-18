import type { IRegex } from '../regex/IRegex.js';
import { RegexConcat } from '../regex/RegexConcat.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import { RegexOr } from '../regex/RegexOr.js';

/** @see NameAndCodeParser.java:46 */
const DISPLAY = '[%g]([^%g]*)[%g]';
/** @see NameAndCodeParser.java:49 */
const CODE = '[^%s{}%g<>]+';

/**
 * `"display" as code`, `code as "display"`, `code`, or a quoted code. The generic and class forms
 * (`nameAndCodeForClassWithGeneric`, `codeForClass`, `codeWithMemberForClass`) come with the class step of #300.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/command/NameAndCodeParser.java:71-90
 */
export function nameAndCode(): IRegex {
  return new RegexOr(
    new RegexConcat(
      new RegexLeaf(1, 'DISPLAY1', DISPLAY),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('as'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'CODE1', '(' + CODE + ')'),
    ),
    new RegexConcat(
      new RegexLeaf(1, 'CODE2', '(' + CODE + ')'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('as'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'DISPLAY2', DISPLAY),
    ),
    new RegexLeaf(1, 'CODE3', '(' + CODE + ')'),
    new RegexLeaf(1, 'CODE4', '[%g]([^%g]+)[%g]'),
  );
}
