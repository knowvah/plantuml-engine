/**
 * The merged style of a member row's visibility icon: `modifier.getStyleSignature()` on the diagram's builder. The
 * header's own icon, a package title's and a link label's are `Rose`'s settings instead (`EntityImageClassHeader.java:111-112`,
 * `ClusterHeader.java:132-133`, `SvekEdge.java:366-367`), and stay on the theme.
 *
 * Upstream reads it where the row is drawn: `cucadiagram/MethodsOrFieldsArea.java:340-368`.
 */
import type { Paint } from '../../core/paint.js';
import { VisibilityModifier } from '../../core/skin/VisibilityModifier.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../core/style/StyledQuery.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier, Visibility } from './ast.js';
import { styledPaint } from './class-image-style.js';
import { diagramBuilderOf } from './class-style-builders.js';

/** One merged style per visibility character. A page's classifiers share one record: they share the diagram's builder. */
export type MemberIconStyles = Partial<Readonly<Record<Visibility, StyledQuery>>>;

/** A field and a method share a signature (`VisibilityModifier.java:337-351`). */
const MODIFIERS: Readonly<Record<Visibility, VisibilityModifier>> = {
  '+': VisibilityModifier.PUBLIC_METHOD,
  '-': VisibilityModifier.PRIVATE_METHOD,
  '#': VisibilityModifier.PROTECTED_METHOD,
  '~': VisibilityModifier.PACKAGE_PRIVATE_METHOD,
  '*': VisibilityModifier.IE_MANDATORY,
};

function memberIconStylesOf(builder: StyleBuilder): MemberIconStyles {
  const out: Partial<Record<Visibility, StyledQuery>> = {};
  for (const [icon, modifier] of Object.entries(MODIFIERS) as [Visibility, VisibilityModifier][]) {
    const styled = styledQueryOf(builder, modifier.getStyleSignature());
    if (styled !== undefined) out[icon] = styled;
  }
  return out;
}

/** Stores the {@link MemberIconStyles} on each classifier that has members. */
export function annotateMemberIconStyles(classifiers: readonly Classifier[]): void {
  const byBuilder = new Map<StyleBuilder, MemberIconStyles>();
  for (const classifier of classifiers) {
    const builder = classifier.members.length === 0 ? undefined : diagramBuilderOf(classifier);
    if (builder === undefined) continue;
    const styles = byBuilder.get(builder) ?? memberIconStylesOf(builder);
    byBuilder.set(builder, styles);
    classifier.memberIconStyles = styles;
  }
}

/** The icon's `LineColor` and `BackGroundColor` (`MethodsOrFieldsArea.java:360-366`); `legacy` is the flat path's pair. */
export function memberIconColors(
  styled: StyledQuery | undefined,
  theme: Theme | undefined,
  legacy: { line: Paint; background: Paint },
): { line: Paint; background: Paint } {
  if (theme === undefined) return legacy;
  return {
    line: styledPaint(styled, 'LineColor', theme, legacy.line),
    background: styledPaint(styled, 'BackGroundColor', theme, legacy.background),
  };
}
