import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClasseDto } from './dto/create-classe.dto';
import { UpdateClasseDto } from './dto/update-classe.dto';

@Injectable()
export class ClassesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateClasseDto) {
    return this.prisma.classe.create({ data: dto });
  }

  findAll() {
    return this.prisma.classe.findMany({ include: { eleves: true } });
  }

  async findOne(id: number) {
    const classe = await this.prisma.classe.findUnique({ where: { id } });
    if (!classe) throw new NotFoundException('Classe introuvable');
    return classe;
  }

  async update(id: number, dto: UpdateClasseDto) {
    await this.findOne(id);
    return this.prisma.classe.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.classe.delete({ where: { id } });
  }
}