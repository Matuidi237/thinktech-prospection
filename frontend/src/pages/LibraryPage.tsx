import { FormEvent, useEffect, useState } from "react";
import {
  MaterialItem,
  PERSONA_LABELS,
  PERSONAS,
  Persona,
  SalesAngle,
  createMaterial,
  createSalesAngle,
  deleteMaterial,
  deleteSalesAngle,
  fetchMaterials,
  fetchSalesAngles,
} from "../api/api";

export default function LibraryPage() {
  const [angles, setAngles] = useState<SalesAngle[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [personaFilter, setPersonaFilter] = useState<Persona | "">("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [a, m] = await Promise.all([
        fetchSalesAngles({ isTemplate: true }),
        fetchMaterials({ isTemplate: true }),
      ]);
      setAngles(a);
      setMaterials(m);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filteredAngles = angles.filter((a) => !personaFilter || a.persona === personaFilter);
  const filteredMaterials = materials.filter((m) => !personaFilter || m.persona === personaFilter);

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      <div className="filters">
        <select value={personaFilter} onChange={(e) => setPersonaFilter(e.target.value as Persona | "")}>
          <option value="">Toutes les personas</option>
          {PERSONAS.map((p) => (
            <option key={p} value={p}>
              {PERSONA_LABELS[p]}
            </option>
          ))}
        </select>
      </div>

      <div className="dashboard-grid">
        <AnglesLibrary angles={filteredAngles} reload={load} />
        <MaterialsLibrary materials={filteredMaterials} reload={load} />
      </div>
    </div>
  );
}

function AnglesLibrary({ angles, reload }: { angles: SalesAngle[]; reload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [persona, setPersona] = useState<Persona>("DSI");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await createSalesAngle({ persona, title, description: description || null, isTemplate: true, institutionId: null });
    setTitle("");
    setDescription("");
    setShowForm(false);
    reload();
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3>Angles d'attaque (modèles)</h3>
        <button className="btn secondary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Ajouter"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Persona</label>
            <select value={persona} onChange={(e) => setPersona(e.target.value as Persona)}>
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {PERSONA_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Titre</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Créer le modèle
          </button>
        </form>
      )}

      {angles.length === 0 && <p className="muted">Aucun modèle.</p>}
      {angles.map((a) => (
        <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              <span className="badge">{PERSONA_LABELS[a.persona]}</span>
              <strong style={{ display: "block", marginTop: 4 }}>{a.title}</strong>
              {a.description && <div className="muted" style={{ fontSize: 12.5 }}>{a.description}</div>}
            </div>
            <button
              className="btn danger"
              onClick={async () => {
                await deleteSalesAngle(a.id);
                reload();
              }}
            >
              Supprimer
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function MaterialsLibrary({ materials, reload }: { materials: MaterialItem[]; reload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [persona, setPersona] = useState<Persona | "">("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createMaterial({
      persona: persona || null,
      name,
      description: description || null,
      isTemplate: true,
      institutionId: null,
    });
    setName("");
    setDescription("");
    setShowForm(false);
    reload();
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3>Matériel nécessaire (modèles)</h3>
        <button className="btn secondary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Ajouter"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Persona (optionnel)</label>
            <select value={persona} onChange={(e) => setPersona(e.target.value as Persona | "")}>
              <option value="">Générique</option>
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {PERSONA_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Nom</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Créer le modèle
          </button>
        </form>
      )}

      {materials.length === 0 && <p className="muted">Aucun modèle.</p>}
      {materials.map((m) => (
        <div key={m.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              {m.persona && <span className="badge">{PERSONA_LABELS[m.persona]}</span>}
              <strong style={{ display: "block", marginTop: 4 }}>{m.name}</strong>
              {m.description && <div className="muted" style={{ fontSize: 12.5 }}>{m.description}</div>}
            </div>
            <button
              className="btn danger"
              onClick={async () => {
                await deleteMaterial(m.id);
                reload();
              }}
            >
              Supprimer
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
