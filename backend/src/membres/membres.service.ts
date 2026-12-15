import { Injectable } from '@nestjs/common';
import { estEnLigne } from '../auth/presence';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MembresService {
  constructor(private prisma: PrismaService) {}

  async liste() {
    const rows = await this.prisma.user.findMany({
      select: {
        id: true,
        nomUtilisateur: true,
        role: true,
        cycle: true,
        site: true,
        creeLe: true,
        derniereActivite: true,
      },
      orderBy: { creeLe: 'desc' },
      take: 500,
    });
    const membres = rows
      .map((u) => ({
        id: u.id,
        nomUtilisateur: u.nomUtilisateur ?? `compte-${u.id}`,
        role: u.role,
        cycle: u.cycle,
        site: u.site,
        creeLe: u.creeLe,
        derniereActivite: u.derniereActivite,
        enLigne: estEnLigne(u.derniereActivite),
      }))
      .sort((a, b) => {
        if (a.enLigne !== b.enLigne) return a.enLigne ? -1 : 1;
        const ta = a.derniereActivite ? new Date(a.derniereActivite).getTime() : 0;
        const tb = b.derniereActivite ? new Date(b.derniereActivite).getTime() : 0;
        return tb - ta;
      });
    return {
      total: membres.length,
      enLigne: membres.filter((m) => m.enLigne).length,
      membres,
    };
  }
}
