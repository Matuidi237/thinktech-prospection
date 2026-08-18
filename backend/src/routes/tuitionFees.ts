import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const tuitionFeesRouter = Router();

const levels = ["L1", "L2", "L3", "M1", "M2"] as const;

const feeSchema = z.object({
  institutionId: z.string().min(1),
  level: z.enum(levels),
  amountXAF: z.number().int().nonnegative(),
  notes: z.string().optional().nullable(),
});

tuitionFeesRouter.get("/", async (req, res) => {
  const { institutionId } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  const fees = await prisma.tuitionFee.findMany({ where, orderBy: { level: "asc" } });
  res.json(fees);
});

tuitionFeesRouter.put("/", async (req, res) => {
  const parsed = feeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  const { institutionId, level, amountXAF, notes } = parsed.data;
  try {
    const fee = await prisma.tuitionFee.upsert({
      where: { institutionId_level: { institutionId, level } },
      update: { amountXAF, notes },
      create: { institutionId, level, amountXAF, notes },
    });
    res.json(fee);
  } catch (err) {
    res.status(400).json({ error: "Impossible d'enregistrer les frais de scolarité.", details: String(err) });
  }
});

tuitionFeesRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.tuitionFee.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer.", details: String(err) });
  }
});
