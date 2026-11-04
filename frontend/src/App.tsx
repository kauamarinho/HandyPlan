import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AppLayout } from './components/layout/AppLayout'
import Inicio from './pages/Inicio'
import Planejamento from './pages/Planejamento'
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
          <Route element={<AppLayout />}>
            <Route path="/inicio" element={<Inicio />} />
            <Route path="/planejamento" element={<Planejamento />} />
            <Route path="/locais" element={<Locais />} />
            <Route path="/agente" element={<Agente />} />
          </Route>
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" theme="system" richColors closeButton />
    </QueryClientProvider>
  )
}
