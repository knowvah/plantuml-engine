"""Write the include-resolution probes: one directory per case, `diagram.puml` beside the files it names.

    python3 -I make-probes.py <out-dir>

The folder is deleted first. So it must be absent, empty, or one that this script wrote, which it knows by a marker.

An archive is written twice: `arch.zip` for the jar, and `arch.zip.d/` with the same entries for the port's store,
which has no zip reader (key `arch.zip/<entry>`). `capture.sh` renders the jar side, `measure.mts` compares.
"""
import os
import shutil
import sys
import zipfile

MARKER = '.include-resolution-probes'

if len(sys.argv) != 2:
    sys.exit('usage: python3 -I make-probes.py <out-dir>')
B = sys.argv[1]
if os.path.isdir(B) and os.listdir(B):
    if not os.path.isfile(f'{B}/{MARKER}'):
        sys.exit(f'{B} is not empty, and this script did not write it: give another folder')
    shutil.rmtree(B)
os.makedirs(B, exist_ok=True)
open(f'{B}/{MARKER}', 'w').close()

LIB='@startuml(id=first)\nAlice -> Bob : one\n@enduml\n@startuml(id=second)\nBob -> Carol : two\n@enduml\n'
def d(body): return '@startuml\n'+body.strip('\n')+'\n@enduml\n'
P=lambda n: 'participant %s\n'%n
C={}
def s(name,body,files): C[name]=(d(body),files)
L={'lib.iuml':LIB}
s('sel-two','!include lib.iuml!0\n!include lib.iuml!1',L)
s('sel-ids','!include lib.iuml!first\n!include lib.iuml!second',L)
s('sel-missing','!include lib.iuml!5\nA->B',L)
s('sel-missing-id','!include lib.iuml!zzz\nA->B',L)
s('sel-same-twice','!include lib.iuml!0\n!include lib.iuml!0',L)
s('sel-index-and-id','!include lib.iuml!0\n!include lib.iuml!first',L)
s('sel-none-then-0','!include lib.iuml\n!include lib.iuml!0',L)
s('sel-once-other','!include lib.iuml!0\n!include_once lib.iuml!1',L)
s('sel-once-same','!include lib.iuml!0\n!include_once lib.iuml!0',L)
s('sel-many','!include_many lib.iuml!1\n!include_many lib.iuml!1',L)
s('sel-fragment','!include frag.iuml!0\n!include frag.iuml!1',{'frag.iuml':'Alice -> Bob : whole\n'})
s('sel-self','!include self.iuml!0',{'self.iuml':'@startuml\nAlice -> Bob : one\n!include self.iuml!1\n@enduml\n@startuml\nBob -> Carol : two\n@enduml\n'})
s('self-plain','!include self.iuml',{'self.iuml':'Alice -> Bob : one\n!include self.iuml\n'})
s('sel-huge','!include lib.iuml!99999999999\nA->B',L)
s('sel-regex','!include lib.iuml!fir.t',L)
s('sel-regex-bad','!include lib.iuml![\nA->B',L)
s('sel-empty','!include lib.iuml!\nA->B',L)
s('block-merge','!include m.iuml',{'m.iuml':'@startuml\nAlice -> Bob : one \\\ntwo\n@enduml\n'})
s('frag-merge','!include m.iuml',{'m.iuml':'Alice -> Bob : one \\\ntwo\n'})
s('block-uncomment','!include m.iuml',{'m.iuml':'/**\n * @startuml\n * Alice -> Bob : one\n * @enduml\n */\n'})
s('yaml-frag','!include m.iuml',{'m.iuml':'---\nk: v\n---\nAlice -> Bob : one\n'})
s('yaml-block','!include m.iuml',{'m.iuml':'@startuml\n---\nk: v\n---\nAlice -> Bob : one\n@enduml\n'})
s('err-in-block','!include m.iuml',{'m.iuml':'@startuml\nAlice -> Bob : one\n!assert 1==2\n@enduml\n'})
s('err-in-frag','!include m.iuml',{'m.iuml':'Alice -> Bob : one\n!assert 1==2\n'})
# folders
s('nest1','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!include b.iuml\n','lib/b.iuml':P('B')})
s('nest2','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!include sub/b.iuml\n!include d.iuml\n','lib/sub/b.iuml':P('B')+'!include ../c.iuml\n!include e.iuml\n','lib/c.iuml':P('C'),'lib/d.iuml':P('D'),'lib/sub/e.iuml':P('E')})
s('nest-root-only','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!include x.iuml\n','x.iuml':P('ROOT')})
s('nest-shadow','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!include x.iuml\n','x.iuml':P('ROOT'),'lib/x.iuml':P('LIB')})
s('nest-up-root','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!include ../x.iuml\n','x.iuml':P('ROOT')})
s('restore','!include lib/a.iuml\n!include x.iuml',{'lib/a.iuml':P('A')+'!include x.iuml\n','x.iuml':P('ROOT'),'lib/x.iuml':P('LIB')})
s('ident-dot','!include ./a.iuml\n!include a.iuml\n!include lib/../a.iuml',{'a.iuml':'A -> B\n','lib/z.iuml':''})
s('ident-nested','!include lib/a.iuml\n!include c.iuml',{'lib/a.iuml':P('A')+'!include ../c.iuml\n','c.iuml':'C -> D\n'})
s('ident-once','!include lib/a.iuml\n!include_once c.iuml',{'lib/a.iuml':P('A')+'!include ../c.iuml\n','c.iuml':'C -> D\n'})
s('sub-folder','!includesub lib/s.iuml!X',{'lib/s.iuml':'!startsub X\n'+P('A')+'!include c.iuml\n!endsub\n','lib/c.iuml':P('C')})
s('sub-nested','!include lib/a.iuml',{'lib/a.iuml':P('A')+'!includesub s.iuml!X\n','lib/s.iuml':'!startsub X\n'+P('S')+'!endsub\n'})
s('sub-comment','!includesub lib/s.iuml!X',{'lib/s.iuml':"/*\n * @startuml\n * !startsub X\n * participant A\n * !endsub\n * @enduml\n */\n"})
TH='skinparam participantBackgroundColor #FF0000\n'
s('theme-from-nested','!include lib/a.iuml',{'lib/a.iuml':'!theme zz from themes\n'+P('A'),'lib/themes/puml-theme-zz.puml':TH})
s('theme-local-nested','!include lib/a.iuml',{'lib/a.iuml':'!theme zz\n'+P('A'),'lib/puml-theme-zz.puml':TH})
s('theme-body','!theme zz from themes\nparticipant A',{'themes/puml-theme-zz.puml':TH+'!include x.iuml\n','x.iuml':P('ROOT'),'themes/x.iuml':P('THEMES')})
s('proc-caller','!include lib/m.iuml\n$go()',{'lib/m.iuml':'!procedure $go()\n!include c.iuml\n!endprocedure\n','lib/c.iuml':P('LIB'),'c.iuml':P('ROOT')})
s('proc-root-only','!include lib/m.iuml\n$go()',{'lib/m.iuml':'!procedure $go()\n!include c.iuml\n!endprocedure\n','c.iuml':P('ROOT')})
s('proc-inside','!include lib/m.iuml',{'lib/m.iuml':'!procedure $go()\n!include c.iuml\n!endprocedure\n$go()\n','lib/c.iuml':P('LIB')})
s('computed-root','!$p = "a.iuml"\n!include $p',{'a.iuml':P('A')})
s('computed-nested','!include lib/a.iuml',{'lib/a.iuml':'!$p = "b"\n!include $p.iuml\n','lib/b.iuml':P('B')})
s('colons','!include lib/a.iuml',{'lib/a.iuml':'!include ::c.iuml\n!include ::/lib/d.iuml\n','c.iuml':P('ROOT'),'lib/c.iuml':P('LIB'),'lib/d.iuml':P('D')})
s('missing','!include lib/nope.iuml\nA->B',{})
s('embed','participant A\nnote over A\n{{\n!include x.iuml\n}}\nend note',{'x.iuml':P('ROOT')})
# archive
arch={'lib/a.iuml':P('A')+'!include sub/b.iuml\n','lib/c.iuml':P('C'),'lib/sub/b.iuml':P('B')+'!include ../c.iuml\n','lib/r.iuml':'!include zf/f.iuml\n','zf/f.iuml':P('F'),'lib/esc.iuml':'!include ../../outside.iuml\n','lib/out.iuml':'!include outside.iuml\n','lib/abs.iuml':'!include /zf/f.iuml\n','lib/s.iuml':'!startsub X\n!include c.iuml\n!endsub\n','x.iuml':P('ZIP'),'two.iuml':LIB,'lib/shadow.iuml':'!include x.iuml\n','lib/x.iuml':P('ZLIB'),'puml-theme-zz.puml':TH,'themes/puml-theme-zz.puml':TH}
Z={'arch.zip':arch}
def z(name,body,files={}):
    f=dict(files); f['arch.zip']=arch; s(name,'!import arch.zip\n'+body,f)
