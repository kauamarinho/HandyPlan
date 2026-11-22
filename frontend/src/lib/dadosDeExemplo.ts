/**
 * Dados de exemplo para quem entra como visitante: o app abre cheio (agenda, finanças, tabelas, contatos, listas e
 * códigos) para a pessoa entender o site. Quando ela deixa de ser visitante (cria a conta), tudo some.
 *
 * Usa o mesmo caminho do app: as ações dos stores (que gravam por usuário e sincronizam com o servidor) e a API de
 * tarefas. Nada é gravado direto no localStorage nem no banco.
 *
 * Nunca sobrescreve dado real: só entra em visitante novo e vazio, e nos widgets das guias dele só preenche o que está
 * vazio. O que criou fica anotado (ids) em exemplosStore, e é por esse registro que a remoção apaga exatamente isso.
 */
import { toast } from 'sonner'
import { api } from '../api/client'
import { removerConteudoDosWidgets } from './armazenamentoUsuario'
import { paraISODia, somarDias } from './datas'
import { idLocal as idQuadro, type Quadro } from './kanban'
import { adicionarItem, matrizPadrao, type Matriz } from './matriz'
import { tabelaPadrao, type Tabela } from './tabela'
import { useBlocosStore, type ItemLista, type Topico } from '../stores/blocosStore'
import { useContatosStore } from '../stores/contatosStore'
import { useDiagramasStore } from '../stores/diagramasStore'
import { useEventosStore } from '../stores/eventosStore'
import { type RegistroDeExemplo, useExemplosStore } from '../stores/exemplosStore'
import { useFinancasStore } from '../stores/financasStore'
import { useFixasStore } from '../stores/fixasStore'
import { novoId, useGuiasStore, type TipoWidget } from '../stores/guiasStore'
import { useKanbanStore, useMatrizStore } from '../stores/quadrosStore'
import { useTabelasStore } from '../stores/tabelasStore'
import { useTextosStore } from '../stores/textosStore'
import { useCodigosStore } from '../widgets/Codigo'

type Registro = RegistroDeExemplo

const vazio = (): Registro => ({ guias: [], widgets: [], eventos: [], lancamentos: [], fixas: [], tarefas: [] })

const lerRegistro = (): Registro | null => useExemplosStore.getState().registro
const gravarRegistro = (r: Registro) => useExemplosStore.getState().definir({ registro: { ...r } })

const dia = (n: number) => paraISODia(somarDias(new Date(), n))
function momento(n: number, hora: number, min = 0): Date {
  const d = somarDias(new Date(), n)
  d.setHours(hora, min, 0, 0)
  return d
}

// ---------- Conteúdo dos widgets ----------

export function tabelaDeExemplo(): Tabela {
  const base = tabelaPadrao()
  const colunas = [
    { id: 'nome', nome: 'Etapa', tipo: 'texto' as const },
    { id: 'status', nome: 'Status', tipo: 'status' as const, opcoes: base.colunas[1].opcoes },
    { id: 'data', nome: 'Prazo', tipo: 'data' as const },
    { id: 'horas', nome: 'Horas', tipo: 'numero' as const },
    { id: 'feito', nome: 'Revisado', tipo: 'caixa' as const },
  ]
  const dados: [string, string, number, string, string][] = [
    ['Atualizar o currículo', 'completo', -6, '3', '1'],
    ['Reescrever o LinkedIn', 'completo', -3, '2', '1'],
    ['Montar o portfólio', 'andamento', 4, '12', ''],
    ['Simular entrevista técnica', 'andamento', 7, '4', ''],
    ['Candidatar-se a 10 vagas', 'fazer', 12, '6', ''],
    ['Pedir feedback na comunidade', 'fazer', 15, '1', ''],
  ]
  return {
    colunas,
    linhas: dados.map(([nome, status, prazo, horas, feito]) => ({
      id: idQuadro(),
      celulas: { nome: nome, status, data: dia(prazo), horas, feito },
    })),
  }
}

