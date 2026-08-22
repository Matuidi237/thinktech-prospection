const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4501";
const TOKEN_KEY = "prospection_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

class AuthError extends Error {}

async function authedFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 401) {
    clearToken();
    throw new AuthError("Session expirée, merci de vous reconnecter.");
  }
  return res;
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
  }
  return qs;
}

async function authedJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await authedFetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Une erreur est survenue.");
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Échec de la connexion.");
  const data = await res.json();
  setToken(data.token);
  return data;
}

export const fetchMe = () => authedJson<CurrentUser>("/api/auth/me");
export const updateMyProfile = (
  data: Partial<{ firstName: string | null; lastName: string | null; position: string | null; email: string; phone: string | null }>
) => authedJson<CurrentUser>("/api/auth/me", { method: "PUT", body: JSON.stringify(data) });
export const changeMyPassword = (data: { currentPassword: string; newPassword: string }) =>
  authedJson<{ ok: true }>("/api/auth/me/password", { method: "PUT", body: JSON.stringify(data) });

// --- Types ---

export const ROLES = ["ADMIN", "COMMERCIAL"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  COMMERCIAL: "Commercial",
};

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  firstName?: string | null;
  lastName?: string | null;
  position?: string | null;
  phone?: string | null;
};
export type UserAccount = CurrentUser & { active: boolean; createdAt: string; lastLoginAt: string | null };
export type UserDirectoryEntry = { id: string; name: string; role: Role };

export const PIPELINE_STAGES = [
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
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STAGE_LABELS: Record<PipelineStage, string> = {
  PROSPECT: "Prospect",
  PREMIER_CONTACT: "Premier contact",
  RDV_DSI: "RDV DSI",
  RDV_DAA: "RDV DAA",
  RDV_DIRECTION: "RDV Direction",
  PROPOSITION: "Proposition",
  NEGOCIATION: "Négociation",
  GAGNE: "Gagné",
  PERDU: "Perdu",
};

export const PERSONAS = ["DSI", "DIRECTION_AFFAIRES_ACADEMIQUES", "DIRECTION_GENERALE", "AUTRE"] as const;
export type Persona = (typeof PERSONAS)[number];

export const PERSONA_LABELS: Record<Persona, string> = {
  DSI: "DSI (Directeur Informatique)",
  DIRECTION_AFFAIRES_ACADEMIQUES: "Direction des Affaires Académiques",
  DIRECTION_GENERALE: "Direction Générale",
  AUTRE: "Autre",
};

export const ACTIVITY_TYPES = ["APPEL", "EMAIL", "REUNION", "DEMO", "RELANCE", "AUTRE"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  APPEL: "Appel",
  EMAIL: "Email",
  REUNION: "Réunion",
  DEMO: "Démonstration",
  RELANCE: "Relance",
  AUTRE: "Autre",
};

export const ACTIVITY_OUTCOMES = ["POSITIF", "A_RELANCER", "SANS_REPONSE", "REPORTE", "NEGATIF"] as const;
export type ActivityOutcome = (typeof ACTIVITY_OUTCOMES)[number];
export const ACTIVITY_OUTCOME_LABELS: Record<ActivityOutcome, string> = {
  POSITIF: "Positif",
  A_RELANCER: "À relancer",
  SANS_REPONSE: "Sans réponse",
  REPORTE: "Reporté",
  NEGATIF: "Négatif / Refus",
};

export const COST_CATEGORIES = ["DEPLACEMENT", "TEMPS", "MATERIEL_DEMO", "REPAS", "AUTRE"] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];
export const COST_CATEGORY_LABELS: Record<CostCategory, string> = {
  DEPLACEMENT: "Déplacement",
  TEMPS: "Temps",
  MATERIEL_DEMO: "Matériel de démo",
  REPAS: "Repas",
  AUTRE: "Autre",
};

export const DIGITALIZATION_LEVELS = ["AUCUNE", "FAIBLE", "INTERMEDIAIRE", "AVANCEE"] as const;
export type DigitalizationLevel = (typeof DIGITALIZATION_LEVELS)[number];
export const DIGITALIZATION_LEVEL_LABELS: Record<DigitalizationLevel, string> = {
  AUCUNE: "Aucune",
  FAIBLE: "Faible",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCEE: "Avancée",
};

export const ACADEMIC_LEVELS = ["L1", "L2", "L3", "M1", "M2"] as const;
export type AcademicLevel = (typeof ACADEMIC_LEVELS)[number];
export const ACADEMIC_LEVEL_LABELS: Record<AcademicLevel, string> = {
  L1: "1ère année (L1)",
  L2: "2ème année (L2)",
  L3: "Licence 3 (L3)",
  M1: "Master 1 (M1)",
  M2: "Master 2 (M2)",
};

