/**
 * `DotMode`: how `GraphvizImageBuilder` asks for the DOT. `NO_LEFT_RIGHT_AND_XLABEL` writes every label as an
 * `xlabel` (`SvekEdge#appendLine`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/DotMode.java:38-41
 */
export const DotMode = {
  NORMAL: 'NORMAL',
  NO_LEFT_RIGHT_AND_XLABEL: 'NO_LEFT_RIGHT_AND_XLABEL',
} as const;
export type DotMode = (typeof DotMode)[keyof typeof DotMode];
