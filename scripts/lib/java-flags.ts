/**
 * JVM flags shared by every script that runs the PlantUML jar.
 */

/** Keeps the JVM out of the window server: without it macOS registers every render as a foreground app, which takes
 *  the keyboard focus from whatever the user is typing in. The jar's drawing code never reads it. */
export const HEADLESS_FLAG = '-Djava.awt.headless=true';
