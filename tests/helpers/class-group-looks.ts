/** What a class diagram's group reads when it has no merged styles: the theme's answers, as hand-built geometry draws. */
import { namespaceLooks } from '../../src/diagrams/class/class-group-looks.js';
import type { GroupTitle } from '../../src/diagrams/class/class-group-title.js';
import type { FontConfiguration } from '../../src/core/klimt/shape/UText.js';
import type { Theme } from '../../src/core/theme.js';

export function titleOf(theme: Theme, usymbol?: string): GroupTitle {
  return namespaceLooks(usymbol === undefined ? {} : { usymbol }, theme).title;
}

export function titleFontOf(theme: Theme): FontConfiguration {
  return titleOf(theme).font;
}
