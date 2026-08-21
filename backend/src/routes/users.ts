import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../lib/auth.js";

export const usersRouter = Router();

const roles = ["ADMIN", "COMMERCIAL"] as const;

const createUserSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(4),
  name: z.string().min(1),
  role: z.enum(roles).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(roles).optional(),
  active: z.boolean().optional(),
  password: z.string().min(4).optional(),
});

function toPublicUser(u: {
  id: string;
  email: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  position: string | null;
  phone: string | null;
  role: string;
  active: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    firstName: u.firstName,
    lastName: u.lastName,
    position: u.position,
    phone: u.phone,
    role: u.role,
    lastLoginAt: u.lastLoginAt,
    active: u.active,
    createdAt: u.createdAt,
  };
}

usersRouter.get("/directory", async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, role: true },
  });
  res.json(users);
});

usersRouter.use(requireAdmin);

usersRouter.get("/", async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  res.json(users.map(toPublicUser));
});

usersRouter.post("/", async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  const { email, password, name, role } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(400).json({ error: "Cet identifiant est déjà utilisé." });
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.user.create({ data: { email, passwordHash, name, role: role ?? "COMMERCIAL" } });
    res.status(201).json(toPublicUser(user));
  } catch (err) {
    res.status(400).json({ error: "Impossible de créer l'utilisateur.", details: String(err) });
  }
});

usersRouter.put("/:id", async (req, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  const { password, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);

  if (rest.active === false || rest.role === "COMMERCIAL") {
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (target?.role === "ADMIN") {
      const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", active: true } });
      if (activeAdmins <= 1) {
        return res.status(400).json({ error: "Impossible : il doit rester au moins un administrateur actif." });
      }
    }
  }

  try {
    const user = await prisma.user.update({ where: { id: req.params.id }, data });
    res.json(toPublicUser(user));
  } catch (err) {
    res.status(400).json({ error: "Impossible de modifier l'utilisateur.", details: String(err) });
  }
});

usersRouter.delete("/:id", async (req, res) => {
  if (req.params.id === req.user?.userId) {
    return res.status(400).json({ error: "Vous ne pouvez pas supprimer votre propre compte." });
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (target?.role === "ADMIN") {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", active: true } });
    if (activeAdmins <= 1) {
      return res.status(400).json({ error: "Impossible : il doit rester au moins un administrateur actif." });
    }
  }
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Impossible de supprimer l'utilisateur.", details: String(err) });
  }
});
