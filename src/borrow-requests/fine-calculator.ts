/**
 * Calculates late return fines for borrowed books.
 *
 * @param dueDate - The agreed return deadline.
 * @param returnDate - The actual date/time the book was returned.
 * @param ratePerDay - The daily fine amount charged for overdue items (default: 1.0).
 * @returns Total fine amount as a number (0 if returned on or before due date).
 */
export function calculateFine(
  dueDate: Date | string | number,
  returnDate: Date | string | number,
  ratePerDay: number = 1.0,
): number {
  const due = new Date(dueDate);
  const ret = new Date(returnDate);

  if (isNaN(due.getTime()) || isNaN(ret.getTime())) {
    throw new Error('Invalid date provided to calculateFine');
  }

  // If returned on or before due date, no fine is assessed
  if (ret.getTime() <= due.getTime()) {
    return 0;
  }

  const diffMs = ret.getTime() - due.getTime();
  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const lateDays = Math.ceil(diffMs / MS_PER_DAY);

  return Math.max(0, lateDays * ratePerDay);
}
