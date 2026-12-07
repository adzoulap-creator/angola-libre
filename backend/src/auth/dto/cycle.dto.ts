import { IsIn } from 'class-validator';
import { CYCLES } from './register.dto';

export class ChoixCycleDto {
  @IsIn(CYCLES, { message: 'Cycle invalide' })
  cycle: string;
}