export type UserRef = { id: string; name: string };

export type Institution = {
  id: string;
  name: string;
  city: string;
  address?: string | null;
  website?: string | null;
  studentCountEstimate?: number | null;
  digitalizationLevel?: DigitalizationLevel | null;
  notes?: string | null;
  pipelineStage: PipelineStage;
  ownerUserId?: string | null;
  owner?: UserRef | null;
  createdByUser?: UserRef | null;
  updatedByUser?: UserRef | null;
  createdAt: string;
  updatedAt: string;
};

export type TuitionFee = {
  id: string;
  institutionId: string;
  level: AcademicLevel;
  amountXAF: number;
  notes?: string | null;
};

export type Contact = {
  id: string;
  institutionId: string;
  name: string;
  role: Persona;
  jobTitle?: string | null;
  email?: string | null;
  phone?: string | null;
  notes?: string | null;
  createdByUser?: UserRef | null;
  updatedByUser?: UserRef | null;
};

export type Activity = {
  id: string;
  institutionId: string;
  contactId?: string | null;
  contact?: Contact | null;
  institution?: Institution;
  type: ActivityType;
  subject: string;
  notes?: string | null;
  scheduledAt: string;
  completedAt?: string | null;
  outcome?: ActivityOutcome | null;
  assignedToUserId?: string | null;
  assignedToUser?: UserRef | null;
  createdByUser?: UserRef | null;
  updatedByUser?: UserRef | null;
};

export type SalesAngle = {
  id: string;
  institutionId?: string | null;
  persona: Persona;
  title: string;
  description?: string | null;
  isTemplate: boolean;
};

export type MaterialItem = {
  id: string;
  institutionId?: string | null;
  persona?: Persona | null;
  name: string;
  description?: string | null;
  isTemplate: boolean;
};

export type AcquisitionCost = {
  id: string;
  institutionId: string;
  category: CostCategory;
  description?: string | null;
  amountXAF: number;
  incurredAt: string;
};

export type InstitutionDetail = Institution & {
  contacts: Contact[];
  activities: Activity[];
  salesAngles: SalesAngle[];
  materialItems: MaterialItem[];
  acquisitionCosts: AcquisitionCost[];
  tuitionFees: TuitionFee[];
};

// --- Institutions ---

export const fetchInstitutions = (params: { pipelineStage?: string; recherche?: string; ownerUserId?: string } = {}) => {
  const qs = buildQuery(params);
  return authedJson<Institution[]>(`/api/institutions?${qs.toString()}`);
};
export const fetchPipelineCounts = () => authedJson<Record<PipelineStage, number>>("/api/institutions/pipeline-counts");
export const fetchInstitution = (id: string) => authedJson<InstitutionDetail>(`/api/institutions/${id}`);
export const createInstitution = (data: Partial<Institution>) =>
  authedJson<Institution>("/api/institutions", { method: "POST", body: JSON.stringify(data) });
