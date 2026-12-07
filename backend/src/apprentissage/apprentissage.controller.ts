import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ApprentissageService,
  CYCLES_APPRENTISSAGE,
  EXAMENS,
  MODES_CONTENU,
  TYPES_CONTENU,
} from './apprentissage.service';

@Controller('apprentissage')
@UseGuards(JwtAuthGuard)
export class ApprentissageController {
  constructor(private apprentissage: ApprentissageService) {}

  @Get('contenu')
  contenu(
    @Query('mode') mode?: string,
    @Query('cycle') cycle?: string,
    @Query('examen') examen?: string,
    @Query('q') q?: string,
    @Query('annee') annee?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
  ) {
    if (!mode || !(MODES_CONTENU as readonly string[]).includes(mode)) {
      throw new BadRequestException('Mode inconnu');
    }
    if (mode === 'cours' && (!cycle || !(CYCLES_APPRENTISSAGE as readonly string[]).includes(cycle))) {
      throw new BadRequestException('Cycle inconnu');
    }
    if (mode === 'examen' && (!examen || !(EXAMENS as readonly string[]).includes(examen))) {
      throw new BadRequestException('Examen inconnu');
    }
    const choix = type ?? 'tout';
    if (!(TYPES_CONTENU as readonly string[]).includes(choix)) {
      throw new BadRequestException('Type inconnu');
    }
    const terme = (q ?? '').trim();
    if (terme.length > 60) {
      throw new BadRequestException('Recherche trop longue');
    }
    if (annee && !/^(19|20)\d{2}$/.test(annee)) {
      throw new BadRequestException('Année invalide');
    }
    return this.apprentissage.contenu({
      mode,
      cycle,
      examen,
      q: terme || undefined,
      annee: mode === 'examen' ? annee || undefined : undefined,
      type: choix,
      page: this.jeton(page),
    });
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

  private jeton(page?: string) {
    if (!page) return undefined;
    if (!/^[A-Za-z0-9_:-]{1,130}$/.test(page)) {
      throw new BadRequestException('Page invalide');
    }
    return page;
  }
}
