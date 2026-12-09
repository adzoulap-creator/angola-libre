import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { estEnLigne } from '../auth/presence';
import { CYCLES } from '../auth/dto/register.dto';
import { CreatePublicationDto } from './dto/create-publication.dto';

type Cycle = (typeof CYCLES)[number];

@Injectable()
export class PublicationsService {
  constructor(private prisma: PrismaService) {}

  async resume() {
    const rows = await this.prisma.publication.groupBy({
      by: ['cycle'],
      _count: { _all: true },
    });
    const result: Record<Cycle, number> = {
      PRESCOLAIRE: 0,
      PRIMAIRE: 0,
      COLLEGE: 0,
      LYCEE: 0,
    };
    for (const row of rows) {
      result[row.cycle as Cycle] = row._count._all;
    }
    return result;
  }

  async list(cycle: string | undefined, user: { id: number; role: string }) {
    if (!cycle || !CYCLES.includes(cycle as Cycle)) {
      throw new BadRequestException('Cycle invalide');
    }
    const rows = await this.prisma.publication.findMany({
      where: { cycle: cycle as Cycle },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { auteur: { select: { id: true, nomUtilisateur: true, role: true, derniereActivite: true } } },
    });
    const moderateur = user.role === 'ADMIN' || user.role === 'PROFESSEUR';
    return rows.map((row) => ({
      id: row.id,
      titre: row.titre,
      contenu: row.contenu,
      image: row.image,
      cycle: row.cycle,
      createdAt: row.createdAt,
      auteur: {
        nomUtilisateur: row.auteur.nomUtilisateur,
        role: row.auteur.role,
        enLigne: estEnLigne(row.auteur.derniereActivite),
      },
      peutSupprimer: moderateur || row.auteur.id === user.id,
    }));
  }

  async create(userId: number, dto: CreatePublicationDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Compte introuvable');
    }
    let cycle: Cycle | null = null;
    if (user.role === 'ELEVE') {
      cycle = (user.cycle as Cycle | null) ?? null;
      if (!cycle) {
        throw new BadRequestException("Votre compte n'a pas de cycle. Choisissez votre cycle.");
      }
    } else {
      cycle = (dto.cycle as Cycle | undefined) ?? null;
      if (!cycle) {
        throw new BadRequestException('Choisissez le cycle de la publication');
      }
    }
    const titre = (dto.titre ?? '').trim();
    const contenu = (dto.contenu ?? '').trim();
    if (!contenu && !dto.image) {
      throw new BadRequestException('Écrivez un texte ou ajoutez une photo');
    }
    const created = await this.prisma.publication.create({
      data: {
        titre,
        contenu,
        image: dto.image ?? null,
        cycle,
        auteurId: user.id,
      },
    });
    return { id: created.id, cycle: created.cycle };
  }

  async remove(id: number, user: { id: number; role: string }) {
    const publication = await this.prisma.publication.findUnique({ where: { id } });
    if (!publication) {
      throw new NotFoundException('Publication introuvable');
    }
    const moderateur = user.role === 'ADMIN' || user.role === 'PROFESSEUR';
    if (!moderateur && publication.auteurId !== user.id) {
      throw new ForbiddenException('Vous ne pouvez pas supprimer cette publication');
    }
    await this.prisma.publication.delete({ where: { id } });
    return { ok: true };
  }
}
