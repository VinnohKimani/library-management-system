import { IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Min } from "class-validator";

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  author: string;

  @IsString()
  @IsNotEmpty()
  isbn: string;

  @IsOptional()
  @IsUrl()
  coverUrl?: string;

  @IsInt()
  @Min(1)
  totalCopies: number;

  @IsString()
  @IsNotEmpty()
  genreId: string;
}
