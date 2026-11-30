import { IsNotEmpty, IsOptional, IsString, IsDateString } from 'class-validator';

export class CreateBorrowRequestDto {
  @IsOptional()
  @IsString()
  bookId?: string;

  @IsOptional()
  bookIds?: string[];

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
