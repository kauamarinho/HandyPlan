import { ArrowRight, ArrowUpRight, Zap } from 'lucide-react'
import { CARTAO, useData } from './Base'
import { CartaoComponente } from './Componente'
import { PlantaGuia } from './Miniatura'
import { TOTAIS } from './Paginas'
import { useCatalogo } from '../../lib/catalogo'
import { VERSOES } from '../../lib/conteudo'
import { useIdioma, useT } from '../../lib/i18n'
import { irPara } from '../../lib/rota'
import { useGuiasStore, type Guia } from '../../stores/guiasStore'

/** Início: apresentação, última versão, números, as guias da pessoa e o retrato de cada componente. */
export function Inicio() {
  const t = useT()
  const idioma = useIdioma()
  const en = idioma === 'en'
  const data = useData()
  const guias = useGuiasStore((s) => s.guias)
  const catalogo = useCatalogo()
  const ultima = VERSOES[0]

  function abrir(g: Guia) {
    useGuiasStore.getState().definirAtiva(g.id)
    irPara('painel')
  }

  const numeros = [
    { valor: guias.length, rotulo: en ? 'tabs of yours' : guias.length === 1 ? 'guia sua' : 'guias suas' },
    { valor: TOTAIS.componentes, rotulo: en ? 'ready-made components' : 'componentes prontos' },
    { valor: TOTAIS.modelos, rotulo: en ? 'tab templates' : 'modelos de guia' },
    { valor: TOTAIS.paletas, rotulo: en ? 'accent palettes' : 'paletas de destaque' },
    { valor: TOTAIS.fundos, rotulo: en ? 'backgrounds' : 'fundos' },
  ]

  return (
    <div className="pagina mx-auto max-w-[1160px] pb-24">
      <section className="grid items-center gap-x-16 gap-y-12 py-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
        <div>
          <h1 className="font-serif text-[2.5rem] leading-[2.75rem] text-slate-900 md:text-[4rem] md:leading-[4rem]">
            {en ? (
              <>
                Let’s plan it
                <br />
                with a helping hand.
              </>
            ) : (
              <>
                Vamos planejar
                <br />
                com uma mãozinha.
              </>
            )}
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-8 text-slate-600">
            {en
              ? 'Handy brings your calendar, tasks, notes and a planning agent together in boards you assemble yourself.'
              : 'O Handy reúne calendário, tarefas, anotações e um agente de planejamento em painéis que você mesmo monta.'}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <button type="button" className="btn-primary h-11" onClick={() => irPara('painel')}>
              <Zap aria-hidden className="size-4" /> {en ? 'Open my tabs' : 'Abrir minhas guias'}
            </button>
            <button type="button" className="btn-secondary h-11 bg-transparent" onClick={() => irPara('primeiros-passos')}>
              {t('primeirosPassos')}
            </button>
            <button type="button" className="btn-secondary h-11 bg-transparent" onClick={() => irPara('handy')}>
              {t('conversar')}
            </button>
          </div>
        </div>

        <button type="button" onClick={() => irPara('novidades')} className={`group flex min-w-0 flex-col p-6 text-left transition-colors hover:border-slate-400 ${CARTAO}`}>
          <span className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-slate-500">
            <span>{en ? 'Latest version' : 'Última versão'}</span>
            <span>{data(ultima.data)}</span>
          </span>
          <span className="mt-4 font-serif text-5xl leading-[3.25rem] tabular-nums text-slate-900">{ultima.versao}</span>
          <span className="mt-1 truncate font-serif text-[1.3125rem] leading-7 text-slate-900">{ultima.titulo[idioma]}</span>
          <span className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{ultima.resumo[idioma]}</span>
          <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-900">
            {en ? 'See everything that’s new' : 'Ver todas as novidades'}
            <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
          </span>
        </button>
      </section>

      <dl className="grid grid-cols-2 border-y border-slate-200 md:grid-cols-5">
        {numeros.map((n) => (
          <div key={n.rotulo} className="flex flex-col-reverse py-4 md:border-l md:border-slate-200 md:px-6 md:py-6 md:first:border-l-0 md:first:pl-0">
            <dt className="mt-1 text-sm text-slate-500">{n.rotulo}</dt>
            <dd className="font-serif text-[2rem] leading-[2.375rem] tabular-nums text-slate-900">{n.valor}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-24">
        <p className="text-[13px] font-medium text-slate-500">{t('guias')}</p>
        <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Your boards' : 'Os seus painéis'}</h2>
        <p className="mt-2 max-w-[58ch] text-slate-600">
          {en ? 'Each tab keeps its own components, right where you left them. The drawing shows where each one sits.' : 'Cada guia guarda os próprios componentes, do jeito que você deixou. O desenho mostra onde está cada um.'}
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {guias.map((g) => (
            <li key={g.id} className="flex">
              <button
                type="button"
                onClick={() => abrir(g)}
                className={`group flex w-full flex-col p-2 pb-5 text-left transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${CARTAO}`}
              >
                <PlantaGuia guia={g} className="mb-5 h-[152px] rounded-2xl bg-slate-900/[0.05]" />
                <span className="flex items-center justify-between gap-2 px-3 text-[1.0625rem] font-semibold leading-6 text-slate-900">
                  <span className="min-w-0 truncate">{g.nome}</span>
                  <ArrowUpRight aria-hidden className="size-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-900" />
                </span>
                <span className="mt-1.5 px-3 text-sm text-slate-600">
                  {g.widgets.length} {en ? (g.widgets.length === 1 ? 'component' : 'components') : g.widgets.length === 1 ? 'componente' : 'componentes'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24">
        <p className="text-[13px] font-medium text-slate-500">{t('componentes')}</p>
        <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Ready to use' : 'Prontos para usar'}</h2>
        <p className="mt-2 max-w-[58ch] text-slate-600">
          {en
            ? 'Each picture is the real component, with your data. Open one to see how it works and add it to a tab.'
            : 'Cada retrato é o componente de verdade, com os seus dados. Abra um para ver como funciona e colocar numa guia.'}
        </p>
        {/* Os mesmos grupos, na mesma ordem, do "Adicionar widget" */}
        {catalogo.map((g) => (
          <div key={g.id} className="mt-10">
            <h3 className="flex items-baseline gap-2 border-b border-slate-200 pb-2 text-[1.0625rem] font-semibold text-slate-900">
              {g.nome}
              <span className="text-sm font-normal tabular-nums text-slate-500">{g.itens.length}</span>
            </h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.itens.map((c) => (
                <li key={c.tipo} className="flex">
                  <CartaoComponente tipo={c.tipo} titulo={c.titulo} descricao={c.descricao} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <footer className="mt-16 flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500">
        <p className="font-semibold text-slate-600">Handy {ultima.versao}</p>
        <p>{en ? 'Plan your week with a helping hand.' : 'Planeje a semana com uma mãozinha.'}</p>
      </footer>
    </div>
  )
}
