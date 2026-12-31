/**
 * The diagram types that v1.0 has to draw (#136): "every factory upstream registers", `planning/roadmap.md`. A factory
 * that is commented out there is not known, unless a signed ruling keeps it (chronology, 2026-11-03). The Java is not
 * in this repository, so the list is a copy of the constructor of `PSystemBuilder` at the commit in `oracle/pin.json`;
 * go over it when the pin moves.
 */

export interface KnownFactory {
  readonly factory: string;
  /** Its line in `PSystemBuilder.java`. */
  readonly line: number;
  /** The name before `Plugin` in `src/registered-plugins.ts`. */
  readonly plugin?: string;
  /** The ruling that leaves it out. */
  readonly excluded?: string;
}

/** `PSystemBuilder.java:127-186` at 1b659af4e. */
export const KNOWN_FACTORIES: readonly KnownFactory[] = [
  { factory: 'PSystemWelcomeFactory', line: 127, plugin: 'welcome' },
  { factory: 'PSystemColorsFactory', line: 128, plugin: 'colors' },
  { factory: 'SequenceDiagramFactory', line: 129, plugin: 'sequence' },
  { factory: 'ClassDiagramFactory', line: 130, plugin: 'class' },
  { factory: 'ActivityDiagramFactory', line: 131, plugin: 'activityLegacy' },
  { factory: 'DescriptionDiagramFactory', line: 132, plugin: 'description' },
  { factory: 'StateDiagramFactory', line: 133, plugin: 'state' },
  { factory: 'ActivityDiagramFactory3', line: 134, plugin: 'activity' },
  { factory: 'BpmDiagramFactory', line: 135, plugin: 'bpm' },
  { factory: 'PSystemLicenseFactory', line: 138, plugin: 'license' },
  { factory: 'PSystemVersionFactory', line: 139, plugin: 'version' },
  { factory: 'PSystemSkinparameterListFactory', line: 140, plugin: 'skinparameterList' },
  { factory: 'PSystemListFontsFactory', line: 141, plugin: 'listFonts' },
  { factory: 'PSystemListEmojiFactory', line: 142, plugin: 'listEmoji' },
  { factory: 'PSystemOpenIconicFactory', line: 143, plugin: 'openIconic' },
  { factory: 'PSystemListOpenIconicFactory', line: 144, plugin: 'listOpenIconic' },
  { factory: 'PSystemListArchimateSpritesFactory', line: 145, plugin: 'listArchimateSprites' },
  { factory: 'PSystemSaltFactory', line: 146, plugin: 'salt' },
  { factory: 'PSystemDotSelectorFactory', line: 147, plugin: 'dot' },
  { factory: 'NwDiagramFactory', line: 148, plugin: 'nwdiag' },
  { factory: 'MindMapDiagramFactory', line: 149, plugin: 'mindmap' },
  { factory: 'WBSDiagramFactory', line: 150, plugin: 'wbs' },
  { factory: 'ChartDiagramFactory', line: 151, plugin: 'chart' },
  { factory: 'PacketDiagramFactory', line: 152, plugin: 'packetdiag' },
  {
    factory: 'PSystemSudokuFactory',
    line: 156,
    excluded: 'the MIT edition removes it (PSystemBuilder.java:154-157; DIVERGENCES.md, "Sudoku is not included")',
  },
  {
    factory: 'PSystemDitaaFactory',
    line: 159,
    excluded: 'the MIT edition removes it, and the ruling of 2026-11-04 drops it (#111)',
  },
  { factory: 'PSystemDefinitionFactory', line: 162, plugin: 'definition' },
  { factory: 'ListSpriteDiagramFactory', line: 163, plugin: 'listSprite' },
  { factory: 'PSystemMathFactory', line: 164, plugin: 'math' },
  { factory: 'PSystemLatexFactory', line: 165, plugin: 'latex' },
  { factory: 'PSystemCreoleFactory', line: 166, plugin: 'creole' },
  { factory: 'PSystemPathFactory', line: 168, plugin: 'path' },
  { factory: 'GanttDiagramFactory', line: 170, plugin: 'gantt' },
  { factory: 'ChronologyDiagramFactory', line: 171, plugin: 'chronology' },
  { factory: 'FlowDiagramFactory', line: 172, plugin: 'flow' },
  { factory: 'TimingDiagramFactory', line: 173, plugin: 'timing' },
  { factory: 'HelpFactory', line: 174, plugin: 'help' },
  { factory: 'WireDiagramFactory', line: 175, plugin: 'wire' },
  { factory: 'JsonDiagramFactory', line: 176, plugin: 'json' },
  { factory: 'GitDiagramFactory', line: 177, plugin: 'git' },
  { factory: 'FilesDiagramFactory', line: 178, plugin: 'files' },
  { factory: 'BoardDiagramFactory', line: 179, plugin: 'board' },
  { factory: 'YamlDiagramFactory', line: 180, plugin: 'yaml' },
  { factory: 'HclDiagramFactory', line: 181, plugin: 'hcl' },
  { factory: 'PSystemEbnfFactory', line: 182, plugin: 'ebnf' },
  { factory: 'PSystemRegexFactory', line: 183, plugin: 'regex' },
  { factory: 'ChenEerDiagramFactory', line: 185, plugin: 'chen' },
  { factory: 'CrashDiagramFactory', line: 186, plugin: 'crash' },
];

/**
 * What is wrong between the factories and the plugins: a factory with no plugin and no ruling, and a plugin that no
 * factory asks for. `extra` names the plugins that are ours on purpose.
 */
export function factoryProblems(
  factories: readonly KnownFactory[],
  plugins: readonly string[],
  extra: readonly string[] = [],
): string[] {
  const registered = new Set(plugins);
  const missing = factories
    .filter(({ plugin, excluded }) => excluded === undefined && (plugin === undefined || !registered.has(plugin)))
    .map(
      ({ factory, line, plugin }) => `${factory} (PSystemBuilder.java:${line}): no plugin \`${plugin}\` is registered`,
    );
  const wanted = new Set([...factories.map(({ plugin }) => plugin), ...extra]);
  const strays = plugins
    .filter((name) => !wanted.has(name))
    .map((name) => `plugin \`${name}\` belongs to no known factory`);
  return [...missing, ...strays];
}
