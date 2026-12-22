/**
 * The config line of every `colors.graph` field (#312), by the rule of `theme-config-fields.ts`. A `classCascade*`
 * field is the declaration `style-map-cascade-color.ts` and its siblings read it from.
 */
import type { PairLine, Selector, TableOf } from './theme-config-line.js';
import type { ThemeGraphColors } from './theme-graph-colors.js';

const CLASS = ['classDiagram', 'class'] as const;
const CLASS_HEADER = [...CLASS, 'header'] as const;
const CLASS_GENERIC = [...CLASS, 'generic'] as const;
const CLASS_QUALIFIED = [...CLASS, 'qualified'] as const;
const STATE = ['stateDiagram', 'state'] as const;
const STATE_ARROW = ['stateDiagram', 'arrow'] as const;

/** The value of one field, whose own fields a nested table has to cover. */
type Fields<K extends keyof ThemeGraphColors> = NonNullable<ThemeGraphColors[K]>;
/** A part of the table of `colors.graph`: a key that is no field of it does not compile. */
type GraphPart = Partial<TableOf<ThemeGraphColors>>;

const faces = <B extends string, I extends string>(
  bold: B,
  italic: I,
  line: { skinparam: string } | { style: Selector },
): PairLine<B, I, 'face'> => ({
  pair: [bold, italic],
  join: 'face',
  line: 'style' in line ? { ...line, property: 'FontStyle' } : line,
});

/** `colors.graph.classTagCascade[tag]`. */
const CLASS_TAG = {
  background: { style: [], property: 'BackGroundColor' },
  border: { style: [], property: 'LineColor' },
  fontColor: { style: [], property: 'FontColor' },
  hyperlinkColor: { style: [], property: 'HyperLinkColor' },
  roundCorner: { style: [], property: 'RoundCorner', as: 'number' },
  fontBold: faces('fontBold', 'fontItalic', { style: [] }),
  fontItalic: faces('fontBold', 'fontItalic', { style: [] }),
} satisfies TableOf<Fields<'classTagCascade'>[string]>;

/** `colors.graph.arrowTagCascade[tag]`. */
const CLASS_ARROW_TAG = {
  color: { style: [], property: 'LineColor' },
  thickness: { style: [], property: 'LineThickness', as: 'number' },
} satisfies TableOf<Fields<'arrowTagCascade'>[string]>;

/**
 * `colors.graph.stateArrowTagCascade[tag]` and `descriptionArrowTagCascade[tag]`, which also have the label's colour.
 */
const ARROW_TAG = {
  ...CLASS_ARROW_TAG,
  fontColor: { style: [], property: 'FontColor' },
} satisfies TableOf<Fields<'stateArrowTagCascade'>[string]> & TableOf<Fields<'descriptionArrowTagCascade'>[string]>;

const ACTIVITY_FIELDS = {
  background: { skinparam: 'activityBackgroundColor' },
  border: { skinparam: 'activityBorderColor' },
  barColor: { skinparam: 'activityBarColor' },
  diamondBackground: { skinparam: 'activityDiamondBackgroundColor' },
  diamondBorder: { skinparam: 'activityDiamondBorderColor' },
  startColor: { skinparam: 'activityStartColor' },
  endColor: { skinparam: 'activityEndColor' },
  // Every circle, so before `activityEndColor`, which is one of them (`FromSkinparamToStyle.java:132`).
  circleInk: { style: ['activityDiagram', 'circle'], property: 'LineColor', generic: true },
  circleStyle: { unmapped: 'object' }, // what `activity-circle-style.ts` computes from the document
  swimlaneBorder: { skinparam: 'swimlaneBorderColor' },
  swimlaneHeaderBackground: { skinparam: 'swimlaneTitleBackgroundColor' },
  swimlaneBorderThickness: { skinparam: 'swimlaneBorderThickness', as: 'number' },
  swimlaneTitleFontColor: { skinparam: 'swimlaneTitleFontColor' },
  swimlaneTitleFontSize: { skinparam: 'swimlaneTitleFontSize', as: 'number' },
} satisfies TableOf<Fields<'activity'>>;

