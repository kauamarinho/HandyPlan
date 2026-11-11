import { ArrowDownRight, ArrowUpRight, ChartLine, ChartPie, Plus, Receipt, TrendingDown, TrendingUp, Wallet, X } from 'lucide-react'
import { useState } from 'react'
import { Widget } from '../components/Widget'
import { Vazio } from '../components/ui/Estados'
import { Segmentado } from '../components/ui/Segmentado'
import { paraISODia } from '../lib/datas'
import { CATEGORIAS_FINANCAS, chaveMes, nomeMes, reais, reaisCurto, useFinancasStore, useMes, type TipoLancamento } from '../stores/financasStore'
import { Linha, Rosca, useCores, type Item } from './graficos'

/*
 * Componentes de finanças pessoais. Todos leem os mesmos lançamentos (stores/financasStore):
 * lance uma vez em "Lançamentos" e o resumo, as categorias e o fluxo acompanham.
 */

interface Props {
  className?: string
}

// ---------- Resumo do mês ----------

function Indicador({ rotulo, valor, anterior, bomQuandoSobe, destaque = false }: { rotulo: string; valor: number; anterior: number; bomQuandoSobe: boolean; destaque?: boolean }) {
  const dif = valor - anterior
  const subiu = dif > 0
  const bom = dif === 0 ? null : subiu === bomQuandoSobe
  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 p-4">
      <p className="truncate text-[13px] font-medium text-slate-600">{rotulo}</p>
      <p className={`mt-1 truncate font-semibold leading-9 tracking-tight tabular-nums text-slate-900 ${destaque ? 'text-[1.75rem]' : 'text-2xl'}`}>{reais(valor)}</p>
      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
        {dif !== 0 && (
          <span className={`flex shrink-0 items-center gap-1 font-semibold ${bom ? 'text-emerald-600' : 'text-red-500'}`}>
            {subiu ? <TrendingUp aria-hidden className="size-3.5" /> : <TrendingDown aria-hidden className="size-3.5" />}
            {reaisCurto(Math.abs(dif))}
          </span>
        )}
        <span className="truncate">{dif === 0 ? 'igual ao mês anterior' : 'vs. mês anterior'}</span>
      </p>
    </div>
  )
}

/** Saldo, receitas e despesas do mês, cada um comparado com o mês anterior. */
export function FinResumo({ className = '' }: Props) {
  const mes = useMes(chaveMes())
  const antes = useMes(chaveMes(-1))
  return (
    <Widget icone={<Wallet />} titulo="Resumo financeiro" subtitulo={`${nomeMes(chaveMes(), 'long')} · ${mes.quantidade} ${mes.quantidade === 1 ? 'lançamento' : 'lançamentos'}`} className={className}>
      <div className="flex flex-wrap gap-2.5 pb-1">
        <Indicador destaque rotulo="Saldo do mês" valor={mes.saldo} anterior={antes.saldo} bomQuandoSobe />
        <Indicador rotulo="Receitas" valor={mes.receitas} anterior={antes.receitas} bomQuandoSobe />
        <Indicador rotulo="Despesas" valor={mes.despesas} anterior={antes.despesas} bomQuandoSobe={false} />
      </div>
    </Widget>
  )
}

// ---------- Lançamentos ----------

