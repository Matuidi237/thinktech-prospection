import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPES,
  Activity,
  ActivityType,
  Contact,
  Institution,
  createActivity,
  fetchActivities,
  fetchContacts,
  fetchInstitutions,
} from "../api/api";

type ViewMode = "month" | "week" | "day";

const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTH_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
function startOfWeek(d: Date) {
  const r = new Date(d);
  const dow = (r.getDay() + 6) % 7; // Monday = 0
  r.setDate(r.getDate() - dow);
  r.setHours(0, 0, 0, 0);
  return r;
}
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function isSameDay(a: Date, b: Date) {
  return dateKey(a) === dateKey(b);
}

export default function CalendarPage() {
  const [view, setView] = useState<ViewMode>("month");
  const [anchor, setAnchor] = useState(new Date());
  const [activities, setActivities] = useState<Activity[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [quickAddDate, setQuickAddDate] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const rangeStart = useMemo(() => {
    if (view === "month") return startOfWeek(startOfMonth(anchor));
    if (view === "week") return startOfWeek(anchor);
    const d = new Date(anchor);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [view, anchor]);

  const rangeEnd = useMemo(() => {
    if (view === "month") return addDays(rangeStart, 42);
    if (view === "week") return addDays(rangeStart, 7);
    return addDays(rangeStart, 1);
  }, [view, rangeStart]);

  async function load() {
    try {
      const [acts, insts] = await Promise.all([
        fetchActivities({ from: rangeStart.toISOString(), to: rangeEnd.toISOString() }),
        fetchInstitutions(),
      ]);
      setActivities(acts);
      setInstitutions(insts);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeStart.getTime(), rangeEnd.getTime()]);

  const activitiesByDay = useMemo(() => {
    const map: Record<string, Activity[]> = {};
    for (const a of activities) {
      const k = dateKey(new Date(a.scheduledAt));
      (map[k] ??= []).push(a);
    }
    for (const k in map) map[k].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
    return map;
  }, [activities]);

  function goToday() {
    setAnchor(new Date());
  }
  function goPrev() {
    if (view === "month") setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
    else if (view === "week") setAnchor(addDays(anchor, -7));
    else setAnchor(addDays(anchor, -1));
  }
  function goNext() {
    if (view === "month") setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1));
    else if (view === "week") setAnchor(addDays(anchor, 7));
    else setAnchor(addDays(anchor, 1));
  }

  function openDay(d: Date) {
    setAnchor(d);
    setView("day");
  }

  const periodLabel =
    view === "month"
      ? `${MONTH_LABELS[anchor.getMonth()]} ${anchor.getFullYear()}`
      : view === "week"
      ? `Semaine du ${startOfWeek(anchor).toLocaleDateString("fr-FR")}`
      : anchor.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      <div className="calendar-toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button className="btn secondary" onClick={goPrev}>‹</button>
          <button className="btn secondary" onClick={goToday}>Aujourd'hui</button>
          <button className="btn secondary" onClick={goNext}>›</button>
          <strong style={{ marginLeft: 8, textTransform: "capitalize" }}>{periodLabel}</strong>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {(["month", "week", "day"] as ViewMode[]).map((v) => (
            <button
              key={v}
              className={`btn ${view === v ? "" : "secondary"}`}
              onClick={() => setView(v)}
            >
              {v === "month" ? "Mois" : v === "week" ? "Semaine" : "Jour"}
            </button>
          ))}
        </div>
      </div>

      {view === "month" && (
        <MonthGrid
          rangeStart={rangeStart}
          anchor={anchor}
          activitiesByDay={activitiesByDay}
          onDayClick={openDay}
          onAddClick={(d) => setQuickAddDate(d)}
        />
      )}
      {view === "week" && (
        <WeekView
          rangeStart={rangeStart}
          activitiesByDay={activitiesByDay}
          onAddClick={(d) => setQuickAddDate(d)}
        />
      )}
      {view === "day" && (
        <DayView
          day={anchor}
          activities={activitiesByDay[dateKey(anchor)] ?? []}
          onAddClick={() => setQuickAddDate(anchor)}
        />
      )}

      {quickAddDate && (
        <QuickAddModal
          date={quickAddDate}
          institutions={institutions}
          onClose={() => setQuickAddDate(null)}
          onSaved={() => {
            setQuickAddDate(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function MonthGrid({
  rangeStart,
  anchor,
  activitiesByDay,
  onDayClick,
  onAddClick,
}: {
  rangeStart: Date;
  anchor: Date;
  activitiesByDay: Record<string, Activity[]>;
  onDayClick: (d: Date) => void;
  onAddClick: (d: Date) => void;
}) {
  const days = Array.from({ length: 42 }, (_, i) => addDays(rangeStart, i));
  const today = new Date();

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div className="calendar-weekday-row">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="calendar-weekday-cell">{w}</div>
        ))}
      </div>
      <div className="calendar-month-grid">
        {days.map((d) => {
          const k = dateKey(d);
          const dayActivities = activitiesByDay[k] ?? [];
          const otherMonth = d.getMonth() !== anchor.getMonth();
          const isToday = isSameDay(d, today);
          return (
            <div key={k} className={`calendar-day-cell${otherMonth ? " other-month" : ""}${isToday ? " today" : ""}`}>
              <div className="calendar-day-header">
                <span className="calendar-day-number" onClick={() => onDayClick(d)}>{d.getDate()}</span>
                <button className="calendar-add-btn" title="Planifier" onClick={() => onAddClick(d)}>+</button>
              </div>
              <div className="calendar-day-events">
                {dayActivities.slice(0, 3).map((a) => (
                  <Link key={a.id} to={`/institutions/${a.institutionId}`} className="calendar-event">
                    <span className="calendar-event-time">
                      {new Date(a.scheduledAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                    </span>{" "}
                    {a.institution?.name ?? "—"}
                  </Link>
                ))}
                {dayActivities.length > 3 && (
                  <div className="muted calendar-more" onClick={() => onDayClick(d)}>
                    +{dayActivities.length - 3} de plus
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({
  rangeStart,
  activitiesByDay,
  onAddClick,
}: {
  rangeStart: Date;
  activitiesByDay: Record<string, Activity[]>;
  onAddClick: (d: Date) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(rangeStart, i));
  const today = new Date();

  return (
    <div className="calendar-week-grid">
      {days.map((d) => {
        const k = dateKey(d);
        const dayActivities = activitiesByDay[k] ?? [];
        const isToday = isSameDay(d, today);
        return (
          <div key={k} className={`card calendar-week-column${isToday ? " today" : ""}`}>
            <div className="calendar-week-column-header">
              <div>
                <div style={{ fontWeight: 600 }}>{WEEKDAY_LABELS[(d.getDay() + 6) % 7]}</div>
                <div className="muted">{d.toLocaleDateString("fr-FR")}</div>
              </div>
              <button className="calendar-add-btn" title="Planifier" onClick={() => onAddClick(d)}>+</button>
            </div>
            {dayActivities.length === 0 && <p className="muted" style={{ fontSize: 12.5 }}>Rien de prévu.</p>}
            {dayActivities.map((a) => (
              <Link key={a.id} to={`/institutions/${a.institutionId}`} className="calendar-event calendar-event-block">
                <div className="calendar-event-time">
                  {new Date(a.scheduledAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  {" · "}
                  {ACTIVITY_TYPE_LABELS[a.type]}
                </div>
                <div>{a.institution?.name ?? "—"}</div>
                <div className="muted" style={{ fontSize: 12 }}>{a.subject}</div>
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function DayView({ day, activities, onAddClick }: { day: Date; activities: Activity[]; onAddClick: () => void }) {
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <p className="muted">
          {activities.length} activité{activities.length > 1 ? "s" : ""} ce jour-là
        </p>
        <button className="btn secondary" onClick={onAddClick}>+ Planifier ce jour</button>
      </div>
      {activities.length === 0 && <p className="muted">Rien de prévu.</p>}
      {activities.map((a) => (
        <div key={a.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <strong>
              {new Date(a.scheduledAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              {" — "}
              {ACTIVITY_TYPE_LABELS[a.type]}
            </strong>
            <Link to={`/institutions/${a.institutionId}`} className="muted">
              {a.institution?.name ?? "—"} →
            </Link>
          </div>
          <div style={{ fontSize: 13 }}>{a.subject}</div>
          {a.contact && <div className="muted" style={{ fontSize: 12.5 }}>Avec {a.contact.name}</div>}
          {a.notes && <div className="muted" style={{ fontSize: 12.5 }}>{a.notes}</div>}
        </div>
      ))}
    </div>
  );
}

function QuickAddModal({
  date,
  institutions,
  onClose,
  onSaved,
}: {
  date: Date;
  institutions: Institution[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [institutionId, setInstitutionId] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactId, setContactId] = useState("");
  const [type, setType] = useState<ActivityType>("APPEL");
  const [subject, setSubject] = useState("");
  const [time, setTime] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!institutionId) {
      setContacts([]);
      setContactId("");
      return;
    }
    fetchContacts(institutionId).then(setContacts).catch(() => setContacts([]));
  }, [institutionId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!institutionId || !subject.trim()) {
      setError("Établissement et sujet sont obligatoires.");
      return;
    }
    const [h, m] = time.split(":").map(Number);
    const scheduledAt = new Date(date);
    scheduledAt.setHours(h, m, 0, 0);
    try {
      await createActivity({
        institutionId,
        type,
        subject,
        scheduledAt: scheduledAt.toISOString(),
        contactId: contactId || null,
        notes: notes || null,
      });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginBottom: 4 }}>Planifier une prospection</h3>
        <p className="muted" style={{ marginBottom: 16 }}>{date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</p>
        {error && <div className="login-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Établissement ciblé</label>
            <select value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} autoFocus>
              <option value="">— Choisir —</option>
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div className="form-field" style={{ flex: 1, minWidth: 140 }}>
              <label>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{ACTIVITY_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ width: 110 }}>
              <label>Heure</label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label>Sujet</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ex: Premier contact téléphonique" />
          </div>
          {contacts.length > 0 && (
            <div className="form-field">
              <label>Contact</label>
              <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
                <option value="">Aucun</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="form-field">
            <label>Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
            <button type="button" className="btn secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn">Planifier</button>
          </div>
        </form>
      </div>
    </div>
  );
}
