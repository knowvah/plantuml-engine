/** Names that the include tests share. */

/** An archive beside the diagram. Its entries are stored as `arch.zip/<entry>`. */
export const ARCHIVE = 'arch.zip';

/** A url that the default security profile allows. */
export const INCLUDE_URL = 'https://example.com/doc.puml';

/** A file that holds two diagrams. */
export const TWO_BLOCKS = '@startuml(id=ONE)\nclass First\n@enduml\n@startuml(id=TWO)\nclass Second\n@enduml';

/** Where `!theme zz` is read from, beside the file that names it. */
export const ZZ_THEME_FILE = 'puml-theme-zz.puml';