/** Entrada e lista de receitas e despesas. É daqui que os outros componentes de finanças tiram os números. */
export function FinLancamentos({ className = '' }: Props) {
  const lancamentos = useFinancasStore((s) => s.lancamentos)
  const [aberto, setAberto] = useState(false)
  const [tipo, setTipo] = useState<TipoLancamento>('despesa')
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [categoria, setCategoria] = useState(CATEGORIAS_FINANCAS.despesa[0])
  const [data, setData] = useState(() => paraISODia(new Date()))
  const ordenados = [...lancamentos].sort((a, b) => b.data.localeCompare(a.data))
  const numero = Number(valor.replace(',', '.'))
  const valido = descricao.trim() !== '' && numero > 0 && data !== ''

  function trocarTipo(t: TipoLancamento) {
    setTipo(t)
    setCategoria(CATEGORIAS_FINANCAS[t][0])
  }

  function salvar() {
    if (!valido) return
    useFinancasStore.getState().adicionar({ tipo, descricao: descricao.trim(), valor: Math.round(numero * 100) / 100, categoria, data })
    setDescricao('')
    setValor('')
  }

  return (
    <Widget
      icone={<Receipt />}
      titulo="Lançamentos"
      subtitulo={lancamentos.length ? `${lancamentos.length} no total` : 'Receitas e despesas'}
      className={className}
      preencher
      acao={
        <button
          type="button"
          aria-expanded={aberto}
          onClick={() => setAberto((a) => !a)}
          className={`flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition ${aberto ? 'bg-slate-900/[0.07] text-slate-900' : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'}`}
        >
          <Plus aria-hidden className={`size-3.5 transition-transform ${aberto ? 'rotate-45' : ''}`} /> Lançar
        </button>
      }
    >
      {aberto && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            salvar()
          }}
          className="mb-3 shrink-0 space-y-2 rounded-2xl border border-slate-200 p-3"
        >
          <Segmentado
            rotulo="Tipo de lançamento"
            tamanho="m"
            valor={tipo}
            onChange={trocarTipo}
            opcoes={[
              { valor: 'despesa', rotulo: 'Despesa' },
              { valor: 'receita', rotulo: 'Receita' },
            ]}
            className="[&>div]:grid [&>div]:grid-cols-2"
          />
          <input aria-label="Descrição" className="input" placeholder="Descrição (ex.: mercado)" maxLength={80} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Valor em reais" className="input" inputMode="decimal" placeholder="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ''))} />
            <input aria-label="Data" className="input" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <select aria-label="Categoria" className="input min-w-0 flex-1" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS_FINANCAS[tipo].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button type="submit" className="btn-primary shrink-0" disabled={!valido}>
              Salvar
            </button>
          </div>
        </form>
      )}

      {ordenados.length === 0 ? (
        <Vazio icone={<Receipt className="text-slate-400" />} titulo="Nenhum lançamento" texto="Use “Lançar” para registrar a primeira receita ou despesa." />
      ) : (
        <ul className="-mr-2 min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto pr-2">
          {ordenados.map((l) => (
            <li key={l.id} className="group flex items-center gap-3 py-2.5">
              <span aria-hidden className={`flex size-8 shrink-0 items-center justify-center rounded-full ${l.tipo === 'receita' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500'}`}>
                {l.tipo === 'receita' ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">{l.descricao}</span>
                <span className="block truncate text-xs text-slate-500">
                  {l.categoria} · {new Date(`${l.data}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')}
                </span>
              </span>
              <span className={`shrink-0 text-sm font-semibold tabular-nums ${l.tipo === 'receita' ? 'text-emerald-600' : 'text-slate-900'}`}>
                {l.tipo === 'receita' ? '+' : '−'} {reais(l.valor)}
              </span>
              <button
                type="button"
                aria-label={`Remover ${l.descricao}`}
                onClick={() => useFinancasStore.getState().excluir(l.id)}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  )
}

// ---------- Despesas por categoria ----------

/** Para onde o dinheiro do mês foi: cada fatia é uma categoria de despesa. */
export function FinCategorias({ className = '' }: Props) {
  const mes = useMes(chaveMes())
  // Até cinco fatias; o resto se junta em "Outras", para a rosca continuar legível
  const principais = mes.categorias.slice(0, 5)
  const resto = mes.categorias.slice(5).reduce((t, [, v]) => t + v, 0)
  const itens: Item[] = [...principais, ...(resto > 0 ? [['Outras', resto] as [string, number]] : [])].map(([nome, v]) => ({ chave: nome, rotulo: nome, nome, valor: Math.round(v) }))
  return (
    <Widget icone={<ChartPie />} titulo="Despesas por categoria" subtitulo={`${nomeMes(chaveMes(), 'long')} · em reais`} className={className} preencher>
      {itens.length === 0 ? (
        <Vazio icone={<ChartPie className="text-slate-400" />} titulo="Sem despesas neste mês" texto="Elas aparecem aqui conforme você lança." />
      ) : (
        <Rosca itens={itens} formatar={reaisCurto} />
      )}
    </Widget>
  )
}

// ---------- Fluxo dos últimos meses ----------

/** Receitas (linha colorida) e despesas (linha cinza) dos últimos seis meses. */
export function FinFluxo({ className = '' }: Props) {
  const lancamentos = useFinancasStore((s) => s.lancamentos)
  const cor = useCores()
  const meses = [-5, -4, -3, -2, -1, 0].map((n) => chaveMes(n))
  const soma = (m: string, tipo: TipoLancamento) => Math.round(lancamentos.filter((l) => l.tipo === tipo && l.data.startsWith(m)).reduce((t, l) => t + l.valor, 0))
  const receitas: Item[] = meses.map((m) => ({ chave: m, rotulo: nomeMes(m), nome: `Receitas de ${nomeMes(m, 'long')}`, valor: soma(m, 'receita') }))
  const despesas = meses.map((m) => soma(m, 'despesa'))
  const vazio = lancamentos.length === 0
  return (
    <Widget icone={<ChartLine />} titulo="Fluxo de caixa" subtitulo="Últimos 6 meses · em reais" className={className} preencher>
      {vazio ? (
        <Vazio icone={<ChartLine className="text-slate-400" />} titulo="Sem dados ainda" texto="Com alguns lançamentos, o fluxo mês a mês aparece aqui." />
      ) : (
        <>
          <p className="flex shrink-0 gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: cor(0) }} /> Receitas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 rounded-full bg-slate-400" /> Despesas
            </span>
          </p>
          <Linha itens={receitas} anterior={despesas} formatar={reaisCurto} />
        </>
      )}
    </Widget>
  )
}
