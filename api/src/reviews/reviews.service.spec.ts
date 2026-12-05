import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      book: { findUnique: jest.fn<(...args: any[]) => any>() },
      review: {
        findMany: jest.fn<(...args: any[]) => any>(),
        findFirst: jest.fn<(...args: any[]) => any>(),
        findUnique: jest.fn<(...args: any[]) => any>(),
        create: jest.fn<(...args: any[]) => any>(),
        delete: jest.fn<(...args: any[]) => any>(),
      },
    };

    service = new ReviewsService(prismaMock as any);
  });

  it('should return reviews with computed averageRating and reviewCount', async () => {
    prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1', title: 'Dune' });
    prismaMock.review.findMany.mockResolvedValue([
      { id: 'r1', rating: 5, comment: 'Great' },
      { id: 'r2', rating: 4, comment: 'Solid' },
    ]);

    const result = await service.findByBook('book-1');
    expect(result.averageRating).toBe(4.5);
    expect(result.reviewCount).toBe(2);
    expect(result.reviews).toHaveLength(2);
  });

  it('should throw ConflictException when a user tries to review the same book twice', async () => {
    prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
    prismaMock.review.findFirst.mockResolvedValue({ id: 'r1', bookId: 'book-1', userId: 'u1' });

    await expect(
      service.create('book-1', 'u1', { rating: 5, comment: 'Duplicate' }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw ForbiddenException when a patron tries to delete another patron review', async () => {
    prismaMock.review.findUnique.mockResolvedValue({
      id: 'r1',
      bookId: 'book-1',
      userId: 'owner-user',
    });

    await expect(
      service.remove('r1', { id: 'other-patron', role: Role.PATRON }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should allow a LIBRARIAN to delete any review', async () => {
    const review = { id: 'r1', bookId: 'book-1', userId: 'owner-user' };
    prismaMock.review.findUnique.mockResolvedValue(review);
    prismaMock.review.delete.mockResolvedValue(review);

    const result = await service.remove('r1', { id: 'librarian-1', role: Role.LIBRARIAN });
    expect(result).toEqual(review);
    expect(prismaMock.review.delete).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });

  it('should throw NotFoundException when deleting a non-existent review', async () => {
    prismaMock.review.findUnique.mockResolvedValue(null);

    await expect(
      service.remove('missing-id', { id: 'u1', role: Role.PATRON }),
    ).rejects.toThrow(NotFoundException);
  });
});
