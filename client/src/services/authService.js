import { apiClient } from './api';

export async function registerAccount(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data.data;
}

export async function loginAccount(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/auth/me');
  return data.data.user;
}

export async function logoutAccount() {
  const { data } = await apiClient.post('/auth/logout');
  return data;
}

export async function updateUserProfile(payload) {
  const { data } = await apiClient.patch('/users/profile', payload);
  return data.data.user;
}

export async function deleteUserAccount(password) {
  const { data } = await apiClient.delete('/users/account', {
    data: { password },
  });
  return data;
}