export function quadroDeExemplo(): Quadro {
  const cartoes: [string, string][] = [
    ['fazer', 'Estudar Spring Security'],
    ['fazer', 'Ler sobre Flyway'],
    ['fazer', 'Treinar SQL com joins'],
    ['andamento', 'Refatorar o serviço de tarefas'],
    ['andamento', 'Escrever testes do EnviadorEmail'],
    ['completo', 'Subir o app com Docker'],
    ['completo', 'Configurar o CI'],
  ]
  return {
    colunas: [
      { id: 'fazer', nome: 'A fazer', cor: 0 },
      { id: 'andamento', nome: 'Em andamento', cor: 1 },
      { id: 'completo', nome: 'Completo', cor: 2 },
    ],
    cartoes: cartoes.map(([coluna, texto]) => ({ id: idQuadro(), coluna, texto: texto })),
  }
}

export function matrizDeExemplo(): Matriz {
  let m = matrizPadrao()
  const itens: [string, string, string][] = [
    ['importante', 'urgente', 'Entregar o projeto da semana'],
    ['importante', 'urgente', 'Responder o recrutador'],
    ['importante', 'naoUrgente', 'Estudar para a entrevista'],
    ['importante', 'naoUrgente', 'Atualizar o portfólio'],
    ['naoImportante', 'urgente', 'Pagar a conta de luz'],
    ['naoImportante', 'naoUrgente', 'Organizar a mesa'],
  ]
  for (const [linha, coluna, texto] of itens) m = adicionarItem(m, linha, coluna, texto)
  return m
}

const itensDeLista = (textos: string[], feitos: number): ItemLista[] => textos.map((t, i) => ({ id: novoId(), texto: t, feito: i < feitos }))

const topico = (texto: string, filhos: Topico[] = []): Topico => ({ id: novoId(), texto: texto, aberto: true, filhos })

const CODIGO_JAVA = `package br.com.handyplan.controller;

import org.springframework.web.bind.annotation.*;
import java.util.List;

// Código de
@RestController
@RequestMapping("/api/tarefas")
public class TarefaController {

    private final TarefaService tarefas;

    public TarefaController(TarefaService tarefas) {
        this.tarefas = tarefas;
    }

    @GetMapping("/hoje")
    public List<TarefaResponse> hoje() {
        return tarefas.hoje();
    }
}
`

const CODIGO_SQL = `-- Código de
SELECT u.id,
       u.nome,
       COUNT(t.id) AS tarefas_concluidas
FROM usuario u
JOIN tarefa t ON t.usuario_id = u.id
WHERE t.status = 'CONCLUIDA'
  AND t.inicio >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY u.id, u.nome
ORDER BY tarefas_concluidas DESC
LIMIT 10;
`

const CODIGO_TS = `// Código de
interface Tarefa {
  id: number
  titulo: string
  status: 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA'
}

export function concluidas(tarefas: Tarefa[]): Tarefa[] {
  return tarefas.filter((t) => t.status === 'CONCLUIDA')
}

console.log(concluidas([{ id: 1, titulo: 'Estudar', status: 'CONCLUIDA' }]))
`

const DIAGRAMA = `flowchart LR
  A["Currículo"] --> B[LinkedIn]
  B --> C[Candidaturas]
  C --> D{Entrevista?}
  D -- sim --> E[Oferta]
  D -- nao --> F[Feedback e ajustes]
  F --> C
`

const PESSOAS: [string, string, string][] = [
  ['Ana Souza', 'Ana', '(11) 91234-5678'],
  ['Bruno Lima', 'Bruno', '(21) 98765-4321'],
  ['Carla Mendes', 'Carlinha', '(31) 99876-1234'],
  ['Diego Alves', 'Di', '(41) 99123-4567'],
  ['Elisa Ramos', 'Eli', '(51) 98234-7788'],
  ['Fábio Costa', 'Fabão', '(61) 99456-1020'],
]

