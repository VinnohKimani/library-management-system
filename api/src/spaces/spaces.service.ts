import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createSpaceDto: CreateSpaceDto) {
    return this.prisma.space.create({
      data: {
        name: createSpaceDto.name,
        capacity: createSpaceDto.capacity ?? 1,
        description: createSpaceDto.description,
        location: createSpaceDto.location,
      },
    });
  }

  async findAll() {
    return this.prisma.space.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const space = await this.prisma.space.findUnique({
      where: { id },
      include: { bookings: true },
    });

    if (!space) {
      throw new NotFoundException(`Space with ID ${id} not found`);
    }

    return space;
  }
}
