import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CYCLES } from '../auth/dto/register.dto';
import { BibliothequeService } from './bibliotheque.service';
import { CreateRessourceDto } from './dto/create-ressource.dto';
import { EXAMENS_BIBLIOTHEQUE, GENRES, MATIERES, TYPES_DOCUMENT } from './constantes';

type AuthRequest = { user: { id: number; role: string } };

@Controller('bibliotheque')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BibliothequeController {
  constructor(private bibliotheque: BibliothequeService) {}

  @Get()
  lister(
    @Request() req: AuthRequest,
    @Query('genre') genre?: string,
    @Query('cycle') cycle?: string,
    @Query('matiere') matiere?: string,
    @Query('type') type?: string,
    @Query('examen') examen?: string,
    @Query('annee') annee?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
  ) {
    if (!genre || !(GENRES as readonly string[]).includes(genre)) throw new BadRequestException('Genre inconnu');
    if (cycle && !(CYCLES as readonly string[]).includes(cycle)) throw new BadRequestException('Cycle inconnu');
    if (matiere && !(MATIERES as readonly string[]).includes(matiere)) throw new BadRequestException('Matière inconnue');
    if (type && !(TYPES_DOCUMENT as readonly string[]).includes(type)) throw new BadRequestException('Type inconnu');
    if (examen && !(EXAMENS_BIBLIOTHEQUE as readonly string[]).includes(examen)) throw new BadRequestException('Examen inconnu');
    if (annee && !/^(19|20)\d{2}$/.test(annee)) throw new BadRequestException('Année invalide');
    const terme = (q ?? '').trim();
    if (terme.length > 60) throw new BadRequestException('Recherche trop longue');
    if (page && !/^\d{1,3}$/.test(page)) throw new BadRequestException('Page invalide');
    return this.bibliotheque.lister(
      {
        genre,
        cycle,
        matiere,
        type,
        examen,
        annee: annee ? Number(annee) : undefined,
        q: terme || undefined,
        page: page ? Number(page) : 0,
      },
      req.user,
    );
  }

  @Get('annees')
  annees(@Query('examen') examen?: string) {
    if (!examen || !(EXAMENS_BIBLIOTHEQUE as readonly string[]).includes(examen)) throw new BadRequestException('Examen inconnu');
    return this.bibliotheque.annees(examen);
  }

  @Post('signature')
  @Roles('ADMIN', 'PROFESSEUR')
  signature() {
    return this.bibliotheque.signature();
  }

  @Post()
  @Roles('ADMIN', 'PROFESSEUR')
  creer(@Body() dto: CreateRessourceDto, @Request() req: AuthRequest) {
    return this.bibliotheque.creer(req.user.id, req.user.role, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'PROFESSEUR')
  supprimer(@Param('id', ParseIntPipe) id: number, @Request() req: AuthRequest) {
    return this.bibliotheque.supprimer(id, req.user);
  }
}
