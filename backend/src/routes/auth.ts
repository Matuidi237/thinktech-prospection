import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, signToken } from "../lib/auth.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

const profileSchema = z.object({
  firstName: z.string().min(1).optional().nullable(),
  lastName: z.string().min(1).optional().nullable(),
  position: z.string().optional().nullable(),
  email: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(4),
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
  };
}

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Email et mot de passe requis." });
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect." });
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect." });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({ token, user: toPublicUser(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user || !user.active) return res.status(401).json({ error: "Session invalide." });
  res.json(toPublicUser(user));
});

authRouter.put("/me", requireAuth, async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Données invalides.", details: parsed.error.flatten() });
  }
  const { firstName, lastName, position, email, phone } = parsed.data;

  if (email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== req.user!.userId) {
      return res.status(400).json({ error: "Cet identifiant est déjà utilisé par un autre compte." });
    }
  }

  const current = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!current) return res.status(404).json({ error: "Utilisateur introuvable." });

  const nextFirstName = firstName !== undefined ? firstName : current.firstName;
  const nextLastName = lastName !== undefined ? lastName : current.lastName;
  const composedName = [nextFirstName, nextLastName].filter(Boolean).join(" ").trim();

  try {
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        firstName: firstName === undefined ? undefined : firstName,
        lastName: lastName === undefined ? undefined : lastName,
        position: position === undefined ? undefined : position,
        phone: phone === undefined ? undefined : phone,
        email: email ?? undefined,
        name: composedName || current.name,
      },
    });
    res.json(toPublicUser(user));
  } catch (err) {
    res.status(400).json({ error: "Impossible de mettre à jour le profil.", details: String(err) });
  }
});

authRouter.put("/me/password", requireAuth, async (req, res) => {
  const parsed = passwordChangeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Mot de passe actuel et nouveau mot de passe requis (4 caractères min)." });
  }
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) return res.status(404).json({ error: "Utilisateur introuvable." });

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return res.status(400).json({ error: "Mot de passe actuel incorrect." });

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  res.json({ ok: true });
});
