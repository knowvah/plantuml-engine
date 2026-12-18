/**
 * What `CommandCreateMap`, `CommandCreateJson` and `CommandCreateJsonSingleLine` share: the diagram type they accept,
 * the recording hook, and the two statements each `executeArg0` repeats.
 */
import type { Entity } from '../../abel/Entity.js';
import type { ISkinParamWithSimple } from '../../abel/ISkinParam.js';
import type { AbstractEntityDiagram } from '../../classdiagram/AbstractEntityDiagram.js';
import type { JsonNode } from '../../command/JsonNode.js';
import { BodierJSon } from '../../cucadiagram/BodierJSon.js';
import { parseColor } from '../../klimt/color/HColorSet.js';
import { CreoleMode } from '../../klimt/creole/CreoleMode.js';
import { Display } from '../../klimt/creole/Display.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { Stereotype } from '../../stereo/Stereotype.js';
import { resolveBadgeRadius } from '../../stereotype-decoration.js';

/** Upstream's `AbstractEntityDiagram`, whose skin param has the colour set (see `CommandFactoryNoteOnLink.ts`). */
export type LeafDiagram = Omit<AbstractEntityDiagram, 'getSkinParam'> & { getSkinParam(): ISkinParamWithSimple };

/**
 * PORT-ONLY, retires with the AST projections (#303): called with the new leaf, the header's groups and the
 * diagram once the command succeeded, so an engine can keep the written tokens its layout still reads (clst D4).
 */
export interface LeafCommandHooks<S extends LeafDiagram = LeafDiagram> {
  readonly onLeaf?: (entity: Entity, arg: RegexResult, diagram: S) => void;
}

/** `Stereotype.build(stereotype, getCircledCharacterRadius(), getFont(CIRCLED_CHARACTER), getIHtmlColorSet())`; the
 *  port resolves the radius and the spot colour itself. @see CommandCreateMap.java:219-222 */
export function setCircledStereotype(entity: Entity, stereotype: string | undefined): void {
  if (stereotype === undefined) return;
  entity.setStereotype(Stereotype.build(stereotype, resolveBadgeRadius(), undefined, parseColor));
}

/** `((BodierJSon) entity.getBodier()).setJson(json)`. @see CommandCreateJson.java:154, CommandCreateJsonSingleLine.java:146 */
export function setJson(entity: Entity, json: JsonNode): void {
  const bodier = entity.getBodier();
  if (!(bodier instanceof BodierJSon)) throw new Error('ClassCastException: not a json leaf');
  bodier.setJson(json);
}

/** The written display, else `fallback` as one creole line. @see CommandCreateMap.java:214-216, CommandCreateJson.java:212-215 */
export function leafDisplay(diagram: LeafDiagram, displayString: string | undefined, fallback: string): Display {
  const display = Display.getWithNewlines(diagram.getPragma(), displayString ?? null);
  if (!Display.isNull(display)) return display;
  return Display.getWithNewlines(diagram.getPragma(), fallback).withCreoleMode(CreoleMode.SIMPLE_LINE);
}

/** `, stereotype …` and `, background color …` of the three explanations. @see CommandCreateMap.java:143-148 */
export function decorationClause(arg: RegexResult): string {
  const stereotype = arg.get('STEREO', 0);
  const color = arg.get('COLOR', 0);
  return (
    (stereotype === undefined ? '' : `, stereotype ${stereotype}`) +
    (color === undefined ? '' : `, background color ${color}`)
  );
}

/** The url groups are parsed and never read. @see CommandCreateMap.java:157-159 */
export const URL_IGNORED = ' (the URL is currently ignored)';
