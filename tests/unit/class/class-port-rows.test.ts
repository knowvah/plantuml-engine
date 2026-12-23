/**
 * Unit tests for `class-port-rows.ts#classPorts` (T1, SI17) -- the
 * ADR-1 "block tree" producer of a class leaf's port bands. NOT wired to
 * any caller in this task; these tests exercise the pure function directly,
 * reproducing T0's jar-verified oracle table
 * (`plans/si17-class-row-ports/decision-journal.md`).
 */
import { describe, it, expect } from 'vitest';
import { classPorts, type PortRowCompartmentInput } from '../../../src/diagrams/class/class-port-rows.js';
import { formatMemberText } from '../../../src/diagrams/class/class-layout-helpers.js';
import { portRowsOf } from '../../helpers/port-rows.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import { Ports } from '../../../src/core/svek/Ports.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { toSvekDot } from '../../../src/core/svek-dot-emit.js';

/** T0's oracle header height for a plain single-line class header at
 *  default font -- `dimHeader.getHeight()` read off three independent
 *  oracle SVGs (decision-journal.md's T0 entry). */
const HEADER_HEIGHT = 32;
/** T0's oracle per-row member height for a plain single-line text row at
 *  default font (`dekaba`/`fm-both`/`xefeme`, all 14). */
const ROW_HEIGHT = 14;
/** The `..` member-separator row's own height, read off the jar DOT for
 *  `gojofu-46-xaci340` (svek-1.dot sh0007: the `user_id` band at 58 = 32 +
 *  4 + 14 + 8, so the separator between them contributes 8). */
const SEPARATOR_HEIGHT = 8;

describe('classPorts (T1, SI17, ADR-1 block tree)', () => {
  it('dekaba-54-fafi485: single compartment, one whole-word election -> 36/14', () => {
    const compartments: PortRowCompartmentInput[] = [{ members: [{ text: 'ID: int', height: ROW_HEIGHT }] }];

    const result = portRowsOf(classPorts(compartments, ['ID'], HEADER_HEIGHT));

    expect(result).toEqual([{ id: Ports.encodePortNameToId('ID'), position: 36, height: ROW_HEIGHT }]);
  });

  it('fm-both: fields+methods -- methods compartment carries the whole fields height (field2 50/14, method1 72/14)', () => {
    const compartments: PortRowCompartmentInput[] = [
      {
        members: [
          { text: 'field1', height: ROW_HEIGHT },
          { text: 'field2', height: ROW_HEIGHT },
        ],
      },
      {
        members: [
          { text: 'method1()', height: ROW_HEIGHT },
          { text: 'method2()', height: ROW_HEIGHT },
        ],
      },
    ];

    const result = portRowsOf(classPorts(compartments, ['field2', 'method1'], HEADER_HEIGHT));

    expect(result).toEqual([
      { id: Ports.encodePortNameToId('field2'), position: 50, height: ROW_HEIGHT },
      { id: Ports.encodePortNameToId('method1'), position: 72, height: ROW_HEIGHT },
    ]);
  });

  it('xefeme-77-fagu709: two elected members in ONE compartment accumulate through a non-electing member -> 36/14, 50/14', () => {
    const compartments: PortRowCompartmentInput[] = [
      {
        members: [
          { text: 'alpha', height: ROW_HEIGHT },
          { text: 'noise', height: ROW_HEIGHT },
        ],
      },
    ];

    const result = portRowsOf(classPorts(compartments, ['alpha', 'noise'], HEADER_HEIGHT));

    expect(result).toEqual([
      { id: Ports.encodePortNameToId('alpha'), position: 36, height: ROW_HEIGHT },
      { id: Ports.encodePortNameToId('noise'), position: 50, height: ROW_HEIGHT },
    ]);
  });

  it('gojofu-46-xaci340 Email: a `..` separator row between the header and the elected row pushes it to 58/14', () => {
    // T36's instrument fixture. The jar's own DOT for this diagram
    // (`test-results/dot-cache/class/gojofu-46-xaci340/svek-1.dot`, node
    // sh0007) is `<TR>` HEIGHT 58 / HEIGHT 14 PORT=pe8701ad... / HEIGHT 18,
    // i.e. the `user_id` band sits at 58 and the table is 90 tall. 58 =
    // HEADER_HEIGHT 32 + SECTION_MARGIN 4 + `id : INTEGER` 14 + the `..`
    // separator's own 8 -- the separator reaches this producer as an
    // ordinary compartment member carrying only its own height, exactly as
    // `MethodsOrFieldsArea#getPorts` accumulates every child's height
    // (`cucadiagram/MethodsOrFieldsArea.java:194-211`) whether or not the
    // child can be elected. Pins the header/port-row boundary the A5
    // diagnosis suspected of reserving too little space.
    const compartments: PortRowCompartmentInput[] = [
      {
        members: [
          { text: 'id : INTEGER', height: ROW_HEIGHT },
          { text: '..', height: SEPARATOR_HEIGHT },
          { text: 'user_id : INTEGER', height: ROW_HEIGHT },
          { text: 'address : INTEGER', height: ROW_HEIGHT },
        ],
      },
    ];

    const result = portRowsOf(classPorts(compartments, ['user_id'], HEADER_HEIGHT));

    expect(result).toEqual([{ id: Ports.encodePortNameToId('user_id'), position: 58, height: ROW_HEIGHT }]);
  });

  it('a substring-only match (score 50, MethodsOrFieldsArea.java:232) still produces a band', () => {
    // "widget" contains "id" as a bare substring but NOT at a \b-bounded
    // word ("w-id-get" has no boundary either side of "id"), so this can
    // only be the score-50 CONTAINS tier -- a score-0 non-match would
    // produce no row at all, per DotInputPortRow having no `score` field
    // to assert on directly.
    const compartments: PortRowCompartmentInput[] = [{ members: [{ text: 'widget', height: ROW_HEIGHT }] }];

    const result = portRowsOf(classPorts(compartments, ['id'], HEADER_HEIGHT));

    expect(result).toEqual([{ id: Ports.encodePortNameToId('id'), position: 36, height: ROW_HEIGHT }]);
  });

  it('Ports#add (svek/Ports.java:70-76): a later 100 (word-boundary) beats an earlier 50 (substring) for the same id', () => {
    const compartments: PortRowCompartmentInput[] = [
      {
        members: [
          // "widget" substring-matches "id" (score 50).
          { text: 'widget', height: ROW_HEIGHT },
          // "id: int" word-boundary-matches "id" (score 100) -- SAME id.
          { text: 'id: int', height: 20 },
        ],
      },
    ];

    const result = portRowsOf(classPorts(compartments, ['id'], HEADER_HEIGHT));

    // Exactly one band survives, at the WORD-MATCH member's own
    // position/height (36 + 14 = 50), not the substring member's (36/14).
    expect(result).toEqual([{ id: Ports.encodePortNameToId('id'), position: 50, height: 20 }]);
  });

  it('no port short names -> [] (bicabi-42-coto932: no bands at all)', () => {
    const compartments: PortRowCompartmentInput[] = [{ members: [{ text: 'field1', height: ROW_HEIGHT }] }];

    expect(portRowsOf(classPorts(compartments, [], HEADER_HEIGHT))).toEqual([]);
  });

  it('no compartments -> []', () => {
    expect(portRowsOf(classPorts([], ['id'], HEADER_HEIGHT))).toEqual([]);
  });

  it('ADR-5: the election input is Member.getDisplay(false), asserted on a member WITH a visibility char', () => {
    // A member fixture whose EXPLICIT visibility char makes the "rendered"
    // row text (class-member-rows.ts's ClassifierGeo.rows[i].text, built
    // with keepVisibilityChar=true) genuinely differ from the ADR-5
    // election text (keepVisibilityChar=false) -- a test built only from
    // unprefixed members can't tell these two forms apart at all (they'd
    // be byte-identical strings), so it would pass even if classPorts'
    // caller silently fed the wrong one. This fixture proves the two forms
    // differ, then proves classPorts is called with the correct one.
    const member = { visibility: '+', visibilityExplicit: true, name: 'field2' };
    const electionText = formatMemberText(member, false);
    const renderedText = formatMemberText(member, true);
    expect(electionText).toBe('field2');
    expect(renderedText).toBe('+field2');
    expect(electionText).not.toBe(renderedText);

    const compartments: PortRowCompartmentInput[] = [{ members: [{ text: electionText, height: ROW_HEIGHT }] }];

    const result = portRowsOf(classPorts(compartments, ['field2'], HEADER_HEIGHT));

    expect(result).toEqual([{ id: Ports.encodePortNameToId('field2'), position: 36, height: ROW_HEIGHT }]);
  });
});

