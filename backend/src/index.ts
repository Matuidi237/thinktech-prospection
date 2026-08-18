import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.js";
import { institutionsRouter } from "./routes/institutions.js";
import { contactsRouter } from "./routes/contacts.js";
import { activitiesRouter } from "./routes/activities.js";
import { salesAnglesRouter } from "./routes/salesAngles.js";
import { materialsRouter } from "./routes/materials.js";
import { acquisitionCostsRouter } from "./routes/acquisitionCosts.js";
import { tuitionFeesRouter } from "./routes/tuitionFees.js";
import { usersRouter } from "./routes/users.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { requireAuth } from "./lib/auth.js";

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 4501;
const allowedOrigin = process.env.CORS_ORIGIN;

app.use(cors(allowedOrigin ? { origin: allowedOrigin } : {}));
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/institutions", requireAuth, institutionsRouter);
app.use("/api/contacts", requireAuth, contactsRouter);
app.use("/api/activities", requireAuth, activitiesRouter);
app.use("/api/sales-angles", requireAuth, salesAnglesRouter);
app.use("/api/materials", requireAuth, materialsRouter);
app.use("/api/acquisition-costs", requireAuth, acquisitionCostsRouter);
app.use("/api/tuition-fees", requireAuth, tuitionFeesRouter);
app.use("/api/users", requireAuth, usersRouter);
app.use("/api/dashboard", requireAuth, dashboardRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Erreur interne du serveur." });
});

app.listen(port, () => {
  console.log(`ThinkTech Prospection backend démarré sur http://localhost:${port}`);
});
