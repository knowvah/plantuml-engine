/**
 * SmetanaEdge: a link of a diagram laid out under `!pragma layout smetana` (or `jdot`). `CucaDiagramFileMakerSmetana`
 * draws it instead of {@link SvekEdge}: no comment and no source line, the extremities before the path, the path
 * without its id, and a url around those three only. A hidden link draws nothing at all, in the ink walk either
 * (`:133-134`), so `svek-result-edges.ts#drawEdges` never asks for one.
 *
 * The graph itself is dot-engine's (ruling 2026-08-09), so the solved line, its label places and its colours are
 * `SvekEdge`'s input. `routeOrthogonally` and `towardImage` are Smetana's own arithmetic and are not ported.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/sdot/SmetanaEdge.java:131-200
 */
import { Back } from '../klimt/Back.js';
import { Fore } from '../klimt/Fore.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { SvekEdge, type GroupCapableUGraphic } from '../svek/SvekEdge.js';

export class SmetanaEdge extends SvekEdge {
  override drawU(ug0: UGraphic, x = 0, y = 0): void {
    const ug = ug0.apply(new UTranslate(x, y));
    const { input } = this;
    const groupable = ug as UGraphic & GroupCapableUGraphic;
    groupable.startGroup?.(this.buildGroup(undefined));
    // Code review: `displayedPath` is inherited, so corner rounding and node magnets apply here though
    // `SmetanaEdge.java:207-259` has neither. Revisit if a Smetana fixture uses `edgeCornerRadius` or a shaped node
    // with a magnetic border.
    const { todraw, force1, force2 } = this.displayedPath(ug.getStringBounder());
    const simple = ug.apply(new Fore(input.color)).apply(new Back('none')).apply(UStroke.simple());

    if (input.url !== undefined) groupable.startUrl?.(input.url);
    this.drawExtremity(simple.apply(force1), this.tailExtremity, input.stroke.onlyThickness());
    this.drawExtremity(simple.apply(force2), this.headExtremity, input.stroke.onlyThickness());
    simple.apply(input.stroke).draw(todraw);
    if (input.url !== undefined) groupable.closeUrl?.();

    this.drawTexts(simple);
    groupable.closeGroup?.();
  }

  /** The label, then the head's text before the tail's, then the roles (`SmetanaEdge.java:190-197`). */
  protected override drawTexts(ug: UGraphic): void {
    const { headQuantifier, tailQuantifier, roles } = this.input;
    this.drawLabel(ug);
    this.drawEndText(ug, headQuantifier);
    this.drawEndText(ug, tailQuantifier);
    const ends = [this.dotPath.getStartPoint(), this.dotPath.getEndPoint()] as const;
    this.drawRoleLabel(ug, roles?.tail, tailQuantifier, ends);
    this.drawRoleLabel(ug, roles?.head, headQuantifier, [ends[1], ends[0]]);
  }
}
