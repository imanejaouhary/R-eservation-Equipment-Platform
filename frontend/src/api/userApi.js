// src/api/userApi.js
// Wrapper around the pre‑configured axiosClient for all user‑related endpoints.
// All paths are relative to the Vite proxy ("/api"), which forwards to the API‑Gateway.

import axiosClient from "./axiosClient";

export const loginUser = ({ username, password }) =>
  axiosClient.post("/users/login", { username, password });

export const registerUser = ({ username, email, firstName, lastName, password, role }) =>
  axiosClient.post("/users", { username, email, firstName, lastName, password, role });
  axiosClient.post("/users", { username, email, firstName, lastName, password });

export const getUserById = (id) => axiosClient.get(`/users/${id}`);

export const updateUser = (id, data) => axiosClient.put(`/users/${id}`, data);

export const deleteUser = (id) => axiosClient.delete(`/users/${id}`);

export const updateRole = (id, { role }) =>
  axiosClient.put(`/users/${id}/role`, { role });

export const getAllUsers = () => axiosClient.get("/users");

// Export list of roles for UI components
export const ROLES = ["USER", "AGENCY"];