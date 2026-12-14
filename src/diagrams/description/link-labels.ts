/**
 * Labels: what a link line's `: label` gives. Quoted ends embedded in it become the link's quantifiers when the arrow
 * has
 * none, one pair of quotes around the rest is dropped, and a `<`/`>` at either end is taken off as the link's arrow.
 *
 * `FIRST_ROLE`/`SECOND_ROLE` have no group in `CommandLinkElement`'s grammar, so the roles are always null here.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/Labels.java:46-133
 */
import type { LinkArrow } from '../../core/abel/LinkArrow.js';
import { compileInternal } from '../../core/regex/Pattern2.js';
import { trin } from '../../core/string-utils-trim.js';
import { StringWithArrow } from '../../core/svek/string-with-arrow.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../core/url/Url.js';

/** @see Labels.java:74-76 */
const BOTH_LABELS = compileInternal('^[%g]([^%g]+)[%g]([^%g]+)[%g]([^%g]+)[%g]$');
const FIRST_LABEL_ONLY = compileInternal('^[%g]([^%g]+)[%g]([^%g]+)$');
const SECOND_LABEL_ONLY = compileInternal('^([^%g]+)[%g]([^%g]+)[%g]$');

/** The link-line groups the constructor reads. */
export interface LabelGroups {
  readonly firstLabel?: string | undefined;
  readonly secondLabel?: string | undefined;
  readonly label?: string | undefined;
}

/** `trin(eventuallyRemoveStartingAndEndingDoubleQuote(trin(s)))` over the text between the quoted ends. */
function cleanMiddle(s: string): string {
  return trin(eventuallyRemoveStartingAndEndingDoubleQuote(trin(s)));
}

/** @see Labels.java:46-133 */
export class Labels {
  private firstLabel: string | undefined;
  private secondLabel: string | undefined;
  private readonly stringWithArrow: StringWithArrow;

  /** @see Labels.java:54-66 */
  constructor(arg: LabelGroups) {
    this.firstLabel = arg.firstLabel;
    this.secondLabel = arg.secondLabel;
    this.stringWithArrow = new StringWithArrow(arg.label === undefined ? undefined : this.init(arg.label));
  }

  /** @see Labels.java:78-103 */
  private init(labelLink: string): string {
    if (this.firstLabel === undefined && this.secondLabel === undefined) {
      const m1 = BOTH_LABELS.exec(labelLink);
      if (m1 !== null) {
        this.firstLabel = m1[1]!;
        this.secondLabel = m1[3]!;
        return cleanMiddle(m1[2]!);
      }
      const m2 = FIRST_LABEL_ONLY.exec(labelLink);
      if (m2 !== null) {
        this.firstLabel = m2[1]!;
        return cleanMiddle(m2[2]!);
      }
      const m3 = SECOND_LABEL_ONLY.exec(labelLink);
      if (m3 !== null) {
        this.secondLabel = m3[2]!;
        return cleanMiddle(m3[1]!);
      }
    }
    return eventuallyRemoveStartingAndEndingDoubleQuote(labelLink, '"');
  }

  /** @see Labels.java:105-107 */
  getFirstLabel(): string | undefined {
    return this.firstLabel;
  }

  /** @see Labels.java:109-111 */
  getSecondLabel(): string | undefined {
    return this.secondLabel;
  }

  /** @see Labels.java:121-123 */
  getLabelLink(): string | undefined {
    return this.stringWithArrow.getLabel();
  }

  /** @see Labels.java:125-127 */
  getLinkArrow(): LinkArrow {
    return this.stringWithArrow.getLinkArrow();
  }
}
