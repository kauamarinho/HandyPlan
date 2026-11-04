import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Usuario } from '../types'

interface AuthState {
  token: string | null
  usuario: Usuario | null
  entrar: (token: string, usuario: Usuario) => void
  sair: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      usuario: null,
      entrar: (token, usuario) => set({ token, usuario }),
      sair: () => set({ token: null, usuario: null }),
    }),
    { name: 'handyplan-auth' },
  ),
)
