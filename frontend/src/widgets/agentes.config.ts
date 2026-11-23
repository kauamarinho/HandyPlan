/**
 * Os agentes que aparecem no widget "Agentes". Para adicionar ou editar um, mexa só aqui:
 * o componente (Agentes.tsx) não precisa mudar.
 */
export interface Agente {
  /** Identificador único e estável */
  id: string
  nome: string
  /** Uma ou duas linhas, mostrada no cartão */
  descricao: string
  /** O texto completo, mostrado ao abrir o agente. Parágrafos separados por linha em branco. */
  descricaoCompleta: string
  /** Cor do avatar (qualquer cor CSS) */
  cor?: string
}

export const AGENTES: Agente[] = [
  {
    id: 'revisor-de-codigo',
    nome: 'Revisor de código',
    descricao: 'Lê o seu diff e aponta bugs, riscos e melhorias.',
    descricaoCompleta:
      'Lê as mudanças de uma branch ou pull request e aponta o que pode dar errado: bugs, casos de borda esquecidos, nomes confusos e trechos duplicados.\n\nCada achado vem com o arquivo, a linha e uma sugestão de correção, em ordem de gravidade, para você resolver primeiro o que importa.',
    cor: '#3b82f6',
  },
  {
    id: 'testes',
    nome: 'Escritor de testes',
    descricao: 'Cria e roda testes para o código que você acabou de escrever.',
    descricaoCompleta:
      'Escreve testes unitários e de integração a partir do código ou de um bug descrito, seguindo o padrão de testes que o projeto já usa.\n\nAntes de corrigir um bug, ele reproduz o problema com um teste que falha; depois confirma que o teste passa com a correção.',
    cor: '#22c55e',
  },
  {
    id: 'documentacao',
    nome: 'Documentador',
    descricao: 'Mantém o README e as decisões do projeto em dia.',
    descricaoCompleta:
      'Atualiza o README, o registro de decisões e os diagramas quando o código muda, usando a mesma linguagem do resto da documentação.\n\nTambém explica trechos difíceis em português claro, para quem chegar ao projeto depois conseguir acompanhar.',
    cor: '#f97316',
  },
]