const HIGHLIGHT_CLASS = {
  background: { style: [], property: 'BackGroundColor' },
  fontColor: { style: [], property: 'FontColor' },
  fontBold: faces('fontBold', 'fontItalic', { style: [] }),
  fontItalic: faces('fontBold', 'fontItalic', { style: [] }),
} satisfies TableOf<NonNullable<Fields<'json'>['highlightClasses']>[string]>;

/** `TextBlockJson.java:138-146`, `JsonDiagram`'s arrows; hcl is a `yamlDiagram` (`DiagramType.java:268-269`). */
const JSON_DIAGRAMS = 'jsonDiagram, yamlDiagram';
const JSON_NODE = [JSON_DIAGRAMS, 'node'] as const;
const JSON_ARROW = [JSON_DIAGRAMS, 'arrow'] as const;
const JSON_HEADER = [...JSON_NODE, 'header'] as const;
const JSON_SEPARATOR = [...JSON_NODE, 'separator'] as const;
const JSON_HIGHLIGHT = [...JSON_NODE, 'highlight'] as const;

const JSON_FIELDS = {
  keyText: { unmapped: 'string' }, // upstream has one FontColor per node, so none of the five has a declaration
  stringValue: { unmapped: 'string' },
  numberValue: { unmapped: 'string' },
  booleanValue: { unmapped: 'string' },
  nullValue: { unmapped: 'string' },
  background: { style: JSON_NODE, property: 'BackGroundColor' },
  border: { style: JSON_NODE, property: 'LineColor' },
  headerBackground: { style: JSON_HEADER, property: 'BackGroundColor' },
  highlightBackground: { style: JSON_HIGHLIGHT, property: 'BackGroundColor' },
  arrowColor: { style: JSON_ARROW, property: 'LineColor' },
  headerFontBold: { style: JSON_HEADER, property: 'FontStyle', as: 'bold' },
  roundCorner: { style: JSON_NODE, property: 'RoundCorner', as: 'number' },
  maximumWidth: { style: JSON_NODE, property: 'MaximumWidth', as: 'number' },
  textAlign: { style: JSON_NODE, property: 'HorizontalAlignment' },
  nodeLineThickness: { style: JSON_NODE, property: 'LineThickness', as: 'number' },
  nodeFontColor: { style: JSON_NODE, property: 'FontColor' },
  nodeFontSize: { style: JSON_NODE, property: 'FontSize', as: 'number' },
  nodeFontFamily: { style: JSON_NODE, property: 'FontName' },
  nodeFontBold: faces('nodeFontBold', 'nodeFontItalic', { style: JSON_NODE }),
  nodeFontItalic: faces('nodeFontBold', 'nodeFontItalic', { style: JSON_NODE }),
  nodeLineDasharray: { style: JSON_NODE, property: 'LineStyle', as: 'dashArray' },
  arrowThickness: { style: JSON_ARROW, property: 'LineThickness', as: 'number' },
  arrowDasharray: { style: JSON_ARROW, property: 'LineStyle', as: 'dashArray' },
  separatorColor: { style: JSON_SEPARATOR, property: 'LineColor' },
  separatorThickness: { style: JSON_SEPARATOR, property: 'LineThickness', as: 'number' },
  separatorDasharray: { style: JSON_SEPARATOR, property: 'LineStyle', as: 'dashArray' },
  highlightFontColor: { style: JSON_HIGHLIGHT, property: 'FontColor' },
  highlightFontBold: faces('highlightFontBold', 'highlightFontItalic', { style: JSON_HIGHLIGHT }),
  highlightFontItalic: faces('highlightFontBold', 'highlightFontItalic', { style: JSON_HIGHLIGHT }),
  highlightClasses: { style: JSON_HIGHLIGHT, each: 'tag', fields: HIGHLIGHT_CLASS },
} satisfies TableOf<Fields<'json'>>;

const classFace = <K extends 'class' | 'classAttribute' | 'classStereotype'>(key: K) =>
  faces(`${key}FontBold` as const, `${key}FontItalic` as const, { skinparam: `${key}FontStyle` });
