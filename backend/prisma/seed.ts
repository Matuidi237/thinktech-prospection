import { PrismaClient, Persona } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("0024", 10);

  await prisma.user.upsert({
    where: { email: "admin" },
    update: { passwordHash },
    create: {
      email: "admin",
      passwordHash,
      name: "Vanessa Mouangue",
      role: "ADMIN",
    },
  });

  const salesAngles: { persona: Persona; title: string; description: string }[] = [
    {
      persona: "DSI",
      title: "Hébergement souverain et intégration LDAP/SSO avec l'annuaire existant",
      description:
        "Mettre en avant la compatibilité de la plateforme Moodle avec l'infrastructure IT existante (LDAP, SSO, Active Directory) et les options d'hébergement local ou cloud souverain.",
    },
    {
      persona: "DSI",
      title: "Sécurité, sauvegardes automatiques et disponibilité 99.9%",
      description:
        "Rassurer sur la robustesse technique : sauvegardes quotidiennes, chiffrement des données, monitoring et SLA de disponibilité.",
    },
    {
      persona: "DSI",
      title: "Faible charge de maintenance pour l'équipe IT",
      description:
        "Insister sur la maintenance déléguée à ThinkTech (mises à jour, correctifs, supervision), libérant l'équipe IT interne.",
    },
    {
      persona: "DSI",
      title: "API ouvertes et intégration avec les systèmes de scolarité existants",
      description:
        "Présenter les possibilités d'intégration avec les logiciels de gestion de scolarité déjà utilisés par l'établissement.",
    },
    {
      persona: "DIRECTION_AFFAIRES_ACADEMIQUES",
      title: "Suivi de la progression pédagogique en temps réel, réduction du taux d'échec",
      description:
        "Montrer les tableaux de bord de suivi des étudiants permettant une intervention pédagogique précoce et une baisse du décrochage.",
    },
    {
      persona: "DIRECTION_AFFAIRES_ACADEMIQUES",
      title: "Bibliothèque de ressources pédagogiques et parcours personnalisés",
      description:
        "Valoriser la création de parcours d'apprentissage adaptatifs et la centralisation des ressources par filière.",
    },
    {
      persona: "DIRECTION_AFFAIRES_ACADEMIQUES",
      title: "Évaluations en ligne et lutte contre la fraude académique",
      description:
        "Présenter les outils de quiz sécurisés, banques de questions et détection de plagiat intégrés à Moodle.",
    },
    {
      persona: "DIRECTION_GENERALE",
      title: "ROI et différenciation concurrentielle via digitalisation",
      description:
        "Chiffrer le retour sur investissement (réduction des coûts logistiques, attractivité accrue) et la différenciation face aux établissements concurrents.",
    },
    {
      persona: "DIRECTION_GENERALE",
      title: "Image de marque moderne et conformité aux standards internationaux",
      description:
        "Positionner l'établissement comme précurseur du numérique en Afrique centrale, alignement avec les standards d'accréditation internationale.",
    },
    {
      persona: "DIRECTION_GENERALE",
      title: "Modèle tarifaire flexible et accompagnement au changement",
      description:
        "Présenter les options de licence, le plan de déploiement progressif et l'accompagnement du changement pour les équipes.",
    },
  ];

  for (const angle of salesAngles) {
    const existing = await prisma.salesAngle.findFirst({
      where: { title: angle.title, isTemplate: true, institutionId: null },
    });
    if (!existing) {
      await prisma.salesAngle.create({
        data: { ...angle, isTemplate: true, institutionId: null },
      });
    }
  }

  const materials: { persona: Persona | null; name: string; description?: string }[] = [
    { persona: "DSI", name: "Ordinateur portable de démo", description: "Chargé avec l'instance Moodle de démonstration et les accès admin." },
    { persona: "DSI", name: "Accès instance Moodle démo (environnement technique)", description: "Environnement sandbox avec droits d'administration pour montrer l'intégration LDAP/SSO." },
    { persona: "DSI", name: "Fiche technique infrastructure et sécurité", description: "Document PDF détaillant hébergement, sauvegardes, sécurité." },
    { persona: "DIRECTION_AFFAIRES_ACADEMIQUES", name: "Vidéoprojecteur", description: "Pour la démonstration des tableaux de bord pédagogiques." },
    { persona: "DIRECTION_AFFAIRES_ACADEMIQUES", name: "Accès instance Moodle démo (comptes enseignant/étudiant)", description: "Comptes de démonstration pour illustrer le suivi de progression." },
    { persona: "DIRECTION_AFFAIRES_ACADEMIQUES", name: "Étude de cas / témoignages clients", description: "Exemples chiffrés de réduction du taux d'échec chez d'autres IPES." },
    { persona: "DIRECTION_GENERALE", name: "Brochures imprimées", description: "Plaquette commerciale ThinkTech Solutions." },
    { persona: "DIRECTION_GENERALE", name: "Proposition commerciale et grille tarifaire", description: "Document chiffré prêt à présenter." },
    { persona: null, name: "Carte de visite / kit commercial", description: "Kit standard pour tout rendez-vous." },
  ];

  for (const material of materials) {
    const existing = await prisma.materialItem.findFirst({
      where: { name: material.name, isTemplate: true, institutionId: null },
    });
    if (!existing) {
      await prisma.materialItem.create({
        data: { ...material, isTemplate: true, institutionId: null },
      });
    }
  }

  console.log("Seed terminé : utilisateur admin, angles de vente et matériel de référence créés.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
