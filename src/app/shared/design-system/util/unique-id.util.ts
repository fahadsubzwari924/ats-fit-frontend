let counter = 0;

/** A page-unique DOM id, e.g. `tl-field-3`. */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
