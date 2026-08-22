import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { ROLE_LABELS } from "./api/api";
import Avatar from "./components/Avatar";
import NotificationBell from "./components/NotificationBell";

const PAGE_TITLES: Record<string, string> = {
  "/": "Tableau de bord",
  "/pipeline": "Pipeline de prospection",
  "/calendrier": "Calendrier de prospection",
  "/planning": "Planning des visites",
  "/bibliotheque": "Angles & Matériel",
  "/equipe": "Équipe & accès",
  "/profil": "Mon profil",
};

export default function Layout() {
  const { logout, user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const location = useLocation();
  const title =
    PAGE_TITLES[location.pathname] ??
    (location.pathname.startsWith("/institutions/") ? "Fiche établissement" : "");

  return (
    <div className="app-shell">
      <aside className={`sidebar${menuOpen ? " open" : ""}`}>
        <div className="sidebar-brand">
          <img src="/logo.svg" alt="ThinkTech Solutions" className="sidebar-logo" />
          <div>
            <div className="company">ThinkTech Solutions</div>
            <div className="product">Prospection IPES</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
            Tableau de bord
          </NavLink>
          <NavLink to="/pipeline" className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
            Pipeline
          </NavLink>
          <NavLink to="/calendrier" className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
            Calendrier
          </NavLink>
          <NavLink to="/planning" className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
            Planning
          </NavLink>
          <NavLink to="/bibliotheque" className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
            Angles & Matériel
          </NavLink>
          {isAdmin && (
            <NavLink to="/equipe" className={({ isActive }) => (isActive ? "active" : "")} onClick={() => setMenuOpen(false)}>
              Équipe & accès
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <Link to="/profil" className="sidebar-user" onClick={() => setMenuOpen(false)}>
              <Avatar name={user.name} id={user.id} size={32} />
              <div>
                <div className="sidebar-user-name">{user.name}</div>
                <div className="sidebar-user-role">{ROLE_LABELS[user.role]}</div>
              </div>
            </Link>
          )}
          <button onClick={handleLogout}>Se déconnecter</button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="content-area">
        <header className="topbar">
          <button className="menu-toggle" aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
            ☰
          </button>
          <img src="/logo.svg" alt="ThinkTech Solutions" className="topbar-logo" />
          <h1>{title}</h1>
          <div style={{ marginLeft: "auto" }}>
            <NotificationBell />
          </div>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
