import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { CYCLES } from '../../auth/dto/register.dto';

export class CreatePublicationDto {
  @IsOptional()
  @IsString({ message: 'Titre invalide' })
  @MaxLength(120, { message: 'Le titre ne doit pas dépasser 120 caractères' })
  titre?: string;

  @IsOptional()
  @IsString({ message: 'Texte invalide' })
  @MaxLength(3000, { message: 'Le texte ne doit pas dépasser 3000 caractères' })
  contenu?: string;

  @IsOptional()
  @IsIn(CYCLES, { message: 'Cycle invalide' })
  cycle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(700000, { message: 'La photo est trop lourde' })
  @Matches(/^data:image\/(jpeg|png|webp);base64,/, { message: 'Photo invalide' })
  image?: string;
}
