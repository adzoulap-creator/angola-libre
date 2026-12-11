import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { CYCLES } from '../../auth/dto/register.dto';
import { DOSSIER_CLOUD, EXAMENS_BIBLIOTHEQUE, MATIERES, TYPES_DOCUMENT } from '../constantes';

export class CreateRessourceDto {
  @IsString({ message: 'Titre invalide' })
  @MinLength(3, { message: 'Le titre doit contenir au moins 3 caractères' })
  @MaxLength(120, { message: 'Le titre est trop long' })
  titre: string;

  @IsIn(CYCLES, { message: 'Cycle invalide' })
  cycle: (typeof CYCLES)[number];

  @IsIn(MATIERES, { message: 'Matière invalide' })
  matiere: (typeof MATIERES)[number];

  @IsIn(TYPES_DOCUMENT, { message: 'Type invalide' })
  type: (typeof TYPES_DOCUMENT)[number];

  @IsOptional()
  @IsIn(EXAMENS_BIBLIOTHEQUE, { message: 'Examen invalide' })
  examen?: (typeof EXAMENS_BIBLIOTHEQUE)[number];

  @IsOptional()
  @IsInt({ message: 'Année invalide' })
  @Min(1990, { message: 'Année invalide' })
  @Max(2100, { message: 'Année invalide' })
  annee?: number;

  @IsString({ message: 'Fichier invalide' })
  @Matches(new RegExp(`^${DOSSIER_CLOUD}/[A-Za-z0-9_-]{6,80}$`), { message: 'Fichier invalide' })
  publicId: string;
}
