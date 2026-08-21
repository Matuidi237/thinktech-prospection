import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import Avatar from "../components/Avatar";
import {
  ROLES,
  ROLE_LABELS,
  Role,
  UserAccount,
  createUser,
  deleteUser,
  fetchUsers,
  updateUser,
} from "../api/api";

function formatLastLogin(value: string | null) {
  if (!value) return "Jamais connecté";
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `Il y a ${diffH} h`;
  const diffDays = Math.round(diffH / 24);
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} j`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("COMMERCIAL");

  async function load() {
    try {
      setUsers(await fetchUsers());
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createUser({ name, email, password, role });
      setName("");
      setEmail("");
      setPassword("");
      setRole("COMMERCIAL");
      setShowForm(false);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleToggleActive(u: UserAccount) {
    setError(null);
    try {
      await updateUser(u.id, { active: !u.active });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleRoleChange(u: UserAccount, role: Role) {
    setError(null);
    try {
      await updateUser(u.id, { role });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleDelete(u: UserAccount) {
    setError(null);
    try {
      await deleteUser(u.id);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div>
      {error && <div className="login-error">{error}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <p className="muted">{users.length} membre{users.length > 1 ? "s" : ""} de l'équipe</p>
        <button className="btn" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Annuler" : "+ Nouveau commercial"}
        </button>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate} style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Nom complet</label>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Identifiant (email)</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Mot de passe provisoire</label>
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Rôle</label>
            <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <button className="btn" type="submit">Créer le compte</button>
        </form>
      )}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Identifiant</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Dernière connexion</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="avatar-name">
                      <Avatar name={u.name} id={u.id} />
                      {u.name}{u.id === currentUser?.id ? " (vous)" : ""}
                    </span>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.role} onChange={(e) => handleRoleChange(u, e.target.value as Role)} disabled={u.id === currentUser?.id}>
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className="badge">{u.active ? "Actif" : "Désactivé"}</span>
                  </td>
                  <td className="muted">{formatLastLogin(u.lastLoginAt)}</td>
                  <td style={{ display: "flex", gap: 6 }}>
                    <button className="btn secondary" onClick={() => handleToggleActive(u)} disabled={u.id === currentUser?.id}>
                      {u.active ? "Désactiver" : "Réactiver"}
                    </button>
                    <button className="btn danger" onClick={() => handleDelete(u)} disabled={u.id === currentUser?.id}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
