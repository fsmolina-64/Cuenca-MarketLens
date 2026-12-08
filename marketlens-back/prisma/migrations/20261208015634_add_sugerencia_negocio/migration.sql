-- CreateEnum
CREATE TYPE "EstadoSugerencia" AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- CreateTable
CREATE TABLE "sugerencias_negocio" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "estado" "EstadoSugerencia" NOT NULL DEFAULT 'PENDIENTE',
    "motivoRechazo" TEXT,
    "negocioCreadoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sugerencias_negocio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sugerencias_negocio_negocioCreadoId_key" ON "sugerencias_negocio"("negocioCreadoId");

-- CreateIndex
CREATE INDEX "sugerencias_negocio_estado_idx" ON "sugerencias_negocio"("estado");

-- AddForeignKey
ALTER TABLE "sugerencias_negocio" ADD CONSTRAINT "sugerencias_negocio_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sugerencias_negocio" ADD CONSTRAINT "sugerencias_negocio_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sugerencias_negocio" ADD CONSTRAINT "sugerencias_negocio_negocioCreadoId_fkey" FOREIGN KEY ("negocioCreadoId") REFERENCES "negocios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
