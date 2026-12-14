/**
 * The caller tier of a `note on link` and of a kermor group note, which core draws as `EntityImageNoteLink` from the
 * document's style builder (`EntityImageNoteLink.java:61-66`). With a caller's `RenderOptions.theme`, each property
 * the document leaves at the default skin's value takes the theme's note look (`style-caller-theme.ts`), as
 * description's own note drawing did before dsd; the builder is muted with those properties, so the core image reads
 * them as style. Without a caller theme, or with none to change, the builder itself: jar-identical.
 */
import { SkinParamDelegator } from '../../core/skin/SkinParamDelegator.js';
import type { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import type { Stereotype } from '../../core/stereo/Stereotype.js';
import type { Paint } from '../../core/paint.js';
import { callerThemeValue, hasCallerTheme } from '../../core/style-caller-theme.js';
import type { PName } from '../../core/style/PName.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { parseStyleText } from '../../core/style/StyleLoader.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import { LINK_NOTE_BUCKET } from '../../core/style-element-scope.js';
import type { LeafImageSkinParam } from '../../core/svek/image/AbstractEntityImage.js';
import type { Theme } from '../../core/theme.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import { noteFont, resolveNotePaints } from './renderer-note.js';

/** `SEQUENCEDIAG_NOTE` as a `<style>` selector. */
const NOTE_SELECTOR = 'note';

function styleToken(paint: Paint): string {
  return typeof paint === 'string' ? paint : `${paint.color1}${paint.policy}${paint.color2}`;
}

/** The theme as `ComponentType.NOTE`'s signature sees it: the {@link LINK_NOTE_BUCKET} bucket over the free note's. */
function linkNoteTheme(theme: Theme): Theme {
  const own = theme.colors.elements?.[LINK_NOTE_BUCKET];
  if (own === undefined) return theme;
  const elements = { ...theme.colors.elements, note: { ...theme.colors.elements?.['note'], ...own } };
  return { ...theme, colors: { ...theme.colors, elements } };
}

/** What the theme says of a note, by the style property core reads. */
function themeNoteValues(theme: Theme): [PName, string][] {
  const noteTheme = linkNoteTheme(theme);
  const paints = resolveNotePaints({}, noteTheme);
  const font = noteFont(noteTheme);
  return [
    ['BackGroundColor', styleToken(paints.back)],
    ['LineColor', styleToken(paints.border)],
    ['LineThickness', String(paints.stroke.getThickness())],
    ['FontName', font.family],
    ['FontSize', String(font.size)],
    ...(font.color === null ? [] : ([['FontColor', font.color]] as [PName, string][])),
  ];
}

/** `builder` with the caller's note look where the document left the default skin's. */
export function callerNoteBuilder(builder: StyleBuilder, theme: Theme): StyleBuilder {
  if (!hasCallerTheme(theme)) return builder;
  const query = StyleQueries.SEQUENCEDIAG_NOTE;
  const style = builder.getMergedStyle(query);
  const lines = themeNoteValues(theme)
    .filter(([pname, v]) => callerThemeValue(theme, query, pname, style?.value(pname), v) !== undefined)
    .map(([pname, v]) => `${pname} ${v}`);
  if (lines.length === 0) return builder;
  return builder.muteStyle(parseStyleText(BlocLines.fromArray([`${NOTE_SELECTOR} {`, ...lines, '}']), builder));
}

/** The diagram's skin param whose current builder carries the caller's note look: what a kermor group note reads. */
class CallerNoteSkinParam extends SkinParamDelegator implements LeafImageSkinParam {
  readonly atomOps: LeafImageSkinParam['atomOps'];

  constructor(
    private readonly wrapped: LeafImageSkinParam,
    private readonly builder: StyleBuilder,
  ) {
    super(wrapped);
    this.atomOps = wrapped.atomOps;
  }

  override getCurrentStyleBuilder(): StyleBuilder {
    return this.builder;
  }

  getRankdir(): Rankdir {
    return this.wrapped.getRankdir();
  }

  useOctagonForActivity(stereotype: Stereotype | undefined): boolean {
    return this.wrapped.useOctagonForActivity(stereotype);
  }
}

/** `skinParam`, or under a caller theme the one its group notes are built with. */
export function callerNoteSkinParam(skinParam: LeafImageSkinParam, theme: Theme): LeafImageSkinParam {
  const builder = skinParam.getCurrentStyleBuilder();
  const muted = callerNoteBuilder(builder, theme);
  return muted === builder ? skinParam : new CallerNoteSkinParam(skinParam, muted);
}
