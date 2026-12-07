export interface ReporteFalloDto {
  id: string;
  usuarioId: string;
  usuario: {
    id: string;
    username: string;
    rol: string;
  };
  tipo: string;
  descripcion: string;
  estado: string;
  createdAt: Date;
  updatedAt: Date;
}
