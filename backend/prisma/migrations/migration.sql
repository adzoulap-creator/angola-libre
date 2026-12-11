-- CreateEnum
CREATE TYPE "TypeDocument" AS ENUM ('SUJET', 'CORRIGE', 'COURS', 'LIVRE');

-- CreateTable
CREATE TABLE "Ressource" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "cycle" "Cycle" NOT NULL,
    "matiere" TEXT NOT NULL,
    "type" "TypeDocument" NOT NULL,
    "examen" TEXT,
    "annee" INTEGER,
    "publicId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "format" TEXT NOT NULL,
    "pages" INTEGER NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "auteurId" INTEGER NOT NULL,

    CONSTRAINT "Ressource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ressource_publicId_key" ON "Ressource"("publicId");

-- CreateIndex
CREATE INDEX "Ressource_cycle_matiere_idx" ON "Ressource"("cycle", "matiere");

-- CreateIndex
CREATE INDEX "Ressource_examen_annee_idx" ON "Ressource"("examen", "annee");

-- AddForeignKey
ALTER TABLE "Ressource" ADD CONSTRAINT "Ressource_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