const CASCADE_FACE = faces('classCascadeFontBold', 'classCascadeFontItalic', { style: CLASS });
const HEADER_FACE = faces('classCascadeHeaderFontBold', 'classCascadeHeaderFontItalic', { style: CLASS_HEADER });
const CIRCLED_FACE = faces('circledCharacterFontBold', 'circledCharacterFontItalic', {
  skinparam: 'circledCharacterFontStyle',
});
const GUILLEMETS: PairLine<'guillemetStart', 'guillemetEnd', 'guillemets'> = {
  pair: ['guillemetStart', 'guillemetEnd'],
  join: 'guillemets',
  line: { skinparam: 'guillemet' },
};

const CLASS_FIELDS = {
  classBackground: { skinparam: 'classBackgroundColor' },
  classHeaderBackground: { skinparam: 'classHeaderBackgroundColor' },
  classBorder: { skinparam: 'classBorderColor' },
  classBorderThickness: { skinparam: 'classBorderThickness', as: 'number' },
  classBorderThicknessByStereo: { skinparam: 'classBorderThickness', each: 'stereotype', as: 'number' },
  classBorderColorByStereo: { skinparam: 'classBorderColor', each: 'stereotype' },
  classBackgroundColorByStereo: { skinparam: 'classBackgroundColor', each: 'stereotype' },
  classFontColorByStereo: { skinparam: 'classFontColor', each: 'stereotype' },
  classFontSizeByStereo: { skinparam: 'classFontSize', each: 'stereotype', as: 'number' },
  classAttributeFontSizeByStereo: { skinparam: 'classAttributeFontSize', each: 'stereotype', as: 'number' },
  classAttributeFontSize: { skinparam: 'classAttributeFontSize', as: 'number' },
  classAttributeFontFamily: { skinparam: 'classAttributeFontName' },
  classAttributeFontBold: classFace('classAttribute'),
  classAttributeFontItalic: classFace('classAttribute'),
  classFontSize: { skinparam: 'classFontSize', as: 'number' },
  classFontFamily: { skinparam: 'classFontName' },
  classFontBold: classFace('class'),
  classFontItalic: classFace('class'),
  classStereotypeFontSize: { skinparam: 'classStereotypeFontSize', as: 'number' },
  classStereotypeFontFamily: { skinparam: 'classStereotypeFontName' },
  classStereotypeFontBold: classFace('classStereotype'),
  classStereotypeFontItalic: classFace('classStereotype'),
  classCascadeBackground: { style: CLASS, property: 'BackGroundColor' },
  classCascadeBorder: { style: CLASS, property: 'LineColor' },
  classCascadeFontColor: { style: CLASS, property: 'FontColor' },
  classCascadeFontSize: { style: CLASS, property: 'FontSize', as: 'number' },
  classCascadeFontBold: CASCADE_FACE,
  classCascadeFontItalic: CASCADE_FACE,
  classCascadeLineThickness: { style: CLASS, property: 'LineThickness', as: 'number' },
  classCascadeMaximumWidth: { style: CLASS, property: 'MaximumWidth', as: 'number' },
  classCascadeHyperlinkColor: { style: CLASS, property: 'HyperLinkColor' },
  classCascadeHyperlinkUnderlineThickness: { style: CLASS, property: 'HyperlinkUnderlineThickness', as: 'number' },
  classCascadeRoundCorner: { skinparam: 'roundCorner', generic: true, as: 'number' }, // FromSkinparamToStyle.java:168, root
  classCascadeHeaderBackground: { style: CLASS_HEADER, property: 'BackGroundColor' },
  classCascadeHeaderFontColor: { style: CLASS_HEADER, property: 'FontColor' },
  classCascadeHeaderFontSize: { style: CLASS_HEADER, property: 'FontSize', as: 'number' },
  classCascadeHeaderFontBold: HEADER_FACE,
  classCascadeHeaderFontItalic: HEADER_FACE,
  classCascadeHeaderMaximumWidth: { style: CLASS_HEADER, property: 'MaximumWidth', as: 'number' },
  classCascadeHeaderHyperlinkColor: { style: CLASS_HEADER, property: 'HyperLinkColor' },
  classCascadeHeaderHyperlinkUnderlineThickness: {
    style: CLASS_HEADER,
    property: 'HyperlinkUnderlineThickness',
    as: 'number',
  },
  classCascadeQualifiedBackground: { style: CLASS_QUALIFIED, property: 'BackGroundColor' },
  classCascadeQualifiedBorder: { style: CLASS_QUALIFIED, property: 'LineColor' },
  classCascadeQualifiedFontColor: { style: CLASS_QUALIFIED, property: 'FontColor' },
  genericCascadeBackground: { style: CLASS_GENERIC, property: 'BackGroundColor' },
  genericCascadeBorder: { style: CLASS_GENERIC, property: 'LineColor' },
  classTagCascade: { style: CLASS, each: 'tag', fields: CLASS_TAG },
  classTagCascadeGenerations: { unmapped: 'object' }, // `build-theme.ts`'s own bookkeeping
  classBackgroundExplicit: { unmapped: 'boolean' }, // that a `skinparam classBackgroundColor` was seen
  classFontColorRelative: { unmapped: 'string' }, // the `#?dark:light` of a `skinparam classFontColor`, before it is resolved
  classCascadeArrowColor: { style: ['classDiagram', 'arrow'], property: 'LineColor' },
  arrowTagCascade: { style: ['classDiagram', 'arrow'], each: 'tag', fields: CLASS_ARROW_TAG },
} satisfies GraphPart;

