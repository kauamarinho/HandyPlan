import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronRight, Palette } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  CONJUNTOS_CORES,
  coresDoConjunto,
  ESTILOS_BOTAO,
  PALETAS,
  SUPERFICIES,
  useAparenciaStore,
  type ConjuntoCoresId,
  type EstiloBotao,
  type PaletaId,
  type SuperficieId,
  TOM_MAX,
  TOM_MIN,
} from '../../lib/aparencia'
import { useGuiasStore } from '../../stores/guiasStore'
import { Segmentado } from '../ui/Segmentado'
import { irPara } from '../../lib/rota'

type Aba = 'destaque' | 'botoes'

/** Botão de design do cabeçalho: paleta de destaque, botões, fundo dos widgets e cores dentro dos widgets. */
export function SeletorPaleta({ className = '' }: { className?: string }) {
  const [aba, setAba] = useState<Aba>('destaque')
  return (
    <Popover.Root>
      <Popover.Trigger type="button" aria-label="Aparência" title="Aparência" className={className}>
        <Palette aria-hidden className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="surgir z-[60] w-[23rem] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Aparência</p>
              <p className="text-xs text-slate-500">As mudanças valem na hora, no site inteiro.</p>
            </div>
            <Popover.Close onClick={() => irPara('aparencia')} className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900">
              Abrir página
            </Popover.Close>
          </div>
          <Segmentado
            rotulo="Seção da aparência"
            valor={aba}
            onChange={setAba}
            opcoes={[
              { valor: 'destaque', rotulo: 'Destaque' },
              { valor: 'botoes', rotulo: 'Botões' },
            ]}
            className="mb-4 [&>div]:grid [&>div]:grid-cols-2"
          />
          {aba === 'destaque' && <Destaque />}
          {aba === 'botoes' && <Botoes />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Opcao({ ativo, onClick, titulo, children }: { ativo: boolean; onClick: () => void; titulo: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={`relative flex flex-col items-start gap-2 rounded-xl border p-2 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
        ativo ? 'border-transparent ring-2 ring-brand-500' : 'border-slate-200'
      }`}
    >
      {children}
      <span className="text-[11px] font-medium leading-tight">{titulo}</span>
      {ativo && (
        <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-white text-brand-600 shadow">
          <Check aria-hidden className="size-3" />
        </span>
      )}
    </button>
  )
}

const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="space-y-2">
    <p className="text-xs font-medium text-slate-500">{titulo}</p>
    {children}
  </section>
)

const POR_PAGINA = 9

export function Destaque() {
  const atual = useAparenciaStore((s) => s.paleta)
  const tom = useAparenciaStore((s) => s.tom)
  const ids = Object.keys(PALETAS) as PaletaId[]
  const paginas = Math.ceil(ids.length / POR_PAGINA)
  const [pagina, setPagina] = useState(() => Math.floor(Math.max(0, ids.indexOf(atual)) / POR_PAGINA))
  return (
    <div className="space-y-4">
      <Secao titulo="Cor de destaque: realces, abas, calendário e o fundo do Handy">
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Paletas" className="grid flex-1 grid-cols-3 gap-2">
            {ids.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map((id) => {
              const p = PALETAS[id]
              return (
                <Opcao key={id} ativo={id === atual} titulo={p.nome} onClick={() => useAparenciaStore.getState().definirPaleta(id)}>
                  <span aria-hidden className="flex h-8 w-full overflow-hidden rounded-lg">
                    <span className="flex-[2]" style={{ backgroundColor: p.escala[600] }} />
                    <span className="flex-1" style={{ backgroundColor: p.escala[400] }} />
                    <span className="flex-1" style={{ backgroundColor: p.escala[100] }} />
                  </span>
                </Opcao>
              )
            })}
          </div>
          <button
            type="button"
            aria-label={pagina + 1 < paginas ? 'Mais cores' : 'Voltar às primeiras cores'}
            title={pagina + 1 < paginas ? 'Mais cores' : 'Voltar às primeiras cores'}
            onClick={() => setPagina((p) => (p + 1) % paginas)}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
        <p className="text-right text-[11px] text-slate-500">
          {pagina + 1} de {paginas}
        </p>
      </Secao>
      <Secao titulo="Tonalidade">
        <span aria-hidden className="flex h-3 overflow-hidden rounded-full">
          {([50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const).map((t) => (
            <span key={t} className="flex-1" style={{ backgroundColor: PALETAS[atual].escala[t] }} />
          ))}
        </span>
        <input
          type="range"
          min={TOM_MIN}
          max={TOM_MAX}
          step={1}
          value={tom}
          aria-label="Tonalidade da cor de destaque"
          onChange={(e) => useAparenciaStore.getState().definirTom(Number(e.target.value))}
          className="w-full accent-brand-600"
        />
        <span className="flex justify-between text-[11px] text-slate-500">
          <span>Mais clara</span>
          <button type="button" onClick={() => useAparenciaStore.getState().definirTom(0)} className={tom === 0 ? 'font-semibold text-slate-900' : 'hover:text-slate-900'}>
            Padrão
          </button>
          <span>Mais escura</span>
        </span>
      </Secao>
    </div>
  )
}

export function Botoes() {
  const { botaoPaleta, botaoEstilo, paleta } = useAparenciaStore()
  const { definirBotao } = useAparenciaStore.getState()
  const corBase = PALETAS[botaoPaleta === 'destaque' ? paleta : botaoPaleta].escala
  return (
    <div className="space-y-4">
      <Secao titulo="Estilo">
        <div role="radiogroup" aria-label="Estilo dos botões" className="grid grid-cols-3 gap-2">
          {(Object.keys(ESTILOS_BOTAO) as EstiloBotao[]).map((id) => (
            <Opcao key={id} ativo={id === botaoEstilo} titulo={ESTILOS_BOTAO[id]} onClick={() => definirBotao({ botaoEstilo: id })}>
              <span aria-hidden className="flex h-8 w-full items-center justify-center">
                <span
                  className="h-6 w-14"
                  style={{
                    borderRadius: id === 'pilula' ? 999 : 7,
                    background:
                      id === 'degrade' ? `linear-gradient(135deg, ${corBase[400]}, ${corBase[700]})` : id === 'suave' ? corBase[100] : id === 'contorno' ? 'transparent' : corBase[600],
                    boxShadow: id === 'contorno' ? `inset 0 0 0 1.5px ${corBase[600]}` : undefined,
                  }}
                />
              </span>
            </Opcao>
          ))}
        </div>
      </Secao>
      <Secao titulo="Cor dos botões">
        <div role="radiogroup" aria-label="Cor dos botões" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="radio"
            aria-checked={botaoPaleta === 'destaque'}
            onClick={() => definirBotao({ botaoPaleta: 'destaque' })}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              botaoPaleta === 'destaque' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Igual ao destaque
          </button>
          {(Object.keys(PALETAS) as PaletaId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={botaoPaleta === id}
              aria-label={PALETAS[id].nome}
              title={PALETAS[id].nome}
              onClick={() => definirBotao({ botaoPaleta: id })}
              className={`size-7 rounded-full transition hover:scale-110 ${botaoPaleta === id ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''}`}
              style={{ backgroundColor: PALETAS[id].escala[600] }}
            />
          ))}
        </div>
      </Secao>
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
        <span className="text-xs text-slate-500">Prévia:</span>
        <span className="btn-primary pointer-events-none px-3 py-1.5 text-xs">Salvar</span>
        <span className="btn-secondary pointer-events-none px-3 py-1.5 text-xs">Cancelar</span>
      </div>
    </div>
  )
}

export function Fundo() {
  const { superficieClara, superficieEscura } = useAparenciaStore()
  const tema = useGuiasStore((s) => s.tema)
  function escolher(id: SuperficieId) {
    useAparenciaStore.getState().definirSuperficie(id)
    // Escolher um fundo escuro liga o modo escuro (e vice-versa)
    if (SUPERFICIES[id].modo !== tema) useGuiasStore.getState().alternarTema()
  }
  const grupo = (modo: 'claro' | 'escuro', ativo: SuperficieId) => (
    <div role="radiogroup" aria-label={`Fundos do modo ${modo}`} className="grid grid-cols-3 gap-2">
      {(Object.keys(SUPERFICIES) as SuperficieId[])
        .filter((id) => SUPERFICIES[id].modo === modo)
        .map((id) => {
          const s = SUPERFICIES[id]
          return (
            <Opcao key={id} ativo={id === ativo && tema === modo} titulo={s.nome} onClick={() => escolher(id)}>
              {/* miniatura: página com dois widgets */}
              <span aria-hidden className="flex h-10 w-full gap-1 rounded-lg p-1.5" style={{ background: s.pagina, boxShadow: `inset 0 0 0 1px ${s.borda}` }}>
                <span className="flex-[2] rounded" style={{ background: s.card, boxShadow: `inset 0 0 0 1px ${s.borda}` }} />
                <span className="flex-1 rounded" style={{ background: s.card, boxShadow: `inset 0 0 0 1px ${s.borda}` }} />
              </span>
            </Opcao>
          )
        })}
    </div>
  )
  return (
    <div className="space-y-4">
      <Secao titulo="Modo claro">{grupo('claro', superficieClara)}</Secao>
      <Secao titulo="Modo escuro">{grupo('escuro', superficieEscura)}</Secao>
    </div>
  )
}

export function CoresWidgets() {
  const { coresWidgets, paleta } = useAparenciaStore()
  return (
    <Secao titulo="Cores das tarefas, eventos e gráficos (Programação semanal, Calendário, Semanais, Atividades)">
      <div role="radiogroup" aria-label="Conjunto de cores dos widgets" className="grid grid-cols-2 gap-2">
        {(Object.keys(CONJUNTOS_CORES) as ConjuntoCoresId[]).map((id) => (
          <Opcao key={id} ativo={id === coresWidgets} titulo={CONJUNTOS_CORES[id].nome} onClick={() => useAparenciaStore.getState().definirCoresWidgets(id)}>
            <span aria-hidden className="flex h-6 w-full overflow-hidden rounded-md">
              {coresDoConjunto(id, paleta)
                .slice(0, 12)
                .map((hex, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa, a posição é a identidade da cor
                  <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                ))}
            </span>
          </Opcao>
        ))}
      </div>
    </Secao>
  )
}
