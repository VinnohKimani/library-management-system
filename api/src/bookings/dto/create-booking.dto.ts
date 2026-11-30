import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  spaceId: string;

  @IsNotEmpty()
  startTime: string;

  @IsNotEmpty()
  endTime: string;

  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsString()
  purpose?: string;
}
