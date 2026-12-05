import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface NegocioCercano {
  id: string;
  nombre: string;
  categoria: { id: string; nombre: string; tipo: string };
  lat: number;
  lng: number;
  direccion: string | null;
  oculto: boolean;
  fuente: string;
  descripcion: string | null;
}

export interface BrechaCategoria {
  categoriaId: string;
  nombre: string;
  grupo: string | null;
  distanciaMasCercanaMetros: number;
  tieneSimilarCerca: boolean;
  score: number;
}

export interface SectorUsado {
  id: string;
  codigoInec: string | null;
  poblacionTotal: number | null;
  fraccionDentroDelRadio: number;
  poblacionEstimada: number | null;
}

export interface PerfilDemografico {
  radioMetros: number;
  poblacionEstimada: number;
  sectoresConDato: number;
  sectoresSinDato: number;
  coberturaFraccion: number;
  sectoresUsados: SectorUsado[];
}

export interface ConsultaPunto {
  id: string;
  lat: number;
  lng: number;
  resultado: {
    negociosCercanos: NegocioCercano[];
    brechas: BrechaCategoria[];
    perfilDemografico: PerfilDemografico;
  };
  esFavorito: boolean;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class ConsultaPuntoService {
  private readonly http = inject(HttpClient);

  consultar(lat: number, lng: number, radioMetros: number): Observable<ConsultaPunto> {
    return this.http.post<ConsultaPunto>(`${environment.apiUrl}/consultas-punto`, {
      lat,
      lng,
      radioMetros,
    });
  }
}
