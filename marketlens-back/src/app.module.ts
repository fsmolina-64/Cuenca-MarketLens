import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthController } from './auth/auth.controller';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { NegocioModule } from './negocios/negocios.module';
import { BrechasModule } from './brechas/brechas.module';
import { ConsultasPuntoModule } from './consultas-punto/consultas-punto.module';
import { FavoritoModule } from './favoritos/favoritos.module';
import { NotificacionModule } from './notificaciones/notificaciones.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ResenasModule } from './resenas/resenas.module';
import { NegocioFotosModule } from './negocio-fotos/negocio-fotos.module';
import { ReportesFalloModule } from './reportes-fallo/reportes-fallo.module';
import { SugerenciasNegocioModule } from './sugerencias-negocio/sugerencias-negocio.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    CategoriasModule,
    ResenasModule,
    NegocioFotosModule,
    ReportesFalloModule,
    SugerenciasNegocioModule,
    AuthModule,
    NegocioModule,
    BrechasModule,
    ConsultasPuntoModule,
    FavoritoModule,
    NotificacionModule,
    UsuariosModule,
    AuditoriaModule,
    DashboardModule,
  ],
  controllers: [AppController, AuthController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
