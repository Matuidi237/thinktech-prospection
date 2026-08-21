import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Avatar from "../components/Avatar";
import {
  ACTIVITY_OUTCOME_LABELS,
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPE_LABELS,
  Activity,
  ActivityOutcome,
  DashboardMetrics,
  completeActivity,
  fetchActivities,
  fetchDashboardMetrics,
} from "../api/api";

const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function startOfWeek(d: Date) {
  const r = new Date(d);
  const dow = (r.getDay() + 6) % 7;
  r.setDate(r.getDate() - dow);
  r.setHours(0, 0, 0, 0);
  return r;
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [weekActivities, setWeekActivities] = useState<Activity[]>([]);
  const [actionItems, setActionItems] = useState<Activity[]>([]);
  const [scopeMine, setScopeMine] = useState<boolean | null>(null);
  const [showMoreStats, setShowMoreStats] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && scopeMine === null) setScopeMine(user.role !== "ADMIN");
  }, [user, scopeMine]);

  const weekStart = useMemo(() => startOfWeek(new Date()), []);
  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);

  async function load() {
    try {
      const assignedToUserId = scopeMine && user ? user.id : undefined;
      const [m, week, actions] = await Promise.all([
        fetchDashboardMetrics(),
        fetchActivities({ from: weekStart.toISOString(), to: weekEnd.toISOString(), assignedToUserId }),
        fetchActivities({ status: "pending", assignedToUserId }),
      ]);
      setMetrics(m);
      setWeekActivities(week);
      setActionItems(actions.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (scopeMine !== null) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeMine]);

  const weekByDay = useMemo(() => {
    const map: Record<string, Activity[]> = {};
    for (const a of weekActivities) {
      const k = dateKey(new Date(a.scheduledAt));
      (map[k] ??= []).push(a);
    }
    for (const k in map) map[k].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
    return map;
  }, [weekActivities]);

  const now = new Date();
  const overdueItems = actionItems.filter((a) => new Date(a.scheduledAt) < now);
  const firstName = user?.firstName || user?.name?.split(" ")[0] || "";
  const todayLabel = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      <div className="dash-header">
        <div>
          <h2 className="dash-greeting">Bonjour{firstName ? ` ${firstName}` : ""}</h2>
          <p className="muted" style={{ textTransform: "capitalize" }}>{todayLabel}</p>
        </div>
        {isAdmin && (
          <div className="segmented">
            <button className={scopeMine ? "" : "active"} onClick={() => setScopeMine(false)}>Toute l'équipe</button>
            <button className={scopeMine ? "active" : ""} onClick={() => setScopeMine(true)}>Mes actions</button>
          </div>
        )}
      </div>

      {metrics && (
        <>
          <div className="kpi-row">
            <KpiTile
              label="Taux de pénétration"
              value={`${Math.round(metrics.penetrationRate * 100)}%`}
              hint={`${metrics.touchedCount} établissement(s) touché(s)`}
              accent="primary"
            />
            <KpiTile
              label="Actions en retard"
              value={String(metrics.overdueCount)}
              hint={metrics.overdueCount > 0 ? "à traiter en priorité" : "tout est à jour"}
              accent={metrics.overdueCount > 0 ? "danger" : "success"}
            />
            <KpiTile label="Prospects en cours" value={String(metrics.activeCount)} hint={`sur ${metrics.totalProspects} au total`} accent="primary" />
            <KpiTile label="Gagnés" value={String(metrics.wonCount)} hint="établissements convertis" accent="success" />
          </div>

          <button className="link-toggle" onClick={() => setShowMoreStats((s) => !s)}>
            {showMoreStats ? "Masquer les statistiques détaillées ▲" : "Voir plus de statistiques ▾"}
          </button>

          {showMoreStats && (
            <div className="stat-grid" style={{ marginTop: 12 }}>
              <div className="stat-card">
                <div className="stat-label">Contacts (responsables IPES)</div>
                <div className="stat-value">{metrics.totalContacts}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Perdus</div>
                <div className="stat-value">{metrics.lostCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Prévu sous 7 jours</div>
                <div className="stat-value">{metrics.upcomingWeekCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Coût d'acquisition cumulé</div>
                <div className="stat-value" style={{ fontSize: 18 }}>{metrics.totalAcquisitionCostXAF.toLocaleString("fr-FR")} FCFA</div>
              </div>
            </div>
          )}
        </>
      )}

      <div className="dashboard-grid" style={{ marginTop: 24 }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <h3>Actions à effectuer</h3>
            {overdueItems.length > 0 && <span className="badge badge-danger">{overdueItems.length} en retard</span>}
          </div>
          {actionItems.length === 0 && <p className="muted">Rien en attente. Tout est sous contrôle.</p>}
          {actionItems.map((a) => (
            <ActionItemRow key={a.id} activity={a} overdue={new Date(a.scheduledAt) < now} onDone={load} />
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Programme de la semaine</h3>
          <div className="week-program">
            {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d, i) => {
              const k = dateKey(d);
              const items = weekByDay[k] ?? [];
              const isToday = dateKey(now) === k;
              return (
                <div key={k} className={`week-program-day${isToday ? " today" : ""}${items.length === 0 ? " empty" : ""}`}>
                  <div className="week-program-day-header">
                    <strong>{WEEKDAY_LABELS[i]}</strong>
                    <span className="muted">{d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  </div>
                  {items.map((a) => (
                    <Link key={a.id} to={`/institutions/${a.institutionId}`} className="week-program-item">
                      <span className="muted" style={{ fontSize: 11 }}>
                        {new Date(a.scheduledAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </span>{" "}
                      {a.institution?.name ?? "—"}
                      {a.completedAt && <span className="badge" style={{ marginLeft: 6 }}>Fait</span>}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent: "primary" | "danger" | "success";
}) {
  return (
    <div className={`kpi-tile kpi-${accent}`}>
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-hint">{hint}</div>
    </div>
  );
}

function ActionItemRow({ activity, overdue, onDone }: { activity: Activity; overdue: boolean; onDone: () => void }) {
  const [completing, setCompleting] = useState(false);
  const [outcome, setOutcome] = useState<ActivityOutcome>("POSITIF");

  async function handleComplete() {
    await completeActivity(activity.id, { outcome });
    setCompleting(false);
    onDone();
  }

  return (
    <div className={`action-item${overdue ? " overdue" : ""}`}>
      <div className="action-item-main">
        <div>
          <strong>{ACTIVITY_TYPE_LABELS[activity.type]} — {activity.subject}</strong>
          <div className="muted" style={{ fontSize: 12.5 }}>
            <Link to={`/institutions/${activity.institutionId}`}>{activity.institution?.name ?? "—"}</Link>
            {" · "}
            {new Date(activity.scheduledAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
            {overdue && <span style={{ color: "var(--color-danger)", fontWeight: 600 }}> · en retard</span>}
          </div>
          <div className="muted avatar-name" style={{ fontSize: 12 }}>
            Assigné à
            {activity.assignedToUser ? (
              <>
                <Avatar name={activity.assignedToUser.name} id={activity.assignedToUser.id} size={16} />
                {activity.assignedToUser.name}
              </>
            ) : (
              " —"
            )}
          </div>
        </div>
        {!completing && (
          <button className="btn secondary" onClick={() => setCompleting(true)}>
            Marquer comme fait
          </button>
        )}
      </div>
      {completing && (
        <div className="action-item-complete">
          <select value={outcome} onChange={(e) => setOutcome(e.target.value as ActivityOutcome)}>
            {ACTIVITY_OUTCOMES.map((o) => (
              <option key={o} value={o}>{ACTIVITY_OUTCOME_LABELS[o]}</option>
            ))}
          </select>
          <button className="btn" onClick={handleComplete}>Valider</button>
          <button className="btn secondary" onClick={() => setCompleting(false)}>Annuler</button>
        </div>
      )}
    </div>
  );
}
