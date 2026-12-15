/**
 * `!option svgIdPrefix`: the ids of one SVG document prefixed, so that several diagrams can be inlined in one HTML
 * page (upstream issue #3046).
 *
 * Upstream prefixes while it draws (`SvgGraphics#prefixId` and `PortableSvgDocument#applyGroupAttribute`). This port
 * has several emitters and one assembly step, so it rewrites the assembled document there instead, next to the seeded
 * `<defs>` ids (`svg-defs-seeded.ts`): the same attributes, with the same exclusions. Those are the targets of user
 * links (`[[#anchor]]`), which usually point into the page around the diagram, and the ids of an embedded SVG image.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/svg/SvgGraphics.java#computeIdPrefix
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/svg/PortableSvgDocument.java#isIdOrIdReference
 */
import { getSeed } from './klimt/drawing/svg/svg-seed.js';

/** `!option svgIdPrefix` without a value derives the prefix from the diagram seed. */
const AUTOMATIC_PREFIX = 'd';

/** Ids are XML names: letters, digits, `_`, `-` and `.`. */
const NOT_XML_NAME_CHARACTER = /[^A-Za-z0-9_.-]/g;
const XML_NAME_START = /^[A-Za-z_]/;

/** A tag with its quoted attributes, or a section whose text must not be read as tags. */
const MARKUP = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[A-Za-z](?:[^"'>]|"[^"]*"|'[^']*')*>/g;
const ID_ATTRIBUTE = /(\s(?:id|data-entity-uid|data-entity-[12])=")([^"]*")/g;
const URL_REFERENCE = /url\(#([^)]*)\)/g;

/** The prefix with its trailing `-`, or `undefined` when the option is not set. */
export function computeIdPrefix(optionValue: string | undefined, seed: bigint): string | undefined {
  if (optionValue === undefined) return undefined;
  const trimmed = optionValue.trim();
  return `${toXmlName(trimmed.length === 0 ? AUTOMATIC_PREFIX + getSeed(seed) : trimmed)}-`;
}

function toXmlName(s: string): string {
  const name = s.replace(NOT_XML_NAME_CHARACTER, '_');
  return XML_NAME_START.test(name) ? name : `_${name}`;
}

/** Every id of `document`, and every reference to one, prefixed. */
export function applyIdPrefix(document: string, prefix: string | undefined): string {
  if (prefix === undefined) return document;
  let svgDepth = 0;
  return document.replace(MARKUP, (markup) => {
    if (markup.startsWith('</svg')) svgDepth--;
    else if (/^<svg[\s>]/.test(markup) && !markup.endsWith('/>')) svgDepth++;
    // A depth of 2 is inside an embedded SVG image.
    return svgDepth > 1 || markup.startsWith('<!') ? markup : prefixTag(markup, prefix);
  });
}

function prefixTag(tag: string, prefix: string): string {
  return tag
    .replace(ID_ATTRIBUTE, (_whole, name: string, value: string) => name + prefix + value)
    .replace(URL_REFERENCE, (_whole, id: string) => `url(#${prefix}${id})`);
}
