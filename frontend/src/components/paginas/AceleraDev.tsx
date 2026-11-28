import { ArrowUpRight, CalendarCheck, GraduationCap, MessagesSquare, Mic, Route, Users } from 'lucide-react'
import logo from '../../assets/aceleradev-logo.png'
import { useIdioma } from '../../lib/i18n'
import { CARTAO } from './Base'
import { CarrosselProjetos } from './CarrosselProjetos'

/** Endereço do programa. A oferta (preço, desconto, prazo) fica lá: muda, então não é repetida aqui. */
export const LINK_ACELERADEV = 'https://blackfriday.aceleradev.com.br/oferta/'

/** O que o programa oferece, com base só no que o AceleraDev diz de si. */
function itens(en: boolean) {
  return en
    ? [
        { Icone: GraduationCap, titulo: 'A course with 30+ lessons', texto: 'Résumé, LinkedIn, interview prep, choosing an area and growing your career.' },
        { Icone: Route, titulo: 'A 5-step method', texto: 'A path to follow, from getting ready to landing the job.' },
        { Icone: MessagesSquare, titulo: 'A Discord community', texto: 'Job alerts, events, networking and feedback on your résumé, portfolio and interviews.' },
        { Icone: Mic, titulo: 'Classes with industry guests', texto: 'People who work in tech share how the market really looks.' },
        { Icone: CalendarCheck, titulo: 'An interview tracker', texto: 'Keep every application and interview in one place.' },
      ]
    : [
        { Icone: GraduationCap, titulo: 'Um curso com mais de 30 aulas', texto: 'Currículo, LinkedIn, preparação para entrevistas, escolha de área e crescimento de carreira.' },
        { Icone: Route, titulo: 'Um método em 5 etapas', texto: 'Um caminho para seguir, da preparação até a vaga.' },
        { Icone: MessagesSquare, titulo: 'Comunidade no Discord', texto: 'Alertas de vagas, eventos, networking e feedback de currículo, portfólio e entrevista.' },
        { Icone: Mic, titulo: 'Aulas com convidados do mercado', texto: 'Quem trabalha com tecnologia conta como o mercado funciona de verdade.' },
        { Icone: CalendarCheck, titulo: 'Um controle de entrevistas', texto: 'Todas as candidaturas e entrevistas num só lugar.' },
      ]
}

const BOTAO = 'btn-primary h-11 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500'

/** AceleraDev: página de divulgação, com o mesmo topo do Início (frase grande, texto e botão) e a logo ao lado. */
export function AceleraDev() {
  const en = useIdioma() === 'en'
  const lista = itens(en)
  const rotuloBotao = en ? 'Check out AceleraDev' : 'Conhecer o AceleraDev'
  const novaAba = en ? '(opens in a new tab)' : '(abre em nova aba)'

  return (
    <div className="pagina mx-auto max-w-[1160px] pb-24">
      <section className="grid items-center gap-x-16 gap-y-12 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{en ? 'Programming · Partner' : 'Programação · Parceiro'}</p>
          <h1 className="mt-1.5 font-serif text-[2.5rem] leading-[2.75rem] text-slate-900 md:text-[4rem] md:leading-[4rem]">
            {en ? (
              <>
                A <em className="italic text-brand-600 [.dark_&]:text-blue-900">helping hand</em>
                <br />
                to land your
                <br />
                first job.
              </>
            ) : (
              <>
                Uma <em className="italic text-brand-600 [.dark_&]:text-blue-900">mãozinha</em>
                <br />
                para chegar na
                <br />
                primeira vaga.
              </>
            )}
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-8 text-slate-600">
            {en
              ? 'A program and community for anyone who wants a first tech job, or a better one. The focus is landing the role, not teaching programming from scratch.'
              : 'Um programa e comunidade para quem quer conquistar a primeira vaga, ou uma vaga melhor, em tecnologia. O foco é a colocação no mercado, não ensinar programação do zero.'}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href={LINK_ACELERADEV} target="_blank" rel="noopener noreferrer" className={BOTAO}>
              {rotuloBotao} <ArrowUpRight aria-hidden className="size-4" />
              <span className="sr-only">{novaAba}</span>
            </a>
          </div>
        </div>

        {/* PNG com fundo transparente (o logo é um círculo): aparece direto na página, sem moldura */}
        <div className="mx-auto w-full max-w-[380px]">
          <img src={logo} alt={en ? 'AceleraDev logo' : 'Logo do AceleraDev'} width={640} height={633} className="block h-auto w-full" />
        </div>
      </section>

      <section className="mt-16 grid gap-x-16 gap-y-6 border-t border-slate-200 pt-12 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{en ? 'What it is' : 'O que é'}</p>
          <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Made for the first job' : 'Feito para a primeira vaga'}</h2>
        </div>
        <div className="max-w-[62ch] space-y-4 text-slate-600">
          <p>
            {en
              ? 'AceleraDev was created by a Java back-end developer with more than 5 years in the market. It is about getting hired: a better résumé, a stronger LinkedIn and interviews you feel ready for.'
              : 'O AceleraDev foi criado por um desenvolvedor Java back-end com mais de 5 anos de mercado. A ideia é ajudar na contratação: currículo melhor, LinkedIn mais forte e entrevistas com mais preparo.'}
          </p>
          <p className="flex items-start gap-2 text-sm text-slate-500">
            <Users aria-hidden className="mt-0.5 size-4 shrink-0" />
            {en ? 'Everything here is what AceleraDev says about itself, and was not verified by Handy.' : 'Tudo aqui é o que o próprio AceleraDev diz de si; o Handy não verificou.'}
          </p>
        </div>
      </section>

      <section className="mt-20">
        <p className="text-[13px] font-medium text-slate-500">{en ? 'The community' : 'A comunidade'}</p>
        <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Built by people learning together' : 'Feito por quem aprende junto'}</h2>
        <p className="mt-3 max-w-[62ch] text-slate-600">
          {en ? 'Projects from the Acelera Dev community members. Each one opens in a new tab.' : 'Projetos de pessoas da comunidade Acelera Dev. Cada um abre em uma nova aba.'}
        </p>
        <div className="mt-8">
          <CarrosselProjetos />
        </div>
      </section>

      <section className="mt-20">
        <p className="text-[13px] font-medium text-slate-500">{en ? 'What’s inside' : 'O que tem lá dentro'}</p>
        <h2 className="mt-1.5 font-serif text-[2rem] leading-[2.375rem] text-slate-900">{en ? 'Everything in one place' : 'Tudo num só lugar'}</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map(({ Icone, titulo, texto }) => (
            <li key={titulo} className={`flex flex-col gap-3 p-6 ${CARTAO}`}>
              <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-brand-600/10 text-brand-600 [.dark_&]:text-blue-900">
                <Icone className="size-5" />
              </span>
              <span className="font-semibold text-slate-900">{titulo}</span>
              <span className="text-sm leading-6 text-slate-600">{texto}</span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-slate-600">{en ? 'Prices and dates live on the AceleraDev site.' : 'Os valores e prazos ficam no site do AceleraDev.'}</p>
        <a href={LINK_ACELERADEV} target="_blank" rel="noopener noreferrer" className={`${BOTAO} mt-3`}>
          {rotuloBotao} <ArrowUpRight aria-hidden className="size-4" />
          <span className="sr-only">{novaAba}</span>
        </a>
      </section>
    </div>
  )
}
