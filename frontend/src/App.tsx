import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AppLayout } from './components/layout/AppLayout'
import { Abertura, deveAbrir } from './components/Abertura'
import { CursorMao } from './components/CursorMao'
import { useGuiasStore } from './stores/guiasStore'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  const tema = useGuiasStore((s) => s.tema)
  const [abrindo, setAbrindo] = useState(deveAbrir)
  return (
    <QueryClientProvider client={queryClient}>
      <AppLayout />
      {abrindo && <Abertura aoTerminar={() => setAbrindo(false)} />}
      <CursorMao />
      <Toaster position="top-center" theme={tema === 'escuro' ? 'dark' : 'light'} richColors closeButton />
    </QueryClientProvider>
  )
}
