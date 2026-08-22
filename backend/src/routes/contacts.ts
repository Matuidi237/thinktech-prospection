import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const contactsRouter = Router();

const personas = ["DSI", "DIRECTION_AFFAIRES_ACADEMIQUES", "DIRECTION_GENERALE", "AUTRE"] as const;

const contactSchema = z.object({
  institutionId: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(personas),
  jobTitle: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const authorInclude = {
  createdByUser: { select: { id: true, name: true } },
  updatedByUser: { select: { id: true, name: true } },
};

contactsRouter.get("/", async (req, res) => {
  const { institutionId } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {};
  if (institutionId) where.institutionId = institutionId;
  const contacts = await prisma.contact.findMany({ where, orderBy: { name: "asc" }, include: authorInclude });
  res.json(contacts);
});

contactsRouter.get("/:id", async (req, res) => {
  const contact = await prisma.contact.findUnique({ where: { id: req.params.id }, include: authorInclude });
  if (!contact) return res.status(404).json({ error: "Contact introuvable." });
  res.json(contact);
});

contactsRouter.post("/", async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const contact = await prisma.contact.create({
      data: { ...parsed.data, createdByUserId: req.user?.userId, updatedByUserId: req.user?.userId },
    });
    res.status(201).json(contact);
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer le contact.", details: String(err) });
  }
});

contactsRouter.put("/:id", async (req, res) => {
  const parsed = contactSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  try {
    const contact = await prisma.contact.update({
      where: { id: req.params.id },
      data: { ...parsed.data, updatedByUserId: req.user?.userId },
    });
    res.json(contact);
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier le contact.", details: String(err) });
  }
});

contactsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.contact.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer le contact.", details: String(err) });
  }
});
