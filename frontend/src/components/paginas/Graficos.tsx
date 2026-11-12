import { ArrowRight, Check, TrendingDown, TrendingUp, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { CARTAO, Pagina, Secao } from './Base'
import { CONJUNTOS_CORES } from '../../lib/aparencia'
import { irPara } from '../../lib/rota'
import { Barras, Colunas, Linha, Rosca, useCores, type Item } from '../../widgets/graficos'

/*
 * Página dos gráficos: as mesmas formas usadas nos componentes de atividades, com dados de exemplo
 * de uma rotina de planejamento, e uma explicação curta de como ler cada uma.
 */

const itens = (pares: [string, number][]): Item[] => pares.map(([rotulo, valor]) => ({ chave: rotulo, rotulo, nome: rotulo, valor }))

const POR_DIA = itens([['Seg', 6], ['Ter', 8], ['Qua', 5], ['Qui', 9], ['Sex', 7], ['Sáb', 3], ['Dom', 2]])
const SEMANA_ANTERIOR = [5, 6, 6, 7, 8, 4, 1]
const POR_ATIVIDADE = itens([['Estudo', 14], ['Trabalho', 11], ['Treino', 8], ['Leitura', 5], ['Casa', 3]])
const POR_SITUACAO = itens([['Concluídas', 28], ['Em andamento', 7], ['Pendentes', 5]])
/** hora do dia × minutos de duração; grupo 0 = manhã/tarde, 1 = noite */
const PONTOS: { hora: number; minutos: number; grupo: 0 | 1 }[] = [
  { hora: 7, minutos: 60, grupo: 0 }, { hora: 8, minutos: 45, grupo: 0 }, { hora: 9, minutos: 90, grupo: 0 }, { hora: 10, minutos: 50, grupo: 0 },
  { hora: 11, minutos: 30, grupo: 0 }, { hora: 14, minutos: 75, grupo: 0 }, { hora: 15, minutos: 60, grupo: 0 }, { hora: 16, minutos: 40, grupo: 0 },
  { hora: 19, minutos: 35, grupo: 1 }, { hora: 20, minutos: 25, grupo: 1 }, { hora: 21, minutos: 20, grupo: 1 }, { hora: 22, minutos: 15, grupo: 1 },
]

const FORMAS = [
  { id: 'barras', tarefa: 'Comparar quantidades', nome: 'Barras', texto: 'Do maior ao menor, entre atividades ou dias. Começam sempre no zero.' },
  { id: 'linhas', tarefa: 'Mostrar tendência', nome: 'Linhas', texto: 'Como algo muda no tempo. O período anterior entra em cinza, para comparar.' },
  { id: 'rosca', tarefa: 'Parte do todo', nome: 'Rosca', texto: 'A proporção de relance, com poucas fatias. Valores próximos pedem barras.' },
  { id: 'dispersao', tarefa: 'Relação entre medidas', nome: 'Dispersão', texto: 'Duas grandezas por item: grupos, padrões e pontos fora da curva.' },
  { id: 'indicadores', tarefa: 'Um número que importa', nome: 'Indicadores', texto: 'O valor de agora, a variação e a tendência. O número é o gráfico.' },
] as const

const SECOES = [{ id: 'exemplo', rotulo: 'Exemplo' }, { id: 'qual', rotulo: 'Qual gráfico' }, ...FORMAS.map((f) => ({ id: f.id, rotulo: f.nome })), { id: 'onde', rotulo: 'Onde aparecem' }]

export function PaginaGraficos({ secao }: { secao?: string }) {
  // #/graficos/rosca abre a página já na seção da rosca
  useEffect(() => {
    if (secao) document.getElementById(secao)?.scrollIntoView({ block: 'start' })
  }, [secao])

  return (
    <Pagina
      largura="larga"
      sobre="Gráficos"
      titulo="Gráficos"
      resumo="Dados que se leem de relance. Marcas finas, uma cor por papel e rótulos só onde importam. Aqui está cada forma de gráfico do Handy e como ler cada uma."
      numeros={[
        { valor: FORMAS.length, rotulo: 'formas' },
        { valor: 13, rotulo: 'cores por conjunto' },
        { valor: Object.keys(CONJUNTOS_CORES).length, rotulo: 'conjuntos de cores' },
      ]}
      secoes={SECOES}
    >
      <Secao id="exemplo" titulo="Exemplo" resumo="Uma semana de planejamento contada em gráficos. Os números desta página são de exemplo; nos seus componentes entram os seus dados.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Indicador rotulo="Tarefas concluídas" valor="28" variacao="+12%" serie={[3, 4, 3, 5, 4, 5, 4]} />
          <Indicador rotulo="Dias com tarefa" valor="6 de 7" variacao="+1 dia" serie={[4, 5, 5, 6, 5, 6, 6]} />
          <Indicador rotulo="Tempo planejado" valor="31 h" variacao="+2,5 h" serie={[22, 26, 25, 28, 27, 30, 31]} />
          <Indicador rotulo="Pendências" valor="5" variacao="−3" queda serie={[9, 8, 8, 7, 6, 6, 5]} />
        </div>
        <Cartao titulo="Tarefas por dia" sub="Esta semana · comparada com a anterior" className="mt-3" altura="h-64" legenda={<Legenda />}>
          <Linha itens={POR_DIA} anterior={SEMANA_ANTERIOR} />
        </Cartao>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <Cartao titulo="Atividades mais feitas" sub="30 dias" altura="h-52">
            <Barras itens={POR_ATIVIDADE} formatar={(v) => `${v}×`} />
          </Cartao>
          <Cartao titulo="Tarefas por situação" sub="30 dias" altura="h-52">
            <Rosca itens={POR_SITUACAO} />
          </Cartao>
        </div>
      </Secao>

      <Secao id="qual" titulo="Qual gráfico usar" resumo="Escolha pela pergunta que você quer responder, antes de pensar em cor.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FORMAS.map((f) => (
            <li key={f.id} className="flex">
              <button type="button" onClick={() => irPara('graficos', f.id)} className={`group flex w-full flex-col overflow-hidden text-left transition-colors hover:border-slate-400 ${CARTAO}`}>
                <span aria-hidden className="flex h-28 items-center justify-center bg-slate-900/[0.05]">
                  <Previa forma={f.id} />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-[13px] text-slate-500">{f.tarefa}</span>
                  <span className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
                    {f.nome} <ArrowRight className="size-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-2 text-sm leading-[1.375rem] text-slate-600">{f.texto}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Secao>

      <Forma
        id="barras"
        titulo="Barras"
        resumo="Para comparar quantidades. O olho compara comprimentos com precisão, desde que todas as barras saiam do mesmo zero."
        ler={['Cada barra é um item; o comprimento é a quantidade.', 'O valor vem escrito na ponta da barra, então você não precisa ler o eixo.', 'Deitadas, quando os nomes são longos (atividades). Em pé, quando há uma ordem natural (dias da semana).']}
        faca="Ordene do maior para o menor quando a ordem não for de tempo."
        evite="Não corte o eixo: uma barra que não começa no zero exagera a diferença."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          <Cartao titulo="Atividades mais feitas" sub="Barras deitadas" altura="h-52">
            <Barras itens={POR_ATIVIDADE} formatar={(v) => `${v}×`} />
          </Cartao>
          <Cartao titulo="Tarefas por dia" sub="Colunas" altura="h-52">
            <Colunas itens={POR_DIA} />
          </Cartao>
        </div>
      </Forma>

      <Forma
        id="linhas"
        titulo="Linhas"
        resumo="Para mostrar como algo muda ao longo do tempo. O que importa é a direção, não cada ponto."
        ler={['A linha colorida é o período atual; o ponto marca o valor mais recente.', 'A linha cinza é o período anterior: quando a colorida está acima, você fez mais do que antes.', 'As linhas de grade dão a escala; a mais forte, embaixo, é o zero.']}
        faca="Use quando houver uma sequência no tempo: dias, semanas, meses."
        evite="Não ligue por linha itens sem ordem (atividades, por exemplo): a inclinação não significaria nada."
      >
        <Cartao titulo="Tarefas por dia" sub="Esta semana · comparada com a anterior" altura="h-64" legenda={<Legenda />}>
          <Linha itens={POR_DIA} anterior={SEMANA_ANTERIOR} />
        </Cartao>
      </Forma>

      <Forma
        id="rosca"
        titulo="Rosca"
        resumo="Para mostrar a parte de cada item no todo. Funciona com poucas fatias e diferenças claras."
        ler={['O anel inteiro é o total, escrito no centro.', 'Cada fatia é um item; o tamanho é a proporção dele.', 'A legenda ao lado traz o valor exato e a porcentagem de cada fatia.']}
        faca="Use até seis fatias. Junte o resto em “Outros”."
        evite="Fatias de tamanho parecido são difíceis de comparar em círculo: prefira barras."
      >
        <Cartao titulo="Tarefas por situação" sub="30 dias" altura="h-56" className="max-w-[640px]">
          <Rosca itens={POR_SITUACAO} />
        </Cartao>
      </Forma>

      <Forma
        id="dispersao"
        titulo="Dispersão"
        resumo="Para ver a relação entre duas medidas. Cada ponto é um item, posicionado pelas duas ao mesmo tempo."
        ler={['Cada ponto é uma tarefa: quanto mais à direita, mais tarde no dia; quanto mais alto, mais longa.', 'Pontos que formam uma faixa indicam relação: aqui, as tarefas da noite são mais curtas.', 'Um ponto longe dos outros é um caso fora do padrão, que vale olhar.']}
        faca="Use cor para separar no máximo dois ou três grupos."
        evite="Com poucos itens (menos de dez) uma lista simples conta a história melhor."
      >
        <Cartao titulo="Duração das tarefas pela hora do dia" sub="Cada ponto é uma tarefa" altura="h-64" legenda={<LegendaGrupos />}>
          <Dispersao />
        </Cartao>
      </Forma>

      <Forma
        id="indicadores"
        titulo="Indicadores"
        resumo="Quando um número sozinho responde à pergunta. Ele mostra o valor de agora, quanto mudou e para onde está indo."
        ler={['O número grande é o valor atual.', 'A seta e a porcentagem comparam com o período anterior: verde quando melhorou, vermelho quando piorou.', 'A linha pequena é a tendência dos últimos dias, sem eixo: só o desenho.']}
        faca="Use para o que você quer conferir todo dia, de relance."
        evite="Não empilhe mais de quatro: com muitos números, nenhum se destaca."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Indicador rotulo="Tarefas concluídas" valor="28" variacao="+12%" serie={[3, 4, 3, 5, 4, 5, 4]} />
          <Indicador rotulo="Pendências" valor="5" variacao="−3" queda serie={[9, 8, 8, 7, 6, 6, 5]} />
        </div>
      </Forma>

      <Secao id="onde" titulo="Onde aparecem" resumo="Os componentes de análise usam estas formas com os seus dados. Em cada um, o seletor ao lado do período troca a forma do gráfico.">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary h-10 bg-transparent" onClick={() => irPara('componentes', 'atividades')}>
            Atividades mais feitas <ArrowRight aria-hidden className="size-4" />
          </button>
          <button type="button" className="btn-secondary h-10 bg-transparent" onClick={() => irPara('componentes', 'diasAtivos')}>
            Dias com mais atividades <ArrowRight aria-hidden className="size-4" />
          </button>
          <button type="button" className="btn-secondary h-10 bg-transparent" onClick={() => irPara('cores')}>
            Cores dos gráficos <ArrowRight aria-hidden className="size-4" />
          </button>
        </div>
      </Secao>
    </Pagina>
  )
}

/** Cartão de gráfico: título, subtítulo, legenda opcional e o gráfico numa altura fixa. */
function Cartao({ titulo, sub, altura, legenda, className = '', children }: { titulo: string; sub: string; altura: string; legenda?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <figure className={`p-5 ${CARTAO} ${className}`}>
      <figcaption>
        <span className="block text-[0.9375rem] font-semibold text-slate-900">{titulo}</span>
        <span className="block text-[13px] text-slate-500">{sub}</span>
      </figcaption>
      {legenda && <div className="mt-3">{legenda}</div>}
      <div className={`mt-3 flex flex-col ${altura}`}>{children}</div>
    </figure>
  )
}

function Legenda() {
  const cor = useCores()
  return (
    <span className="flex gap-4 text-xs text-slate-600">
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: cor(0) }} /> Esta semana
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-3 rounded-full bg-slate-400" /> Semana anterior
      </span>
    </span>
  )
}

