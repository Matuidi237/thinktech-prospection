-- CreateEnum
CREATE TYPE "ActivityOutcome" AS ENUM ('POSITIF', 'A_RELANCER', 'SANS_REPONSE', 'REPORTE', 'NEGATIF');

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "assignedToUserId" TEXT,
ADD COLUMN     "outcome" "ActivityOutcome";

-- AlterTable
ALTER TABLE "Institution" ADD COLUMN     "ownerUserId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Activity_assignedToUserId_idx" ON "Activity"("assignedToUserId");

-- CreateIndex
CREATE INDEX "Institution_ownerUserId_idx" ON "Institution"("ownerUserId");

-- AddForeignKey
ALTER TABLE "Institution" ADD CONSTRAINT "Institution_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
