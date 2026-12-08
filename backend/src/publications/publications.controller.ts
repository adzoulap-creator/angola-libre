import {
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
import { CreatePublicationDto } from './dto/create-publication.dto';
import { PublicationsService } from './publications.service';

type AuthRequest = { user: { id: number; role: string } };

@Controller('publications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PublicationsController {
  constructor(private publications: PublicationsService) {}

  @Get('resume')
  resume() {
    return this.publications.resume();
  }

  @Get()
  list(@Query('cycle') cycle: string | undefined, @Request() req: AuthRequest) {
    return this.publications.list(cycle, req.user);
  }

  @Post()
  @Roles('PARENT', 'ELEVE', 'PROFESSEUR', 'ADMIN')
  create(@Body() dto: CreatePublicationDto, @Request() req: AuthRequest) {
    return this.publications.create(req.user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Request() req: AuthRequest) {
    return this.publications.remove(id, req.user);
  }
}
