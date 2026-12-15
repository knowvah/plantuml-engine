/**
 * Guard against PlantUML's time-based error-page donation decorations
 * (mission class-divergence-drive-6, T0c; finding filed at
 * `.agent-notes/cdd5-T0e-error-page-time-decoration.md`).
 *
 * `PSystemError#getTextBlock` decorates every error page with the message
 * `MessageSelector.selectNow` (`MessageSelector.java#selectNow`) picks from
 * `src/main/resources/net/sourceforge/plantuml/error/messages.yaml`. Its
 * clock rules, whose cron field reads the minute of the local hour:
 *
 *   github-sponsors  every ten minutes (cron step 10)
 *   patreon          "1,8,13,55 * * * *"
 *   liberapay        "15 * * * *"
 *
 * The only way to silence them is a licence or Vega mode, so every error page
 * rendered in one of those eleven minutes carries an extra banner (rect +
 * PNG) that a plain-minute capture never has. cdd5 found decorated captures
 * in both the committed oracle cache and a golden after a re-pin landed on a
 * decorated minute. (The fourth rule, `arecibo`, depends on the source.)
 *
 * `runInPlainMinute` waits out a currently-decorated minute, runs `fn`, and
 * retries the whole wait-then-call cycle if the minute at the END of `fn`
 * is ALSO decorated -- a render that straddled the minute boundary (e.g.
 * started at :47:59, finished at :48:02) is exactly as contaminated as one
 * that started inside a decorated minute. Clock and sleep are injected
 * (testability.md #5: inject non-determinism) so no test ever sleeps for
 * real. Shell precedent: `plans/class-divergence-drive-5/measurements/t0c/
 * safe-render-one.sh`, which polled the minutes of its day with `date -u`.
 */

/** The minutes of the three clock rules of `messages.yaml` quoted above --
 *  not re-derived, since that file is the spec. */
const DECORATION_MINUTES: ReadonlySet<number> = new Set([0, 10, 20, 30, 40, 50, 1, 8, 13, 55, 15]);

/** Whether a clock rule of `messages.yaml` draws a banner at `minute`. */
export function isDecorationMinute(minute: number): boolean {
  return DECORATION_MINUTES.has(minute);
}

function minuteOf(nowMs: number): number {
  return Math.floor(nowMs / 60_000) % 60;
}

/** Current time in epoch milliseconds. Production default is `Date.now`. */
export type GuardClock = () => number;

/** Suspends for `ms` milliseconds. Production default is a real timer. */
export type GuardSleep = (ms: number) => Promise<void>;

/** Poll interval while waiting out a decorated minute. Matches the
 *  precedent shell guard's `sleep 2` (safe-render-one.sh:12). */
export const POLL_INTERVAL_MS = 2_000;

const realSleep: GuardSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitOutDecorationMinute(now: GuardClock, sleep: GuardSleep): Promise<void> {
  while (isDecorationMinute(minuteOf(now()))) {
    await sleep(POLL_INTERVAL_MS);
  }
}

/**
 * Runs `fn` (sync or async) entirely outside decorated minutes: waits out a
 * decorated minute before the first call, and retries (wait, then call
 * again) whenever the minute at the end of `fn` is decorated too. `now`/
 * `sleep` default to real wall-clock time; tests inject fakes so the
 * decorated minutes per hour never cause a real sleep in CI.
 */
export async function runInPlainMinute<T>(
  fn: () => T | Promise<T>,
  now: GuardClock = Date.now,
  sleep: GuardSleep = realSleep,
): Promise<T> {
  for (;;) {
    await waitOutDecorationMinute(now, sleep);
    const result = await fn();
    if (!isDecorationMinute(minuteOf(now()))) return result;
  }
}
