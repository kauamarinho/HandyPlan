import { ChevronDown, Plus, Star } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LogoIcone } from '../Logo'
import { AbasGuias } from './AbasGuias'
import { Lixeira } from './Lixeira'
import { ACELERADEV, BotaoBusca, GRAFICOS, naRota, PAGINAS, PAINEL } from './navegacao'
import { useCatalogo } from '../../lib/catalogo'
import { useT } from '../../lib/i18n'
import { irPara, type NomeRota, type Rota } from '../../lib/rota'
import { useGuiasStore } from '../../stores/guiasStore'

interface Props {
  rota: Rota
  /** Só ícones (76 px) */
  recolhida: boolean
  aoBuscar: () => void
  aoNovaGuia: () => void
  aoNovaAreaLivre: () => void
  /** Depois de navegar (no celular, fecha a gaveta) */
  aoNavegar: () => void
  aoExpandir: () => void
  /** Esconde a barra por inteiro (a mãozinha fica flutuando sobre o painel) */
  aoOcultar: () => void
  className?: string
}

const item = 'flex w-full items-center rounded-xl border border-transparent text-left transition-colors whitespace-nowrap'
const inativo = 'text-slate-700 hover:bg-slate-900/10 hover:text-slate-900'
// O item ativo é uma pastilha cheia (a cor dos widgets) sobre a barra colorida: destaca em qualquer paleta
const ativo = 'border-brand-600/70 bg-[var(--color-white)] font-semibold text-[color:var(--ativo-texto)] shadow-sm'

/**
 * Barra lateral: marca, busca, páginas, as guias da pessoa e as seções de explicação
 * (fundamentos, componentes e gráficos). Clicar num componente abre a página que o explica;
 * é de lá que ele vai para uma guia. Recolhida, mostra só os ícones.
 */
