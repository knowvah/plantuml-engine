#!/usr/bin/env python3
"""Re-captures every spot letter outline of src/core/spot-glyph*-data.ts from the oracle jar, at full precision.

The jar draws the letter of a spot from the system font's outline (DriverCenteredCharacterSvg.java:78-86), which the
port cannot compute, so the tables hold what the jar printed. A capture has to hold every digit: one cut at three or
four decimals puts a coordinate like 20.1865234375 on a rounding tie, and the third decimal then falls either way
with the place of the spot. `--decimal 15` (CliFlag.java:313) prints the jar's own doubles.

Usage: python3 scripts/capture-spot-glyphs.py <work-dir>

For each entry of the tables it renders one source -- `class Zz << (L,#FF7700) >>` (`annotation Zz` for `@`) under the
entry's `circledCharacterFontSize`, `FontName` and `FontStyle` -- reads the spot's `<ellipse>` centre and the letter's
`<path>`, checks the capture against the entry it replaces, and rewrites the entry. An entry whose capture does not
verify is left alone and reported; the exit status is then 1.
"""
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [
    'src/core/spot-glyph-data.ts',
    'src/core/spot-glyph-sized-data.ts',
    'src/core/spot-glyph-sized-letters-data.ts',
]
ENTRY = re.compile(r"refCx: ([\d.]+),\s*refCy: ([\d.]+),\s*d:\s*((?:'[^']*'\s*(?:\+\s*)?)+),")
KEY = re.compile(r"^(\s*)(?:(?:export )?const (\w+)[^=]*= |'?([^':\s]+)'?: )\{$")
NUM = re.compile(r'-?\d+(?:\.\d+)?')
DEFAULT_SIZE = 17
LINE_WIDTH = 112
# What an old capture may differ by: its three decimals, and a centre that was itself a rounded number.
SPREAD = 1e-3 + 1e-6
SHIFT = 5e-3


def entries(text):
    """Each capture of a file with the keys that lead to it: (match, [table, key, ...])."""
    marks, at = [], 0
    for line in text.split('\n'):
        key = KEY.match(line)
        if key:
            marks.append((at, len(key.group(1)), key.group(2) or key.group(3)))
        at += len(line) + 1
    found = []
    for match in ENTRY.finditer(text):
        stack = []
        for start, indent, name in marks:
            if start > match.start():
                break
            while stack and stack[-1][0] >= indent:
                stack.pop()
            stack.append((indent, name))
        found.append((match, [name for _, name in stack]))
    return found


def spec(path):
    """(letter, size, variant key) of the entry the keys lead to."""
    table = path[0]
    if table == 'SPOT_GLYPHS_17':
        return (path[1], DEFAULT_SIZE, None)
    if table == 'SPOT_GLYPHS_BY_SIZE':
        return (path[2], int(path[1]), None)
    if table == 'BADGE_GLYPH_C_BY_FONT_SIZE':
        return ('C', int(path[1]), None)
    if table == 'BADGE_GLYPH_OTHER_LETTERS_BY_FONT_SIZE':
        return (path[1], int(path[2]), None)
    if table == 'BADGE_GLYPH_C_BY_VARIANT':
        return ('C', int(path[1].split('|')[0]), path[1])
    raise SystemExit(f'unknown table {table}')


def name_of(letter, size, variant):
    code = 'at' if letter == '@' else letter
    return f'{code}-{size}' + ('' if variant is None else '-' + variant.replace('|', '_'))


def source_of(letter, size, variant):
    lines = ['@startuml']
    if size != DEFAULT_SIZE:
        lines.append(f'skinparam circledCharacterFontSize {size}')
    if variant is not None:
        _, family, _, italic = variant.split('|')
        if family != 'monospaced':
            lines.append(f'skinparam circledCharacterFontName {family.capitalize()}')
        if italic == '1':
            lines.append('skinparam circledCharacterFontStyle italic')
    lines.append('annotation Zz' if letter == '@' else f'class Zz << ({letter},#FF7700) >>')
    lines.append('@enduml')
    return '\n'.join(lines) + '\n'


