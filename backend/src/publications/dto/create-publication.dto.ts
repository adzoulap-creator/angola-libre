import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreatePublicationDto {
  @IsString({ message: 'Titre invalide' })
  @IsNotEmpty({ message: 'Le titre est obligatoire' })
  @MaxLength(120, { message: 'Le titre ne doit pas dépasser 120 caractères' })
  titre: string;

  @IsString({ message: 'Texte invalide' })
  @IsNotEmpty({ message: 'Le texte est obligatoire' })
  @MaxLength(3000, { message: 'Le texte ne doit pas dépasser 3000 caractères' })
  contenu: string;

  @IsOptional()
  @IsString()
  @MaxLength(700000, { message: 'La photo est trop lourde' })
  @Matches(/^data:image\/(jpeg|png|webp);base64,/, { message: 'Photo invalide' })
  image?: string;
}
