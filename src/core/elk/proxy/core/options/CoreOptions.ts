import { ELK_OPTION_TYPE, elkProperty } from '../../../elk-object.js';

/**
 * The `org.eclipse.elk.core.options.CoreOptions` fields upstream reflects, in
 * upstream's declaration order. Each carries ELK's option id and its
 * `LayoutOptionData.Type`, both read off the option's declaration in ELK's
 * `Core.melk`, the source `CoreOptions.java` is generated from
 * (`~/git/knowvah/elk/plugins/org.eclipse.elk.core/src/org/eclipse/elk/core/Core.melk`,
 * line cited per field).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/core/options/CoreOptions.java:5-23
 */
export const CoreOptions = {
  /** Core.melk:225, `Direction` */
  DIRECTION: elkProperty('DIRECTION', 'org.eclipse.elk.direction', ELK_OPTION_TYPE.ENUM),
  /** Core.melk:700 (group `edgeLabels`, :690), `boolean` */
  EDGE_LABELS_INLINE: elkProperty('EDGE_LABELS_INLINE', 'org.eclipse.elk.edgeLabels.inline', ELK_OPTION_TYPE.BOOLEAN),
  /** Core.melk:626 (group `nodeSize`, :624), `EnumSet<SizeConstraint>` */
  NODE_SIZE_CONSTRAINTS: elkProperty(
    'NODE_SIZE_CONSTRAINTS',
    'org.eclipse.elk.nodeSize.constraints',
    ELK_OPTION_TYPE.ENUMSET,
  ),
  /** Core.melk:254, `HierarchyHandling` */
  HIERARCHY_HANDLING: elkProperty('HIERARCHY_HANDLING', 'org.eclipse.elk.hierarchyHandling', ELK_OPTION_TYPE.ENUM),
  /** Core.melk:692 (group `edgeLabels`, :690), `EdgeLabelPlacement` */
  EDGE_LABELS_PLACEMENT: elkProperty(
    'EDGE_LABELS_PLACEMENT',
    'org.eclipse.elk.edgeLabels.placement',
    ELK_OPTION_TYPE.ENUM,
  ),
  /** Core.melk:1041 (group `edge`, :1029), `EdgeType` */
  EDGE_TYPE: elkProperty('EDGE_TYPE', 'org.eclipse.elk.edge.type', ELK_OPTION_TYPE.ENUM),
  /** Core.melk:532 (group `nodeLabels`, :522), `EnumSet<NodeLabelPlacement>` */
  NODE_LABELS_PLACEMENT: elkProperty(
    'NODE_LABELS_PLACEMENT',
    'org.eclipse.elk.nodeLabels.placement',
    ELK_OPTION_TYPE.ENUMSET,
  ),
  /** Core.melk:636 (group `nodeSize`, :624), `EnumSet<SizeOptions>` */
  NODE_SIZE_OPTIONS: elkProperty('NODE_SIZE_OPTIONS', 'org.eclipse.elk.nodeSize.options', ELK_OPTION_TYPE.ENUMSET),
  /** Core.melk:269, `ElkPadding` */
  PADDING: elkProperty('PADDING', 'org.eclipse.elk.padding', ELK_OPTION_TYPE.OBJECT),
} as const;
