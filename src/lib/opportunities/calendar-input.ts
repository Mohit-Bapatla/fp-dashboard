/** Calendar inputs and Prisma's timestamp columns share the UTC day convention. */
export function parseCalendarInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000"))
    return null;
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value)
    return null;
  return date;
}

/**
 * Date controls display only the UTC day. Editing another field must not
 * discard the stored time of a verified application cutoff or program start.
 * Use the current, authorized database record, never client-supplied metadata.
 */
export function retainKnownTime(edited: Date | null, stored: Date | null) {
  return stored &&
    edited &&
    +edited % 86400000 === 0 &&
    edited.toISOString().slice(0, 10) === stored.toISOString().slice(0, 10)
    ? stored
    : edited;
}
