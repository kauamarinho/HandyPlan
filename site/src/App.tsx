import {
  AlarmClock, Calendar, CalendarClock, CalendarDays, CalendarRange, ChartPie, CodeXml, DoorOpen, FileText, Hand,
  KeyRound, ListTodo, Mic, NotebookPen, Pin, Sheet, SquareCheck, Type, type LucideIcon,
} from 'lucide-react'
import { Fragment, type CSSProperties } from 'react'
import { Rosto } from './Rosto'
import { useDigitacao, useProgresso, useRevelar } from './efeitos'

/** Endereço do produto (botões "Abrir o HandyPlan" e /app). Configurável em site/.env. */
export const APP = import.meta.env.VITE_APP_URL ?? 'http://localhost:8080'
const GITHUB = 'https://github.com/kauamarinho/HandyPlan'

/** style com variáveis CSS (--atraso, --cor…), que o tipo CSSProperties não conhece. */
const v = (estilos: Record<string, string | number>) => estilos as CSSProperties

const recursos = ['calendário', 'tarefas', 'anotações', 'voz', 'gráficos', 'handy']
const dias = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const coresRecursos = ['var(--azul-claro)', 'var(--amarelo)', 'var(--pessego)', 'var(--verde)', 'var(--lilas)', 'var(--rosa)']

// Os "cinco lugares" onde a semana costuma ficar espalhada
const espalhados: { classe: string; Icone: LucideIcon; titulo: string; linha1: string; linha2: string; x: number; y: number; r: number }[] = [
  { classe: 'agenda', Icone: CalendarDays, titulo: 'Agenda', linha1: 'Reunião 10h', linha2: 'Dentista quinta?', x: 0, y: 8, r: -5 },
  { classe: 'notas', Icone: NotebookPen, titulo: 'Bloco de notas', linha1: 'estudar inglês', linha2: 'comprar pão', x: 27, y: 0, r: 3 },
  { classe: 'lembrete', Icone: AlarmClock, titulo: 'Lembrete', linha1: 'Academia 7h', linha2: '…ou era 18h?', x: 56, y: 12, r: -2 },
  { classe: 'postit', Icone: Pin, titulo: 'Post-it', linha1: 'NÃO ESQUECER', linha2: 'prova sexta!!', x: 10, y: 54, r: 6 },
  { classe: 'planilha', Icone: Sheet, titulo: 'Planilha', linha1: 'seg · ter · qua', linha2: '— · ? · —', x: 42, y: 52, r: -3 },
]

const conversa = [
  { quem: 'voce', texto: 'Marca academia toda segunda e quarta às 7h' },
  { quem: 'handy', texto: 'Pronto! Marquei "Academia" para toda segunda e quarta, às 7h, por 1 hora.' },
  { quem: 'voce', texto: 'O que eu tenho amanhã?' },
  { quem: 'handy', texto: 'Amanhã você tem 2 tarefas: Dentista às 15h e Leitura às 20h.' },
  { quem: 'voce', texto: 'Onde tenho tempo livre esta semana?' },
  { quem: 'handy', texto: 'Quarta das 13h às 18h e sexta das 8h às 12h.' },
]

const widgets: { Icone: LucideIcon; nome: string; texto: string }[] = [
  { Icone: Calendar, nome: 'Calendário', texto: 'o mês, com as tarefas marcadas' },
  { Icone: CalendarRange, nome: 'Programação semanal', texto: 'blocos de horário da semana' },
  { Icone: SquareCheck, nome: 'Tarefas do dia', texto: 'checklist do que fazer hoje' },
  { Icone: ListTodo, nome: 'Tarefas da semana', texto: 'o que cai em cada dia' },
  { Icone: CalendarClock, nome: 'Eventos', texto: 'compromissos com hora marcada' },
  { Icone: FileText, nome: 'Anotações', texto: 'páginas em blocos, estilo Notion' },
  { Icone: ChartPie, nome: 'Gráficos', texto: 'colunas, barras, rosca, linha e radar' },
  { Icone: Type, nome: 'Texto', texto: 'texto livre, com várias fontes' },
  { Icone: Hand, nome: 'Handy', texto: 'o assistente de planejamento, num chat' },
]

const paletas = ['#2563eb', '#4f46e5', '#7c3aed', '#db2777', '#e11d48', '#ea580c', '#059669', '#0d9488', '#475569']
const humores = ['contente', 'feliz', 'triste', 'raiva', 'chorando', 'surpreso', 'apaixonado', 'sonolento']

