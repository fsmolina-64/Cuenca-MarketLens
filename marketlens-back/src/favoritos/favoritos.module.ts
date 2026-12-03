import { Module } from '@nestjs/common';
import { NegocioModule } from '../negocios/negocios.module';
import { FavoritoService } from './favoritos.service';
import { FavoritoController } from './favoritos.controller';

@Module({
  imports: [NegocioModule],
  controllers: [FavoritoController],
  providers: [FavoritoService],
})
export class FavoritoModule {}
