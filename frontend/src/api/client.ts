import axios from 'axios'

/** Cliente da API (aberta, sem autenticação). */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080',
  timeout: 15000,
})