type Preenchedor = (id: string, ordem: number) => void

/** O que cada tipo de widget recebe. Só tipos que guardam conteúdo próprio por instância. */
const PREENCHEDORES: Partial<Record<TipoWidget, Preenchedor>> = {
  texto: (id) =>
    useTextosStore.getState().atualizar(id, { conteudo: `Anotações de estudo\n\n• Revisar Java e Spring\n• Praticar SQL todos os dias\n• Treinar a apresentação pessoal` }),
  lista: (id, o) =>
    useBlocosStore.getState().definir(
      'listas',
      id,
      o % 2 === 0
        ? itensDeLista(['Comprar café', 'Ligar para o banco', 'Marcar dentista', 'Renovar a assinatura', 'Organizar as fotos'], 2)
        : itensDeLista(['Revisar o currículo', 'Mandar mensagem para um contato', 'Estudar 1h de SQL', 'Praticar inglês'], 1),
    ),
  topicos: (id) =>
    useBlocosStore.getState().definir('topicos', id, [
      topico('Backend', [topico('Spring Boot', [topico('Web MVC'), topico('Data JPA')]), topico('Banco de dados', [topico('PostgreSQL'), topico('Flyway')])]),
      topico('Frontend', [topico('React'), topico('TypeScript')]),
      topico('Carreira', [topico('Currículo'), topico('Entrevistas')]),
    ]),
  formulario: (id) =>
    useBlocosStore.getState().definir('formularios', id, {
      titulo: `Candidatura`,
      campos: [
        { id: 'empresa', rotulo: 'Empresa', tipo: 'texto' },
        { id: 'vaga', rotulo: 'Vaga', tipo: 'texto' },
        { id: 'data', rotulo: 'Data', tipo: 'data' },
        { id: 'remoto', rotulo: 'Remoto?', tipo: 'simNao' },
        { id: 'obs', rotulo: 'Observações', tipo: 'longo' },
      ],
      respostas: { empresa: 'Acme Tech', vaga: 'Dev Java Júnior', data: dia(0), remoto: 'Sim', obs: 'Enviar o portfólio junto.' },
      email: '',
    }),
  tabela: (id) => useTabelasStore.getState().definir(id, tabelaDeExemplo()),
  kanban: (id) => useKanbanStore.getState().definir(id, quadroDeExemplo()),
  matriz: (id) => useMatrizStore.getState().definir(id, matrizDeExemplo()),
  diagrama: (id) => useDiagramasStore.getState().definir(id, DIAGRAMA),
  codigo: (id, o) => {
    const arquivos = [
      { nome: 'TarefaController', conteudo: CODIGO_JAVA, ide: 'intellij' as const, cor: 'escuro' as const },
      { nome: 'ranking', conteudo: CODIGO_SQL, ide: 'vscode' as const, cor: 'escuro' as const },
      { nome: 'concluidas', conteudo: CODIGO_TS, ide: 'vscode' as const, cor: 'claro' as const },
    ]
    useCodigosStore.getState().atualizar(id, arquivos[o % arquivos.length])
  },
  contato: (id, o) => {
    const s = useContatosStore.getState()
    if (o % 2 === 0) {
      s.definirModo(id, 'lista')
      for (const [nome, apelido, telefone] of PESSOAS) {
        const novo = useContatosStore.getState().adicionarNaLista(id)
        useContatosStore.getState().atualizarNaLista(id, novo, { nome: nome, apelido, telefone })
      }
    } else {
      const [nome, apelido, telefone] = PESSOAS[0]
      s.definir(id, { nome: nome, apelido, telefone, foto: '' })
    }
  },
}

