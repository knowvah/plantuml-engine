/**
 * StyleQueries — the selectors upstream centralised in 8a92b93099e: every
 * frequently used {@link StyleQuery}, one constant per element kind, in
 * StyleQueries.java declaration order, names unchanged. Exported as one
 * frozen object so callers write `StyleQueries.ARROW` as the Java does.
 *
 * Generated mechanically from StyleQueries.java (170 members); the unit test
 * re-reads the Java and checks every member's atoms.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQueries.java
 */
import { StyleQuery } from './StyleQuery.js';

const ROOT = StyleQuery.of3('root'); // StyleQueries.java:40
const DOCUMENT = ROOT.add('document'); // StyleQueries.java:42
const DOCUMENT_CAPTION = DOCUMENT.add('caption'); // StyleQueries.java:44
const DOCUMENT_FOOTER = DOCUMENT.add('footer'); // StyleQueries.java:46
const DOCUMENT_HEADER = DOCUMENT.add('header'); // StyleQueries.java:48
const DOCUMENT_MAINFRAME = DOCUMENT.add('mainframe'); // StyleQueries.java:50
const DOCUMENT_TITLE = DOCUMENT.add('title'); // StyleQueries.java:52
const ELEMENT = ROOT.add('element'); // StyleQueries.java:54
const ACTIVITYDIAG = ELEMENT.add('activityDiagram'); // StyleQueries.java:56
const ACTIVITYDIAG_ACTIVITY = ACTIVITYDIAG.add('activity'); // StyleQueries.java:58
const ACTIVITYDIAG_ACTIVITYBAR = ACTIVITYDIAG.add('activityBar'); // StyleQueries.java:60
const ACTIVITYDIAG_ACTIVITY_ARROW = ACTIVITYDIAG.add('activity', 'arrow'); // StyleQueries.java:62
const ACTIVITYDIAG_ACTIVITY_DIAMOND = ACTIVITYDIAG.add('activity', 'diamond'); // StyleQueries.java:64
const ACTIVITYDIAG_ARROW = ACTIVITYDIAG.add('arrow'); // StyleQueries.java:66
const ACTIVITYDIAG_CIRCLE = ACTIVITYDIAG.add('circle'); // StyleQueries.java:68
const ACTIVITYDIAG_CIRCLE_END = ACTIVITYDIAG.add('circle', 'end'); // StyleQueries.java:70
const ACTIVITYDIAG_CIRCLE_SPOT = ACTIVITYDIAG.add('circle', 'spot'); // StyleQueries.java:72
const ACTIVITYDIAG_CIRCLE_START = ACTIVITYDIAG.add('circle', 'start'); // StyleQueries.java:74
const ACTIVITYDIAG_CIRCLE_STOP = ACTIVITYDIAG.add('circle', 'stop'); // StyleQueries.java:76
const ACTIVITYDIAG_GOTO = ACTIVITYDIAG.add('goto_'); // StyleQueries.java:78
const ACTIVITYDIAG_GROUP = ACTIVITYDIAG.add('group'); // StyleQueries.java:80
const ACTIVITYDIAG_NOTE = ACTIVITYDIAG.add('note'); // StyleQueries.java:82
const ACTIVITYDIAG_SWIMLANE = ACTIVITYDIAG.add('swimlane'); // StyleQueries.java:84
const ACTOR_BUSINESS_TITLE = ELEMENT.add('actor', 'business', 'title'); // StyleQueries.java:86
const ARROW = ELEMENT.add('arrow'); // StyleQueries.java:88
const ARROW_CARDINALITY = ELEMENT.add('arrow', 'cardinality'); // StyleQueries.java:90
const CHARTDIAG = ELEMENT.add('chartDiagram'); // StyleQueries.java:92
const CHARTDIAG_ANNOTATION = ELEMENT.add('chartDiagram', 'annotation'); // StyleQueries.java:94
const CHARTDIAG_AREA = CHARTDIAG.add('area'); // StyleQueries.java:96
const CHARTDIAG_AXIS = CHARTDIAG.add('axis'); // StyleQueries.java:98
const CHARTDIAG_BAR = CHARTDIAG.add('bar'); // StyleQueries.java:100
const CHARTDIAG_GRID = CHARTDIAG.add('grid'); // StyleQueries.java:102
const CHARTDIAG_LEGEND = CHARTDIAG.add('legend'); // StyleQueries.java:104
const CHARTDIAG_LINE = CHARTDIAG.add('line'); // StyleQueries.java:106
const CHARTDIAG_PIE = CHARTDIAG.add('pie'); // StyleQueries.java:108
const CHARTDIAG_RADAR = CHARTDIAG.add('radar'); // StyleQueries.java:110
const CHARTDIAG_SCATTER = CHARTDIAG.add('scatter'); // StyleQueries.java:112
const CHARTDIAG_SQUARE = CHARTDIAG_PIE.add('square'); // StyleQueries.java:114
const CHENEER_ATTRIBUTE = ELEMENT.add('chenEerDiagram', 'chenAttribute'); // StyleQueries.java:116
const CHENEER_ATTRIBUTE_TITLE = ELEMENT.add('chenEerDiagram', 'chenAttribute', 'title'); // StyleQueries.java:118
const CHENEER_CIRCLE = ELEMENT.add('chenEerDiagram', 'circle'); // StyleQueries.java:120
const CHENEER_CIRCLE_TITLE = ELEMENT.add('chenEerDiagram', 'circle', 'title'); // StyleQueries.java:122
const CHENEER_ENTITY = ELEMENT.add('chenEerDiagram', 'chenEntity'); // StyleQueries.java:124
const CHENEER_ENTITY_TITLE = ELEMENT.add('chenEerDiagram', 'chenEntity', 'title'); // StyleQueries.java:126
const CHENEER_RELATIONSHIP = ELEMENT.add('chenEerDiagram', 'chenRelationship'); // StyleQueries.java:128
const CHENEER_RELATIONSHIP_TITLE = ELEMENT.add('chenEerDiagram', 'chenRelationship', 'title'); // StyleQueries.java:130
const CIRCLE = ELEMENT.add('circle'); // StyleQueries.java:132
const CIRCLE_END = ELEMENT.add('circle', 'end'); // StyleQueries.java:134
const CIRCLE_START = ELEMENT.add('circle', 'start'); // StyleQueries.java:136
const CLASSDIAG_ARROW = ELEMENT.add('classDiagram', 'arrow'); // StyleQueries.java:138
const CLASSDIAG_CLASS = ELEMENT.add('classDiagram', 'class_'); // StyleQueries.java:140
const CLASSDIAG_CLASS_GENERIC = ELEMENT.add('classDiagram', 'class_', 'generic'); // StyleQueries.java:142
const CLASSDIAG_CLASS_HEADER = ELEMENT.add('classDiagram', 'class_', 'header'); // StyleQueries.java:144
const CLASSDIAG_CLASS_QUALIFIED = ELEMENT.add('classDiagram', 'class_', 'qualified'); // StyleQueries.java:146
const COMPONENT = ELEMENT.add('component'); // StyleQueries.java:148
const COMPONENTDIAG_COMPONENT = ELEMENT.add('componentDiagram', 'component'); // StyleQueries.java:150
const COMPONENTDIAG_REQUIREMENT = ELEMENT.add('componentDiagram', 'requirement'); // StyleQueries.java:152
const COMPONENTDIAG_USECASE = ELEMENT.add('componentDiagram', 'usecase'); // StyleQueries.java:154
const COMPONENTDIAG_USECASE_BUSINESS = ELEMENT.add('componentDiagram', 'usecase', 'business'); // StyleQueries.java:156
const COMPOSITE_TITLE = ELEMENT.add('composite', 'title'); // StyleQueries.java:158
const DIAMOND = ELEMENT.add('diamond'); // StyleQueries.java:160
const EBNF = ELEMENT.add('ebnf'); // StyleQueries.java:162
const FILESDIAG = ELEMENT.add('filesDiagram'); // StyleQueries.java:164
const FILESDIAG_NOTE = ELEMENT.add('filesDiagram', 'note'); // StyleQueries.java:166
const FILESDIAG_FOLDER = ELEMENT.add('filesDiagram', 'folder'); // StyleQueries.java:168
const FILESDIAG_FILE = ELEMENT.add('filesDiagram', 'file'); // StyleQueries.java:170
const FILESDIAG_DESCRIPTION = ELEMENT.add('filesDiagram', 'description'); // StyleQueries.java:172
const GANTTDIAG = ELEMENT.add('ganttDiagram'); // StyleQueries.java:174
const GANTTDIAG_ARROW = GANTTDIAG.add('arrow'); // StyleQueries.java:176
const GANTTDIAG_MILESTONE = GANTTDIAG.add('milestone'); // StyleQueries.java:178
const GANTTDIAG_NOTE = GANTTDIAG.add('note'); // StyleQueries.java:180
const GANTTDIAG_SEPARATOR = GANTTDIAG.add('separator'); // StyleQueries.java:182
const GANTTDIAG_TASK = GANTTDIAG.add('task'); // StyleQueries.java:184
const GANTTDIAG_TASK_UNSTARTED = GANTTDIAG.add('task', 'unstarted'); // StyleQueries.java:186
const GANTTDIAG_TIMELINE = GANTTDIAG.add('timeline'); // StyleQueries.java:188
const GANTTDIAG_UNDONE = GANTTDIAG.add('undone'); // StyleQueries.java:190
const GITDIAG = ELEMENT.add('gitDiagram'); // StyleQueries.java:192
const GROUP = ELEMENT.add('group'); // StyleQueries.java:194
const MINDMAPDIAG = ELEMENT.add('mindmapDiagram'); // StyleQueries.java:196
const MINDMAPDIAG_ARROW = MINDMAPDIAG.add('arrow'); // StyleQueries.java:198
const MINDMAPDIAG_NODE = MINDMAPDIAG.add('node'); // StyleQueries.java:200
const MINDMAPDIAG_NODE_BOXLESS = MINDMAPDIAG.add('node', 'boxless'); // StyleQueries.java:202
const MINDMAPDIAG_NODE_LEAF = MINDMAPDIAG.add('node', 'leafNode'); // StyleQueries.java:204
const MINDMAPDIAG_NODE_LEAF_BOXLESS = MINDMAPDIAG.add('node', 'leafNode', 'boxless'); // StyleQueries.java:206
const MINDMAPDIAG_NODE_ROOT = MINDMAPDIAG.add('node', 'rootNode'); // StyleQueries.java:208
const MINDMAPDIAG_NODE_ROOT_BOXLESS = MINDMAPDIAG.add('node', 'rootNode', 'boxless'); // StyleQueries.java:210
const NODE = ELEMENT.add('node'); // StyleQueries.java:212
const NODE_HEADER = ELEMENT.add('header', 'node'); // StyleQueries.java:214
const NODE_HEADER_HIGHLIGHT = ELEMENT.add('header', 'node', 'highlight'); // StyleQueries.java:216
const NODE_HIGHLIGHT = ELEMENT.add('node', 'highlight'); // StyleQueries.java:218
const NODE_SEPARATOR = ELEMENT.add('node', 'separator'); // StyleQueries.java:220
const NOTE = ELEMENT.add('note'); // StyleQueries.java:222
const NWDIAG = ELEMENT.add('nwdiagDiagram'); // StyleQueries.java:224
const NWDIAG_GROUP = ELEMENT.add('nwdiagDiagram', 'group'); // StyleQueries.java:226
const OBJECTDIAG_JSON = ELEMENT.add('objectDiagram', 'json'); // StyleQueries.java:228
const OBJECTDIAG_JSON_HEADER = ELEMENT.add('objectDiagram', 'json', 'header'); // StyleQueries.java:230
const OBJECTDIAG_MAP = ELEMENT.add('objectDiagram', 'map'); // StyleQueries.java:232
const OBJECTDIAG_MAP_HEADER = ELEMENT.add('objectDiagram', 'map', 'header'); // StyleQueries.java:234
const OBJECTDIAG_OBJECT = ELEMENT.add('objectDiagram', 'object'); // StyleQueries.java:236
const OBJECTDIAG_OBJECT_HEADER = ELEMENT.add('objectDiagram', 'object', 'header'); // StyleQueries.java:238
const PACKAGE_GROUP = ELEMENT.add('package_', 'group'); // StyleQueries.java:240
const PACKAGE_TITLE = ELEMENT.add('package_', 'title'); // StyleQueries.java:242
const PACKETDIAG = ELEMENT.add('packetdiagDiagram'); // StyleQueries.java:244
const PACKETDIAG_RECTANGLE = PACKETDIAG.add('rectangle'); // StyleQueries.java:246
const PORT = ELEMENT.add('port'); // StyleQueries.java:248
const SEQUENCEDIAG = ELEMENT.add('sequenceDiagram'); // StyleQueries.java:250
const SEQUENCEDIAG_ACTIVATIONBOX = SEQUENCEDIAG.add('activationBox'); // StyleQueries.java:252
const SEQUENCEDIAG_ACTOR = SEQUENCEDIAG.add('actor'); // StyleQueries.java:254
const SEQUENCEDIAG_ARROW = SEQUENCEDIAG.add('arrow'); // StyleQueries.java:256
const SEQUENCEDIAG_BOUNDARY = SEQUENCEDIAG.add('boundary'); // StyleQueries.java:258
const SEQUENCEDIAG_BOX = SEQUENCEDIAG.add('box'); // StyleQueries.java:260
const SEQUENCEDIAG_COLLECTIONS = SEQUENCEDIAG.add('collections'); // StyleQueries.java:262
const SEQUENCEDIAG_CONTROL = SEQUENCEDIAG.add('control'); // StyleQueries.java:264
const SEQUENCEDIAG_DATABASE = SEQUENCEDIAG.add('database'); // StyleQueries.java:266
const SEQUENCEDIAG_ENTITY = SEQUENCEDIAG.add('entity'); // StyleQueries.java:268
const SEQUENCEDIAG_GROUP = SEQUENCEDIAG.add('group'); // StyleQueries.java:270
const SEQUENCEDIAG_GROUPHEADER = SEQUENCEDIAG.add('groupHeader'); // StyleQueries.java:272
const SEQUENCEDIAG_GROUP_HEADER = SEQUENCEDIAG.add('group', 'header'); // StyleQueries.java:274
const SEQUENCEDIAG_LIFELINE = SEQUENCEDIAG.add('lifeLine'); // StyleQueries.java:276
const SEQUENCEDIAG_LIFELINE_DELAY = SEQUENCEDIAG.add('lifeLine', 'delay'); // StyleQueries.java:278
const SEQUENCEDIAG_LIFELINE_DESTROY = SEQUENCEDIAG.add('lifeLine', 'destroy'); // StyleQueries.java:280
const SEQUENCEDIAG_NEWPAGE = SEQUENCEDIAG.add('newpage'); // StyleQueries.java:282
const SEQUENCEDIAG_NOTE = SEQUENCEDIAG.add('note'); // StyleQueries.java:284
const SEQUENCEDIAG_NOTE_HNOTE = SEQUENCEDIAG.add('note', 'hnote'); // StyleQueries.java:286
const SEQUENCEDIAG_NOTE_RNOTE = SEQUENCEDIAG.add('note', 'rnote'); // StyleQueries.java:288
const SEQUENCEDIAG_PARTICIPANT = SEQUENCEDIAG.add('participant'); // StyleQueries.java:290
const SEQUENCEDIAG_PARTITION = SEQUENCEDIAG.add('partition'); // StyleQueries.java:292
const SEQUENCEDIAG_PARTITION_HEADER = SEQUENCEDIAG.add('partition', 'header'); // StyleQueries.java:294
const SEQUENCEDIAG_QUEUE = SEQUENCEDIAG.add('queue'); // StyleQueries.java:296
const SEQUENCEDIAG_REFERENCE = SEQUENCEDIAG.add('reference'); // StyleQueries.java:298
const SEQUENCEDIAG_REFERENCEHEADER = SEQUENCEDIAG.add('referenceHeader'); // StyleQueries.java:300
const SEQUENCEDIAG_REFERENCE_HEADER = SEQUENCEDIAG.add('reference', 'header'); // StyleQueries.java:302
const SEQUENCEDIAG_SEPARATOR = SEQUENCEDIAG.add('separator'); // StyleQueries.java:304
const SPOT_ABSTRACT_CLASS = ELEMENT.add('spot', 'spotAbstractClass'); // StyleQueries.java:306
const SPOT_ANNOTATION = ELEMENT.add('spot', 'spotAnnotation'); // StyleQueries.java:308
const SPOT_CLASS = ELEMENT.add('spot', 'spotClass'); // StyleQueries.java:310
const SPOT_DATA_CLASS = ELEMENT.add('spot', 'spotDataClass'); // StyleQueries.java:312
const SPOT_ENTITY = ELEMENT.add('spot', 'spotEntity'); // StyleQueries.java:314
const SPOT_ENUM = ELEMENT.add('spot', 'spotEnum'); // StyleQueries.java:316
const SPOT_EXCEPTION = ELEMENT.add('spot', 'spotException'); // StyleQueries.java:318
const SPOT_INTERFACE = ELEMENT.add('spot', 'spotInterface'); // StyleQueries.java:320
const SPOT_META_CLASS = ELEMENT.add('spot', 'spotMetaClass'); // StyleQueries.java:322
const SPOT_PROTOCOL = ELEMENT.add('spot', 'spotProtocol'); // StyleQueries.java:324
const SPOT_RECORD = ELEMENT.add('spot', 'spotRecord'); // StyleQueries.java:326
const SPOT_STEREOTYPE = ELEMENT.add('spot', 'spotStereotype'); // StyleQueries.java:328
const SPOT_STRUCT = ELEMENT.add('spot', 'spotStruct'); // StyleQueries.java:330
const STATE = ELEMENT.add('state'); // StyleQueries.java:332
const STATEDIAG_STATE = ELEMENT.add('stateDiagram', 'state'); // StyleQueries.java:334
const STATEDIAG_STATE_GROUP = ELEMENT.add('stateDiagram', 'state', 'group'); // StyleQueries.java:336
const STATEDIAG_STATE_NAME = ELEMENT.add('stateDiagram', 'state', 'name'); // StyleQueries.java:338
const STEREOTYPE = ELEMENT.add('stereotype'); // StyleQueries.java:340
const TIMINGDIAG = ELEMENT.add('timingDiagram'); // StyleQueries.java:342
const TIMINGDIAG_ARROW = TIMINGDIAG.add('arrow'); // StyleQueries.java:344
const TIMINGDIAG_CONSTRAINTARROW = TIMINGDIAG.add('constraintArrow'); // StyleQueries.java:346
const TIMINGDIAG_HIGHLIGHT = TIMINGDIAG.add('highlight'); // StyleQueries.java:348
const TIMINGDIAG_NOTE = TIMINGDIAG.add('note'); // StyleQueries.java:350
const TIMINGDIAG_TIMEGRID = TIMINGDIAG.add('timegrid'); // StyleQueries.java:352
const TIMINGDIAG_TIMELINE = TIMINGDIAG.add('timeline'); // StyleQueries.java:354
const VISIBILITYICON_IE_MANDATORY = ELEMENT.add('visibilityIcon', 'IEMandatory'); // StyleQueries.java:356
const VISIBILITYICON_PACKAGE = ELEMENT.add('visibilityIcon', 'package_'); // StyleQueries.java:358
const VISIBILITYICON_PRIVATE = ELEMENT.add('visibilityIcon', 'private_'); // StyleQueries.java:360
const VISIBILITYICON_PROTECTED = ELEMENT.add('visibilityIcon', 'protected_'); // StyleQueries.java:362
const VISIBILITYICON_PUBLIC = ELEMENT.add('visibilityIcon', 'public_'); // StyleQueries.java:364
const WBSDIAG = ELEMENT.add('wbsDiagram'); // StyleQueries.java:366
const WBSDIAG_ARROW = WBSDIAG.add('arrow'); // StyleQueries.java:368
const WBSDIAG_NODE = WBSDIAG.add('node'); // StyleQueries.java:370
const WBSDIAG_NODE_BOXLESS = WBSDIAG.add('node', 'boxless'); // StyleQueries.java:372
const WBSDIAG_NODE_LEAF = WBSDIAG.add('node', 'leafNode'); // StyleQueries.java:374
const WBSDIAG_NODE_LEAF_BOXLESS = WBSDIAG.add('node', 'leafNode', 'boxless'); // StyleQueries.java:376
const WBSDIAG_NODE_ROOT = WBSDIAG.add('node', 'rootNode'); // StyleQueries.java:378
const WBSDIAG_NODE_ROOT_BOXLESS = WBSDIAG.add('node', 'rootNode', 'boxless'); // StyleQueries.java:380

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQueries.java:38 */
export const StyleQueries = Object.freeze({
  ROOT,
  DOCUMENT,
  DOCUMENT_CAPTION,
  DOCUMENT_FOOTER,
  DOCUMENT_HEADER,
  DOCUMENT_MAINFRAME,
  DOCUMENT_TITLE,
  ELEMENT,
  ACTIVITYDIAG,
  ACTIVITYDIAG_ACTIVITY,
  ACTIVITYDIAG_ACTIVITYBAR,
  ACTIVITYDIAG_ACTIVITY_ARROW,
  ACTIVITYDIAG_ACTIVITY_DIAMOND,
  ACTIVITYDIAG_ARROW,
  ACTIVITYDIAG_CIRCLE,
  ACTIVITYDIAG_CIRCLE_END,
  ACTIVITYDIAG_CIRCLE_SPOT,
  ACTIVITYDIAG_CIRCLE_START,
  ACTIVITYDIAG_CIRCLE_STOP,
  ACTIVITYDIAG_GOTO,
  ACTIVITYDIAG_GROUP,
  ACTIVITYDIAG_NOTE,
  ACTIVITYDIAG_SWIMLANE,
  ACTOR_BUSINESS_TITLE,
  ARROW,
  ARROW_CARDINALITY,
  CHARTDIAG,
  CHARTDIAG_ANNOTATION,
  CHARTDIAG_AREA,
  CHARTDIAG_AXIS,
  CHARTDIAG_BAR,
  CHARTDIAG_GRID,
  CHARTDIAG_LEGEND,
  CHARTDIAG_LINE,
  CHARTDIAG_PIE,
  CHARTDIAG_RADAR,
  CHARTDIAG_SCATTER,
  CHARTDIAG_SQUARE,
  CHENEER_ATTRIBUTE,
  CHENEER_ATTRIBUTE_TITLE,
  CHENEER_CIRCLE,
  CHENEER_CIRCLE_TITLE,
  CHENEER_ENTITY,
  CHENEER_ENTITY_TITLE,
  CHENEER_RELATIONSHIP,
  CHENEER_RELATIONSHIP_TITLE,
  CIRCLE,
  CIRCLE_END,
  CIRCLE_START,
  CLASSDIAG_ARROW,
  CLASSDIAG_CLASS,
  CLASSDIAG_CLASS_GENERIC,
  CLASSDIAG_CLASS_HEADER,
  CLASSDIAG_CLASS_QUALIFIED,
  COMPONENT,
  COMPONENTDIAG_COMPONENT,
  COMPONENTDIAG_REQUIREMENT,
  COMPONENTDIAG_USECASE,
  COMPONENTDIAG_USECASE_BUSINESS,
  COMPOSITE_TITLE,
  DIAMOND,
  EBNF,
  FILESDIAG,
  FILESDIAG_NOTE,
  FILESDIAG_FOLDER,
  FILESDIAG_FILE,
  FILESDIAG_DESCRIPTION,
  GANTTDIAG,
  GANTTDIAG_ARROW,
  GANTTDIAG_MILESTONE,
  GANTTDIAG_NOTE,
  GANTTDIAG_SEPARATOR,
  GANTTDIAG_TASK,
  GANTTDIAG_TASK_UNSTARTED,
  GANTTDIAG_TIMELINE,
  GANTTDIAG_UNDONE,
  GITDIAG,
  GROUP,
  MINDMAPDIAG,
  MINDMAPDIAG_ARROW,
  MINDMAPDIAG_NODE,
  MINDMAPDIAG_NODE_BOXLESS,
  MINDMAPDIAG_NODE_LEAF,
  MINDMAPDIAG_NODE_LEAF_BOXLESS,
  MINDMAPDIAG_NODE_ROOT,
  MINDMAPDIAG_NODE_ROOT_BOXLESS,
  NODE,
  NODE_HEADER,
  NODE_HEADER_HIGHLIGHT,
  NODE_HIGHLIGHT,
  NODE_SEPARATOR,
  NOTE,
  NWDIAG,
  NWDIAG_GROUP,
  OBJECTDIAG_JSON,
  OBJECTDIAG_JSON_HEADER,
  OBJECTDIAG_MAP,
  OBJECTDIAG_MAP_HEADER,
  OBJECTDIAG_OBJECT,
  OBJECTDIAG_OBJECT_HEADER,
  PACKAGE_GROUP,
  PACKAGE_TITLE,
  PACKETDIAG,
  PACKETDIAG_RECTANGLE,
  PORT,
  SEQUENCEDIAG,
  SEQUENCEDIAG_ACTIVATIONBOX,
  SEQUENCEDIAG_ACTOR,
  SEQUENCEDIAG_ARROW,
  SEQUENCEDIAG_BOUNDARY,
  SEQUENCEDIAG_BOX,
  SEQUENCEDIAG_COLLECTIONS,
  SEQUENCEDIAG_CONTROL,
  SEQUENCEDIAG_DATABASE,
  SEQUENCEDIAG_ENTITY,
  SEQUENCEDIAG_GROUP,
  SEQUENCEDIAG_GROUPHEADER,
  SEQUENCEDIAG_GROUP_HEADER,
  SEQUENCEDIAG_LIFELINE,
  SEQUENCEDIAG_LIFELINE_DELAY,
  SEQUENCEDIAG_LIFELINE_DESTROY,
  SEQUENCEDIAG_NEWPAGE,
  SEQUENCEDIAG_NOTE,
  SEQUENCEDIAG_NOTE_HNOTE,
  SEQUENCEDIAG_NOTE_RNOTE,
  SEQUENCEDIAG_PARTICIPANT,
  SEQUENCEDIAG_PARTITION,
  SEQUENCEDIAG_PARTITION_HEADER,
  SEQUENCEDIAG_QUEUE,
  SEQUENCEDIAG_REFERENCE,
  SEQUENCEDIAG_REFERENCEHEADER,
  SEQUENCEDIAG_REFERENCE_HEADER,
  SEQUENCEDIAG_SEPARATOR,
  SPOT_ABSTRACT_CLASS,
  SPOT_ANNOTATION,
  SPOT_CLASS,
  SPOT_DATA_CLASS,
  SPOT_ENTITY,
  SPOT_ENUM,
  SPOT_EXCEPTION,
  SPOT_INTERFACE,
  SPOT_META_CLASS,
  SPOT_PROTOCOL,
  SPOT_RECORD,
  SPOT_STEREOTYPE,
  SPOT_STRUCT,
  STATE,
  STATEDIAG_STATE,
  STATEDIAG_STATE_GROUP,
  STATEDIAG_STATE_NAME,
  STEREOTYPE,
  TIMINGDIAG,
  TIMINGDIAG_ARROW,
  TIMINGDIAG_CONSTRAINTARROW,
  TIMINGDIAG_HIGHLIGHT,
  TIMINGDIAG_NOTE,
  TIMINGDIAG_TIMEGRID,
  TIMINGDIAG_TIMELINE,
  VISIBILITYICON_IE_MANDATORY,
  VISIBILITYICON_PACKAGE,
  VISIBILITYICON_PRIVATE,
  VISIBILITYICON_PROTECTED,
  VISIBILITYICON_PUBLIC,
  WBSDIAG,
  WBSDIAG_ARROW,
  WBSDIAG_NODE,
  WBSDIAG_NODE_BOXLESS,
  WBSDIAG_NODE_LEAF,
  WBSDIAG_NODE_LEAF_BOXLESS,
  WBSDIAG_NODE_ROOT,
  WBSDIAG_NODE_ROOT_BOXLESS,
});
