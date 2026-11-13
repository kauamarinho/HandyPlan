import { Pagina, useData } from './Base'
import { ETAPAS, VERSOES, type TipoMudanca } from '../../lib/conteudo'
import { useIdioma, useT } from '../../lib/i18n'
import { PALETAS, SUPERFICIES } from '../../lib/aparencia'
import { TIPOS_CATALOGO } from '../../lib/catalogo'
import { MODELOS_VISIVEIS } from '../../stores/guiasStore'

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
