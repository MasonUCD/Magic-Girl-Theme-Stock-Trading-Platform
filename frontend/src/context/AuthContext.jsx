import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("sakura_user") || "null");
  } catch {
    return null;
  }
}

function storeSession(token, user) {
  localStorage.setItem("sakura_token", token);
  localStorage.setItem("sakura_user", JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem("sakura_token");
  localStorage.removeItem("sakura_user");
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("sakura_token"));
  const [user, setUser] = useState(readStoredUser);
  const [booting, setBooting] = useState(
    () => Boolean(localStorage.getItem("sakura_token"))
  );

  useEffect(() => {
    if (!token) {
      setBooting(false);
      return undefined;
    }

    let cancelled = false;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (!cancelled) {
          setUser(data.user);
          localStorage.setItem("sakura_user", JSON.stringify(data.user));
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password });
    storeSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    storeSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get("/auth/me");
    setUser(data.user);
    localStorage.setItem("sakura_user", JSON.stringify(data.user));
    return data.user;
  }, []);

  const patchBalance = useCallback((balance) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, balance };
      localStorage.setItem("sakura_user", JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        booting,
        login,
        register,
        logout,
        refreshUser,
        patchBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
