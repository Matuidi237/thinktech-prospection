import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, fetchActivities } from "../api/api";
import { useAuth } from "../AuthContext";

export default function NotificationBell() {
  const { user } = useAuth();
  const [items, setItems] = useState<Activity[]>([]);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  async function load() {
    if (!user) return;
    try {
      const data = await fetchActivities({ assignedToUserId: user.id, status: "pending" });
      setItems(data.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)));
    } catch {
      // silencieux : la cloche ne doit pas casser la navigation
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  const now = new Date();
  const overdueCount = items.filter((a) => new Date(a.scheduledAt) < now).length;

  return (
    <div className="notif-bell-wrapper" ref={wrapperRef}>
      <button className="notif-bell" aria-label="Notifications" onClick={() => { setOpen((o) => !o); if (!open) load(); }}>
        🔔
        {items.length > 0 && (
          <span className={`notif-badge${overdueCount > 0 ? " notif-badge-danger" : ""}`}>{items.length}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-header">
            <strong>Mes tâches assignées</strong>
            <span className="muted">{items.length}</span>
          </div>
          <div className="notif-panel-body">
            {items.length === 0 && <p className="muted" style={{ padding: "16px 14px" }}>Rien en attente. 🎉</p>}
            {items.map((a) => {
              const overdue = new Date(a.scheduledAt) < now;
              return (
                <button
                  key={a.id}
                  className="notif-item"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/institutions/${a.institutionId}`);
                  }}
                >
                  <div className="notif-item-title">{a.subject}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {a.institution?.name ?? "—"}
                    {" · "}
                    {new Date(a.scheduledAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                    {overdue && <span style={{ color: "var(--color-danger)", fontWeight: 600 }}> · en retard</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
