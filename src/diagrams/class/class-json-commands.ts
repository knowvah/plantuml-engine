/**
 * `json` declaration commands for the class diagram parser — thin adapter
 * over the shared port in `core/command/CommandCreateJson.ts` (mission
 * shared-seam-extraction T9; D7).
 *
 * Upstream has no separate json-diagram engine for this form (the SEPARATE
 * `@startjson` engine — src/diagrams/json/ — is a different upstream package,
 * jsondiagram/, and is NOT touched here): `ClassDiagramFactory` registers
 * `CommandCreateJson` (118) and `CommandCreateJsonSingleLine` (119) directly
 * alongside `CommandCreateMap` (117), so a `json Name { ... }` / `json Name
 * value` line inside `@startuml` is a class-diagram leaf, exactly like `map`.
 *
 * Multiline body lines are collected via `ParseState.pendingBodyId` (the same
 * mechanism `map`/`object` bodies use) into `state.pendingJsonLines`, then
 * parsed as ONE JSON blob when the closing `}` line is reached
 * (parser.ts#closeJsonBodyIfPending calls `finalizeJsonBody`) — unlike a
 * map/object body, a json body line is not independently parseable (a bare
 * `"name": "component c1",` is not valid JSON on its own), so it cannot be
 * folded in line-by-line the way `applyMapBodyLine`/`parseObjectField` are.
 *
 * @see ~/git/plantuml/.../objectdiagram/command/CommandCreateJson.java
 * @see ~/git/plantuml/.../objectdiagram/command/CommandCreateJsonSingleLine.java
 * @see ~/git/plantuml/.../cucadiagram/BodierJSon.java
 * @see ~/git/plantuml/.../objectdiagram/ClassDiagramFactory.java (registration)
 * @see ../../core/command/CommandCreateJson.ts (the shared port)
 */

import { ColorType } from '../../core/abel/ColorType.js';
import { BodierJSon } from '../../core/cucadiagram/BodierJSon.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { BAD_COLOR, classStereotypeOf, colorAccepted } from './class-entity-attributes.js';
import type { Classifier } from './ast.js';
import type { ParseState } from './parser.js';
import { boundEntityOf, leafAt, quarkAt } from './class-ensure-classifier.js';
import type { Command } from './class-command-types.js';
import { jsonCommands, parseJsonNode, type JsonCommandHost } from '../../core/command/CommandCreateJson.js';
import { deferThrown } from './class-body-refusal.js';
import { refuseExecution } from './class-parse-state.js';

/** Upstream's own wording, verbatim, from BOTH duplicate-detection sites —
 *  `CommandCreateJson#executeNow` ("JSON already exists: " + line0.getLazzy
 *  ("CODE", 0), `CommandCreateJson.java:141-142`) and
 *  `CommandCreateJsonSingleLine#executeArg` ("JSON already exists: " +
 *  arg.get("NAME", 1), `CommandCreateJsonSingleLine.java:134-135`). Both
 *  report the SAME raw id this adapter's `resolve` already receives as
 *  `rawId` (CODE / NAME group 1 respectively), so one message suffices. */
const JSON_ALREADY_EXISTS = 'JSON already exists: ';

/** `badColor()`, a block's on its closing line, found where the JSON completes (`CommandCreateJson.java:155-162`). */
function refuseJsonColor(state: ParseState, block: boolean): void {
  const [message, score] = [BAD_COLOR.getError(), BAD_COLOR.getScore()];
  if (block) state.pendingBodyRefusal = { message, score, jsonLines: [] };
  else refuseExecution(state, message, score);
}

/**
 * Class-diagram host: `quarkInContextSafe(reuse, cleanId(id))`, refused when the quark already holds an entity
 * (`CommandCreateJson#executeArg0`, `CommandCreateJson.java:199-203`), else a `JSON` leaf there (cmc T4).
 */
