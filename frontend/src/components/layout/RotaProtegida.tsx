import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'

export function RotaProtegida() {
  const token = useAuthStore((s) => s.token)
  const location = useLocation()
  if (!token) return <Navigate to="/login" replace state={{ de: location.pathname }} />
  return <Outlet />
}

/** Telas de login/registro: quem já está logado vai direto para /hoje. */
export function RotaPublica() {
  const token = useAuthStore((s) => s.token)
  if (token) return <Navigate to="/hoje" replace />
  return <Outlet />
}
