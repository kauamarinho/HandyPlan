import { lazy, Suspense, useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { deveAbrir } from './lib/abertura'
import { TONS, type Tom } from './components/ui/Alerta'
import { Carregando, Erro } from './components/ui/Estados'
import { useEntrarComoVisitante, useSessao, vigiarSessao } from './api/useAuth'
import { usarDadosDoUsuario } from './lib/armazenamentoUsuario'
import { gerirDadosDeExemplo } from './lib/dadosDeExemplo'
import { useGuiasStore } from './stores/guiasStore'
import { mensagemDeErro } from './lib/erros'
import { aplicarAparencia, corDoFundo, ehCorEscura, useAparenciaStore } from './lib/aparencia'

// A abertura (com o Handy em WebGL) só é baixada quando vai tocar.
const Abertura = lazy(() => import('./components/Abertura').then((m) => ({ default: m.Abertura })))

// O painel só baixa quando a sessão estiver pronta.
const AppLayout = lazy(() => import('./components/layout/AppLayout').then((m) => ({ default: m.AppLayout })))

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})
vigiarSessao(queryClient)

export default function App() {
  const tema = useGuiasStore((s) => s.tema)
  const [abrindo, setAbrindo] = useState(deveAbrir)
  const aparencia = useAparenciaStore()
  const { paleta, tom, botaoPaleta, botaoEstilo } = aparencia
  const superficie = tema === 'escuro' ? aparencia.superficieEscura : aparencia.superficieClara
  useEffect(() => aplicarAparencia({ paleta, tom, superficie, botaoPaleta, botaoEstilo }), [paleta, tom, superficie, botaoPaleta, botaoEstilo])
  // A barra lateral tem a cor de destaque (o fundo do Handy não interfere); sendo escura, as letras dela ficam brancas
  const corLateral = corDoFundo({ ...aparencia.handy, fundo: 'tema' }, paleta, tom)
  useEffect(() => {
    const raiz = document.documentElement
    raiz.style.setProperty('--shell-lateral', corLateral)
    raiz.dataset.lateral = ehCorEscura(corLateral) ? 'escura' : 'clara'
  }, [corLateral])
  return (
    <QueryClientProvider client={queryClient}>
      <Portao />
      {abrindo && (
        <Suspense fallback={null}>
          <Abertura aoTerminar={() => setAbrindo(false)} />
        </Suspense>
      )}
      {/* Avisos flutuantes: fundo sempre invertido (destaca de qualquer tela); o tom aparece só no ícone */}
      <Toaster
        position="top-center"
        toastOptions={{ unstyled: true, classNames: { toast: 'aviso', title: 'aviso-titulo', description: 'aviso-texto', icon: 'aviso-icone' } }}
        icons={{
          success: <IconeAviso tom="sucesso" />,
          info: <IconeAviso tom="info" />,
          warning: <IconeAviso tom="aviso" />,
          error: <IconeAviso tom="perigo" />,
        }}
      />
    </QueryClientProvider>
  )
}

function IconeAviso({ tom }: { tom: Tom }) {
  const t = TONS[tom]
  return (
    <span className={`flex size-[22px] items-center justify-center rounded-full text-[#ffffff] ${t.solido}`}>
      <t.Icone aria-hidden className="size-3.5" />
    </span>
  )
}

/**
 * Abre direto no produto: sem sessão, entra sozinho como o visitante deste navegador (sem tela de login).
 * O login é opcional, pelo ícone do usuário. Com sessão, carrega os dados locais daquele usuário e abre o painel.
 */
function Portao() {
  const sessao = useSessao()
  const usuario = sessao.data
  const visitante = useEntrarComoVisitante()
  const qc = useQueryClient()
  const [pronto, setPronto] = useState<number | null>(null)
  // Conta quantas vezes os dados de um usuário terminaram de carregar (inclusive ao virar conta, com o mesmo id)
  const [cargas, setCargas] = useState(0)

  useEffect(() => {
    if (sessao.isSuccess && usuario === null && visitante.isIdle) visitante.mutate()
  }, [sessao.isSuccess, usuario, visitante])

  useEffect(() => {
    let ativo = true
    const id = usuario?.id ?? null
    usarDadosDoUsuario(id, { adotarAntigos: usuario ? !usuario.visitante : false }).then(() => {
      if (!ativo) return
      setPronto(id)
      setCargas((n) => n + 1)
    })
    return () => {
      ativo = false
    }
  }, [usuario])

  // Dados de exemplo: visitante novo e vazio ganha; quem deixou de ser visitante perde (ver lib/dadosDeExemplo)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando os dados terminam de carregar
  useEffect(() => {
    if (cargas === 0 || !usuario) return
    void gerirDadosDeExemplo(usuario.visitante, () => qc.invalidateQueries({ queryKey: ['tarefas'] }))
  }, [cargas])

  // Volta a poder entrar como visitante se a sessão cair de novo (ex.: depois de "Sair")
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a sessão muda
  useEffect(() => {
    if (usuario) visitante.reset()
  }, [usuario])

  const tema = useGuiasStore((s) => s.tema)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
  }, [tema])

  const erro = sessao.error ?? visitante.error
  if (erro)
    return (
      <div className="mx-auto max-w-md p-6">
        <Erro
          mensagem={mensagemDeErro(erro)}
          onTentar={() => {
            visitante.reset()
            sessao.refetch()
          }}
        />
      </div>
    )
  if (!usuario || pronto !== usuario.id) return <Carregando texto="Abrindo o Handy…" />
  return (
    <Suspense fallback={<Carregando texto="Carregando seu painel…" />}>
      <AppLayout />
    </Suspense>
  )
}
