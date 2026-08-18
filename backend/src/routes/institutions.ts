import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const institutionsRouter = Router();

const pipelineStages = [
  "PROSPECT",
  "PREMIER_CONTACT",
  "RDV_DSI",
  "RDV_DAA",
  "RDV_DIRECTION",
  "PROPOSITION",
  "NEGOCIATION",
  "GAGNE",
  "PERDU",
] as const;

const digitalizationLevels = ["AUCUNE", "FAIBLE", "INTERMEDIAIRE", "AVANCEE"] as const;

const institutionSchema = z.object({
  name: z.string().min(1),
  city: z.string().optional(),
  address: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  studentCountEstimate: z.number().int().optional().nullable(),
  digitalizationLevel: z.enum(digitalizationLevels).optional().nullable(),
  notes: z.string().optional().nullable(),
  pipelineStage: z.enum(pipelineStages).optional(),
  ownerUserId: z.string().optional().nullable(),
});

const stageUpdateSchema = z.object({
  pipelineStage: z.enum(pipelineStages),
});

institutionsRouter.get("/", async (req, res) => {
  const { pipelineStage, recherche, ownerUserId } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (pipelineStage) where.pipelineStage = pipelineStage;
  if (ownerUserId) where.ownerUserId = ownerUserId;
  if (recherche) {
    where.OR = [
      { name: { contains: recherche, mode: "insensitive" } },
      { city: { contains: recherche, mode: "insensitive" } },
    ];
  }

  const institutions = await prisma.institution.findMany({
    where,
    orderBy: { name: "asc" },
    include: { owner: { select: { id: true, name: true } } },
  });
  res.json(institutions);
});

institutionsRouter.get("/pipeline-counts", async (_req, res) => {
  const counts = await prisma.institution.groupBy({
    by: ["pipelineStage"],
    _count: { _all: true },
  });
  const result: Record<string, number> = Object.fromEntries(pipelineStages.map((s) => [s, 0]));
  for (const c of counts) {
    result[c.pipelineStage] = c._count._all;
  }
  res.json(result);
});

institutionsRouter.get("/:id", async (req, res) => {
  const institution = await prisma.institution.findUnique({
    where: { id: req.params.id },
    include: {
      contacts: true,
      activities: { orderBy: { scheduledAt: "desc" }, include: { contact: true, assignedToUser: true } },
      salesAngles: true,
      materialItems: true,
      acquisitionCosts: { orderBy: { incurredAt: "desc" } },
      tuitionFees: true,
      owner: { select: { id: true, name: true } },
    },
  });
  if (!institution) return res.status(404).json({ error: "Établissement introuvable." });
  res.json(institution);
});

institutionsRouter.post("/", async (req, res) => {
  const parsed = institutionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const institution = await prisma.institution.create({ data: parsed.data });
    res.status(201).json(institution);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer l'établissement.", details: String(err) });
  }
});

institutionsRouter.put("/:id", async (req, res) => {
  const parsed = institutionSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const institution = await prisma.institution.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(institution);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier l'établissement.", details: String(err) });
  }
});

institutionsRouter.patch("/:id/stage", async (req, res) => {
  const parsed = stageUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Étape de pipeline invalide." });
  }
  try {
    const institution = await prisma.institution.update({
      where: { id: req.params.id },
      data: { pipelineStage: parsed.data.pipelineStage },
    });
    res.json(institution);
  } catch (err) {
    res.status(400).json({ error: "Impossible de changer l'étape.", details: String(err) });
  }
});

institutionsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.institution.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer l'établissement.", details: String(err) });
  }
});
