import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const dashboardRouter = Router();

dashboardRouter.get("/metrics", async (_req, res) => {
  const [
    totalProspects,
    totalContacts,
    wonCount,
    lostCount,
    touchedInstitutions,
    overdueCount,
    costAgg,
    upcomingWeekCount,
  ] = await Promise.all([
    prisma.institution.count(),
    prisma.contact.count(),
    prisma.institution.count({ where: { pipelineStage: "GAGNE" } }),
    prisma.institution.count({ where: { pipelineStage: "PERDU" } }),
    prisma.institution.findMany({
      where: {
        activities: { some: { type: { in: ["REUNION", "DEMO"] }, completedAt: { not: null } } },
      },
      select: { id: true },
    }),
    prisma.activity.count({ where: { completedAt: null, scheduledAt: { lt: new Date() } } }),
    prisma.acquisitionCost.aggregate({ _sum: { amountXAF: true } }),
    prisma.activity.count({
      where: {
        scheduledAt: { gte: new Date(), lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      },
    }),
  ]);

  const touchedCount = touchedInstitutions.length;
  const penetrationRate = totalProspects > 0 ? touchedCount / totalProspects : 0;

  res.json({
    totalProspects,
    totalContacts,
    touchedCount,
    penetrationRate,
    wonCount,
    lostCount,
    activeCount: totalProspects - wonCount - lostCount,
    overdueCount,
    upcomingWeekCount,
    totalAcquisitionCostXAF: costAgg._sum.amountXAF ?? 0,
  });
});
