/*
  Warnings:

  - You are about to drop the column `createdAt` on the `Eleve` table. All the data in the column will be lost.
  - You are about to drop the column `dateNaiss` on the `Eleve` table. All the data in the column will be lost.
  - You are about to drop the column `nom` on the `Eleve` table. All the data in the column will be lost.
  - You are about to drop the column `prenom` on the `Eleve` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `User` table. All the data in the column will be lost.
  - Made the column `classeId` on table `Eleve` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Eleve" DROP CONSTRAINT "Eleve_classeId_fkey";

-- AlterTable
ALTER TABLE "Eleve" DROP COLUMN "createdAt",
DROP COLUMN "dateNaiss",
DROP COLUMN "nom",
DROP COLUMN "prenom",
ALTER COLUMN "classeId" SET NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "createdAt",
ALTER COLUMN "role" SET DEFAULT 'PARENT';

-- AddForeignKey
ALTER TABLE "Eleve" ADD CONSTRAINT "Eleve_classeId_fkey" FOREIGN KEY ("classeId") REFERENCES "Classe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
