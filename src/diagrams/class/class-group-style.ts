/**
 * The merged styles a class diagram's groups draw with (csq T11), stored on the AST once per render so the sizer and the
 * renderer read one answer (csq D3). All of them come from the diagram's builder: the group's own skin param is the
 * diagram's.
 * - `Cluster#getStyle`: the frame (`svek/Cluster.java:387-393`);
 * - `ClusterHeader#getStyle`: the title (`svek/ClusterHeader.java:146-167`);
 * - the stereotype's own style (`ClusterHeader.java:210-214`);
 * - `EntityImageEmptyPackage#getStyle`: the leaf an empty group without a symbol mutes to
 *   (`svek/image/EntityImageEmptyPackage.java:86-92`).
 */
import type { Entity } from '../../core/abel/Entity.js';
import { skinParamFont, type SkinParamFont } from '../../core/skin/SkinParamFont.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../core/style/StyledQuery.js';
import { Cluster } from '../../core/svek/Cluster.js';
import { getStereoStyleQuery, getStyleQuery } from '../../core/svek/ClusterHeader.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import { getEmptyPackageStyle } from '../../core/svek/image/EntityImageEmptyPackage.js';
import type { ClassDiagramAST, Classifier, Namespace } from './ast.js';
import { diagramBuilderOf } from './class-style-builders.js';

/** `FontParam.PACKAGE_STEREOTYPE` as a skinparam key (`klimt/font/FontParam.java:70`). */
const PACKAGE_STEREOTYPE = 'packagestereotype';

/** The styles of one drawn cluster. */
export interface GroupStyles {
  readonly cluster: StyledQuery;
  readonly title: StyledQuery;
  readonly stereo: StyledQuery;
}

/** What `EntityImageEmptyPackage`'s constructor reads for the leaf an empty group without a symbol mutes to. */
export interface EmptyPackageStyles {
  readonly box: StyledQuery;
  /** `FontConfiguration.create(getSkinParam(), FontParam.PACKAGE_STEREOTYPE, stereotype)`: skinparam lines, no style. */
  readonly stereo: SkinParamFont;
}

function groupStylesOf(entity: Entity, builder: StyleBuilder): GroupStyles | undefined {
  const name = getStyleName(entity.getDiagramType());
  const cluster = styledQueryOf(
    builder,
    Cluster.getStyleQuery(name, entity.getUSymbol(), entity.getGroupType(), entity.getStereotype()),
  );
  const title = styledQueryOf(builder, getStyleQuery(name, entity));
  const stereo = styledQueryOf(builder, getStereoStyleQuery(name, entity));
  return cluster === undefined || title === undefined || stereo === undefined ? undefined : { cluster, title, stereo };
}

/** `EntityImageEmptyPackage#getStyle` for the entity of a group, or of the leaf it was muted to. */
function emptyPackageStylesOf(entity: Entity, builder: StyleBuilder): EmptyPackageStyles | undefined {
  const stereotype = entity.getStereotype();
  const box = getEmptyPackageStyle(builder, getStyleName(entity.getDiagramType()), stereotype);
  if (box === undefined) return undefined;
  return { box, stereo: skinParamFont(entity.getSkinParam(), PACKAGE_STEREOTYPE, stereotype) };
}

function annotateEmptyPackage(record: Namespace | Classifier): void {
  const builder = diagramBuilderOf(record);
  if (record.entity === undefined || builder === undefined) return;
  const empty = emptyPackageStylesOf(record.entity, builder);
  if (empty !== undefined) record.emptyPackageStyles = empty;
}

/** Stores each group's styles; one that collapses later copies its leaf's (`copyMutedEntityFields`). */
export function annotateGroupStyles(ast: Pick<ClassDiagramAST, 'namespaces' | 'classifiers'>): void {
  for (const ns of ast.namespaces) {
    const builder = diagramBuilderOf(ns);
    const styles = ns.entity === undefined || builder === undefined ? undefined : groupStylesOf(ns.entity, builder);
    if (styles !== undefined) ns.groupStyles = styles;
    annotateEmptyPackage(ns);
  }
  for (const classifier of ast.classifiers) if (classifier.collapsedGroup === true) annotateEmptyPackage(classifier);
}
