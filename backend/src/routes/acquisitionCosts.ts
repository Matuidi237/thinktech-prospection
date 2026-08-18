import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const acquisitionCostsRouter = Router();

const categories = ["DEPLACEMENT", "TEMPS", "MATERIEL_DEMO", "REPAS", "AUTRE"] as const;

const costSchema = z.object({
  institutionId: z.string().min(1),
  category: z.enum(categories),
  description: z.string().optional().nullable(),
  amountXAF: z.number().int().nonnegative(),
  incurredAt: z.coerce.date(),
});

acquisitionCostsRouter.get("/", async (req, res) => {
  const { institutionId } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  const costs = await prisma.acquisitionCost.findMany({ where, orderBy: { incurredAt: "desc" } });
  res.json(costs);
});

acquisitionCostsRouter.post("/", async (req, res) => {
  const parsed = costSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const cost = await prisma.acquisitionCost.create({ data: parsed.data });
    res.status(201).json(cost);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer le coût.", details: String(err) });
  }
});

acquisitionCostsRouter.put("/:id", async (req, res) => {
  const parsed = costSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const cost = await prisma.acquisitionCost.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(cost);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier le coût.", details: String(err) });
  }
});

acquisitionCostsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.acquisitionCost.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer le coût.", details: String(err) });
  }
});
