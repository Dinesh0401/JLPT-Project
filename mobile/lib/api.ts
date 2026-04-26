import axios from 'axios';
import { supabase } from './supabase';

const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_HTTP_URL ?? 'http://192.168.1.100:8000';

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  config.baseURL = BACKEND_URL;

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export default api;
