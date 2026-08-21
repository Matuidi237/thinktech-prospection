import { FormEvent, useState } from "react";
import { useAuth } from "../AuthContext";
import Avatar from "../components/Avatar";
import { ROLE_LABELS, changeMyPassword, updateMyProfile } from "../api/api";

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [position, setPosition] = useState(user?.position ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  if (!user) return <p className="muted">Chargement...</p>;

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    try {
      const updated = await updateMyProfile({
        firstName: firstName || null,
        lastName: lastName || null,
        position: position || null,
        email,
        phone: phone || null,
      });
      setUser(updated);
      setProfileSaved(true);
    } catch (err) {
      setProfileError((err as Error).message);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordSaved(true);
    } catch (err) {
      setPasswordError((err as Error).message);
    }
  }

  return (
    <div>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
        <Avatar name={user.name} id={user.id} size={56} />
        <div>
          <h2 style={{ marginBottom: 2 }}>{user.name}</h2>
          <p className="muted">{ROLE_LABELS[user.role]}{user.position ? ` · ${user.position}` : ""}</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 14 }}>Informations personnelles</h3>
        {profileError && <div className="login-error">{profileError}</div>}
        {profileSaved && <p className="muted" style={{ color: "var(--color-success)" }}>Profil mis à jour.</p>}
        <form onSubmit={handleSaveProfile} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Prénom</label>
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Nom</label>
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Poste</label>
            <input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Ex: Chargé de prospection" />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Adresse électronique / identifiant</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Numéro de téléphone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ex: +237 6XX XX XX XX" />
          </div>
          <div style={{ flexBasis: "100%" }}>
            <button className="btn" type="submit">Enregistrer</button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 14 }}>Changer de mot de passe</h3>
        {passwordError && <div className="login-error">{passwordError}</div>}
        {passwordSaved && <p className="muted" style={{ color: "var(--color-success)" }}>Mot de passe mis à jour.</p>}
        <form onSubmit={handleChangePassword} style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Mot de passe actuel</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </div>
          <div className="form-field" style={{ marginBottom: 0, flex: "1 1 200px" }}>
            <label>Nouveau mot de passe</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <button className="btn" type="submit">Changer le mot de passe</button>
        </form>
      </div>
    </div>
  );
}
