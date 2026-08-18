import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const activitiesRouter = Router();

const activityTypes = ["APPEL", "EMAIL", "REUNION", "DEMO", "RELANCE", "AUTRE"] as const;
const activityOutcomes = ["POSITIF", "A_RELANCER", "SANS_REPONSE", "REPORTE", "NEGATIF"] as const;

const activitySchema = z.object({
  institutionId: z.string().min(1),
  contactId: z.string().optional().nullable(),
  type: z.enum(activityTypes),
  subject: z.string().min(1),
  notes: z.string().optional().nullable(),
  scheduledAt: z.coerce.date(),
  completedAt: z.coerce.date().optional().nullable(),
  outcome: z.enum(activityOutcomes).optional().nullable(),
  assignedToUserId: z.string().optional().nullable(),
});

const completeSchema = z.object({
  outcome: z.enum(activityOutcomes),
  notes: z.string().optional().nullable(),
});

activitiesRouter.get("/", async (req, res) => {
  const { institutionId, from, to, assignedToUserId, status } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  if (assignedToUserId) where.assignedToUserId = assignedToUserId;
  if (status === "pending") where.completedAt = null;
  if (status === "done") where.completedAt = { not: null };
  if (from || to) {
    where.scheduledAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }
  const activities = await prisma.activity.findMany({
    where,
    orderBy: { scheduledAt: "asc" },
    include: { institution: true, contact: true, assignedToUser: true, createdByUser: true, updatedByUser: true },
  });
  res.json(activities);
});

activitiesRouter.get("/planning", async (req, res) => {
  const { from, to } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {
    scheduledAt: {
      gte: from ? new Date(from) : new Date(),
      ...(to ? { lte: new Date(to) } : {}),
    },
  };
  const activities = await prisma.activity.findMany({
    where,
    orderBy: { scheduledAt: "asc" },
    include: { institution: true, contact: true, assignedToUser: true, createdByUser: true, updatedByUser: true },
  });
  res.json(activities);
});

activitiesRouter.get("/:id", async (req, res) => {
  const activity = await prisma.activity.findUnique({
    where: { id: req.params.id },
    include: { institution: true, contact: true, assignedToUser: true, createdByUser: true, updatedByUser: true },
  });
  if (!activity) return res.status(404).json({ error: "Activité introuvable." });
  res.json(activity);
});

activitiesRouter.post("/", async (req, res) => {
  const parsed = activitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const activity = await prisma.activity.create({
      data: {
        ...parsed.data,
        createdByUserId: req.user?.userId,
        updatedByUserId: req.user?.userId,
        assignedToUserId: parsed.data.assignedToUserId ?? req.user?.userId,
      },
    });
    res.status(201).json(activity);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer l'activité.", details: String(err) });
  }
});

activitiesRouter.put("/:id", async (req, res) => {
  const parsed = activitySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const activity = await prisma.activity.update({
      where: { id: req.params.id },
      data: { ...parsed.data, updatedByUserId: req.user?.userId },
    });
    res.json(activity);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier l'activité.", details: String(err) });
  }
});

activitiesRouter.patch("/:id/complete", async (req, res) => {
  const parsed = completeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Un résultat est requis pour clôturer l'activité." });
  }
  try {
    const activity = await prisma.activity.update({
      where: { id: req.params.id },
      data: {
        completedAt: new Date(),
        outcome: parsed.data.outcome,
        notes: parsed.data.notes ?? undefined,
        updatedByUserId: req.user?.userId,
      },
    });
    res.json(activity);
  } catch (err) {
    res.status(400).json({ error: "Impossible de clôturer l'activité.", details: String(err) });
  }
});

activitiesRouter.patch("/:id/reopen", async (req, res) => {
  try {
    const activity = await prisma.activity.update({
      where: { id: req.params.id },
      data: { completedAt: null, outcome: null, updatedByUserId: req.user?.userId },
    });
    res.json(activity);
  } catch (err) {
    res.status(400).json({ error: "Impossible de rouvrir l'activité.", details: String(err) });
  }
});

activitiesRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.activity.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer l'activité.", details: String(err) });
  }
});
