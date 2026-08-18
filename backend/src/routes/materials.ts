import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const materialsRouter = Router();

const personas = ["DSI", "DIRECTION_AFFAIRES_ACADEMIQUES", "DIRECTION_GENERALE", "AUTRE"] as const;

const materialSchema = z.object({
  institutionId: z.string().optional().nullable(),
  persona: z.enum(personas).optional().nullable(),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  isTemplate: z.boolean().optional(),
});

materialsRouter.get("/", async (req, res) => {
  const { institutionId, persona, isTemplate } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  if (persona) where.persona = persona;
  if (isTemplate !== undefined) where.isTemplate = isTemplate === "true";
  const items = await prisma.materialItem.findMany({ where, orderBy: { createdAt: "asc" } });
  res.json(items);
});

materialsRouter.post("/", async (req, res) => {
  const parsed = materialSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const item = await prisma.materialItem.create({ data: parsed.data });
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer l'élément de matériel.", details: String(err) });
  }
});

materialsRouter.put("/:id", async (req, res) => {
  const parsed = materialSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const item = await prisma.materialItem.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier l'élément de matériel.", details: String(err) });
  }
});

materialsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.materialItem.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer l'élément de matériel.", details: String(err) });
  }
});