/** O widget já tem conteúdo guardado? (o seed não sobrescreve dado real) */
function temDado(tipo: TipoWidget, id: string): boolean {
  switch (tipo) {
    case 'texto':
      return !!useTextosStore.getState().porWidget[id]?.conteudo
    case 'lista':
      return (useBlocosStore.getState().listas[id]?.length ?? 0) > 0
    case 'topicos':
      return (useBlocosStore.getState().topicos[id]?.length ?? 0) > 0
    case 'formulario':
      return id in useBlocosStore.getState().formularios
    case 'tabela':
      return id in useTabelasStore.getState().tabelas
    case 'kanban':
      return id in useKanbanStore.getState().quadros
    case 'matriz':
      return id in useMatrizStore.getState().matrizes
    case 'diagrama':
      return !!useDiagramasStore.getState().codigos[id]
    case 'codigo':
      return id in useCodigosStore.getState().porWidget
    case 'contato':
      return id in useContatosStore.getState().porWidget || (useContatosStore.getState().listas[id]?.length ?? 0) > 0
    default:
      return false
  }
}

// ---------- Guias novas ----------

interface PlanoDeGuia {
  nome: string
  widgets: { tipo: TipoWidget; w: number; h: number }[]
}

const GUIAS: PlanoDeGuia[] = [
  {
    nome: 'Tabelas',
    widgets: [
      { tipo: 'tabela', w: 7, h: 6 },
      { tipo: 'kanban', w: 5, h: 6 },
      { tipo: 'matriz', w: 7, h: 6 },
      { tipo: 'finResumo', w: 5, h: 3 },
    ],
  },
  {
    nome: 'Contatos',
    widgets: [
      { tipo: 'contato', w: 5, h: 8 },
      { tipo: 'contato', w: 3, h: 5 },
      { tipo: 'eventos', w: 4, h: 6 },
    ],
  },
  {
    nome: 'Listas',
    widgets: [
      { tipo: 'lista', w: 4, h: 6 },
      { tipo: 'lista', w: 4, h: 6 },
      { tipo: 'topicos', w: 4, h: 6 },
      { tipo: 'formulario', w: 6, h: 7 },
    ],
  },
  {
    nome: 'Códigos',
    widgets: [
      { tipo: 'codigo', w: 7, h: 7 },
      { tipo: 'codigo', w: 5, h: 7 },
      { tipo: 'codigo', w: 6, h: 6 },
      { tipo: 'diagrama', w: 6, h: 6 },
    ],
  },
]

function criarGuiaDeExemplo(plano: PlanoDeGuia, registro: Registro) {
  const antes = new Set(useGuiasStore.getState().guias.map((x) => x.id))
  useGuiasStore.getState().criarGuia(plano.nome, 'branco')
  // A guia nova é a que não existia antes (o nome pode coincidir com uma guia sua)
  const guia = useGuiasStore.getState().guias.find((x) => !antes.has(x.id))
  if (!guia) return
  registro.guias.push(guia.id)
  // O modelo "branco" nasce com um Texto: sai, para a guia ter só o que o plano pede
  for (const w of guia.widgets) useGuiasStore.getState().removerWidget(guia.id, w.id)
  const contagem: Partial<Record<TipoWidget, number>> = {}
  for (const p of plano.widgets) {
    const novo = useGuiasStore.getState().adicionarWidget(guia.id, p.tipo, p.w, p.h)
    if (!novo) continue
    const ordem = contagem[p.tipo] ?? 0
    contagem[p.tipo] = ordem + 1
    PREENCHEDORES[p.tipo]?.(novo.id, ordem)
  }
}

// ---------- Dados globais (agenda, tarefas, finanças) ----------

