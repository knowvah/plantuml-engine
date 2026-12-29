/**
 * A core `SkinParam` over the stock skin with no skinparam, style or sprite of its own: what a unit test hands a
 * core image that builds its text through `Display#create0` (the skin param's creole sheet).
 */
import { SkinParam } from '../../src/core/skin/SkinParam.js';
import { createSpriteRegistry } from '../../src/core/sprite-registry.js';
import { createMindmapSkinParam } from '../../src/core/style/mindmap-style-builder.js';

export function plainSkinParam(): SkinParam {
  return new SkinParam({ style: createMindmapSkinParam({}), skinparam: new Map(), sprites: createSpriteRegistry() });
}
