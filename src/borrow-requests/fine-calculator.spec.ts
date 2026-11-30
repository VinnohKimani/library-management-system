import { describe, it, expect } from '@jest/globals';
import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('should return 0 when a book is returned before the due date (on-time)', () => {
    const dueDate = new Date('2026-11-20T12:00:00Z');
    const returnDate = new Date('2026-11-18T10:00:00Z');
    const fine = calculateFine(dueDate, returnDate, 2.0);
    expect(fine).toBe(0);
  });

  it('should return 0 when a book is returned exactly on the due date (on-time)', () => {
    const dueDate = new Date('2026-11-20T12:00:00Z');
    const returnDate = new Date('2026-11-20T12:00:00Z');
    const fine = calculateFine(dueDate, returnDate, 1.5);
    expect(fine).toBe(0);
  });

  it('should calculate the correct fine amount when a book is returned late', () => {
    const dueDate = new Date('2026-11-20T12:00:00Z');
    const returnDate = new Date('2026-11-23T12:00:00Z'); // 3 days overdue
    const ratePerDay = 2.5;
    const fine = calculateFine(dueDate, returnDate, ratePerDay);
    expect(fine).toBe(7.5); // 3 * 2.5
  });

  it('should calculate fine when dates are passed as ISO strings', () => {
    const dueDate = '2026-11-10T00:00:00.000Z';
    const returnDate = '2026-11-15T00:00:00.000Z'; // 5 days overdue
    const fine = calculateFine(dueDate, returnDate, 1.0);
    expect(fine).toBe(5);
  });

  it('should throw an error for invalid date inputs', () => {
    expect(() => calculateFine('invalid-date', '2026-11-20')).toThrow(
      'Invalid date provided to calculateFine',
    );
  });
});
