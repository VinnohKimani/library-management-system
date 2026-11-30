import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { Role, BorrowStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  @Post()
  create(@Req() req: any, @Body() createDto: CreateBorrowRequestDto) {
    const userId = req.user.sub || req.user.id;
    return this.borrowRequestsService.create(userId, createDto);
  }

  @Get()
  findAll(@Req() req: any, @Query('status') status?: BorrowStatus) {
    if (req.user.role === Role.LIBRARIAN) {
      return this.borrowRequestsService.findAll(status);
    }
    const userId = req.user.sub || req.user.id;
    return this.borrowRequestsService.findByUser(userId);
  }

  @Get('all')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAllAdmin(@Query('status') status?: BorrowStatus) {
    return this.borrowRequestsService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.borrowRequestsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  update(@Param('id') id: string, @Body() updateDto: UpdateBorrowRequestDto) {
    return this.borrowRequestsService.update(id, updateDto);
  }
}