const TAREFAS: { titulo: string; dia: number; hora: number; min: number; duracao: number; rec?: string; feita?: boolean }[] = [
  { titulo: 'Treino na academia', dia: -9, hora: 7, min: 0, duracao: 60, rec: 'SEG,QUA,SEX' },
  { titulo: 'Estudar Spring Boot', dia: -8, hora: 19, min: 30, duracao: 90, feita: true },
  { titulo: 'Reunião de equipe', dia: -6, hora: 10, min: 0, duracao: 45, feita: true },
  { titulo: 'Mercado do mês', dia: -5, hora: 17, min: 0, duracao: 60, feita: true },
  { titulo: 'Revisar o currículo', dia: -4, hora: 20, min: 0, duracao: 60, feita: true },
  { titulo: 'Consulta médica', dia: -3, hora: 15, min: 0, duracao: 60 },
  { titulo: 'Aula de inglês', dia: -2, hora: 18, min: 30, duracao: 60, feita: true },
  { titulo: 'Estudar SQL', dia: -1, hora: 20, min: 0, duracao: 90, feita: true },
  { titulo: 'Corrida no parque', dia: 0, hora: 6, min: 30, duracao: 45 },
  { titulo: 'Reunião com o mentor', dia: 0, hora: 14, min: 0, duracao: 60 },
  { titulo: 'Revisar pull requests', dia: 0, hora: 16, min: 30, duracao: 45 },
  { titulo: 'Jantar com a família', dia: 0, hora: 20, min: 0, duracao: 120 },
  { titulo: 'Dentista', dia: 1, hora: 9, min: 0, duracao: 60 },
  { titulo: 'Estudar para entrevista', dia: 1, hora: 19, min: 0, duracao: 90 },
  { titulo: 'Aula de inglês', dia: 2, hora: 18, min: 30, duracao: 60 },
  { titulo: 'Entregar o projeto', dia: 3, hora: 11, min: 0, duracao: 30 },
  { titulo: 'Futebol com os amigos', dia: 4, hora: 20, min: 0, duracao: 90 },
  { titulo: 'Planejar a semana', dia: 6, hora: 18, min: 0, duracao: 40 },
  { titulo: 'Entrevista técnica', dia: 8, hora: 15, min: 0, duracao: 60 },
  { titulo: 'Reunião de equipe', dia: 10, hora: 10, min: 0, duracao: 45 },
]

async function criarTarefas(registro: Registro) {
  const resultados = await Promise.allSettled(
    TAREFAS.map(async (t) => {
      const inicio = momento(t.dia, t.hora, t.min)
      // O que já passou fica concluído: senão os alertas do dia mostrariam tarefas "atrasadas" no primeiro contato
      const feita = t.feita || inicio.getTime() < Date.now()
      const { data } = await api.post<{ id: number }>('/api/tarefas', {
        titulo: t.titulo,
        descricao: null,
        inicio: inicio.toISOString(),
        duracaoMin: t.duracao,
        recorrencia: t.rec ?? null,
        localOrigemId: null,
        localDestinoId: null,
        modoTransporte: null,
        folgaMin: 0,
      })
      registro.tarefas.push(data.id)
      if (feita) await api.patch(`/api/tarefas/${data.id}/status`, { status: 'CONCLUIDA' })
    }),
  )
  // Uma tarefa que falhou não impede as outras; as que foram criadas ficam no registro para a remoção
  if (resultados.some((r) => r.status === 'rejected')) console.warn('Dados de exemplo: algumas tarefas não foram criadas')
}

function criarEventos(registro: Registro) {
  const eventos: [string, number, number, number, string][] = [
    ['Aniversário da Ana', 2, 19, 3, '#f472b6'],
    ['Workshop de carreira', 4, 14, 2, '#60a5fa'],
    ['Happy hour com a turma', 5, 18, 3, '#34d399'],
    ['Feriado: viagem', 9, 8, 10, '#fbbf24'],
    ['Webinar de entrevistas', 0, 21, 1, '#a78bfa'],
  ]
  const antes = new Set(useEventosStore.getState().eventos.map((e) => e.id))
  for (const [titulo, n, hora, horas, cor] of eventos) {
    useEventosStore.getState().salvar({ titulo, inicio: momento(n, hora).toISOString(), fim: momento(n, hora + horas).toISOString(), cor })
  }
  registro.eventos = useEventosStore
    .getState()
    .eventos.filter((e) => !antes.has(e.id))
    .map((e) => e.id)
}

