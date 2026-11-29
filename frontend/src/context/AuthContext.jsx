// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect, useContext } from "react";
import { loginUser, registerUser, getUserById } from "../api/userApi";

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
  };
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("currentUser");
      return storedUser ? extractUser(JSON.parse(storedUser)) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);

  useEffect(() => {
    if (!currentUser?.id) return;
    let cancelled = false;
    getUserById(currentUser.id)
      .then((res) => {
        if (cancelled) return;
        const fresh = extractUser(res?.data ?? res);
        if (fresh && fresh.id) {
          setCurrentUser(fresh);
          localStorage.setItem("currentUser", JSON.stringify(fresh));
        }
      })
      .catch(() => {
        // Keep cached session if refresh fails
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const login = (userData) => {
    const user = extractUser(userData);
    const receivedToken = userData?.token ?? userData?.data?.token ?? null;
    setCurrentUser(user);
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    }
    if (receivedToken) {
      setToken(receivedToken);
      localStorage.setItem("token", receivedToken);
    }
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

  const logout = () => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("currentUser");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("user");
  };

  const register = async (payload) => {
    const response = await registerUser(payload);
    login(response.data);
  };

  const refreshUser = async (id) => {
    const response = await getUserById(id);
    updateCurrentUser(response.data);
  };

  return (
    <AuthContext.Provider
      value={{ currentUser, token, login, logout, register, refreshUser, updateCurrentUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Helper hook
export const useAuth = () => useContext(AuthContext);
