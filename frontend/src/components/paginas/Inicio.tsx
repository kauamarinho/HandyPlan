import { ArrowRight, ArrowUpRight, CalendarCheck, CalendarSearch, Hand, LayoutGrid, Mail, Maximize2, Mic, Move, Plug, Sparkles, Zap } from 'lucide-react'
import { HandyFlat } from '../HandyFlat'
import { IconeGoogleAgenda, IconeTelegram } from '../IconesMarcas'
import { useContagem } from '../../lib/animacao'
import { CARTAO, useData } from './Base'
import { CartaoComponente } from './Componente'
import { PlantaGuia } from './Miniatura'
import { TOTAIS } from './Paginas'
import { useCatalogo } from '../../lib/catalogo'
import { VERSOES } from '../../lib/conteudo'
import { useIdioma, useT } from '../../lib/i18n'
import { irPara } from '../../lib/rota'
import { useGuiasStore, type Guia } from '../../stores/guiasStore'

function Numero({ valor, rotulo, ordem }: { valor: number; rotulo: string; ordem: number }) {
  const contado = useContagem(valor, 900)
  return (
    <div
      className="numero-sobe flex flex-col-reverse py-4 md:border-l md:border-slate-200 md:px-6 md:py-6 md:first:border-l-0 md:first:pl-0"
      style={{ animationDelay: `${120 + ordem * 90}ms` }}
    >
      <dt className="mt-1 text-sm text-slate-500">{rotulo}</dt>
      <dd className="font-serif text-[2rem] leading-[2.375rem] tabular-nums text-slate-900">{Math.round(contado)}</dd>
    </div>
  )
}

