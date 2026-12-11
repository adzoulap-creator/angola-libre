import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ClassesModule } from './classes/classes.module';
import { PublicationsModule } from './publications/publications.module';
import { MembresModule } from './membres/membres.module';
import { ApprentissageModule } from './apprentissage/apprentissage.module';
import { BibliothequeModule } from './bibliotheque/bibliotheque.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ClassesModule,
    PublicationsModule,
    ApprentissageModule,
    MembresModule,
    BibliothequeModule,
  ],
})
export class AppModule {}