function adapt(state: ParseState): JsonCommandHost<Classifier> {
  return {
    resolve(rawId, rawDisplay, stereotype, color, reuseExisting) {
      // `CommandCreateJson.java:206` / `CommandCreateJsonSingleLine.java:166`: the throwing lookup.
      const lookUp = () => quarkAt(state, rawId, reuseExisting);
      const quark = reuseExisting ? deferThrown(state, [], lookUp) : lookUp();
      if (quark === undefined) return undefined;
      if (quark.getData() !== undefined) {
        // CommandCreateJson.java:141-142 / CommandCreateJsonSingleLine.java
        // :134-135 -- entity1 is null (a duplicate quark, :202-203), so
        // executeNow/executeArg return an EXECUTION error, which aborts the
        // whole parse (parser.ts:398's `state.executionRefusal` check), not
        // a silent no-op that keeps the first declaration.
        // The block is one trace, so its refusal lands on the closing line (`pendingBodyRefusal`).
        if (reuseExisting) state.pendingBodyRefusal = { message: JSON_ALREADY_EXISTS + rawId, jsonLines: [] };
        else refuseExecution(state, JSON_ALREADY_EXISTS + rawId);
        return undefined;
      }
      const classifier = leafAt(state, quark, rawId, { kind: 'json', display: rawDisplay });
      // cmc T6: `executeArg0`'s stereotype and background (`CommandCreateJson.java:210-225`). `getColor` throws on an
      // unknown name as on a `name:value` capture; the class commands refuse both, as the jar does (cmde journal 21).
      const entity = boundEntityOf(classifier);
      if (stereotype !== undefined) entity.setStereotype(classStereotypeOf(`<<${stereotype}>>`));
      const set = (c: string) => () =>
        entity.setSpecificColorTOBEREMOVED(ColorType.BACK, HColorSet.instance().getColor(c));
      if (color !== undefined && !colorAccepted(set(color))) refuseJsonColor(state, reuseExisting);
      return classifier;
    },
    beginBody(entity) {
      // A duplicate still consumes its body so its lines don't leak to
      // `dispatchCommand` as bogus top-level commands — the same `''`
      // sentinel `applyMapOpen` uses, so `parser.ts#handlePendingBodyLine`'s
      // classifier-index lookup always misses.
      state.pendingBodyId = entity !== undefined ? entity.id : '';
    },
    setJsonValue(entity, value) {
      // The record keeps the parsed value layout reads (D6).
      entity.jsonValue = value;
      setBodierJson(entity);
    },
    refuseExecution(message, score, block) {
      // As the duplicate above: a block's refusal waits for its closing line, a single line's is immediate.
      if (block) state.pendingBodyRefusal = { message, score, jsonLines: [] };
      else refuseExecution(state, message, score);
    },
  };
}

/**
 * `((BodierJSon) entity1.getBodier()).setJson(json)`: the value `EntityImageJson` draws, for the single-line form and,
 * at its closing line, the multi-line one. @see CommandCreateJson.java:154, CommandCreateJsonSingleLine.java:146
 */
export function setBodierJson(classifier: Classifier): void {
  const bodier = classifier.entity?.getBodier();
  if (classifier.jsonValue !== undefined && bodier instanceof BodierJSon) bodier.setJson(classifier.jsonValue);
}

/**
 * JSON commands, spread into `COMMANDS` (class-commands.ts) immediately after
 * `MAP_COMMANDS` — mirrors upstream `ClassDiagramFactory.initCommandsList`'s
 * registration order.
 */
export const JSON_COMMANDS: readonly Command[] = jsonCommands<ParseState, Classifier>(adapt);

/**
 * T3 M5 (unknown-bucket-routing-repair): whether a bare-`}` candidate,
 * WITHOUT itself, already closes valid balanced JSON -- mirrors
 * `CommandCreateJson#finalVerification` (`CommandCreateJson.java:155-160`),
 * the SAME wrapped-then-bare parse attempt `core/command/
 * CommandCreateJson.ts#finalizeJsonBody` makes at real close time, tried
 * speculatively here first so `parser.ts#handlePendingBodyLine` can decide
 * whether THIS bare-`}` line is the real terminator or interior JSON
 * content. `CommandMultilines2#isValid` (`CommandMultilines2.java:105-109`)
 * only treats a line matching the END pattern as a CANDIDATE; on failure it
 * returns `OK_PARTIAL` (keep collecting), not `NOT_OK` -- so a bare `}`
 * that belongs to an unbalanced INTERIOR JSON object is correctly rejected
 * here and folded into the body instead, exactly as upstream retries on
 * every subsequent candidate until the whole block finally parses as valid,
 * balanced JSON.
 */
export function isPendingJsonBodyComplete(candidateLines: readonly string[]): boolean {
  const body = candidateLines.join('');
  return parseJsonNode('{' + body + '}') !== null || parseJsonNode(body) !== null;
}
