import * as Popover from '@radix-ui/react-popover'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { LogoIcone } from '../Logo'
import { BotaoBusca, FUNDAMENTOS, GRAFICOS, naRota, PAGINAS, PAINEL } from './navegacao'
import { avancarMao } from '../../lib/aparencia'
import { useCatalogo } from '../../lib/catalogo'
import { useT } from '../../lib/i18n'
import { irPara, type Rota } from '../../lib/rota'

const link =
  'flex h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-sm font-medium whitespace-nowrap text-slate-600 transition-colors hover:bg-slate-900/5 hover:text-slate-900 data-[state=open]:bg-slate-900/5 data-[state=open]:text-slate-900'
const linkAtivo = 'bg-brand-500/10 !text-slate-900'
const opcao =
  'flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-900/5 hover:text-slate-900'
const titulo = 'px-2.5 pb-1 text-[13px] font-medium text-slate-500'

/**
 * Estrutura alternativa à barra lateral: o mesmo painel flutuante, deitado no topo.
 * Componentes e Gráficos abrem em menus (a seta ao lado do nome); as guias ficam em abas no painel principal.
 */
export function BarraTopo({ rota, aoBuscar, className = '' }: { rota: Rota; aoBuscar: () => void; className?: string }) {
  const t = useT()
  const catalogo = useCatalogo()

  return (
    <div className={`[view-transition-name:barra-navegacao] h-16 shrink-0 items-center gap-2 bg-[var(--shell-lateral)] px-3 ${PAINEL} ${className}`}>
      <div className="ml-2 mr-4 flex shrink-0 items-center gap-2.5">
        {/* A mãozinha segue o ciclo: daqui vai para "sem barra" e depois para a barra lateral; o nome leva ao Início */}
        <button type="button" onClick={avancarMao} aria-label={t('ocultarMenu')} title={t('ocultarMenu')} className="rounded-md transition-transform hover:scale-105">
          <LogoIcone tamanho={38} />
        </button>
        <button type="button" onClick={() => irPara('inicio')} aria-label={t('inicio')} className="rounded-md font-serif text-[1.75rem] leading-none text-slate-900">
          Handy
        </button>
      </div>

      <nav aria-label={t('geral')} className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
        {PAGINAS.filter((p) => p.rota !== 'inicio' && p.rota !== 'handy').map((p) => (
          <button key={p.rota} type="button" onClick={() => irPara(p.rota)} aria-current={naRota(p, rota) ? 'page' : undefined} className={`${link} ${naRota(p, rota) ? linkAtivo : ''}`}>
            {p.chave ? t(p.chave) : p.rotulo}
          </button>
        ))}

        <Menu rotulo={t('componentes')} ativo={rota.nome === 'componentes' || rota.nome === 'cores' || rota.nome === 'aparencia' || rota.nome === 'handy'}>
          {(fechar) => (
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {catalogo.map((g) => (
                <div key={g.id} className="min-w-40">
                  <p className={titulo}>{g.nome}</p>
                  <ul>
                    {g.itens.map((c) => (
                      <li key={c.tipo}>
                        <button
                          type="button"
                          title={c.descricao}
                          aria-current={rota.nome === 'componentes' && rota.param === c.tipo ? 'page' : undefined}
                          onClick={() => {
                            irPara('componentes', c.tipo)
                            fechar()
                          }}
                          className={opcao}
                        >
                          <span aria-hidden className="flex shrink-0 text-slate-500 [&>svg]:size-4">
                            {c.icone}
                          </span>
                          {c.titulo}
                        </button>
                      </li>
                    ))}
                    {g.id === 'ia' && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            irPara('handy')
                            fechar()
                          }}
                          className={opcao}
                        >
                          <span aria-hidden className="flex shrink-0">
                            <LogoIcone tamanho={16} />
                          </span>
                          {t('conversar')}
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              ))}
              <div className="min-w-40">
                <p className={titulo}>{t('fundamentos')}</p>
                <ul>
                  {FUNDAMENTOS.map((l) => (
                    <li key={l.rota}>
                      <button
                        type="button"
                        onClick={() => {
                          irPara(l.rota)
                          fechar()
                        }}
                        className={opcao}
                      >
                        <l.Icone aria-hidden className="size-4 shrink-0 text-slate-500" />
                        {l.chave ? t(l.chave) : l.rotulo}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Menu>

        <Menu rotulo={t('graficos')} ativo={rota.nome === 'graficos'}>
          {(fechar) => (
            <ul className="w-52">
              {GRAFICOS.map((l) => (
                <li key={l.param ?? 'geral'}>
                  <button
                    type="button"
                    onClick={() => {
                      irPara(l.rota, l.param)
                      fechar()
                    }}
                    className={opcao}
                  >
                    <l.Icone aria-hidden className="size-4 shrink-0 text-slate-500" />
                    {l.chave ? t(l.chave) : l.rotulo}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Menu>
      </nav>

      <BotaoBusca rotulo={t('buscar')} onClick={aoBuscar} className="w-60 shrink-0 max-xl:w-10 max-xl:justify-center max-xl:px-0 max-xl:[&>span]:hidden" />
    </div>
  )
}

/** Item da barra com seta: abre um painel logo abaixo. */
function Menu({ rotulo, ativo = false, children }: { rotulo: string; ativo?: boolean; children: (fechar: () => void) => ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger type="button" className={`${link} group/m ${ativo ? linkAtivo : ''}`}>
        {rotulo}
        <ChevronDown aria-hidden className="size-4 text-slate-400 transition-transform duration-200 group-data-[state=open]/m:rotate-180" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={14}
          collisionPadding={12}
          className="surgir z-[60] max-w-[calc(100vw-24px)] rounded-2xl border border-slate-300 bg-white p-3 shadow-[var(--shell-sombra)]"
        >
          {children(() => setAberto(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
