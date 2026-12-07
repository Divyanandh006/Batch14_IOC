import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
});

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong. Please try again.';
}

export const getDashboard = () => api.get('/dashboard').then(({ data }) => data);
export const getAccounts = (query = '') =>
  api.get('/accounts', { params: query ? { q: query } : {} }).then(({ data }) => data);
export const getAccount = (accountNumber) =>
  api.get(`/accounts/${encodeURIComponent(accountNumber)}`).then(({ data }) => data);
export const createAccount = (payload) => api.post('/accounts', payload).then(({ data }) => data);
export const deleteAccount = (accountNumber) =>
  api.delete(`/accounts/${encodeURIComponent(accountNumber)}`);
export const getTransactions = () => api.get('/transactions').then(({ data }) => data);
export const submitMoney = (type, payload) =>
  api.post(`/transactions/${type}`, payload).then(({ data }) => data);
