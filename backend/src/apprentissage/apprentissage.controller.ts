import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ApprentissageService,
  CYCLES_APPRENTISSAGE,
  EXAMENS,
  TYPES_EXAMEN,
  TYPES_RECHERCHE,
} from './apprentissage.service';

@Controller('apprentissage')
@UseGuards(JwtAuthGuard)
export class ApprentissageController {
  constructor(private apprentissage: ApprentissageService) {}

  @Get('cours')
  cours(@Query('cycle') cycle?: string) {
    if (!cycle || !(CYCLES_APPRENTISSAGE as readonly string[]).includes(cycle)) {
      throw new BadRequestException('Cycle inconnu');
    }
    return this.apprentissage.cours(cycle);
  }

  @Get('sujets')
  sujets(@Query('cycle') cycle?: string) {
    if (!cycle || !(CYCLES_APPRENTISSAGE as readonly string[]).includes(cycle)) {
      throw new BadRequestException('Cycle inconnu');
    }
    return this.apprentissage.sujets(cycle);
  }

  @Get('flux')
  flux(@Query('cycle') cycle?: string, @Query('sujet') sujet?: string, @Query('page') page?: string) {
    if (!cycle || !(CYCLES_APPRENTISSAGE as readonly string[]).includes(cycle)) {
      throw new BadRequestException('Cycle inconnu');
    }
    return this.apprentissage.flux(cycle, sujet, this.jeton(page));
  }

  @Get('similaires')
  similaires(@Query('titre') titre?: string, @Query('exclure') exclure?: string, @Query('page') page?: string) {
    const texte = (titre ?? '').trim();
    if (texte.length < 2 || texte.length > 200) {
      throw new BadRequestException('Titre invalide');
    }
    if (exclure && !/^[A-Za-z0-9_-]{3,20}$/.test(exclure)) {
      throw new BadRequestException('Identifiant invalide');
    }
    return this.apprentissage.similaires(texte, exclure, this.jeton(page));
  }

  @Get('examens')
  examens(
    @Query('examen') examen?: string,
    @Query('matiere') matiere?: string,
    @Query('annee') annee?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
  ) {
    if (!examen || !(EXAMENS as readonly string[]).includes(examen)) {
      throw new BadRequestException('Examen inconnu');
    }
    const choix = type ?? 'tout';
    if (!(TYPES_EXAMEN as readonly string[]).includes(choix)) {
      throw new BadRequestException('Type inconnu');
    }
    if (matiere && !this.apprentissage.matieresExamen().includes(matiere)) {
      throw new BadRequestException('Matière inconnue');
    }
    if (annee && !/^(19|20)\d{2}$/.test(annee)) {
      throw new BadRequestException('Année invalide');
    }
    return this.apprentissage.examens(examen, matiere || undefined, annee || undefined, choix, this.jeton(page));
  }

  private jeton(page?: string) {
    if (!page) return undefined;
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(page)) {
      throw new BadRequestException('Page invalide');
    }
    return page;
  }

  @Get('recherche')
  recherche(@Query('q') q?: string, @Query('type') type?: string, @Query('page') page?: string) {
    const terme = (q ?? '').trim();
    if (terme.length < 2 || terme.length > 100) {
      throw new BadRequestException('Saisissez entre 2 et 100 caractères');
    }
    const choix = type ?? 'tout';
    if (!(TYPES_RECHERCHE as readonly string[]).includes(choix)) {
      throw new BadRequestException('Type de recherche inconnu');
    }
    return this.apprentissage.recherche(terme, choix, this.jeton(page));
  }
}
