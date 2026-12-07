import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { MembresService } from './membres.service';

@Controller('membres')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'PROFESSEUR')
export class MembresController {
  constructor(private membres: MembresService) {}

  @Get()
  liste() {
    return this.membres.liste();
  }
}