function LegendaGrupos() {
  const cor = useCores()
  return (
    <span className="flex gap-4 text-xs text-slate-600">
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full" style={{ backgroundColor: cor(0) }} /> Manhã e tarde
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full" style={{ backgroundColor: cor(7) }} /> Noite
      </span>
    </span>
  )
}

/** Seção de uma forma de gráfico: o exemplo, como ler e o que fazer ou evitar. */
function Forma({ id, titulo, resumo, ler, faca, evite, children }: { id: string; titulo: string; resumo: string; ler: string[]; faca: string; evite: string; children: ReactNode }) {
  return (
    <Secao id={id} titulo={titulo} resumo={resumo}>
      {children}
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className={`p-6 ${CARTAO}`}>
          <h3 className="text-sm font-semibold text-slate-900">Como ler</h3>
          <ol className="mt-3 space-y-2.5">
            {ler.map((l, i) => (
              <li key={l} className="flex gap-3 text-sm leading-[1.375rem] text-slate-600">
                <span aria-hidden className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-slate-900/[0.06] text-[11px] font-semibold tabular-nums text-slate-600">
                  {i + 1}
                </span>
                {l}
              </li>
            ))}
          </ol>
        </div>
        <div className={`flex flex-col justify-center gap-4 p-6 ${CARTAO}`}>
          <p className="flex gap-2.5 text-sm leading-[1.375rem] text-slate-600">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            <span>
              <strong className="font-semibold text-slate-900">Faça.</strong> {faca}
            </span>
          </p>
          <p className="flex gap-2.5 text-sm leading-[1.375rem] text-slate-600">
            <X aria-hidden className="mt-0.5 size-4 shrink-0 text-red-500" />
            <span>
              <strong className="font-semibold text-slate-900">Evite.</strong> {evite}
            </span>
          </p>
        </div>
      </div>
    </Secao>
  )
}

