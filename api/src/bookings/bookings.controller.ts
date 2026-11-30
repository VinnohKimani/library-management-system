import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  create(@Req() req: any, @Body() createBookingDto: CreateBookingDto) {
    const userId = req.user.sub || req.user.id;
    return this.bookingsService.create(userId, createBookingDto);
  }

  @Get('spaces')
  findAllSpaces() {
    return this.bookingsService.findAllSpaces();
  }

  @Get()
  findAll(@Req() req: any) {
    if (req.user.role === Role.LIBRARIAN) {
      return this.bookingsService.findAll();
    }
    const userId = req.user.sub || req.user.id;
    return this.bookingsService.findByUser(userId);
  }

  @Get('all')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAllAdmin() {
    return this.bookingsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookingsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateBookingDto) {
    return this.bookingsService.update(id, updateDto);
  }
}
