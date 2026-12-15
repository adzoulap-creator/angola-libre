import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export const ROLES_INSCRIPTION = ['PARENT', 'ELEVE', 'PROFESSEUR', 'ADMIN'] as const;
export const CYCLES = ['PRESCOLAIRE', 'PRIMAIRE', 'COLLEGE', 'LYCEE'] as const;

export class RegisterDto {
  @IsEmail({}, { message: 'Adresse email invalide' })
  email: string;

  @IsString({ message: 'Mot de passe invalide' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  password: string;

  @IsString({ message: "Nom d'utilisateur invalide" })
  @Matches(/^[a-zA-Z0-9._-]{3,20}$/, {
    message: "Nom d'utilisateur : 3 à 20 caractères (lettres, chiffres, point, tiret, tiret bas)",
  })
  nomUtilisateur: string;

  @IsIn(ROLES_INSCRIPTION, { message: 'Type de compte invalide' })
  role: (typeof ROLES_INSCRIPTION)[number];

  @IsOptional()
  @IsIn(CYCLES, { message: 'Cycle invalide' })
  cycle?: (typeof CYCLES)[number];

  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{1,20}$/, { message: 'Site invalide' })
  site?: string;

  @IsOptional()
  @IsString()
  code?: string;
}
