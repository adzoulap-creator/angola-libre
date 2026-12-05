import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApprentissageService, CYCLES_APPRENTISSAGE, TYPES_RECHERCHE } from './apprentissage.service';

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

  @Get('recherche')
  recherche(@Query('q') q?: string, @Query('type') type?: string) {
    const terme = (q ?? '').trim();
    if (terme.length < 2 || terme.length > 100) {
      throw new BadRequestException('Saisissez entre 2 et 100 caractères');
    }
    const choix = type ?? 'tout';
    if (!(TYPES_RECHERCHE as readonly string[]).includes(choix)) {
      throw new BadRequestException('Type de recherche inconnu');
    }
    return this.apprentissage.recherche(terme, choix);
  }
}