export const updateInstitution = (id: string, data: Partial<Institution>) =>
  authedJson<Institution>(`/api/institutions/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const updateInstitutionStage = (id: string, pipelineStage: PipelineStage) =>
  authedJson<Institution>(`/api/institutions/${id}/stage`, { method: "PATCH", body: JSON.stringify({ pipelineStage }) });
export const deleteInstitution = (id: string) =>
  authedJson<void>(`/api/institutions/${id}`, { method: "DELETE" });

// --- Contacts ---

export const fetchContacts = (institutionId: string) =>
  authedJson<Contact[]>(`/api/contacts?institutionId=${institutionId}`);
export const createContact = (data: Partial<Contact>) =>
  authedJson<Contact>("/api/contacts", { method: "POST", body: JSON.stringify(data) });
export const updateContact = (id: string, data: Partial<Contact>) =>
  authedJson<Contact>(`/api/contacts/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteContact = (id: string) => authedJson<void>(`/api/contacts/${id}`, { method: "DELETE" });

// --- Activities ---

export const fetchActivities = (
  params: { institutionId?: string; from?: string; to?: string; assignedToUserId?: string; status?: "pending" | "done" } = {}
) => {
  const qs = buildQuery(params);
  return authedJson<Activity[]>(`/api/activities?${qs.toString()}`);
};
export const fetchPlanning = (params: { from?: string; to?: string } = {}) => {
  const qs = buildQuery(params);
  return authedJson<Activity[]>(`/api/activities/planning?${qs.toString()}`);
};
export const createActivity = (data: Partial<Activity>) =>
  authedJson<Activity>("/api/activities", { method: "POST", body: JSON.stringify(data) });
export const updateActivity = (id: string, data: Partial<Activity>) =>
  authedJson<Activity>(`/api/activities/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteActivity = (id: string) => authedJson<void>(`/api/activities/${id}`, { method: "DELETE" });
export const completeActivity = (id: string, data: { outcome: ActivityOutcome; notes?: string | null }) =>
  authedJson<Activity>(`/api/activities/${id}/complete`, { method: "PATCH", body: JSON.stringify(data) });
export const reopenActivity = (id: string) =>
  authedJson<Activity>(`/api/activities/${id}/reopen`, { method: "PATCH" });

// --- Sales Angles ---

export const fetchSalesAngles = (params: { institutionId?: string; persona?: string; isTemplate?: boolean } = {}) => {
  const qs = new URLSearchParams();
  if (params.institutionId) qs.set("institutionId", params.institutionId);
  if (params.persona) qs.set("persona", params.persona);
  if (params.isTemplate !== undefined) qs.set("isTemplate", String(params.isTemplate));
  return authedJson<SalesAngle[]>(`/api/sales-angles?${qs.toString()}`);
};
export const createSalesAngle = (data: Partial<SalesAngle>) =>
  authedJson<SalesAngle>("/api/sales-angles", { method: "POST", body: JSON.stringify(data) });
export const updateSalesAngle = (id: string, data: Partial<SalesAngle>) =>
  authedJson<SalesAngle>(`/api/sales-angles/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteSalesAngle = (id: string) => authedJson<void>(`/api/sales-angles/${id}`, { method: "DELETE" });

// --- Materials ---

export const fetchMaterials = (params: { institutionId?: string; persona?: string; isTemplate?: boolean } = {}) => {
  const qs = new URLSearchParams();
  if (params.institutionId) qs.set("institutionId", params.institutionId);
  if (params.persona) qs.set("persona", params.persona);
  if (params.isTemplate !== undefined) qs.set("isTemplate", String(params.isTemplate));
  return authedJson<MaterialItem[]>(`/api/materials?${qs.toString()}`);
};
export const createMaterial = (data: Partial<MaterialItem>) =>
  authedJson<MaterialItem>("/api/materials", { method: "POST", body: JSON.stringify(data) });
export const updateMaterial = (id: string, data: Partial<MaterialItem>) =>
  authedJson<MaterialItem>(`/api/materials/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteMaterial = (id: string) => authedJson<void>(`/api/materials/${id}`, { method: "DELETE" });

// --- Acquisition Costs ---

export const fetchAcquisitionCosts = (institutionId: string) =>
  authedJson<AcquisitionCost[]>(`/api/acquisition-costs?institutionId=${institutionId}`);
export const createAcquisitionCost = (data: Partial<AcquisitionCost>) =>
  authedJson<AcquisitionCost>("/api/acquisition-costs", { method: "POST", body: JSON.stringify(data) });
export const deleteAcquisitionCost = (id: string) =>
  authedJson<void>(`/api/acquisition-costs/${id}`, { method: "DELETE" });

// --- Tuition Fees ---

export const fetchTuitionFees = (institutionId: string) =>
  authedJson<TuitionFee[]>(`/api/tuition-fees?institutionId=${institutionId}`);
export const saveTuitionFee = (data: { institutionId: string; level: AcademicLevel; amountXAF: number; notes?: string | null }) =>
  authedJson<TuitionFee>("/api/tuition-fees", { method: "PUT", body: JSON.stringify(data) });
export const deleteTuitionFee = (id: string) =>
  authedJson<void>(`/api/tuition-fees/${id}`, { method: "DELETE" });

// --- Users ---

export const fetchUserDirectory = () => authedJson<UserDirectoryEntry[]>("/api/users/directory");
export const fetchUsers = () => authedJson<UserAccount[]>("/api/users");
export const createUser = (data: { email: string; password: string; name: string; role?: Role }) =>
  authedJson<UserAccount>("/api/users", { method: "POST", body: JSON.stringify(data) });
export const updateUser = (
  id: string,
  data: Partial<{ name: string; role: Role; active: boolean; password: string }>
) => authedJson<UserAccount>(`/api/users/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteUser = (id: string) => authedJson<void>(`/api/users/${id}`, { method: "DELETE" });

// --- Dashboard ---

export type DashboardMetrics = {
  totalProspects: number;
  totalContacts: number;
  touchedCount: number;
  penetrationRate: number;
  wonCount: number;
  lostCount: number;
  activeCount: number;
  overdueCount: number;
  upcomingWeekCount: number;
  totalAcquisitionCostXAF: number;
};

export const fetchDashboardMetrics = () => authedJson<DashboardMetrics>("/api/dashboard/metrics");
