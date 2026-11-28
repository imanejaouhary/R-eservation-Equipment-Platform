import axiosClient from '../../../api/axiosClient';

export const ROLES = ['USER', 'ADMIN', 'AGENCY'];

export const loginUser = async ({ email, username, password }) => {
  const response = await axiosClient.post('/api/users/login', {
    username: username || email,
    email,
    password,
  });
  return response.data;
};

export const registerUser = async ({ username, email, firstName, lastName, password, role }) => {
  const response = await axiosClient.post('/api/users', {
    username,
    email,
    firstName,
    lastName,
    password,
    role: role === 'AGENCY' ? 'AGENCY' : 'USER',
  });
  return response.data;
};

export const getAllUsers = async () => {
  const response = await axiosClient.get('/api/users');
  return response.data;
};

export const getUserById = async (id) => {
  const response = await axiosClient.get(`/api/users/${id}`);
  return response.data;
};

export const updateUser = async (id, data) => {
  const response = await axiosClient.put(`/api/users/${id}`, data);
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await axiosClient.delete(`/api/users/${id}`);
  return response.data;
};

export const updateRole = async (id, { role }) => {
  const response = await axiosClient.put(`/api/users/${id}/role`, { role });
  return response.data;
};