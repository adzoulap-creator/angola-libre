import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';

const ROLES_PERSONNEL: string[] = ['ADMIN', 'PROFESSEUR'];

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
    const hash = await bcrypt.hash(dto.password, 10);
    try {
      const user = await this.prisma.user.create({
        data: { email: dto.email, password: hash, role: dto.role as any },
      });
      return { id: user.id, email: user.email, role: user.role };
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw e;
    }
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Identifiants invalides');
    }
    const token = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });
    return { access_token: token, role: user.role };
  }
}