z('zip-flat','!include x.iuml')
z('zip-nested','!include lib/a.iuml')
z('zip-root-relative','!include lib/r.iuml')
z('zip-shadow','!include lib/shadow.iuml')
z('zip-escape','!include lib/esc.iuml',{'outside.iuml':P('OUT')})
z('zip-no-local','!include lib/out.iuml',{'outside.iuml':P('OUT')})
z('zip-abs','!include lib/abs.iuml')
z('zip-local-first','!include x.iuml',{'x.iuml':P('LOCAL')})
z('zip-twice','!include two.iuml!0\n!include two.iuml!0')
z('zip-once','!include_once x.iuml\n!include_once x.iuml')
z('zip-sel','!include two.iuml!1')
z('zip-sel-missing','!include two.iuml!9\nA->B')
z('zip-sub','!includesub lib/s.iuml!X')
z('zip-missing','!include lib/nope.iuml')
z('zip-theme','!theme zz\nparticipant A')
z('zip-theme-from','!theme zz from themes\nparticipant A')
z('zip-dotdot','!include lib/../x.iuml')
z('zip-restore','!include lib/a.iuml\n!include y.iuml',{'y.iuml':P('Y')})
s('zip-two','!import one.zip\n!import arch.zip\n!include x.iuml\n!include zf/f.iuml',{'arch.zip':arch,'one.zip':{'x.iuml':P('ONE')}})
s('zip-nested-import','!include lib/i.iuml\n!include x.iuml',{'lib/i.iuml':'!import arch.zip\n','lib/arch.zip':arch})
s('zip-import-up','!include lib/i.iuml\n!include x.iuml',{'lib/i.iuml':'!import ../arch.zip\n','arch.zip':arch})
s('zip-from-nested-local','!import arch.zip\n!include lib/l.iuml',{'lib/l.iuml':'!include zf/f.iuml\n','arch.zip':arch})
s('import-late','!include x.iuml\n!import arch.zip',Z)
s('import-missing','!import nope.zip\nA->B',{})
s('import-folder','!import lib\n!include a.iuml',{'lib/a.iuml':P('A')})
s('import-computed','!$z = "arch"\n!import $z.zip\n!include x.iuml',Z)
s('define-path','!define LIB lib\n!include LIB/a.iuml',{'lib/a.iuml':P('A')})
s('define-in-include','!include defs.iuml\n!include LIB/a.iuml',{'defs.iuml':'!define LIB lib\n','lib/a.iuml':P('A')})
s('bare-var','!lib = "lib"\n!include lib/a.iuml',{'lib/a.iuml':P('A')})
s('percent-file','!include a%20b.iuml',{'a%20b.iuml':P('A')})
s('dollar-file','!include a$b.iuml',{'a$b.iuml':P('A')})
s('sel-in-sub','!include lib/a.iuml',{'lib/a.iuml':'!include two.iuml!second\n','lib/two.iuml':LIB})
s('sub-ident','!includesub s.iuml!X\n!include s.iuml',{'s.iuml':'!startsub X\nA -> B\n!endsub\n'})
s('sub-many','!includesub lib/s.iuml!X\n!include c.iuml',{'lib/s.iuml':'!startsub X\n!include c.iuml\n!endsub\n','lib/c.iuml':P('C'),'c.iuml':P('ROOT')})
s('sub-missing-file','!includesub nope.iuml!X',{})
s('sub-replay-folder','!include lib/a.iuml\n!includesub Y',{'lib/a.iuml':'!startsub Y\n!include_many c.iuml\n!endsub\n','lib/c.iuml':P('C'),'c.iuml':P('ROOT')})
s('define-once','!include lib/a.iuml\n!include lib/b.iuml',{'lib/a.iuml':'!include base.iuml\n'+P('A'),'lib/b.iuml':'!include base.iuml\n'+P('B'),'lib/base.iuml':'C -> D\n'})
s('theme-nested-from-up','!include lib/a.iuml',{'lib/a.iuml':'!theme zz from ../themes\n'+P('A'),'themes/puml-theme-zz.puml':TH})
s('python-read','!include lib/a.iuml',{'lib/a.iuml':'!python\nemit("participant " + puml.read("t.txt").strip())\n!endpy\n','lib/t.txt':'LIB\n','t.txt':'ROOT\n'})
# Added during execution (journal rows 5 and 6).
s('skin-before-block','skinparam participantBackgroundColor #FF0000\n!include lib.iuml',L)
s('import-url','!import https://plantuml.example/arch.zip\nA->B',{})
s('import-stdlib','!import <c4/c4>\nA->B',{})
s('sub-self','!includesub s.iuml!Y',{'s.iuml':'!startsub X\n'+P('X')+'!endsub\n!startsub Y\n'+P('Y')+'!includesub s.iuml!X\n!endsub\n'})
s('definelong-param','!definelong INC(file)\n!include file\n!enddefinelong\nINC(a.iuml)',{'a.iuml':P('A')})
s('proc-param','!procedure $inc($file)\n!include $file\n!endprocedure\n$inc("a.iuml")',{'a.iuml':P('A')})
s('proc-called-below','!procedure $go()\n!include c.iuml\n!endprocedure\n!include lib/a.iuml',{'lib/a.iuml':'$go()\n','lib/c.iuml':P('LIB')})
z('zip-sibling','!include lib/a.iuml\n!include l/b.iuml',{'l/b.iuml':'!include zf/f.iuml\n!theme zz\n'})
s('zip-import-sibling','!include lib/i.iuml\n!include l/b.iuml',{'lib/i.iuml':'!import ../arch.zip\n','l/b.iuml':'!include zf/f.iuml\n','arch.zip':arch})
# Added by the review (journal).
s('bracket','!include [x]\nA->B',{})
s('zip-same-name','!import a/x.zip\n!import b/x.zip\n!include one.iuml\n!include two.iuml',{'a/x.zip':{'one.iuml':P('A')},'b/x.zip':{'one.iuml':P('B'),'two.iuml':P('TWO')}})
s('zip-same-name-first','!import a/x.zip\n!import b/x.zip\n!include one.iuml',{'a/x.zip':{'one.iuml':P('A')},'b/x.zip':{'one.iuml':P('B')}})
# Upstream's own fixtures, src/test/resources/vega/nonreg/group2896 at b066ee08c.
UP = {'d.puml': '@startuml\nDave -> Eve : D with startuml\n@enduml\n',
 'lib/a.iuml': '!include sub/b.iuml\nAlice -> Bob : A\n',
 'lib/c.iuml': 'Carol -> Dave : C\n',
 'lib/r.iuml': '!include zip_inner_folder/zip_inner_file.iuml\nAlice -> Bob : R\n',
 'lib/s.iuml': '!startsub X\nEve -> Fred : SUB\n!endsub\n',
 'lib/sub/b.iuml': '!include ../c.iuml\nBob -> Carol : B\n',
 'zip_inner_folder/zip_inner_file.iuml': 'Alice -> Bob : from zip\n'}
