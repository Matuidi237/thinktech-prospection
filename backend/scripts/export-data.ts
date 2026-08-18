import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";

const prisma = new PrismaClient();

function sqlStr(v: string | null | undefined) {
  if (v === null || v === undefined) return "NULL";
  return `'${v.replace(/'/g, "''")}'`;
}
function sqlNum(v: number | null | undefined) {
  return v === null || v === undefined ? "NULL" : String(v);
}
function sqlBool(v: boolean) {
  return v ? "true" : "false";
}
function sqlDate(v: Date | null | undefined) {
  return v === null || v === undefined ? "NULL" : `'${v.toISOString()}'`;
}

async function main() {
  const institutions = await prisma.institution.findMany();
  const contacts = await prisma.contact.findMany();
  const activities = await prisma.activity.findMany();
  const salesAngles = await prisma.salesAngle.findMany({ where: { isTemplate: false } });
  const materials = await prisma.materialItem.findMany({ where: { isTemplate: false } });
  const tuitionFees = await prisma.tuitionFee.findMany();
  const costs = await prisma.acquisitionCost.findMany();

  const lines: string[] = [];
  lines.push("BEGIN;");

  for (const i of institutions) {
    lines.push(
      `INSERT INTO "Institution" (id, name, city, address, website, "studentCountEstimate", "digitalizationLevel", notes, "pipelineStage", "ownerUserId", "createdAt", "updatedAt") VALUES (${sqlStr(i.id)}, ${sqlStr(i.name)}, ${sqlStr(i.city)}, ${sqlStr(i.address)}, ${sqlStr(i.website)}, ${sqlNum(i.studentCountEstimate)}, ${i.digitalizationLevel ? sqlStr(i.digitalizationLevel) : "NULL"}, ${sqlStr(i.notes)}, ${sqlStr(i.pipelineStage)}, NULL, ${sqlDate(i.createdAt)}, ${sqlDate(i.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const c of contacts) {
    lines.push(
      `INSERT INTO "Contact" (id, "institutionId", name, role, email, phone, notes, "createdAt", "updatedAt") VALUES (${sqlStr(c.id)}, ${sqlStr(c.institutionId)}, ${sqlStr(c.name)}, ${sqlStr(c.role)}, ${sqlStr(c.email)}, ${sqlStr(c.phone)}, ${sqlStr(c.notes)}, ${sqlDate(c.createdAt)}, ${sqlDate(c.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const a of activities) {
    lines.push(
      `INSERT INTO "Activity" (id, "institutionId", "contactId", type, subject, notes, "scheduledAt", "completedAt", outcome, "createdByUserId", "assignedToUserId", "createdAt", "updatedAt") VALUES (${sqlStr(a.id)}, ${sqlStr(a.institutionId)}, ${sqlStr(a.contactId)}, ${sqlStr(a.type)}, ${sqlStr(a.subject)}, ${sqlStr(a.notes)}, ${sqlDate(a.scheduledAt)}, ${sqlDate(a.completedAt)}, ${a.outcome ? sqlStr(a.outcome) : "NULL"}, NULL, NULL, ${sqlDate(a.createdAt)}, ${sqlDate(a.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const s of salesAngles) {
    lines.push(
      `INSERT INTO "SalesAngle" (id, "institutionId", persona, title, description, "isTemplate", "createdAt", "updatedAt") VALUES (${sqlStr(s.id)}, ${sqlStr(s.institutionId)}, ${sqlStr(s.persona)}, ${sqlStr(s.title)}, ${sqlStr(s.description)}, ${sqlBool(s.isTemplate)}, ${sqlDate(s.createdAt)}, ${sqlDate(s.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const m of materials) {
    lines.push(
      `INSERT INTO "MaterialItem" (id, "institutionId", persona, name, description, "isTemplate", "createdAt", "updatedAt") VALUES (${sqlStr(m.id)}, ${sqlStr(m.institutionId)}, ${m.persona ? sqlStr(m.persona) : "NULL"}, ${sqlStr(m.name)}, ${sqlStr(m.description)}, ${sqlBool(m.isTemplate)}, ${sqlDate(m.createdAt)}, ${sqlDate(m.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const t of tuitionFees) {
    lines.push(
      `INSERT INTO "TuitionFee" (id, "institutionId", level, "amountXAF", notes, "createdAt", "updatedAt") VALUES (${sqlStr(t.id)}, ${sqlStr(t.institutionId)}, ${sqlStr(t.level)}, ${sqlNum(t.amountXAF)}, ${sqlStr(t.notes)}, ${sqlDate(t.createdAt)}, ${sqlDate(t.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const c of costs) {
    lines.push(
      `INSERT INTO "AcquisitionCost" (id, "institutionId", category, description, "amountXAF", "incurredAt", "createdAt", "updatedAt") VALUES (${sqlStr(c.id)}, ${sqlStr(c.institutionId)}, ${sqlStr(c.category)}, ${sqlStr(c.description)}, ${sqlNum(c.amountXAF)}, ${sqlDate(c.incurredAt)}, ${sqlDate(c.createdAt)}, ${sqlDate(c.updatedAt)}) ON CONFLICT (id) DO NOTHING;`
    );
  }

  lines.push("COMMIT;");
  writeFileSync("export-data.sql", lines.join("\n"), "utf-8");
  console.log(`Export terminé : ${lines.length - 2} lignes écrites dans export-data.sql`);
  console.log(
    `Détail — institutions: ${institutions.length}, contacts: ${contacts.length}, activités: ${activities.length}, angles: ${salesAngles.length}, matériel: ${materials.length}, frais: ${tuitionFees.length}, coûts: ${costs.length}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
