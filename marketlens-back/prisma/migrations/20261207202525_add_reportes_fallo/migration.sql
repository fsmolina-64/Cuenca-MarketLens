-- CreateEnum
CREATE TYPE "TipoFallo" AS ENUM ('ERROR_DATOS', 'FALLA_TECNICA', 'PROBLEMA_DISENO', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoReporte" AS ENUM ('PENDIENTE', 'RESUELTO');

-- CreateTable
CREATE TABLE "reportes_fallo" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipo" "TipoFallo" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "estado" "EstadoReporte" NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reportes_fallo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reportes_fallo_estado_idx" ON "reportes_fallo"("estado");

-- AddForeignKey
ALTER TABLE "reportes_fallo" ADD CONSTRAINT "reportes_fallo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
