import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearStoredSession, getStoredToken, getStoredUser, setStoredSession } from "../services/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const hydrate = async () => {
      const [token, storedUser] = await Promise.all([getStoredToken(), getStoredUser()]);
      if (storedUser) setUser(storedUser);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        setUser(data.user);
        await setStoredSession({ token, user: data.user });
      } catch {
        clearStoredSession();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    hydrate();
  }, []);

  const login = async (employeeId, password) => {
    const { data } = await api.post("/auth/login", { employeeId, password });
    await setStoredSession(data);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await clearStoredSession();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      hasAnyRole: (...roles) => Boolean(user && roles.includes(user.role))
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
