import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import {
  DIGITALIZATION_LEVELS,
  DIGITALIZATION_LEVEL_LABELS,
  DigitalizationLevel,
  Institution,
  PIPELINE_STAGES,
  PIPELINE_STAGE_LABELS,
  PipelineStage,
  UserDirectoryEntry,
  createInstitution,
  fetchInstitutions,
  fetchUserDirectory,
  updateInstitutionStage,
} from "../api/api";

export default function PipelinePage() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Douala");
  const [studentCountEstimate, setStudentCountEstimate] = useState("");
  const [digitalizationLevel, setDigitalizationLevel] = useState<DigitalizationLevel | "">("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [directory, setDirectory] = useState<UserDirectoryEntry[]>([]);
  const navigate = useNavigate();

  async function load() {
    setLoading(true);
    try {
      const data = await fetchInstitutions();
      setInstitutions(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    fetchUserDirectory().then(setDirectory).catch(() => setDirectory([]));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createInstitution({
        name,
        city,
        studentCountEstimate: studentCountEstimate ? parseInt(studentCountEstimate, 10) : null,
        digitalizationLevel: digitalizationLevel || null,
        ownerUserId: ownerUserId || null,
      });
      setName("");
      setCity("Douala");
      setStudentCountEstimate("");
      setDigitalizationLevel("");
      setOwnerUserId("");
      setShowForm(false);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleStageChange(id: string, stage: PipelineStage) {
    setInstitutions((prev) =>
      prev.map((i) => (i.id === id ? { ...i, pipelineStage: stage } : i))
    );
    try {
      await updateInstitutionStage(id, stage);
    } catch (err) {
      setError((err as Error).message);
      load();
    }
  }

  if (loading) return <p className="muted">Chargement...</p>;

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <p className="muted">
          {institutions.length} établissement{institutions.length > 1 ? "s" : ""} en prospection
        </p>
        <button className="btn" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Nouvel établissement"}
        </button>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate} style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="form-field" style={{ flex: 1, marginBottom: 0 }}>
            <label>Nom de l'établissement</label>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Ville</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Nb. étudiants (approx.)</label>
            <input
              type="number"
              min={0}
              value={studentCountEstimate}
              onChange={(e) => setStudentCountEstimate(e.target.value)}
            />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Niveau de digitalisation</label>
            <select
              value={digitalizationLevel}
              onChange={(e) => setDigitalizationLevel(e.target.value as DigitalizationLevel | "")}
            >
              <option value="">—</option>
              {DIGITALIZATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {DIGITALIZATION_LEVEL_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Commercial en charge</label>
            <select value={ownerUserId} onChange={(e) => setOwnerUserId(e.target.value)}>
              <option value="">— Non assigné —</option>
              {directory.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <button className="btn" type="submit">
            Créer
          </button>
        </form>
      )}

      <div className="kanban">
        {PIPELINE_STAGES.map((stage) => (
          <div className="kanban-column" key={stage}>
            <div className="kanban-column-header">
              <span>{PIPELINE_STAGE_LABELS[stage]}</span>
              <span className="badge">{institutions.filter((i) => i.pipelineStage === stage).length}</span>
            </div>
            <div className="kanban-column-body">
              {institutions
                .filter((i) => i.pipelineStage === stage)
                .map((inst) => (
                  <div className="kanban-card" key={inst.id}>
                    <div className="kanban-card-title" onClick={() => navigate(`/institutions/${inst.id}`)}>
                      {inst.name}
                    </div>
                    <div className="muted avatar-name" style={{ fontSize: 12, marginBottom: 8 }}>
                      {inst.city}
                      {inst.studentCountEstimate ? ` · ~${inst.studentCountEstimate} étudiants` : ""}
                      {inst.owner && (
                        <>
                          {" · "}
                          <Avatar name={inst.owner.name} id={inst.owner.id} size={16} />
                          {inst.owner.name}
                        </>
                      )}
                    </div>
                    <select
                      value={inst.pipelineStage}
                      onChange={(e) => handleStageChange(inst.id, e.target.value as PipelineStage)}
                    >
                      {PIPELINE_STAGES.map((s) => (
                        <option key={s} value={s}>
                          {PIPELINE_STAGE_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