const semana = [
  { dia: 'Seg', tarefas: [{ t: 'Academia', h: '7h', c: 'var(--verde)' }, { t: 'Reunião', h: '10h', c: 'var(--azul-claro)' }] },
  { dia: 'Ter', tarefas: [{ t: 'Inglês', h: '19h', c: 'var(--lilas)' }] },
  { dia: 'Qua', tarefas: [{ t: 'Academia', h: '7h', c: 'var(--verde)' }] },
  { dia: 'Qui', tarefas: [{ t: 'Dentista', h: '15h', c: 'var(--pessego)' }, { t: 'Leitura', h: '20h', c: 'var(--rosa)' }] },
  { dia: 'Sex', tarefas: [{ t: 'Prova', h: '9h', c: 'var(--amarelo)' }] },
]

const exemplosChat: [string, string][] = [
  ['Marca academia amanhã às 7h', 'Pronto! Marquei "Academia" para amanhã às 7h.'],
  ['O que eu tenho hoje?', 'Hoje você tem 3 tarefas: Reunião às 10h, Inglês às 19h e Leitura às 21h.'],
  ['Onde tenho tempo livre?', 'Hoje você está livre das 14h às 18h.'],
]

function Marca({ tamanho }: { tamanho: number }) {
  return (
    <>
      <img src="/handy.png" alt="" width={tamanho} height={tamanho} />
      <span>
        Handy<em>Plan</em>
      </span>
    </>
  )
}

function CabecalhoSecao({ rotulo, numero }: { rotulo: string; numero: string }) {
  return (
    <div className="cabecalho-secao">
      <span className="rotulo azul">{rotulo}</span>
      <span className="numero">{numero}</span>
    </div>
  )
}

