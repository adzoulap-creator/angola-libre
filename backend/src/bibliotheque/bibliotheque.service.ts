import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRessourceDto } from './dto/create-ressource.dto';
import { configCloud, entetesAdmin, signer } from './cloudinary';
import { DOSSIER_CLOUD, FORMATS_AUTORISES } from './constantes';
import { documentsExternes, imagesExternes, type VueExterne } from './externe';

interface Ressource {
  id: number;
  titre: string;
  cycle: string;
  matiere: string;
  type: string;
  examen: string | null;
  annee: number | null;
  publicId: string;
  version: number;
  format: string;
  pages: number;
  creeLe: Date;
  auteurId: number;
  auteur?: { nomUtilisateur: string | null };
}

export interface FiltreBibliotheque {
  cycle?: string;
  matiere?: string;
  type?: string;
  examen?: string;
  annee?: number;
  q?: string;
  genre: string;
  page: number;
}

interface AccesRessource {
  ressource: {
    create(a: { data: Record<string, unknown>; include?: unknown }): Promise<unknown>;
    findMany(a: Record<string, unknown>): Promise<unknown>;
    findUnique(a: { where: { id: number } }): Promise<unknown>;
    delete(a: { where: { id: number } }): Promise<unknown>;
  };
}

const PAR_PAGE = 12;

@Injectable()
export class BibliothequeService {
  private journal = new Logger('Bibliotheque');

  constructor(private prisma: PrismaService) {}

  private get db() {
    return this.prisma as unknown as AccesRessource;
  }

  private config() {
    const c = configCloud();
    if (!c) throw new ServiceUnavailableException("La bibliothèque n'est pas encore configurée sur le serveur.");
    return c;
  }

  signature() {
    const c = this.config();
    const timestamp = Math.floor(Date.now() / 1000);
    const params = {
      allowed_formats: FORMATS_AUTORISES.join(','),
      folder: DOSSIER_CLOUD,
      timestamp,
    };
    return {
      nomCloud: c.nom,
      cleApi: c.cle,
      timestamp,
      folder: params.folder,
      formats: params.allowed_formats,
      signature: signer(params, c.secret),
    };
  }

  private modele(r: Ressource, nom: string) {
    const base = `https://res.cloudinary.com/${nom}/image/upload`;
    if (r.format === 'pdf') return `${base}/pg_{n},w_{w},c_limit,q_auto/v${r.version}/${r.publicId}.jpg`;
    return `${base}/w_{w},c_limit,q_auto/v${r.version}/${r.publicId}.${r.format}`;
  }

  private vue(r: Ressource, nom: string, user?: { id: number; role: string }) {
    const modele = this.modele(r, nom);
    const page = (n: number, w: number) => modele.replace('{n}', String(n)).replace('{w}', String(w));
    return {
      id: r.id,
      titre: r.titre,
      cycle: r.cycle,
      matiere: r.matiere,
      type: r.type,
      examen: r.examen,
      annee: r.annee,
      format: r.format,
      pages: r.pages,
      modele,
      couverture: page(1, 420),
      auteur: r.auteur?.nomUtilisateur ?? '',
      peutSupprimer: !!user && (user.role === 'ADMIN' || (user.role === 'PROFESSEUR' && r.auteurId === user.id)),
      creeLe: r.creeLe,
    };
  }

