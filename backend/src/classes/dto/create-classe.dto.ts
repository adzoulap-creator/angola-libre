import { IsNotEmpty, IsString } from 'class-validator';

export class CreateClasseDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  niveau: string;
}