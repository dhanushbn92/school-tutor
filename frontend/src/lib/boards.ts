/**
 * Syllabus boards supported by the platform. Mirrors
 * `app/core/boards.py` on the backend — adding a new board is a paired
 * change in both files. Order is the dropdown's display order so most
 * common (CBSE) sits at the top.
 */
export const VALID_BOARDS = [
  "CBSE",
  "NIOS",
  "ICSE",
  "State Board",
  "Other",
] as const;

/**
 * Helper for `<option>` labels in subject dropdowns: prefixes the
 * board so admins can tell `[CBSE] Mathematics` from `[NIOS]
 * Mathematics` at a glance. Use:
 *
 *   <option value={s.id}>{labelForSubject(s)}</option>
 *
 * where `s` has at least `name` and `board` fields.
 */
export function labelForSubject(s: { name: string; board?: string }): string {
  if (!s.board) return s.name;
  return `[${s.board}] ${s.name}`;
}
