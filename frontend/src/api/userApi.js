// src/api/userApi.js
// Wrapper around the pre‑configured axiosClient for all user‑related endpoints.
// All paths are relative to the Vite proxy ("/api"), which forwards to the API‑Gateway.

import axiosClient from "./axiosClient";

// ── Auth (email‑verification via API Gateway /api/users/**) ──
export const authLogin = ({ username, password }) =>
  axiosClient.post("/users/login", { username, password });

export const loginUser = ({ username, password }) =>
  authLogin({ username, password });

export const verifyEmail = (token) =>
  axiosClient.get(`/users/verify-email?token=${encodeURIComponent(token)}`);

export const verifyEmailCode = ({ email, code }) =>
  axiosClient.post("/users/verify-code", { email, code });

export const resendVerification = (email) =>
  axiosClient.post("/users/resend-verification", { email });

// ── Admin Secret Gate & Login ──
export const verifyAdminAccessCode = (accessCode) =>
  axiosClient.post("/users/admin/verify-access-code", { accessCode });

export const adminLogin = ({ username, password, adminGateToken }) =>
  axiosClient.post("/users/admin/login", { username, password, adminGateToken });

export const verifyAdminSession = () =>
  axiosClient.get("/users/admin/session");

// ── User CRUD ──
export const registerUser = ({
  username,
  email,
  firstName,
  lastName,
  password,
  role,
  agencyProfile,
}) => {
  const payload = {
    username,
    email,
    firstName,
    lastName,
    password,
    role,
  };
  if (role === "AGENCY" && agencyProfile) {
    payload.agencyProfile = agencyProfile;
  }
  return axiosClient.post("/users/register", payload);
};

export const getCurrentUser = () => axiosClient.get("/users/me");

export const checkUsernameAvailability = (username, excludeUserId, config = {}) =>
  axiosClient.get("/users/check-username", {
    params: { username, ...(excludeUserId ? { excludeUserId } : {}) },
    ...config,
  });

export const getUserById = (id) => axiosClient.get(`/users/${id}`);

export const updateUser = (id, data) => axiosClient.put(`/users/${id}`, data);

export const deleteUser = (id) => axiosClient.delete(`/users/${id}`);

export const updateRole = (id, { role }) =>
  axiosClient.put(`/users/${id}/role`, { role });

export const getAllUsers = () => axiosClient.get("/users");

export const getPublicAgencies = (ids = []) =>
  axiosClient.get("/users/agencies/public", {
    params: ids.length > 0 ? { ids: ids.join(",") } : undefined,
  });

// ── Agency Enterprise Profile ──
export const getAgencyProfile = (userId) =>
  axiosClient.get(`/users/${userId}/agency-profile`);

export const updateAgencyProfile = (userId, data) =>
  axiosClient.put(`/users/${userId}/agency-profile`, data);

export const updateAgencyVerification = (userId, { status, notes }) =>
  axiosClient.put(`/users/${userId}/agency-profile/verification`, { status, notes });

// Export list of roles & statuses for UI components
export const ROLES = ["USER", "AGENCY"];
export const AGENCY_VERIFICATION_STATUSES = ["PENDING", "VERIFIED", "SUSPENDED"];