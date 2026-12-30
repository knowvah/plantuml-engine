/**
 * ssd T7: kermor cluster notes in core. `Entity#addNote` keeps TOP and BOTTOM notes and drops the other sides; under
 * `!pragma kermor on` the cluster DOT carries each note's `EntityImageNoteLink` table (`(int)` sizes), and `solve`
 * sets the note positions to the placed tables' minimum points.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:137-151
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotStringKermor.java:81-115
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/DotStringFactory.java:468-478
 */
import { describe, expect, it } from 'vitest';
import { Colors } from '../../../../src/core/abel/Colors.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { Position } from '../../../../src/core/abel/Position.js';
import { kermorNoteClusterId } from '../../../../src/core/graph-layout-build-kermor.js';
import { layoutGraph, setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { EntityImageNoteLink } from '../../../../src/core/svek/image/EntityImageNoteLink.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import type { ActivityDiagram } from '../../../../src/diagrams/activity-legacy/ActivityDiagram.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

/** The driver reads its pass in the jar's svek frame (`DotStringFactory#getSvg`). */
const SVEK_FRAME = { svekFrame: true } as const;

const KERMOR = '@startuml\n!pragma kermor on\npartition P {\n(*) --> A\n}\nA --> B\n@enduml\n';
const TOP_TEXT = 'a note on top';
const BOTTOM_TEXT = 'a bottom note\nover two lines';

/** One display line per text line, as a multi-line note command builds it. */
function noteOf(text: string): Display {
  return Display.create(text.split('\n'));
}

function groupP(diagram: ActivityDiagram): Entity {
  return diagram.groups().find((g) => g.getName() === 'P')!;
}

/** The pass over `diagram`, and the one `DotInputGraph` it laid out. */
function passOf(diagram: ActivityDiagram) {
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    const result = new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS);
    if (!(result instanceof SvekResult)) throw new Error('expected a solved svek pass');
    return { factory: result.getDotStringFactory(), graph: graphs[0]! };
  } finally {
    setLayoutInputObserver(undefined);
  }
}

/** `(int) dim` of the note's `EntityImageNoteLink`, built here from the display. */
function tableOf(diagram: ActivityDiagram, text: string) {
  const skinParam = diagram.getSkinParam();
  const dim = new EntityImageNoteLink(
    noteOf(text),
    Colors.empty(),
    skinParam,
    skinParam.getCurrentStyleBuilder(),
  ).calculateDimension(SEAMS.stringBounder);
  return { width: Math.trunc(dim.getWidth()), height: Math.trunc(dim.getHeight()) };
}

describe('Entity#addNote and getNotes (Entity.java:137-151)', () => {
  it('keeps TOP and BOTTOM notes in order, drops every other side, and refuses to list one', () => {
    const p = groupP(parseThroughPreprocessor(KERMOR));
    p.addNote(noteOf('one'), Position.TOP, Colors.empty());
    p.addNote(noteOf('two'), Position.TOP, Colors.empty());
    p.addNote(noteOf('three'), Position.BOTTOM, Colors.empty());
    p.addNote(noteOf('dropped'), Position.RIGHT, Colors.empty());
    p.addNote(noteOf('dropped'), Position.LEFT, Colors.empty());
    expect(p.getNotes(Position.TOP).map((n) => n.getDisplay().get(0).toString())).toEqual(['one', 'two']);
    expect(p.getNotes(Position.BOTTOM).map((n) => n.getDisplay().get(0).toString())).toEqual(['three']);
    expect(() => p.getNotes(Position.RIGHT)).toThrow('IllegalArgumentException');
  });
});

describe('kermor cluster notes (ClusterDotStringKermor.java:81-115, DotStringFactory.java:468-478)', () => {
  it('writes each note table into the cluster and places each note at its table min corner', () => {
    const diagram = parseThroughPreprocessor(KERMOR);
    const p = groupP(diagram);
    p.addNote(noteOf(TOP_TEXT), Position.TOP, Colors.empty());
    p.addNote(noteOf('a second TOP note, never drawn'), Position.TOP, Colors.empty());
    p.addNote(noteOf(BOTTOM_TEXT), Position.BOTTOM, Colors.empty());
    const { factory, graph } = passOf(diagram);

    const [cluster] = graph.clusters!;
    const top = tableOf(diagram, TOP_TEXT);
    const bottom = tableOf(diagram, BOTTOM_TEXT);
    expect(cluster!.kermorNotes).toEqual({ top, bottom });
    expect(top.height).toBeLessThan(bottom.height);

    // The seam lays the same graph out the same way: its placed tables are the ones `solve` read.
    const placed = new Map((layoutGraph(graph, SVEK_FRAME).clusters ?? []).map((c) => [c.id, c.label!]));
    const minOf = (slot: 'top' | 'bottom') => {
      const label = placed.get(kermorNoteClusterId(cluster!.id, slot))!;
      expect([label.width, label.height]).toEqual(
        slot === 'top' ? [top.width, top.height] : [bottom.width, bottom.height],
      );
      return { x: label.x - label.width / 2, y: label.y - label.height / 2 };
    };
    const layout = factory.getBibliotekon().allCluster()[0]!;
    expect(layout.getNoteTopPosition()).toEqual(minOf('top'));
    expect(layout.getNoteBottomPosition()).toEqual(minOf('bottom'));
  });

  it('with only a BOTTOM note, writes no TOP table and leaves the TOP position unset', () => {
    const diagram = parseThroughPreprocessor(KERMOR);
    groupP(diagram).addNote(noteOf(BOTTOM_TEXT), Position.BOTTOM, Colors.empty());
    const { factory, graph } = passOf(diagram);
    const bottom = tableOf(diagram, BOTTOM_TEXT);
    const [cluster] = graph.clusters!;
    expect(cluster!.kermorNotes).toEqual({ bottom });
    const placed = (layoutGraph(graph, SVEK_FRAME).clusters ?? []).find(
      (c) => c.id === kermorNoteClusterId(cluster!.id, 'bottom'),
    );
    const label = placed!.label!;
    expect([label.width, label.height]).toEqual([bottom.width, bottom.height]);
    const layout = factory.getBibliotekon().allCluster()[0]!;
    expect(layout.getNoteTopPosition()).toBeUndefined();
    expect(layout.getNoteBottomPosition()).toEqual({ x: label.x - label.width / 2, y: label.y - label.height / 2 });
  });

  it('carries no note table without the pragma, and none for a kermor group with no note', () => {
    const plain = parseThroughPreprocessor(KERMOR.replace('!pragma kermor on\n', ''));
    groupP(plain).addNote(noteOf(TOP_TEXT), Position.TOP, Colors.empty());
    const off = passOf(plain);
    expect(off.graph.clusters![0]!.kermorNotes).toBeUndefined();
    expect(off.factory.getBibliotekon().allCluster()[0]!.getNoteTopPosition()).toBeUndefined();

    const bare = passOf(parseThroughPreprocessor(KERMOR));
    expect(bare.graph.kermor).toBe(true);
    expect(bare.graph.clusters![0]!.kermorNotes).toBeUndefined();
  });
});
