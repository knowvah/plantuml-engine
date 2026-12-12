/**
 * The worker that proves two shared holders of the stdlib build lock overlap, for
 * `tests/unit/build-stdlib-lock.test.ts` and `tests/unit/with-stdlib-build-lock.test.ts`.
 *
 * Two of these run at once. Each takes the lock, says so in its own file, and keeps the lock until it sees
 * its peer's file. Both can exit 0 only if both held the lock at the same moment: were one made to wait for
 * the other, the first would never see its peer and would exit 1 after `PEER_WAIT_MS`. No duration is
 * compared, so a worker that starts late on a busy machine only makes the test slower.
 */

/**
 * How long a holder waits for its peer: room for a late start, and the time a failing run takes. Well inside
 * `LOCK_PRESSURE_BUDGET_MS`, so a failing worker reports why before vitest times the test out.
 */
const PEER_WAIT_MS = 30_000;

/**
 * The worker's source. Its arguments are the jiti URL, the URL of the module under test, the lock path, its
 * own file and its peer's file.
 *
 * @param holdLock statements that take the lock, call `holdUntilPeer()` and release the lock; `lockModule`
 * (the imported module under test) and `lockPath` are in scope
 */
export function overlappingReaderWorkerSource(holdLock: string): string {
  return `
import { existsSync, writeFileSync } from 'node:fs';

const [, , jitiModuleUrl, lockModuleUrl, lockPath, ownFile, peerFile] = process.argv;

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function holdUntilPeer() {
  writeFileSync(ownFile, '', 'utf8');
  const deadline = Date.now() + ${PEER_WAIT_MS};
  while (!existsSync(peerFile)) {
    if (Date.now() >= deadline) {
      console.error('held the lock for ${PEER_WAIT_MS}ms and the peer never got it');
      process.exitCode = 1;
      return;
    }
    sleepSync(10);
  }
}

async function main() {
  const { createJiti } = await import(jitiModuleUrl);
  const lockModule = await createJiti(process.cwd()).import(lockModuleUrl);
  ${holdLock}
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;
}
