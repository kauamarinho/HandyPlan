import { lazy, Suspense, useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { deveAbrir } from './lib/abertura'
import { Carregando, Erro } from './components/ui/Estados'
import { useSessao, vigiarSessao } from './api/useAuth'
import { usarDadosDoUsuario } from './lib/armazenamentoUsuario'
import { useGuiasStore } from './stores/guiasStore'
import { mensagemDeErro } from './lib/erros'
import { aplicarAparencia, useAparenciaStore } from './lib/aparencia'

// A abertura (com o Handy em WebGL) só é baixada quando vai tocar.
const Abertura = lazy(() => import('./components/Abertura').then((m) => ({ default: m.Abertura })))

// Cada tela só baixa o próprio código: quem ainda não entrou não carrega o painel, e vice-versa.
const TelaLogin = lazy(() => import('./components/TelaLogin').then((m) => ({ default: m.TelaLogin })))
const AppLayout = lazy(() => import('./components/layout/AppLayout').then((m) => ({ default: m.AppLayout })))

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})
vigiarSessao(queryClient)

export default function App() {
  const tema = useGuiasStore((s) => s.tema)
  const [abrindo, setAbrindo] = useState(deveAbrir)
  const aparencia = useAparenciaStore()
  const { paleta, botaoPaleta, botaoEstilo } = aparencia
  const superficie = tema === 'escuro' ? aparencia.superficieEscura : aparencia.superficieClara
  useEffect(() => aplicarAparencia({ paleta, superficie, botaoPaleta, botaoEstilo }), [paleta, superficie, botaoPaleta, botaoEstilo])
  return (
    <QueryClientProvider client={queryClient}>
      <Portao />
      {abrindo && (
        <Suspense fallback={null}>
          <Abertura aoTerminar={() => setAbrindo(false)} />
        </Suspense>
      )}
      <Toaster position="top-center" theme={tema === 'escuro' ? 'dark' : 'light'} richColors closeButton />
    </QueryClientProvider>
  )
}

/** Sem sessão mostra o login; com sessão carrega os dados locais daquele usuário e abre o painel. */
function Portao() {
  const sessao = useSessao()
  const usuario = sessao.data
  const [pronto, setPronto] = useState<number | null>(null)

  useEffect(() => {
    let ativo = true
    const id = usuario?.id ?? null
    usarDadosDoUsuario(id, { adotarAntigos: usuario ? !usuario.visitante : false }).then(() => ativo && setPronto(id))
    return () => {
      ativo = false
    }
  }, [usuario])

  // Tema escuro também na tela de login (antes do login vale o tema do sistema)
  const tema = useGuiasStore((s) => s.tema)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
  }, [tema])

  if (sessao.isPending) return <Carregando texto="Abrindo o HandyPlan…" />
  if (sessao.isError)
    return (
      <div className="mx-auto max-w-md p-6">
        <Erro mensagem={mensagemDeErro(sessao.error)} onTentar={() => sessao.refetch()} />
      </div>
    )
  if (!usuario)
    return (
      <Suspense fallback={<Carregando texto="Abrindo o HandyPlan…" />}>
        <TelaLogin />
      </Suspense>
    )
  if (pronto !== usuario.id) return <Carregando texto="Carregando seu painel…" />
  return (
    <Suspense fallback={<Carregando texto="Carregando seu painel…" />}>
      <AppLayout />
    </Suspense>
  )
}