/** Indicador: rótulo, valor, variação contra o período anterior e a tendência numa linha sem eixo. */
function Indicador({ rotulo, valor, variacao, serie, queda = false }: { rotulo: string; valor: string; variacao: string; serie: number[]; queda?: boolean }) {
  const cor = useCores()
  const min = Math.min(...serie)
  const max = Math.max(...serie)
  const pontos = serie.map((v, i) => [(i / (serie.length - 1)) * 96 + 2, 22 - ((v - min) / (max - min || 1)) * 20] as const)
  const fim = pontos[pontos.length - 1]
  // Aqui toda variação mostrada é uma melhora (mais feito ou menos pendente); a seta indica o sentido
  return (
    <div className={`p-5 ${CARTAO}`}>
      <p className="text-[13px] font-medium text-slate-600">{rotulo}</p>
      <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-tight tabular-nums text-slate-900">{valor}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
        <span className="flex items-center gap-1 font-semibold text-emerald-600">
          {queda ? <TrendingDown aria-hidden className="size-3.5" /> : <TrendingUp aria-hidden className="size-3.5" />}
          {variacao}
        </span>
        vs. semana anterior
      </p>
      <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-3 h-8 w-full overflow-visible">
        <path d={pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')} fill="none" className="stroke-slate-400" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <circle cx={fim[0]} cy={fim[1]} r="2.2" fill={cor(0)} />
      </svg>
    </div>
  )
}

/** Dispersão: hora do dia no eixo horizontal, duração no vertical. */
function Dispersao() {
  const cor = useCores()
  const horas = [6, 10, 14, 18, 22]
  const minutos = [120, 90, 60, 30, 0]
  const x = (h: number) => ((h - 6) / 16) * 100
  const y = (m: number) => 100 - (m / 120) * 100
  return (
    <div className="flex min-h-0 flex-1 gap-2.5 pt-2">
      <div className="flex shrink-0 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-500">
        {minutos.map((m) => (
          <span key={m} className="flex h-0 items-center justify-end">
            {m} min
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 border-l border-slate-400">
          <div className="absolute inset-0 flex flex-col justify-between">
            {minutos.map((m, i) => (
              <span key={m} className={`h-px ${i === minutos.length - 1 ? 'bg-slate-400' : 'bg-slate-200'}`} />
            ))}
          </div>
          {PONTOS.map((p) => (
            <span
              key={`${p.hora}-${p.minutos}`}
              title={`${p.hora}h · ${p.minutos} min`}
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
              style={{ left: `${x(p.hora)}%`, top: `${y(p.minutos)}%`, backgroundColor: cor(p.grupo ? 7 : 0) }}
            />
          ))}
        </div>
        <div className="relative h-6">
          {horas.map((h) => (
            <span key={h} className="absolute top-1.5 -translate-x-1/2 text-[11px] leading-none tabular-nums text-slate-500" style={{ left: `${x(h)}%` }}>
              {h}h
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Desenho pequeno de cada forma, para os cartões de "Qual gráfico usar". */
function Previa({ forma }: { forma: (typeof FORMAS)[number]['id'] }) {
  const cor = useCores()
  const c = cor(0)
  if (forma === 'barras')
    return (
      <svg aria-hidden="true" viewBox="0 0 120 72" className="h-[72px]">
        {[30, 44, 36, 54, 62, 48, 68].map((h, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: desenho fixo
          <rect key={i} x={10 + i * 15} y={70 - h} width="8" height={h} rx="2" fill={c} />
        ))}
        <line x1="4" y1="70.5" x2="116" y2="70.5" className="stroke-slate-400" />
      </svg>
    )
  if (forma === 'linhas')
    return (
      <svg aria-hidden="true" viewBox="0 0 120 72" className="h-[72px]" fill="none">
        <path d="M6 52 L26 46 L46 48 L66 38 L86 34 L114 28" className="stroke-slate-400" strokeWidth="1.5" />
        <path d="M6 48 L26 40 L46 43 L66 28 L86 22 L114 10" stroke={c} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="114" cy="10" r="3.5" fill={c} />
        <line x1="4" y1="70.5" x2="116" y2="70.5" className="stroke-slate-400" />
      </svg>
    )
  if (forma === 'rosca')
    return (
      <svg aria-hidden="true" viewBox="0 0 42 42" className="h-[72px] -rotate-90">
        <circle cx="21" cy="21" r="15.915" fill="none" stroke={c} strokeWidth="5" strokeDasharray="52 48" />
        <circle cx="21" cy="21" r="15.915" fill="none" stroke={cor(1)} strokeWidth="5" strokeDasharray="26 74" strokeDashoffset="-54" />
        <circle cx="21" cy="21" r="15.915" fill="none" stroke={cor(9)} strokeWidth="5" strokeDasharray="18 82" strokeDashoffset="-82" />
      </svg>
    )
  if (forma === 'dispersao')
    return (
      <svg aria-hidden="true" viewBox="0 0 120 72" className="h-[72px]">
        <path d="M8 4 V68 H116" fill="none" className="stroke-slate-400" />
        {[[20, 52], [30, 44], [38, 48], [50, 34], [58, 38], [70, 26], [82, 20], [96, 14]].map(([x, y], i) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill={i % 3 === 1 ? cor(7) : c} />
        ))}
      </svg>
    )
  return (
    <span className="flex flex-col items-start">
      <span className="text-2xl font-semibold tracking-tight text-slate-900">28</span>
      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
        <TrendingUp className="size-3.5" /> +12%
      </span>
    </span>
  )
}
