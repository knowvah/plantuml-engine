/**
 * The config line of every `Theme` field outside `colors.graph` and `colors.elements` (#312). A skinparam key is the
 * one whose handler writes the field (`skinparam-key-handlers-table-{a,b,c}.ts`); a field no handler writes is the
 * `<style>` declaration its readers' signature merges. `generic`: the line reaches `root` or every element
 * (`FromSkinparamToStyle.java:102-265`), so it goes before the lines of one element.
 */
import type { ThemeColorFields } from './theme-colors-fields.js';
import { ELEMENT_FIELDS } from './theme-config-elements.js';
import type { TableOf } from './theme-config-line.js';
import type { Theme } from './theme.js';

type RootFields = Omit<Theme, 'colors' | 'sequence' | 'styleOverrides'>;

const CARDINALITY = ['arrow', 'cardinality']; // GraphvizImageBuilder.java:124-126

export const ROOT_FIELDS = {
  fontFamily: { skinparam: 'defaultFontName', generic: true }, // FromSkinparamToStyle.java:154, root
  fontSize: { skinparam: 'defaultFontSize', generic: true, as: 'number' }, // FromSkinparamToStyle.java:93, element
  defaultFontSize: { skinparam: 'defaultFontSize', generic: true, as: 'number' },
  cardinalityFontSize: { style: CARDINALITY, property: 'FontSize', as: 'number' },
  cardinalityFontFamily: { style: CARDINALITY, property: 'FontName' },
  cardinalityFontColor: { style: CARDINALITY, property: 'FontColor' },
  cardinalityFontStyle: { style: CARDINALITY, property: 'FontStyle' },
  // TextBlockExporter.java:510-516
  diagramMargin: { style: ['document'], property: 'Margin', as: 'margin', generic: true },
  linetype: { skinparam: 'linetype' },
  fixCircleLabelOverlapping: { skinparam: 'fixCircleLabelOverlapping', as: 'flag' },
  componentStyle: { skinparam: 'componentStyle' },
  conditionEndStyle: { skinparam: 'conditionEndStyle' },
  conditionStyle: { skinparam: 'conditionStyle' },
  actorStyle: { skinparam: 'actorStyle' },
  minimumWidth: { skinparam: 'minClassWidth', generic: true, as: 'number' }, // FromSkinparamToStyle.java:234, no SName
  monochrome: { skinparam: 'monochrome' },
  reverseColor: { skinparam: 'reverseColor' },
  stereotypeAlignment: { skinparam: 'stereotypeAlignment', generic: true }, // FromSkinparamToStyle.java:247, stereotype
  svgDimensionStyle: { skinparam: 'svgDimensionStyle', as: 'flag' },
  strictUml: { skinparam: 'style', as: 'strictUml' },
  genericDisplayOld: { skinparam: 'genericDisplay', as: 'genericDisplay' },
  footbox: { skinparam: 'footbox' },
  // `skinparam handwritten` draws a deprecation banner that names this line (CommandSkinParam.java:101-103).
  handwritten: { option: 'handwritten', as: 'flag' },
  shadowing: { skinparam: 'shadowing', generic: true, as: 'number' }, // FromSkinparamToStyle.java:324, root
  packageStyle: { skinparam: 'packageStyle' },
  dpi: { skinparam: 'dpi', as: 'number' },
  topurl: { skinparam: 'topurl' },
  lengthAdjust: { skinparam: 'lengthAdjust' },
  nodeSep: { skinparam: 'nodesep', as: 'number' },
  rankSep: { skinparam: 'ranksep', as: 'number' },
  wrapWidth: { skinparam: 'wrapWidth', generic: true, as: 'number' }, // FromSkinparamToStyle.java:243, element
  maxMessageSize: { skinparam: 'maxMessageSize', as: 'number' },
  sameClassWidth: { skinparam: 'sameClassWidth', as: 'flag' },
  classAttributeIconSize: { skinparam: 'classAttributeIconSize', as: 'number' },
  groupInheritance: { skinparam: 'groupInheritance', as: 'number' },
  tabSize: { skinparam: 'tabSize', as: 'number' },
  hyperlinkUnderline: { skinparam: 'hyperlinkUnderline', generic: true, as: 'flag' }, // FromSkinparamToStyle.java:246, root
  svgLinkTarget: { skinparam: 'svgLinkTarget' },
  preserveAspectRatio: { skinparam: 'preserveAspectRatio' },
  padding: { skinparam: 'padding', as: 'number' },
  swimlaneWidth: { skinparam: 'swimlaneWidth', as: 'swimlaneWidth' },
  swimlaneWrapTitleWidth: { skinparam: 'swimlaneWrapTitleWidth' },
  sprites: { unmapped: 'dropped' }, // the parsed registry of a document's `sprite` lines, not a value; a caller's is dropped
} satisfies TableOf<RootFields>;

/** No declaration reads either: `LivingSpaces.java:61-71`'s gap and the activation box's width are constants. */
export const SEQUENCE_FIELDS = {
  participantGap: { unmapped: 'number' },
  activationWidth: { unmapped: 'number' },
} satisfies TableOf<Theme['sequence']>;

export const COLOR_FIELDS = {
  text: { style: ['root'], property: 'FontColor', generic: true },
  border: { style: ['root'], property: 'LineColor', generic: true },
  // Read by activity's action and diamond boxes only, so not `root { BackGroundColor }`, which repaints every element.
  nodeBackground: { style: ['activityDiagram', 'activity'], property: 'BackGroundColor', generic: true },
  background: { skinparam: 'backgroundColor' },
  backgroundGradient: { skinparam: 'backgroundColor' },
  arrow: { style: ['arrow'], property: 'LineColor' },
  arrowHead: { style: ['arrow'], property: 'HeadColor' }, // Rainbow.java:84-95
  arrowLollipopColor: { skinparam: 'arrowLollipopColor' },
  noteBackground: { skinparam: 'noteBackgroundColor' },
  noteTagCascade: { style: ['note'], each: 'tag', fields: ELEMENT_FIELDS },
  showStereotypeByTag: { style: [], property: 'ShowStereotype', each: 'tag', as: 'flag' },
  note: { unmapped: 'string' }, // no element reads it
  divider: { unmapped: 'string' }, // no element reads it
  error: { unmapped: 'string' }, // the port's own error box
} satisfies TableOf<Omit<ThemeColorFields, 'graph' | 'elements'>>;