function criarFinancas(registro: Registro) {
  const f = useFinancasStore.getState()
  const antes = new Set(f.lancamentos.map((l) => l.id))
  const hoje = new Date()
  for (let m = 5; m >= 0; m--) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - m, 1)
    const data = (d: number) => paraISODia(new Date(base.getFullYear(), base.getMonth(), d))
    const v = (n: number) => 1 + ((m * 7 + n * 3) % 5) / 20 // variação pequena e repetível, sem aleatório
    const novos: [string, string, string, number, number][] = [
      ['receita', 'Salário', 'Salário', 5200, 5],
      ['despesa', 'Moradia', 'Aluguel', 1500, 10],
      ['despesa', 'Alimentação', 'Mercado', 640 * v(1), 8],
      ['despesa', 'Alimentação', 'Restaurantes', 280 * v(2), 18],
      ['despesa', 'Transporte', 'Combustível', 320 * v(3), 12],
      ['despesa', 'Saúde', 'Farmácia', 110 * v(4), 20],
      ['despesa', 'Educação', 'Curso online', 199, 15],
      ['despesa', 'Lazer', 'Cinema e passeios', 240 * v(5), 22],
      ['despesa', 'Assinaturas', 'Streaming e apps', 89.8, 25],
    ]
    if (m % 2 === 0) novos.push(['receita', 'Renda extra', 'Freela de site', 900 * v(6), 17])
    for (const [tipo, categoria, descricao, valor, d] of novos) {
      f.adicionar({ tipo: tipo as 'receita' | 'despesa', categoria, descricao: descricao, valor: Math.round(valor * 100) / 100, data: data(d) })
    }
  }
  registro.lancamentos = useFinancasStore.getState().lancamentos.filter((l) => !antes.has(l.id)).map((l) => l.id)

  const fixas: [string, number, number][] = [
    ['Aluguel', 1500, 10],
    ['Internet', 120, 15],
    ['Academia', 99, 5],
    ['Celular', 59.9, 25],
    ['Streaming', 39.9, 20],
  ]
  const fixasAntes = new Set(useFixasStore.getState().fixas.map((x) => x.id))
  for (const [descricao, valor, d] of fixas) useFixasStore.getState().adicionar({ descricao: descricao, valor, dia: d })
  registro.fixas = useFixasStore.getState().fixas.filter((x) => !fixasAntes.has(x.id)).map((x) => x.id)
}

/** Preenche os widgets que o usuário já tem (só os vazios). */
function preencherGuiasDoUsuario(registro: Registro) {
  const contagem: Partial<Record<TipoWidget, number>> = {}
  for (const guia of useGuiasStore.getState().guias) {
    if (registro.guias.includes(guia.id)) continue
    for (const w of guia.widgets) {
      const preencher = PREENCHEDORES[w.tipo]
      if (!preencher || temDado(w.tipo, w.id)) continue
      const ordem = contagem[w.tipo] ?? 0
      contagem[w.tipo] = ordem + 1
      preencher(w.id, ordem)
      registro.widgets.push(w.id)
    }
  }
}

// ---------- Entrada e saída ----------

/** Cria os dados de exemplo (só uma vez por usuário). */
export async function aplicarDadosDeExemplo(): Promise<void> {
  if (lerRegistro()) return
  const registro = vazio()
  preencherGuiasDoUsuario(registro)
  // Criar uma guia a abre (e liga a edição): no fim, a pessoa volta para a guia em que estava
  const { ativa } = useGuiasStore.getState()
  for (const plano of GUIAS) criarGuiaDeExemplo(plano, registro)
  useGuiasStore.getState().definirAtiva(ativa)
  useGuiasStore.getState().definirEdicao(false)
  criarEventos(registro)
  criarFinancas(registro)
  gravarRegistro(registro)
  await criarTarefas(registro)
  gravarRegistro(registro)
}

