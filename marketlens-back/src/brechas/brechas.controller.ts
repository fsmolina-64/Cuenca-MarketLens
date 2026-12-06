import { Controller, Get, Query } from '@nestjs/common';
import { BrechasService } from './brechas.service';
import { QueryBrechasDto } from './dto/query-brechas.dto';

@Controller('brechas')
export class BrechasController {
  constructor(private readonly brechasService: BrechasService) {}

  @Get()
  calcular(@Query() dto: QueryBrechasDto) {
    return this.brechasService.calcular(dto);
  }
}