const STATE_FIELDS = {
  stateBorderColorByStereo: { skinparam: 'stateBorderColor', each: 'stereotype' },
  stateBackgroundColorByStereo: { skinparam: 'stateBackgroundColor', each: 'stereotype' },
  stateFontColorByStereo: { skinparam: 'stateFontColor', each: 'stereotype' },
  stateFontSizeByStereo: { skinparam: 'stateFontSize', each: 'stereotype', as: 'number' },
  stateArrowLineColor: { style: STATE_ARROW, property: 'LineColor' },
  stateArrowHeadColor: { style: STATE_ARROW, property: 'HeadColor' },
  stateArrowLineThickness: { style: STATE_ARROW, property: 'LineThickness', as: 'number' },
  stateArrowTagCascade: { style: STATE_ARROW, each: 'tag', fields: ARROW_TAG },
  stateMessageAlignment: { skinparam: 'stateMessageAlignment' },
  stateCascadeRoundCorner: { style: ['stateDiagram'], property: 'RoundCorner', as: 'number' },
  stateRoundCorner: { style: STATE, property: 'RoundCorner', as: 'number' },
  stateLineThickness: { style: STATE, property: 'LineThickness', as: 'number' },
  stateCircleStartLineThickness: {
    style: ['stateDiagram', 'circle', 'start'],
    property: 'LineThickness',
    as: 'number',
  },
  stateCircleEndLineThickness: { style: ['stateDiagram', 'circle', 'end'], property: 'LineThickness', as: 'number' },
  stateNameHyperlinkColor: { style: [...STATE, 'name'], property: 'HyperLinkColor' },
  stateNameHyperlinkUnderlineThickness: {
    style: [...STATE, 'name'],
    property: 'HyperlinkUnderlineThickness',
    as: 'number',
  },
  stateNameHorizontalAlignment: { style: [...STATE, 'name'], property: 'HorizontalAlignment' },
  stateDescriptionHyperlinkColor: { style: [...STATE, 'description'], property: 'HyperLinkColor' },
} satisfies GraphPart;

