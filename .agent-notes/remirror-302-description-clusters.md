# #302 step 2: description clusters through core `Cluster#drawU`

## Observation: every group's title alignment is the title style's
- **Context**: Switching description's svek draw to `solved-svek-pass.ts#drawCluster` lost 19 component and usecase
  rows on the first trial.
- **Finding**: `Cluster.java:401` passes `clusterHeader.getTitleHorizontalAlignment()`, the title style's alignment
  (`ClusterHeader.java:167-169`), for every group. `svek-result-cluster.ts#titleAlignmentOf` read the group style's
  for a non-state group; description's own assembly had hidden that. It now reads the title style for all groups.
  This supersedes the step 1 note that asked steps 2 and 3 to move their groups.
- **Impact**: Legacy activity partitions share `buildCluster`; the activity survey is part of this step's check.
- **Confidence**: High

## Observation: `url of X is` never reached the model entity
- **Context**: Row `tukipe-82-ziva562` drew no `<a>` around a group once core drew the cluster.
- **Finding**: Core `Cluster#drawU` reads `group.getUrl99()`. The description command set the link on the AST record
  only; upstream calls `entity.addUrl(url)` (`CommandUrl.java:104`). The command now calls
  `description-entity-attributes.ts#addUrl` as a declaration does.
- **Impact**: Any core image that reads `entity.getUrl99()` now sees a link given by a `url of` line.
- **Confidence**: High

## Observation: hand-patched themes no longer style a description cluster
- **Context**: Three tests in `tests/unit/description/renderer.test.ts` patched `theme.colors.elements.package` and
  expected the cluster to follow.
- **Finding**: Core reads the diagram's style builder (`Cluster#getStyle`, `ClusterHeader#getStyle`), never the theme.
  The tests now give the same values in the source (`skinparam packageFontSize`, `skinparam packageBackgroundColor`,
  `<style> package { Shadowing }`), each checked against the jar at 0 diffs.
- **Impact**: A test that styles a description group writes PlantUML source. `DescriptionEntityStyle` holds no
  cluster styles any more, and `theme-element-resolve.ts#resolveClusterTitleAlignment` is gone.
- **Confidence**: High

## Observation: description's ELK clusters read core's `MyElkCluster` port
- **Context**: `renderer-cluster.ts` was also the ELK adapter's source for a group's header and style.
- **Finding**: `src/core/elk/my-elk-cluster-reads.ts` (moved from the legacy activity engine, typed on a
  `CucaDiagram`) now serves both engines. A description ELK group with no back colour reports `#00000000`
  (`Cluster.java:703-715`) where the engine's copy reported `none`; every authored ELK fixture stays at its count.
- **Impact**: Three forks leave the pin (the activity copy of `Cluster`, `CucaDiagramFileMakerElk`, `MyElkCluster`).
- **Confidence**: High

## Observation: a description cluster group carries no `data-source-line`
- **Context**: Comparing a cluster's `<g>` attributes before and after the switch.
- **Finding**: `svek-result-cluster.ts#groupInfoOf` reads `group.getLocation()`, which a description entity does not
  have. The comparator ignores the attribute, and description wrote none before either.
- **Impact**: Give description entities a location if the attribute is ever compared.
- **Confidence**: Medium (the jar's value for a description group was not read)
