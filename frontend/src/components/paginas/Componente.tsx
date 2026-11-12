import { ArrowUpRight, Check, Lightbulb, Plus, X } from 'lucide-react'
import { Suspense } from 'react'
import { BlocoCopiar, CARTAO, Pagina, Secao } from './Base'
import { Miniatura } from './Miniatura'
import { LimiteErro } from '../ui/LimiteErro'
import { adicionarComponente, TIPOS_CATALOGO, useCatalogo, useNomesWidgets } from '../../lib/catalogo'
import { GUIA_COMPONENTES } from '../../lib/guiaComponentes'
import { CATEGORIAS_EN, useIdioma, useT } from '../../lib/i18n'
import { irPara } from '../../lib/rota'
import { useGuiasStore, type TipoWidget } from '../../stores/guiasStore'
import { CATEGORIAS, WIDGETS } from '../../widgets/registro'
import { Calendario } from '../../widgets/Calendario'
import type { Visao } from '../../stores/calendarioStore'

/** #/componentes mostra o índice; #/componentes/<tipo> explica um componente. */
/** As visões do calendário, para a galeria da página do componente */
const VISOES_CALENDARIO: { id: Visao; nome: string; texto: string }[] = [
  { id: 'mes', nome: 'Mês', texto: 'O mês inteiro, com as tarefas e os eventos escritos em cada dia. Quando o widget é pequeno, o texto vira bolinhas.' },
  { id: 'semana', nome: 'Semana', texto: 'Sete colunas, uma por dia, com todos os compromissos da semana.' },
  { id: 'dia', nome: 'Dia', texto: 'Um dia só, em lista: eventos e tarefas com a hora de cada um.' },
  { id: 'trimestre', nome: 'Trimestre', texto: 'Três meses em miniatura. Os dias com compromisso ganham cor; clicar abre o dia.' },
  { id: 'ano', nome: 'Ano', texto: 'Os doze meses de uma vez, para enxergar os períodos cheios e os vazios.' },
  { id: 'lista', nome: 'Lista', texto: 'Uma faixa com os dias que têm compromisso e, abaixo, cada dia com o nome e as tarefas dele, rolando de dia em dia.' },
]

export function PaginaComponentes({ tipo }: { tipo?: string }) {
  const valido = TIPOS_CATALOGO.find((t) => t === tipo)
  return valido ? <Componente key={valido} tipo={valido} /> : <Indice />
}

