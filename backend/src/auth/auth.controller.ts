import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ChoixCycleDto } from './dto/cycle.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  login(@Body() dto: { email: string; password: string }) {
    return this.auth.login(dto.email, dto.password);
  }

  @Post('acces')
  acces(@Body() dto: { cle?: string }) {
    return this.auth.verifierAcces(dto?.cle);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get('acces-cle')
  accesCle() {
    return this.auth.cleAcces();
  }

  @UseGuards(JwtAuthGuard)
  @Get('session')
  session(@Request() req: { user: { id: number } }) {
    return this.auth.session(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('cycle')
  choisirCycle(@Request() req: { user: { id: number } }, @Body() dto: ChoixCycleDto) {
    return this.auth.choisirCycle(req.user.id, dto.cycle);
  }

  @UseGuards(JwtAuthGuard)
  @Post('presence')
  presence(@Request() req: { user: { id: number } }) {
    return this.auth.presence(req.user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get('profile')
  profile(@Request() req: { user: { id: number; role: string } }) {
    return req.user;
  }
}