def render(work, specs):
    os.makedirs(f'{work}/in', exist_ok=True)
    sources = []
    for one in sorted(specs, key=str):
        path = f'{work}/in/{name_of(*one)}.puml'
        with open(path, 'w') as out:
            out.write(source_of(*one))
        sources.append(path)
    subprocess.run([f'{REPO}/scripts/oracle-render.sh', f'{work}/out', '--decimal', '15', *sources], check=True)


def capture(work, name):
    """(cx, cy, d) of the spot the jar drew, or None."""
    with open(f'{work}/out/{name}.svg') as svg:
        spot = re.search(r'<ellipse cx="([^"]*)" cy="([^"]*)"[^>]*/><path d="([^"]*)" fill=', svg.read())
    return None if spot is None else (float(spot.group(1)), float(spot.group(2)), spot.group(3).strip())


def mismatch(old, new):
    """None when `new` is the outline `old` holds: the same commands, each axis one shift away within SPREAD."""
    (ox, oy, od), (nx, ny, nd) = old, new
    if NUM.sub('#', od) != NUM.sub('#', nd):
        return 'commands differ'
    pairs = list(zip((float(t) for t in NUM.findall(od)), (float(t) for t in NUM.findall(nd))))
    for axis, (oc, nc) in enumerate(((ox, nx), (oy, ny))):
        rest = [(a - oc) - (b - nc) for a, b in pairs[axis::2]]
        if max(rest) - min(rest) > SPREAD:
            return f'axis {axis} spread {max(rest) - min(rest):.6f}'
        if max(abs(r) for r in rest) > SHIFT:
            return f'axis {axis} shift {max(rest, key=abs):.6f}'
    return None


def shortest(value):
    """The shortest text that reads back as the same double."""
    text = repr(float(value))
    return text[:-2] if text.endswith('.0') else text


def chunks(d, indent):
    lines, current = [], ''
    for word in d.split(' '):
        if current and len(current) + 1 + len(word) > LINE_WIDTH - indent - 6:
            lines.append(current + ' ')
            current = word
        else:
            current = word if not current else f'{current} {word}'
    lines.append(current)
    return lines


def entry_text(new, pad):
    cx, cy, d = new
    body = chunks(NUM.sub(lambda t: shortest(t.group(0)), d), len(pad) + 2)
    drawn = f"d: '{body[0]}'," if len(body) == 1 else 'd:\n' + ' +\n'.join(f"{pad}  '{b}'" for b in body) + ','
    return f'refCx: {shortest(cx)},\n{pad}refCy: {shortest(cy)},\n{pad}{drawn}'


def rewrite(work, rel):
    """Replaces every entry of one file whose capture verifies; answers the report rows."""
    path = os.path.join(REPO, rel)
    with open(path) as src:
        text = src.read()
    pieces, last, rows = [], 0, []
    for match, keys in entries(text):
        name = name_of(*spec(keys))
        old = (float(match.group(1)), float(match.group(2)), ''.join(re.findall(r"'([^']*)'", match.group(3))).strip())
        new = capture(work, name)
        verdict = 'no capture' if new is None else mismatch(old, new)
        rows.append((rel, '/'.join(keys), verdict or 'ok'))
        if verdict is not None:
            continue
        pad = ' ' * (match.start() - text.rfind('\n', 0, match.start()) - 1)
        pieces.append(text[last : match.start()] + entry_text(new, pad))
        last = match.end()
    pieces.append(text[last:])
    with open(path, 'w') as out:
        out.write(''.join(pieces))
    return rows


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    work = os.path.abspath(sys.argv[1])
    specs = set()
    for rel in FILES:
        with open(os.path.join(REPO, rel)) as src:
            specs.update(spec(keys) for _, keys in entries(src.read()))
    render(work, specs)
    rows = [row for rel in FILES for row in rewrite(work, rel)]
    left = [row for row in rows if row[2] != 'ok']
    for row in left:
        print(*row)
    print(f'{len(rows) - len(left)} of {len(rows)} entries are the jar\'s; run prettier over the three files')
    sys.exit(1 if left else 0)


main()
