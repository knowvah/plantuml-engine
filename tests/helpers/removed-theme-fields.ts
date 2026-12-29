/**
 * `Theme['colors']['graph']` members deleted by the maintainer's ruling on
 * #156 (option #1: "delete both fields and their writers"). Upstream has no
 * such field: a business actor/use case fills from its own
 * `{…, actor, business, title}` signature's `BackGroundColor`
 * (`svek/image/EntityImageDescription.java:143-152,164-166`). Absence pins in
 * `tests/unit/theme.test.ts` and `tests/unit/core/style-map-simple-fields.test.ts`
 * import this so the names appear once.
 */
export const REMOVED_BUSINESS_FILL_FIELDS = ['businessActorFill', 'businessUsecaseFill'] as const;

/**
 * `Theme['colors']['graph']` members deleted by the maintainer's ruling on #313 (option 2). Upstream has no such field:
 * each state and each link merges its own style (`svek/image/EntityImageStateCommon.java:63,92-107`,
 * `svek/SvekEdge.java:869-874,926`). A caller writes the same declaration through `styleOverrides`.
 */
export const REMOVED_STATE_STYLE_FIELDS = [
  'stateBorderColorByStereo',
  'stateBackgroundColorByStereo',
  'stateFontColorByStereo',
  'stateFontSizeByStereo',
  'stateArrowLineColor',
  'stateArrowHeadColor',
  'stateArrowLineThickness',
  'stateArrowTagCascade',
  'stateCascadeRoundCorner',
  'stateRoundCorner',
  'stateLineThickness',
  'stateCircleStartLineThickness',
  'stateCircleEndLineThickness',
  'stateNameHyperlinkColor',
  'stateNameHyperlinkUnderlineThickness',
  'stateNameHorizontalAlignment',
  'stateDescriptionHyperlinkColor',
  'descriptionCascadeArrowColor',
  'descriptionArrowTagCascade',
] as const;

/**
 * `Theme` members deleted with the user's go-ahead of 2026-12-29, as paths from the theme's root. None had a line in the
 * config tables (`theme-config-*.ts`) or a reader under `src`, and upstream has no such datum: a note, a divider and a
 * link label take their colour from their own merged style, a JSON node has one `FontColor` for all its text
 * (`jsondiagram/TextBlockJson.java:339`), and a class takes `skinparam classBackgroundColor` and an `automatic`
 * `classFontColor` through its style (`FromSkinparamToStyle.java:184,189`, `klimt/color/HColorAutomagic.java:40`).
 */
export const REMOVED_UNREAD_THEME_FIELDS = [
  'colors.note',
  'colors.divider',
  'colors.graph.edgeLabel',
  'colors.graph.classTagCascadeGenerations',
  'colors.graph.classBackgroundExplicit',
  'colors.graph.classFontColorRelative',
  'colors.graph.json.keyText',
  'colors.graph.json.stringValue',
  'colors.graph.json.numberValue',
  'colors.graph.json.booleanValue',
  'colors.graph.json.nullValue',
] as const;