s('up-import-zip-include','!import archive.zip\n!include zip_inner_folder/zip_inner_file.iuml',{'archive.zip':UP})
s('up-include-before-import','!include lib/c.iuml\n!import archive.zip',{'archive.zip':UP})
s('up-included-file-has-startuml','!import archive.zip\n!include d.puml',{'archive.zip':UP})
s('up-includesub-from-zip','!import archive.zip\n!includesub lib/s.iuml!X',{'archive.zip':UP})
s('up-missing-entry','!import archive.zip\n!include lib/missing.iuml',{'archive.zip':UP})
s('up-nested-relative-include','!import archive.zip\n!include lib/a.iuml',{'archive.zip':UP})
s('up-root-relative-from-nested','!import archive.zip\n!include lib/r.iuml',{'archive.zip':UP})

for n, (text, files) in C.items():
    p = f'{B}/{n}'
    os.makedirs(p)
    with open(f'{p}/diagram.puml', 'w') as f:
        f.write(text)
    for k, v in files.items():
        q = f'{p}/{k}'
        os.makedirs(os.path.dirname(q), exist_ok=True)
        if not isinstance(v, dict):
            with open(q, 'w') as f:
                f.write(v)
            continue
        with zipfile.ZipFile(q, 'w') as zf:
            for e, t in v.items():
                zf.writestr(zipfile.ZipInfo(e, (2026, 1, 1, 0, 0, 0)), t)
                os.makedirs(os.path.dirname(f'{q}.d/{e}'), exist_ok=True)
                with open(f'{q}.d/{e}', 'w') as f:
                    f.write(t)
print(len(C), 'cases')