/** Remove os dados de exemplo (só o que está no registro). Devolve se removeu tudo. */
export async function removerDadosDeExemplo(): Promise<boolean> {
  const r = lerRegistro()
  if (!r) return true
  // Tarefas (servidor) primeiro: se alguma falhar, o registro continua com elas e dá para tentar de novo
  const restantes: number[] = []
  for (const id of r.tarefas) {
    try {
      await api.delete(`/api/tarefas/${id}`)
    } catch (e) {
      const status = (e as { response?: { status?: number } }).response?.status
      if (status !== 404) restantes.push(id)
    }
  }
  // Guias novas: vão para a lixeira e saem dela (a limpeza de conteúdo do app também apagaria o que os widgets guardavam)
  const widgetsDasGuias = useGuiasStore
    .getState()
    .guias.filter((g) => r.guias.includes(g.id))
    .flatMap((g) => g.widgets.map((w) => w.id))
  for (const id of r.guias) useGuiasStore.getState().excluirGuia(id)
  for (const id of r.guias) useGuiasStore.getState().apagarDaLixeira(id)
  // O conteúdo dos widgets das guias novas e dos que o exemplo preencheu nas guias do usuário
  removerConteudoDosWidgets(new Set([...widgetsDasGuias, ...r.widgets]))
  for (const id of r.eventos) useEventosStore.getState().excluir(id)
  for (const id of r.lancamentos) useFinancasStore.getState().excluir(id)
  for (const id of r.fixas) useFixasStore.getState().excluir(id)
  if (restantes.length) {
    gravarRegistro({ ...vazio(), tarefas: restantes })
    return false
  }
  useExemplosStore.getState().definir({ registro: null })
  return true
}

/** O visitante não tem nada seu ainda: nem dados nos widgets, nem lançamentos, eventos ou tarefas. */
async function visitanteVazio(): Promise<boolean> {
  if (useFinancasStore.getState().lancamentos.length || useEventosStore.getState().eventos.length || useFixasStore.getState().fixas.length) return false
  for (const g of useGuiasStore.getState().guias) for (const w of g.widgets) if (temDado(w.tipo, w.id)) return false
  try {
    const { data } = await api.get<unknown[]>('/api/tarefas', { params: { de: dia(-30), ate: dia(180) } })
    return data.length === 0
  } catch {
    return false
  }
}

let emAndamento = false

/**
 * Chamada depois que os dados do usuário carregam. Visitante novo e vazio ganha os exemplos (uma vez); quem não é mais
 * visitante (criou a conta) tem os exemplos removidos. aoMudar avisa a tela (ex.: recarregar as tarefas).
 */
export async function gerirDadosDeExemplo(visitante: boolean, aoMudar: () => void): Promise<void> {
  if (emAndamento) return
  emAndamento = true
  try {
    const estado = useExemplosStore.getState()
    if (!visitante) {
      if (estado.registro) {
        await removerDadosDeExemplo()
        aoMudar()
      }
      return
    }
    if (estado.decidido) return
    // Decide uma vez só: mesmo se não aplicar (visitante antigo, com dados), não pergunta de novo
    estado.definir({ decidido: true })
    if (!(await visitanteVazio())) return
    await aplicarDadosDeExemplo()
    aoMudar()
    toast.info('Dados de exemplo', {
      description: 'Preenchi o Handy para você conhecer. Eles somem quando você criar a sua conta.',
      duration: 15000,
      action: {
        label: 'Remover agora',
        onClick: () => {
          void removerDadosDeExemplo().then(aoMudar)
        },
      },
    })
  } finally {
    emAndamento = false
  }
}
