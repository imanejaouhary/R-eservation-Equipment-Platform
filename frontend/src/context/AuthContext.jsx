// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect, useContext, useCallback } from "react";
import { loginUser, registerUser, getCurrentUser, getUserById } from "../api/userApi";

// Create the context
const AuthContext = createContext(null);

const extractUser = (payload) => {
  if (!payload) return null;
  const candidate = payload?.user ?? payload?.data?.user ?? payload?.data ?? payload;
  if (!candidate || typeof candidate !== "object") return null;
  return {
    id: candidate.id,
    username: candidate.username || "",
    email: candidate.email || "",
    firstName: candidate.firstName || "",
    lastName: candidate.lastName || "",
    role: candidate.role || "USER",
    agencyVerificationStatus: candidate.agencyVerificationStatus ?? null,
    emailVerified:
      candidate.emailVerified !== undefined
        ? Boolean(candidate.emailVerified)
        : candidate.verified !== undefined
          ? Boolean(candidate.verified)
          : undefined,
  };
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("currentUser");
      const parsed = storedUser ? extractUser(JSON.parse(storedUser)) : null;
      if (!storedToken || !parsed || parsed.emailVerified !== true) {
        localStorage.removeItem("token");
        localStorage.removeItem("agriloc_token");
        localStorage.removeItem("currentUser");
        localStorage.removeItem("user");
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const logout = useCallback(() => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("currentUser");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("agriloc_admin_gate");
  }, []);

  const syncCurrentUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await getCurrentUser();
      const fresh = extractUser(res?.data ?? res);
      if (fresh && fresh.id && fresh.emailVerified === true) {
        setCurrentUser(fresh);
        localStorage.setItem("currentUser", JSON.stringify(fresh));
      } else {
        logout();
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        logout();
      }
    }
  }, [token, logout]);

  useEffect(() => {
    if (!currentUser?.id || !token) return;
    syncCurrentUser();

    const handleFocus = () => {
      syncCurrentUser();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [currentUser?.id, token, syncCurrentUser]);

  const login = (userData) => {
    const user = extractUser(userData);
    const receivedToken = userData?.token ?? userData?.data?.token ?? null;
    if (!user || !receivedToken || user.emailVerified !== true) {
      logout();
      return;
    }
    setCurrentUser(user);
    localStorage.setItem("currentUser", JSON.stringify(user));
    setToken(receivedToken);
    localStorage.setItem("token", receivedToken);
  };

  const updateCurrentUser = (userData) => {
    const user = extractUser(userData);
    setCurrentUser(user);
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("currentUser");
    }
  };

  const register = async (payload) => {
    // Enregistrement sans connexion automatique – l'utilisateur doit vérifier son email
    await registerUser(payload);
    // Pas de login ici; le UI affichera un message de confirmation
  };

  const refreshUser = async (id) => {
    const response = id ? await getUserById(id) : await getCurrentUser();
    updateCurrentUser(response.data);
  };

  const isAuthenticated = Boolean(currentUser && token && currentUser.emailVerified === true);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        isAuthenticated,
        login,
        logout,
        register,
        refreshUser,
        syncCurrentUser,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Helper hook
export const useAuth = () => useContext(AuthContext);
