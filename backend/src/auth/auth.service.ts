import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';

const ROLES_PERSONNEL: string[] = ['ADMIN', 'PROFESSEUR'];
const SESSION_DURATION = '365d';

const digest = (value: string) => createHash('sha256').update(value).digest();

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    if (ROLES_PERSONNEL.includes(dto.role)) {
      const expected = this.config.get<string>('STAFF_CODE');
      if (!expected) {
        throw new ForbiddenException("L'inscription du personnel est désactivée");
      }
      if (dto.code !== expected) {
        throw new ForbiddenException("Code d'inscription du personnel incorrect");
      }
    }
    if (dto.role === 'ELEVE' && !dto.cycle) {
      throw new BadRequestException('Choisissez votre cycle');
    }
    const taken = await this.prisma.user.findFirst({
      where: { nomUtilisateur: { equals: dto.nomUtilisateur, mode: 'insensitive' } },
    });
    if (taken) {
      throw new ConflictException("Ce nom d'utilisateur est déjà pris");
    }
    const hash = await bcrypt.hash(dto.password, 10);
    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          password: hash,
          role: dto.role as any,
          nomUtilisateur: dto.nomUtilisateur,
          cycle: dto.role === 'ELEVE' ? dto.cycle : null,
          site: dto.role === 'ADMIN' ? null : (dto.site ?? null),
        },
      });
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        nomUtilisateur: user.nomUtilisateur,
        cycle: user.cycle,
        site: user.site,
      };
    } catch (e) {
      const error = e as { code?: string; meta?: { target?: string[] | string } };
      if (error.code === 'P2002') {
        const target = String(error.meta?.target ?? '');
        throw new ConflictException(
          target.includes('nomUtilisateur')
            ? "Ce nom d'utilisateur est déjà pris"
            : 'Cet email est déjà utilisé',
        );
      }
      throw e;
    }
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Identifiants invalides');
    }
    return this.issue(user);
  }

  async session(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Session expirée');
    }
    return this.issue(user);
  }

  async choisirCycle(userId: number, cycle: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Session expirée');
    }
    if (user.role !== 'ELEVE') {
      throw new ForbiddenException('Seuls les élèves ont un cycle');
    }
    if (user.cycle) {
      throw new ConflictException('Votre cycle est déjà défini. Contactez l\'administration pour le changer.');
    }
    const modifie = await this.prisma.user.update({ where: { id: userId }, data: { cycle: cycle as any } });
    return this.issue(modifie);
  }

  async presence(userId: number) {
    await this.prisma.user.update({ where: { id: userId }, data: { derniereActivite: new Date() } });
    return { ok: true };
  }

  verifierAcces(cle?: string) {
    const expected = this.config.get<string>('ACCES_KEY');
    if (!expected || typeof cle !== 'string' || cle.length === 0) {
      throw new UnauthorizedException('QR code invalide');
    }
    if (!timingSafeEqual(digest(cle), digest(expected))) {
      throw new UnauthorizedException('QR code invalide');
    }
    return { ok: true };
  }

  cleAcces() {
    const expected = this.config.get<string>('ACCES_KEY');
    if (!expected) {
      throw new ServiceUnavailableException("La variable ACCES_KEY n'est pas définie sur le serveur");
    }
    return { cle: expected };
  }

  private async issue(user: {
    id: number;
    role: string;
    nomUtilisateur: string | null;
    cycle: string | null;
    site: string | null;
  }) {
    await this.prisma.user.update({ where: { id: user.id }, data: { derniereActivite: new Date() } });
    const token = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { expiresIn: SESSION_DURATION },
    );
    return {
      access_token: token,
      role: user.role,
      nomUtilisateur: user.nomUtilisateur,
      cycle: user.cycle,
      site: user.site,
    };
  }
}
