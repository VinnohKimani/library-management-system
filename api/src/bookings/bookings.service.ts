import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingStatus } from '@prisma/client';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseDateTime(timeValue: string, datePrefix?: string): Date {
    if (timeValue.includes('T') || timeValue.includes('-')) {
      const parsed = new Date(timeValue);
      if (!isNaN(parsed.getTime())) return parsed;
    }

    if (datePrefix) {
      const combined = new Date(`${datePrefix}T${timeValue}`);
      if (!isNaN(combined.getTime())) return combined;
    }

    const fallback = new Date(timeValue);
    if (!isNaN(fallback.getTime())) return fallback;

    throw new BadRequestException(`Invalid date or time value: ${timeValue}`);
  }

  async create(userId: string, createBookingDto: CreateBookingDto) {
    const space = await this.prisma.space.findUnique({
      where: { id: createBookingDto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(
        `Space with ID ${createBookingDto.spaceId} not found`,
      );
    }

    const start = this.parseDateTime(
      createBookingDto.startTime,
      createBookingDto.date,
    );
    const end = this.parseDateTime(
      createBookingDto.endTime,
      createBookingDto.date,
    );

    if (start >= end) {
      throw new BadRequestException('End time must be after start time');
    }

    // Server-side conflict check via Prisma findFirst
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: createBookingDto.spaceId,
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: end },
        endTime: { gt: start },
      },
    });

    if (conflict) {
      throw new ConflictException(
        'Space is already booked for the selected time window',
      );
    }

    return this.prisma.booking.create({
      data: {
        spaceId: createBookingDto.spaceId,
        userId,
        startTime: start,
        endTime: end,
        purpose: createBookingDto.purpose,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async findByUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        space: true,
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async findOne(id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    return booking;
  }

  async update(id: string, updateDto: UpdateBookingDto) {
    await this.findOne(id);
    return this.prisma.booking.update({
      where: { id },
      data: updateDto,
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async findAllSpaces() {
    return this.prisma.space.findMany({
      orderBy: { name: 'asc' },
    });
  }
}
