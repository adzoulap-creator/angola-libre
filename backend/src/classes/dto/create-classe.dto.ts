import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class CreateClasseDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  niveau: string;

  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{1,20}$/)
  site?: string;
}