function Indice() {
  const t = useT()
  const en = useIdioma() === 'en'
  const catalogo = useCatalogo()
  return (
    <Pagina
      largura="larga"
      titulo={t('componentes')}
      resumo={
        en
          ? 'The building blocks of your tabs. Open one to see it working, learn how to use it and add it to a tab.'
          : 'As peças que montam as suas guias. Abra uma para ver funcionando, entender como usar e colocar numa guia.'
      }
      numeros={[
        { valor: TIPOS_CATALOGO.length, rotulo: en ? 'components' : 'componentes' },
        { valor: catalogo.length, rotulo: en ? 'categories' : 'categorias' },
      ]}
    >
      {catalogo.map((g) => (
        <section key={g.id} className="pt-12">
          <h2 className="font-serif text-[1.625rem] leading-8 text-slate-900">{g.nome}</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.itens.map((c) => (
              <li key={c.tipo} className="flex">
                <CartaoComponente tipo={c.tipo} titulo={c.titulo} descricao={c.descricao} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Pagina>
  )
}

/** Cartão com o retrato do componente: leva à página dele. */
export function CartaoComponente({ tipo, titulo, descricao }: { tipo: TipoWidget; titulo: string; descricao: string }) {
  return (
    <button
      type="button"
      onClick={() => irPara('componentes', tipo)}
      className={`group flex w-full flex-col p-2 pb-5 text-left transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${CARTAO}`}
    >
      <Miniatura tipo={tipo} className="mb-5 h-[180px] rounded-2xl bg-slate-900/[0.05]" />
      <span className="flex items-center justify-between gap-2 px-3 text-[1.0625rem] font-semibold leading-6 text-slate-900">
        <span className="min-w-0 truncate">{titulo}</span>
        <ArrowUpRight aria-hidden className="size-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-900" />
      </span>
      <span className="mt-1.5 px-3 text-sm text-slate-600">{descricao}</span>
    </button>
  )
}

/**
 * Prévias fora do tamanho sugerido. Programação Semanal: com 7 colunas, o tamanho sugerido deixa cada dia estreito
 * demais (o horário quebra em duas linhas). Resumo financeiro: é uma faixa baixa, a altura mínima da prévia sobrava.
 */
const PREVIA: Partial<Record<TipoWidget, { w?: number; h?: number; altura?: number }>> = {
  programacao: { w: 12, h: 9 },
  finResumo: { altura: 200 },
}

function Componente({ tipo }: { tipo: TipoWidget }) {
  const t = useT()
  const idioma = useIdioma()
  const en = idioma === 'en'
  const nomes = useNomesWidgets()
  const def = WIDGETS[tipo]
  const previa = { ...def, ...PREVIA[tipo] }
  const { titulo, descricao } = nomes(tipo)
  const guia = GUIA_COMPONENTES[tipo]
  const guiaAtiva = useGuiasStore((s) => (s.guias.find((g) => g.id === s.ativa) ?? s.guias[0]).nome)

  const secoes = [
    { id: 'previa', rotulo: en ? 'Preview' : 'Prévia' },
    ...(tipo === 'calendario' ? [{ id: 'visoes', rotulo: en ? 'Views' : 'Visões' }] : []),
    ...(guia
      ? [
          { id: 'como-funciona', rotulo: en ? 'How it works' : 'Como funciona' },
          { id: 'quando-usar', rotulo: en ? 'When to use' : 'Quando usar' },
          ...(guia.pedidos.length ? [{ id: 'pedir', rotulo: en ? 'Ask Handy' : 'Peça ao Handy' }] : []),
          { id: 'combina', rotulo: en ? 'Goes well with' : 'Combina com' },
        ]
      : []),
  ]

  return (
    <Pagina
      largura="larga"
      sobre={`${t('componentes')} · ${en ? CATEGORIAS_EN[def.categoria] : CATEGORIAS[def.categoria]}`}
      titulo={titulo}
      resumo={guia?.resumo ?? descricao}
      numeros={[
        { valor: `${def.w} × ${def.h}`, rotulo: en ? 'suggested size' : 'tamanho sugerido' },
        { valor: guia?.comoFunciona.length ?? 0, rotulo: en ? 'steps' : 'passos' },
        { valor: guia?.pedidos.length ?? 0, rotulo: en ? 'ready requests' : 'pedidos prontos' },
      ]}
      acoes={
        <>
          <button type="button" className="btn-primary h-11" onClick={() => adicionarComponente(tipo, titulo, idioma)}>
            <Plus aria-hidden className="size-4" /> {t('adicionarComponente')} “{guiaAtiva}”
          </button>
          {tipo === 'handy' && (
            <button type="button" className="btn-secondary h-11 bg-transparent" onClick={() => irPara('handy')}>
              {en ? 'Open Handy full screen' : 'Abrir o Handy em tela cheia'}
            </button>
          )}
        </>
      }
      secoes={secoes}
    >
      <Secao
        id="previa"
        titulo={en ? 'Preview' : 'Prévia'}
        resumo={en ? 'This is the real component, with your data. Anything you do here is saved.' : 'É o componente de verdade, com os seus dados. O que você fizer aqui fica salvo.'}
      >
        {/* A moldura abraça o componente, no tamanho sugerido dele (largura e altura em relação ao painel) */}
        <div className={`mx-auto w-fit max-w-full bg-slate-900/[0.04] p-3 sm:p-4 ${CARTAO}`}>
          <div className="max-w-full" style={{ width: Math.max(def.h <= 2 ? 320 : 360, (previa.w / 12) * 1040), height: previa.altura ?? Math.max(def.h <= 2 ? 96 : 260, (previa.h / 12) * 660) }}>
            <LimiteErro titulo={titulo}>
              <Suspense fallback={<div className="card h-full animate-pulse" />}>
                <def.Componente className="h-full" widgetId={`previa-${tipo}`} />
              </Suspense>
            </LimiteErro>
          </div>
        </div>
      </Secao>

      {tipo === 'calendario' && (
        <Secao id="visoes" titulo={en ? 'All the views' : 'Todas as visões'} resumo={en ? 'Each calendar in your tabs picks its own view, with the button at the top of the widget.' : 'Cada calendário das suas guias escolhe a própria visão, pelo botão no topo do widget. Aqui estão todas, com os seus dados.'}>
          <ul className="grid gap-4 lg:grid-cols-2">
            {VISOES_CALENDARIO.map((v) => (
              <li key={v.id} className="flex min-w-0 flex-col">
                <h3 className="text-[1.0625rem] font-semibold text-slate-900">{v.nome}</h3>
                {/* flex-1: textos de tamanhos diferentes não desalinham os calendários lado a lado */}
                <p className="mb-3 mt-1 flex-1 text-sm leading-[1.375rem] text-slate-600">{v.texto}</p>
                <div className="h-[460px]">
                  <LimiteErro titulo={v.nome}>
                    <Suspense fallback={<div className="card h-full animate-pulse" />}>
                      <Calendario className="h-full" widgetId={`galeria-calendario-${v.id}`} visaoInicial={v.id} />
                    </Suspense>
                  </LimiteErro>
                </div>
              </li>
            ))}
          </ul>
        </Secao>
      )}

      {guia && (
        <>
          <Secao id="como-funciona" titulo={en ? 'How it works' : 'Como funciona'}>
            <ol className="space-y-7">
              {guia.comoFunciona.map((p, i) => (
                <li key={p.titulo} className="flex gap-4">
                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900/[0.06] text-sm font-semibold tabular-nums text-slate-600">
                    {i + 1}
                  </span>
                  <div className="min-w-0 pt-1">
                    <h3 className="text-[1.0625rem] font-semibold leading-6 text-slate-900">{p.titulo}</h3>
                    <p className="mt-1 max-w-[62ch] text-sm leading-[1.375rem] text-slate-600">{p.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Secao>

          <Secao id="quando-usar" titulo={en ? 'When to use' : 'Quando usar'}>
            <ul className="grid gap-3 md:grid-cols-3">
              <Uso icone={<Check className="text-emerald-600" />} titulo={en ? 'Do' : 'Faça'} texto={guia.faca} />
              <Uso icone={<X className="text-red-500" />} titulo={en ? 'Avoid' : 'Evite'} texto={guia.evite} />
              <Uso icone={<Lightbulb className="text-brand-600" />} titulo={en ? 'Tip' : 'Dica'} texto={guia.dica} />
            </ul>
          </Secao>

          {guia.pedidos.length > 0 && (
            <Secao
              id="pedir"
              titulo={en ? 'Ask Handy' : 'Peça ao Handy'}
              resumo={en ? 'Ready-made requests. Copy one and paste it into the chat with Handy.' : 'Pedidos prontos. Copie um e cole na conversa com o Handy.'}
            >
              <div className="grid gap-2.5 md:grid-cols-2">
                {guia.pedidos.map((p) => (
                  <BlocoCopiar key={p} texto={p} estilo="pedido" />
                ))}
              </div>
              <button type="button" className="btn-secondary mt-4 h-10 bg-transparent" onClick={() => irPara('handy')}>
                {en ? 'Open Handy' : 'Abrir o Handy'}
              </button>
            </Secao>
          )}

          <Secao id="combina" titulo={en ? 'Goes well with' : 'Combina com'}>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {guia.combina.map((c) => (
                <li key={c} className="flex">
                  <CartaoComponente tipo={c} titulo={nomes(c).titulo} descricao={nomes(c).descricao} />
                </li>
              ))}
            </ul>
          </Secao>
        </>
      )}
    </Pagina>
  )
}

function Uso({ icone, titulo, texto }: { icone: React.ReactNode; titulo: string; texto: string }) {
  return (
    <li className={`flex flex-col gap-2 p-6 ${CARTAO}`}>
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 [&>svg]:size-4">
        {icone}
        {titulo}
      </span>
      <span className="text-sm leading-[1.375rem] text-slate-600">{texto}</span>
    </li>
  )
}
