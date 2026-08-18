import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const salesAnglesRouter = Router();

const personas = ["DSI", "DIRECTION_AFFAIRES_ACADEMIQUES", "DIRECTION_GENERALE", "AUTRE"] as const;

const salesAngleSchema = z.object({
  institutionId: z.string().optional().nullable(),
  persona: z.enum(personas),
  title: z.string().min(1),
  description: z.string().optional().nullable(),
  isTemplate: z.boolean().optional(),
});

salesAnglesRouter.get("/", async (req, res) => {
  const { institutionId, persona, isTemplate } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  if (persona) where.persona = persona;
  if (isTemplate !== undefined) where.isTemplate = isTemplate === "true";
  const angles = await prisma.salesAngle.findMany({ where, orderBy: { createdAt: "asc" } });
  res.json(angles);
});

salesAnglesRouter.post("/", async (req, res) => {
  const parsed = salesAngleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const angle = await prisma.salesAngle.create({ data: parsed.data });
    res.status(201).json(angle);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer l'angle de vente.", details: String(err) });
  }
});

salesAnglesRouter.put("/:id", async (req, res) => {
  const parsed = salesAngleSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const angle = await prisma.salesAngle.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(angle);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier l'angle de vente.", details: String(err) });
  }
});

salesAnglesRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.salesAngle.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer l'angle de vente.", details: String(err) });
  }
});
