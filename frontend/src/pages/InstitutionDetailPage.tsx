import { FormEvent, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Avatar from "../components/Avatar";
import {
  ACADEMIC_LEVELS,
  ACADEMIC_LEVEL_LABELS,
  ACTIVITY_OUTCOME_LABELS,
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPES,
  ActivityOutcome,
  COST_CATEGORIES,
  COST_CATEGORY_LABELS,
  DIGITALIZATION_LEVELS,
  DIGITALIZATION_LEVEL_LABELS,
  DigitalizationLevel,
  InstitutionDetail,
  PERSONA_LABELS,
  PERSONAS,
  Persona,
  PIPELINE_STAGE_LABELS,
  PIPELINE_STAGES,
  PipelineStage,
  UserDirectoryEntry,
  completeActivity,
  createActivity,
  createAcquisitionCost,
  createContact,
  createMaterial,
  createSalesAngle,
  deleteAcquisitionCost,
  deleteContact,
  deleteMaterial,
  deleteSalesAngle,
  deleteTuitionFee,
  fetchInstitution,
  fetchSalesAngles,
  fetchMaterials,
  fetchUserDirectory,
  saveTuitionFee,
  updateContact,
  updateInstitution,
  updateInstitutionStage,
} from "../api/api";

export default function InstitutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [institution, setInstitution] = useState<InstitutionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [personaFilter, setPersonaFilter] = useState<Persona | "">("");
  const [templateAngles, setTemplateAngles] = useState<Awaited<ReturnType<typeof fetchSalesAngles>>>([]);
  const [templateMaterials, setTemplateMaterials] = useState<Awaited<ReturnType<typeof fetchMaterials>>>([]);

  async function load() {
    if (!id) return;
    try {
      const data = await fetchInstitution(id);
      setInstitution(data);
      const [angles, materials] = await Promise.all([
        fetchSalesAngles({ isTemplate: true }),
        fetchMaterials({ isTemplate: true }),
      ]);
      setTemplateAngles(angles);
      setTemplateMaterials(materials);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <div className="login-error">{error}</div>;
  if (!institution) return <p className="muted">Chargement...</p>;

  const totalCost = institution.acquisitionCosts.reduce((sum, c) => sum + c.amountXAF, 0);

  async function handleStageChange(stage: PipelineStage) {
    if (!id) return;
    await updateInstitutionStage(id, stage);
    load();
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/" className="muted">
          ← Retour au pipeline
        </Link>
      </div>

      <InfoSection institution={institution} reload={load} onStageChange={handleStageChange} />

      <ContactsSection institution={institution} reload={load} />
      <ActivitiesSection institution={institution} reload={load} />

      <div className="card">
        <h3>Frais de scolarité</h3>
        <TuitionFeesSection institution={institution} reload={load} />
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <h3>Angles d'attaque</h3>
          <select value={personaFilter} onChange={(e) => setPersonaFilter(e.target.value as Persona | "")}>
            <option value="">Toutes personas</option>
            {PERSONAS.map((p) => (
              <option key={p} value={p}>
                {PERSONA_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
        <SalesAnglesSection
          institution={institution}
          templateAngles={templateAngles}
          personaFilter={personaFilter}
          reload={load}
        />
      </div>

      <div className="card">
        <h3>Matériel nécessaire</h3>
        <MaterialsSection institution={institution} templateMaterials={templateMaterials} reload={load} />
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3>Coût d'acquisition</h3>
          <div className="stat-value">{totalCost.toLocaleString("fr-FR")} FCFA</div>
        </div>
        <CostsSection institution={institution} reload={load} />
      </div>
    </div>
  );
}

function InfoSection({
  institution,
  reload,
  onStageChange,
}: {
  institution: InstitutionDetail;
  reload: () => void;
  onStageChange: (stage: PipelineStage) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(institution.name);
  const [city, setCity] = useState(institution.city);
  const [address, setAddress] = useState(institution.address ?? "");
  const [website, setWebsite] = useState(institution.website ?? "");
  const [studentCountEstimate, setStudentCountEstimate] = useState(
    institution.studentCountEstimate != null ? String(institution.studentCountEstimate) : ""
  );
  const [digitalizationLevel, setDigitalizationLevel] = useState<DigitalizationLevel | "">(
    institution.digitalizationLevel ?? ""
  );
  const [notes, setNotes] = useState(institution.notes ?? "");
  const [ownerUserId, setOwnerUserId] = useState(institution.ownerUserId ?? "");
  const [directory, setDirectory] = useState<UserDirectoryEntry[]>([]);

  useEffect(() => {
    fetchUserDirectory().then(setDirectory).catch(() => setDirectory([]));
  }, []);

  function startEdit() {
    setName(institution.name);
    setCity(institution.city);
    setAddress(institution.address ?? "");
    setWebsite(institution.website ?? "");
    setStudentCountEstimate(institution.studentCountEstimate != null ? String(institution.studentCountEstimate) : "");
    setDigitalizationLevel(institution.digitalizationLevel ?? "");
    setNotes(institution.notes ?? "");
    setOwnerUserId(institution.ownerUserId ?? "");
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    await updateInstitution(institution.id, {
      name,
      city,
      address: address || null,
      website: website || null,
      studentCountEstimate: studentCountEstimate ? parseInt(studentCountEstimate, 10) : null,
      digitalizationLevel: digitalizationLevel || null,
      ownerUserId: ownerUserId || null,
      notes: notes || null,
    });
    setEditing(false);
    reload();
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        {editing ? (
          <form onSubmit={handleSave} style={{ display: "flex", gap: 10, flexWrap: "wrap", flex: 1, marginRight: 16 }}>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Nom</label>
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Ville</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Adresse</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Site web</label>
              <input value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Nb. étudiants (approx.)</label>
              <input type="number" min={0} value={studentCountEstimate} onChange={(e) => setStudentCountEstimate(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Niveau de digitalisation</label>
              <select value={digitalizationLevel} onChange={(e) => setDigitalizationLevel(e.target.value as DigitalizationLevel | "")}>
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
            <div className="form-field" style={{ marginBottom: 0, flexBasis: "100%" }}>
              <label>Notes</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" type="submit">
                Enregistrer
              </button>
              <button className="btn secondary" type="button" onClick={() => setEditing(false)}>
                Annuler
              </button>
            </div>
          </form>
        ) : (
          <div>
            <h2>{institution.name}</h2>
            <p className="muted">
              {institution.city}
              {institution.address ? ` · ${institution.address}` : ""}
              {institution.website ? ` · ${institution.website}` : ""}
            </p>
            {institution.studentCountEstimate && (
              <p className="muted">~{institution.studentCountEstimate} étudiants estimés</p>
            )}
            {institution.digitalizationLevel && (
              <p className="muted">
                Digitalisation : <span className="badge">{DIGITALIZATION_LEVEL_LABELS[institution.digitalizationLevel]}</span>
              </p>
            )}
            <p className="muted">Commercial en charge : {institution.owner?.name ?? "non assigné"}</p>
            {institution.notes && <p>{institution.notes}</p>}
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 8, marginBottom: 8 }}>
              {institution.createdByUser && (
                <span className="avatar-name muted" style={{ fontSize: 12 }}>
                  <Avatar name={institution.createdByUser.name} id={institution.createdByUser.id} size={20} />
                  Ajouté par {institution.createdByUser.name}
                </span>
              )}
              {institution.updatedByUser && institution.updatedByUser.id !== institution.createdByUser?.id && (
                <span className="avatar-name muted" style={{ fontSize: 12 }}>
                  <Avatar name={institution.updatedByUser.name} id={institution.updatedByUser.id} size={20} />
                  Modifié par {institution.updatedByUser.name}
                </span>
              )}
            </div>
            <button className="btn secondary" onClick={startEdit}>
              Modifier les infos
            </button>
          </div>
        )}
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label>Étape du pipeline</label>
          <select value={institution.pipelineStage} onChange={(e) => onStageChange(e.target.value as PipelineStage)}>
            {PIPELINE_STAGES.map((s) => (
              <option key={s} value={s}>
                {PIPELINE_STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function TuitionFeesSection({ institution, reload }: { institution: InstitutionDetail; reload: () => void }) {
  const feesByLevel = Object.fromEntries(institution.tuitionFees.map((f) => [f.level, f]));
  const [drafts, setDrafts] = useState<Record<string, string>>(
    Object.fromEntries(ACADEMIC_LEVELS.map((lvl) => [lvl, feesByLevel[lvl] ? String(feesByLevel[lvl].amountXAF) : ""]))
  );

  async function handleSave(level: (typeof ACADEMIC_LEVELS)[number]) {
    const value = drafts[level];
    if (!value) return;
    await saveTuitionFee({ institutionId: institution.id, level, amountXAF: parseInt(value, 10) });
    reload();
  }

  async function handleClear(level: (typeof ACADEMIC_LEVELS)[number]) {
    const fee = feesByLevel[level];
    if (!fee) return;
    await deleteTuitionFee(fee.id);
    setDrafts((d) => ({ ...d, [level]: "" }));
    reload();
  }

  return (
    <div>
      {ACADEMIC_LEVELS.map((level) => (
        <div key={level} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ width: 160 }}>{ACADEMIC_LEVEL_LABELS[level]}</span>
          <input
            type="number"
            min={0}
            placeholder="Montant en FCFA"
            value={drafts[level]}
            onChange={(e) => setDrafts((d) => ({ ...d, [level]: e.target.value }))}
            style={{ maxWidth: 180 }}
          />
          <button className="btn secondary" onClick={() => handleSave(level)}>
            Enregistrer
          </button>
          {feesByLevel[level] && (
            <button className="btn danger" onClick={() => handleClear(level)}>
              Effacer
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function ContactsSection({ institution, reload }: { institution: InstitutionDetail; reload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Persona>("DSI");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createContact({ institutionId: institution.id, name, role, jobTitle: jobTitle || null, email: email || null, phone: phone || null });
    setName("");
    setJobTitle("");
    setEmail("");
    setPhone("");
    setShowForm(false);
    reload();
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <h3>Contacts</h3>
        <button className="btn secondary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Ajouter un contact"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Nom</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Persona</label>
            <select value={role} onChange={(e) => setRole(e.target.value as Persona)}>
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {PERSONA_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Poste</label>
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Ex: Responsable informatique" />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Téléphone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Ajouter
          </button>
        </form>
      )}

      {PERSONAS.map((persona) => {
        const contacts = institution.contacts.filter((c) => c.role === persona);
        if (contacts.length === 0) return null;
        return (
          <div key={persona} style={{ marginBottom: 14 }}>
            <div className="badge" style={{ marginBottom: 6 }}>
              {PERSONA_LABELS[persona]}
            </div>
            {contacts.map((c) =>
              editingId === c.id ? (
                <ContactEditForm key={c.id} contact={c} onCancel={() => setEditingId(null)} onSaved={() => { setEditingId(null); reload(); }} />
              ) : (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
                  <div>
                    <strong>{c.name}</strong>
                    {c.jobTitle && <span className="muted"> — {c.jobTitle}</span>}
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {c.email ?? ""} {c.phone ? `· ${c.phone}` : ""}
                    </div>
                    {c.createdByUser && (
                      <span className="avatar-name muted" style={{ fontSize: 11.5, marginTop: 3 }}>
                        <Avatar name={c.createdByUser.name} id={c.createdByUser.id} size={16} />
                        Ajouté par {c.createdByUser.name}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <button className="btn secondary" onClick={() => setEditingId(c.id)}>
                      Modifier
                    </button>
                    <button
                      className="btn danger"
                      onClick={async () => {
                        await deleteContact(c.id);
                        reload();
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        );
      })}
      {institution.contacts.length === 0 && <p className="muted">Aucun contact enregistré.</p>}
    </div>
  );
}

function ContactEditForm({
  contact,
  onCancel,
  onSaved,
}: {
  contact: InstitutionDetail["contacts"][number];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(contact.name);
  const [role, setRole] = useState<Persona>(contact.role);
  const [jobTitle, setJobTitle] = useState(contact.jobTitle ?? "");
  const [email, setEmail] = useState(contact.email ?? "");
  const [phone, setPhone] = useState(contact.phone ?? "");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await updateContact(contact.id, { name, role, jobTitle: jobTitle || null, email: email || null, phone: phone || null });
    onSaved();
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "10px 0", borderBottom: "1px solid var(--color-border)" }}
    >
      <div className="form-field" style={{ marginBottom: 0 }}>
        <label>Nom</label>
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>
      <div className="form-field" style={{ marginBottom: 0 }}>
        <label>Persona</label>
        <select value={role} onChange={(e) => setRole(e.target.value as Persona)}>
          {PERSONAS.map((p) => (
            <option key={p} value={p}>
              {PERSONA_LABELS[p]}
            </option>
          ))}
        </select>
      </div>
      <div className="form-field" style={{ marginBottom: 0 }}>
        <label>Poste</label>
        <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Ex: Responsable informatique" />
      </div>
      <div className="form-field" style={{ marginBottom: 0 }}>
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="form-field" style={{ marginBottom: 0 }}>
        <label>Téléphone</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
        <button className="btn" type="submit">Enregistrer</button>
        <button className="btn secondary" type="button" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  );
}

function ActivitiesSection({ institution, reload }: { institution: InstitutionDetail; reload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<(typeof ACTIVITY_TYPES)[number]>("APPEL");
  const [subject, setSubject] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [contactId, setContactId] = useState("");
  const [assignedToUserId, setAssignedToUserId] = useState("");
  const [notes, setNotes] = useState("");
  const [directory, setDirectory] = useState<UserDirectoryEntry[]>([]);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ActivityOutcome>("POSITIF");

  useEffect(() => {
    fetchUserDirectory().then(setDirectory).catch(() => setDirectory([]));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !scheduledAt) return;
    await createActivity({
      institutionId: institution.id,
      type,
      subject,
      scheduledAt: new Date(scheduledAt).toISOString(),
      contactId: contactId || null,
      assignedToUserId: assignedToUserId || null,
      notes: notes || null,
    });
    setSubject("");
    setScheduledAt("");
    setContactId("");
    setAssignedToUserId("");
    setNotes("");
    setShowForm(false);
    reload();
  }

  async function handleComplete(id: string) {
    await completeActivity(id, { outcome });
    setCompletingId(null);
    reload();
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <h3>Activités & Historique</h3>
        <button className="btn secondary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Planifier une activité"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACTIVITY_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: 1 }}>
            <label>Sujet</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Date prévue</label>
            <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Contact</label>
            <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">Aucun</option>
              {institution.contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Assigné à</label>
            <select value={assignedToUserId} onChange={(e) => setAssignedToUserId(e.target.value)}>
              <option value="">Moi-même</option>
              {directory.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0, flexBasis: "100%" }}>
            <label>Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Planifier
          </button>
        </form>
      )}

      {institution.activities.length === 0 && <p className="muted">Aucune activité enregistrée.</p>}
      {institution.activities.map((a) => {
        const overdue = !a.completedAt && new Date(a.scheduledAt) < new Date();
        return (
          <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <strong>
                {ACTIVITY_TYPE_LABELS[a.type]} — {a.subject}
              </strong>
              <span className="muted">{new Date(a.scheduledAt).toLocaleString("fr-FR")}</span>
            </div>
            <div className="muted avatar-name" style={{ fontSize: 12.5 }}>
              {a.contact && <>Avec {a.contact.name} ({PERSONA_LABELS[a.contact.role]}) · </>}
              Assigné à
              {a.assignedToUser ? (
                <>
                  <Avatar name={a.assignedToUser.name} id={a.assignedToUser.id} size={16} />
                  {a.assignedToUser.name}
                </>
              ) : (
                " —"
              )}
              {a.createdByUser && <> · Créé par {a.createdByUser.name}</>}
            </div>
            {a.notes && <div style={{ fontSize: 13 }}>{a.notes}</div>}

            <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {a.completedAt ? (
                <span className="badge">
                  Fait{a.outcome ? ` · ${ACTIVITY_OUTCOME_LABELS[a.outcome]}` : ""}
                </span>
              ) : (
                <>
                  {overdue && <span className="badge" style={{ background: "var(--color-danger)", color: "#fff" }}>En retard</span>}
                  {completingId === a.id ? (
                    <>
                      <select value={outcome} onChange={(e) => setOutcome(e.target.value as ActivityOutcome)}>
                        {ACTIVITY_OUTCOMES.map((o) => (
                          <option key={o} value={o}>{ACTIVITY_OUTCOME_LABELS[o]}</option>
                        ))}
                      </select>
                      <button className="btn" onClick={() => handleComplete(a.id)}>Valider</button>
                      <button className="btn secondary" onClick={() => setCompletingId(null)}>Annuler</button>
                    </>
                  ) : (
                    <button className="btn secondary" onClick={() => setCompletingId(a.id)}>
                      Marquer comme fait
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SalesAnglesSection({
  institution,
  templateAngles,
  personaFilter,
  reload,
}: {
  institution: InstitutionDetail;
  templateAngles: Awaited<ReturnType<typeof fetchSalesAngles>>;
  personaFilter: Persona | "";
  reload: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [persona, setPersona] = useState<Persona>("DSI");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const custom = institution.salesAngles.filter((a) => !personaFilter || a.persona === personaFilter);
  const templates = templateAngles.filter((a) => !personaFilter || a.persona === personaFilter);

  async function handleAddCustom(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await createSalesAngle({ institutionId: institution.id, persona, title, description: description || null, isTemplate: false });
    setTitle("");
    setDescription("");
    setShowForm(false);
    reload();
  }

  async function handleUseTemplate(angleId: string) {
    const angle = templateAngles.find((a) => a.id === angleId);
    if (!angle) return;
    await createSalesAngle({
      institutionId: institution.id,
      persona: angle.persona,
      title: angle.title,
      description: angle.description,
      isTemplate: false,
    });
    reload();
  }

  return (
    <div>
      <h4 style={{ fontSize: 13, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
        Utilisés pour cet établissement
      </h4>
      {custom.length === 0 && <p className="muted">Aucun angle sélectionné.</p>}
      {custom.map((a) => (
        <div key={a.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <div className="badge">{PERSONA_LABELS[a.persona]}</div>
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
            Retirer
          </button>
        </div>
      ))}

      <h4 style={{ fontSize: 13, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.03em", marginTop: 16 }}>
        Modèles disponibles
      </h4>
      {templates.map((a) => (
        <div key={a.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <div className="badge">{PERSONA_LABELS[a.persona]}</div>
            <strong style={{ display: "block", marginTop: 4 }}>{a.title}</strong>
            {a.description && <div className="muted" style={{ fontSize: 12.5 }}>{a.description}</div>}
          </div>
          <button className="btn secondary" onClick={() => handleUseTemplate(a.id)}>
            Utiliser
          </button>
        </div>
      ))}

      <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setShowForm((s) => !s)}>
        {showForm ? "Annuler" : "+ Ajouter un angle personnalisé"}
      </button>

      {showForm && (
        <form onSubmit={handleAddCustom} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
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
          <div className="form-field" style={{ marginBottom: 0, flex: 1 }}>
            <label>Titre</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flexBasis: "100%" }}>
            <label>Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Ajouter
          </button>
        </form>
      )}
    </div>
  );
}

function MaterialsSection({
  institution,
  templateMaterials,
  reload,
}: {
  institution: InstitutionDetail;
  templateMaterials: Awaited<ReturnType<typeof fetchMaterials>>;
  reload: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createMaterial({ institutionId: institution.id, name, isTemplate: false });
    setName("");
    setShowForm(false);
    reload();
  }

  async function handleUseTemplate(itemId: string) {
    const item = templateMaterials.find((m) => m.id === itemId);
    if (!item) return;
    await createMaterial({
      institutionId: institution.id,
      persona: item.persona,
      name: item.name,
      description: item.description,
      isTemplate: false,
    });
    reload();
  }

  return (
    <div>
      {institution.materialItems.length === 0 && <p className="muted">Aucun matériel sélectionné.</p>}
      {institution.materialItems.map((m) => (
        <label key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <input type="checkbox" defaultChecked readOnly />
          <span style={{ flex: 1 }}>
            {m.name}
            {m.persona && <span className="badge" style={{ marginLeft: 8 }}>{PERSONA_LABELS[m.persona]}</span>}
          </span>
          <button
            className="btn danger"
            onClick={async () => {
              await deleteMaterial(m.id);
              reload();
            }}
          >
            Retirer
          </button>
        </label>
      ))}

      <h4 style={{ fontSize: 13, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.03em", marginTop: 16 }}>
        Modèles disponibles
      </h4>
      {templateMaterials.map((m) => (
        <div key={m.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <span>
            {m.name}
            {m.persona && <span className="badge" style={{ marginLeft: 8 }}>{PERSONA_LABELS[m.persona]}</span>}
          </span>
          <button className="btn secondary" onClick={() => handleUseTemplate(m.id)}>
            Utiliser
          </button>
        </div>
      ))}

      <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setShowForm((s) => !s)}>
        {showForm ? "Annuler" : "+ Ajouter un matériel personnalisé"}
      </button>
      {showForm && (
        <form onSubmit={handleAdd} style={{ display: "flex", gap: 10, marginTop: 12 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du matériel" />
          <button className="btn" type="submit">
            Ajouter
          </button>
        </form>
      )}
    </div>
  );
}

function CostsSection({ institution, reload }: { institution: InstitutionDetail; reload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<(typeof COST_CATEGORIES)[number]>("DEPLACEMENT");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [incurredAt, setIncurredAt] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amount || !incurredAt) return;
    await createAcquisitionCost({
      institutionId: institution.id,
      category,
      description: description || null,
      amountXAF: parseInt(amount, 10),
      incurredAt: new Date(incurredAt).toISOString(),
    });
    setDescription("");
    setAmount("");
    setIncurredAt("");
    setShowForm(false);
    reload();
  }

  return (
    <div>
      {institution.acquisitionCosts.length === 0 && <p className="muted">Aucun coût enregistré.</p>}
      {institution.acquisitionCosts.map((c) => (
        <div key={c.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <span className="badge">{COST_CATEGORY_LABELS[c.category]}</span>
            <strong style={{ marginLeft: 8 }}>{c.amountXAF.toLocaleString("fr-FR")} FCFA</strong>
            {c.description && <div className="muted" style={{ fontSize: 12.5 }}>{c.description}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="muted">{new Date(c.incurredAt).toLocaleDateString("fr-FR")}</span>
            <button
              className="btn danger"
              onClick={async () => {
                await deleteAcquisitionCost(c.id);
                reload();
              }}
            >
              Supprimer
            </button>
          </div>
        </div>
      ))}

      <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setShowForm((s) => !s)}>
        {showForm ? "Annuler" : "+ Ajouter un coût"}
      </button>
      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Catégorie</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
              {COST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {COST_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Montant (FCFA)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Date</label>
            <input type="date" value={incurredAt} onChange={(e) => setIncurredAt(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: 1 }}>
            <label>Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button className="btn" type="submit">
            Ajouter
          </button>
        </form>
      )}
    </div>
  );
}
