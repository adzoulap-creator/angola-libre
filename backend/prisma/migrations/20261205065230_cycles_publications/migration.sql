/*
  Warnings:

  - A unique constraint covering the columns `[nomUtilisateur]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Cycle" AS ENUM ('PRESCOLAIRE', 'PRIMAIRE', 'COLLEGE', 'LYCEE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "cycle" "Cycle",
ADD COLUMN     "nomUtilisateur" TEXT;

-- CreateTable
CREATE TABLE "Publication" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "image" TEXT,
    "cycle" "Cycle" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "auteurId" INTEGER NOT NULL,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Publication_cycle_createdAt_idx" ON "Publication"("cycle", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_nomUtilisateur_key" ON "User"("nomUtilisateur");

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