export function App() {
  const { linha, mao } = useProgresso()
  const { digitado, resposta } = useDigitacao(exemplosChat)
  useRevelar()

  return (
    <>
      {/* progresso da rolagem: só a barra azul e a mãozinha do Handy andando nela */}
      <div className="progresso" aria-hidden="true">
        <span className="progresso-linha" ref={linha} />
        <img src="/handy.png" alt="" className="progresso-mao" width={30} height={30} ref={mao} />
      </div>

      <header className="topo">
        <div className="conteudo topo-dentro">
          <a href="/" className="marca">
            <Marca tamanho={28} />
          </a>
          <nav className="topo-links" aria-label="Seções">
            <a href="#problema">O problema</a>
            <a href="#painel">O painel</a>
            <a href="#handy">O Handy</a>
            <a href="#jeito">Do seu jeito</a>
          </nav>
          <div className="topo-acoes">
            <a className="botao pequeno" href={GITHUB} target="_blank" rel="noopener">
              GitHub ↗
            </a>
            <a className="botao pequeno cheio" href={APP}>
              Abrir o app
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ===== abertura ===== */}
        <section className="conteudo heroi">
          <p className="selo" data-revelar>
            <span className="selo-ponto" /> Planejamento semanal com um assistente · grátis e sem cadastro
          </p>

          <h1 className="titulo titulo-gigante heroi-titulo" data-revelar style={v({ '--atraso': '.05s' })}>
            Planeje a semana
            <br />
            com uma <em>mãozinha.</em>
          </h1>

          <div className="heroi-grade">
            <div data-revelar style={v({ '--atraso': '.1s' })}>
              <p className="paragrafo">
                <strong>Calendário, tarefas, eventos e anotações</strong> num painel que você monta do seu jeito. E o{' '}
                <strong>Handy</strong>, um assistente que organiza a agenda conversando com você, até por voz.
              </p>
              <div className="heroi-botoes">
                <a className="botao cheio" href={APP}>
                  Abrir o HandyPlan →
                </a>
                <a className="botao" href={GITHUB} target="_blank" rel="noopener">
                  Ver no GitHub ↗
                </a>
              </div>
              <ul className="chips">
                {['Grátis', 'Sem cadastro', 'Fale por voz', 'Instalável no celular'].map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>

            {/* conversa de exemplo, no mesmo estilo do chat do produto */}
            <div className="cartao chat-demo" data-revelar style={v({ '--atraso': '.2s' })} aria-label="Exemplo de conversa com o Handy">
              <div className="chat-cabeca">
                <img src="/handy.png" alt="" width={36} height={36} />
                <div>
                  <b>Handy</b>
                  <span>seu assistente de planejamento</span>
                </div>
              </div>
              <div className="chat-corpo">
                <p className="balao meu">
                  {digitado}
                  <span className="cursor" />
                </p>
                {resposta && <p className="balao dele resposta">{resposta}</p>}
              </div>
              <div className="chat-campo">
                <span>Fale com o Handy…</span>
                <Mic size={18} />
              </div>
            </div>
          </div>

          {/* miniatura do produto */}
          <div className="app-mini" data-revelar aria-label="Miniatura do painel do HandyPlan">
            <div className="app-mini-barra">
              <span className="app-mini-marca">
                Handy<em>Plan</em>
              </span>
              <span className="app-mini-aba ativa">Início</span>
              <span className="app-mini-aba">Planejamento</span>
              <span className="app-mini-aba">Anotações</span>
              <span className="app-mini-aba">Handy</span>
              <span className="app-mini-botao">+ Nova tarefa</span>
            </div>
            <div className="app-mini-corpo">
              <div className="app-mini-cartao">
                <p className="app-mini-titulo">
                  Calendário <span>nov 2026</span>
                </p>
                <div className="mini-mes">
                  {Array.from({ length: 35 }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: grade fixa do mês
                    <span key={i} className={[i === 11 && 'hoje', [2, 4, 9, 16, 18, 23, 25].includes(i) && 'marcado'].filter(Boolean).join(' ')}>
                      {((i + 26) % 30) + 1}
                    </span>
                  ))}
                </div>
              </div>
              <div className="app-mini-cartao">
                <p className="app-mini-titulo">
                  Programação semanal <span>02/11 – 08/11</span>
                </p>
                <div className="mini-semana">
                  {semana.map((d) => (
                    <div className="mini-dia" key={d.dia}>
                      <p>{d.dia}</p>
                      {d.tarefas.map((t) => (
                        <span className="mini-tarefa" key={t.t + t.h} style={v({ '--cor': t.c })}>
                          <b>{t.t}</b> {t.h}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== faixas ===== */}
        <div className="faixa" style={v({ '--duracao': '38s' })} aria-hidden="true">
          <div className="faixa-trilho">
            {[0, 1].map((volta) =>
              recursos.map((r, i) => (
                <Fragment key={`${volta}-${r}`}>
                  <span style={{ color: coresRecursos[i] }}>{r}</span>
                  <i className="ponto" />
                </Fragment>
              )),
            )}
          </div>
        </div>
        <div className="faixa contrario" style={v({ '--duracao': '52s' })} aria-hidden="true">
          <div className="faixa-trilho">
            {[0, 1].map((volta) =>
              dias.map((d) => (
                <Fragment key={`${volta}-${d}`}>
                  <span className="contorno">{d}</span>
                  <i className="ponto" style={{ background: 'var(--borda-forte)' }} />
                </Fragment>
              )),
            )}
          </div>
        </div>

        {/* ===== 01 o problema ===== */}
        <section className="conteudo secao" id="problema">
          <CabecalhoSecao rotulo="O problema" numero="01" />
          <h2 className="titulo titulo-secao" data-revelar>
            Sua semana mora
            <br />
            em <em>cinco lugares.</em>
          </h2>
          <div className="espalhados" aria-hidden="true">
            {espalhados.map((e, i) => (
              <div
                key={e.classe}
                className={`cartao espalhado ${e.classe}`}
                data-revelar
                style={v({ left: `${e.x}%`, top: `${e.y}%`, '--r': `${e.r}deg`, '--atraso': `${i * 0.08}s` })}
              >
                <p className="espalhado-titulo">
                  <e.Icone size={16} />
                  {e.titulo}
                </p>
                <p className="espalhado-texto">
                  {e.linha1}
                  <br />
                  <span>{e.linha2}</span>
                </p>
              </div>
            ))}
          </div>
          <p className="paragrafo" data-revelar>
            Um compromisso na agenda, a lista no bloco de notas, o lembrete no celular, a prova num post-it. Para saber o que fazer
            hoje, você abre tudo e junta as peças na cabeça.
          </p>
        </section>

        {/* ===== 02 o painel ===== */}
        <section className="conteudo secao" id="painel">
          <CabecalhoSecao rotulo="A solução" numero="02" />
          <h2 className="titulo titulo-secao" data-revelar>
            Um painel <em>só.</em>
          </h2>
          <p className="paragrafo" data-revelar>
            Cada guia é um painel com os <strong>widgets</strong> que você escolher. Arraste, redimensione, troque a ordem das guias e
            deixe as abas no topo ou na lateral.
          </p>
          <ul className="widgets">
            {widgets.map((w, i) => (
              <li key={w.nome} className="cartao widget" data-revelar style={v({ '--atraso': `${(i % 3) * 0.06}s` })}>
                <span className="widget-icone" aria-hidden="true">
                  <w.Icone size={22} />
                </span>
                <b>{w.nome}</b>
                <span>{w.texto}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ===== 03 o handy ===== */}
        <section className="conteudo secao" id="handy">
          <CabecalhoSecao rotulo="O Handy" numero="03" />
          <div className="handy-grade">
            <div>
              <h2 className="titulo titulo-secao" data-revelar>
                Fale como
                <br />
                você <em>fala.</em>
              </h2>
              <p className="paragrafo" data-revelar>
                O Handy entende pedidos em português e <strong>mexe na agenda de verdade</strong>: cria, consulta, conclui, cancela e
                remarca tarefas, e acha seus horários livres.
              </p>
              <ul className="chips" data-revelar>
                {['"muda a reunião para quinta às 10"', '"cancela o dentista"', '"organize minha semana"'].map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="cartao conversa" data-revelar>
              {conversa.map((m) => (
                <p key={m.texto} className={`balao ${m.quem === 'voce' ? 'meu' : 'dele'}`}>
                  {m.texto}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* ===== 04 voz ===== */}
        <section className="conteudo secao" id="voz">
          <CabecalhoSecao rotulo="Voz" numero="04" />
          <div className="voz-grade">
            <h2 className="titulo titulo-secao" data-revelar>
              Ou só <em>fale.</em>
            </h2>
            <div className="cartao microfone" data-revelar aria-hidden="true">
              <span className="mic-grande">
                <Mic size={30} />
              </span>
              <span className="ondas">
                {Array.from({ length: 9 }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: barras fixas
                  <i key={i} style={v({ '--i': i })} />
                ))}
              </span>
              <p>Ouvindo… “o que eu tenho hoje?”</p>
            </div>
          </div>
          <p className="paragrafo" data-revelar>
            Toque no microfone e peça. O Handy <strong>responde em voz alta</strong> e, no modo sem as mãos, volta a ouvir sozinho.
          </p>
        </section>

        {/* ===== 05 do seu jeito ===== */}
        <section className="conteudo secao" id="jeito">
          <CabecalhoSecao rotulo="Aparência" numero="05" />
          <h2 className="titulo titulo-secao" data-revelar>
            Do <em>seu</em> jeito.
          </h2>
          <div className="jeito-grade">
            <div className="cartao jeito-cartao" data-revelar>
              <b>Cores</b>
              <div className="paletas">
                {paletas.map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </div>
              <p>9 paletas, botões, fundos claros e escuros e as cores das tarefas.</p>
            </div>
            <div className="cartao jeito-cartao" data-revelar style={v({ '--atraso': '.1s' })}>
              <b>Humor do Handy</b>
              <div className="humores">
                {humores.map((h) => (
                  <Rosto key={h} humor={h} />
                ))}
              </div>
              <p>8 humores, cenários, acessórios e calçados para o mascote.</p>
            </div>
            <div className="cartao jeito-cartao" data-revelar style={v({ '--atraso': '.2s' })}>
              <b>No celular</b>
              <div className="celular">
                <span />
                <span />
                <span />
              </div>
              <p>Widgets em coluna e instalável na tela inicial, como um app.</p>
            </div>
          </div>
        </section>

        {/* ===== 06 grátis ===== */}
        <section className="conteudo secao" id="gratis">
          <CabecalhoSecao rotulo="Sem barreiras" numero="06" />
          <h2 className="titulo titulo-secao" data-revelar>
            Sem cadastro.
            <br />
            Sem <em>custo.</em>
          </h2>
          <ul className="beneficios">
            {[
              { Icone: DoorOpen, titulo: 'Abre e usa.', texto: 'Tudo fica salvo no seu navegador, sem criar conta.' },
              { Icone: KeyRound, titulo: 'Conta quando quiser.', texto: 'Ao criar uma, o que você já fez vai junto.' },
              { Icone: CodeXml, titulo: 'Código aberto.', texto: 'O projeto inteiro está no GitHub.' },
            ].map((b, i) => (
              <li key={b.titulo} className="cartao" data-revelar style={v({ '--atraso': `${i * 0.08}s` })}>
                <span className="beneficio-icone">
                  <b.Icone size={22} />
                </span>
                <b>{b.titulo}</b> {b.texto}
              </li>
            ))}
          </ul>
        </section>

        {/* ===== chamada final ===== */}
        <section className="conteudo final" data-revelar>
          <img src="/handy.png" alt="" width={96} height={96} className="final-mao" />
          <h2 className="titulo titulo-gigante">
            Comece a
            <br />
            <em>planejar.</em>
          </h2>
          <a className="botao cheio grande" href={APP}>
            Abrir o HandyPlan →
          </a>
        </section>
      </main>

      <footer className="rodape">
        <div className="conteudo rodape-dentro">
          <span className="marca">
            <Marca tamanho={22} />
          </span>
          <span className="rodape-texto">© 2026 · projeto de código aberto</span>
          <a className="rodape-texto" href={GITHUB} target="_blank" rel="noopener">
            GitHub ↗
          </a>
        </div>
      </footer>
    </>
  )
}
