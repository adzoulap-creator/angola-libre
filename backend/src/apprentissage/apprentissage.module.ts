import { Module } from '@nestjs/common';
import { ApprentissageController } from './apprentissage.controller';
import { ApprentissageService } from './apprentissage.service';

@Module({
  controllers: [ApprentissageController],
  providers: [ApprentissageService],
})
export class ApprentissageModule {}
