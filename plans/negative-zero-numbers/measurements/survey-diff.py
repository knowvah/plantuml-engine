"""Compare two directories of survey reports: python3 -I .../survey-diff.py /tmp/nzn-survey-base /tmp/nzn-survey-after

A conformant base row that the after run does not have is a lost one. Exits 1 when a conformant row is lost.
"""
import collections, json, os, sys

def rows(d):
    out = {}
    for name in sorted(n for n in os.listdir(d) if n.endswith('.json')):
        path = os.path.join(d, name)
        with open(path, encoding='utf-8') as f:
            try:
                fixtures = json.load(f)['fixtures']
            except (ValueError, KeyError) as e:
                sys.exit(f'{path}: not a survey report ({type(e).__name__}: {e})')
        for r in fixtures:
            out[(r['type'], r['slug'])] = r
    return out

a, b = rows(sys.argv[1]), rows(sys.argv[2])
for name, r in (('base', a), ('after', b)):
    print(name, len(r), dict(sorted(collections.Counter(x['verdict'] for x in r.values()).items())))
one_sided = sorted(a.keys() ^ b.keys())
print('rows only in one run', len(one_sided))
for k in one_sided:
    print('  ', '/'.join(k), 'only in', 'base' if k in a else 'after')
changed = [k for k in sorted(a.keys() & b.keys()) if a[k] != b[k]]
print('rows changed', len(changed))
for k in changed:
    print('  ', '/'.join(k), a[k]['verdict'], '->', b[k]['verdict'])
lost = [k for k in a if a[k]['verdict'] == 'conformant' and (k not in b or b[k]['verdict'] != 'conformant')]
print('conformant rows lost', len(lost))
if lost:
    sys.exit(1)
