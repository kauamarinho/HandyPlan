import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AppLayout } from './components/layout/AppLayout'
import { RotaProtegida, RotaPublica } from './components/layout/RotaProtegida'
import Login from './pages/Login'
import Registro from './pages/Registro'
import Hoje from './pages/Hoje'
import Agenda from './pages/Agenda'
import Tarefas from './pages/Tarefas'
import Locais from './pages/Locais'
import Agente from './pages/Agente'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<RotaPublica />}>
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
          </Route>
          <Route element={<RotaProtegida />}>
            <Route element={<AppLayout />}>
              <Route path="/hoje" element={<Hoje />} />
              <Route path="/agenda" element={<Agenda />} />
              <Route path="/tarefas" element={<Tarefas />} />
              <Route path="/locais" element={<Locais />} />
              <Route path="/agente" element={<Agente />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/hoje" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" theme="system" richColors closeButton />
    </QueryClientProvider>
  )
}
