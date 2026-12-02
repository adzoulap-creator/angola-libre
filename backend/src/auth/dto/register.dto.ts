import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export const ROLES_INSCRIPTION = ['PARENT', 'ELEVE', 'PROFESSEUR', 'ADMIN'] as const;

export class RegisterDto {
  @IsEmail({}, { message: 'Adresse email invalide' })
  email: string;

  @IsString({ message: 'Mot de passe invalide' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  password: string;

  @IsIn(ROLES_INSCRIPTION, { message: 'Type de compte invalide' })
  role: (typeof ROLES_INSCRIPTION)[number];

  @IsOptional()
  @IsString()
  code?: string;
}
