"""Render every corpus, golden and authored source with the port and keep the SVGs; then compare two runs.

  python3 -I plans/negative-zero-numbers/measurements/sweep.py render /tmp/nzn-base.json
  python3 -I plans/negative-zero-numbers/measurements/sweep.py compare /tmp/nzn-base.json /tmp/nzn-after.json

Run from the repository root. `render` drives the survey's own worker (`svg-parity-survey.ts --render-many`), so the
options are the survey's. Sources outside the cache are copied to a scratch directory as `in.puml`, as the worker wants.
About 5 minutes for both trees. It writes nothing in the repository: the SVGs go to <out.json>, the workers' stderr to
<out.json>.log.

`render` exits 1 when a source has no SVG, and records `ERROR <cause>` for it. `compare` exits 1 on any difference other
than -0 becoming 0.
"""
import collections, json, os, queue, re, shutil, subprocess, sys, tempfile, threading

REPO = os.getcwd()
CACHE = 'test-results/dot-cache'
TREES = ('oracle/goldens', 'tests/fixtures')
WORKERS = 6
TIMEOUT_S = 90
# The rule of the gate, tests/helpers/svg-negative-zero.ts, which is the source: START_TAG, NUMERIC_ATTRIBUTES and
# NEGATIVE_ZERO there. JavaScript's \w is ASCII.
TAG = re.compile(r'<[A-Za-z][\w:.-]*((?:\s+[\w:.-]+="[^"]*")+)\s*/?>', re.ASCII)
ATTR = re.compile(r'([\w:.-]+)="([^"]*)"', re.ASCII)
NUMERIC = set('x y x1 y1 x2 y2 cx cy r rx ry dx dy width height points d viewBox transform textLength offset'.split())
NEG0 = re.compile(r'(?<![\d.])-0(?:\.0*)?(?![\d.])')


def sources(scratch):
    """(key, directory holding in.puml) for every source."""
    for t in sorted(os.listdir(CACHE)):
        for s in sorted(os.listdir(os.path.join(CACHE, t))):
            d = os.path.join(REPO, CACHE, t, s)
            if os.path.exists(os.path.join(d, 'in.puml')) and os.path.exists(os.path.join(d, 'in.svg')):
                yield f'{CACHE}/{t}/{s}', d
    n = 0
    for root in TREES:
        for base, _, files in sorted(os.walk(root)):
            for f in sorted(files):
                if f.endswith('.puml'):
                    d = os.path.join(scratch, str(n)); n += 1
                    os.makedirs(d); shutil.copy(os.path.join(base, f), os.path.join(d, 'in.puml'))
                    yield os.path.join(base, f), d


def stop(p):
    """Kill a worker and reap it. Its exit code, negative for a signal."""
    p.kill()
    code = p.wait()
    p.stdout.close()
    try:
        p.stdin.close()
    except OSError:
        pass  # the unsent rest of a write to a worker that had already died
    return code


def ask(p, d):
    """The worker's frame for one directory, and whether the time limit killed the worker."""
    expired = threading.Event()

    def expire():
        expired.set()
        p.kill()

    timer = threading.Timer(TIMEOUT_S, expire)
    timer.start()
    try:
        p.stdin.write(d + '\n')
        p.stdin.flush()
        line = p.stdout.readline()
    finally:
        timer.cancel()
    if not line:
        raise OSError('timeout' if expired.is_set() else 'the worker died')
    return json.loads(line), expired.is_set()


def worker(q, out, log):
    """Drain the queue. A failure costs its own key, never the thread: it is recorded, and the next key gets a new worker."""
    p = None
    while True:
        try:
            key, d = q.get_nowait()
        except queue.Empty:
            break
        try:
            if p is None:
                p = subprocess.Popen(['node_modules/.bin/jiti', 'scripts/svg-parity-survey.ts', '--render-many'],
                                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=log, text=True, encoding='utf-8')
            frame, dead = ask(p, d)
            out[key] = frame.get('svg') or 'ERROR ' + frame.get('error', '?')
        except (OSError, ValueError) as e:
            dead = True
            out[key] = f'ERROR {type(e).__name__}: {e}'
        if dead and p is not None:
            code = stop(p)
            p = None
            if out[key].startswith('ERROR '):
                out[key] += f' (exit code {code})'
    if p is not None:
        p.stdin.close()
        p.wait()


def negative_zeros(svg):
    n = 0
    for tag in TAG.finditer(svg):
        for a, v in ATTR.findall(tag.group(1)):
            if a in NUMERIC:
                n += len(NEG0.findall(v))
    return n


def is_error(svg):
    return svg.startswith('ERROR ')


def render(path):
    log_path = path + '.log'
    with tempfile.TemporaryDirectory() as scratch, open(log_path, 'w') as log:
        q = queue.Queue()
        for item in sources(scratch):
            q.put(item)
        total = q.qsize()
        print('sources', total, flush=True)
        out = {}
        # Daemons, so that Ctrl-C ends the run; the workers then read the end of their input and stop.
        threads = [threading.Thread(target=worker, args=(q, out, log), daemon=True) for _ in range(WORKERS)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
    with open(path + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(out, f)
    os.replace(path + '.tmp', path)
    errors = {k: v for k, v in sorted(out.items()) if is_error(v)}
    rows = {k: negative_zeros(v) for k, v in sorted(out.items()) if not is_error(v)}
    print('renders', len(out), 'errors', len(errors),
          'files with -0', sum(n > 0 for n in rows.values()), 'tokens', sum(rows.values()))
    for k, n in rows.items():
        if n:
            print('  ', k, n)
    for k, v in errors.items():
        print('  ', k, v[:200])
    if errors or total == 0 or len(out) != total:
        sys.exit(f'{len(errors)} errors, {total - len(out)} sources without a render, of {total}; stderr in {log_path}')


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def compare(a, b):
    x, y = load(a), load(b)
    one_sided = sorted(x.keys() ^ y.keys())
    print('keys only in one run', len(one_sided))
    for k in one_sided:
        print('  ', k, 'only in', a if k in x else b)
    errors = [k for k in sorted(x.keys() & y.keys()) if is_error(x[k]) or is_error(y[k])]
    print('keys with an error in either run', len(errors))
    for k in errors:
        print('  ', k)
    kinds = collections.Counter()
    for k in sorted((x.keys() & y.keys()) - set(errors)):
        if x[k] != y[k]:
            # Code review: this substitutes -0 over the whole SVG on both sides, so a 0 -> -0 change, or a text or id edit
            # that differs only by -0, also counts as "only -0 became 0". Revisit if compare is evidence for more than the
            # two known kenari-17 renders.
            kind = 'only -0 became 0' if NEG0.sub('0', x[k]) == NEG0.sub('0', y[k]) else 'OTHER'
            kinds[kind] += 1
            print('  ', k, kind)
    print('changed renders', sum(kinds.values()), dict(kinds))
    if one_sided or errors or kinds['OTHER']:
        sys.exit(1)


if __name__ == '__main__':
    {'render': render, 'compare': compare}[sys.argv[1]](*sys.argv[2:])