/**
 * T3d (cdd5, json-node-shield): the ports of a `json` leaf --
 * EntityImageJson is RECTANGLE_HTML_FOR_PORTS unconditionally
 * (svek/image/EntityImageJson.java:240-242), the SAME mechanism `map`
 * already had, checked BEFORE the shielded-RECTANGLE branch
 * (svek/SvekNode.java:132-137). Before this fix, a json leaf had NO
 * `portRows` at all, so `svek-dot-emit.ts#edgeRef` fell through to the
 * generic ":h" shield every OTHER plaintext node without `portRows` gets --
 * this is `bizasu-70-vaxa243`'s diagnosed defect
 * (`plans/class-divergence-drive-5/diagnosis/S2-edge.md`): the packing
 * (magma) edges between the two json leaves anchored at `:h` where the jar
 * has plain endpoints, which narrowed and re-centred the graph.
 */
describe('the ports of a json leaf (T3d, json-node-shield)', () => {
  const render = (puml: string) => () => {
    renderSync(puml, { measurer: new DeterministicMeasurer() });
  };

  it('gives every json leaf portRows=[] (present, not undefined) and no isPort', () => {
    // A single json leaf alone takes the degenerate no-DOT path
    // (`class-geo-builders-degenerate.ts`), which writes
    // no DOT -- 3+ leaves force the real DOT graph.
    const graphs = captureGraphs(render('@startuml\njson myJsonArray [1,2,3]\njson B 2\njson C 3\n@enduml'));
    const jsonNodes = graphs.flatMap((g) => g.nodes).filter((n) => n.shape === 'plaintext');

    expect(jsonNodes).toHaveLength(3);
    for (const node of jsonNodes) {
      expect(node.portRows).toEqual([]);
      expect(node.isPort).toBeUndefined();
    }
  });

  it('emits the magma edges between json siblings WITHOUT a ":h" suffix on either endpoint', () => {
    // bizasu-70-vaxa243's own shape: 3+ json siblings chained by magma
    // (packing) edges, no user-declared link between them (2 siblings alone
    // produce no magma edge at all -- `Magma.ts`'s own chaining rule).
    const graphs = captureGraphs(render('@startuml\njson A 1\njson B 2\njson C 3\n@enduml'));
    const dot = graphs.map(toSvekDot).join('\n');
    const edgeLines = dot.split('\n').filter((l) => /^sh\d+->sh\d+\[/.test(l));

    expect(edgeLines.length).toBeGreaterThan(0);
    for (const line of edgeLines) {
      expect(line).not.toMatch(/:h->/);
      expect(line).not.toMatch(/->sh\d+:h/);
    }
  });
});
