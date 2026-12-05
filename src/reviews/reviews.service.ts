import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByBook(bookId: string) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException(`Book with ID ${bookId} not found`);
    }

    const reviews = await this.prisma.review.findMany({
      where: { bookId },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              reviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount
            ).toFixed(1),
          )
        : 0;

    return {
      bookId,
      averageRating,
      reviewCount,
      reviews,
    };
  }

  async create(bookId: string, userId: string, createReviewDto: CreateReviewDto) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException(`Book with ID ${bookId} not found`);
    }

    const existing = await this.prisma.review.findFirst({
      where: { bookId, userId },
    });

    if (existing) {
      throw new ConflictException('You have already submitted a review for this book');
    }

    return this.prisma.review.create({
      data: {
        bookId,
        userId,
        rating: createReviewDto.rating,
        comment: createReviewDto.comment?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });
  }

  async remove(reviewId: string, user: { id?: string; sub?: string; role?: string }) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${reviewId} not found`);
    }

    const actorId = user.id || user.sub;
    const isOwner = review.userId === actorId;
    const isLibrarian = user.role === Role.LIBRARIAN;

    if (!isOwner && !isLibrarian) {
      throw new ForbiddenException('You can only delete your own reviews');
    }

    return this.prisma.review.delete({
      where: { id: reviewId },
    });
  }
}
