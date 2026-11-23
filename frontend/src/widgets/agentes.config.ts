/**
 * Os agentes do catálogo (categoria Programação). Cada um vira um widget próprio, que se adiciona, move e remove
 * sozinho. Para adicionar ou editar um agente, mexa só aqui: o componente (Agentes.tsx) não precisa mudar.
 */
export interface Agente {
  /** Identificador único e estável (minúsculas e hífen): vira o tipo do widget, "agente-<id>" */
  id: string
  nome: string
  /** Uma ou duas linhas, mostrada no cartão */
  descricao: string
  /** O texto completo, mostrado ao abrir o agente. Parágrafos separados por linha em branco. */
  descricaoCompleta: string
  /**
   * Caminho da imagem do avatar, a partir da pasta frontend/public (ex.: '/agentes/azul.webp').
   * Quadrada, WebP ou PNG, 512 × 512 px; aparece recortada em círculo. Vazio: usa o avatar padrão de perfil.
   */
  avatar?: string
}

export const AGENTES: Agente[] = [
  {
    id: 'revisor-de-codigo',
    nome: 'Revisor de código',
    descricao: 'Lê o seu diff e aponta bugs, riscos e melhorias.',
    descricaoCompleta:
      'Lê as mudanças de uma branch ou pull request e aponta o que pode dar errado: bugs, casos de borda esquecidos, nomes confusos e trechos duplicados.\n\nCada achado vem com o arquivo, a linha e uma sugestão de correção, em ordem de gravidade, para você resolver primeiro o que importa.',
    avatar: '/agentes/azul.webp',
  },
  {
    id: 'escritor-de-testes',
    nome: 'Escritor de testes',
    descricao: 'Cria e roda testes para o código que você acabou de escrever.',
    descricaoCompleta:
      'Escreve testes unitários e de integração a partir do código ou de um bug descrito, seguindo o padrão de testes que o projeto já usa.\n\nAntes de corrigir um bug, ele reproduz o problema com um teste que falha; depois confirma que o teste passa com a correção.',
    avatar: '/agentes/verde.webp',
  },
  {
    id: 'documentador',
    nome: 'Documentador',
    descricao: 'Mantém o README e as decisões do projeto em dia.',
    descricaoCompleta:
      'Atualiza o README, o registro de decisões e os diagramas quando o código muda, usando a mesma linguagem do resto da documentação.\n\nTambém explica trechos difíceis em português claro, para quem chegar ao projeto depois conseguir acompanhar.',
    avatar: '/agentes/laranja.webp',
  },
  {
    id: 'cacador-de-bugs',
    nome: 'Caçador de bugs',
    descricao: 'Investiga um erro até achar a causa de verdade.',
    descricaoCompleta:
      'Parte do sintoma (uma mensagem de erro, um comportamento estranho) e segue as pistas até a causa real, em vez de tapar o buraco por cima.\n\nNo fim, explica o que causava o problema, como reproduzir e qual é a correção mais simples.',
    avatar: '/agentes/vermelho.webp',
  },
  {
    id: 'arquiteto',
    nome: 'Arquiteto',
    descricao: 'Ajuda a decidir como organizar uma mudança maior.',
    descricaoCompleta:
      'Compara caminhos para uma mudança grande (camadas, módulos, banco, integrações), com os prós e contras de cada um e uma recomendação.\n\nRegistra a decisão e o motivo, para ninguém precisar redescobrir depois por que foi feito assim.',
    avatar: '/agentes/amarelo.webp',
  },
  {
    id: 'planejador',
    nome: 'Planejador',
    descricao: 'Quebra uma tarefa grande em passos pequenos.',
    descricaoCompleta:
      'Transforma um objetivo grande em uma lista de passos pequenos, em ordem, cada um com um critério claro de “pronto”.\n\nBom para começar uma tarefa sem saber por onde, e para estimar o quanto ela realmente vai levar.',
    avatar: '/agentes/roxo.webp',
  },
  {
    id: 'mentor',
    nome: 'Mentor de estudos',
    descricao: 'Explica um assunto em passos e propõe exercícios.',
    descricaoCompleta:
      'Explica um conceito de programação do jeito que você prefere, com exemplos curtos, e depois propõe exercícios no seu nível.\n\nAcompanha o que você já estudou e sugere o próximo passo, sem pular etapas.',
    avatar: '/agentes/rosa-claro.webp',
  },
  {
    id: 'seguranca',
    nome: 'Segurança',
    descricao: 'Procura brechas de segurança no que você escreveu.',
    descricaoCompleta:
      'Revisa o código atrás de problemas de segurança: segredos no repositório, validação de entrada, autenticação, injeção e configuração insegura.\n\nSó aponta o que consegue justificar, com o trecho exato e como corrigir.',
    avatar: '/agentes/verde-quadrado.webp',
  },
  {
    id: 'refatorador',
    nome: 'Refatorador',
    descricao: 'Deixa o código mais simples sem mudar o comportamento.',
    descricaoCompleta:
      'Simplifica código que cresceu demais: nomes melhores, funções menores, menos duplicação, sempre mantendo o comportamento.\n\nCada passo é pequeno e fica coberto por testes, para dar para desfazer com facilidade.',
    avatar: '/agentes/transparente.webp',
  },
]
