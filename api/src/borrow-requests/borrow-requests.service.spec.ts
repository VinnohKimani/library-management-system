import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      book: { findUnique: jest.fn<(...args: any[]) => any>() },
      borrowRequest: {
        create: jest.fn<(...args: any[]) => any>(),
        findMany: jest.fn<(...args: any[]) => any>(),
        findUnique: jest.fn<(...args: any[]) => any>(),
        update: jest.fn<(...args: any[]) => any>(),
      },
    };

    service = new BorrowRequestsService(prismaMock as any);
  });

  it('should create a PENDING borrow request for an existing book', async () => {
    const book = { id: 'book-1', title: 'Dune' };
    const created = {
      id: 'req-1',
      userId: 'user-1',
      bookId: 'book-1',
      status: BorrowStatus.PENDING,
      fineAmount: 0,
    };

    prismaMock.book.findUnique.mockResolvedValue(book);
    prismaMock.borrowRequest.create.mockResolvedValue(created);

    const result = await service.create('user-1', { bookId: 'book-1' });
    expect(result).toEqual(created);
    expect(prismaMock.borrowRequest.create).toHaveBeenCalledTimes(1);
  });

  it('should throw BadRequestException if no bookId is supplied', async () => {
    await expect(service.create('user-1', {})).rejects.toThrow(BadRequestException);
  });

  it('should throw NotFoundException if the requested book does not exist', async () => {
    prismaMock.book.findUnique.mockResolvedValue(null);

    await expect(
      service.create('user-1', { bookId: 'non-existent' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should compute fineAmount = 0 when returned on or before the dueDate', async () => {
    const dueDate = new Date('2026-12-10T12:00:00.000Z');
    const existing = {
      id: 'req-1',
      userId: 'user-1',
      bookId: 'book-1',
      status: BorrowStatus.BORROWED,
      borrowDate: new Date('2026-11-26T12:00:00.000Z'),
      dueDate,
      returnDate: null,
      fineAmount: 0,
    };

    prismaMock.borrowRequest.findUnique.mockResolvedValue(existing);
    prismaMock.borrowRequest.update.mockImplementation(async ({ data }: any) => ({
      ...existing,
      ...data,
    }));

    const result = await service.update('req-1', {
      status: BorrowStatus.RETURNED,
      returnDate: '2026-12-09T12:00:00.000Z',
    });

    expect(result.status).toBe(BorrowStatus.RETURNED);
    expect(result.fineAmount).toBe(0);
  });

  it('should auto-calculate overdue fineAmount when returned late', async () => {
    const dueDate = new Date('2026-12-01T12:00:00.000Z');
    const existing = {
      id: 'req-2',
      userId: 'user-1',
      bookId: 'book-1',
      status: BorrowStatus.BORROWED,
      borrowDate: new Date('2026-11-17T12:00:00.000Z'),
      dueDate,
      returnDate: null,
      fineAmount: 0,
    };

    prismaMock.borrowRequest.findUnique.mockResolvedValue(existing);
    prismaMock.borrowRequest.update.mockImplementation(async ({ data }: any) => ({
      ...existing,
      ...data,
    }));

    const result = await service.update('req-2', {
      status: BorrowStatus.RETURNED,
      returnDate: '2026-12-05T12:00:00.000Z', // 4 days late at 1.0/day
    });

    expect(result.status).toBe(BorrowStatus.RETURNED);
    expect(result.fineAmount).toBe(4);
  });
});
