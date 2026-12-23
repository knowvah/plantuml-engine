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
