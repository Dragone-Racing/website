/** The panel saves an emptied field as "" or null: both mean "not filled in". */
export function emptyToUndefined(v: unknown): unknown {
  if (v === null) return undefined;
  if (typeof v === 'string' && v.trim() === '') return undefined;
  return v;
}
