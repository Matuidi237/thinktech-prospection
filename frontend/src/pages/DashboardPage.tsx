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

const WEEKDAY_LABELS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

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

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      {isAdmin && (
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button className={`btn ${!scopeMine ? "" : "secondary"}`} onClick={() => setScopeMine(false)}>
            Toute l'équipe
          </button>
          <button className={`btn ${scopeMine ? "" : "secondary"}`} onClick={() => setScopeMine(true)}>
            Mes actions
          </button>
        </div>
      )}

      {metrics && <MetricsGrid metrics={metrics} />}

      <div className="dashboard-grid">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Programme de la semaine</h3>
          <div className="week-program">
            {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d, i) => {
              const k = dateKey(d);
              const items = weekByDay[k] ?? [];
              const isToday = dateKey(now) === k;
              return (
                <div key={k} className={`week-program-day${isToday ? " today" : ""}`}>
                  <div className="week-program-day-header">
                    <strong>{WEEKDAY_LABELS[i]}</strong>
                    <span className="muted">{d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  </div>
                  {items.length === 0 && <p className="muted" style={{ fontSize: 12 }}>Rien de prévu.</p>}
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

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Actions à effectuer</h3>
          {actionItems.length === 0 && <p className="muted">Rien en attente. 🎉</p>}
          {actionItems.map((a) => (
            <ActionItemRow key={a.id} activity={a} overdue={new Date(a.scheduledAt) < now} onDone={load} />
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricsGrid({ metrics }: { metrics: DashboardMetrics }) {
  const pct = Math.round(metrics.penetrationRate * 100);
  return (
    <div className="stat-grid">
      <div className="stat-card">
        <div className="stat-label">Prospects</div>
        <div className="stat-value">{metrics.totalProspects}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Contacts (responsables IPES)</div>
        <div className="stat-value">{metrics.totalContacts}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Taux de pénétration</div>
        <div className="stat-value">{pct}%</div>
        <div className="muted" style={{ fontSize: 11.5 }}>{metrics.touchedCount} établissement(s) touché(s)</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">En cours</div>
        <div className="stat-value">{metrics.activeCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Gagnés</div>
        <div className="stat-value">{metrics.wonCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Perdus</div>
        <div className="stat-value">{metrics.lostCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Actions en retard</div>
        <div className="stat-value" style={{ color: metrics.overdueCount > 0 ? "var(--color-danger)" : undefined }}>
          {metrics.overdueCount}
        </div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Prévu sous 7 jours</div>
        <div className="stat-value">{metrics.upcomingWeekCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Coût d'acquisition cumulé</div>
        <div className="stat-value" style={{ fontSize: 17 }}>{metrics.totalAcquisitionCostXAF.toLocaleString("fr-FR")} FCFA</div>
      </div>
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
