import { ArrowRight, Moon, PanelLeft, PanelTop, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { CARTAO, Pagina, Secao } from './Base'
import { Botoes, CoresWidgets, Destaque, Fundo } from '../layout/SeletorPaleta'
import { Segmentado } from '../ui/Segmentado'
import { CONJUNTOS_CORES, coresDoConjunto, PALETAS, SUPERFICIES, useAparenciaStore, type ConjuntoCoresId, type PaletaId, type SuperficieId } from '../../lib/aparencia'
import { CORES } from '../../lib/cores'
import { irPara } from '../../lib/rota'
import { useGuiasStore } from '../../stores/guiasStore'

const TONS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const

/** Amostra de cor: clicar copia o valor. */
function Amostra({ cor, rotulo, valor, alta = false }: { cor: string; rotulo: string; valor?: string; alta?: boolean }) {
  const texto = valor ?? cor
  return (
    <button
      type="button"
      title={`Copiar ${texto}`}
      onClick={() => navigator.clipboard?.writeText(texto).then(() => toast.success(`${texto} copiado`), () => undefined)}
      className="group min-w-0 text-left"
    >
      <span className={`block rounded-xl border border-slate-900/10 transition-transform group-hover:-translate-y-0.5 ${alta ? 'h-16' : 'h-12'}`} style={{ background: cor }} />
      <span className="mt-1.5 block truncate text-xs font-medium text-slate-900">{rotulo}</span>
      <span className="block truncate font-mono text-[11px] text-slate-500">{texto}</span>
    </button>
  )
}

// ---------- Cores ----------

export function PaginaCores() {
  const { paleta, coresWidgets } = useAparenciaStore()
  const paletas = Object.keys(PALETAS) as PaletaId[]
  const conjuntos = Object.keys(CONJUNTOS_CORES) as ConjuntoCoresId[]
  const superficies = Object.keys(SUPERFICIES) as SuperficieId[]
  return (
    <Pagina
      largura="larga"
      sobre="Fundamentos"
      titulo="Cores"
      resumo="Todas as cores do Handy num lugar: as paletas de destaque, os tons neutros, os fundos e as cores usadas dentro dos componentes. Clique numa amostra para copiar o valor."
      numeros={[
        { valor: paletas.length, rotulo: 'paletas de destaque' },
        { valor: paletas.length * TONS.length, rotulo: 'tons' },
        { valor: superficies.length, rotulo: 'fundos' },
        { valor: conjuntos.length, rotulo: 'conjuntos' },
      ]}
      acoes={
        <button type="button" className="btn-primary h-11" onClick={() => irPara('aparencia')}>
          Escolher as minhas cores <ArrowRight aria-hidden className="size-4" />
        </button>
      }
      secoes={[
        { id: 'destaque', rotulo: 'Destaque' },
        { id: 'neutros', rotulo: 'Neutros' },
        { id: 'fundos', rotulo: 'Fundos' },
        { id: 'componentes', rotulo: 'Componentes' },
      ]}
    >
      <Secao id="destaque" titulo="Destaque" resumo="A cor da marca: botões, realces, o dia de hoje e o fundo do Handy. Cada paleta tem dez tons, do mais claro (50) ao mais escuro (900).">
        <div className="space-y-3">
          {paletas.map((id) => (
            <div key={id} className={`p-5 ${CARTAO}`}>
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[0.9375rem] font-semibold text-slate-900">{PALETAS[id].nome}</span>
                <span className="text-[13px] text-slate-500">{PALETAS[id].descricao}</span>
                {id === paleta && <span className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Em uso</span>}
              </p>
              <div className="mt-4 grid grid-cols-5 gap-2.5 md:grid-cols-10">
                {TONS.map((t) => (
                  <Amostra key={t} cor={PALETAS[id].escala[t]} rotulo={String(t)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <Secao id="neutros" titulo="Neutros" resumo="Textos, bordas e superfícies. Mudam sozinhos com o tema: o que é claro no modo claro vira escuro no modo escuro, e as telas não precisam saber disso.">
        <div className={`grid grid-cols-5 gap-2.5 p-5 md:grid-cols-10 ${CARTAO}`}>
          {TONS.map((t) => (
            <Amostra key={t} cor={`var(--color-slate-${t})`} rotulo={String(t)} valor={`slate-${t}`} />
          ))}
        </div>
      </Secao>

      <Secao id="fundos" titulo="Fundos" resumo="Cada fundo são três cores: a página, os componentes e as bordas. Há um conjunto para o modo claro e outro para o escuro.">
        <div className="grid gap-3 md:grid-cols-2">
          {superficies.map((id) => {
            const s = SUPERFICIES[id]
            return (
              <div key={id} className={`p-5 ${CARTAO}`}>
                <p className="flex items-baseline gap-3">
                  <span className="text-[0.9375rem] font-semibold text-slate-900">{s.nome}</span>
                  <span className="text-[13px] text-slate-500">Modo {s.modo}</span>
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <Amostra alta cor={s.pagina} rotulo="Página" valor={s.pagina.startsWith('#') ? s.pagina : 'segue o destaque'} />
                  <Amostra alta cor={s.card} rotulo="Componente" valor={s.card.startsWith('#') ? s.card : 'segue o destaque'} />
                  <Amostra alta cor={s.borda} rotulo="Borda" valor={s.borda.startsWith('#') ? s.borda : 'segue o destaque'} />
                </div>
              </div>
            )
          })}
        </div>
      </Secao>

      <Secao id="componentes" titulo="Componentes" resumo="As cores das tarefas, dos eventos e dos gráficos. Cada tarefa guarda uma posição; trocar o conjunto recolore tudo sem perder as suas escolhas.">
        <div className="space-y-3">
          {conjuntos.map((id) => (
            <div key={id} className={`p-5 ${CARTAO}`}>
              <p className="flex items-baseline gap-3">
                <span className="text-[0.9375rem] font-semibold text-slate-900">{CONJUNTOS_CORES[id].nome}</span>
                {id === coresWidgets && <span className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Em uso</span>}
              </p>
              <div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-7 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
                {coresDoConjunto(id, paleta).map((hex, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa, a posição é a identidade da cor
                  <Amostra key={i} cor={hex} rotulo={CORES[i]?.nome ?? String(i + 1)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Secao>
    </Pagina>
  )
}

// ---------- Aparência ----------

function Painel({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className={`grid gap-x-10 gap-y-4 p-6 md:grid-cols-[220px_minmax(0,1fr)] ${CARTAO}`}>
      <div>
        <h3 className="text-[0.9375rem] font-semibold text-slate-900">{titulo}</h3>
        <p className="mt-1 text-sm leading-[1.375rem] text-slate-600">{texto}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function PaginaAparencia() {
  const tema = useGuiasStore((s) => s.tema)
  const { navegacao, idioma, alertas } = useAparenciaStore()
  return (
    <Pagina
      largura="larga"
      sobre="Fundamentos"
      titulo="Aparência"
      resumo="Deixe o Handy com a sua cara. Tudo o que você escolher aqui vale na hora, no site inteiro, e fica salvo neste aparelho."
      numeros={[
        { valor: Object.keys(PALETAS).length, rotulo: 'paletas' },
        { valor: Object.keys(SUPERFICIES).length, rotulo: 'fundos' },
        { valor: Object.keys(CONJUNTOS_CORES).length, rotulo: 'conjuntos' },
      ]}
      acoes={
        <button type="button" className="btn-secondary h-11 bg-transparent" onClick={() => irPara('cores')}>
          Ver todas as cores <ArrowRight aria-hidden className="size-4" />
        </button>
      }
      secoes={[
        { id: 'geral', rotulo: 'Geral' },
        { id: 'destaque', rotulo: 'Destaque' },
        { id: 'botoes', rotulo: 'Botões' },
        { id: 'fundo', rotulo: 'Fundo' },
        { id: 'componentes', rotulo: 'Componentes' },
      ]}
    >
      <Secao id="geral" titulo="Geral">
        <div className="space-y-3">
          <Painel titulo="Tema" texto="Claro para o dia, escuro para a noite. Cada tema lembra o próprio fundo.">
            <Segmentado
              rotulo="Tema"
              tamanho="m"
              valor={tema}
              onChange={(v) => v !== tema && useGuiasStore.getState().alternarTema()}
              opcoes={[
                { valor: 'claro', rotulo: 'Claro' },
                { valor: 'escuro', rotulo: 'Escuro' },
              ]}
              className="w-fit"
            />
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              {tema === 'escuro' ? <Moon aria-hidden className="size-3.5" /> : <Sun aria-hidden className="size-3.5" />}
              O botão de sol e lua, no topo, faz a mesma troca.
            </p>
          </Painel>
          <Painel titulo="Estrutura" texto="Onde fica a navegação: numa barra lateral ou numa barra no topo. No celular ela vira um menu.">
            <Segmentado
              rotulo="Estrutura"
              tamanho="m"
              valor={navegacao}
              onChange={(v) => useAparenciaStore.getState().definirNavegacao(v)}
              opcoes={[
                { valor: 'lateral', rotulo: 'Barra lateral' },
                { valor: 'topo', rotulo: 'Barra no topo' },
              ]}
              className="w-fit"
            />
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              {navegacao === 'lateral' ? <PanelLeft aria-hidden className="size-3.5" /> : <PanelTop aria-hidden className="size-3.5" />}
              A barra lateral também recolhe, pela seta na borda dela.
            </p>
          </Painel>
          <Painel titulo="Alertas do dia" texto="Avisos no topo do painel sobre as tarefas de hoje: azul para o que ainda vem, amarelo quando está chegando a hora, vermelho quando passou.">
            <Segmentado
              rotulo="Alertas do dia"
              tamanho="m"
              valor={alertas ? 'sim' : 'nao'}
              onChange={(v) => useAparenciaStore.getState().definirAlertas(v === 'sim')}
              opcoes={[
                { valor: 'sim', rotulo: 'Ligados' },
                { valor: 'nao', rotulo: 'Desligados' },
              ]}
              className="w-fit"
            />
          </Painel>
          <Painel titulo="Idioma" texto="O idioma da navegação e das páginas. O conteúdo dos componentes segue em português.">
            <Segmentado
              rotulo="Idioma"
              tamanho="m"
              valor={idioma}
              onChange={(v) => useAparenciaStore.getState().definirIdioma(v)}
              opcoes={[
                { valor: 'pt', rotulo: 'Português' },
                { valor: 'en', rotulo: 'English' },
              ]}
              className="w-fit"
            />
          </Painel>
        </div>
      </Secao>

      <Secao id="destaque" titulo="Destaque" resumo="A cor principal do Handy.">
        <div className={`p-6 ${CARTAO}`}>
          <Destaque />
        </div>
      </Secao>
      <Secao id="botoes" titulo="Botões" resumo="O estilo e a cor dos botões principais. A cor pode acompanhar o destaque ou ser outra.">
        <div className={`p-6 ${CARTAO}`}>
          <Botoes />
        </div>
      </Secao>
      <Secao id="fundo" titulo="Fundo" resumo="A cor da página e dos componentes. Escolher um fundo escuro liga o modo escuro, e vice-versa.">
        <div className={`p-6 ${CARTAO}`}>
          <Fundo />
        </div>
      </Secao>
      <Secao id="componentes" titulo="Componentes" resumo="As cores das tarefas, dos eventos e dos gráficos dentro dos componentes.">
        <div className={`p-6 ${CARTAO}`}>
          <CoresWidgets />
        </div>
      </Secao>
    </Pagina>
  )
}