const SHARED_FIELDS = {
  interfaceBackground: { skinparam: 'interfaceBackgroundColor' },
  enumBackground: { skinparam: 'enumBackgroundColor' },
  actorStroke: { skinparam: 'actorBorderColor' },
  actorFill: { style: ['actor'], property: 'BackGroundColor' },
  usecaseFill: { style: ['usecase'], property: 'BackGroundColor' },
  edgeLabel: { unmapped: 'string' }, // upstream has the arrow's font only
  packageBackground: { skinparam: 'packageBackgroundColor' },
  packageBorder: { skinparam: 'packageBorderColor' },
  packageBorderThickness: { skinparam: 'packageBorderThickness', as: 'number' },
  partitionBackground: { skinparam: 'partitionBackgroundColor' },
  partitionBorder: { skinparam: 'partitionBorderColor' },
  partitionFontColor: { skinparam: 'partitionFontColor' },
  partitionFontSize: { skinparam: 'partitionFontSize', as: 'number' },
  activityBarColorByStereo: { skinparam: 'activityBarColor', each: 'stereotype' },
  activityBarForkColor: { style: ['activityBar', '.fork'], property: 'BackGroundColor' },
  activityBarJoinColor: { style: ['activityBar', '.join'], property: 'BackGroundColor' },
  rootElementBackground: { style: ['element'], property: 'BackGroundColor', generic: true },
  arrowThickness: { skinparam: 'arrowThickness', as: 'number' },
  arrowFontSize: { skinparam: 'arrowFontSize', as: 'number' },
  arrowFontFamily: { skinparam: 'arrowFontName' },
  arrowFontStyle: { skinparam: 'arrowFontStyle' },
  arrowFontColor: { skinparam: 'arrowFontColor' },
  descriptionCascadeArrowColor: { style: ['componentDiagram', 'arrow'], property: 'LineColor' },
  descriptionArrowTagCascade: { style: ['componentDiagram', 'arrow'], each: 'tag', fields: ARROW_TAG },
  noteCascadeMaximumWidth: { style: ['note'], property: 'MaximumWidth', as: 'number' },
  noteCascadeFontColor: { style: ['note'], property: 'FontColor' },
  noteCascadeBorder: { style: ['note'], property: 'LineColor' },
  noteCascadeLineThickness: { style: ['note'], property: 'LineThickness', as: 'number' },
  noteCascadeHyperlinkColor: { style: ['note'], property: 'HyperLinkColor' },
  noteCascadeHyperlinkUnderlineThickness: { style: ['note'], property: 'HyperlinkUnderlineThickness', as: 'number' },
  spotCascadeBackground: { style: ['spot'], property: 'BackGroundColor' },
  spotCascadeBorder: { style: ['spot'], property: 'LineColor' },
  spotCascadeFont: { style: ['spot'], property: 'FontColor' },
  guillemetStart: GUILLEMETS,
  guillemetEnd: GUILLEMETS,
  circledCharacterFontSize: { skinparam: 'circledCharacterFontSize', as: 'number' },
  circledCharacterRadius: { skinparam: 'circledCharacterRadius', as: 'number' },
  circledCharacterFontFamily: { skinparam: 'circledCharacterFontName' },
  circledCharacterFontBold: CIRCLED_FACE,
  circledCharacterFontItalic: CIRCLED_FACE,
  monospacedFontName: { skinparam: 'defaultMonospacedFontName' },
  pathHoverColor: { skinparam: 'pathHoverColor' },
  diagramBorderColor: { skinparam: 'diagramBorderColor' },
  diagramBorderThickness: { skinparam: 'diagramBorderThickness', as: 'number' },
  diagramBorderRoundCorner: { skinparam: 'diagramBorderRoundCorner', as: 'number' },
  iconPrivateColor: { skinparam: 'iconPrivateColor' },
  iconPrivateBackgroundColor: { skinparam: 'iconPrivateBackgroundColor' },
  iconPackageColor: { skinparam: 'iconPackageColor' },
  iconPackageBackgroundColor: { skinparam: 'iconPackageBackgroundColor' },
  iconProtectedColor: { skinparam: 'iconProtectedColor' },
  iconProtectedBackgroundColor: { skinparam: 'iconProtectedBackgroundColor' },
  iconPublicColor: { skinparam: 'iconPublicColor' },
  iconPublicBackgroundColor: { skinparam: 'iconPublicBackgroundColor' },
  visibilityIconLineCascade: { style: ['visibilityIcon'], property: 'LineColor', each: 'name' },
  visibilityIconBackgroundCascade: { style: ['visibilityIcon'], property: 'BackGroundColor', each: 'name' },
} satisfies GraphPart;

/** The two nested objects, each with the table of its own type. */
const NESTED_FIELDS = {
  activity: { fields: ACTIVITY_FIELDS },
  json: { fields: JSON_FIELDS },
} satisfies { readonly [K in 'activity' | 'json']: { readonly fields: TableOf<Fields<K>> } };

export const GRAPH_FIELDS: TableOf<ThemeGraphColors> = {
  ...SHARED_FIELDS,
  ...CLASS_FIELDS,
  ...STATE_FIELDS,
  ...NESTED_FIELDS,
};
