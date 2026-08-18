import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";
import Layout from "./Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PipelinePage from "./pages/PipelinePage";
import InstitutionDetailPage from "./pages/InstitutionDetailPage";
import PlanningPage from "./pages/PlanningPage";
import CalendarPage from "./pages/CalendarPage";
import LibraryPage from "./pages/LibraryPage";
import TeamPage from "./pages/TeamPage";
import ProfilePage from "./pages/ProfilePage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/institutions/:id" element={<InstitutionDetailPage />} />
            <Route path="/planning" element={<PlanningPage />} />
            <Route path="/calendrier" element={<CalendarPage />} />
            <Route path="/bibliotheque" element={<LibraryPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route element={<AdminRoute />}>
              <Route path="/equipe" element={<TeamPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
