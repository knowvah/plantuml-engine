/**
 * `DotStringFactory#solve` under kermor when the layout reports no table for a group's note: upstream's
 * `getClusterIndex` lookup throws `IllegalStateException` (`DotStringFactory.java:460-478`), and so does core's
 * `noteTableMin`. The layout seam is wrapped here to drop the note tables it placed.
 */
import { describe, expect, it, vi } from 'vitest';
import { Colors } from '../../../../src/core/abel/Colors.js';
import { Position } from '../../../../src/core/abel/Position.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import type * as GraphLayout from '../../../../src/core/graph-layout.js';
import { IllegalStateException } from '../../../../src/core/real/AbstractReal.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

type GraphLayoutModule = typeof GraphLayout;

/** The marker every kermor note table's cluster id carries (`kermorNoteClusterId`). */
const KERMOR_NOTE_MARKER = '#kermor-note-';

vi.mock('../../../../src/core/graph-layout.js', async (importOriginal) => {
  const original = await importOriginal<GraphLayoutModule>();
  return {
    ...original,
    layoutGraph: (...args: Parameters<typeof original.layoutGraph>) => {
      const result = original.layoutGraph(...args);
      return { ...result, clusters: result.clusters?.filter((c) => !c.id.includes(KERMOR_NOTE_MARKER)) };
    },
  };
});

const KERMOR = '@startuml\n!pragma kermor on\npartition P {\n(*) --> A\n}\nA --> B\n@enduml\n';

describe('a kermor note table the layout did not place (DotStringFactory.java:460-478)', () => {
  it('throws IllegalStateException naming the cluster and the slot', () => {
    const diagram = parseThroughPreprocessor(KERMOR);
    const p = diagram.groups().find((g) => g.getName() === 'P')!;
    p.addNote(Display.create(['on top']), Position.TOP, Colors.empty());
    const solve = () => new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS);
    expect(solve).toThrow(IllegalStateException);
    expect(solve).toThrow(/^Cannot find the top note table of cluster \S+$/);
  });
});
