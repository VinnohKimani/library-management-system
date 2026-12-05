import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      space: {
        findUnique: jest.fn<(...args: any[]) => any>(),
        findMany: jest.fn<(...args: any[]) => any>(),
      },
      booking: {
        findFirst: jest.fn<(...args: any[]) => any>(),
        create: jest.fn<(...args: any[]) => any>(),
        findMany: jest.fn<(...args: any[]) => any>(),
        findUnique: jest.fn<(...args: any[]) => any>(),
        update: jest.fn<(...args: any[]) => any>(),
      },
    };

    service = new BookingsService(prismaMock as any);
  });

  it('should create a confirmed booking when space exists and there is no time conflict', async () => {
    const space = { id: 'space-1', name: 'Quiet Study Pod A', capacity: 1 };
    const created = {
      id: 'booking-1',
      spaceId: 'space-1',
      userId: 'user-1',
      startTime: new Date('2026-12-10T10:00:00.000Z'),
      endTime: new Date('2026-12-10T12:00:00.000Z'),
      status: BookingStatus.CONFIRMED,
      purpose: 'Exam prep',
      space,
    };

    prismaMock.space.findUnique.mockResolvedValue(space);
    prismaMock.booking.findFirst.mockResolvedValue(null);
    prismaMock.booking.create.mockResolvedValue(created);

    const result = await service.create('user-1', {
      spaceId: 'space-1',
      startTime: '2026-12-10T10:00:00.000Z',
      endTime: '2026-12-10T12:00:00.000Z',
      purpose: 'Exam prep',
    });

    expect(result).toEqual(created);
    expect(prismaMock.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 'space-1',
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: new Date('2026-12-10T12:00:00.000Z') },
        endTime: { gt: new Date('2026-12-10T10:00:00.000Z') },
      },
    });
    expect(prismaMock.booking.create).toHaveBeenCalledTimes(1);
  });

  it('should throw ConflictException when an overlapping booking exists', async () => {
    prismaMock.space.findUnique.mockResolvedValue({
      id: 'space-1',
      name: 'Quiet Study Pod A',
    });
    prismaMock.booking.findFirst.mockResolvedValue({
      id: 'existing-booking',
      spaceId: 'space-1',
      status: BookingStatus.CONFIRMED,
      startTime: new Date('2026-12-10T09:30:00.000Z'),
      endTime: new Date('2026-12-10T11:30:00.000Z'),
    });

    await expect(
      service.create('user-2', {
        spaceId: 'space-1',
        startTime: '2026-12-10T10:00:00.000Z',
        endTime: '2026-12-10T12:00:00.000Z',
      }),
    ).rejects.toThrow(ConflictException);

    expect(prismaMock.booking.create).not.toHaveBeenCalled();
  });

  it('should throw NotFoundException when the requested space does not exist', async () => {
    prismaMock.space.findUnique.mockResolvedValue(null);

    await expect(
      service.create('user-1', {
        spaceId: 'missing-space',
        startTime: '2026-12-10T10:00:00.000Z',
        endTime: '2026-12-10T11:00:00.000Z',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should throw BadRequestException when endTime is not after startTime', async () => {
    prismaMock.space.findUnique.mockResolvedValue({
      id: 'space-1',
      name: 'Quiet Study Pod A',
    });

    await expect(
      service.create('user-1', {
        spaceId: 'space-1',
        startTime: '2026-12-10T12:00:00.000Z',
        endTime: '2026-12-10T11:00:00.000Z',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
