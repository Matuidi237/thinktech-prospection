import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ACTIVITY_TYPE_LABELS, Activity, fetchPlanning } from "../api/api";

export default function PlanningPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPlanning()
      .then(setActivities)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Chargement...</p>;
  if (error) return <div className="login-error">{error}</div>;

  return (
    <div>
      <p className="muted" style={{ marginBottom: 16 }}>
        {activities.length} activité{activities.length > 1 ? "s" : ""} planifiée{activities.length > 1 ? "s" : ""} à venir
      </p>
      {activities.length === 0 && <p className="muted">Aucune activité à venir.</p>}
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Établissement</th>
            <th>Type</th>
            <th>Sujet</th>
            <th>Contact</th>
          </tr>
        </thead>
        <tbody>
          {activities.map((a) => (
            <tr key={a.id}>
              <td>{new Date(a.scheduledAt).toLocaleString("fr-FR")}</td>
              <td>
                <Link to={`/institutions/${a.institutionId}`}>{a.institution?.name ?? "—"}</Link>
              </td>
              <td>{ACTIVITY_TYPE_LABELS[a.type]}</td>
              <td>{a.subject}</td>
              <td>{a.contact?.name ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