/** O que o Handy faz, para quem chega: só explicação, com o mascote animado (sem o chat aqui). */
function ApresentacaoHandy({ en }: { en: boolean }) {
  const recursos = en
    ? [
        { Icone: Mic, titulo: 'Talk, don’t type', texto: 'Tap the microphone and say what you need. Handy listens and writes it down.' },
        { Icone: Sparkles, titulo: 'He fills it in for you', texto: 'Title, day, time and duration: you say it in your own words and Handy creates the task.' },
        { Icone: CalendarCheck, titulo: 'Marks and moves tasks', texto: '“Mark the gym as done”, “move the meeting to Friday”. The schedule updates on its own.' },
        { Icone: CalendarSearch, titulo: 'Ask about your schedule', texto: '“Am I busy Thursday afternoon?” He checks your real tasks before answering.' },
      ]
    : [
        { Icone: Mic, titulo: 'Fale, sem digitar', texto: 'Toque no microfone e diga o que precisa. O Handy escuta e anota.' },
        { Icone: Sparkles, titulo: 'Ele preenche tudo para você', texto: 'Título, dia, hora e duração: você fala do seu jeito e o Handy cria a tarefa.' },
        { Icone: CalendarCheck, titulo: 'Marca e remarca tarefas', texto: '“Marca a academia como feita”, “passa a reunião para sexta”. A agenda se atualiza sozinha.' },
        { Icone: CalendarSearch, titulo: 'Pergunte da sua agenda', texto: '“Tenho algo ocupado quinta à tarde?” Ele olha as suas tarefas de verdade antes de responder.' },
      ]
  const falas = en
    ? ['Organize my week', 'Dentist Thursday at 3pm', 'What do I have tomorrow?']
    : ['Organize a minha semana', 'Dentista quinta às 15h', 'O que eu tenho amanhã?']

  return (
    <section className="mt-24 grid items-center gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
      {/* O mascote no meio do painel e as falas abaixo dele, com folga: nada encosta */}
      <div className="flex aspect-[5/4] max-w-full flex-col items-center justify-center gap-8 overflow-hidden rounded-[28px] bg-brand-600 px-6 py-8">
        <HandyFlat estado="feliz" className="h-[48%]" />
        {/* Balões com o que dá para pedir, como numa conversa */}
        <ul aria-hidden className="flex max-w-md flex-wrap justify-center gap-2">
          {falas.map((f, i) => (
            <li key={f} className="numero-sobe rounded-full bg-white/95 px-3 py-1.5 text-[13px] font-medium text-slate-800 shadow-sm" style={{ animationDelay: `${400 + i * 160}ms` }}>
              “{f}”
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[13px] font-medium text-slate-500">{en ? 'Meet Handy' : 'Conheça o Handy'}</p>
        <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">
          {en ? 'This is Handy, your AI assistant' : 'Este é o Handy, o seu assistente de IA'}
        </h2>
        <p className="mt-3 max-w-[54ch] text-slate-600">
          {en
            ? 'A helping hand for your day to day. You talk, by voice or by text, and he takes care of the schedule.'
            : 'Uma mãozinha para o dia a dia. Você conversa, por voz ou por texto, e ele cuida da agenda.'}
        </p>
        <ul className="mt-7 grid gap-5 sm:grid-cols-2">
          {recursos.map(({ Icone, titulo, texto }) => (
            <li key={titulo} className="flex gap-3">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-600">
                <Icone className="size-[18px]" />
              </span>
              <span>
                <span className="block font-semibold text-slate-900">{titulo}</span>
                <span className="mt-0.5 block text-sm leading-6 text-slate-600">{texto}</span>
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-primary mt-8 h-11" onClick={() => irPara('handy')}>
          <Mic aria-hidden className="size-4" /> {en ? 'Talk to Handy' : 'Conversar com o Handy'}
        </button>
      </div>
    </section>
  )
}

/** Os plugins, logo depois do Handy: ele também fala com você pelo Telegram, pelo e-mail e pelo Google Agenda. */
function PluginsDoHandy({ en }: { en: boolean }) {
  const itens = en
    ? [
        { icone: <IconeTelegram className="size-10" />, titulo: 'Telegram', texto: 'Send “dentist Thursday 3pm” to the Handy bot and it lands in your schedule. Every morning at 7, your day’s summary arrives there.' },
        { icone: <IconeGoogleAgenda className="size-10" />, titulo: 'Google Calendar', texto: 'Every new task, from the app, from Handy or from Telegram, becomes a blue event in your Google Calendar.' },
        { icone: <MailIcone />, titulo: 'E-mail', texto: 'Your day’s tasks and summary in your inbox every morning, in Handy’s look.' },
      ]
    : [
        { icone: <IconeTelegram className="size-10" />, titulo: 'Telegram', texto: 'Mande “dentista quinta às 15h” ao bot do Handy e a tarefa entra na agenda. Toda manhã, às 7h, o resumo do seu dia chega lá.' },
        { icone: <IconeGoogleAgenda className="size-10" />, titulo: 'Google Agenda', texto: 'Toda tarefa nova, do app, do Handy ou do Telegram, vira um evento azul no seu Google Agenda.' },
        { icone: <MailIcone />, titulo: 'E-mail', texto: 'As tarefas e o resumo do seu dia na sua caixa de entrada, toda manhã, com a cara do Handy.' },
      ]
  return (
    <section className="mt-24">
      <p className="text-[13px] font-medium text-slate-500">{en ? 'Plugins' : 'Plugins'}</p>
      <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Handy where you already are' : 'O Handy onde você já está'}</h2>
      <p className="mt-2 max-w-[58ch] text-slate-600">
        {en
          ? 'You don’t need to open the app to use Handy. Connect once and he talks to you through the apps you already use.'
          : 'Você não precisa abrir o app para usar o Handy. Conecte uma vez e ele conversa com você pelos apps que você já usa.'}
      </p>
      <ul className="mt-8 grid gap-3 md:grid-cols-3">
        {itens.map((p) => (
          <li key={p.titulo} className={`flex flex-col gap-3 p-6 ${CARTAO}`}>
            {p.icone}
            <span className="font-semibold text-slate-900">{p.titulo}</span>
            <span className="text-sm leading-6 text-slate-600">{p.texto}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-secondary mt-6 h-11 bg-transparent" onClick={() => irPara('aparencia', 'plugins')}>
        <Plug aria-hidden className="size-4" /> {en ? 'Connect plugins' : 'Conectar os plugins'}
      </button>
    </section>
  )
}

function MailIcone() {
  return (
    <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-slate-900/5 text-slate-600">
      <Mail className="size-5" />
    </span>
  )
}

/** O espaço é da pessoa: monte a guia do seu jeito, com os widgets onde e do tamanho que quiser. */
function MonteDoSeuJeito({ en }: { en: boolean }) {
  const pontos = en
    ? [
        { Icone: Move, titulo: 'Drag and resize', texto: 'Every widget goes where you want and at the size you want. No grid, no fixed slots.' },
        { Icone: Hand, titulo: 'Hold to edit', texto: 'Press and hold the top of any widget and the tab enters edit mode, already dragging.' },
        { Icone: Maximize2, titulo: 'Room to grow', texto: 'The tab grows down and to the right, like a whiteboard: there is always empty space for more.' },
        { Icone: LayoutGrid, titulo: 'A tab for each thing', texto: 'Studies, work, finance, code: start from a template or from scratch, and star the ones you use most.' },
      ]
    : [
        { Icone: Move, titulo: 'Arraste e redimensione', texto: 'Cada widget vai onde você quiser e no tamanho que quiser. Sem grade e sem lugar fixo.' },
        { Icone: Hand, titulo: 'Segure para editar', texto: 'Segure o topo de qualquer widget e a guia entra em edição, já arrastando.' },
        { Icone: Maximize2, titulo: 'Espaço para crescer', texto: 'A guia cresce para baixo e para a direita, como um quadro branco: sempre sobra espaço para mais.' },
        { Icone: LayoutGrid, titulo: 'Uma guia para cada coisa', texto: 'Estudos, trabalho, finanças, código: comece de um modelo ou do zero, e favorite as que mais usa.' },
      ]
  return (
    <section className="mt-24 rounded-[28px] bg-slate-900/[0.035] p-8 md:p-12">
      <p className="text-[13px] font-medium text-slate-500">{en ? 'Your space' : 'O seu espaço'}</p>
      <h2 className="mt-1.5 max-w-[22ch] font-serif text-[2.25rem] leading-[2.625rem] text-slate-900">
        {en ? 'The whole board is yours. Arrange it your way.' : 'O painel inteiro é seu. Monte do seu jeito.'}
      </h2>
      <p className="mt-3 max-w-[60ch] text-slate-600">
        {en
          ? 'Handy doesn’t decide your layout. Put the calendar next to your finances, the code space beside your notes, as many widgets as you want, and change it whenever you like.'
          : 'O Handy não decide o seu layout. Ponha o calendário ao lado das finanças, o code space ao lado das anotações, quantos widgets quiser, e mude quando quiser.'}
      </p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {pontos.map(({ Icone, titulo, texto }) => (
          <li key={titulo}>
            <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-[#ffffff]">
              <Icone className="size-5" />
            </span>
            <span className="mt-3 block font-semibold text-slate-900">{titulo}</span>
            <span className="mt-1 block text-sm leading-6 text-slate-600">{texto}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary mt-8 h-11" onClick={() => irPara('painel')}>
        <LayoutGrid aria-hidden className="size-4" /> {en ? 'Open my tabs' : 'Abrir minhas guias'}
      </button>
    </section>
  )
}

/** Início: apresentação, última versão, números, o Handy, as guias da pessoa e o retrato de cada componente. */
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
              ? 'Handy brings your calendar, tasks, notes and a planning assistant together in boards you assemble yourself.'
              : 'O Handy reúne calendário, tarefas, anotações e um assistente de planejamento em painéis que você mesmo monta.'}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <button type="button" className="btn-primary h-11" onClick={() => irPara('painel')}>
              <Zap aria-hidden className="size-4" /> {en ? 'Open my tabs' : 'Abrir minhas guias'}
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

      {/* Ao abrir a aba, cada número sobe e conta até o valor, um logo após o outro */}
      <dl className="grid grid-cols-2 border-y border-slate-200 md:grid-cols-5">
        {numeros.map((n, i) => (
          <Numero key={n.rotulo} valor={n.valor} rotulo={n.rotulo} ordem={i} />
        ))}
      </dl>

      <ApresentacaoHandy en={en} />
      <PluginsDoHandy en={en} />
      <MonteDoSeuJeito en={en} />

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
