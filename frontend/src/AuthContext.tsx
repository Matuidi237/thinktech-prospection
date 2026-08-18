import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { CurrentUser, clearToken, fetchMe, getToken, login as apiLogin } from "./api/api";

type AuthContextValue = {
  isAuthenticated: boolean;
  user: CurrentUser | null;
  userLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: CurrentUser) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getToken()));
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [userLoading, setUserLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!isAuthenticated) {
      setUser(null);
      setUserLoading(false);
      return;
    }
    setUserLoading(true);
    fetchMe()
      .then(setUser)
      .catch(() => {
        clearToken();
        setIsAuthenticated(false);
      })
      .finally(() => setUserLoading(false));
  }, [isAuthenticated]);

  async function login(email: string, password: string) {
    const data = await apiLogin(email, password);
    setUser(data.user);
    setIsAuthenticated(true);
    setUserLoading(false);
  }

  function logout() {
    clearToken();
    setIsAuthenticated(false);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, userLoading, isAdmin: user?.role === "ADMIN", login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans un AuthProvider.");
  return ctx;
}
