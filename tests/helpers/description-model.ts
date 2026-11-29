/**
 * cmde T8/T10: the core model behind a hand-built `DescriptionDiagramAST`. Layout asks each node's entity and each
 * link's core link whether it is hidden or removed (`description-visibility.ts`), so a hand-built AST, which has
 * neither, needs the diagram the parser would have built: one entity per node under its parent group, one link per
 * link, and the AST's hide/remove directives as core rules (`hideOrShow2`, `removeOrRestore`).
 *
 * Mutates and returns `ast` (each node gains `entity`, each link `link`), as the parser's projection does.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { GroupType } from '../../src/core/abel/GroupType.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import { Link } from '../../src/core/abel/Link.js';
import { LinkArg } from '../../src/core/abel/LinkArg.js';
import { Stereotag } from '../../src/core/abel/Stereotag.js';
import { LinkDecor } from '../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../src/core/decoration/LinkType.js';
import { Display } from '../../src/core/klimt/creole/Display.js';
import { Stereotype } from '../../src/core/stereo/Stereotype.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../src/diagrams/description/ast.js';
import {
  createDescriptionDiagram,
  type DescriptionDiagram,
} from '../../src/diagrams/description/DescriptionDiagram.js';

const LINK_ARROW_STYLE_HIDDEN = 'hidden';

function attributes(entity: Entity, node: DescriptiveNode): void {
  if (node.stereotype !== undefined && node.stereotype.length > 0)
    entity.setStereotype(Stereotype.build(`<<${node.stereotype.join('>><<')}>>`));
  for (const tag of node.tags ?? []) entity.addStereotag(new Stereotag(tag));
}

function build(d: DescriptionDiagram, nodes: readonly DescriptiveNode[], byId: Map<string, Entity>): void {
  for (const node of nodes) {
    const quark = d.quarkInContext(false, node.id);
    const display = Display.getWithNewlines(d.getPragma(), node.display);
    if (node.children.length > 0 || node.declaredAsGroup === true) {
      d.gotoGroup(undefined, quark, display, GroupType.PACKAGE);
      const group = d.getCurrentGroup();
      node.entity = group;
      byId.set(node.id, group);
      attributes(group, node);
      build(d, node.children, byId);
      d.endGroup();
      continue;
    }
    const type = node.symbol === 'note' ? LeafType.NOTE : LeafType.DESCRIPTION;
    const entity = d.reallyCreateLeaf(undefined, quark, display, type, undefined);
    node.entity = entity;
    byId.set(node.id, entity);
    attributes(entity, node);
  }
}

function rules(d: DescriptionDiagram, ast: DescriptionDiagramAST, nodes: readonly DescriptiveNode[]): void {
  for (const node of nodes) {
    if (node.removed === true) d.removeOrRestore(node.id, false);
    rules(d, ast, node.children);
  }
}

/** Builds the core model for `ast` and binds it; see the module comment. */
export function withDescriptionModel(ast: DescriptionDiagramAST): DescriptionDiagramAST {
  const d = createDescriptionDiagram({}, new PreprocessingArtifact());
  const byId = new Map<string, Entity>();
  build(d, ast.nodes, byId);
  for (const record of ast.links) {
    const e1 = byId.get(record.from);
    const e2 = byId.get(record.to);
    if (e1 === undefined || e2 === undefined) continue;
    const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE);
    const link = new Link(
      undefined,
      d,
      d.getSkinParam().getCurrentStyleBuilder(),
      e1,
      e2,
      type,
      LinkArg.noDisplay(record.length),
    );
    if (record.hidden === true) link.applyStyle(LINK_ARROW_STYLE_HIDDEN);
    if (record.stereotype !== undefined) link.setStereotype(Stereotype.build(`<<${record.stereotype}>>`));
    d.addLink(link);
    record.link = link;
    if (record.removed === true && record.stereotype !== undefined)
      d.removeOrRestore(`<<${record.stereotype}>>`, false);
  }
  rules(d, ast, ast.nodes);
  if (ast.removeUnlinked === true) d.removeOrRestore('@unlinked', false);
  for (const rule of ast.hideShowRules ?? []) d.hideOrShow2(rule.what, rule.show);
  return ast;
}
