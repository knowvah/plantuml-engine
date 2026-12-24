/**
 * sds (#193) contract test: core's `SkinParam`, which every engine but salt reads (csp, #350), and salt's own slice
 * mirror `SkinParam#svgDimensionStyle`, `!valueIs("svgdimensionstyle", "false")` (`SkinParam.java:1216-1218`), where
 * `valueIs` is `equalsIgnoreCase` (`SkinParam.java:367-369`): unset and `true` are true, `false` and `FALSE` are false.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:1216-1218
 */
import { describe, expect, it } from 'vitest';
import { Pragma } from '../../../src/core/skin/Pragma.js';
import { SkinParam } from '../../../src/core/skin/SkinParam.js';
import { createSpriteRegistry } from '../../../src/core/sprite-registry.js';
import { buildMindmapStyleBuilder, createMindmapSkinParam } from '../../../src/core/style/mindmap-style-builder.js';
import { SaltSkinParam } from '../../../src/diagrams/salt/PSystemSalt.js';

/** The port surface under test. */
interface DimensionStylePort {
  svgDimensionStyle(): boolean;
}

/** The `SkinParamSource` core's class is built from. */
interface PortSource {
  readonly style: ReturnType<typeof createMindmapSkinParam>;
  readonly skinparam: ReadonlyMap<string, string>;
  readonly sprites: ReturnType<typeof createSpriteRegistry>;
  readonly pragma: Pragma;
}

type PortFactory = (skinparam: ReadonlyMap<string, string>) => DimensionStylePort;

function sourceOf(skinparam: ReadonlyMap<string, string>): PortSource {
  return {
    style: createMindmapSkinParam({}),
    skinparam,
    sprites: createSpriteRegistry(),
    pragma: Pragma.createEmpty(),
  };
}

const PORTS: Readonly<Record<string, PortFactory>> = {
  core: (sp) => new SkinParam(sourceOf(sp)),
  salt: (sp) =>
    new SaltSkinParam({ styleBuilder: buildMindmapStyleBuilder({ skinparam: sp, styles: [] }), skinparam: sp }),
};

/** The value a `skinparam svgDimensionStyle <value>` line leaves; `undefined` = no such line. */
function dimensionStyleOf(factory: PortFactory, value: string | undefined): boolean {
  const skinparam = new Map(value === undefined ? [] : [['svgDimensionStyle', value]]);
  return factory(skinparam).svgDimensionStyle();
}

describe('SkinParam#svgDimensionStyle ports (SkinParam.java:1216-1218)', () => {
  for (const [engine, factory] of Object.entries(PORTS)) {
    it(`${engine}: unset/true are true, false/FALSE are false, the key is case-insensitive`, () => {
      expect(dimensionStyleOf(factory, undefined)).toBe(true);
      expect(dimensionStyleOf(factory, 'true')).toBe(true);
      expect(dimensionStyleOf(factory, 'false')).toBe(false);
      expect(dimensionStyleOf(factory, 'FALSE')).toBe(false);
      expect(factory(new Map([['SVGDIMENSIONSTYLE', 'False']])).svgDimensionStyle()).toBe(false);
    });
  }
});