  async creer(userId: number, role: string, dto: CreateRessourceDto) {
    const c = this.config();
    if (dto.type === 'SUJET' || dto.type === 'CORRIGE') {
      if (dto.examen && dto.cycle !== (dto.examen === 'BAC' ? 'LYCEE' : 'COLLEGE')) {
        throw new BadRequestException(dto.examen === 'BAC' ? 'Un sujet de BAC est classé au lycée' : 'Un sujet de BEPC est classé au collège');
      }
    }
    let info: { format?: string; pages?: number; version?: number; resource_type?: string };
    try {
      const adresse = `https://api.cloudinary.com/v1_1/${c.nom}/resources/image/upload/${dto.publicId}?pages=true`;
      let res: Response;
      try {
        res = await fetch(adresse, { headers: entetesAdmin(c), signal: AbortSignal.timeout(25000) });
      } catch {
        res = await fetch(adresse, { headers: entetesAdmin(c), signal: AbortSignal.timeout(25000) });
      }
      if (res.status === 404) throw new BadRequestException("Le fichier n'a pas été trouvé. Réessayez l'envoi.");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      info = (await res.json()) as typeof info;
    } catch (e) {
      if (e instanceof BadRequestException) throw e;
      this.journal.warn(`Vérification du fichier impossible: ${(e as Error).message}`);
      throw new ServiceUnavailableException('Vérification du fichier impossible pour le moment. Réessayez.');
    }
    const format = (info.format ?? '').toLowerCase();
    if (!(FORMATS_AUTORISES as readonly string[]).includes(format)) {
      throw new BadRequestException('Format non accepté (PDF, JPG, PNG ou WEBP)');
    }
    try {
      const cree = (await this.db.ressource.create({
        data: {
          titre: dto.titre.trim(),
          cycle: dto.cycle,
          matiere: dto.matiere,
          type: dto.type,
          examen: dto.examen ?? null,
          annee: dto.annee ?? null,
          publicId: dto.publicId,
          version: info.version ?? 1,
          format: format === 'jpeg' ? 'jpg' : format,
          pages: format === 'pdf' ? Math.max(1, info.pages ?? 1) : 1,
          auteurId: userId,
        },
        include: { auteur: { select: { nomUtilisateur: true } } },
      })) as Ressource;
      return this.vue(cree, c.nom, { id: userId, role });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Ce fichier est déjà dans la bibliothèque');
      throw e;
    }
  }

  async lister(f: FiltreBibliotheque, user: { id: number; role: string }) {
    const c = this.config();
    const where: Record<string, unknown> = {};
    if (f.cycle) where.cycle = f.cycle;
    if (f.matiere) where.matiere = f.matiere;
    if (f.type) where.type = f.type;
    if (f.examen) where.examen = f.examen;
    if (f.annee) where.annee = f.annee;
    if (f.q) where.titre = { contains: f.q, mode: 'insensitive' };
    where.format = f.genre === 'documents' ? 'pdf' : { not: 'pdf' };
    const lignes = (await this.db.ressource.findMany({
      where,
      orderBy: [{ annee: 'desc' }, { creeLe: 'desc' }],
      skip: f.page * PAR_PAGE,
      take: PAR_PAGE + 1,
      include: { auteur: { select: { nomUtilisateur: true } } },
    })) as Ressource[];
    const suite = lignes.length > PAR_PAGE;
    const internes = lignes.slice(0, PAR_PAGE).map((r) => this.vue(r, c.nom, user));
    let externes: VueExterne[] = [];
    if (f.page === 0 && !f.type) {
      try {
        const recherche = { q: f.q, matiere: f.matiere, cycle: f.cycle, examen: f.examen, annee: f.annee };
        externes = f.genre === 'documents' ? await documentsExternes(recherche) : await imagesExternes(recherche);
      } catch (e) {
        this.journal.warn(`Sources Internet indisponibles: ${(e as Error).message}`);
      }
    }
    return {
      elements: [...internes, ...externes],
      suivant: suite ? String(f.page + 1) : null,
    };
  }

  async annees(examen: string) {
    const lignes = (await this.db.ressource.findMany({
      where: { examen, annee: { not: null } },
      select: { annee: true },
      distinct: ['annee'],
      orderBy: { annee: 'desc' },
    })) as { annee: number | null }[];
    return lignes.map((l) => l.annee).filter((a): a is number => a !== null);
  }

  async supprimer(id: number, user: { id: number; role: string }) {
    const r = (await this.db.ressource.findUnique({ where: { id } })) as Ressource | null;
    if (!r) throw new NotFoundException('Document introuvable');
    if (user.role !== 'ADMIN' && r.auteurId !== user.id) throw new ForbiddenException('Vous ne pouvez pas supprimer ce document');
    const c = configCloud();
    if (c) {
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const params = { invalidate: 'true', public_id: r.publicId, timestamp };
        const corps = new URLSearchParams({
          public_id: r.publicId,
          invalidate: 'true',
          timestamp: String(timestamp),
          api_key: c.cle,
          signature: signer(params, c.secret),
        });
        const res = await fetch(`https://api.cloudinary.com/v1_1/${c.nom}/image/destroy`, {
          method: 'POST',
          body: corps,
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) this.journal.warn(`Suppression Cloudinary: HTTP ${res.status}`);
      } catch (e) {
        this.journal.warn(`Suppression Cloudinary impossible: ${(e as Error).message}`);
      }
    }
    await this.db.ressource.delete({ where: { id } });
    return { supprime: true };
  }
}
