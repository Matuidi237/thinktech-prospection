-- CreateEnum
CREATE TYPE "DigitalizationLevel" AS ENUM ('AUCUNE', 'FAIBLE', 'INTERMEDIAIRE', 'AVANCEE');

-- CreateEnum
CREATE TYPE "AcademicLevel" AS ENUM ('L1', 'L2', 'L3', 'M1', 'M2');

-- AlterTable
ALTER TABLE "Institution" ADD COLUMN     "digitalizationLevel" "DigitalizationLevel";

-- CreateTable
CREATE TABLE "TuitionFee" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "level" "AcademicLevel" NOT NULL,
    "amountXAF" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TuitionFee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TuitionFee_institutionId_idx" ON "TuitionFee"("institutionId");

-- CreateIndex
CREATE UNIQUE INDEX "TuitionFee_institutionId_level_key" ON "TuitionFee"("institutionId", "level");

-- AddForeignKey
ALTER TABLE "TuitionFee" ADD CONSTRAINT "TuitionFee_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
