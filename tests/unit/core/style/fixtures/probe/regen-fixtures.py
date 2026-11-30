"""Re-dump the three style storage fixtures through probe/run.sh.

Usage: python3 -I regen-fixtures.py <repo> <outdir>, then prettier --write
Writes plantuml-skin-storage.json, mindmap-idea-styles.json and
style-parser-storage.json into <outdir> (unformatted; prettier afterwards).
style-parser-storage.json keeps each case's existing form: `full` cases are
stored whole; delta cases store the index length plus every style that
differs, by position, from the skin dump (storage-dump.ts expand()). A
<style> block folds into the skin's entries in place and appends new queries
(StyleIndex.java:154-169), so positions line up with the skin dump.
"""
import json
import os
import subprocess
import sys
import tempfile

repo, outdir = sys.argv[1], sys.argv[2]
fx = os.path.join(repo, 'tests/unit/core/style/fixtures')
run = os.path.join(fx, 'probe/run.sh')


def dump(puml, *extra):
    out = subprocess.run(['bash', run, puml, *extra], check=True,
                         capture_output=True, text=True).stdout
    return json.loads(out)


def write(name, data):
    with open(os.path.join(outdir, name), 'w') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')


skin = dump(os.path.join(fx, 'probe/r.puml'))
write('plantuml-skin-storage.json', skin)

ideas = {
    'depth': dump(os.path.join(repo, 'test-results/dot-cache/mindmap/cejije-94-xibi793/in.puml'), 'ideas'),
    'stereo': dump(os.path.join(fx, 'probe/stereo.puml'), 'ideas'),
}
write('mindmap-idea-styles.json', ideas)

with open(os.path.join(fx, 'style-parser-storage.json')) as f:
    cases = json.load(f)
result = {}
tmp = tempfile.mkdtemp()
for name, c in cases.items():
    p = os.path.join(tmp, name + '.puml')
    with open(p, 'w') as f:
        f.write(c['source'])
    full = dump(p)
    if 'full' in c:
        result[name] = {'source': c['source'], 'full': full}
        continue
    changed = {str(i): s for i, s in enumerate(full) if i >= len(skin) or skin[i] != s}
    result[name] = {'source': c['source'], 'length': len(full), 'changed': changed}
write('style-parser-storage.json', result)
