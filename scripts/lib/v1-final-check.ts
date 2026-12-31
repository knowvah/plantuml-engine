/**
 * The rules of the v1.0 final check (#136; "v1.0 — the definition of done", `planning/roadmap.md`). Every measured row
 * is conformant, accepted or open, and v1.0 needs the list of open ones to be empty. Pure: `v1-final-check-inputs.ts`
 * reads the rows, and `scripts/v1-final-check.ts` writes the list.
 */

/** One fixture as a committed measurement has it. */
export interface CheckRow {
  /** As `oracle/accepted-divergences.json` names it: `svg-<type>/<slug>`, or `authored-<family>/<slug>`. */
  readonly id: string;
  /** From the survey of the corpus, or from the baseline of the fixtures written here. */
  readonly source: RowSource;
  /** The jar's drawing is ours, or both are error pages. */
  readonly conformant: boolean;
  /** The first difference, or the reason its baseline gives. */
  readonly note: string;
}

export type RowSource = 'corpus' | 'authored';

/** What may account for a row that differs. */
export interface Evidence {
  /** Ids in force in the ledger, which only the maintainer signs. */
  readonly signed: ReadonlySet<string>;
  /** Rows under a standing ruling, of which a render showed that nothing beyond the ruling differs. */
  readonly verified: Readonly<Record<string, Ruling>>;
  /** The text of `DIVERGENCES.md`. */
  readonly divergences: string;
}

/**
 * `named`: DIVERGENCES.md mentions the row, or its baseline cites that file, and nobody signed it, so it is open.
 * `unexplained`: neither.
 */
export type OpenStatus = 'named' | 'unexplained';
/** The rulings that accept a kind of difference: the layout of Smetana, and a formula that KaTeX draws. */
export type Ruling = 'smetana' | 'formula';
export type RowStatus = 'conformant' | 'signed' | Ruling | OpenStatus;
export type StatusCounts = Record<RowStatus, number>;

export interface OpenRow {
  readonly status: OpenStatus;
  readonly note: string;
}

export interface CheckSummary {
  readonly counts: Readonly<Record<RowSource, StatusCounts>>;
  /** By id, sorted. */
  readonly open: Readonly<Record<string, OpenRow>>;
}

const DIVERGENCES_FILE = 'DIVERGENCES.md';

/** `cepivu-60-lobe416`: the prose calls such a row by its first word. */
const CORPUS_SLUG = /^([a-z]{6})-\d\d-[a-z]{4}\d{3}$/;

/** Whether a text mentions the row by its slug, or a corpus row by the first word of it. */
export function isNamedIn(id: string, text: string): boolean {
  const slug = id.slice(id.indexOf('/') + 1);
  const name = CORPUS_SLUG.exec(slug)?.[1] ?? slug;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w]|-(?!\\d\\d-))`).test(text);
}

export function classifyRow(row: CheckRow, evidence: Evidence): RowStatus {
  if (row.conformant) return 'conformant';
  if (evidence.signed.has(row.id)) return 'signed';
  const ruling = evidence.verified[row.id];
  if (ruling !== undefined) return ruling;
  const named = row.note.includes(DIVERGENCES_FILE) || isNamedIn(row.id, evidence.divergences);
  return named ? 'named' : 'unexplained';
}

interface LedgerEntry {
  readonly match: { readonly id?: string; readonly idPattern?: string };
}

/** The ids the ledger accepts. Its `retired` entries are not in force, and no entry in force is a pattern today. */
export function ledgerIds(ledger: { readonly entries: readonly LedgerEntry[] }): Set<string> {
  return new Set(
    ledger.entries.map(({ match }) => {
      if (match.id === undefined) throw new Error(`the v1.0 check does not read an idPattern: ${match.idPattern}`);
      return match.id;
    }),
  );
}

const noCounts = (): StatusCounts => ({ conformant: 0, signed: 0, smetana: 0, formula: 0, named: 0, unexplained: 0 });

export function summarize(rows: readonly CheckRow[], evidence: Evidence): CheckSummary {
  const counts = { corpus: noCounts(), authored: noCounts() };
  const open: [string, OpenRow][] = [];
  for (const row of rows) {
    const status = classifyRow(row, evidence);
    counts[row.source][status]++;
    if (status === 'named' || status === 'unexplained') open.push([row.id, { status, note: row.note }]);
  }
  return { counts, open: Object.fromEntries(open.sort(([a], [b]) => (a < b ? -1 : 1))) };
}

/** What is wrong between the open rows and the committed list, which may only shrink. */
export function pinProblems(open: readonly string[], pinned: readonly string[]): string[] {
  const inPin = new Set(pinned);
  const isOpen = new Set(open);
  return [
    ...open
      .filter((id) => !inPin.has(id))
      .map((id) => `${id}: neither conformant nor accepted, and not in the pin; the list may only shrink`),
    ...pinned.filter((id) => !isOpen.has(id)).map((id) => `${id}: closed; take it out with \`npm run v1:check\``),
  ];
}
