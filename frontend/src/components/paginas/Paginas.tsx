import { Pagina, Secao, useData } from './Base'
import { Tecla } from '../layout/navegacao'
import { ATALHOS, ETAPAS, PASSOS, VERSOES, type TipoMudanca } from '../../lib/conteudo'
import { useIdioma, useT } from '../../lib/i18n'
import { PALETAS, SUPERFICIES } from '../../lib/aparencia'
import { TIPOS_CATALOGO } from '../../lib/catalogo'
import { MODELOS_VISIVEIS } from '../../stores/guiasStore'

// ---------- Primeiros passos ----------

export function PrimeirosPassos() {
  const t = useT()
  const idioma = useIdioma()
  const en = idioma === 'en'
  return (
    <Pagina
      titulo={t('primeirosPassos')}
      resumo={en ? 'How to set up your board: create tabs, pick components and arrange everything your way.' : 'Como montar o seu painel: criar guias, escolher componentes e arrumar tudo do seu jeito.'}
      numeros={[
        { valor: PASSOS.length, rotulo: en ? 'steps' : 'passos' },
        { valor: TIPOS_CATALOGO.length, rotulo: en ? 'components' : 'componentes' },
        { valor: MODELOS_VISIVEIS.length, rotulo: en ? 'templates' : 'modelos' },
      ]}
    >
      <Secao titulo={en ? 'Step by step' : 'Passo a passo'} resumo={en ? 'Six steps, in the order most people follow.' : 'Seis passos, na ordem em que a maioria das pessoas segue.'}>
        <ol className="space-y-7">
          {PASSOS.map((p, i) => (
            <li key={p.titulo.pt} className="flex gap-4">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900/[0.06] text-sm font-semibold tabular-nums text-slate-600">
                {i + 1}
              </span>
              <div className="min-w-0 pt-1">
                <h3 className="text-[1.0625rem] font-semibold leading-6 text-slate-900">{p.titulo[idioma]}</h3>
                <p className="mt-1 max-w-[62ch] text-sm leading-[1.375rem] text-slate-600">{p.texto[idioma]}</p>
              </div>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao titulo={en ? 'Shortcuts' : 'Atalhos'}>
        <dl className="card divide-y divide-slate-200 shadow-none">
          {ATALHOS.map((a) => (
            <div key={a.teclas.join('+')} className="flex items-center gap-4 px-5 py-3.5">
              <dt className="flex w-28 shrink-0 gap-1">
                {a.teclas.map((k) => (
                  <Tecla key={k}>{k}</Tecla>
                ))}
              </dt>
              <dd className="text-sm text-slate-700">{a.texto[idioma]}</dd>
            </div>
          ))}
        </dl>
      </Secao>
    </Pagina>
  )
}

// ---------- Novidades ----------

const SELOS: Record<TipoMudanca, { pt: string; en: string; classe: string }> = {
  novo: { pt: 'Novo', en: 'New', classe: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600' },
  melhoria: { pt: 'Melhoria', en: 'Improved', classe: 'border-brand-500/30 bg-brand-500/10 text-brand-700' },
}

export function Novidades() {
  const t = useT()
  const idioma = useIdioma()
  const en = idioma === 'en'
  const data = useData()
  const total = VERSOES.reduce((n, v) => n + v.mudancas.length, 0)
  return (
    <Pagina
      titulo={t('novidades')}
      resumo={en ? 'Everything that changed, version by version.' : 'Tudo o que mudou, versão a versão.'}
      numeros={[
        { valor: VERSOES[0].versao, rotulo: en ? 'current version' : 'versão atual' },
        { valor: VERSOES.length, rotulo: en ? 'versions' : 'versões' },
        { valor: total, rotulo: en ? 'changes' : 'mudanças' },
      ]}
    >
      {VERSOES.map((v, i) => (
        <article key={v.versao} className="pt-14 grid gap-x-10 gap-y-4 md:grid-cols-[150px_minmax(0,1fr)]">
          <div>
            <p className="font-serif text-[2.5rem] leading-[2.75rem] tabular-nums text-slate-900">{v.versao}</p>
            <p className="mt-1 text-xs text-slate-500">{data(v.data)}</p>
            {i === 0 && <span className="mt-2 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">{en ? 'Current' : 'Atual'}</span>}
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-[1.625rem] leading-8 text-slate-900">{v.titulo[idioma]}</h2>
            <p className="mt-1.5 max-w-[58ch] text-slate-600">{v.resumo[idioma]}</p>
            <ul className="card mt-5 divide-y divide-slate-200 shadow-none">
              {v.mudancas.map((m) => (
                <li key={m.texto.pt} className="flex items-center gap-4 px-5 py-3">
                  <span className={`w-[4.5rem] shrink-0 rounded-full border px-2 py-0.5 text-center text-[11px] font-semibold ${SELOS[m.tipo].classe}`}>{SELOS[m.tipo][idioma]}</span>
                  <span className="text-sm text-slate-800">{m.texto[idioma]}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </Pagina>
  )
}

// ---------- Roadmap ----------

export function Roadmap() {
  const t = useT()
  const idioma = useIdioma()
  const en = idioma === 'en'
  return (
    <Pagina
      titulo={t('roadmap')}
      resumo={en ? 'What is still coming for you: your account, then plugins to use Handy from Google Calendar, Telegram and e-mail.' : 'O que ainda vem para você: primeiro a sua conta, depois os plugins para usar o Handy pelo Google Agenda, pelo Telegram e pelo e-mail.'}
      numeros={[
        { valor: VERSOES[0].versao, rotulo: en ? 'current version' : 'versão atual' },
        { valor: TIPOS_CATALOGO.length, rotulo: en ? 'components today' : 'componentes hoje' },
        { valor: ETAPAS.length, rotulo: en ? 'stages ahead' : 'etapas à frente' },
      ]}
    >
      {ETAPAS.map((e) => (
        <article key={e.versao} className="pt-14 grid gap-x-10 gap-y-4 md:grid-cols-[150px_minmax(0,1fr)]">
          <div>
            <p className="font-serif text-[2.5rem] leading-[2.75rem] tabular-nums text-slate-900">{e.versao}</p>
            <span className="mt-2 inline-flex rounded-full border border-slate-300 bg-slate-900/[0.06] px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {e.estado === 'proximo' ? (en ? 'Next' : 'Próximo') : en ? 'Planned' : 'Planejado'}
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-[1.625rem] leading-8 text-slate-900">{e.titulo[idioma]}</h2>
            <p className="mt-1.5 text-slate-600">{e.resumo[idioma]}</p>
            <dl className="card mt-5 divide-y divide-slate-200 shadow-none">
              {e.itens.map((it) => (
                <div key={it.nome.pt} className="grid gap-x-6 gap-y-1 px-5 py-3.5 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <dt className="text-sm font-semibold text-slate-900">{it.nome[idioma]}</dt>
                  <dd className="text-sm text-slate-700">{it.texto[idioma]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </article>
      ))}
    </Pagina>
  )
}

/** Números do Início (ficam aqui para o Início não precisar conhecer a aparência). */
export const TOTAIS = {
  componentes: TIPOS_CATALOGO.length,
  modelos: MODELOS_VISIVEIS.length,
  paletas: Object.keys(PALETAS).length,
  fundos: Object.keys(SUPERFICIES).length,
}
