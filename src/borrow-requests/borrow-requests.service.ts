import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowStatus } from '@prisma/client';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createDto: CreateBorrowRequestDto) {
    const targetBookId =
      createDto.bookId ||
      (Array.isArray(createDto.bookIds) && createDto.bookIds[0]);

    if (!targetBookId) {
      throw new BadRequestException('A valid bookId must be provided');
    }

    const book = await this.prisma.book.findUnique({
      where: { id: targetBookId },
    });

    if (!book) {
      throw new NotFoundException(`Book with ID ${targetBookId} not found`);
    }

    // Default due date to 14 days ahead if not explicitly provided
    const dueDate = createDto.dueDate
      ? new Date(createDto.dueDate)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: targetBookId,
        status: BorrowStatus.PENDING,
        dueDate,
      },
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async findAll(status?: BorrowStatus) {
    const where: any = {};
    if (status) {
      where.status = status;
    }

    return this.prisma.borrowRequest.findMany({
      where,
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(userId: string) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: {
        book: { include: { genre: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    if (!request) {
      throw new NotFoundException(`Borrow request with ID ${id} not found`);
    }

    return request;
  }

  async update(id: string, updateDto: UpdateBorrowRequestDto) {
    const existing = await this.findOne(id);

    let returnDate: Date | null = existing.returnDate;
    let fineAmount: number = existing.fineAmount;
    let borrowDate: Date | null = existing.borrowDate;
    let dueDate: Date | null = existing.dueDate;

    if (updateDto.dueDate) {
      dueDate = new Date(updateDto.dueDate);
    }

    if (updateDto.status === BorrowStatus.BORROWED && !existing.borrowDate) {
      borrowDate = new Date();
      if (!dueDate) {
        dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      }
    }

    if (updateDto.status === BorrowStatus.RETURNED) {
      returnDate = updateDto.returnDate
        ? new Date(updateDto.returnDate)
        : new Date();

      if (dueDate) {
        // Auto-calculating fines on late returns
        fineAmount = calculateFine(dueDate, returnDate, 1.0);
      }

      if (updateDto.fineAmount !== undefined) {
        fineAmount = updateDto.fineAmount;
      }
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data: {
        status: updateDto.status ?? existing.status,
        borrowDate,
        dueDate,
        returnDate,
        fineAmount,
      },
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }
}
