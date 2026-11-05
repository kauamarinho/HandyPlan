import axios from 'axios'

/**
 * Cliente da API. O login é por sessão (cookie), então os cookies vão em toda requisição.
 * CSRF: o backend grava o cookie XSRF-TOKEN e o axios o devolve no cabeçalho X-XSRF-TOKEN
 * (withXSRFToken: também quando o front roda em outra porta, no Vite).
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080',
  timeout: 15000,
  withCredentials: true,
  withXSRFToken: true,
})
