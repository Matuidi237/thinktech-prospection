# ThinkTech Prospection

Outil interne de ThinkTech Solutions pour planifier et suivre la prospection commerciale des IPES (établissements privés d'enseignement supérieur) à Douala, Cameroun, autour de la vente de la plateforme LMS Moodle.

## Ce que fait l'outil

- **Tableau de bord** : programme de la semaine, actions à effectuer (avec clôture + résultat), métriques (prospects, contacts, taux de pénétration, etc.).
- **Pipeline commercial** : vue kanban des établissements par étape de prospection.
- **Calendrier de prospection** : vue Mois/Semaine/Jour façon agenda pour planifier les visites jusqu'à une date cible.
- **Fiches établissement** : infos (étudiants, digitalisation, frais de scolarité), contacts par persona, historique et planification d'activités, angles d'attaque, matériel nécessaire, coûts d'acquisition.
- **Planning** : liste chronologique de toutes les activités planifiées, tous établissements confondus.
- **Bibliothèque** : gestion des modèles réutilisables d'angles d'attaque et de matériel, par persona.
- **Équipe & accès** (admin) : gestion des comptes commerciaux, rôles, activation/désactivation.
- **Mon profil** : chaque utilisateur peut compléter son prénom/nom/poste/téléphone/identifiant et changer son mot de passe.
- **Traçabilité** : établissements, contacts et activités affichent qui les a ajoutés/modifiés (avatar + nom), en plus de l'assignation des tâches.

### Rôles

- **Administrateur** : accès complet, gestion de l'équipe, vue globale du tableau de bord.
- **Commercial** : accès à tout l'outil sauf la gestion de l'équipe ; tableau de bord centré sur ses propres actions par défaut.

### Étapes du pipeline (`pipelineStage`)

1. `PROSPECT` — Prospect identifié
2. `PREMIER_CONTACT` — Premier contact établi
3. `RDV_DSI` — Rendez-vous avec le DSI
4. `RDV_DAA` — Rendez-vous avec la Direction des Affaires Académiques
5. `RDV_DIRECTION` — Rendez-vous avec la Direction Générale
6. `PROPOSITION` — Proposition commerciale envoyée
7. `NEGOCIATION` — En négociation
8. `GAGNE` — Contrat gagné
9. `PERDU` — Opportunité perdue

### Les 3 personas du cycle de vente

Le cycle de vente passe par 3 interlocuteurs, dans cet ordre, pour chaque établissement :

1. **DSI (Directeur des Systèmes d'Information)** : pitch technique — hébergement, sécurité, intégration LDAP/SSO, maintenance.
2. **Direction des Affaires Académiques (DAA)** : pitch pédagogique — suivi de la progression des étudiants, réduction du taux d'échec, ressources pédagogiques.
3. **Direction Générale** : validation finale — ROI, différenciation concurrentielle, image de marque, tarification.

Chaque persona a ses propres angles d'attaque et son propre matériel recommandé, gérables depuis la bibliothèque et réutilisables sur chaque fiche établissement.

## Stack technique

- **Backend** : Node.js, Express, TypeScript, Prisma, PostgreSQL, JWT (jsonwebtoken + bcryptjs), validation zod.
- **Frontend** : React 18, Vite, TypeScript, react-router-dom, CSS pur (pas de librairie UI lourde), responsive mobile/desktop.
- **Déploiement** : Docker (un Dockerfile par service) + docker-compose, derrière Nginx Proxy Manager sur le VPS.

## Lancer le projet en local

### Option A — Docker Compose

```bash
cp .env.example .env   # renseigner des valeurs de dev
docker compose up --build
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

### Option B — Sans Docker

Backend :

```bash
cd backend
npm install
cp .env.example .env   # DATABASE_URL, JWT_SECRET
npx prisma migrate dev --name init
npm run seed
npm run dev
```

Frontend (autre terminal) :

```bash
cd frontend
npm install
npm run dev
```

Le frontend attend l'API sur l'URL définie par `VITE_API_URL` (fichier `.env.local` du frontend), par défaut `http://localhost:4501`.

## Identifiants de connexion par défaut

- **Identifiant** : `admin`
- **Mot de passe** : `0024`

⚠️ À changer dès la mise en production (page **Équipe & accès**, ou directement en base).

---

## Déploiement en production (VPS Ubuntu + Docker + Nginx Proxy Manager)

Même principe que pour le site thinktech-solutions.com : le VPS a déjà Docker, Docker Compose et **Nginx Proxy Manager** (NPM) installés, avec un réseau Docker externe `webproxy` partagé par tous les projets. On ne touche pas à Nginx/Certbot manuellement — tout passe par l'interface NPM.

Contrairement au site (une seule app Astro), cet outil a **3 conteneurs** : `db` (PostgreSQL, jamais exposé publiquement), `backend` (API), `frontend` (statique, servi par le conteneur). Deux sous-domaines sont nécessaires : un pour l'interface, un pour l'API.

### 1. Choisir les sous-domaines et les pointer chez Cloudflare

Exemple utilisé dans les fichiers de config par défaut :
- `prospection.thinktech-solutions.com` → interface (frontend)
- `api-prospection.thinktech-solutions.com` → API (backend)

Ajoute deux enregistrements DNS de type A (ou CNAME) pointant vers l'IP du VPS, comme pour `thinktech-solutions.com`.

### 2. Mettre le code sur le VPS

Comme pour le site, via un dépôt Git (recommandé pour les mises à jour futures) :

```bash
# Sur le VPS
cd /home/ubuntu
git clone <URL_DU_DEPOT> thinktech-prospection
cd thinktech-prospection
```

Si le dépôt GitHub n'existe pas encore : crée-en un (privé, ce n'est pas un site public) depuis GitHub, ajoute-le comme remote ici (`git remote add origin <URL>`), commit puis `git push -u origin master`. Alternative sans Git : `scp -r` ou `rsync` le dossier complet vers le VPS.

### 3. Configurer les secrets

```bash
cp .env.example .env
nano .env
```

Renseigner :
- `POSTGRES_PASSWORD` : mot de passe fort et unique (jamais celui de dev).
- `JWT_SECRET` : chaîne aléatoire longue (ex. `openssl rand -hex 32`).
- `FRONTEND_URL` : `https://prospection.thinktech-solutions.com`
- `API_URL` : `https://api-prospection.thinktech-solutions.com`

### 4. Build et lancement

```bash
docker compose build
docker compose up -d
```

Premier lancement uniquement — migrations + comptes/données de départ :

```bash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

### 5. Nginx Proxy Manager

Créer **deux** Proxy Hosts (Add Proxy Host) :

| Domain Names | Forward Hostname/IP | Forward Port |
|---|---|---|
| `prospection.thinktech-solutions.com` | `prospection-frontend` | 5273 |
| `api-prospection.thinktech-solutions.com` | `prospection-backend` | 4501 |

Pour chacun, activer SSL Let's Encrypt (onglet SSL du Proxy Host), comme pour le site.

### 6. Vérification

- `https://prospection.thinktech-solutions.com` → écran de connexion.
- `https://api-prospection.thinktech-solutions.com/api/health` → `{"status":"ok"}`.
- Se connecter avec `admin` / `0024`, puis changer immédiatement ce mot de passe depuis **Équipe & accès**.

### Mise à jour en production

```bash
cd /home/ubuntu/thinktech-prospection
git pull
docker compose build
docker compose up -d
docker compose exec backend npx prisma migrate deploy
```

(La dernière commande n'a d'effet que s'il y a une nouvelle migration Prisma à appliquer — sans danger de la relancer à chaque déploiement.)

## Structure du projet

```
thinktech-prospection/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── index.ts
│       ├── lib/ (prisma.ts, auth.ts)
│       └── routes/ (auth, institutions, contacts, activities, salesAngles, materials,
│                     tuitionFees, acquisitionCosts, users, dashboard)
├── frontend/
│   └── src/
│       ├── api/api.ts
│       ├── pages/ (LoginPage, DashboardPage, PipelinePage, InstitutionDetailPage,
│       │           CalendarPage, PlanningPage, LibraryPage, TeamPage)
│       └── App.tsx, Layout.tsx, AuthContext.tsx, ProtectedRoute.tsx, AdminRoute.tsx, styles.css
├── docker-compose.yml
└── .env.example
```
