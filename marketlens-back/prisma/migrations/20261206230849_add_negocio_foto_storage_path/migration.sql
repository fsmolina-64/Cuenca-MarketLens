/*
  Warnings:

  - Added the required column `storagePath` to the `negocio_fotos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "negocio_fotos" ADD COLUMN     "storagePath" TEXT NOT NULL;
