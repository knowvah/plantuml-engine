# xdot-activity-446: what the activity xdot export found in the activity layout and drawing

Found while writing `src/diagrams/activity/activity-xdot.ts` (#446). The numbers are over the activity sources of
`tests/fixtures/activity`, `tests/corpus/activity` and `oracle/goldens/svg-activity` (1,570 layouts, default
measurer unless said).

## Observation: an arrow of the layout has points and no ends
- **Context**: Deciding where the edges of the graph come from.
- **Finding**: `ActivityEdgeGeo` holds `points`, a label and paint. Nothing names the two tiles upstream's
  `Connection` names (`Connection.java:43-45`). Of 21,746 arrow ends, 20,746 are exactly on the border of a step's
  box, 61 within 1e-6 of one, and 939 are 6 or more from any step. No end is on two different steps. 10,076 of
  10,873 arrows have both ends on a step, 655 one, 142 none.
- **Impact**: An end can be read from geometry with a tolerance of 1e-6 and no nearest-box guess. The 797 arrows
  with an end on no step are followed by `activity-xdot-flows.ts` (#455).
- **Confidence**: High

## Observation: the way out of a gathering line can run through the line
- **Context**: Following the ways out of an `elseif` chain (#455); a step after `endif` had one edge of three.
- **Finding**: `Snake#merge` (`Snake.java:303-328`) joins two arrows where one ends at the start of the other. When
  the way out stands below a branch, the branch's arrow and the way out become one, which crosses the line
  (`ConnectionHline`, `MergeStrategy.NONE`) and has no end on it. Of the 134 lines of the 1,570 layouts, 4 are like
  that; none has both an arrow that starts on it and one that runs through, and none has two running through.
- **Impact**: "No end touches this line" does not mean that nothing leaves it. A crossing is a join only for a line
  with `mergeable: 'NONE'` and no tip; two ordinary arrows that cross do not join.
- **Confidence**: High

## Observation: an arrow can end at a note
- **Context**: Pieces around the first note of a `repeat` had no step at one end.
- **Finding**: `repeat` followed by a note draws an arrow into the note and one from it to the step
  (`oracle/goldens/svg-activity/bicule-74-tika133`, the jar's lines are the same). 6 ends of the 1,570 layouts are
  on a note and on no step.
- **Impact**: The export ends an edge at the note there. A step that holds the point wins over a note.
- **Confidence**: High

## Observation: the texts of a diamond follow their diamond in `geo.nodes`
- **Context**: Drawing the `yes`/`no` and test texts with the node of their diamond.
- **Finding**: Every `if-label` and `if-own-label` node (3,307) touches the diamond that comes last before it in
  `geo.nodes`, which is also the nearest diamond (`layout/diamond-labels.ts` pushes the diamond, then its texts).
- **Impact**: The owner of a text is the preceding diamond in list order. A walker that pushes a text before its
  diamond would break `activity-xdot.ts#ownersOf`; `tests/unit/activity/activity-xdot.test.ts` pins the rule.
- **Confidence**: High

## Observation: a node id can occur twice in `geo.nodes`
- **Context**: `namesOf` reported duplicate uids.
- **Finding**: A `switch` whose cases stand in two swimlanes lays the same step out once in each lane, with the
  same id (6 distinct corpus diagrams, e.g. `tests/corpus/activity/ruzazu-94-meso880.puml`, `action-6`).
- **Impact**: Code that keys on `node.id` must expect repeats. The export keeps the first as the element and marks
  both drawings as its.
- **Confidence**: High

## Observation: three corpus diagrams fail in the activity layout under the default measurer
- **Context**: Running the export over every activity source without the deterministic measurer the ratchets use.
- **Finding**: `nafaxo-62-boso912`, `sutura-08-zeme419` and `xovigi-85-rufa987` throw
  `snake-merge: not a horizontal or vertical line (112.95,233)->(112.94999999999999,268)` at
  `src/diagrams/activity/layout/snake-merge-worm.ts:38`: two x values that differ in the last bit are compared
  exactly. `renderSync` draws an error page and `renderXdotSync` reports `error: internal`. All three render under
  `DeterministicMeasurer`.
- **Impact**: Pre-existing and in the SVG too; not caused by the export. Same class as #448 (an internal error on
  a fixture). Not fixed here: what upstream compares at that point has not been read.
- **Confidence**: High (observed), cause in upstream terms unread

## Observation: the warning banner is not colour-mapped in our SVG
- **Context**: Comparing an export page with our SVG under `skinparam monochrome true` with a deprecated
  `#pink:old;` step.
- **Finding**: The jar maps the banner (`fill="#F9F9F9"`, `stroke:#DDD`; oracle renders of an activity and a
  sequence source). `withWarningBanner` (`src/core/skinparam-warnings.ts:162`) draws the banner on a graphic of
  its own after the body was mapped, so our SVG keeps `#FFC`/`#FD8`. Its three callers are activity, sequence and
  description. Class and state draw the banner with their block (`warningBannerOver`, `:203`) on the page's
  graphic and get the jar's colours, and so does every xdot export.
- **Impact**: Pre-existing SVG defect of activity, sequence and description. A page-vs-SVG comparison of such a
  source differs for this reason only.
- **Confidence**: High

## Observation: `[[url]] if (…)` drew no link in a probe
- **Context**: Looking for a source with a linked node other than a list item.
- **Finding**: `[[http://a.example{tip}]] if (x?) then` produced no `<a>` in our SVG. A list item
  (`- open [[http://a.example{tip}]]`, `CommandActivityList.java:100-111`) does.
- **Impact**: Unknown: the jar was not rendered for this source and the parser path was not read.
- **Confidence**: Low