export function BarraLateral({ rota, recolhida, aoBuscar, aoNovaGuia, aoNovaAreaLivre, aoNavegar, aoExpandir, aoOcultar, className = '' }: Props) {
  const t = useT()
  const catalogo = useCatalogo()
  const { guias, ativa } = useGuiasStore()
  const ativaId = (guias.find((g) => g.id === ativa) ?? guias[0]).id
  const favoritas = guias.filter((g) => g.favorita)
  // A zona onde as guias podem ser arrastadas: as seções Guias e Modo livre
  const zonaDeGuias = useRef<HTMLDivElement>(null)

  function ir(nome: NomeRota, param?: string) {
    irPara(nome, param)
    aoNavegar()
  }

  /** Item de uma seção: ícone e nome (ou só o ícone, com a barra recolhida). */
  const link = (chave: string, rotulo: string, icone: ReactNode, atual: boolean, onClick: () => void) => (
    <li key={chave}>
      <button
        type="button"
        onClick={onClick}
        aria-current={atual ? 'page' : undefined}
        aria-label={recolhida ? rotulo : undefined}
        title={recolhida ? rotulo : undefined}
        className={`${item} h-10 gap-3 text-sm font-medium ${recolhida ? 'justify-center' : 'px-[13px]'} ${atual ? ativo : inativo}`}
      >
        <span aria-hidden className="flex shrink-0 [&>svg]:size-[18px]">
          {icone}
        </span>
        {!recolhida && <span className="min-w-0 flex-1 truncate">{rotulo}</span>}
      </button>
    </li>
  )

  const graficos = GRAFICOS.map((l) => link(`g-${l.param ?? 'geral'}`, l.chave ? t(l.chave) : (l.rotulo ?? ''), <l.Icone />, naRota(l, rota), () => ir(l.rota, l.param)))
  const componente = (c: { tipo: string; titulo: string; icone: ReactNode }) =>
    link(c.tipo, c.titulo, c.icone, rota.nome === 'componentes' && rota.param === c.tipo, () => ir('componentes', c.tipo))
  const divisor = <div aria-hidden className="mx-3 my-3 h-px bg-slate-200" />

  return (
    <aside
      aria-label="Handy"
      className={`[view-transition-name:barra-navegacao] lateral flex shrink-0 flex-col overflow-hidden bg-[var(--shell-lateral)] transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${PAINEL} ${
        recolhida ? 'w-[76px]' : 'w-[248px] max-w-[calc(100vw-48px)]'
      } ${className}`}
    >
      <div className="flex h-[76px] shrink-0 items-center px-[22px]">
        <button
          type="button"
          // Recolhida, a mãozinha expande a barra; aberta, ela esconde o menu e deixa só o ícone flutuando
          onClick={() => (recolhida ? aoExpandir() : aoOcultar())}
          aria-label={recolhida ? t('expandir') : t('ocultarMenu')}
          title={recolhida ? t('expandir') : t('ocultarMenu')}
          className="flex items-center gap-2.5 rounded-md"
        >
          <LogoIcone tamanho={38} />
          {!recolhida && <span className="font-serif text-[1.75rem] leading-none text-slate-900">Handy</span>}
        </button>
      </div>

      <div className="shrink-0 px-[13px] pb-2">
        <BotaoBusca rotulo={t('buscar')} onClick={aoBuscar} compacto={recolhida} className={recolhida ? 'mx-auto' : 'w-full'} />
      </div>

      <nav aria-label={t('geral')} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-[13px] pb-8 pt-1 [mask-image:linear-gradient(180deg,#000_calc(100%-40px),transparent)]">
        <ul className="flex flex-col gap-0.5">
          {PAGINAS.map((p) => {
            const rotulo = p.chave ? t(p.chave) : (p.rotulo ?? '')
            const atual = naRota(p, rota)
            return (
              <li key={p.rota}>
                <button
                  type="button"
                  onClick={() => ir(p.rota)}
                  aria-current={atual ? 'page' : undefined}
                  aria-label={recolhida ? rotulo : undefined}
                  title={recolhida ? rotulo : undefined}
                  className={`${item} h-12 gap-3.5 text-base font-medium ${recolhida ? 'justify-center' : 'px-[13px]'} ${atual ? ativo : 'text-slate-900 hover:bg-slate-900/5'}`}
                >
                  <p.Icone aria-hidden className="size-5 shrink-0" />
                  {!recolhida && <span className="min-w-0 flex-1 truncate">{rotulo}</span>}
                </button>
              </li>
            )
          })}
        </ul>

        <div aria-hidden className={`mb-3 mt-4 h-px bg-gradient-to-r from-slate-300 to-transparent ${recolhida ? 'mx-3' : 'ml-[13px] w-[56%]'}`} />

        {recolhida ? (
          <>
            <ul className="flex flex-col gap-0.5">
              {guias.map((g) => {
                const atual = rota.nome === 'painel' && g.id === ativaId
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      title={g.nome}
                      aria-label={g.nome}
                      aria-current={atual ? 'page' : undefined}
                      onClick={() => {
                        useGuiasStore.getState().definirAtiva(g.id)
                        ir('painel')
                      }}
                      className={`${item} h-10 justify-center text-sm font-semibold ${atual ? ativo : inativo}`}
                    >
                      {g.nome.trim().charAt(0).toUpperCase() || '?'}
                    </button>
                  </li>
                )
              })}
            </ul>
            {divisor}
            <ul className="flex flex-col gap-0.5">{catalogo.flatMap((g) => g.itens).map(componente)}</ul>
            {divisor}
            <ul className="flex flex-col gap-0.5">{graficos.slice(0, 1)}</ul>
          </>
        ) : (
          <>
            {favoritas.length > 0 && (
              <Grupo titulo="Favoritas">
                <ul className="flex flex-col gap-0.5">
                  {favoritas.map((g) => {
                    const atual = rota.nome === 'painel' && g.id === ativaId
                    return (
                      <li key={g.id}>
                        <button
                          type="button"
                          aria-current={atual ? 'page' : undefined}
                          onClick={() => {
                            useGuiasStore.getState().definirAtiva(g.id)
                            ir('painel')
                          }}
                          className={`${item} h-10 gap-3 px-[13px] text-sm font-medium ${atual ? ativo : inativo}`}
                        >
                          <Star aria-hidden className="size-[18px] shrink-0 fill-amber-400 text-amber-400" />
                          <span className="min-w-0 flex-1 truncate text-left">{g.nome}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </Grupo>
            )}

            <div ref={zonaDeGuias}>
            <Grupo titulo={t('guias')} secao="guias">
              <AbasGuias vertical limite={zonaDeGuias} destacar={rota.nome === 'painel'} aoEscolher={() => ir('painel')} />
              <button type="button" onClick={aoNovaGuia} className={`${item} mt-0.5 h-10 gap-3 px-[13px] text-sm font-medium ${inativo}`}>
                <Plus aria-hidden className="size-[18px] shrink-0" /> {t('novaGuia')}
              </button>
              <Lixeira classeItem={item} classeInativo={inativo} />
            </Grupo>

            <Grupo titulo={t('modoLivre')} secao="livre">
              <AbasGuias vertical livres limite={zonaDeGuias} destacar={rota.nome === 'painel'} aoEscolher={() => ir('painel')} />
              <button type="button" onClick={aoNovaAreaLivre} className={`${item} mt-0.5 h-10 gap-3 px-[13px] text-sm font-medium ${inativo}`}>
                <Plus aria-hidden className="size-[18px] shrink-0" /> {t('novaAreaLivre')}
              </button>
            </Grupo>
            </div>

            <Grupo titulo={t('componentes')}>
              {catalogo.map((g) => (
                <div key={g.id}>
                  <p className="px-[13px] pb-1 pt-3 text-[13px] font-medium text-slate-500">{g.nome}</p>
                  <ul className="flex flex-col gap-0.5">
                    {g.itens.map(componente)}
                    {g.id === 'programacao' && link('aceleradev', ACELERADEV.rotulo ?? '', <ACELERADEV.Icone />, rota.nome === 'aceleradev', () => ir('aceleradev'))}
                  </ul>
                </div>
              ))}
            </Grupo>

            <Grupo titulo={t('graficos')}>
              <ul className="flex flex-col gap-0.5">{graficos}</ul>
            </Grupo>
          </>
        )}
      </nav>
    </aside>
  )
}

/** Grupo recolhível da barra lateral (a altura anima pelo truque do grid 1fr → 0fr). */
function Grupo({ titulo, secao, children }: { titulo: string; secao?: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(true)
  // O corte (overflow-hidden) só é preciso enquanto a altura anima; parado e aberto, o conteúdo pode sair da caixa
  // (é o que deixa a aba arrastada passar por cima do resto da lista em vez de ser cortada)
  const [animando, setAnimando] = useState(false)
  useEffect(() => {
    if (!animando) return
    const t = setTimeout(() => setAnimando(false), 320)
    return () => clearTimeout(t)
  }, [animando])
  return (
    <section className="mt-2" data-secao={secao}>
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => {
          setAnimando(true)
          setAberto((a) => !a)
        }}
        className="group/g flex h-10 w-full items-center justify-between rounded-xl pl-[13px] pr-1.5 text-[0.9375rem] font-semibold text-slate-900"
      >
        {titulo}
        <span className="flex size-7 items-center justify-center rounded-lg bg-slate-900/[0.06] text-slate-500 transition-colors group-hover/g:bg-slate-900/10 group-hover/g:text-slate-900">
          <ChevronDown aria-hidden className={`size-4 transition-transform duration-200 ${aberto ? '' : '-rotate-90'}`} />
        </span>
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className={`min-h-0 pb-1 pt-0.5 ${aberto ? (animando ? 'overflow-hidden' : '') : 'invisible overflow-hidden'}`}>{children}</div>
      </div>
    </section>
  )
}
